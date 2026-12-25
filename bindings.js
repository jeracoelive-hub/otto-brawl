// Keyboard layout for two players sharing a keyboard. Keep gamepad mapping separate.
const defaults=JSON.stringify(MAP)
const storageKey='otto.keyboard.v1'
const actions=Object.keys(MAP[0])
const allowed=k=>typeof k==='string'&&/^(Key[A-Z]|Digit[0-9]|Numpad([0-9]|Add|Subtract|Multiply|Divide|Decimal)|Arrow(Left|Right|Up|Down)|Shift(Left|Right)|Space|Semicolon|Comma|Period|Slash|Quote|Minus|Equal|BracketLeft|BracketRight|Backslash)$/.test(k)
function valid(layout){
 const seen=new Set()
 return Array.isArray(layout)&&layout.length===2&&layout.every(row=>row&&Object.keys(row).length===actions.length&&actions.every(a=>{
  const keys=row[a]
  return Array.isArray(keys)&&keys.length>=1&&keys.length<=2&&keys.every(k=>allowed(k)&&!seen.has(k)&&seen.add(k))
 }))
}
function flush(){
 touchReset()
 for(const k in held)delete held[k]
 clear()
}
function apply(layout){
 flush()
 used.clear()
 for(const k of ['Space','Enter','Escape','Backquote','F1','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'])used.add(k)
 layout.forEach((row,p)=>actions.forEach(a=>{
   MAP[p][a]=row[a].slice()
   for(const k of row[a])used.add(k)
 }))
}
const labels={ShiftLeft:'L Shift',ShiftRight:'R Shift',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Comma:',',Period:'.',Semicolon:';',Slash:'/',Quote:"'",Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',NumpadMultiply:'Num ×',NumpadSubtract:'Num −',NumpadDecimal:'Num .',NumpadAdd:'Num +',NumpadDivide:'Num /'}
const label=k=>labels[k]||k.replace(/^(Key|Digit)/,'').replace('Numpad','Num ')
// Edit a draft only. Preserve both players' primary actions on conflicts.
function assign(layout,player,action,slot,code){
 const keys=layout[player][action],previous=keys[slot]
 if(!allowed(code))return {error:'Choose a key below or press a letter, number or arrow.'}
 if(previous===code)return {}
 let changed
 for(const [p,row] of layout.entries())for(const [id,list] of Object.entries(row)){
  const index=list.indexOf(code)
  if(index<0)continue
  if(previous)list[index]=previous
  else if(index===1)list.pop()
  else if(id===action&&p===player)return {error:'Already primary. Choose a different alternate.'}
  else if(list.length===2)list.shift()
  else return {error:label(code)+' is a primary key for P'+(p+1)+'. Edit your primary to swap, or choose an unused key.'}
  changed={p,id,replacement:list[index]}
  break
 }
 keys[slot]=code
 return {changed}
}
const bindings={assign,flush,label,allowed,defaults:()=>JSON.parse(defaults),save(layout){
 if(!valid(layout))throw Error('Invalid keyboard layout')
 localStorage.setItem(storageKey,JSON.stringify(layout))
 apply(layout)
}}
try{let saved=JSON.parse(localStorage.getItem(storageKey));if(valid(saved))apply(saved)}catch{}
addEventListener('keydown',e=>{
 const panel=document.querySelector('#keyStudio')
 if(!panel||e.ctrlKey||e.metaKey||e.altKey)return
 e.stopImmediatePropagation()
 if(e.code==='Tab'&&!panel.listening)return
 e.preventDefault()
 if(!e.repeat){
  const k=e.key||''
  const code=e.code&&e.code!=='Unidentified'?e.code:/^[a-z]$/i.test(k)?'Key'+k.toUpperCase():/^[0-9]$/.test(k)?'Digit'+k:k===' '?'Space':k
  panel.handle({code})
 }
},true)
