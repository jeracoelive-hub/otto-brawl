global.CLIPS=require('./clips.json')
for(const n of [4,5,6,'ai'])require('./'+n+'.js')
const usage={},recovery={hotMines:0,overheats:0,attempts:0,landings:0}
const ids=Object.keys(CFG.fighters), results={}
for(let n=0;n<Number(process.argv[2]||10000);n++){
 let seed=n+21
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pair=[ids[n%4],ids[(n>>2)%4]],arena=n&16?'roof':'train',key=pair.join('/')
 const stats=results[key]??=[0,0,0,0]
 const m=Match.create(pair,1,arena),bots=pair.map(()=>AI.create('normal',rand))
 m.phase='fight'
 for(let t=0;t<8000&&m.phase==='fight';t++){
  const fs=m.fighters
  const keys=bots.map((b,i)=>AI.think(b,fs[i],fs[1-i]))
  fs.forEach((f,i)=>{if(f.id==="logan"&&f.hot&&keys[i].skillP)recovery.hotMines++;if(f.hot&&!bots[i].hot)recovery.overheats++;bots[i].hot=f.hot})
  const events=[]
  Match.step(m,keys,events)
  for(const e of events)if(e.type==='swing'&&e.f.id==='logan'){
    const k=e.f.move||'interrupted'
    usage[k]=(usage[k]||0)+1
  }
  fs.forEach((f,i)=>{
   if(f.id!=='logan')return
   if(!bots[i].recovering&&f.y>270&&!f.ground){bots[i].recovering=true;recovery.attempts++}
   if(bots[i].recovering&&f.ground){bots[i].recovering=false;recovery.landings++}
  })
 }
 if(m.phase!=='ko'||m.fighters.some(f=>!Number.isFinite(f.x+f.y+f.damage)))throw Error('invalid match '+n)
 stats[m.wins[0]?0:m.wins[1]?1:2]++
 if(!m.clock)stats[3]++
 if(n%1000===999)console.log(n+1,JSON.stringify(results))
}

console.log(JSON.stringify({usage,recovery}))
for(const id of ids){
 let wins=0,n=0
 for(const [pair,counts] of Object.entries(results)){
  const [a,b]=pair.split('/')
  if(a===b||![a,b].includes(id))continue
  wins+=counts[Number(b===id)];n+=counts[0]+counts[1]+counts[2]
 }
 console.log(id,wins,n,(wins*100/n).toFixed(2))
}
