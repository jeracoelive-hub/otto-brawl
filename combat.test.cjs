const assert=require('node:assert/strict')
global.CLIPS=require('./clips.json')
for(const lib of [4,5,6,'encore','timeline','prediction'])require('./'+lib+'.js')
const ids=Object.keys(CFG.fighters)
let interrupted=0,used=new Set()
for(const id of ids){
 const f=Fighter.create(id,0)
 for(const key of Object.keys(f.d.moves)){
  Fighter.startMove(f,key)
  for(f.t=0;f.t<f.d.moves[key].total;f.t++){
   const frame=Encore.pose(f,{})
   if(frame!==-1)used.add(frame)
  }
 }
 for(const other of ids){
  for(const move of Object.keys(f.d.moves)){
   const m=Match.create([id,other],1),[victim,a]=m.fighters
   m.phase='fight';victim.x=210;a.x=222
   Fighter.startMove(victim,move);Fighter.startMove(a,'kick')
   a.t=a.d.moves.kick.wind
   const events=[]
   Match.resolve(m.fighters,events)
   assert(events.some(e=>e.type==='hit'&&e.counter))
   assert.equal(victim.move,null);assert.equal(Fighter.hitbox(victim),null)
   assert.equal(victim.shots.length,0);assert.equal(victim.shield,0)
   used.add(Encore.pose(victim,m))
   victim.victory=true;used.add(Encore.pose(victim,{timer:100}))
   interrupted++
  }
 }
}
assert.deepEqual([...used].sort((a,b)=>a-b),Array.from({length:32},(_,i)=>i))
assert.deepEqual([0,99,100,399,400].map(Encore.look),[0,0,1,1,2])
console.log({interrupted,poses:used.size})
// Downlink frame drops, ordered batches, then a reliable authoritative snapshot at a gap.
// This tests the simulation path, not TCP or the browser's WebSocket stack.
for(const rtt of [0,50,100,150,240])for(const loss of [0,2,8]){
 let snapshots=0,dropped=0
 for(const slot of [0,1]){
  const server=Match.create(['logan','landon'],3,'train')
  let client=Timeline.restore(Timeline.snapshot(server)),queue=[],next=0,p=new Prediction(slot)
  for(let i=0;i<600;i++){
   const inputs=[{lightP:i%37===0,right:i%90<45},{specialP:i%142===0,left:i%95<36}]
   Match.step(server,inputs,[])
   p.predict(client,inputs[slot],i)
   if((i*37+17)%100<loss)dropped++
   else queue.push({i,inputs,ack:i,due:i+Math.round(rtt*.03)+(i%47===2?4:0)})
   while(queue[0]?.due<=i||i===599&&queue.length){
    const row=queue.shift()
    if(row.i!==next){
     client=Timeline.restore(Timeline.snapshot(server));next=i+1;queue=[];p=new Prediction(slot);snapshots++;break
    }
    next++;Match.step(client,row.inputs,[]);p.confirm(row,client)
   }
  }
  assert.equal(Timeline.snapshot(client),Timeline.snapshot(server))
 }
 console.log({rtt,loss,dropped,snapshots})
}
