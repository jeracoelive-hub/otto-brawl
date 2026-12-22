const assert=require('node:assert/strict')
global.CLIPS=require('./clips.json')
for(const file of ['4','5','6','timeline','prediction'])require('./'+file+'.js')
// Model ordered arrival, including coalesced deliveries after a transport stall.
for(const rtt of [0,50,100,150]){
 const server=Match.create(['joey','nick'],1),client=Match.create(['joey','nick'],1)
 server.phase=client.phase='fight'
 let p=new Prediction(0),queue=[],resyncs=0,corrections=0,depth=0
 for(let t=0;t<480;t++){
  const keys={right:t%100<50,lightP:t%41===0}
  const inputs=[keys,{left:t%80<40,grabP:t%53===0}]
  Match.step(server,inputs,[])
  const at=t+Math.round(rtt*60/2000)+(t%43===2?2:0)+(t===300?10:0)
  queue.push({at,inputs})
  if(!p.predict(client,keys)){
   resyncs++;corrections+=p.corrections;depth=Math.max(depth,p.maxDepth)
   Object.assign(client,Timeline.restore(Timeline.snapshot(server)))
   queue=[];p=new Prediction(0);continue
  }
  while(queue.length&&queue[0].at<=t){
   const frame=queue.shift()
   Match.step(client,frame.inputs,[]);p.confirm(frame,client)
  }
 }
 for(const frame of queue){Match.step(client,frame.inputs,[]);p.confirm(frame,client)}
 assert.equal(Timeline.snapshot(server),Timeline.snapshot(client))
 assert.equal(Timeline.snapshot(server),Timeline.snapshot(p.view||client))
 assert(resyncs>0)
 console.log({rtt,corrections:corrections+p.corrections,depth:Math.max(depth,p.maxDepth),resyncs})
}
