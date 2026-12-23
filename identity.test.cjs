const assert=require('node:assert/strict')
global.CLIPS=require('./clips.json')
for(const i of [4,5,6,'timeline'])require('./'+i+'.js')
let count=0
for(const [id,d] of Object.entries(CFG.fighters)){
 const f=Fighter.create(id,0),opp=Fighter.create('nick',1)
 for(const [key,m] of Object.entries(d.moves)){
  Fighter.startMove(f,key)
  for(f.t=0;f.t<m.total;f.t++){
   assert(Number.isInteger(Fighter.frameOf(f)),id+'/'+key)
   assert.equal(!!Fighter.hitbox(f),!m.barrier&&!m.shot&&f.t>=m.wind&&f.t<m.wind+m.active)
  }
  count++
 }
 for(const [key,inp] of Object.entries({air:{lightP:true},forwardAir:{right:true,lightP:true},dive:{down:true,lightP:true},ascend:{riseP:true}})){
  const a=Fighter.create(id,0);a.y=140;a.ground=false;a.state='air'
  Fighter.update(a,inp,opp,[])
  assert.equal(a.move,key)
 }
}
const pair=id=>{const m=Match.create([id,'nick']);m.phase='fight';m.fighters[1].x=192;return m}
for(const id of Object.keys(CFG.fighters)){
 const m=pair(id),[a,b]=m.fighters
 if(id==='logan'){
  a.charge=90;Fighter.startMove(a,'special');assert(a.hot)
  Fighter.set(a,'idle');Fighter.update(a,{lightP:true},b,[]);assert.equal(a.move,'jab2')
  for(let t=0;t<100;t++)Fighter.update(a,{},b,[])
  assert.equal(a.hot,0)
 }else if(id==='landon'){
  a.clock=29;Fighter.startMove(a,'jab');a.t=6;assert.equal(Fighter.hitbox(a).x2,a.x+32)
  a.clock=13;Fighter.startMove(a,'jab');a.t=6;assert.equal(Fighter.hitbox(a).x2,a.x+26)
 }else if(id==='nick'){
  a.charge=80;Fighter.startMove(a,'drive');a.t=8;a.contact=true
  Fighter.update(a,{liftP:true},b,[]);assert.equal(a.move,'lift');assert.equal(a.charge,20)
 }else{
  a.charge=90;Fighter.startMove(a,'jab');a.t=4;Match.step(m,[{},{}],[]);assert.equal(a.power,300)
 }
 assert.equal(Timeline.checksum(Timeline.restore(Timeline.snapshot(m))),Timeline.checksum(m))
}
console.log(count,'move timelines, aerial inputs, passives and snapshots OK')
