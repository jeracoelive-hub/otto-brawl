const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const html=fs.readFileSync('OTTO_BRAWL_ARENA.html','utf8')
const src=html.split('<script>').find(s=>s.includes('// Keyboard + gamepad.')).split('</script>')[0]
let data=null,fail=false
function boot(){
 const events={},window={},document={querySelector:()=>null}
 const localStorage={getItem:()=>data,setItem:(k,v)=>{if(fail)throw Error('No storage');data=v}}
 vm.runInNewContext(src,{window,document,HTMLInputElement:class{},localStorage,addEventListener:(type,f,capture)=>{
  const list=events[type]??=[]
  if(capture)list.unshift(f);else list.push(f)
 }})
 return {I:window.Input,document,fire(type,code){
  let stop=false
  for(const f of events[type]){f({code,stopImmediatePropagation(){stop=true},preventDefault(){}});if(stop)break}
 }}
}
const {I,fire,document}=boot(),K=I.bindings
const draft=K.defaults()
draft[0].light=['KeyZ','Space']
draft[1].up=['KeyX']
assert.equal(I.MAP[0].light[0],'KeyF')
K.save(draft)
fire('keydown','KeyZ')
assert(I.player(0).lightP)
fire('blur')
assert(!I.player(0).lightP&&!I.player(0).light)
fire('keydown','KeyF')
assert(!I.player(0).light)
fire('keydown','KeyX')
assert(I.player(1).upP)
let captured
document.querySelector=()=>({listening:true,handle:e=>captured=e.code})
fire('keydown','KeyG')
assert.equal(captured,'KeyG')
assert(!I.player(0).heavyP)
assert.equal(boot().I.MAP[0].light[1],'Space')
draft[1].up=['KeyZ']
assert.throws(()=>K.save(draft))
for(const code of ['Escape','F1','Backquote','Tab','Enter','AltLeft','ControlLeft'])assert(!K.allowed(code))
fail=true
assert.throws(()=>K.save(K.defaults()))
assert.equal(I.MAP[0].light[0],'KeyZ')
fail=false
K.save(K.defaults())
assert.equal(boot().I.MAP[0].light[0],'KeyF')
data='{bad'
assert.equal(boot().I.MAP[1].up[0],'ArrowUp')
console.log('Keyboard capture, both layouts, alternate bindings, reload, conflicts, blur, write failure and reset passed')
for(const hz of [30,60,120,144]){
 const {I,fire}=boot()
 let count=0,acc=0,ticks=0
 for(let frame=0;frame<hz*5;frame++){
  if(frame%hz===0){const k=I.MAP[0].light[0];fire('keydown',k);fire('keyup',k)}
  acc+=60
  while(acc>=hz){
   count+=Number(I.player(0).lightP);I.clear();ticks++;acc-=hz
  }
 }
 assert.equal(ticks,300);assert.equal(count,5)
}
console.log('Short presses delivered once at simulated 30/60/120/144 Hz')
const layout=K.defaults()
assert.equal(K.assign(layout,0,'light',0,'KeyJ').changed.p,1)
assert.deepEqual([...layout[1].grab],['KeyF'])
assert(K.assign(layout,0,'light',1,'KeyK').changed)
assert.equal(layout[1].light[0],'Numpad1')
assert(K.assign(layout,1,'heavy',1,'Digit1'))
K.save(layout)
const reloaded=boot()
reloaded.fire('keydown','KeyJ')
assert(reloaded.I.player(0).lightP&&!reloaded.I.player(1).grabP)
reloaded.fire('keydown','KeyF')
assert(reloaded.I.player(1).grabP)
assert.equal(reloaded.I.MAP[1].heavy[1],'Digit1')
console.log('Cross-player swaps, alternate promotion, number keys and saved gameplay passed')
