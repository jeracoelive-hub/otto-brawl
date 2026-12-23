(function(G){
const S=G.Settings,F=G.Fighter,ids=['joey','nick','landon','logan'],colors=[0xffae2a,0xff3047,0xfc50ed,0x23ecff]
const clamp=t=>Math.max(0,Math.min(1,t)), pi=Math.PI
function point(f,n){
 const p=G.ANCHORS[f.id][n].tip
 return {x:Math.round(f.x)+f.dir*p[0],y:Math.round(f.y)+p[1]}
}
class StageFX{
 constructor(scene){
  this.s=scene;this.pool=Array.from({length:64},()=>scene.add.image(0,0,'effects',0).setVisible(false))
  this.ink=scene.add.graphics().setDepth(8);this.sky=scene.add.graphics().setDepth(.8)
  this.haze=scene.add.rectangle(320,180,950,600,0x060724,0).setDepth(1.8)
  this.pulses=Array.from({length:32},()=>({life:0}));this.reset()
 }
 reset(){this.history=[[],[]];this.tick=0;this.index=0;this.pulses.forEach(p=>p.life=0);this.targets=new WeakMap();this.prev=new Map();this.owner=this.s.M.fighters}
 burst(type,row,x,y,size,life,dir=1){
  const b=this.pulses[this.index++%this.pulses.length]
  Object.assign(b,{type,row,x,y,size,life,max:life,dir})
 }
 stamp(row,kind,x,y,w,h,opacity=1,angle=0,dir=1,z=9){
  if(this.used>=64||opacity<=0)return
  const sprite=this.pool[this.used++]
  if(row===0)sprite.setTintFill(kind===3?0xffedaf:0xffae2a)
  else sprite.clearTint()
  sprite.setVisible(true).setTexture('effects',row*4+kind).setPosition(x,y).setDisplaySize(w,h).setAlpha(clamp(opacity)*(S.dim?.65:1)).setRotation(angle).setFlipX(dir<0).setDepth(z)
 }
 step(events,freeze){
  const fs=this.s.M.fighters
  if(this.owner!==fs)this.reset()
  this.tick++
  for(let p of this.pulses)if(p.life)p.life--
  if(freeze)return
  const shots=new Map()
  for(let f of fs){
   const row=ids.indexOf(f.id),frame=F.frameOf(f),h=this.history[f.slot],last=h[0]
   if(f.move==="ultimate"&&(!last||last.move!==f.move||last.t>f.t))G.cinematic(f,row)
   if(last&&(last.move!==f.move||last.dir!==f.dir||last.state!==f.state||f.t<last.t||Math.abs(last.x-f.x)>18))h.length=0
   h.unshift({frame,move:f.move,t:f.t,state:f.state,x:f.x,y:f.y,dir:f.dir})
   if(h.length>10)h.pop()
   if(last&&last.shield&&!f.shield)this.burst('fade',3,f.x,f.y-13,32,7)
   h[0].shield=f.shield
   if(f.state==='run'&&f.ground&&f.t%10===0&&!S.reduce)this.burst('dust',row,f.x-f.dir*4,f.y,6,8,-f.dir)
   for(let q of f.shots){shots.set(q,row);if(q.kind==="drone"&&!this.targets.has(q))this.targets.set(q,q.y+65)}
  }
  for(let [q,owner] of this.prev)if(!shots.has(q)&&q.life<=0)this.burst('fade',owner,q.x,q.y,12,8)
  this.prev=shots
  for(const e of events){
   if(!e.f)continue
   const f=e.by||e.f,r=ids.indexOf(f.id)
   if(e.type==='hit')this.burst(e.dead?'ko':e.grab?'grab':e.counter?'counter':'hit',r,e.x,e.y,e.dead?45:e.heavy?29:17,e.dead?19:e.heavy?12:8,f.dir)
   if(e.type==='blocked'||e.type==='guardbreak')this.burst(e.parried?'parry':e.type,r,e.x,e.y,e.parried?26:e.type==='guardbreak'?34:15,10)
   if(!e.air&&['jump','land','dash'].includes(e.type))this.burst('dust',r,f.x,f.y,e.type==='land'?15:11,12,-f.dir)
  }
 }
 draw(){
  this.used=0;this.ink.clear();this.sky.clear()
  const t=this.tick,s=this.s,ultimate=s.M.fighters.some(f=>f.move==='ultimate')
  this.haze.setAlpha(G.LAB?(1-G.LAB.brightness)*.95:ultimate&&!S.dim?.36:0)
  if(s.M.arena==='train'&&!G.LAB&&S.particles&&S.ambient&&!S.reduce){
   let g=this.sky
   for(let j=0;j<33;j++){
    let x=(j*73+t*.09)%650,y=267-(j*37+t*.12)%132
    g.fillStyle(j%2?0xff89cb:0xffcf90,.33).fillRect(x,y,1,.6)
   }
   g.fillStyle(0xff7483,.8).fillRect((t*.23)%660,158,2,1)
   s.sign.setAlpha(.83+.13*Math.sin(t*.04))
  }
  s.M.fighters.forEach((f,i)=>this.fighter(f,s.views[i]))
  for(let p of this.pulses)if(p.life>0)this.pulse(p)
  for(let i=this.used;i<this.pool.length;i++)this.pool[i].setVisible(false)
 }
 pulse(p){
  let {x,y,size,row,type,dir}=p,u=1-p.life/p.max,a=1-u,w=size*(.55+.65*Math.sin(u*2.5)),g=this.ink
  if(type==='dust'){
   if(!S.reduce)for(let j=0;j<=S.quality;j++)g.fillStyle(0xd8b5ef,a*.38).fillEllipse(x+dir*u*size*(j*.5+.4),y-1-u*j,size*.48*a,2+j*.6)
   return
  }
  const guard=['parry','blocked','fade'].includes(type)
  this.stamp(row,guard?3:1,x,y,w,w,Math.min(1,a*1.6),u*.4)

  if(['counter','ko','guardbreak','grab'].includes(type))this.stamp(row,3,x,y,w*1.4,w*1.4,a*.76,-u)
 }
 fighter(f,v){
  let g=this.ink,h=this.history[f.slot],row=ids.indexOf(f.id),c=colors[row],d=f.dir,x=f.x,y=f.y,t=f.t,m=f.d.moves[f.move],frame=F.frameOf(f),p=point(f,frame),rush=f.state==='dash'||m?.rush&&t<=m.wind
  const phase=this.tick*.17,ult=f.move==='ultimate',live=F.hitbox(f)
  const beat=f.clock%30,now=S.reduce?0:f.clock
  // Keep passive meters in the HUD. Only the pose moves at rest.
  if(!S.reduce&&f.state==='idle'&&!f.crouch&&!f.land){
   if(row===0)v.body.y-=1.5+Math.sin(now*.09)
   if(row===1)v.body.y-=Math.abs(Math.sin(now*.22))*1.1
   if(row===2)v.body.y-=1.5*Math.max(0,1-beat/9)
  }
  v.ghosts.forEach((ghost,j)=>{
   const prev=h[2+j*2]
   ghost.setVisible(false)
   if(rush&&prev&&!S.reduce&&j<=S.quality)ghost.setVisible(true).setTexture('trace'+f.id,prev.frame).setOrigin(.5,.9).setFlipX(d<0).setTintFill(c).setAlpha(.36-j*.09).setPosition(prev.x,prev.y)
  })
  if(f.shield){
   if(S.reduce)this.stamp(3,3,x,y-13,39,39,.9,0,1,7)
   else G.shieldArt(this,f)
  }
  for(let q of f.shots){
   let X=q.x,Y=q.y,r=q.r
   G.projectileArt(this,q,row)
   if(q.kind==='orbital'){
    const target=Y+120
    if(q.delay){
     g.lineStyle(.65,0xff8049,.9).strokeEllipse(X,target,30,7).lineBetween(X,target-130,X,target)
     g.lineStyle(1,c,.9).strokeEllipse(X,target,30+q.delay*2,7+q.delay*.4)
    }else if(S.reduce){
     g.fillStyle(c,.32).fillRect(X-15,Y-110,30,110).fillStyle(0xe8ffff,.86).fillRect(X-3,Y-98,6,98)
     g.lineStyle(1,c).strokeCircle(X,Y,r)
    }
   }else if(q.kind==='mine'){
    let tint=q.delay?0xffcb67:0xff3b69
    g.fillStyle(0x0b1535).fillRoundedRect(X-4,Y-2,8,5,1).lineStyle(.7,c).strokeRoundedRect(X-4,Y-2,8,5,1)
    g.fillStyle(tint,.75+.25*Math.cos(phase)).fillRect(X-2,Y-2,4,2)
   }else if(q.kind==='drone'){
    if(!this.targets.has(q))this.targets.set(q,Y+65);let target=this.targets.get(q)
    if(Y<=target){
     g.lineStyle(.5,0xff9350,.8).lineBetween(X,Y,X,target).strokeEllipse(X,target,17,5).lineBetween(X-12,target,X+12,target)
    }
    if(S.reduce)this.stamp(3,2,X,Y-r*.58,r*4,r*2.4,.95,pi/2)
   }else{
    if(S.reduce)this.stamp(row,2,X-Math.sign(q.vx)*r*.53,Y,r*3.6,r*2.5,1,0,q.vx)
   }
   if(this.s.debug)g.lineStyle(.4,0xff6644).strokeRect(X-r,Y-r,2*r,2*r)
  }
  if(G.LAB?.pins&&!G.LAB.raw){
   for(let [name,[dx,dy]] of Object.entries(G.ANCHORS[f.id][frame]))g.fillStyle(name==='tip'?0xffe900:0x7cffbe).fillCircle(x+dx*d,y+dy,name==='tip'?1.4:.65)
  }
  if(!m)return
  if(!S.reduce){
   G.castArt(this,f,row,p)
   return
  }
  // A single still strike marker replaces animated powers in reduced motion.
  if(live){
   const area=ult||m.slam
   const w=area?live.x2-live.x1:m.grab?10:m.heavy?21:14
   this.stamp(row,area?1:0,area?x:p.x,area?y-12:p.y,w,area?w*.56:w,.8,0,d)
  }
 }
}
G.StageFX=StageFX
})(window)
