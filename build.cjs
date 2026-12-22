const fs = require('node:fs')
const data = Buffer.concat(fs.readdirSync('client').filter(n=>/^arena-\d+$/.test(n)).sort().map(n=>fs.readFileSync('client/'+n)))
if(require('node:crypto').createHash('sha256').update(data).digest('hex')!=='5d2d61285c7b5244411ece928f388c165b85aeb159db6d790810bfda40240bef') throw Error('Game client is incomplete')
let html=data.toString()
const read=file=>fs.readFileSync(file,'utf8')
function edit(anchor,replacement){
 const at=html.indexOf(anchor)
 if(at<0||at!==html.lastIndexOf(anchor))throw Error('Invalid client anchor '+anchor.slice(0,50))
 html=html.slice(0,at)+replacement+html.slice(at+anchor.length)
}
edit('This beta has no password reset.', 'Free beta • Accounts and ratings may reset on restart. No password recovery.')
edit('</style><div id="game">',read('polish.css')+'</style><div id="game">')
const keyListener="  addEventListener('keydown', e => { if(e.target instanceof HTMLInputElement)"
edit(keyListener,read('bindings.js')+'\n'+keyListener)
edit("addEventListener('blur', () => { for (const k in held) held[k] = false; });","addEventListener('blur', flush);")
edit('menu, clear, MAP','menu, clear, MAP, bindings')
edit("key('Enter', 'Space', 'KeyF', 'KeyK')","key('Enter', 'Space', ...MAP.flatMap(row=>row.light).filter(k=>!['KeyA','KeyW','KeyS','KeyD'].includes(k)&&!k.startsWith('Arrow')))")
const start=html.indexOf('function controls(back,where=root)')
const end=html.indexOf('const modes=',start)
if(start<0||end<start||end-start>2000)throw Error('Controls section missing')
edit(html.slice(start,end),read('editor.js')+'\n')
edit("'P1　 A / D + F　　 P2　 ← / → + K'","[0,1].map(p=>'P'+(p+1)+'　'+['left','right','light'].map(a=>I.bindings.label(I.MAP[p][a][0])).join(' / ')).join('<br>')")
edit("if(el)el.textContent=N.ping+' ms'","if(el){el.textContent=N.ping+' ms';el.dataset.slow=N.ping>150;el.title='Round-trip latency to the server'}")
edit("if(m.left||m.right)this.choose(p,ids.indexOf(this.picks[p])+(m.left?-1:1))","const keys=I.player(0);if(keys.leftP||keys.rightP||m.left||m.right)this.choose(p,ids.indexOf(this.picks[p])+((keys.leftP||(!keys.rightP&&m.left))?-1:1))")
edit("if(m.ok)this.lock(p)","if(m.ok&&!m.left&&!m.right&&!keys.leftP&&!keys.rightP)this.lock(p)")
edit("if(m.ok)return cur.click()","if(m.ok&&!m.left&&!m.right&&!m.up&&!m.down)return cur.click()")
edit("if(pct.textContent!==String(f.damage)){",`fills[1].parentNode.classList.toggle('ready',f.meter===100)
 fills[0].parentNode.classList.toggle('low',f.guard<25)
 if(pct.textContent!==String(f.damage)){`)
edit("set(status,(f.meter===100?'ULT READY'",`const local=S.mode==='online'?p===N.slot:p===0||S.mode==='pvp'
 const ult=local&&f.meter===100?'ULT '+I.bindings.label(I.MAP[S.mode==='online'?0:p].ult[0]):'ULT READY'
 set(status,(f.meter===100?ult`)
edit("this.clock.style.color=M.clock<=600?'#ff5e74':'white'","this.clock.parentNode.classList.toggle('clutch',S.mode!=='train'&&M.clock<=600)")
edit("const keys=G.Input.player(0),sig=JSON.stringify(keys)","const keys=document.hidden?{}:G.Input.player(0),sig=JSON.stringify(keys)")
edit("function connect(){",`function releaseOnline(){
 if(N.active&&S.mode==='online'){N.send('input',{keys:{}});N.prev=null}
}
addEventListener('blur',releaseOnline)
document.addEventListener('visibilitychange',()=>{if(document.hidden){I.bindings.flush();releaseOnline()}})
function connect(){`)
edit("keys=cpu||dummy?'ENTER':p?'K':'F'","keys=S.mode==='pvp'?I.bindings.label(I.MAP[p].light[0]):'ENTER'")
edit("'A / D　 SELECT　　　 ENTER　 LOCK'","'← / →　 SELECT　　　 ENTER　 LOCK'")
edit(html.match(/  const PAD = .*?;\n/)[0],'')
const oldPoll=html.slice(html.indexOf('  function poll() {'),html.indexOf('  function player(i) {'))
edit(oldPoll,read('controller.js')+'\n')
edit('o.okP = !!p.edge.ok;',`for(const k of extra){
      if(p.edge[k])o[k+'P']=true
      if((k==='walk'||k==='slow')&&p.now[k]&&(p.now.left||p.now.right)&&!m.left.concat(m.right).some(k=>held[k]))o[k]=true
    }
    o.okP = !!p.edge.ok;`)
for(const k of ['up','down','left','right'])edit("pad('"+k+"')","pad('nav"+k[0].toUpperCase()+k.slice(1)+"')")
edit('MAP, bindings };','MAP, bindings, padOptions, connected:i=>pads[i].index!=null };')
edit("I.bindings.label(I.MAP[S.mode==='online'?0:p].ult[0])","(I.connected(S.mode==='online'?0:p)?'A+B':I.bindings.label(I.MAP[S.mode==='online'?0:p].ult[0]))")
edit("I.bindings.label(I.MAP[p].light[0])","(I.connected(p)?'A':I.bindings.label(I.MAP[p].light[0]))")
const fighterStart=html.indexOf('// Fighter state machine')
const fighterEnd=html.indexOf('</script>',fighterStart)
if(fighterStart<0||fighterEnd<fighterStart)throw Error('Missing fighter script')
edit(html.slice(fighterStart,fighterEnd),read('5.js'))
const refereeStart=html.indexOf('// Hit resolution and the round/match referee.')
const refereeEnd=html.indexOf('</script>',refereeStart)
if(refereeStart<0||refereeEnd<refereeStart)throw Error('Missing referee script')
edit(html.slice(refereeStart,refereeEnd),read('6.js'))
fs.writeFileSync('OTTO_BRAWL_ARENA.html',html)
