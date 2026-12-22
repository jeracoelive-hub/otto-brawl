(function(G){
const S=G.Settings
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
   if(n>=2)text.setText(['GLITCH\n// 01','REDLINE\nBOXING','LIVE!\nENCORE','NOVA\nTECH'][n-2]).setTint(0xffffff)
  })
  if(!on)return
  if(s.M.arena==='train'){
   const x=(t%900)*1.35-455
   for(let car=0;car<5;car++){
    const left=x+car*91
    g.fillStyle(0x183047,.94).fillRoundedRect(left,216,89,28,4)
    g.fillStyle(0xdda846,.8).fillRect(left,237,89,2)
    for(let i=0;i<6;i++)g.fillStyle(0x89d8de,.42).fillRect(left+4+i*14,221,10,9)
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
})(window)
