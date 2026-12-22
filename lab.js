// Read move timing from the same definitions that resolve the hits.
(function(G){
 const lessons=[
 ['Move across the roof',f=>Math.abs(f.vx)>1],
 ['Jump, then jump again in the air',f=>!f.ground&&f.jumps===0],
 ['Use rising recovery • Up + B or Jump + Lift',f=>f.riseUsed],
 ['Hold guard on the ground',f=>f.state==='block'],
 ['Land a hit on the dummy',(_,op)=>op.damage>0]
 ]
 function draw(scene){
  const panel=document.getElementById('labMoves')
  if(!panel)return
  const f=scene.M.fighters[scene.take?.slot||0]
  if(!scene.showMoves){panel.hidden=true;return}
  panel.hidden=false
  if(panel.dataset.id!==f.id){
   panel.dataset.id=f.id
   const rows=Object.entries(f.d.moves).map(([k,m])=>{
    let n=0,first=null,last=0,active=0
    for(const [,duration,hit] of m.frames){
     if(hit){if(first===null)first=n;active+=duration;last=n+duration}
     n+=duration
    }
    const effect=m.shot||m.barrier
    return '<tr data-move="'+k+'"><th>'+m.title+'</th><td>'+(effect?m.wind:first)+'</td><td>'+(effect?(m.shot?'Shot':'Barrier'):active)+'</td><td>'+(effect?n-m.wind:n-last)+'</td><td>'+(m.barrier?'–':m.damage)+'</td><td>'+(m.cool||(k==='special'?100:'–'))+'</td></tr>'
   }).join('')
   panel.innerHTML='<strong>'+f.id.toUpperCase()+'　/　 MOVE DATA　 •　 60 TICKS PER SECOND</strong><table><thead><tr><th>MOVE</th><th>START</th><th>ACTIVE</th><th>END</th><th>DMG</th><th>COOL</th></tr></thead><tbody>'+rows+'</tbody></table><small>Base values • Projectiles show release timing • F8 closes</small>'
  }
  if(panel.dataset.current!==(f.move||'')){
   panel.dataset.current=f.move||''
   for(const row of panel.querySelectorAll('tbody tr'))row.classList.toggle('current',row.dataset.move===f.move)
  }
 }
 function coach(scene){
  if(scene.take)return '1  Retry exchange   /   F2  Freeze   /   F3  Step'
  if(scene.lesson==null)return 'F1  Boxes　 F2  Freeze　 F3  Step　 F4  Record　 F6  Loop　 F7  Guard after hit　 F8  Moves　 F9  Lesson'
  const step=lessons[scene.lesson]
  if(!step)return 'Lesson complete • F9 to close'
  if(scene.M.phase==='fight'&&step[1](...scene.M.fighters))scene.lesson++
  return 'BASICS　'+Math.min(scene.lesson+1,5)+'/5　'+(lessons[scene.lesson]?.[0]||'Complete!')+'　 /　 F9 skip'
 }
 G.Drills={draw,coach}
})(window)
