// Read move timing from the same definitions that resolve the hits.
(function(G){
 const lessons=[
 ['Move across the stage',f=>Math.abs(f.vx)>1],
 ['Jump, then jump again in the air',f=>!f.ground&&f.jumps===0],
 ['Use rising recovery',f=>f.riseUsed],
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
  if(!panel.querySelector('canvas')){
   panel.insertAdjacentHTML('beforeend','<aside><canvas width="256" height="160"></canvas><div></div></aside>')
   for(const row of panel.querySelectorAll('tbody tr'))row.onclick=()=>scene.inspect=row.dataset.move
  }
  const key=f.move||scene.inspect||'jab',move=f.d.moves[key]
  const t=Settings.reduce?move.wind:Math.floor(performance.now()/33)%(move.total+16)
  const subject={id:f.id,state:'attack',d:f.d,move:key,t:Math.min(t,move.total-1),ground:!['ascend','forwardAir','air','dive'].includes(key)}
  const alt=Encore.pose(subject,scene.M),frame=alt<0?Fighter.frameOf(subject):alt,sheet=alt<0?f.d.sheet:'encore'
  const ctx=panel.querySelector('canvas').getContext('2d')
  if(ctx.last!==sheet+frame){
   ctx.clearRect(0,0,256,160);ctx.drawImage(scene.textures.get(sheet).getSourceImage(),frame%8*256,Math.floor(frame/8)*160,256,160,0,0,256,160);ctx.last=sheet+frame
  }
  panel.querySelector('aside div').textContent=move.title+' • '+(move.next?'On contact + 2f: '+Object.keys(move.next).join(' / '):'No chain cancel')
  if(panel.dataset.current!==key){
   panel.dataset.current=key
   for(const row of panel.querySelectorAll('tbody tr'))row.classList.toggle('current',row.dataset.move===key)
  }
 }
 function coach(scene){
  if(scene.take)return '1  Retry exchange   /   F2  Freeze   /   F3  Step'
  if(scene.route)return (scene.verdict||Routes.patterns[scene.M.ids[1]].label)+'   /   1 Retry   /   Shift + 1 Exit'
  if(scene.lesson==null)return '1  Reset     •     F2  Freeze     •     F8  Moves     •     Esc  All shortcuts'
  const key=id=>Input.bindings.label(Input.MAP[0][id][0])
  const pad=id=>Input.padOptions.name(0,id)
  const labels=Input.connected(0)?['Stick',pad(2),'↑ + '+pad(1),pad(6),pad(0)]:[key('left')+' / '+key('right'),key('up'),key('up')+' + '+key('lift'),key('block'),key('light')]
  const step=lessons[scene.lesson]
  if(!step)return 'Lesson complete • F9 to close'
  if(scene.M.phase==='fight'&&step[1](...scene.M.fighters))scene.lesson++
  return 'BASICS　'+Math.min(scene.lesson+1,5)+'/5　'+(lessons[scene.lesson]?lessons[scene.lesson][0]+'   ['+labels[scene.lesson]+']':'Complete!')+'　 /　 F9 skip'
 }
 const guide='<aside class="labGuide"><strong>TRAINING　 /　 SHORTCUTS</strong>'+[
  ['SETUP','1 Reset / retry','2 Toggle guard','3 Fill meter','4 Dummy +25%','5 Wall drill','6 Joey rage'],
  ['ANALYZE','F1 / ` Hitboxes','F2 Freeze / play','F3 Step frozen','F7 Guard after hit','F8 Move data','F10 DI + tech'],
  ['PRACTICE','F4 Record P2 / stop','F6 Loop recording','F9 Basics / exit','Shift+1 Route / exit','Shift+2 Last replay']
 ].map(([h,...rows])=>'<section><b>'+h+'</b>'+rows.map(r=>'<div>'+r+'</div>').join('')+'</section>').join('')+
 '<small>Use Alt with a bound number. Recording needs free practice. Replay limits drill controls.</small></aside>'
 G.Drills={draw,coach,guide}
})(window)
