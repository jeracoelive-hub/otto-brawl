// Alternate art deliberately follows the simulation. Never extend active frames.
;(function(G){
 const order=['joey','nick','landon','logan']
 function pose(f,m,reduced=false){
  if(f.out||f.defeat||f.rage||f.shift>=0)return -1
  const base=8*order.indexOf(f.id)
  if(f.victory){
   const age=170-m.timer
   return base+(reduced||age>25?3:age<10?7:4)
  }
  if(f.state==='hit'&&!f.broken&&f.t<(f.heavyHit?7:4))return base+2
  if(f.state==='down'&&!f.ground&&f.t<7)return base+2
  if(f.state!=='attack')return -1
  const key=f.move,d=f.d.moves[key],t=f.t-d.wind
  const strike={jab:1,jab2:1,drive:1,kick:6,lift:5,ascend:5,forwardAir:1}[key]
  if(strike==null||d.barrier)return -1
  if(t<0)return !f.ground?-1:base+(t<-4?4:0)
  if(t<d.active)return base+strike
  if(t<d.active+4&&f.ground)return base+(strike===5?7:4)
  return -1
 }
 const styles=['Classic','Frost','Ember']
 function look(xp){return xp>=400?2:xp>=100?1:0}
 function palette(scene,key,style){
  if(!style)return key
  const name='kit'+style+'-'+key
  if(!scene.textures.exists(name)){
   const src=scene.textures.get(key).getSourceImage()
   const c=document.createElement('canvas');c.width=src.width;c.height=src.height
   const ctx=c.getContext('2d');ctx.drawImage(src,0,0)
   // Color the fabric shadows and strong accents. Keep skin highlights warm.
   const pixels=ctx.getImageData(0,0,c.width,c.height),a=pixels.data
   for(let i=0;i<a.length;i+=4){
    if(!a[i+3])continue
    const r=a[i],g=a[i+1],b=a[i+2],l=(r+2*g+b)/4
    if(l<15||r>g*1.12&&g>b*1.13&&l>50)continue
    const u=Math.min(1,l/120),v=Math.max(0,(l-120)/135)
    a[i]=(style===1?45:246)*u+v*200;a[i+1]=(style===1?175:85)*u+v*160;a[i+2]=(style===1?224:31)*u+v*200
   }
   ctx.putImageData(pixels,0,0)
   scene.textures.addSpriteSheet(name,c,{frameWidth:256,frameHeight:160})
  }
  return name
 }
 G.Encore={pose,styles,look,palette}
})(typeof window==='undefined'?globalThis:window)
