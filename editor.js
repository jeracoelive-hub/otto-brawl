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
 const pad=I.padOptions
 const actions=['Attack','Special','Jump 1','Jump 2','Grab 1','Grab 2','Shield 1','Shield 2','Dash','Ultimate']
 let config=false,slot=0,swap=null
 let gamepad=false
 const names=Object.fromEntries(groups.flatMap(g=>g.slice(1)))
 let draft=JSON.parse(JSON.stringify(I.MAP)),player=0,target=null,discard=false
 K.flush()
 page(`<section id="keyStudio" aria-label="Controls">
 <header><div><small>OTTO BRAWL　 /　 CONTROLS</small><h1>KEY <em>BINDINGS</em></h1></div>
 <nav><button data-p="0">P1 Keyboard <span>+ Online</span></button><button data-p="1">P2 Keyboard <span>Local</span></button><button data-act="guide">Controller<span>Guide + setup</span></button></nav></header>
 <div class="padTune" hidden>
 <div class="padButtons">${actions.map((a,i)=>`<button data-swap="${i}">${a}<span></span></button>`).join('')}</div>
 <div class="padTools">${['slot','zone','flick','labels','restore'].map(k=>`<button data-tune="${k}"></button>`).join('')}</div>
 <p id="axisRead"></p><p>Choose two actions to swap. Menu confirm and back stay on the bottom and right buttons.</p>
 </div>
 <div class="padView" hidden>
 <div class="kbGrid">${guide.map(([title,...rows])=>`<section><div class="kbRow kbTitle"><strong>${title}</strong></div>${rows.map(([key,hint])=>`<div class="kbRow"><strong>${key}</strong><span>${hint}</span></div>`).join('')}</section>`).join('')}</div>
 <div class="kbInfo"><span>Menu • Bottom confirms / Right returns</span><span>LS / RS　 Left / right stick</span><span>Start　 Pause</span></div>
 </div>
 <div class="keyView"><div class="kbGrid">${groups.map(([title,...rows])=>`<section><div class="kbRow kbTitle"><strong>${title}</strong><span>Gamepad</span><span>Primary</span><span>Alt key</span></div>${rows.map(([id,title,pad])=>`<div class="kbRow"><strong>${title}</strong><span>${pad}</span><button data-key="${id}" data-slot="0"></button><button data-key="${id}" data-slot="1"></button></div>`).join('')}</section>`).join('')}</div>
 <div class="kbInfo"><span>Esc　 Pause / back</span><span>F1　 Hitboxes</span><span>Training　 Esc for shortcuts</span><span>Wall climb　 Hold toward wall + jump</span></div>
 </div><footer><button hidden data-act="tune">Customize</button><button data-act="tap" hidden></button><div><small id="kbState"></small><div role="status" aria-live="polite" id="kbHint"></div></div>
 <button data-act="reset">Reset both</button><button data-act="cancel">Back</button><button data-act="save">Save changes</button></footer></section>`,'city keyboard',where)
 const panel=where.querySelector('#keyStudio')
 const buttons=[...panel.querySelectorAll('button')]
 const cancel=panel.querySelector('[data-act=cancel]')
 const save=panel.querySelector('[data-act=save]')
 const picker=document.createElement('div')
 picker.id='keyPicker';picker.hidden=true
 picker.setAttribute('role','dialog');picker.setAttribute('aria-label','Choose a key')
 const rows=['1234567890'.split('').map(x=>'Digit'+x),...['QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row=>row.split('').map(x=>'Key'+x)),
  ['ShiftLeft','Space','ShiftRight','ArrowLeft','ArrowUp','ArrowDown','ArrowRight'],
  ['Semicolon','Comma','Period','Slash','Quote','Minus','Equal','BracketLeft','BracketRight','Backslash'],
  '1234567890'.split('').map(x=>'Numpad'+x)]
 picker.innerHTML='<div><h2></h2><p role="status"></p>'+rows.map(row=>'<div>'+row.map(k=>'<button type="button" data-pick="'+k+'">'+K.label(k)+'</button>').join('')+'</div>').join('')+'<div><button data-pick="Delete">Clear alternate</button><button data-pick="Escape">Cancel</button></div></div>'
 panel.append(picker)
 picker.onclick=e=>{const code=e.target.closest('button')?.dataset.pick;if(code)panel.handle({code});else if(e.target===picker)leave()}
 const dirty=()=>JSON.stringify(draft)!==JSON.stringify(I.MAP)
 function draw(msg,success=false){
  panel.querySelector('.padView').hidden=!gamepad||config
  panel.querySelector('.padTune').hidden=!config
  const tune=panel.querySelector('[data-act=tune]')
  tune.hidden=!gamepad;tune.textContent=config?'Guide':'Customize'
  const r=pad.profiles[slot]
  const map=text=>text.replace(/\b(A|B|X|Y|LB|RB|LT|RT|L3|R3)\b/g,v=>pad.name(slot,['A','B','X','Y','LB','RB','LT','RT','L3','R3'].indexOf(v)))
  const rows=guide.flatMap(g=>g.slice(1))
  panel.querySelectorAll('.padView .kbRow:not(.kbTitle)').forEach((el,i)=>{
   el.firstElementChild.textContent=map(rows[i][0]);el.lastElementChild.textContent=map(rows[i][1])
  })
  for(const b of buttons){
   const {swap:id,tune:k}=b.dataset
   if(id!=null){b.querySelector('span').textContent=pad.name(slot,+id);b.setAttribute('aria-pressed',String(+id===swap))}
   if(k)b.textContent=({slot:'Player '+(slot+1),zone:'Dead zone '+r.zone+'%',flick:'Flick '+r.flick+'%',labels:['Xbox','PlayStation','Position'][r.labels],restore:'Defaults'})[k]
  }
  panel.querySelector('.keyView').hidden=gamepad
  panel.querySelector('h1').innerHTML=gamepad?'GAME<em>PAD</em>':'KEY <em>BINDINGS</em>'
  panel.querySelector('[data-act=guide]').setAttribute('aria-pressed',String(gamepad))
  const tap=panel.querySelector('[data-act=tap]')
  tap.hidden=!gamepad
  tap.textContent='Stick jump • '+(I.padOptions.tap?'On':'Off')
  panel.querySelector('[data-act=reset]').hidden=gamepad
  save.hidden=gamepad&&!dirty()
  panel.listening=!!target
  picker.hidden=!target
  if(target){
   picker.querySelector('h2').textContent='P'+(player+1)+' / '+names[target.dataset.key]+(+target.dataset.slot?' • Alternate':' • Primary')
   picker.querySelector('p').textContent=msg||'Press a key or click below. Assigned keys swap when editing a primary.'
   for(const b of picker.querySelectorAll('button')){
    const k=b.dataset.pick
    b.hidden=k==='Delete'&&!+target.dataset.slot
    b.classList.toggle('assigned',draft.some(row=>Object.values(row).some(v=>v.includes(k))))
    b.classList.toggle('current',draft[player][target.dataset.key][+target.dataset.slot]===k)
   }
  }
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
  if(act==='tune'){config=!config;swap=null;draw();return}
  if(b.dataset.swap!=null||b.dataset.tune){
   const k=b.dataset.tune
   if(k==='slot'){slot=1-slot;swap=null;draw();return}
   const next=JSON.parse(JSON.stringify(pad.profiles)),r=next[slot]
   if(k==='zone')r.zone=r.zone===35?15:r.zone+5
   else if(k==='flick')r.flick=r.flick===90?70:r.flick+5
   else if(k==='labels')r.labels=(r.labels+1)%3
   else if(k==='restore')next[slot]=pad.defaultsPad()
   else{
    const id=+b.dataset.swap
    if(swap===null){swap=id;draw('Choose another action to swap with '+actions[id]+'.');return}
    const tmp=r.buttons[id];r.buttons[id]=r.buttons[swap];r.buttons[swap]=tmp
   }
   swap=null
   try{localStorage.setItem('otto.pads.v1',JSON.stringify(next))}catch{draw('Storage unavailable • no changes saved.');return}
   pad.profiles[slot]=next[slot];draw('Saved • Player '+(slot+1)+' controller');return
  }
  if(act==='guide'||p!=null){config=false;swap=null}
  discard=false
  if(key){target=target===b?null:b;draw();return}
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
  if(act==='save'){if(target)return;
   try{K.save(draft)}catch{draw('Storage unavailable. Allow site storage to save.');return}
   A.play('confirm');draw('Both layouts are active. Press Esc to return.',true);cancel.focus();return
  }
  draw()
 }
 buttons.forEach(b=>b.onclick=()=>click(b))
 function bind(code){
  const {key,slot}=target.dataset
  const keys=draft[player][key];let msg='Press Save changes to apply.'
  if(code==='Delete'||code==='Backspace'){
   if(!+slot)return draw('A primary key is required. Choose a new key.')
   keys.splice(1)
  }else{
   const {error,changed}=K.assign(draft,player,key,+slot,code)
   if(error)return draw(error)
   if(changed)msg=K.label(code)+' → '+names[key]+' • P'+(changed.p+1)+' '+names[changed.id]+' '+(changed.replacement?'→ '+K.label(changed.replacement):'alternate cleared')
  }
  const from=target;target=null;draw(msg);from.focus()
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
  if(config){
   const axes=pad.raw[slot],filtered=axes?.slice(0,2).map(v=>Math.abs(v)<pad.profiles[slot].zone/100?'0.00':v.toFixed(2))
   panel.querySelector('#axisRead').textContent=I.connected(slot)&&axes?'Left stick   '+axes.slice(0,2).map(x=>x.toFixed(2)).join('   ')+'   Filtered   '+filtered.join('   ')+'    Right stick   '+axes.slice(2).map(x=>x.toFixed(2)).join('   '):'Press a button on your controller to connect'
  }
  if(m.back)return leave()
  if(target)return
  for(const d of ['left','right','up','down'])if(m[d])return move(d)
  if(m.ok)panel.handle({code:'Enter'})
 }}
}
