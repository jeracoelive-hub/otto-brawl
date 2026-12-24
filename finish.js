// A short history of confirmed poses. No inputs are resimulated during playback.
;(function(G){
 class Finish{
  constructor(){this.reset()}
  reset(){this.history=[];this.start=null;this.round=-1}
  record(m){
   if(this.round!==m.round){this.reset();this.round=m.round}
   if(m.phase!=='fight'||m.hitstop||m.fighters.some(f=>f.shift>=0))return
   const pose=m.fighters.map(f=>({id:f.id,frame:G.Fighter.frameOf(f),x:f.x,y:f.y,dir:f.dir,rage:f.rage>0,wall:f.wall||f.kickTicks}))
   if(this.history.length===40)this.history.shift()
   this.history.push(pose)
  }
  end(m,winner){
   if(winner<0||m.wins[winner]<m.target||!m.fighters[1-winner].out||this.history.length<12)return
   this.start=m.timer;this.loser=1-winner
  }
  sample(m){
   if(this.start==null||m.phase!=='ko')return null
   const tick=this.start-m.timer-12
   if(tick<0||tick>=this.history.length*2)return null
   const index=tick>>1,now=this.history[index],next=this.history[index+1]||now
   return now.map((p,i)=>tick%2?{...p,x:(p.x+next[i].x)/2,y:(p.y+next[i].y)/2}:p)
  }
 }
 G.Finish=Finish
})(typeof window==='undefined'?globalThis:window)
;(function(G){
 G.Finish.prototype.draw=function(scene,poses){
  if(!poses){
   if(this.panel)this.panel.hidden=true
   return
  }
  if(!this.panel){
   this.panel=document.createElement('canvas')
   this.panel.width=800;this.panel.height=300
   this.panel.style.cssText='z-index:30;position:absolute;left:240px;top:196px;width:800px;height:300px;pointer-events:none;border:3px solid #ffca4a;box-shadow:0 0 0 1600px #08061abc'
   document.querySelector('#ui').insertBefore(this.panel,document.querySelector('#modal'))
  }
  this.panel.hidden=false
  const ctx=this.panel.getContext('2d'),source=k=>scene.textures.get(k).getSourceImage()
  ctx.imageSmoothingEnabled=false
  const [a,b]=poses,mid=(a.x+b.x)/2,cy=(a.y+b.y)/2-14
  const z=Math.min(4,680/(Math.abs(a.x-b.x)+52),218/(Math.abs(a.y-b.y)+44))
  const offsetX=400-z*mid,offsetY=163-z*cy
  ctx.drawImage(source(scene.M.arena==='train'?'city':'piazza'),0,-75,800,450)
  ctx.fillStyle='#080617aa';ctx.fillRect(0,0,800,300)
  ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(z,z)
  for(const [i,p] of G.CFG.arenas[scene.M.arena].entries()){
   const key=scene.M.arena==='train'?(p.solid?'deck':'walkway'):'piazza-ledge-'+i
   ctx.drawImage(source(key),p.x,p.y,p.w,p.solid?p.h:8)
  }
  poses.forEach((f,i)=>{
   const mirror=i&&a.id===b.id,frame=f.frame
   const key=f.rage?'joeyRage'+(mirror?'Alt':''):(mirror?'mirror':'')+f.id
   const img=source(key),h=f.rage?192:160,cols=img.width/256
   ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir*.238,.238)
   ctx.drawImage(img,frame%cols*256,Math.floor(frame/cols)*h,256,h,-128,f.rage?-168:-144,256,h)
   ctx.restore()
  })
  ctx.restore()
  ctx.fillStyle='#100e22';ctx.fillRect(0,0,800,35)
  ctx.fillStyle='#ffce53';ctx.font='italic 900 19px Arial'
  ctx.fillText('FINAL RING-OUT    /    SLOW MOTION',16,24)
  ctx.fillStyle='#fff';ctx.textAlign='right';ctx.fillText(poses[1-this.loser].id.toUpperCase()+' WINS',780,24);ctx.textAlign='left'
  ctx.fillStyle='#ffce53';ctx.fillRect(0,295,800*(this.start-scene.M.timer-12)/(this.history.length*2),5)
 }
})(typeof window==='undefined'?globalThis:window)
