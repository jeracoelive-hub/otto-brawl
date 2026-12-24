// Local cosmetic progress. Never sent as input or included in a match snapshot.
;(function(G){
 const goals={
  joey:['Sunbreaker','Land a parry',s=>s.parry>0],
  nick:['Overdrive','Chain 3 hits',s=>s.best>=3],
  logan:['Circuit King','Use 3 specials',s=>s.special>=3],
  landon:['Encore','Use an ultimate',s=>s.ultimate>0]
 }
 const receipts=new WeakMap()
 const key=id=>'otto.mastery.v1.'+id
 function read(id){
  let xp=0
  try{const n=Number(G.localStorage.getItem(key(id)));if(Number.isSafeInteger(n)&&n>0)xp=n}catch{}
  return info(id,xp)
 }
 function info(id,xp){
  const level=1+Math.floor(xp/100)
  return {id,xp,level,title:level>=3?goals[id][0]:'',goal:goals[id][1]}
 }
 function reward(id,won,stats){
  const bonus=goals[id][2](stats)?10:0
  return {gain:20+(won?15:0)+bonus,bonus}
 }
 function award(m,mode,slot,stats){
  if(receipts.has(m))return receipts.get(m)
  if(m.phase!=='over'||!['cpu','online','pvp'].includes(mode)||![0,1].includes(m.winner))return []
  const seen=new Set(),earned=[]
  for(const i of mode==='pvp'?[m.winner,1-m.winner]:[mode==='online'?slot:0]){
   const id=m.ids[i]
   if(!goals[id]||seen.has(id))continue
   seen.add(id)
   const before=read(id),{gain,bonus}=reward(id,m.winner===i,stats[i])
   const after=info(id,before.xp+gain)
   let saved=false
   try{G.localStorage.setItem(key(id),String(after.xp));saved=true}catch{}
   earned.push({...after,gain,bonus,saved,unlocked:!before.title&&!!after.title})
  }
  receipts.set(m,earned)
  return earned
 }
 G.Mastery={read,award,info,reward}
})(typeof window==='undefined'?globalThis:window)
