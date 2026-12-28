const http=require('node:http'), fs=require('node:fs'),crypto=require('node:crypto')
const {WebSocketServer}=require('ws')
process.chdir(__dirname)
global.CLIPS=require('./clips.json')
for(const i of [4,5,6])require('./'+i+'.js')
const db=require('./storage.cjs').open()
db.exec('CREATE TABLE IF NOT EXISTS profiles(token TEXT PRIMARY KEY,rating INTEGER DEFAULT 1000,games INTEGER DEFAULT 0)')
const get=db.prepare('SELECT rating,games FROM profiles WHERE token=?')
const update=db.prepare('UPDATE profiles SET rating=rating+?,games=games+1 WHERE token=?')
require('./timeline.js')
const origin='https://otto-brawl-midnight.onrender.com'
const indexKey='7798fa4d726027b53cd815c3d783f2b5'
const pages=[origin+'/home',origin+'/']
const searchFiles=new Map([
 ['/robots.txt',['text/plain','User-agent: *\nAllow: /\nDisallow: /arena\nDisallow: /health\nSitemap: '+origin+'/sitemap.xml\n']],
 ['/sitemap.xml',['application/xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>']],
 ['/'+indexKey+'.txt',['text/plain',indexKey]]
])
const httpd=http.createServer((req,res)=>{
 const path=req.url.split('?')[0]
 const entry=searchFiles.get(path)
 if(entry){
  res.writeHead(200,{'Content-Type':entry[0]+'; charset=utf-8','Cache-Control':'public, max-age=600'})
  return res.end(entry[1])
 }
 if(/^\/assets\/[a-f0-9]{24}\.(jpeg|png|webp|json|ogg)$/.test(req.url)){
  const file='web/'+req.url.slice(8),type=file.split('.').pop()
  if(!fs.existsSync(file)){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Cache-Control':'public,max-age=31536000,immutable','Content-Type':type==='ogg'?'audio/ogg':type==='json'?'application/json':'image/'+type})
  return fs.createReadStream(file).pipe(res)
 }
 if(req.url==='/health')return res.end('ok')
 if(/^\/home\/?(?:\?|$)/.test(req.url)){
  res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-cache"})
  return fs.createReadStream("web/home.html").pipe(res)
 }
 if(path!=='/'&&path!=='/index.html'){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Cache-Control','no-cache')
 const gzip=/\bgzip\b/.test(req.headers['accept-encoding']||'')
 res.setHeader('Vary','Accept-Encoding')
 if(gzip)res.setHeader('Content-Encoding','gzip')
 fs.createReadStream('web/index.html'+(gzip?'.gz':'')).pipe(res)
})
const wss=new WebSocketServer({server:httpd,path:'/arena',maxPayload:2048,verifyClient:({origin,req})=>['https://','http://'].some(s=>origin===s+req.headers.host)})
const games=new Set(),waiting=new Set(),rooms=new Map(),busy=new Set()
function send(p,type,data={}){
 if(p.readyState!==1)return
 if(p.bufferedAmount>256000)return p.terminate()
 if(type==='hello'&&p.name)data.mastery=Object.fromEntries(xpRows.all(p.token).map(row=>[row.fighter,row.xp]))
 p.send(JSON.stringify({type,...data}))
}
require('./mastery.js')
db.exec('CREATE TABLE IF NOT EXISTS fighter_xp(token TEXT NOT NULL,fighter TEXT NOT NULL,xp INTEGER NOT NULL,PRIMARY KEY(token,fighter))')
const xpRows=db.prepare('SELECT fighter,xp FROM fighter_xp WHERE token=?')
const awardXP=db.prepare('INSERT INTO fighter_xp VALUES(?,?,?) ON CONFLICT(token,fighter) DO UPDATE SET xp=xp+excluded.xp RETURNING xp')
const account=require('./accounts.cjs')(db,send,get)
db.exec('CREATE TABLE IF NOT EXISTS settled(id TEXT PRIMARY KEY, ended INTEGER)')
const settle=require('./settlement.cjs')
const tickets=new Map()
function disconnect(p){
 const g=p.game
 if(g?.closing)return
 if(!g?.live)return leave(p)
 p.keys={}
 p.absent=Date.now()+10000
 tickets.set(p.ticket,p)
 send(g.ps[1-g.ps.indexOf(p)],'network',{note:'Rival disconnected • 10s grace'})
}
function resume(p,msg){
 const old=tickets.get(msg.ticket),g=old?.game
 if(!g||g.closing||old.absent<Date.now()||old.token!==p.token||busy.has(p.token)&&p.game||g.id!==msg.match)
  return send(p,'exit',{reason:'Session expired • return to lobby'})
 tickets.delete(msg.ticket)
 const slot=g.ps.indexOf(old)
 g.ps[slot]=p
 for(const key of ['game','id','wins','mode','arena','seq'])p[key]=old[key]
 old.game=null
 p.keys={};p.ready=true;p.ticket=crypto.randomUUID()
 send(p,'snapshot',{match:g.id,tick:g.tick,state:Timeline.snapshot(g.m),ticket:p.ticket})
 send(g.ps[1-slot],'network',{note:''})
}
function free(p){
 tickets.delete(p.ticket)
 if(p.code)rooms.delete(p.code)
 if(p.game||waiting.has(p)||p.code)busy.delete(p.token)
 waiting.delete(p);p.code=p.game=null
}
function finish(g,w,reason){
 if(!games.has(g)||g.closing)return
 g.closing=true
 const attempt=(n=0)=>{
 let change=0,rows
 const rewards=[]
 try{
 const ranked=g.mode==='ranked'&&w>=0
 const old=g.ps.map(p=>get.get(p.token).rating)
 change=ranked?Math.round(32*((w===0?1:0)-1/(1+10**((old[1]-old[0])/400)))):0
 const completed=!reason&&w>=0&&g.m.phase==='over'&&g.ps.some(p=>p.name)
 if(ranked||completed){
 const fresh=settle(db,g.id,()=>{
 if(completed)g.ps.forEach((p,i)=>{
  if(!p.name)return
  const id=g.m.ids[i],amount=Mastery.reward(id,w===i,g.stats[i])
  const {xp}=awardXP.get(p.token,id,amount.gain)
  rewards[i]={...Mastery.info(id,xp),...amount,saved:true}
 })
 if(ranked){
 g.ps.forEach((p,i)=>update.run(i?-change:change,p.token))
 g.ps.forEach((p,i)=>db.prepare('INSERT INTO results VALUES(?,?,?,?,?)').run(p.token,g.ps[1-i].name,Number(w===i),i?-change:change,Date.now()))
 }
 })
 if(!fresh){
   games.delete(g)
   for(const p of g.ps){free(p);send(p,'exit',{match:g.id,reason:'Already settled • check profile'})}
   return
 }
 }
 rows=g.ps.map(p=>get.get(p.token))
 }catch(err){
  console.warn('Settlement retry',n,err.code)
  if(n<4)return setTimeout(()=>attempt(n+1),125*2**n)
  games.delete(g)
  for(const p of g.ps){free(p);send(p,'exit',{match:g.id,reason:'Save failed • check profile before replaying'})}
  return
 }
 games.delete(g)
 const offer=!reason?{ps:g.ps,id:g.id,until:Date.now()+60000,votes:new Set()}:null
 g.ps.forEach((p,i)=>{
 free(p)
 p.offer=offer
 send(p,reason?'exit':'result',{match:g.id,...rows[i],change:i?-change:change,reason,w,state:reason?undefined:Timeline.snapshot(g.m),reward:rewards[i]})
 })
 }
 attempt()
}
function leave(p){
 const g=p.game
 if(g)finish(g,g.live?1-g.ps.indexOf(p):-1,g.live?'Forfeit':'Match cancelled')
 else free(p)
}
function pair(a,b){
 waiting.delete(a);if(a.code)rooms.delete(a.code)
 const ps=[a,b],ids=ps.map(p=>p.id)
 const arena=a.mode==='custom'&&a.arena==='train'?'train':'roof'
 const g={stats:ps.map(()=>({best:0,parry:0,special:0,ultimate:0})),id:crypto.randomUUID(),tick:0,ps,mode:a.mode,wins:a.wins,m:Match.create(ids,a.wins,arena),deadline:Date.now()+20000}
 games.add(g)
 ps.forEach((p,slot)=>{
 p.ticket=crypto.randomUUID();p.absent=0;p.offer=null;p.seq=0;p.arena=arena;p.game=g;p.ready=false;p.keys={};p.code=null
 send(p,'pair',{protocol:1,match:g.id,ticket:p.ticket,arena,slot,ids,names:ps.map(x=>x.name||"Guest"),wins:g.wins,mode:g.mode})
 })
}
const keys='left right up down light heavy block dash special grab drive lift skill ult walk slow burst low rise aimLeft aimRight evade smash hopAttack'.split(' ')
function handle(p,msg){
 if(!msg||typeof msg!=='object')return
 const {type,mode,id,code}=msg
 if(p.auth)return
 if(type==='ping')return send(p,'pong')
 if(['logout','login','register'].includes(type))p.offer=null
 if((type==='hello'&&!p.token)||(p.token&&!p.game&&!waiting.has(p)&&!p.code&&['register','login','logout','stats'].includes(type))){
   p.auth=true
   account(p,msg).catch(()=>send(p,'notice',{reason:'Account service unavailable'})).finally(()=>p.auth=false)
   return
 }
 if(!p.token)return
 if(type==='preview'){
  const owner=rooms.get(code)
  return send(p,'preview',{code,open:!!owner,wins:owner?.wins,arena:owner?.arena})
 }
 if(type==='resume'&&!p.game&&!waiting.has(p)&&!p.code)return resume(p,msg)
 if(type==='rematch'){
  const o=p.offer
  if(!o||o.id!==msg.match||o.until<Date.now()||o.ps.some(x=>x.offer!==o||busy.has(x.token)||x.readyState!==1))
   return send(p,'rematch',{note:'Rematch unavailable • choose Lobby'})
  o.votes.add(p)
  if(o.votes.size===2){o.ps.forEach(x=>busy.add(x.token));pair(...o.ps);return}
  o.ps.forEach(x=>send(x,'rematch',{note:x===p?'Waiting for rival • 60s window':'Rival wants a rematch'}))
  return
 }
 if(type==='dismiss'){p.offer=null;return}
 if(p.game&&msg.match&&msg.match!==p.game.id)return
 if(p.game?.closing)return
 if(type==='leave')return leave(p)
 if(p.game){

 if(type==='sync'&&p.ready&&(!p.lastSync||Date.now()-p.lastSync>500)){
  p.lastSync=Date.now()
  return send(p,'snapshot',{match:p.game.id,tick:p.game.tick,state:Timeline.snapshot(p.game.m)})
 }
 if(type==='input'&&(!p.ready||!msg.keys))return
 if(type==='input'&&msg.seq!=null){
  if(!Number.isSafeInteger(msg.seq)||msg.seq<=p.seq)return
  p.seq=msg.seq
 }
 if(type==='ready')p.ready=true
 if(type==='input'&&msg.keys&&p.ready)for(const k of keys){
 if(msg.keys[k]===true)p.keys[k]=true;else delete p.keys[k]
 if(msg.keys[k+'P']===true)p.keys[k+'P']=true
 }
 return
 }
 if(type!=='play'||waiting.has(p)||p.code)return
 const error=reason=>send(p,'exit',{reason})
 if(mode==='ranked'&&!p.name)return error('Sign in to play ranked')
 if(busy.has(p.token))return error('Profile in use in another tab')
 if(!['casual','ranked','custom'].includes(mode)||typeof id!=='string'||!Object.hasOwn(CFG.fighters,id))return error('Invalid selection')
 if(mode==='custom'&&code&&!rooms.has(code))return error('Room unavailable')
 p.offer=null;p.arena=msg.arena==='train'?'train':'roof';busy.add(p.token);p.mode=mode;p.id=id;p.wins=mode==='custom'&&[1,2,3].includes(msg.wins)?msg.wins:3
 if(mode==='custom'){
 if(code)return pair(rooms.get(code),p)
 do{p.code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(p.code))
 p.expires=Date.now()+600000;rooms.set(p.code,p);return send(p,'waiting',{code:p.code})
 }
 p.rating=get.get(p.token).rating;p.since=Date.now()
 waiting.add(p);send(p,'waiting')
}
wss.on('connection',(p,req)=>{
 p.ip=req.socket.remoteAddress
 p.secure=req.headers.origin.startsWith('https://')||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin)
 p.alive=true;p.on('pong',()=>p.alive=true)
 p.on('error',()=>p.terminate());p.on('close',()=>disconnect(p))
 let next=0,count=0
 p.on('message',raw=>{
 if(Date.now()>next){count=0;next=Date.now()+1000}
 if(++count>240)return p.terminate()
 let m;try{m=JSON.parse(raw)}catch{return}
 handle(p,m)
 })
})
setInterval(()=>{for(const p of wss.clients){if(!p.alive)p.terminate();else{p.alive=false;p.ping()}}},10000)
setInterval(()=>{
 for(const owner of rooms.values())if(owner.expires<Date.now()){free(owner);send(owner,'exit',{reason:'Room expired'})}
 for(const p of wss.clients)if(p.offer&&p.offer.until<Date.now()){p.offer=null;send(p,'rematch',{note:'Rematch window closed'})}
 for(const a of waiting){
 const dist=p=>Math.abs(p.rating-a.rating)
 const b=[...waiting].filter(p=>p!==a&&p.mode===a.mode&&(a.mode==='casual'||dist(p)<=100+(Date.now()-a.since)/50)).sort((x,y)=>a.mode==='casual'?0:dist(x)-dist(y))[0]
 if(b)pair(a,b)
 }
},250)
setInterval(()=>{
 const now=performance.now()
 for(const g of games){
 if(g.closing)continue
 if(!g.live){
 if(Date.now()>g.deadline){finish(g,-1,'Match timed out');continue}
 if(!g.ps.every(p=>p.ready))continue
 g.live=true;g.next=now
 }
 const missing=g.ps.findIndex(p=>p.absent&&Date.now()>p.absent)
 if(missing>=0){finish(g,g.ps.every(p=>p.absent)?-1:1-missing,'Disconnected');continue}
 g.next=Math.max(now-80,g.next)
 while(g.next<=now){
 g.next+=1000/60
 const inputs=g.ps.map(p=>({...p.keys}))
 for(const p of g.ps)for(const k in p.keys)if(k.endsWith('P'))delete p.keys[k]
 const events=[]
 Match.step(g.m,inputs,events)
 for(const e of events){
  if(e.type==='hit')g.stats[e.by.slot].best=Math.max(g.stats[e.by.slot].best,e.combo)
  if(e.type==='blocked'&&e.parried)g.stats[e.f.slot].parry++
  if(e.type==='swing'&&['special','ultimate'].includes(e.f.move))g.stats[e.f.slot][e.f.move]++
 }
 g.tick++
 const check=g.tick%120===0?Timeline.checksum(g.m):undefined
 for(const p of g.ps)send(p,'frame',{inputs,match:g.id,tick:g.tick,ack:p.seq,check})
 if(g.m.phase==='over'){finish(g,g.m.winner);break}
 }
 }
},8)
const port=Number(process.env.PORT||8080)
httpd.listen(port,()=>console.log('OTTO BRAWL running at http://localhost:'+port))

// Announce the launch once, after the public host serves this revision.
// Never notify on local runs, health probes or player requests.
if(process.env.RENDER_EXTERNAL_URL===origin && Date.now()<Date.parse('2026-12-24T01:10:00Z')){
 const announce=async()=>{
  const key=await fetch(origin+'/'+indexKey+'.txt',{signal:AbortSignal.timeout(12000)})
  if(!key.ok||await key.text()!==indexKey)return
  const reply=await fetch('https://api.indexnow.org/indexnow',{
   method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},
   body:JSON.stringify({host:new URL(origin).hostname,key:indexKey,urlList:pages}),
   signal:AbortSignal.timeout(12000)
  })
  console.log('IndexNow launch response',reply.status)
 }
 setTimeout(()=>announce().catch(e=>console.warn('IndexNow launch',e.message)),35000).unref()
}
