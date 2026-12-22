const http=require('node:http'), fs=require('node:fs'),crypto=require('node:crypto')
const {WebSocketServer}=require('ws')
process.chdir(__dirname)
global.CLIPS=require('./clips.json')
for(const i of [4,5,6])require('./'+i+'.js')
const db=new (require('node:sqlite').DatabaseSync)(process.env.DB_PATH||'arena.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS profiles(token TEXT PRIMARY KEY,rating INTEGER DEFAULT 1000,games INTEGER DEFAULT 0)')
const get=db.prepare('SELECT rating,games FROM profiles WHERE token=?')
const update=db.prepare('UPDATE profiles SET rating=rating+?,games=games+1 WHERE token=?')
require('./timeline.js')
const httpd=http.createServer((req,res)=>{
 if(/^\/assets\/[a-f0-9]{24}\.(jpeg|png|webp|json)$/.test(req.url)){
  const file='web/'+req.url.slice(8),type=file.split('.').pop()
  if(!fs.existsSync(file)){res.writeHead(404);return res.end()}
  res.writeHead(200,{'Cache-Control':'public,max-age=31536000,immutable','Content-Type':type==='json'?'application/json':'image/'+type})
  return fs.createReadStream(file).pipe(res)
 }
 if(req.url==='/health')return res.end('ok')
 if(req.url!=='/'&&req.url!=='/index.html'){res.writeHead(404);return res.end()}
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
 p.send(JSON.stringify({type,...data}))
}
const account=require('./accounts.cjs')(db,send,get)
function free(p){
 if(p.code)rooms.delete(p.code)
 if(p.game||waiting.has(p)||p.code)busy.delete(p.token)
 waiting.delete(p);p.code=p.game=null
}
function finish(g,w,reason){
 if(!games.delete(g))return
 const ranked=g.mode==='ranked'&&w>=0
 const old=g.ps.map(p=>get.get(p.token).rating)
 const change=ranked?Math.round(32*((w===0?1:0)-1/(1+10**((old[1]-old[0])/400)))):0
 if(ranked){
 db.exec('BEGIN')
 g.ps.forEach((p,i)=>update.run(i?-change:change,p.token))
 g.ps.forEach((p,i)=>db.prepare('INSERT INTO results VALUES(?,?,?,?,?)').run(p.token,g.ps[1-i].name,Number(w===i),i?-change:change,Date.now()))
 db.exec('COMMIT')
 }
 g.ps.forEach((p,i)=>{
 free(p)
 send(p,reason?'exit':'result',{...get.get(p.token),change:i?-change:change,reason,w})
 })
}
function leave(p){
 const g=p.game
 if(g)finish(g,g.live?1-g.ps.indexOf(p):-1,g.live?'Forfeit':'Match cancelled')
 else free(p)
}
function pair(a,b){
 waiting.delete(a);if(a.code)rooms.delete(a.code)
 const ps=[a,b],ids=ps.map(p=>p.id)
 CFG.rules.roundsToWin=a.wins
 const g={ps,mode:a.mode,wins:a.wins,m:Match.create(ids),deadline:Date.now()+20000}
 games.add(g)
 ps.forEach((p,slot)=>{
 p.game=g;p.ready=false;p.keys={};p.code=null
 send(p,'pair',{slot,ids,names:ps.map(x=>x.name||"Guest"),wins:g.wins,mode:g.mode})
 })
}
const keys='left right up down light heavy block dash special grab drive lift skill ult walk slow burst low rise aimLeft aimRight evade smash hopAttack'.split(' ')
function handle(p,msg){
 if(!msg||typeof msg!=='object')return
 const {type,mode,id,code}=msg
 if(p.auth)return
 if(type==='ping')return send(p,'pong')
 if((type==='hello'&&!p.token)||(p.token&&!p.game&&!waiting.has(p)&&!p.code&&['register','login','logout','stats'].includes(type))){
   p.auth=true
   account(p,msg).catch(()=>send(p,'notice',{reason:'Account service unavailable'})).finally(()=>p.auth=false)
   return
 }
 if(!p.token)return
 if(type==='leave')return leave(p)
 if(p.game){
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
 busy.add(p.token);p.mode=mode;p.id=id;p.wins=mode==='custom'&&[1,2,3].includes(msg.wins)?msg.wins:3
 if(mode==='custom'){
 if(code)return pair(rooms.get(code),p)
 do{p.code=crypto.randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(p.code))
 rooms.set(p.code,p);return send(p,'waiting',{code:p.code})
 }
 p.rating=get.get(p.token).rating;p.since=Date.now()
 waiting.add(p);send(p,'waiting')
}
wss.on('connection',(p,req)=>{
 p.ip=req.socket.remoteAddress
 p.secure=req.headers.origin.startsWith('https://')||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin)
 p.alive=true;p.on('pong',()=>p.alive=true)
 p.on('error',()=>p.terminate());p.on('close',()=>leave(p))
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
 for(const a of waiting){
 const dist=p=>Math.abs(p.rating-a.rating)
 const b=[...waiting].filter(p=>p!==a&&p.mode===a.mode&&(a.mode==='casual'||dist(p)<=100+(Date.now()-a.since)/50)).sort((x,y)=>a.mode==='casual'?0:dist(x)-dist(y))[0]
 if(b)pair(a,b)
 }
},250)
setInterval(()=>{
 const now=performance.now()
 for(const g of games){
 if(!g.live){
 if(Date.now()>g.deadline){finish(g,-1,'Match timed out');continue}
 if(!g.ps.every(p=>p.ready))continue
 g.live=true;g.next=now
 }
 CFG.rules.roundsToWin=g.wins
 g.next=Math.max(now-80,g.next)
 while(g.next<=now){
 g.next+=1000/60
 const inputs=g.ps.map(p=>({...p.keys}))
 for(const p of g.ps)for(const k in p.keys)if(k.endsWith('P'))delete p.keys[k]
 Match.step(g.m,inputs,[])
 for(const p of g.ps)send(p,'frame',{inputs})
 if(g.m.phase==='over'){finish(g,g.m.winner);break}
 }
 }
},8)
const port=Number(process.env.PORT||8080)
httpd.listen(port,()=>console.log('OTTO BRAWL running at http://localhost:'+port))
