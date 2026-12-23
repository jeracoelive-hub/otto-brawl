(function(G){
const S=G.Settings,F=G.Fighter,ids=['joey','nick','landon','logan'],colors=[0xffae2a,0xff3047,0xfc50ed,0x23ecff],alt=[0xffedac,0xffb44e,0x4ecfff,0x3490ff]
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
   const row=ids.indexOf(f.id),frame=F.frameOf(f),h=this.history[f.slot],last=h[0],m=f.d.moves[f.move]
   if(f.move==="ultimate"&&(!last||last.move!==f.move||last.t>f.t))G.cinematic(f,row)
   if(last&&(last.move!==f.move||last.dir!==f.dir||last.state!==f.state||f.t<last.t||Math.abs(last.x-f.x)>18))h.length=0
   h.unshift({frame,move:f.move,t:f.t,state:f.state,x:f.x,y:f.y,dir:f.dir,tip:point(f,frame)})
   if(h.length>10)h.pop()
   if(last&&last.shield&&!f.shield)this.burst('fade',3,f.x,f.y-13,32,7)
   h[0].shield=f.shield
   if(m&&f.t===m.wind){
    let p=h[0].tip
    if(m.shot||m.barrier)this.burst('cast',row,p.x,p.y,10,7)
    if(m.slam||f.move==='ultimate')this.burst('wave',row,f.x,f.y-4,f.move==='ultimate'?[72,50,84,96][row]:[54,40,62,64][row],16)
   }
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
   if(['jump','land','dash'].includes(e.type))this.burst(e.air?'lift':'dust',r,f.x,f.y,e.air?19:e.type==='land'?15:11,12,-f.dir)
  }
 }
 draw(){
  this.used=0;this.ink.clear();this.sky.clear()
  const t=this.tick,s=this.s,ultimate=s.M.fighters.some(f=>f.move==='ultimate')
  this.haze.setAlpha(G.LAB?(1-G.LAB.brightness)*.95:ultimate&&!S.dim?.36:0)
  if(!G.LAB&&S.particles&&S.ambient&&!S.reduce){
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
  if(type==='wave'||type==='lift'){
   w=size*(.24+.86*Math.sqrt(u))
   this.stamp(row,3,x,y,w,w*.31,a,0,1,4)
   if(row===0||row===2)for(let j=-1;j<=1;j+=2)g.lineStyle(.75,alt[row],a).lineBetween(x+j*w*.28,y+3,x+j*w*.5,y+2)
   return
  }
  const guard=['parry','blocked','fade'].includes(type)
  this.stamp(row,guard?3:1,x,y,w,w,Math.min(1,a*1.6),u*.4)
  if(type==='parry')g.lineStyle(.8,0xffdc72,a).strokeCircle(x,y,w*.55)
  if(['counter','ko','parry','guardbreak','grab'].includes(type))this.stamp(row,3,x,y,w*1.4,w*1.4,a*.76,-u)
  if(S.reduce)return
  for(let j=0;j<3+S.quality*3;j++){
   let rad=j*2.4,dx=Math.cos(rad)*size*.7,dy=Math.sin(rad)*size*.53
   g.lineStyle(.65,j%2?alt[row]:0xffefc6,a).lineBetween(x+dx*u,y+dy*u,x+dx*(u+.19*a),y+dy*(u+.19*a))
  }
 }
 burstTail(prev,row,d){
  this.stamp(row,0,prev.tip.x-4*d,prev.tip.y,16,17,.3,d*.2,d)
 }
 fighter(f,v){
  let g=this.ink,h=this.history[f.slot],row=ids.indexOf(f.id),c=colors[row],d=f.dir,x=f.x,y=f.y,t=f.t,m=f.d.moves[f.move],frame=F.frameOf(f),p=point(f,frame),rush=f.state==='dash'||m?.rush&&t<=m.wind
  const phase=this.tick*.17,ult=f.move==='ultimate',live=F.hitbox(f)
  const beat=f.clock%30,now=S.reduce?0:f.clock
  const sky=this.sky
  if(!f.out&&f.state!=='dead'){
   if(row===0){
    const glow=f.power||m?.pull, radius=glow?19:11
    if(glow||f.state==='idle'){
     sky.lineStyle(.8,c,.7).strokeEllipse(x,y-1,radius*2,5)
     if(glow)sky.lineStyle(1,0xffdf86,.86).strokeCircle(x,y-22,15)
     if(!S.reduce&&S.particles)for(let j=0;j<(glow?9:4);j++){
      const u=(now+j*13)%51/51
      sky.fillStyle(j%2?c:0xffdf86,1-u).fillRect(x+Math.cos(j*5+u)*radius,y-2-u*(glow?38:15),1.6,1.6)
     }
    }
    if((f.power||ult||f.state==='idle')&&!S.reduce){
     const intensity=f.power||ult?1:.55
     for(let ring=0;ring<2;ring++){
      let last
      for(let i=0;i<=18;i++){
       const a=i*.19+now*.09+ring*3.14
       const px=x+Math.cos(a)*(12+4*intensity),py=y-6-ring*10+Math.sin(a)*2-i*.29
       if(last)(Math.sin(a)>0?g:sky).lineStyle(.35+i*.036,i>14?0xfff6cb:c,intensity*i/19).lineBetween(...last,px,py)
       last=[px,py]
      }
     }
    }
    if(f.power>270&&!S.reduce){
      const age=300-f.power
      sky.lineStyle(1.8,c,1-age/30).strokeCircle(x,y-13,10+1.6*age)
      sky.fillStyle(0xffb632,.16*(1-age/30)).fillRect(x-12,y-125,24,125)
    }
    if(m?.pull&&t<m.wind){
     const u=1-t/m.wind
     g.lineStyle(.7,c,.8).strokeEllipse(x,y-10,m.pull*2*u,6+30*u)
     sky.fillStyle(0x241423,.94).fillCircle(x,y-15,11*(1-u)).lineStyle(1,c).strokeCircle(x,y-15,11*(1-u))
    }
    if(!S.reduce&&f.state==='idle'&&!f.crouch&&!f.land)v.body.y-=1.5+Math.sin(now*.09)
   }else if(row===1){
    if(f.charge>=60||ult)for(let j=0;j<4;j++){
     let a=x-d*(7+j*2),b=y-6-j*4
     sky.lineStyle(.9,j===2?0xffccb1:c,.85).lineBetween(a,b,a-d*(f.charge*.16+4),b+2)
    }
    if(!S.reduce&&f.state==='idle'&&!f.crouch)v.body.y-=Math.abs(Math.sin(now*.22))*1.1
   }else if(row===2){
    const strong=beat<=4||beat>=26
    for(let j=-4;j<=4;j++){
     const size=strong?4+Math.cos(j*3):1+Math.abs(Math.sin(j+now*.1))*2
     sky.fillStyle(strong?0xffebfb:c,.9).fillRect(x+j*2.5,y-size,1.5,size)
    }
    if(!S.reduce&&f.state==='idle'&&!f.crouch)v.body.y-=1.5*Math.max(0,1-beat/9)
    if(ult||m&&f.onBeat&&live)for(let j=1;j<4;j++)g.lineStyle(.7,c,.66).strokeEllipse(x,y-11,(ult?34:15)*j,9*j)
   }else{
    const col=f.hot?0xff7538:c
    if(f.move==='ascend'||f.state==='dash'){
     for(let j of [-1,1])sky.fillStyle(col,.75).fillTriangle(x+j*4-2,y-4,x+j*4+2,y-4,x+j*4-f.vx*2,y+6+now%4)
    }
    if(f.charge)for(let j=0;j<5;j++)g.fillStyle(col,j*20<f.charge?.95:.2).fillRect(x-7+j*3,y+2,2,1)
   }
  }
  v.ghosts.forEach((ghost,j)=>{
   const prev=h[2+j*2]
   ghost.setVisible(false)
   if(rush&&prev&&!S.reduce&&j<=S.quality)ghost.setVisible(true).setTexture('trace'+f.id,prev.frame).setOrigin(.5,.9).setFlipX(d<0).setTintFill(c).setAlpha(.36-j*.09).setPosition(prev.x,prev.y)
  })
  if(rush&&!S.reduce){
   for(let i=0;i<3+S.quality;i++){
    let a=x-d*(6+i*2),b=y-5-i*3
    g.lineStyle(row===0?1.5:.6,i%2?alt[row]:c,.8).lineBetween(a,b,a-d*(5+(t+i*7)%13),b+(row===1?2:0))
   }
  }
  if(!S.reduce&&f.state==='air'&&f.vy>6)for(let j=-1;j<=1;j+=2)
    g.lineStyle(.55,alt[row],.6).lineBetween(x+j*5,y-18,x+j*6,y-32)
  if(!S.reduce&&f.state==='down'&&!f.ground&&h.length>2){
    let a=h[h.length-1];g.lineStyle(1.1,c,.55).lineBetween(x,y-13,a.x,a.y-13)
  }
  if(f.shield){
   G.shieldArt(this,f)
   this.stamp(3,3,x,y-13,39,39,.9,phase*.08,1,7)
   for(let i=-2;i<=2;i++){
    let X=x+d*(15-i*i),Y=y-13+i*5
    g.lineStyle(.45,0x87ffff,.7).strokePoints(Array.from({length:6},(_,j)=>({x:X+3*Math.cos(j*pi/3),y:Y+3*Math.sin(j*pi/3)})),true)
   }
  }
  for(let q of f.shots){
   let X=q.x,Y=q.y,r=q.r
   G.projectileArt(this,q,row)
   if(q.kind==='orbital'){
    const target=Y+120
    if(q.delay){
     g.lineStyle(.65,0xff8049,.9).strokeEllipse(X,target,30,7).lineBetween(X,target-130,X,target)
     g.lineStyle(1,c,.9).strokeEllipse(X,target,30+q.delay*2,7+q.delay*.4)
    }else{
     g.fillStyle(c,.32).fillRect(X-15,Y-110,30,110).fillStyle(0xe8ffff,.86).fillRect(X-3,Y-98,6,98)
     g.lineStyle(1,c).strokeCircle(X,Y,r)
    }
   }else if(q.kind==='mine'){
    let tint=q.delay?0xffcb67:0xff3b69
    this.stamp(3,3,X,Y+1,13,6,.9)
    g.fillStyle(0x0b1535).fillRoundedRect(X-4,Y-2,8,5,1).lineStyle(.7,c).strokeRoundedRect(X-4,Y-2,8,5,1)
    g.fillStyle(tint,.75+.25*Math.cos(phase)).fillRect(X-2,Y-2,4,2)
    if(!q.delay)g.lineStyle(.5,tint,.6).lineBetween(X,Y-3,X,Y-7)
   }else if(q.kind==='drone'){
    if(!this.targets.has(q))this.targets.set(q,Y+65);let target=this.targets.get(q)
    if(Y<=target){
     g.lineStyle(.5,0xff9350,.8).lineBetween(X,Y,X,target).strokeEllipse(X,target,17,5).lineBetween(X-12,target,X+12,target)
    }
    this.stamp(3,2,X,Y-r*.58,r*4,r*2.4,.95,pi/2)
   }else{
    if(S.reduce)this.stamp(row,2,X-Math.sign(q.vx)*r*.53,Y,r*3.6,r*2.5,1,0,q.vx)
    if(row===2)this.stamp(2,3,X,Y,22,22,.6,phase*.2)
   }
   if(this.s.debug)g.lineStyle(.4,0xff6644).strokeRect(X-r,Y-r,2*r,2*r)
  }
  if(G.LAB?.pins&&!G.LAB.raw){
   for(let [name,[dx,dy]] of Object.entries(G.ANCHORS[f.id][frame]))g.fillStyle(name==='tip'?0xffe900:0x7cffbe).fillCircle(x+dx*d,y+dy,name==='tip'?1.4:.65)
  }
  if(!m)return
  G.powerFX(this,f,row,p,c)
  G.castArt(this,f,row,p)
  if(t<m.wind&&['special','skill','ultimate','lift'].includes(f.move)){
   let u=t/m.wind,w=5+u*(ult?15:7)
   this.stamp(row,3,p.x,p.y,w,w,.9,phase*.4)
   if(ult)this.stamp(row,3,x,y-13,53-u*20,53-u*20,.6,-phase*.4,1,4)
  }
  if(!live&&!(m.shot&&t===m.wind)){
   if(h.length>1&&h[1].active&&!m.shot)this.burstTail(h[1],row,d)
   return
  }
  if(h.length)h[0].active=true
  const up=f.move==="lift"||f.move==="ascend",kick=['air','kick','low'].includes(f.move)
  let radius=m.grab?10:kick?24:m.heavy?21:14
  if(!S.reduce){
   let prev=p
   for(let j=1;j<h.length&&j<=4+S.quality;j++){
    const q=h[j].tip
    let a=1-j/8
    const mx=(prev.x+q.x)/2+(prev.y-q.y)*.23*d,my=(prev.y+q.y)/2+(q.x-prev.x)*.23*d
    let X=prev.x,Y=prev.y
    for(let k=1;k<=4;k++){
     const u=k/4,v=1-u,nx=v*v*prev.x+2*u*v*mx+u*u*q.x,ny=v*v*prev.y+2*u*v*my+u*u*q.y
     g.lineStyle(2.8*a,c,a*.53).lineBetween(X,Y,nx,ny).lineStyle(.55,alt[row],a).lineBetween(X,Y,nx,ny)
     X=nx;Y=ny
    }
    prev=q
   }
  }
  if(S.reduce)this.stamp(row,0,p.x-d*radius*.25,p.y,radius,radius,.88,d*(up?-1.25:kick?-.35:.18),d)
  if(live&&(ult||m.slam)){
   let w=live.x2-live.x1
   this.stamp(row,3,x,y-12,w,w*.56,.77,0,1,4)
   if(ult&&S.reduce)this.stamp(row,1,x,y-12,w*.86,w*.66,.5,phase*.2,1,4)
   for(let j=-4;j<=4;j++){
    const X=x+w*j*.1,H=4+12*Math.abs(Math.cos(j+phase))
    if(row===2)g.fillStyle(j%2?c:alt[row],.49).fillRect(X,y-H,2,H)
    if(row===0)g.fillStyle(j%2?c:alt[row],.64).fillRect(X-3,y-H*1.5,6,1)
    if(row===3)g.lineStyle(.5,c,.7).lineBetween(X,y-2,X,y-2-H)
   }
  }
  if(S.reduce)return
  if(m.grab){
    for(let j=-1;j<=1;j+=2)g.lineStyle(.6,alt[row],.85).lineBetween(x+d*3,y-13+j*3,p.x,p.y+j*2)
  }
  if(m.slam&&row===0)for(let j of [-1,1]){
    for(let k=0;k<5;k++)g.lineStyle(.8,k%2?c:alt[row],.9).lineBetween(x+j*5*k,y+(k%2)*3,x+j*5*(k+1),y+((k+1)%2)*3)
  }
  for(let i=0;i<2+S.quality;i++){
   let X=p.x-d*i*3,Y=p.y+Math.sin(t+i*4)*6
   if(row===0)g.fillStyle(i%2?alt[row]:c,.9).fillRect(X,Y,4,1).lineStyle(.55,alt[row],.75).lineBetween(X,Y,p.x,p.y)
   if(row===1)g.lineStyle(.8,i%2?alt[row]:c,.84).lineBetween(p.x,p.y+i-2,X-d*6,Y)
   if(row===2)g.fillStyle(i%2?alt[row]:c).fillCircle(X,Y,1.15).fillRect(X+.5,Y-4,.65,4).fillRect(X+1,Y-4,1.8,.7)
   if(row===3)g.lineStyle(.5,c,.9).strokeRect(X,Y,1.8,1.8)
  }
 }
}
G.StageFX=StageFX
})(window)
