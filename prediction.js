// Speculative states are disposable. Only confirmed frames emit effects or update HUD.
;(function(G){
 class Prediction{
  constructor(slot,limit=6){
   this.slot=slot;this.limit=limit;this.pending=[];this.corrections=0;this.maxDepth=0;this.remote={}
  }
  confirm(frame,confirmed,defer=false){
   const head=this.pending[0]
   if(head&&head.hash!==this.position(confirmed)){
    this.corrections++
    this.maxDepth=Math.max(this.maxDepth,this.pending.length)
   }
   // Acknowledgements count input changes. Several ticks can share one sequence.
   while(this.pending.length && this.pending[0].seq < frame.ack)this.pending.shift()
   if(frame.ack==null||this.pending[0]?.seq==null||this.pending[0].seq===frame.ack)this.pending.shift()
   this.remote=frame.inputs[1-this.slot]
   if(!defer)this.rebuild(confirmed)
  }
  rebuild(m){
   // Copy mutable state only. Definitions and arena geometry are shared read-only.
   this.view={...m,wins:m.wins.slice(),fighters:m.fighters.map(f=>({...f,cool:{...f.cool},shots:f.shots.map(q=>({...q}))}))}
   for(const row of this.pending)this.step(row)
  }
  position(m){
   const f=m.fighters[this.slot]
   return [f.x,f.y,f.state,f.t,f.move,f.damage,f.ground].join('/')
  }
  step(row){
   const remote={}
   for(const k of ['left','right','down','walk','slow'])if(this.remote[k])remote[k]=true
   Match.step(this.view,this.slot?[remote,row.local]:[row.local,remote],[])
   row.hash=this.position(this.view)
  }
  predict(m,keys,seq){
   if(this.pending.length>=this.limit){this.pending=[];this.view=null;return false}
   if(!this.view)this.rebuild(m)
   const row={seq,local:Timeline.simple([keys])[0]}
   this.pending.push(row);this.step(row);return true
  }
 }
 G.Prediction=Prediction
})(typeof window==='undefined'?globalThis:window)
