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
})(window)
