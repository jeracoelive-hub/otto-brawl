const assert=require('node:assert/strict'),WS=require('ws'),{spawn}=require('node:child_process'),fs=require('node:fs')
const tmp=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'otto-'))
const port=18182,host='127.0.0.1:'+port
let server
async function start(){
 server=spawn(process.execPath,['server.cjs'],{env:{...process.env,DB_PATH:tmp+'/db',PORT:port},stdio:['ignore','pipe','inherit']})
 await require('node:events').once(server.stdout,'data')
}
async function client(session){
 const ws=new WS('ws://'+host+'/arena',{origin:'http://'+host})
 await require('node:events').once(ws,'open')
 const pending=[],inbox=[]
 ws.on('message',buf=>{
  const m=JSON.parse(buf)
  if(m.type==='frame')return
  if(pending.length)pending.shift()(m);else inbox.push(m)
 })
 const next=()=>inbox.length?Promise.resolve(inbox.shift()):new Promise(r=>pending.push(r))
 const send=(type,data)=>ws.send(JSON.stringify({type,...data}))
 const call=(type,data)=>{send(type,data);return next()}
 return {ws,next,send,call,hello:await call('hello',{session})}
}
async function run(){
 await start()
 const a=await client(),b=await client(),match={mode:'ranked',id:'joey'}
 assert.equal((await a.call('play',match)).type,'exit')
 const room=await a.call('play',{...match,mode:'custom',wins:2})
 assert.equal(room.code.length,6)
 const pair=await b.call('play',{...match,mode:'custom',code:room.code})
 assert.equal(pair.wins,2);assert.equal((await a.next()).slot,0)
 await a.call('leave');await b.next()
 const creds={name:'Alpha',password:require('node:crypto').randomUUID()}
 const acc=await a.call('register',creds)
 assert(acc.session)
 assert.equal((await b.call('register',creds)).type,'notice')
 await b.call('register',{...creds,name:'Beta'})
 await Promise.all([a.call('play',match),b.call('play',match)])
 await Promise.all([a.next(),b.next()])
 a.send('ready');b.send('ready')
 await new Promise(r=>setTimeout(r,150))
 await b.call('leave');assert.equal((await a.next()).rating,1016)
 a.ws.close();b.ws.close()
 server.kill();await require('node:events').once(server,'exit');await start()
 const c=await client(acc.session)
 assert.equal(c.hello.name,'Alpha')
 const stats=await c.call('stats')
 assert.equal(stats.wins,1);assert.equal(stats.recent[0].rival,'Beta');assert.equal(stats.board[0].rating,1016)
 await c.call('logout')
 const d=await client(acc.session);assert(!d.hello.name)
 assert.equal((await d.call('login',{...creds,password:'invalid_password'})).type,'notice')
 assert.equal((await d.call('login',creds)).rating,1016)
 d.ws.close();c.ws.close()
 console.log('Private room, rank gate, forfeit, restart, sessions, history, leaderboard and login passed')
}
const timeout=setTimeout(()=>{server?.kill();process.exit(1)},15000)
run().finally(()=>{clearTimeout(timeout);server?.kill();fs.rmSync(tmp,{recursive:true,force:true})})
