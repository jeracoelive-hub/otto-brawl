function controls(back,where=root){
 const K=I.bindings
 const groups=[
 ['Movement & defense',['left','Move left','Stick ←'],['right','Move right','Stick →'],['up','Jump / double jump','X / Y'],['down','Drop / fast fall','Down'],['dash','Dash','L3'],['block','Guard / parry','LT / RT'],['grab','Grab','LB / RB']],
 ['Attacks',['light','Light','A'],['heavy','Heavy','RS ← →'],['skill','Skill','↓ + B'],['drive','Drive','Side + B'],['lift','Lift','↑ + A'],['special','Special','B'],['ult','Ultimate','R3 / A+B']]
 ]
 const guide=[
 ['Movement & defense',['Left stick','Tilt to walk • flick to run'],['X or Y','Tap for a short hop • hold for height'],['Jump again','Double jump in the air'],['Down','Fast fall or drop through platforms'],['LT / RT','Shield • tap to parry or air dodge'],['Shield + flick','Dodge sideways • L3 also dashes'],['LB / RB','Grab • shield + A also grabs']],
 ['Directional attacks',['A','Attack • hold up to lift or down to sweep'],['Flick + A','Heavy side strike'],['Right stick','Side strike • up lift • down sweep'],['X or Y + A','Short-hop aerial'],['B','Special • side + B drives forward'],['↑ / ↓ + B','Rise once per landing / fighter skill'],['R3 or A + B','Ultimate at full meter']]
 ]
 let gamepad=I.connected(0)
 const names=Object.fromEntries(groups.flatMap(g=>g.slice(1)))
 let draft=JSON.parse(JSON.stringify(I.MAP)),player=0,target=null,discard=false
 K.flush()
 page(`<section id="keyStudio" aria-label="Controls">
 <header><div><small>OTTO BRAWL　 /　 CONTROLS</small><h1>KEY <em>BINDINGS</em></h1></div>
 <nav><button data-p="0">Player 1 <span>+ Online</span></button><button data-p="1">Player 2 <span>Local</span></button><button data-act="guide">Controller<span>Guide + setup</span></button></nav></header>
 <div class="padView" hidden>
 <div class="kbGrid">${guide.map(([title,...rows])=>`<section><div class="kbRow kbTitle"><strong>${title}</strong></div>${rows.map(([key,hint])=>`<div class="kbRow"><strong>${key}</strong><span>${hint}</span></div>`).join('')}</section>`).join('')}</div>
 <div class="kbInfo"><span>Xbox labels　 /　 A = ×　　 B = ○　　 X = □　　 Y = △</span><span>LS / RS　 Left / right stick</span><span>Start　 Pause</span></div>
 </div>
 <div class="keyView"><div class="kbGrid">${groups.map(([title,...rows])=>`<section><div class="kbRow kbTitle"><strong>${title}</strong><span>Gamepad</span><span>Primary</span><span>Alt key</span></div>${rows.map(([id,title,pad])=>`<div class="kbRow"><strong>${title}</strong><span>${pad}</span><button data-key="${id}" data-slot="0"></button><button data-key="${id}" data-slot="1"></button></div>`).join('')}</section>`).join('')}</div>
 <div class="kbInfo"><span>Esc　 Pause / back</span><span>F1　 Hitboxes</span><span>1–5　 Training</span><span>Wall climb　 Hold toward wall + jump</span></div>
 </div><footer><button data-act="tap" hidden></button><div><small id="kbState"></small><div role="status" aria-live="polite" id="kbHint"></div></div>
 <button data-act="reset">Reset both</button><button data-act="cancel">Back</button><button data-act="save">Save changes</button></footer></section>`,'city keyboard',where)
 const panel=where.querySelector('#keyStudio')
 const buttons=[...panel.querySelectorAll('button')]
 const cancel=panel.querySelector('[data-act=cancel]')
 const save=panel.querySelector('[data-act=save]')
 const dirty=()=>JSON.stringify(draft)!==JSON.stringify(I.MAP)
 function draw(msg,success=false){
  panel.querySelector('.padView').hidden=!gamepad
  panel.querySelector('.keyView').hidden=gamepad
  panel.querySelector('h1').innerHTML=gamepad?'GAME<em>PAD</em>':'KEY <em>BINDINGS</em>'
  panel.querySelector('[data-act=guide]').setAttribute('aria-pressed',String(gamepad))
  const tap=panel.querySelector('[data-act=tap]')
  tap.hidden=!gamepad
  tap.textContent='Stick jump • '+(I.padOptions.tap?'On':'Off')
  panel.querySelector('[data-act=reset]').hidden=gamepad
  save.hidden=gamepad&&!dirty()
  panel.listening=!!target
  panel.dataset.player=player
  for(const b of buttons){
   const {p,key,slot}=b.dataset
   if(p!=null)b.setAttribute('aria-pressed',String(!gamepad&&+p===player))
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
  if(gamepad&&!dirty())state.textContent='Controller • Both players'
  state.style.color=success?'#72ffd2':dirty()?'#ffcf51':''
  panel.querySelector('#kbHint').textContent=msg||(gamepad?'Stick jump saves automatically. Flick up to jump when enabled.':'Select a key to edit. Delete clears an alternate.')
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
  if(p!=null){player=+p;gamepad=false}
  if(act==='guide')gamepad=true
  if(act==='tap'){
   const next=!I.padOptions.tap
   try{localStorage.setItem('otto.tapJump',next?'on':'off')}catch{draw('Browser storage blocked. Stick jump unchanged.');return}
   I.padOptions.tap=next
   draw(next?'Saved • Flick up to jump.':'Saved • Up aims attacks without jumping.');return
  }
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
   if(b.disabled||!b.getClientRects().length)continue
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
 draw();buttons[gamepad?2:0].focus()
 return {update(m){
  if(m.back)return leave()
  if(target)return
  for(const d of ['left','right','up','down'])if(m[d])return move(d)
  if(m.ok)panel.handle({code:'Enter'})
 }}
}
