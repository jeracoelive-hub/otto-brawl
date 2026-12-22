// Speculative states are disposable. Only confirmed frames emit effects or update HUD.
;(function(G){
 class Prediction{
  constructor(slot,limit=6){
   this.slot=slot;this.limit=limit;this.pending=[];this.corrections=0;this.maxDepth=0;this.remote={}
  }
  confirm(frame,confirmed){
   const head=this.pending[0]
   if(head&&head.hash!==Timeline.checksum(confirmed)){
    this.corrections++
    this.maxDepth=Math.max(this.maxDepth,this.pending.length)
   }
   this.pending.shift()
   this.remote=frame.inputs[1-this.slot]
   this.rebuild(confirmed)
  }
  rebuild(m){
   this.view=Timeline.restore(Timeline.snapshot(m))
   for(const row of this.pending)this.step(row)
  }
  step(row){
   const remote={}
   for(const k of ['left','right','down','walk','slow'])if(this.remote[k])remote[k]=true
   Match.step(this.view,this.slot?[remote,row.local]:[row.local,remote],[])
   row.hash=Timeline.checksum(this.view)
  }
  predict(m,keys){
   if(this.pending.length>=this.limit){this.pending=[];this.view=null;return false}
   if(!this.view)this.rebuild(m)
   const row={local:Timeline.simple([keys])[0]}
   this.pending.push(row);this.step(row);return true
  }
 }
 G.Prediction=Prediction
})(typeof window==='undefined'?globalThis:window)
