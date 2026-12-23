global.CLIPS=require('./clips.json')
for(const n of [4,5,6,'ai'])require('./'+n+'.js')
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
  Match.step(m,keys,[])
 }
 if(m.phase!=='ko'||m.fighters.some(f=>!Number.isFinite(f.x+f.y+f.damage)))throw Error('invalid match '+n)
 stats[m.wins[0]?0:m.wins[1]?1:2]++
 if(!m.clock)stats[3]++
 if(n%1000===999)console.log(n+1,JSON.stringify(results))
}
