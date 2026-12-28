const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync('OTTO_BRAWL_ARENA.html','utf8').split('<script>').find(s=>s.includes('// Keyboard + gamepad.')).split('</script>')[0]
let tick=0,devices=[]
const window={}
vm.runInNewContext(src,{window,performance:{now:()=>tick},navigator:{getGamepads:()=>devices},addEventListener(){},localStorage:{getItem:()=>null}})
const I=window.Input
const pad=(index,axes=[],buttons=[])=>({index,axes,buttons:Array.from({length:17},(_,i)=>({pressed:buttons.includes(i)}))})
function poll(axes=[],buttons=[],delay=17){
 I.clear();tick+=delay;devices=[pad(2,axes,buttons)];I.poll();return I.player(0)
}
const tap=(axes,buttons)=>{poll();return poll(axes,buttons)}
assert(!poll([.15,.12]).right)
assert(poll([.35]).slow)
assert(poll([.58]).walk)
assert(!poll([.95],[],200).burstP)
assert(tap([-1]).burstP)
assert(tap([1],[0]).smashP)
assert(!poll([1],[0]).smashP)
assert(tap([0,-1],[0]).liftP)
assert(!I.player(0).upP&&I.menu().up)
assert(tap([0,1],[0]).lowP)
assert(tap([],[0]).lightP)
assert(tap([],[1]).specialP)
assert(tap([1],[1]).driveP)
assert(tap([0,-1],[1]).riseP)
assert(tap([0,1],[1]).skillP)
assert(tap([],[0,1]).ultP)
assert(tap([],[2,0]).hopAttackP)
assert(tap([],[3]).upP)
assert(tap([],[5]).grabP)
assert(tap([],[7,0]).grabP)
assert(tap([],[6]).block)
assert(poll([1],[6]).dashP)
assert(tap([0,0,-1]).aimLeftP)
assert(!poll([0,0,-1]).smashP)
assert(tap([0,0,0,1]).lowP)
assert(tap([0,0,0,-1]).liftP)
I.padOptions.tap=true
assert(tap([0,-1]).upP)
assert(!poll([0,-1]).upP)
assert(!tap([0,-1],[1]).upP)
I.padOptions.tap=false
devices=[pad(2),pad(5,[],[2])];I.clear();I.poll()
assert(I.player(1).upP)
devices=[devices[1]];I.clear();I.poll()
assert(!I.player(0).up&&I.player(1).up)
devices=[pad(6,[1],[0]),pad(5,[],[2])];I.clear();I.poll()
assert(!I.player(0).right&&!I.player(0).lightP&&I.player(1).up)
devices=[pad(6),pad(5)];I.clear();I.poll()
devices=[pad(6,[],[0]),pad(5)];I.clear();I.poll()
assert(I.player(0).lightP&&!I.player(1).lightP)
devices=[];I.clear();I.poll();poll()
global.CLIPS=require('./clips.json')
for(const i of [4,5,6])require('./'+i+'.js')
const schema=fs.readFileSync('server.cjs','utf8').match(/const keys='([^']+)'/)[1].split(' ')
for(const id of Object.keys(CFG.fighters)){
 const match=()=>{let m=Match.create([id,id]);m.phase='fight';return m}
 const step=(m,k)=>{Match.step(m,[k,{}],[]);return m.fighters[0]}
 const walk=match(),run=match()
 for(let i=0;i<10;i++){step(walk,poll([.4]));step(run,poll([1]))}
 assert(walk.fighters[0].vx<run.fighters[0].vx)
 const m=match()
 step(m,tap([],[6]))
 assert.equal(step(m,poll([-1],[6])).state,'dash')
 const j=match()
 step(j,tap([],[2]))
 assert.equal(step(j,poll([],[7])).state,'dash')
 const r=match()
 const fighter=step(r,tap([0,-1],[1]))
 assert(fighter.riseUsed&&fighter.vy<0&&!fighter.ground)
 const f=step(match(),tap([0,0,-1]))
 assert(f.dir===-1&&f.move==='kick')
 const aerial=step(match(),tap([],[0,2]))
 assert(aerial.move==='air'&&!aerial.ground)
 const local=match(),remote=match()
 for(let n=0;n<600;n++){
  const k=poll([Math.sin(n*.23),Math.cos(n*.09),Math.sin(n*.3),Math.cos(n*.4)],n%9===0?[n%12]:[])
  const packet=Object.fromEntries(Object.entries(k).filter(([key,v])=>v&&schema.includes(key.replace(/P$/,''))))
  step(local,k);step(remote,packet)
  assert.equal(local.fighters[0].x,remote.fighters[0].x)
  assert.equal(local.fighters[0].move,remote.fighters[0].move)
  assert.equal(local.fighters[0].y,remote.fighters[0].y)
 }
}
console.log('Controller mapping, analog movement, directional attacks, recovery, dodge, disconnects and network simulation passed')
tap([],[0])
const delayed=poll([],[0,1],100)
assert(delayed.specialP&&!delayed.ultP)
const layout=I.padOptions.profiles[0]
layout.buttons=[1,0,2,3,4,5,6,7,10,11]
assert(tap([],[1]).lightP)
assert(tap([],[0]).specialP&&I.menu().ok)
layout.zone=35
assert(!tap([.31]).right)
layout.labels=1
assert.equal(I.padOptions.name(0,0),'○')
console.log('Late chord, button swap, fixed menu confirm, dead zone and glyph checks passed')
