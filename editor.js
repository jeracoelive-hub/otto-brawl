function controls(back,where=root){
 const K=I.bindings
 const groups=[
 ['Movement & defense',['left','Move left','Stick ←'],['right','Move right','Stick →'],['up','Jump / double jump','A'],['down','Drop / fast fall','Down'],['dash','Dash','RB / B'],['block','Guard / parry','LB / LT'],['grab','Grab','LB + X']],
 ['Attacks',['light','Light','X'],['heavy','Heavy','Y'],['skill','Skill','RT'],['drive','Drive','R3'],['lift','Lift','L3'],['special','Special','Down + Y'],['ult','Ultimate','LB + Y']]
 ]
 const names=Object.fromEntries(groups.flatMap(g=>g.slice(1)))
 let draft=JSON.parse(JSON.stringify(I.MAP)),player=0,target=null,discard=false
 K.flush()
 page(`<section id="keyStudio" aria-label="Keyboard controls">
 <header><div><small>OTTO BRAWL　 /　 CONTROLS</small><h1>KEY <em>BINDINGS</em></h1></div>
 <nav><button data-p="0">Player 1 <span>+ Online</span></button><button data-p="1">Player 2 <span>Local</span></button></nav></header>
 <div class="kbGrid">${groups.map(([title,...rows])=>`<section><div class="kbRow kbTitle"><strong>${title}</strong><span>Gamepad</span><span>Primary</span><span>Alt key</span></div>${rows.map(([id,title,pad])=>`<div class="kbRow"><strong>${title}</strong><span>${pad}</span><button data-key="${id}" data-slot="0"></button><button data-key="${id}" data-slot="1"></button></div>`).join('')}</section>`).join('')}</div>
 <div class="kbInfo"><span>Esc　 Pause / back</span><span>F1　 Hitboxes</span><span>1–5　 Training</span><span>Wall climb　 Hold toward wall + jump</span></div>
 <footer><div><small id="kbState"></small><div role="status" aria-live="polite" id="kbHint"></div></div>
 <button data-act="reset">Reset both</button><button data-act="cancel">Back</button><button data-act="save">Save changes</button></footer></section>`,'city keyboard',where)
 const panel=where.querySelector('#keyStudio')
 const buttons=[...panel.querySelectorAll('button')]
 const cancel=panel.querySelector('[data-act=cancel]')
 const save=panel.querySelector('[data-act=save]')
 const dirty=()=>JSON.stringify(draft)!==JSON.stringify(I.MAP)
 function draw(msg,success=false){
  panel.listening=!!target
  panel.dataset.player=player
  for(const b of buttons){
   const {p,key,slot}=b.dataset
   if(p!=null)b.setAttribute('aria-pressed',String(+p===player))
   if(!key)continue
   const code=draft[player][key][+slot]
   b.textContent=b===target?'Press key':code?K.label(code):'+'
   b.classList.toggle('listen',b===target)
   b.classList.toggle('empty',!code&&b!==target)
   b.setAttribute('aria-label',names[key]+(+slot?' alternate ':' primary ')+b.textContent)
  }
  cancel.textContent=discard?'Discard':dirty()?'Cancel':'Back'
  save.disabled=!dirty()||!!target
  const state=panel.querySelector('#kbState')
  state.textContent=target?'Listening • Esc cancels':success?'Saved on this browser':dirty()?'Unsaved changes':'Keyboard • This browser'
  state.style.color=success?'#72ffd2':dirty()?'#ffcf51':''
  panel.querySelector('#kbHint').textContent=msg||'Select a key to edit. Delete clears an alternate.'
 }
 function leave(){
  if(target){target=null;draw();return}
  if(dirty()&&!discard){discard=true;draw('Discard both players’ edits? Choose Discard or press Esc again.');return}
  K.flush();back()
 }
 function click(b){
  const {key,p,act}=b.dataset
  if(act==='cancel')return leave()
  discard=false
  if(key){target=target===b?null:b;draw(target?'Press a key for '+names[key]+'.':'');return}
  target=null
  if(p!=null)player=+p
  if(act==='reset'){draft=K.defaults();draw('Default keys staged for both players. Save to apply.');return}
  if(act==='save'){
   try{K.save(draft)}catch{draw('Storage unavailable. Allow site storage to save.');return}
   A.play('confirm');draw('Both layouts are active. Press Esc to return.',true);cancel.focus();return
  }
  draw()
 }
 buttons.forEach(b=>b.onclick=()=>click(b))
 function bind(code){
  const {key,slot}=target.dataset
  const keys=draft[player][key]
  if(code==='Delete'||code==='Backspace'){
   if(!+slot)return draw('A primary key is required. Choose a new key.')
   keys.splice(1)
  }else{
   if(!K.allowed(code))return draw('Reserved key. Try a letter, arrow, Shift, Space or numpad.')
   if(keys[+slot]!==code){
    for(const [p,row] of draft.entries())for(const [a,codes] of Object.entries(row)){
     if(codes.includes(code))return draw(K.label(code)+' belongs to P'+(p+1)+' • '+names[a]+'. Choose another key.')
    }
    keys[+slot]=code
   }
  }
  target=null;draw()
 }
 function move(d){
  const active=document.activeElement
  const from=buttons.includes(active)?active:buttons[player]
  const center=b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
  const [x,y]=center(from)
  let best=Infinity,to=from
  for(const b of buttons){
   if(b.disabled)continue
   const [u,v]=center(b),dx=u-x,dy=v-y
   const f={left:-dx,right:dx,up:-dy,down:dy}[d]
   const score=f+4*Math.abs(d==='left'||d==='right'?dy:dx)
   if(f>2&&score<best){best=score;to=b}
  }
  to.focus()
 }
 panel.handle=({code})=>{
  if(code==='Escape')return leave()
  if(target)return bind(code)
  if(code.startsWith('Arrow'))return move(code.slice(5).toLowerCase())
  if(code==='Enter'||code==='Space')document.activeElement?.closest('#keyStudio button')?.click()
 }
 draw();buttons[0].focus()
 return {update(m){
  if(m.back)return leave()
  if(target)return
  for(const d of ['left','right','up','down'])if(m[d])return move(d)
  if(m.ok)panel.handle({code:'Enter'})
 }}
}
