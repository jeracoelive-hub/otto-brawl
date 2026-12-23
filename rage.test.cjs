const assert=require('node:assert/strict')
global.CLIPS=require('./clips.json')
for(const n of [4,5,6,'timeline'])require('./'+n+'.js')
const tick=m=>Match.step(m,[{},{}],[])
const match=(ids=['joey','nick'])=>{
 const m=Match.create(ids);m.phase='fight';m.fighters[0].damage=100;return m
}
const m=match(['joey','joey']),[a,b]=m.fighters
a.power=200;b.damage=100
let tape=new Timeline.Tape(),clock=m.clock
for(let i=0;i<180;i++){
 const inputs=[{right:true},{lightP:true}]
 tape.record(m,inputs);Match.step(m,inputs,[])
 for(const f of [a,b]){
  assert.equal(f.shift,i);assert.equal(f.power,0);assert.equal(f.t,0)
 }
 assert.equal(m.clock,clock)
 if(i===91){const clone=Timeline.restore(Timeline.snapshot(m));tick(clone);assert.equal(clone.fighters[0].shift,92)}
}
let copy=Timeline.rewind(tape.finish(m),0).m
assert.equal(Timeline.checksum(m),Timeline.checksum(copy))
tick(m);assert.equal(a.rage,599);assert.equal(b.rage,599)
for(let i=1;i<600;i++)tick(m)
assert.equal(a.rage,0);assert.equal(a.fade,30)
for(let i=0;i<31;i++)tick(m)
assert.equal(a.fade,0);assert.equal(a.shift,-1)
let k=match(),j=k.fighters[0]
j.state='hit';j.stun=3
for(let i=0;i<3;i++){tick(k);assert.equal(j.shift,-1)}
tick(k);assert.equal(j.shift,0)
for(let i=0;i<180;i++)tick(k)
j.y=CFG.stage.blast.bottom+50;j.ground=false;tick(k)
assert.equal(k.phase,'ko');assert.equal(j.rage,0)
k.timer=1;tick(k);assert(!k.fighters[0].spent)
const ko=match();Object.assign(ko.fighters[0],{state:'down',ground:false,y:CFG.stage.blast.bottom+20})
tick(ko);assert.equal(ko.phase,'ko')
for(const facing of [1,-1]){
 const test=match(),[f,o]=test.fighters
 f.spent=true;f.rage=15;f.dir=facing
 Fighter.startMove(f,'kick');f.t=f.d.moves.kick.wind
 o.x=f.x+facing*36;o.y=f.y
 const box=Fighter.hitbox(f)
 assert.equal(facing>0?box.x2-f.x:f.x-box.x1,33)
 Match.resolve(test.fighters,[])
 assert.equal(o.damage,20);assert.equal(f.charge,0)
}
console.log('180 frozen ticks, mirror, replay, 600 active ticks, fade, KO, round reset, hitstun and both attack directions passed')
