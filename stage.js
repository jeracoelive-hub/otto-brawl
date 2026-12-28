(function(G){
const S=G.Settings
// Static trim lives below the collision surface, leaving the fighter silhouettes clear.
function trim(scene,rail){
 const g=scene.add.graphics().setDepth(1.15)
 for(const {x,y,w,solid} of CFG.arenas[scene.M.arena]){
  const ink=rail?0x0d1628:0x481e31,accent=rail?0xffc751:0xffde86
  for(const side of [0,1]){
   const a=side?x+w-7:x
   g.fillStyle(ink).fillRect(a,y+1,7,solid?12:5)
   g.fillStyle(accent).fillRect(a+1,y+1,5,2)
   if(solid){
    for(let i=0;i<2;i++)g.fillTriangle(a+1,y+4+4*i,a+6,y+4+4*i,a+3.5,y+7+4*i)
   }
  }
  if(!solid)continue
  if(rail){
   for(let j=x+9;j<x+w-12;j+=8){
    g.fillStyle(ink).fillRect(j,y+2,8,4)
    g.fillStyle(accent).fillTriangle(j,y+6,j+4,y+2,j+6,y+6)
   }
   for(let j=x+22;j<x+w-20;j+=40){
    g.fillStyle(ink).fillRect(j-9,y+14,19,6)
    for(let k=0;k<5;k++)g.fillStyle(0x56c9cb,.8).fillRect(j-7+k*3,y+15,1,4)
   }
  }else{
   for(let j=x+18;j<x+w-12;j+=26){
    g.fillStyle(ink).fillRect(j-1,y+8,2,11)
    g.fillStyle(0x612932).fillRect(j-4,y+15,8,10)
    g.fillStyle(0xf99347).fillRect(j-3,y+16,6,7)
    g.fillStyle(accent).fillRect(j-1,y+16,2,6)
    g.fillStyle(ink).fillRect(j-5,y+14,10,2).fillRect(j-2,y+25,4,2)
   }
  }
 }
}
class Midnight{
 constructor(s){
  this.s=s
  this.pan=s.add.image(320,180,'city').setDepth(-4)
  this.dark=s.add.rectangle(320,180,1600,900,0x080725,.33).setDepth(-3)
  this.far=s.add.graphics().setDepth(-2)
  this.motion=s.add.graphics().setDepth(-1)
  this.glow=s.add.graphics().setDepth(1.5)
  const g=this.far
  for(let x=0;x<660;x+=34){
   g.fillStyle(0x100f2b).fillRect(x,249,3,110).fillTriangle(x,249,x+13,249,x,266)
   g.lineStyle(.6,0x515282).lineBetween(x,249,x+34,266)
  }
  g.fillStyle(0x16112b).fillRect(-40,246,730,4).fillStyle(0x806287).fillRect(-40,246,730,.8)
  for(let x=0;x<660;x+=12)g.fillStyle(0xfeaf73,.74).fillRect(x,248,3,.6)
  if(s.M.arena==='train'){
   this.dark.setFillStyle(0x03132c,.51)
   for(let x=30;x<660;x+=116){
    g.fillStyle(0x102033).fillRect(x,65,5,240).fillTriangle(x,136,x,96,x+44,96)
    g.fillStyle(0x324256).fillRect(x,96,111,3).fillStyle(0xffce75,.8).fillRect(x+12,100,56,1.4)
    g.lineStyle(1,0x161429).lineBetween(x,115,x+116,123)
   }
   g.fillStyle(0x07142b).fillRect(0,248,640,7)
   this.station=s.add.text(320,143,'03    /    LAST TRAIN    →',{fontFamily:'monospace',fontSize:'30px',color:'#ffdb89',backgroundColor:'#0a1021'}).setScale(.32).setOrigin(.5).setDepth(-1.6)
  }
  this.ads=[]
  for(const x of [137,503]){
   g.fillStyle(0x100e26).fillRect(x-25,190,50,30).fillRect(x-19,220,2,50).fillRect(x+17,220,2,50)
   g.lineStyle(.8,0x74396c).strokeRect(x-24,191,48,28)
   const logo=s.add.image(x,205,'brand').setDisplaySize(44,27).setDepth(-1.5)
   const text=s.add.text(x,205,'',{fontFamily:'monospace',fontStyle:'bold',fontSize:'20px',align:'center',color:'#8ef8ff'}).setScale(.31).setOrigin(.5).setDepth(-1.4)
   this.ads.push({logo,text})
  }
  this.ads[0].logo.setVisible(true);s.sign=this.ads[0].logo
  for(let [i,p] of CFG.arenas[s.M.arena].entries()){
   const {x,y,w,h}=p
   if(p.solid){
    s.add.image(x+w/2,y+h/2,'deck').setDisplaySize(w,h).setFlipX(i===1).setDepth(1)
    g.fillStyle(0x17132a).fillRect(x+10,y-6,19,6).fillRect(x+w-20,y-6,12,6)
    for(let j=1;j<5;j++)g.fillStyle(0x493966).fillRect(x+11,y-j,15,.48)
   }else{
    s.add.image(x+w/2,y+h/2,'walkway').setDisplaySize(w,h).setDepth(1)
    for(let a of [x+9,x+w-9])g.fillStyle(0x211936).fillTriangle(a-5,y+5,a+5,y+5,a,y+11).fillStyle(0xe647b8).fillRect(a-2,y+6,4,1)
   }
  }
  trim(s,true)
  this.rims=s.add.graphics().setDepth(1.3)
 }
 paint(){
  const s=this.s,cam=s.cameras.main,t=s.tickNo,on=S.ambient&&!S.reduce
  const z=cam.zoom,cx=cam.scrollX+cam.width/2,cy=cam.scrollY+cam.height/2
  const w=Math.max(410,1370/z,(cam.width+120)/z,(cam.height+84)*16/9/z),h=w*9/16
  if(this.station)this.station.setVisible((143-cy)*z+cam.height/2>124&&z<=3)
  this.pan.setPosition(cx-(cx-320)*.09,cy-(cy-212)*.07).setDisplaySize(w,h)
  this.dark.setAlpha(S.contrast?.57:.32)
  const r=this.rims.clear(),g=this.motion.clear(),b=this.glow.clear()
  for(let [i,p] of CFG.arenas[s.M.arena].entries()){
    const col=s.M.arena==='train'?(p.solid?0xffca53:0x90fdee):p.solid?0x80fcff:0xff79cc
    r.fillStyle(col,1).fillRect(p.x,p.y,p.w,.95)
    if(S.lights)r.fillStyle(col,.14).fillRect(p.x,p.y-1.3,p.w,3)
  }
  if(S.lights)for(let f of s.M.fighters){
    if(f.ground&&(f.move||f.shield||f.state==='dash'))for(let j=1;j<5;j++)b.fillStyle(f.d.color,.105).fillEllipse(f.x,f.y+1,j*9,j*1.1)
  }
  this.ads.forEach(({logo,text},i)=>{
   let n=on?Math.floor(t/270+i*2)%6:0
   logo.setVisible(n<2).setAlpha(on?.78+.07*Math.sin(t*.12):.86)
   text.setVisible(n>=2)
   if(n>=2)text.setText(['ASCEND\n// 01','REDLINE\nBOXING','LIVE!\nENCORE','NOVA\nTECH'][n-2]).setTint(0xffffff)
  })
  if(!on)return
  if(s.M.arena==='train'){
   const x=(t%900)*1.35-455
   for(let car=0;car<5;car++){
    const left=x+car*91
    g.fillStyle(0x183047,.94).fillRoundedRect(left,216,89,28,4)
    g.fillStyle(0xdda846,.8).fillRect(left,237,89,2)
    for(let i=0;i<6;i++){
     const a=left+4+i*14
     g.fillStyle((i+car)%3?0x8cdde6:0xf7bc78,.45).fillRect(a,221,10,9)
     if(S.quality&&i%2===car%2)g.fillStyle(0x162b40).fillCircle(a+6,226,1.5).fillRect(a+4,228,4,2)
    }
    for(const d of [16,58]){
     g.fillStyle(0x102236).fillRect(left+d,219,12,22)
     g.fillStyle(0x7399a7).fillRect(left+d+1,222,4,7).fillRect(left+d+7,222,4,7)
    }
    if(car===4&&S.lights)g.fillStyle(0xffdfa2).fillRect(left+84,234,4,2)
   }
   if(t%900===260&&this.lastSound!==t){this.lastSound=t;Audio8.play('train')}
   return
  }
  let train=(t%1170)*.94-227
  if(train<660){
   if(t%1170===330&&!G.LAB)Audio8.play('train')
   for(let j=0;j<4;j++){
    let x=train+j*48
    g.fillStyle(0x24224b).fillRoundedRect(x,237,47,9,2).fillStyle(0xd86399).fillRect(x,243,47,1)
    for(let v=0;v<8;v++)g.fillStyle(v%3?0xaac9de:0xffb05e,.73).fillRect(x+2+v*5.45,239,4,2.8)
    if(j===3)g.fillStyle(0xffffbb).fillRect(x+45,241,3,2)
   }
  }
  for(let x of [131,509]){
   g.fillStyle(0xff506e,.65+.32*Math.cos(t/15)).fillRect(x-1,188,2,1.5)
   if(S.particles)for(let j=0;j<5;j++){
    let u=((t+j*17)%85)/85
    g.fillStyle(0xb5d5ff,(1-u)*.13).fillEllipse(x-6+u*9,263-u*21,3+u*7,2+u*4)
   }
  }
  for(let x of [177,368])for(let j=0;j<4;j++){
   let a=t*.028+j*1.57
   b.lineStyle(2,0x9695c6,.24).lineBetween(x,300,x+Math.cos(a)*10,300+Math.sin(a)*11)
  }
 }
}
G.Midnight=Midnight
// Draw each architectural piece once at two texels per world unit.
function masonry(s,p,index){
 const {x,y,w,h,solid}=p,key='piazza-ledge-'+index
 if(!s.textures.exists(key)){
  const tex=s.textures.createCanvas(key,w*2,(solid?h:16)*2),c=tex.getContext()
  function box(col,u,v,a,b){c.fillStyle=col;c.fillRect(u,v,a,b)}
  const W=w*2,H=h*2,ink='#211629',gold='#f9bd54'
  let seed=index+71
  const rnd=n=>((seed=seed*16807%2147483647)%n)
  if(solid){
   box(ink,0,0,W,H)
   for(let j=0;j<13;j++)for(let i=-j%2*17;i<W;i+=34){
    const l=Math.max(2,i),d=Math.min(W-2,i+33)-l,t=22+j*14
    box(['#865044','#985747','#774041','#834745'][rnd(4)],l,t,d,13)
    box('#c17b55',l,t,d,2);box('#542e37',l,t+11,d,2)
    for(let a=0;a<6;a++)box('#693942',l+rnd(d-3),t+3+rnd(8),2,1)
   }
   for(const mid of [100,280]){
    for(let row=0;row<69;row++){
     const q=Math.floor(Math.sqrt(68**2-(68-row)**2))
     box(ink,mid-q,95+row,q*2,1)
    }
    box(ink,mid-68,164,136,16)
    for(let a=0;a<15;a++){
     c.save();c.translate(mid,95+68);c.rotate((a-7)*Math.PI/15)
     box('#402639',-10,-88,20,24);box(a%2?'#cd865c':'#e49f69',-9,-87,18,21)
     box('#ffce88',-9,-87,18,3);box('#965349',-9,-71,18,5);c.restore()
    }
    for(let a=-48;a<=48;a+=12){
     const v=173-Math.floor(Math.sqrt(58**2-a*a))
     box('#372338',mid+a,v,3,180-v);box('#633440',mid+a,v,1,180-v)
    }
    box('#492b38',mid-12,72,24,29);box('#e9a662',mid-10,72,20,24);box('#ffe19e',mid-10,72,20,4)
    box('#954039',mid-6,79,12,12);box(gold,mid-3,82,6,6)
   }
   for(let u of [3, W-31,176]){
    box('#493041',u,46,28,134)
    for(let j=0;j<8;j++){
     box('#b0614a',u+2,49+j*17,24,16);box('#e9a262',u+2,49+j*17,5,16)
     box('#763846',u+20,49+j*17,6,16)
    }
    box(ink,u-3,32,34,17);box('#d7965f',u-2,35,32,8)
    box('#ffe5ab',u-2,35,32,2)
   }
   box(ink,0,0,W,36);box('#894332',2,5,W-4,16)
   for(let i=2;i<W-2;i+=29){
    const d=Math.min(W-i-2,28)
    box('#e6a368',i,4,d,9);box('#ffe2a1',i,4,d,3);box('#c17753',i,13,d,4)
   }
   box('#b25f3f',2,27,W-4,5);box(gold,2,27,W-4,1)
   for(let u=7;u<W-4;u+=13)box('#d88846',u,21,6,3)
   for(const root of [39,53,132,154,226,307,327,342]){
    const n=6+rnd(22)
    for(let i=0;i<n;i++){
     const a=root+Math.floor(Math.sin(i*.65)*4)+rnd(7),b=31+i*2
     box('#16252a',a-2,b-1,10,6);box('#257358',a,b,6,4)
     box(rnd(6)?'#94b846':'#ff6354',a,b,4,2)
    }
   }
   for(const u of [0,W-4]){box('#ffb84e',u,0,4,18);box('#ffedaa',u,0,4,9)}
  }else{
   const red=index===4
   for(let u of [8,W-24]){
    box(ink,u,10,16,9);box(ink,u+4,19,8,7)
    box('#99533e',u+4,10,8,10);box(gold,u+5,19,6,3)
   }
   box(ink,0,0,W,13)
   for(let i=0;i<W;i+=10){
    const light=i%20!==0
    box(ink,i+1,12,8,3)
    box(light?'#ffe2ac':red?'#ef5138':'#14a697',i+1,3,9,6)
    box(light?'#cb926c':red?'#a42c35':'#116066',i+1,9,9,2)
    box(light?'#cb926c':red?'#a42c35':'#116066',i+2,11,6,2)
   }
   box(gold,0,2,W,1)
  }
  box('#fff5b4',0,0,W,2)
  tex.refresh()
 }
 s.add.image(x,y,key).setOrigin(0).setScale(.5).setDepth(1)
}
class Piazza{
 constructor(s){
  this.s=s
  this.pan=s.add.image(320,180,'piazza').setDepth(-5)
  this.air=s.add.graphics().setDepth(-4)
  this.tint=s.add.rectangle(320,180,1,1,0x140f2d).setDepth(-3)
  trim(s,false)
  this.rim=s.add.graphics().setDepth(1.2)
  CFG.arenas[s.M.arena].forEach((p,i)=>masonry(s,p,i))
 }
 paint(){
  const s=this.s,c=s.cameras.main,z=c.zoom,t=s.tickNo||0
  const cx=c.scrollX+c.width/2,cy=c.scrollY+c.height/2
  const w=Math.max(c.width*1.10/z,c.height*1.125*16/9/z,340),h=w*9/16
  const x=cx-Math.max(-w*.04,Math.min(w*.04,(cx-320)*.105))
  const y=cy-Math.min(h*.052,Math.max(-h*.04,(cy-180)*.19))
  this.pan.setPosition(x,y).setDisplaySize(w,h)
  this.tint.setPosition(cx,cy).setDisplaySize(w*1.3,h*1.3).setAlpha(S.contrast?.53:.235)
  const g=this.air.clear().setPosition(x-w/2,y-h/2).setScale(w/800)
  const rim=this.rim.clear()
  if(S.contrast)for(const p of CFG.arenas[s.M.arena])rim.fillStyle(0xffffff).fillRect(p.x,p.y,p.w,1.3)
  if(S.reduce||!S.ambient)return
  if(S.lights)for(const [a,b] of [[193,61],[289,77],[387,84],[502,71],[576,61]]){
   const glow=.76+.18*Math.sin(t*.055+a)+.06*Math.cos(t*.19+b)
   for(let i=1;i<=3;i++)g.fillStyle(0xffc64e,.11*glow).fillCircle(a,b,9*i)
   g.fillStyle(0xfff8ad,.5*glow).fillRect(a-4,b-6,8,12)
  }
  // Waterfalls are attached to the painted tiers in backdrop coordinates.
  for(let [a,b,l,d] of [[410,181,20,10],[410,203,24,26],[410,235,45,48],[343,293,23,8],[474,293,23,8]]){
   for(let i=0;i<10;i++){
    const u=((t*1.8+i*17)%l)/l,side=i%2?1:-1
    const px=a+side*(d*(.78+.05*(i%5))+(d>8?5:1)*Math.sqrt(u))
    g.fillStyle(i%3?0xe9ffff:0x7cdfff,.7*(1-u*.6)).fillRect(Math.round(px),b+Math.floor(u*l),1.5,3)
   }
  }
  if(S.quality&&S.lights&&!S.dim&&!S.contrast){
   for(let i=0;i<6;i++){
    const angle=(t*.01+i)*2
    const u=410+Math.round(Math.sin(angle)*55)
    g.fillStyle(0xfff7cc,.45).fillRect(u,306+i%3*3,6,1)
   }
  }
  if(!S.particles)return
  for(let i=0;i<(S.quality===0?9:25);i++){
   const age=(t*(.5+i%3*.13)+i*79)%390
   const px=(i*137+age*.56+Math.sin(age*.046+i)*13)%800
   const py=age+14*Math.sin(i+age*.017)
   g.fillStyle(i%3?0xff6383:0xfac551,.88*Math.min(1,age/30,(390-age)/34)).fillRect(px,py,2+2*Math.cos(age*.12)**2,2)
  }
  for(let i=0;i<3;i++){
   const a=(t*.54)%1060-109+i*15,b=114-29*Math.sin(a*.007)+i*6
   if(a<245||a>565)continue
   const flap=Math.round(3*Math.sin(t*.19+i))
   g.lineStyle(1.6,0x2d2941,.85).lineBetween(a-5,b-flap,a,b).lineBetween(a,b,a+5,b-flap)
  }
 }
}
G.Piazza=Piazza
})(window)
