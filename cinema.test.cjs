const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const modules=[...fs.readFileSync('web/index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
const G={Settings:{quality:2,particles:true}}
G.window=G
for(const i of [2,3,4,5,12])vm.runInNewContext(modules[i],G)
const sky=new Proxy({},{get:()=> (...args)=>{assert(args.every(Number.isFinite));return sky}})
let ticks=0
for(const [row,id] of ['joey','nick','landon','logan'].entries()){
 const f=G.Fighter.create(id,0)
 function verify(i){
  assert(Number.isInteger(i)&&i>=0&&i<(id==='joey'?72:32),id+' '+i)
  assert(G.ANCHORS[id][i].tip.every(Number.isFinite))
 }
 Object.values(G.CLIPS[id]).flat().forEach(verify)
 for(const [key,m] of Object.entries(f.d.moves)){
  G.Fighter.startMove(f,key)
  for(f.t=0;f.t<m.total;f.t++){
   const n=G.Fighter.frameOf(f);verify(n)
   const [x,y]=G.ANCHORS[id][n].tip
   G.powerFX({sky,tick:f.t},f,row,{x,y},f.d.color)
   ticks++
  }
 }
 Object.assign(f,{state:'hit',broken:true,stun:16,t:10})
 verify(G.Fighter.frameOf(f))
}
console.log(ticks,'move ticks verified')
// Exercise the pooled sprite API in both directions and accessibility modes.
const seen=new Set()
const image=new Proxy({},{get:(_,method)=>(...args)=>{
 if(method==='setTexture'){
  assert.equal(args[0],'powers')
  assert(Number.isInteger(args[1])&&args[1]>=0&&args[1]<64)
  seen.add(args[1])
 }else assert(args.every(v=>typeof v==='boolean'||Number.isFinite(v)),String(method))
 return image
}})
const fx={pool:Array(64).fill(image),tick:20,used:0}
for(const [row,id] of ['joey','nick','landon','logan'].entries()){
 const f=G.Fighter.create(id,0)
 for(const [key,m] of Object.entries(f.d.moves)){
  G.Fighter.startMove(f,key)
  for(const dir of [-1,1])for(const reduce of [true,false]){
   f.dir=dir;G.Settings.reduce=reduce
   let count=0
   for(f.t=0;f.t<m.total;f.t++){
    fx.used=0
    G.castArt(fx,f,row,{x:10,y:20})
    count+=fx.used
   }
   assert.equal(count>0,!reduce,id+' '+key)
  }
 }
}
for(const kind of ['bolt','drone','mine','wave','orbital']){
 G.projectileArt(fx,{kind,x:5,y:9,vx:-1,r:8,delay:0},kind==='wave'?2:3)
}
console.log(seen.size,'power frames used')
