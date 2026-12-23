(function(G){
const R=G.CFG.rage,S=G.Settings,clamp=x=>Math.max(0,Math.min(1,x))
const eyes={"joeyRage":[[14,-112],[14,-112],[16,-112],[18,-54],[26,-90],[28,-78],[26,-92],[24,-80],[18,-68],[18,-70],[4,-78],[-4,-82],[12,-100],[-12,-78],[0,-114],[18,-54],[12,-116],[-8,-94],[-18,-102],[-68,-38],[-4,-114],[-4,-114],[-4,-114],[-4,-114],[6,-110],[10,-108],[12,-110],[16,-110],[-8,-94],[12,-52],[-12,-78],[-4,-114],[18,-56],[-18,-102],[18,-54],[2,-100],[12,-100],[12,-100],[-12,-78],[16,-110],[24,-90],[24,-80],[24,-90],[16,-96],[12,-102],[12,-102],[14,-94],[16,-96],[8,-92],[4,-94],[8,-92],[4,-94],[-32,-94],[18,-54],[24,-78],[12,-88],[12,-96],[4,-100],[-6,-82],[2,-74],[16,-52],[-2,-118],[4,-52],[12,-58],[14,-76],[24,-76],[16,-66],[4,-98],[-6,-116],[-4,-116],[8,-84],[12,-96],[12,-104],[8,-114],[14,-70],[12,-88],[12,-88],[12,-88],[12,-88],[12,-88]],"joeyShift":[[7,-109],[14,-100],[16,-83],[15,-64],[2,-116],[-2,-119],[-1,-122],[-4,-124],[-1,-126],[2,-127],[-3,-128],[-5,-126],[-3,-124],[14,-100],[14,-90],[14,-90]]}
function pose(t){
 if(t<R.hunch)return 0
 if(t<R.tear)return t<20?1:t<36?2:3
 if(t<R.burst)return 4+Math.floor((t-R.tear)/3)
 if(t<R.grown)return 8+Math.min(2,Math.floor((t-R.burst)/9))
 if(t<R.settle)return 11+((t>>2)&1)
 return t<R.soft?13:14
}
// Build rim masks from each pose once. Preserve the gold palette for player two.
function bake(scene,key){
 if(scene.textures.exists(key+'Rim'))return
 const src=scene.textures.get(key).getSourceImage()
 const canvas=document.createElement('canvas');canvas.width=src.width;canvas.height=src.height
 const ctx=canvas.getContext('2d'),add=s=>scene.textures.addSpriteSheet(key+s,canvas,{frameWidth:256,frameHeight:192})
 ctx.drawImage(src,0,0)
 const pixels=ctx.getImageData(0,0,canvas.width,canvas.height),b=pixels.data
 for(let i=0;i<b.length;i+=4)if(b[i+3]&&b[i]<104&&b[i]-b[i+2]<45){
  b[i+2]+=55;b[i+1]+=18
 }
 ctx.putImageData(pixels,0,0);add('Alt')
 const rim=document.createElement('canvas');rim.width=src.width;rim.height=src.height
 const g=rim.getContext('2d')
 for(const [blur,color] of [[14,'#ff7400'],[6,'#ffbe13'],[2,'#fff9ae']]){
  g.shadowBlur=blur;g.shadowColor=color;g.drawImage(src,0,0)
 }
 g.shadowBlur=0;g.globalCompositeOperation='destination-out';g.drawImage(src,0,0)
 scene.textures.addSpriteSheet(key+'Rim',rim,{frameWidth:256,frameHeight:192})
}
class RageArt{
 constructor(s){
  this.s=s
  for(const key of ['joeyRage','joeyShift'])bake(s,key)
  this.shade=s.add.rectangle(320,180,1200,900,0x090319).setDepth(2.4)
  this.back=s.add.graphics().setDepth(3.7)
  this.front=s.add.graphics().setDepth(8.4)
  this.layers=s.M.fighters.map((_,i)=>['Rim',''].map((suffix,j)=>s.add.image(0,0,'joeyRage'+suffix,0).setDepth(j?5.1+i:4.7).setOrigin(.5,.875).setVisible(false)))
 }
 draw(display){
  const s=this.s,g=this.front,b=this.back
  g.clear();b.clear();this.shade.setAlpha(0)
  this.layers.flat().forEach(v=>v.setVisible(false))
  const fs=s.M.fighters
  for(const real of fs){
   if(real.id==='joey')s.views[real.slot].body.setRotation(0)
   if(real.id!=='joey'||real.out||s.M.phase!=='fight')continue
   const i=real.slot,f=display!==s.M&&i===G.Arena?.slot?display.fighters[i]:real
   const body=s.views[i].body,t=real.shift,cut=t>=0,d=f.dir,clock=cut?t:f.clock
   const x=Math.round(f.x),y=Math.round(f.y),motion=!S.reduce,alpha=S.dim?.46:1
   if(!cut&&!real.rage&&!real.fade){
    if(real.damage<R.breathe||real.spent)continue
    const strong=real.damage>=R.sparks
    if(f.state==='idle'&&motion)body.y-=Math.sin(clock*(strong?.35:.23))*.65
    if(strong&&motion&&S.particles)this.gather(x,y,clock,.27)
    if(motion&&f.state==='idle'){
     const glow=.11+.08*Math.sin(clock*.22)
     b.fillStyle(0xffbf28,alpha*glow).fillEllipse(x,body.y-18,14,21)
     if(strong)body.setRotation(.013*Math.sin(clock*.3))
    }
    continue
   }
   const [rim,art]=this.layers[i]
   const frame=cut?pose(t):f.wall||f.kickTicks?72+(f.kickTicks?2:f.climb&&f.climb%10<7?1:0):G.Fighter.frameOf(f)
   const key=cut?'joeyShift':'joeyRage',flip=cut?d<0:body.flipX
   const a=real.fade?real.fade/R.fade:1
   const u=cut?clamp((t-R.hunch)/(R.burst-R.hunch)):1
   const settle=cut?clamp((t-R.blend)/(R.soft-R.blend)):1
   const X=x+(cut&&motion&&t<R.burst?u*Math.sin(t*2.4)*1.25:0)
   const Y=cut?y:body.y
   const size=.238*(.9+.1*a)*(cut&&t>=R.burst&&t<R.blend?1+.027*Math.sin(Math.PI*clamp((t-R.burst)/(R.blend-R.burst))):1)
   body.setAlpha(body.alpha*(1-a))
   for(const [sprite,suffix,opacity] of [[rim,'Rim',alpha*a*(.3+.7*u)],[art,i&&fs[0].id==='joey'?'Alt':'',a]]){
    sprite.setVisible(true).setTexture(key+suffix,frame).setPosition(X,Y).setScale(size).setFlipX(flip).setAlpha(opacity)
   }
   if(cut){
    this.shade.setAlpha((S.dim?.22:.56)*(1-.8*settle))
    if(t>=R.hunch&&t<R.burst&&motion&&S.particles)this.gather(x,y,t,u)
    if(t>=R.tear&&t<R.blend&&motion&&S.particles)this.scraps(x,y,t)
    if(t>=R.burst&&t<R.blastEnd)this.burst(x,y,t-R.burst,alpha)
   }
   if(cut&&t<R.tear)continue
   const [ex,ey]=eyes[key][frame],px=X+(flip?-1:1)*ex*size,py=Y+ey*size
   const phase=motion?Math.floor(clock/3):0
   if(frame!==19&&a>.12){
    g.fillStyle(0xffdb00,alpha*(.4+.1*Math.sin(phase))).fillCircle(px,py,1.1)
    g.fillStyle(0x3b1906,a).fillRect(px-.85,py-.52,1.7,1.04)
    g.fillStyle(0xffdb00,a).fillRect(px-.7,py-.36,1.4,.72)
    g.fillStyle(0xffffeb,a).fillRect(px-.32,py-.26,.64,.52)
    if(motion&&phase%4<2){
     const dx=flip?-1:1,r=Math.sin(phase*5)
     g.lineStyle(.38,0xffea28,a*alpha).lineBetween(px,py,px+dx*2,py+r).lineBetween(px+dx*2,py+r,px+dx*3,py-.6).lineBetween(px+dx*3,py-.6,px+dx*4,py+r)
    }
   }
   if(cut&&t<R.burst)continue
   const power=(1-.52*settle)*a*alpha
   if(motion&&S.particles)for(let k=0;k<26;k++){
    const z=(phase*2+k*13)%42,l=(k%2?1:-1)*(6+Math.sin(k*39+phase*.3)*4)
    b.fillStyle(k%3?0xffac10:0xfffbad,power*(1-z/44)).fillRect(x+l,y-z,1,1+k%4)
   }
   if(cut&&motion&&t<R.settle){
    const z=(t-R.burst)%26/26
    b.lineStyle(.7,0xffcf47,(1-z)*power).strokeEllipse(x,y-2,22+50*z,4+9*z)
   }
  }
 }
 gather(x,y,t,u){
  for(let i=0;i<16;i++){
   const v=(t+i*17)%48/48,X=x+Math.sin(i*39)*(21-9*u),Y=y-v*u*44
   this.back.fillStyle(i%3?0xffce4b:0x533344,(1-v)*.86).fillRect(X,Y,i%3?1:2,2)
  }
 }
 scraps(x,y,t){
  for(let i=0;i<20;i++){
   const v=t-[R.tear,R.burst,R.grown-10][i%3]-i%5
   if(v<0||v>32)continue
   const X=x+Math.sin(i*5)*(.75*v+6),Y=y-20-v*(.5+i%4*.32)+v*v*.065
   const a=Math.sin(v*.47+i)*2
   this.front.fillStyle(0x150f21,1-v/32).fillTriangle(X-a,Y-1,X+a,Y+2,X+2,Y-a)
  }
 }
 burst(x,y,t,alpha){
  const g=this.front,b=this.back,v=t/(R.blastEnd-R.burst),a=(1-v)*alpha
  if(!S.dim&&!S.reduce&&t<4)b.fillStyle(0xfff8d9,.52*(1-t/4)).fillRect(x-400,y-350,800,700)
  if(S.reduce)return
  for(let k=0;k<3;k++){
   const c=[0xff8720,0xffce31,0xfffadc][k]
   b.fillStyle(c,a*.37).fillRect(x-18+k*5,y-160,36-k*10,160)
   for(let i=0;i<12;i++){
    const angle=i*Math.PI/6+k*.18,r=(68-13*k)*(1-v*.6)
    b.fillStyle(c,a*.45).fillTriangle(x-5,y-23,x+6,y-13,x+r*Math.cos(angle),y-18+r*Math.sin(angle))
   }
   const z=clamp(v*1.5-k*.14)
   b.lineStyle(1,c,a).strokeEllipse(x,y-(k===2?19:1),z*122,z*(k===2?95:16))
  }
  for(const d of [-1,1]){
   let X=x+d*8,Y=y-40
   for(let i=0;i<7;i++){
    const nx=x+d*(10+i*3+Math.sin(i*8+(t>>2))*5),ny=Y+5
    g.lineStyle(.65,0xffea37,a).lineBetween(X,Y,nx,ny)
    if(i===3)g.lineBetween(nx,ny,nx+d*7,ny-5)
    X=nx;Y=ny
    b.lineStyle(.8,0x321829,a).lineBetween(x+d*i*5,y+i%2*3,x+d*(i+1)*5,y+(i+1)%2*3)
   }
   if(S.particles)for(let i=0;i<12;i++){
    const X=x+d*(8+t*(.48+.1*i)),Y=y-t*(.6+i%5*.54)+t*t*.075
    if(Y<y)g.fillStyle(0x52354a,a).fillRect(X,Y,2,1.6)
    g.fillStyle(0xffdaa2,a*.35).fillEllipse(X,y-2-i%3,5+v*9,3+v*6)
    b.lineStyle(.6,0xffda60,a).lineBetween(X,y-i*4,X+d*12,y-i*5)
   }
  }
 }
}
G.RageArt=RageArt
})(window)
