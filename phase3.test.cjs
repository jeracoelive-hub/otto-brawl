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
const data=new Map()
global.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
require('./mastery.js')
const stats=[{parry:1,special:3},{best:3,ultimate:1}]
const match=()=>({phase:'over',winner:1,ids:['joey','nick']})
const m=match()
assert.deepEqual(Mastery.award(m,'train',0,stats),[])
assert.deepEqual(Mastery.award({...m,phase:'fight'},'cpu',0,stats),[])
for(let i=0;i<2;i++)Mastery.award(m,'online',1,stats)
assert.equal(Mastery.read('nick').xp,45)
assert.equal(Mastery.read('joey').xp,0)
Mastery.award(match(),'cpu',0,stats)
assert.equal(Mastery.read('nick').xp,45)
assert.equal(Mastery.read('joey').xp,30)
assert.equal(Mastery.award({...match(),ids:['nick','nick']},'pvp',0,stats).length,1)
for(let i=0;i<5;i++)Mastery.award({...match(),ids:['logan','landon']},'pvp',0,stats)
assert.equal(Mastery.read('landon').title,'Encore')
assert.equal(Mastery.read('logan').xp,150)
global.localStorage=null
assert.equal(Mastery.award(match(),'online',0,stats)[0].saved,false)
console.log('Mastery, challenge XP, title, mirror, exclusions and unavailable storage passed')
require('./finish.js')
for(const id of Object.keys(CFG.fighters)){
 const f=Fighter.create(id,0)
 for(const [key,m] of Object.entries(f.d.moves)){
  const poses=CLIPS[id][key]
  Fighter.startMove(f,key)
  assert.equal(poses.length,8)
  f.t=m.wind
  assert.equal(Fighter.frameOf(f),poses[3])
  f.t=m.total-1
  assert.equal(Fighter.frameOf(f),poses[7])
 }
}
for(const arena of ['roof','train']){
 const m=Match.create(['joey','logan'],1,arena),r=new Finish()
 m.phase='fight'
 for(let i=0;i<60;i++){m.fighters[0].x=i;r.record(m)}
 assert.equal(r.history.length,40)
 m.phase='ko';m.timer=170;m.wins[1]=1;r.end(m,1);assert.equal(r.start,null)
 m.fighters[0].out=true;r.end(m,-1);assert.equal(r.start,null)
 r.end(m,1)
 const state=Timeline.snapshot(m)
 assert.equal(r.sample(m),null)
 assert.equal(r.sample({...m,timer:157})[0].x,20.5)
 assert.equal(r.sample({...m,timer:78}),null)
 assert.equal(Timeline.snapshot(m),state)
}
console.log('56 attack clips, contact frames, recovery and bounded instant replay passed')
