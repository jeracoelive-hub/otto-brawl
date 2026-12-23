// Rows in the art atlas are keyed by fighter, then motif. Each motif has
// four hand-styled phases. Offsets are world units, authored facing right.
(function(G){
const BOLT=0,ARC=1,RISE=2,CORE=3
// motif, forward, height, width, height of effect, starting angle, sweep
const tracks={
 jab:       [[0,13,16,26,17,0,0],[0,12,16,22,12,-.1,0],[0,16,14,27,23,0,0],[0,12,14,19,12,0,0]],
 jab2:      [[3,17,14,26,25,0,-.5],[1,12,15,25,25,-.9,1.5],[1,14,16,32,34,.7,-1.8],[0,13,14,26,20,-.1,0]],
 kick:      [[2,14,13,43,34,0,0],[1,10,15,32,33,-1,2.1],[1,15,16,48,42,-1.5,2.4],[0,15,13,40,23,0,0]],
 low:       [[2,15,5,49,15,0,0],[1,10,5,29,13,.2,1.2],[2,11,6,51,15,0,0],[3,4,4,39,14,0,0]],
 grab:      [[3,10,13,20,26,0,.4],[0,9,14,21,18,0,.5],[3,13,12,23,23,0,0],[3,12,12,22,29,0,-.5]],
 skill:     [[3,12,13,32,35,0,-1],[1,6,14,34,23,-1.2,2.6],[3,16,14,34,32,0,.4],[3,5,3,16,9,0,0]],
 drive:     [[0,6,13,43,29,-.14,0],[0,3,13,46,25,0,0],[1,9,12,41,28,-.8,1.7],[1,14,13,29,34,-.4,.8]],
 lift:      [[1,6,24,39,47,.6,-1.5],[2,6,18,26,43,0,0],[2,6,22,37,48,0,0],[3,0,14,40,40,0,0]],
 special:   [[3,0,15,73,60,0,.35],[3,5,14,45,32,0,0],[0,13,14,23,32,0,0],[3,9,18,19,19,0,.5]],
 air:       [[3,0,12,48,39,0,-.6],[1,0,12,39,35,-2,4],[1,0,13,61,37,-2.5,5],[3,0,12,44,35,0,.6]],
 forwardAir:[[0,14,13,37,25,.1,0],[0,10,12,31,23,-.4,0],[0,18,12,37,32,0,0],[0,11,13,22,15,0,0]],
 dive:      [[0,1,1,41,28,1.56,0],[1,6,3,32,29,-.5,2.5],[3,0,0,46,35,0,0],[2,0,2,26,43,0,0]],
 ascend:    [[2,0,14,32,44,0,0],[2,1,12,27,42,0,0],[2,0,12,51,36,0,0],[0,0,5,39,25,-1.57,0]],
 ultimate:  [[3,0,18,114,92,0,.22],[3,6,16,71,53,0,0],[3,0,16,121,94,0,0],[3,0,16,68,59,0,.6]]
}
function sprite(fx,row,type,phase,x,y,w,h,dir,angle,opacity,depth=4){
 if(fx.used>=fx.pool.length||opacity<=0)return
 const frame=16*row+type*4+phase
 fx.pool[fx.used++].clearTint().setTexture('powers',frame).setVisible(true)
  .setPosition(Math.round(x),Math.round(y)).setDisplaySize(w,h).setFlipX(dir<0)
  .setRotation(angle*dir).setAlpha(opacity*(G.Settings.dim?.48:1)).setDepth(depth)
}
G.castArt=(fx,f,row,p)=>{
 if(G.Settings.reduce)return
 const m=f.d.moves[f.move],t=f.t-m.wind,ult=f.move==='ultimate'
 const [type,dx,dy,w,h,angle,sweep]=tracks[f.move][row]
 const d=f.dir,x=f.x,y=f.y
 if(t<0){
  const u=f.t/m.wind
  if(!ult&&m.wind<7&&t< -2)return
  const scale=ult?.34+.48*u:.26+.32*u
  const center=ult||m.pull||m.barrier
  sprite(fx,row,type,0,center?x:p.x,center?y-16:p.y,w*scale,h*scale,d,angle,(.3+.6*u),center?4:7)
  return
 }
 const tail=ult?15:m.heavy?9:5
 const u=Math.min(1,t/(m.active+tail))
 if(u>=1)return
 const phase=t<Math.max(2,m.active*.75)?1:u<.72?2:3
 const a=Math.min(1,(1-u)*2.2)
 const s=.87+.34*Math.sqrt(u)
 const X=x+d*dx,Y=y-dy
 sprite(fx,row,type,phase,X,Y,w*s,h*s,d,angle+sweep*u,a,ult||dx<9||type===CORE?4:7)
 if(!G.Settings.quality)return
 if(ult){
  for(const side of [-1,1]){
   const spread=(.28+.72*Math.sqrt(u))*[42,22,49,26][row]
   if(row===0)sprite(fx,row,RISE,phase,x+side*spread,y-12,31,37,side,0,.88*a)
   if(row===1)sprite(fx,row,ARC,phase,x+d*6,y-16,55,41,d,side*(.5+u*2.6),.76*a)
   if(row===2)sprite(fx,row,RISE,phase,x+side*spread,y-19,42,52,side,0,.9*a)
   if(row===3)sprite(fx,row,BOLT,phase,x+side*spread,y-29,71,16,d,-Math.PI/2,.75*a)
  }
 }else if(f.move==='drive'||f.move==='ascend'){
  sprite(fx,row,BOLT,phase,x-d*(f.move==='drive'?14:0),y-(f.move==='drive'?12:0),32,13,d,f.move==='drive'?0:-1.57,.65*a)
 }else if(f.move==='low'||f.move==='kick'){
  sprite(fx,row,BOLT,phase,x+d*dx,y-(f.move==='low'?3:11),w*.95,12,d,0,.64*a)
 }
}
G.shieldArt=(fx,f)=>{
 if(!G.Settings.reduce)sprite(fx,3,CORE,1,f.x,f.y-14,41,41,1,fx.tick*.025,.88)
}
G.projectileArt=(fx,q,row)=>{
 if(G.Settings.reduce)return
 const phase=1+((fx.tick>>2)&1),d=Math.sign(q.vx)||1
 if(q.kind==='orbital'){
  if(!q.delay)sprite(fx,3,RISE,1,q.x,q.y-56,62,149,1,0,1,7)
 }else if(q.kind==='mine'){
  sprite(fx,3,CORE,q.delay?0:phase,q.x,q.y,16,11,1,0,.82)
 }else if(q.kind==='drone'){
  sprite(fx,3,BOLT,phase,q.x,q.y-6,26,18,1,Math.PI/2,1,7)
 }else{
  const wave=q.kind==='wave'
  sprite(fx,row,BOLT,phase,q.x-d*q.r*.7,q.y,wave?28:24,wave?32:15,d,0,1,7)
 }
}
})(window)
