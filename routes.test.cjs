const assert=require('node:assert/strict')
global.CLIPS=require('./clips.json')
for(const i of [4,5,6,'drills'])require('./'+i+'.js')
for(const arena of ['roof','train'])for(const [id,[start,delay,duration]] of Object.entries({joey:[12,14,4],nick:[26,0,4],landon:[16,21,14],logan:[78,21,14]})){
 const m=Match.create(['nick',id],1,arena);Routes.setup(m)
 let guarded=false
 const step=start+(id==='joey'?14:0)
 for(let t=0;t<140;t++){
  const input={left:id==='joey'&&t>=start&&t<start+5,right:t>=step&&t<step+duration,block:id==='nick'&&t<start,
    upP:['landon','logan'].includes(id)&&t===start,up:t>=start&&t<start+10,lightP:t===start+delay}
  const ev=[]
  Match.step(m,[input,Routes.patterns[id].script(t)],ev)
  if(ev.some(e=>e.type==='blocked'&&e.f.slot===0))guarded=true
  assert(!ev.some(e=>e.type==='hit'&&e.f.slot===0))
  if(m.fighters[1].damage){console.log(arena,id,'response hit at tick',t);break}
 }
 assert(m.fighters[1].damage&& (id!=='nick'||guarded))
}
