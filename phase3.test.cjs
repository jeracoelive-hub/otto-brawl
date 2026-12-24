const assert=require('node:assert/strict')
global.CLIPS=require('./clips.json')
for(const k of [4,5,6,'timeline','prediction'])require('./'+k+'.js')
for(const slot of [0,1])for(let burst=1;burst<=8;burst++){
 const m=Match.create(['joey','nick'],3);m.phase='fight'
 const a=new Prediction(slot,8),b=new Prediction(slot,8)
 let rebuilds=0
 const rebuild=b.rebuild.bind(b)
 b.rebuild=m=>{rebuilds++;rebuild(m)}
 for(let t=0;t<8;t++)for(const p of [a,b])p.predict(m,{right:true,lightP:t===2},1+(t>>1))
 rebuilds=0
 for(let t=0;t<burst;t++){
  const inputs=[{left:t===1},{upP:t===3}],frame={inputs,ack:1+(t>>1)}
  Match.step(m,inputs,[])
  a.confirm(frame,m);b.confirm(frame,m,t<burst-1)
 }
 assert.equal(rebuilds,1)
 assert.equal(Timeline.snapshot(a.view),Timeline.snapshot(b.view))
 assert.deepEqual(a.pending,b.pending)
}
console.log('Both slots, 1–8 confirmations: identical views with one rebuild')
