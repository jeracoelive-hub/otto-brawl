// Exercise the shipped browser modules in a separate realm against Node.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
global.CLIPS=require('./clips.json')
for(const f of ['4.js','5.js','6.js','timeline.js'])require('./'+f)
const web=fs.readFileSync('web/index.html','utf8')
const modules=[...web.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
const ctx={};ctx.window=ctx;vm.createContext(ctx)
for(const [i,src] of modules.entries()){
 const script=new vm.Script(src)
 if(i>=2&&i<=5)script.runInContext(ctx)
}
let seed=714,frames=0,replays=0
const roll=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n
function action(t,x){
 const input={left:x>340,right:x<300}
 if(t%450<90){input.left=true;input.right=false;input.down=true}
 if(!roll(5))input[['heavyP','specialP','lightP','grabP','driveP','liftP','skillP','dashP','upP','riseP'][roll(10)]]=true
 return input
}
for(const a of Object.keys(CFG.fighters))for(const b of Object.keys(CFG.fighters))for(const arena of ['roof','train']){
 const target=1+roll(3)
 let m=Match.create([a,b],target,arena),rep=ctx.Match.create([a,b],target,arena)
 const tape=new Timeline.Tape()
 for(let i=0;i<640;i++){
  const k=m.fighters.map(f=>action(i,f.x)),events=[]
  tape.record(m,k);Match.step(m,k,events);ctx.Match.step(rep,k,[])
  if(i%50===0)rep=ctx.Timeline.restore(Timeline.snapshot(rep))
  assert.equal(Timeline.snapshot(m),ctx.Timeline.snapshot(rep),[a,b,arena,i].join('/'))
  if(events.some(e=>e.type==='roundover')){
   const clip=tape.finish(m),r=Timeline.rewind(clip)
   for(const input of r.frames)Match.step(r.m,input,[])
   assert.equal(Timeline.checksum(r.m),clip.final);replays++
  }
  frames++
 }
}
assert.throws(()=>Timeline.rewind({version:'outdated'}))
assert(replays>0)
console.log({frames,replays,divergences:0})
