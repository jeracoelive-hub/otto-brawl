// Locations in world units relative to the lead fighter's feet, facing right.
(function(G){
const tips={
 joey:[[7,-19],[10,-20],[15,-17],[14,-13],[7,-7],[1,-32],[9,-2],[6,-3],[6,-15],[15,-18],[6,-7],[7,-30],[8,-17],[7,-30],[8,-18],[6,-12]],
 nick:[[7,-18],[7,-18],[14,-19],[14,-17],[6,-5],[8,-19],[16,-19],[6,-15],[6,-16],[17,-15],[7,-14],[4,-29],[4,-25],[6,-2],[15,-18],[8,-31]],
 landon:[[10,-21],[5,-25],[15,-19],[15,-13],[12,-13],[14,-3],[7,-31],[12,-2],[8,-16],[10,-16],[15,-12],[6,-30],[9,-23],[10,-23],[9,-14],[3,-25]],
 logan:[[7,-19],[7,-18],[13,-19],[11,-21],[6,-10],[6,-2],[9,-17],[14,-15],[7,-13],[11,-14],[13,-15],[5,-2],[5,-17],[4,-32],[12,-19],[6,-1]]
}
for(const [id,coords] of Object.entries(tips)){
 const a=G.ANCHORS[id],offset=id==='joey'?56:16
 if(offset===16)for(let i=0;i<16;i++)a[i]={tip:[i===9?7:5,-19]}
 coords.forEach((tip,i)=>a[offset+i]={tip})
}
G.cinematic=(f,row)=>{
 if(G.Settings.reduce||G.Settings.dim||!G.ASSETS.cutins)return
 const host=document.querySelector('#ui')
 if(!host)return
 const el=document.createElement('div'),label=document.createElement('small')
 el.className='superStrip slot'+f.slot
 host.querySelector('.superStrip.slot'+f.slot)?.remove()
 el.style.backgroundImage='linear-gradient(90deg,#060619ed,transparent 66%),url("'+G.ASSETS.cutins+'")'
 el.style.backgroundPosition='center,center '+row*100/3+'%'
 el.style.color=['#ffca58','#ff545d','#ff83ed','#64f7ff'][row]
 label.textContent=f.id+'  /  Ultimate'
 el.append(label,f.d.moves.ultimate.title)
 el.addEventListener('animationend',()=>el.remove(),{once:true})
 host.append(el)
 setTimeout(()=>el.remove(),1000)
}
G.powerFX=(fx,f,row,p,c)=>{
 const S=G.Settings
 if(S.reduce)return
 const m=f.d.moves[f.move],ult=f.move==='ultimate',t=f.t-m.wind
 const charge=t<0,progress=charge?f.t/m.wind:Math.min(1,t/(ult?22:m.heavy?14:9))
 if(progress>=1)return
 const g=fx.sky,d=f.dir,x=f.x,y=f.y-14,phase=fx.tick*.19
 const a=(S.dim?.32:1)*(charge?.25+.75*progress:1-progress)
 const scale=ult?2.2:m.heavy?1.36:1
 const count=S.quality&&S.particles?16:8
 const line=(x1,y1,x2,y2,w,color,opacity)=>g.lineStyle(w,color,a*opacity).lineBetween(x1,y1,x2,y2)
 if(row===0){
  // A tilted accretion disc contracts into the palm. Its fragments reverse on release.
  const slam=['kick','low','dive'].includes(f.move)
  const cx=ult?x:slam?x+d*8:p.x,cy=ult?y:slam?f.y-2:p.y
  const r=scale*(charge?20-15*progress:6+22*progress)
  if(ult||f.move==='special'){
   g.fillStyle(0x090617,.94*a).fillCircle(cx,cy,r*.62)
   g.lineStyle(1.7,c,a).strokeCircle(cx,cy,r*.63)
   g.lineStyle(.6,0xfff8c9,a).strokeCircle(cx,cy,r*.72)
  }
  for(let i=0;i<count;i++){
   const b=i*6.283/count+phase*.46,dx=Math.cos(b)*d,dy=Math.sin(b)*.48-.29*Math.cos(b)
   const len=r*(1.2+.5*Math.sin(i*28))
   const u=cx+dx*len,v=cy+dy*len
   line(u,v,u+dy*5,v-dx*2,1.2,c,.92)
   if(!charge)line(u,v,u+dx*r*.46,v+dy*r*.46,.8,0xffefaa,.8)
   if(ult||slam)g.fillStyle(0xffc04b,a).fillTriangle(u-1,v,u+2,v-2,u+1,v+1)
  }
  if(!charge&&(slam||ult)){
   for(let j=-1;j<=1;j+=2)for(let i=0;i<5;i++){
    const z=cx+j*r*i*.28,h=f.y-1
    line(z,h,z+j*r*.27,h-3-(i%3)*3,1.4,c,.98)
   }
  }
 }else if(row===1){
  // Tapered speed cuts trail the strike.
  for(let i=0;i<(ult?count:5);i++){
   const h=y+((i*13)%29)-14,u=x+d*((i*7+fx.tick*3)%23-10)
   g.fillStyle(i%3?c:0xffbd77,a*.76).fillTriangle(u,h,u-d*scale*(13+i%5*4),h+3,u,h+1.5)
  }
  if(!charge)for(let j=0;j<(ult?3:1);j++){
   for(let i=0;i<10;i++){
    const b=i*.21-1.4+progress*.85-j*.38,r=18+j*6+progress*7
    line(x+d*Math.cos(b)*r,y+Math.sin(b)*r,x+d*Math.cos(b+.22)*r,y+Math.sin(b+.22)*r,3-i*.25,j===1?0xffcc8e:c,1)
   }
  }
 }else if(row===2){
  for(let j of [-1,1]){
   if(ult)g.fillStyle(j<0?c:0x64dfff,a*.25).fillTriangle(x+j*22,f.y,x+j*60*Math.cos(phase*.4)-13,y-88,x+j*60*Math.cos(phase*.4)+13,y-88)
   for(let i=1;i<=count/2;i++){
    const h=scale*(2+9*Math.abs(Math.sin(i*.82-phase)))
    g.fillStyle(i%3?c:0x65eaff,a*.76).fillRect(x+j*(5+i*scale*3),f.y-h,2,h)
   }
   if(!charge)g.lineStyle(1.2,c,a).strokeEllipse(x+j*progress*20*scale,y,scale*7,scale*21)
  }
 }else{
  const cx=ult?x:p.x,cy=ult?y:p.y
  for(let j=0;j<(ult?3:1);j++){
   const r=scale*(charge?15-progress*9:7+progress*10)+j*5
   for(let i=0;i<6;i++){
    const b=i*Math.PI/3+phase*(j%2?-.5:.5)
    line(cx+r*Math.cos(b),cy+r*Math.sin(b),cx+r*Math.cos(b+.88),cy+r*Math.sin(b+.88),j?.65:1.3,j===1?0xffffff:c,.95)
   }
  }
  if(ult&&!charge)for(let i=-2;i<=2;i++)line(x+i*12,f.y,x+i*15,y-90,1.6,c,.64)
 }
}
})(window)
