// Execute the shipped input, menu and HUD modules with a minimal DOM, no layout engine.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const scripts=[...fs.readFileSync('web/index.html','utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1])
const nodes={},listeners={}
function el(){
 const children={}
 return {style:{setProperty(){}},classList:{toggle(){}},dataset:{},append(e){nodes['.'+e.className]=e},appendChild(){},
  setAttribute(k,v){this[k]=v},click(){this.onclick()},insertAdjacentHTML(){},blur(){},
  getContext(){return {setTransform(){},clearRect(){},drawImage(){}}},
  querySelector:k=>children[k]??=el(),querySelectorAll:k=>nodes[k]||[]}
}
const root=el(),find=k=>k==='#ui'?root:k==='#keyStudio'||k==='#profile'||k==='.level'?null:nodes[k]??=el()
root.querySelector=find
const G={URLSearchParams,location:{protocol:'file:',hash:''},innerWidth:1280,innerHeight:720,
 document:{querySelector:find,createElement:el,addEventListener(){}},HTMLInputElement:class{},
 navigator:{},performance:{now:()=>10},matchMedia:()=>({matches:true}),Phaser:{Scene:class{}},
 Audio8:{panel(){},play(){},pick(){}},setInterval(){},addEventListener:(k,f)=>(listeners[k]??=[]).push(f)}
G.window=G;vm.createContext(G)
for(const i of [2,3,4,5,7,10])vm.runInContext(scripts[i],G,{filename:'module-'+i})
const menu=new G.Scenes.Menu()
menu.textures={get:()=>({getSourceImage(){}})}
menu.time={now:0}
const press=code=>{
 for(const fn of listeners.keydown)fn({code,target:{},preventDefault(){}})
 menu.update(1)
 for(const fn of listeners.keyup)fn({code})
}
for(const [k,n] of [['.tile',4],['.duel',2],['.tab',2]])nodes[k]=Array.from({length:n},el)
Object.assign(G.Settings,{mode:'train',arena:'roof'})
menu.show('select')
press('Tab');assert.equal(G.Settings.arena,'roof')
press('F2');assert.equal(G.Settings.arena,'train')
nodes['.stageSwitch'].click();assert.equal(G.Settings.arena,'roof')
const labels=menu.cards.map(c=>c.querySelector('.ready')['aria-label'])
assert.deepEqual([...labels],['Lock in P1 · joey','Lock in DUMMY · nick'])
for(const id of ['joey','nick']){
 const tile=nodes['.tile'].find(t=>t.dataset.fighter==='landon')
 tile.onmouseenter?.()
 assert.equal(menu.picks[menu.focus],id)
 assert(menu.cards[menu.focus].innerHTML.includes('<h2>'+id+'</h2>'))
 assert(nodes['.grid'].innerHTML.includes('flag f'+menu.focus))
 press('Enter')
}
assert.equal(G.Settings.ids.join('/'),'joey/nick')
assert.equal(menu.screen,'vs')
menu.show('select');press('ArrowRight');assert.equal(menu.picks[0],'nick')
nodes['.tile'][2].click();assert.equal(menu.picks[0],'landon')
for(const arena of ['roof','train']){
 const h=new G.Scenes.Hud()
 h.scene={get:()=>({M:{arena}})}
 h.openMenu('PAUSED',Array.from({length:6},()=>({go(){}})))
 const html=nodes['#modal'].innerHTML
 assert(html.includes(arena==='train'?'LAST TRAIN':'PIAZZA NUOVA'))
 for(const k of ['F1','F2','F3','F4','F6','F7','F8','F9','F10','Shift+1','Shift+2','6 Joey'])assert(html.includes(k))
}
assert(scripts[13].includes("toggle('labPaused',v)"))
assert(fs.readFileSync('polish.css','utf8').includes('labPaused :is(#labline,#labhelp,#labMoves){display:none}'))
console.log('Menu and HUD harness passed • pause visibility CSS checked statically')
