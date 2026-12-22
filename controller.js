// Standard browser layout uses physical positions, independent of printed letters.
const padOptions={tap:false}
try{padOptions.tap=localStorage.getItem('otto.tapJump')==='on'}catch{}
const extra=['walk','slow','burst','low','rise','aimLeft','aimRight','evade','smash','hopAttack']
function poll(){
 let list=[]
 try{list=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false)}catch{}
 const time=performance.now()
 // Reserve occupied slots first so unplugging P1 never transfers P2 mid-match.
 for(const s of pads){
  if(!list.some(p=>p.index===s.index)){
   s.index=null;s.now={};s.edge={};s.flick=0;s.until=0;s.armed=true;s.tap=false
  }
 }
 for(const p of list){
  if(pads.some(s=>s.index===p.index))continue
  const open=pads.find(s=>s.index==null)
  if(open)open.index=p.index
 }
 for(const s of pads){
  const p=list.find(p=>p.index===s.index)
  if(!p)continue
  const old=s.now, edge=s.edge
  const button=i=>p.buttons[i]?.pressed||p.buttons[i]?.value>.32||false
  const axis=i=>Math.max(-1,Math.min(1,p.axes[i]||0))
  const x=button(14)?-1:button(15)?1:axis(0)
  const y=button(12)?-1:button(13)?1:axis(1)
  const ax=Math.abs(x),ay=Math.abs(y),rx=axis(2),ry=axis(3)
  const vertical=ay>.52&&ay>ax
  const dir=vertical?(y<0?'up':'down'):ax>.42?'side':'neutral'
  const attack=button(0),special=button(1),jump=button(2)||button(3)
  const block=button(6)||button(7),grab=button(4)||button(5)
  const now={
   left:x<-(old.left?.18:.25),right:x>(old.right?.18:.25),
   down:y>(old.down?.46:.63)&&ay>=ax*.86,
   navUp:y<-(old.navUp?.32:.54),navDown:y>(old.navDown?.32:.54),
   navLeft:x<-(old.navLeft?.32:.54),navRight:x>(old.navRight?.32:.54),
   walk:ax<.76,slow:ax<.48,block,grab,jump,ok:attack,back:special||button(8),
   start:button(9),specialButton:special,ultimate:button(11),dashButton:button(10)
  }
  for(const key of ['navUp','navDown','navLeft','navRight','left','right','start','ok','back','block','down']){
   if(now[key]&&!old[key])edge[key]=true
  }
  if(ax<.34||x*old.x<0)s.neutral=time
  const flick=ax>=.8&&(!old.x||Math.abs(old.x)<.8||x*old.x<0)&&time-(s.neutral??time)<=90
  if(flick){s.flick=Math.sign(x);s.until=time+85;edge.burst=true}
  now.x=x
  if(y>-.38)s.tap=false
  const tap=padOptions.tap&&y<-.84&&!s.tap
  if(tap)s.tap=true
  now.up=jump||!!(padOptions.tap&&s.tap&&y<-.38)
  if((jump&&!old.jump)||tap)edge.up=true
  const hit=attack&&!old.ok,cast=special&&!old.specialButton
  const magnitude=Math.max(Math.abs(rx),Math.abs(ry))
  if(magnitude<.38)s.armed=true
  const stick=magnitude>.72&&s.armed
  if(stick)s.armed=false
  const aim=v=>{if(Math.abs(v)>.4)edge[v<0?'aimLeft':'aimRight']=true}
  if((now.ultimate&&!old.ultimate)||(cast&&attack)||(hit&&special)){
   edge.ult=true
  }else if((grab&&!old.grab)||(hit&&block)){
   edge.grab=true
  }else if(stick){
   if(Math.abs(ry)>Math.abs(rx))edge[ry<0?'lift':'low']=true
   else{edge.smash=true;aim(rx)}
  }else if(cast){
   if(dir==='up'){edge.rise=true;delete edge.up}
   else if(dir==='down')edge.skill=true
   else if(dir==='side'){edge.drive=true;aim(x)}
   else edge.special=true
  }else if(hit){
   if(jump&&!old.jump){edge.hopAttack=true;delete edge.up}
   else if(dir==='up'){edge.lift=true;if(tap)delete edge.up}
   else if(dir==='down')edge.low=true
   else if(dir==='side'&&s.until>=time&&s.flick===Math.sign(x)){edge.smash=true;aim(x)}
   else edge.light=true
  }else if((now.dashButton&&!old.dashButton)||(block&&flick)){
   edge.dash=true;aim(x)
  }else if(block&&!old.block)edge.evade=true
  s.now=now
 }
}
