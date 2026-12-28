const WS=require('ws'),assert=require('assert')
let done=0
function pair(mode){
 const sockets=[0,1].map(i=>new WS('ws://127.0.0.1:8082/arena',{origin:'http://127.0.0.1:8082'}))
 sockets.forEach((p,i)=>{
 const send=(type,more)=>p.send(JSON.stringify({type,...more}))
 p.on('open',()=>send('hello'))
 p.on('message',raw=>{
 const m=JSON.parse(raw)
 if(m.type==='hello'&&mode==='ranked'&&!m.name)return send('register',{name:'Test'+i+Date.now().toString().slice(-7),password:require('crypto').randomUUID()})
 if(m.type==='notice')throw Error(m.reason)
 if(m.type==='hello')send('play',{mode,id:i?'logan':'landon'})
 if(m.type==='pair'){
 assert.equal(m.mode,mode)
 send('ready')
 if(m.slot===0)send('input',{keys:{left:true,down:true}})
 }
 if(m.type==='exit')throw Error(m.reason)
 if(m.type==='result'){
 console.log(mode,m.w,m.rating,m.games)
 assert.equal(m.games,mode==='ranked'?1:0)
 assert.equal(m.w,1)
 p.close()
 if(++done===4)process.exit(0)
 }
 })
 })
}
pair('casual');pair('ranked')
setTimeout(()=>process.exit(1),36000)
