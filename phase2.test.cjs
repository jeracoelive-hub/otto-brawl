const assert=require('node:assert/strict')
global.CLIPS=require('./clips.json')
for(const k of [4,5,6,'timeline','prediction'])require('./'+k+'.js')
let count=0
for(const id of Object.keys(CFG.fighters))for(const arena of ['roof','train'])for(const side of [-1,1])for(const slow of [false,true]){
 const m=Match.create([id,'nick'],1,arena),[f,b]=m.fighters
 const platform=f.platforms[side<0?0:1],edge=platform.x+(side>0?platform.w:0)
 f.x=edge-side*8
 let off=false
 for(let t=0;t<48;t++){
  Fighter.update(f,{left:side<0,right:side>0,slow},b,[])
  if(off)assert(!f.ground&&!f.wall&&f.y>270,'unwanted snap '+id+arena)
  off||=!f.ground
 }
 assert(off)
 f.out=false;f.state='air';f.x=edge+side*6;f.y=276;f.vy=.5;f.ground=false;f.wallCd=0;f.grip=90
 Fighter.update(f,{left:side>0,right:side<0},b,[])
 assert.equal(f.wall,-side)
 count++
}
console.log(count,'walk-offs and intentional catches')
for(const slot of [0,1])for(const lag of [0,3,5,9]){
 const m=Match.create(['joey','logan']);m.phase='fight'
 const p=new Prediction(slot,8)
 for(let t=1;t<260;t++){
  const keys=i=>i<=0?{}:{right:i<55,left:i>90,lightP:i%37===0,specialP:i%103===0}
  const inputs=slot?[{},keys(t-lag)]:[keys(t-lag),{}]
  Match.step(m,inputs,[])
  p.confirm({inputs,ack:t-lag},m)
  const before=Timeline.snapshot(m)
  if(p.pending.length<p.limit)p.predict(m,keys(t),t)
  assert.equal(Timeline.snapshot(m),before)
  assert(p.pending.length<=8)
 }
 p.confirm({inputs:[{},{}],ack:259},m)
 assert.equal(Timeline.snapshot(p.view),Timeline.snapshot(m))
}
console.log('bounded prediction, independent server state and acknowledgement recovery OK')
