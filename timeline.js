;(function(G){
const VERSION='ascension.1'
const simple=inputs=>inputs.map(row=>Object.fromEntries(Object.entries(row||{}).filter(([,v])=>v===true)))
function snapshot(m){
 return JSON.stringify(m,(k,v)=>{
  if(k==='d'||k==='platforms')return undefined
  if(!v||typeof v!=='object'||Array.isArray(v))return v
  const sorted={}
  for(const key of Object.keys(v).sort())sorted[key]=v[key]
  return sorted
 })
}
function restore(data){
 const m=JSON.parse(data)
 for(const f of m.fighters){
  f.d=CFG.fighters[f.id]
  f.platforms=CFG.arenas[m.arena]
 }
 return m
}
function checksum(m){
 let h=2166136261
 const s=snapshot(m)
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)
 return (h>>>0).toString(16)
}
class Tape{
 constructor(){this.frames=[]}
 record(m,inputs){
  if(m.phase!=='fight')return
  if(this.round!==m.round){
   this.round=m.round;this.frames=[];this.start=snapshot(m)
  }
  this.frames.push(simple(inputs))
 }
 finish(m){
  const clip={version:VERSION,start:this.start,frames:this.frames,final:checksum(m)}
  try{localStorage.setItem('otto.lastRound',JSON.stringify(clip))}catch{}
  return clip
 }
}
function rewind(clip,ticks=300){
 if(clip?.version!==VERSION||!Array.isArray(clip.frames)||clip.frames.length>20000)throw Error('Incompatible replay')
 const m=restore(clip.start),n=Math.max(0,clip.frames.length-ticks)
 for(let i=0;i<n;i++)Match.step(m,clip.frames[i],[])
 return {m,frames:clip.frames.slice(n)}
}
G.Timeline={VERSION,Tape,rewind,snapshot,restore,checksum,simple}
})(typeof window!=='undefined'?window:globalThis)
