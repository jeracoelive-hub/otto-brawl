(function(G){
const C=CFG,ids=Object.keys(C.fighters),root=document.querySelector('#ui'),A=Audio8,I=Input
const S=G.Settings={mode:'pvp',level:'normal',quality:2,ambient:true,dim:false,reduce:matchMedia('(prefers-reduced-motion: reduce)').matches,shake:1,blood:false,ids:['joey','nick'],master:80,combat:90,menu:75,wind:35,voices:75,movement:65,riff:85,music:90,vocals:65,announcer:95,contrast:false,particles:true,lights:true}
const groups=[['level','CPU difficulty',['easy','normal','hard']],['quality','Effects',[0,1,2],['Low','Medium','High']],['shake','Screen shake',[0,.35,1],['Off','Low','Normal']],['reduce','Motion',[false,true],['Full','Reduced']],['dim','Flashes',[false,true],['Full','Reduced']],['contrast','High contrast'],['ambient','City motion'],['particles','Stage particles'],['lights','Stage lighting'],['blood','Blood'],...['master','combat','menu','wind','voices','movement','riff','music','vocals','announcer'].map((k,i)=>[k,['Master volume','Combat sounds','Interface sounds','City ambience','Fighter voices','Movement sounds','Character Music Effects','Music','Vocal hooks','Announcer'][i],Array.from({length:21},(_,i)=>5*i)])]
const prefs='otto.midnight.v1'
try{let data=JSON.parse(localStorage.getItem(prefs)||'{}');for(let [k,,v=[false,true]] of groups)if(v.includes(data[k]))S[k]=data[k]}catch{}
const ui=()=>{if(root){root.classList.toggle('reduce',S.reduce);root.classList.toggle('contrast',S.contrast);root.classList.toggle('noParticles',!S.particles)}}
function save(){ui();A.refresh();try{localStorage.setItem(prefs,JSON.stringify(Object.fromEntries(groups.map(([k])=>[k,S[k]]))))}catch{}}
const data=id=>C.fighters[id],name=id=>id.toUpperCase(),titles=ids.map(k=>data(k).title)
const style=id=>'--pos:'+(ids.indexOf(id)>1?'100%':'0%')+' '+(ids.indexOf(id)%2?'100%':'0%')+';--c:#'+data(id).color.toString(16).padStart(6,'0')
const $=sel=>root.querySelector(sel),all=sel=>[...root.querySelectorAll(sel)]
function setup(){
 if(!root)return
 for(let k of ['night','city','brand','modes','festival'])root.style.setProperty('--'+k,'url("'+ASSETS[k==='brand'?'logo':k]+'")')
 function resize(){root.style.transform='translate(-50%,-50%) scale('+Math.min(innerWidth/1280,innerHeight/720)+')'}
 
 function expand(){
  resize()
  let scale=Math.min(innerWidth/1280,innerHeight/720)
  if(!scale)return
  let w=Math.min(2200,Math.round(innerWidth/scale)),h=Math.min(1200,Math.round(innerHeight/scale))
  root.style.setProperty('--dx',(w-1280)/2+'px')
  root.style.setProperty('--dy',(h-720)/2+'px')
  const g=window.game
  if(!g?.scale?.gameSize)return
  if(g.scale.width!==w||g.scale.height!==h){
    g.scale.setGameSize(w,h)
    let f=g.scene.getScene('Fight')
    if(f?.scene.isActive()&&f.camera){
     f.cameras.main.setSize(w,h).centerOn(f.camera.x,f.camera.y)
     f.city.paint()
    }
  }
 }
 window.expandStage=expand
 expand();addEventListener('resize',()=>requestAnimationFrame(expand));ui()
 async function immersive(){
  try{if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch{}
 }
 addEventListener('keydown',e=>{
  if(e.altKey&&e.code==='Enter'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)immersive()}
 },true)
 addEventListener('dblclick',e=>{if(!e.target.closest('button,input,select,.versus'))immersive()})
 
}
setup()
function page(html,cls='',where=root){
 where.innerHTML='<div class="page '+cls+'">'+html+'</div><div class="sweep"></div>'
 I.clear()
}
function headline(label){return '<div class="headline"><h1>'+label+'</h1></div>'}
function footer(help){return '<div class="footer"><span>'+help+'</span><button id="back">ESC　 BACK</button></div>'}
class List{
 constructor(holder,items,back){
 this.i=0;this.items=items;this.back=back;this.nodes=items.map(([label,fn,sub],i)=>{
 let b=document.createElement('button');b.onmouseenter=()=>{if(i!==this.i)A.play('ui');this.mark(i)};b.onclick=()=>{this.mark(i);this.pick(1)}
 holder.appendChild(b);return b})
 this.mark(0)
 }
 mark(i){this.i=i;this.nodes.forEach((b,j)=>{let [text,fn,tag]=this.items[j]
 b.className=i===j?'active':'';b.innerHTML=typeof text==='function'?text():text+'<small>'+(tag||'›')+'</small>'})}
 pick(dir){A.play('ui');this.items[this.i][1](dir);if(this.nodes[0].isConnected)this.mark(this.i)}
 update(m){const n=this.nodes.length;if(m.back)return this.back?.()
 let col=this.nodes.length===groups.length
 if(m.up||m.down){this.mark(col?this.i%2+2*((Math.ceil((n-this.i%2)/2)+(this.i>>1)+(m.up?-1:1))%Math.ceil((n-this.i%2)/2)):(n+this.i+(m.up?-1:1))%n);A.play('ui')}
 if(col&&(m.left||m.right)){this.mark((this.i^1)<n?(this.i^1):this.i);A.play('ui')}
 if(m.ok)this.pick(1)
 else if(!col&&(m.left||m.right)&&typeof this.items[this.i][0]==='function')this.pick(m.left?-1:1)
 }
}
function settings(host,back,where=root){
 page(headline('SYSTEM <em>SETTINGS</em>')+'<div class="options surface"></div>'+footer('↑ ↓ ← →　 NAVIGATE　　 ENTER　 CHANGE　　 CLICK TO CYCLE'), 'city',where)
 $('#back').onclick=back
 return new List($('.options'),groups.map(([k,n,v=[false,true],labels=['Off','On']])=>[()=>n+'<span>‹ '+(v.length===21?S[k]+'%':labels.length===v.length?labels[v.indexOf(S[k])]:String(S[k]))+' ›</span>',dir=>{S[k]=v[(v.indexOf(S[k])+dir+v.length)%v.length];save()}]),back)
}
/*@editor*/
const modes=['casual','ranked','custom'], colors=['#59eaff','#ffcd46','#ff609c']
const intel={
 joey:'Bait the landing. A missed grab leaves you exposed.',
 nick:'Confirm the first jab. A reckless dash is easy to punish.',
 landon:'Own the edge of your swing. Watch the space inside it.',
 logan:'Mine the approach. Keep moving while your barrier recharges.'
}
const invite=location.hash.match(/^#room=([0-9A-F]{6})$/i)?.[1].toUpperCase()
const stageName=k=>k==='train'?'Last Train':'Piazza Nuova'
const N=G.Arena={arena:'roof',online:false,frames:[],pick:'joey',wins:3,send(type,data={}){
 if(type==='leave'&&this.ticket&&this.match&&S.mode==='online')data.match=this.match
 if(type==='input'){data.match=this.match;data.seq=++this.seq;data.intended=this.tick+1}
 if(this.ws?.readyState===1)this.ws.send(JSON.stringify({type,...data}))
},cancel(){this.send('leave');this.active=false;this.menu.show('title')}}
function releaseOnline(){
 if(N.active&&S.mode==='online'){N.send('input',{keys:{}});N.prev=null}
}
addEventListener('blur',releaseOnline)
document.addEventListener('visibilitychange',()=>{if(document.hidden){I.bindings.flush();releaseOnline()}})
function connect(){
 if(location.protocol==='file:')return
 const ws=N.ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/arena')
 ws.onopen=()=>{let token,session;try{token=localStorage.ottoGuest;session=localStorage.ottoSession}catch{}N.send('hello',{token,session})}
 ws.onclose=()=>{
 N.online=false;N.name=null;document.querySelector('#profile')?.remove()
 if(N.active&&N.ticket&&N.menu?.scene.get('Fight').scene.isActive()){
  N.rejoining=true;N.note='Reconnecting • controls suspended';N.frames=[]
  if(!N.disconnectTimer)N.disconnectTimer=setTimeout(()=>{if(N.rejoining)exit('Lost connection')},10500)
 }else if(N.active)exit('Connection lost')
 else refresh()
 setTimeout(connect,N.rejoining?850:3500)
 }
 ws.onmessage=e=>{
 const m=JSON.parse(e.data)
 if(m.type==='frame'){
 if(N.active&&m.match===N.match)N.frames.push(m)
 if(N.frames.length>120){
  const f=N.menu.scene.get('Fight')
  if(f.scene.isActive()&&!f.awaitSync){
   f.awaitSync=true;f.syncAt=f.time.now;f.projection=null;N.send('sync',{match:N.match})
  }
  N.frames=[]
 }
 return
 }
 if(m.rating!=null){N.rating=m.rating;N.games=m.games}
 if(m.type==='hello'){
 N.name=m.name;N.secure=m.secure;N.mastery=m.mastery||{}
 try{if(m.token)localStorage.ottoGuest=m.token;if(m.session)localStorage.ottoSession=m.session;else localStorage.removeItem('ottoSession')}catch{}
 document.querySelector('#profile')?.remove()
 N.online=true
 if(N.rejoining){N.send('resume',{ticket:N.ticket,match:N.match});return}
 if(invite&&!N.previewed){N.previewed=true;N.send('preview',{code:invite})}
 refresh();return
 }
 if(m.type==='pong'){const prev=N.ping;N.ping=Math.round(performance.now()-N.sent);N.jitter=Math.round(.8*(N.jitter||0)+.2*Math.abs(N.ping-(prev??N.ping)));const el=document.querySelector('#ping');if(el){el.textContent=N.ping+' ms';el.dataset.slow=N.ping>150;el.title='Round-trip latency to the server'};return}
 if(m.type==='stats')return showStats(m)
 if(m.type==='notice'){const el=document.querySelector('#notice');if(el)el.textContent=m.reason;return}
 if(m.type==='preview'){
  if(m.open){N.invite=m;N.wins=m.wins;N.arena=m.arena;if(N.menu?.screen==='title')N.menu.show('custom')}
  else{N.msg='Invitation unavailable • room full, closed or expired';refresh()}
  return
 }
 if(m.type==='rematch'){const el=$('#rematchNote');if(el)el.textContent=m.note;return}
 if(m.type==='pair'&&N.asking){N.active=true;N.asking=false}
 if(!N.active)return
 if(m.type==='network'){N.note=m.note;return}
 if(m.type==='snapshot'&&m.match===N.match){
  const f=N.menu.scene.get('Fight')
  N.frames=[];N.tick=m.tick;f.motion=[];f.impact=null;f.finish=new G.Finish();N.prev=null;N.note='';N.ticket=m.ticket||N.ticket
  N.rejoining=false;clearTimeout(N.disconnectTimer);N.disconnectTimer=null
  f.M=Timeline.restore(m.state);f.resetProjection();f.awaitSync=false;f.tape=new Timeline.Tape();f.camera.update(f.M.fighters,true)
  I.bindings.flush();return
 }
 if(m.type==='exit'&&(!m.match||m.match===N.match))exit(m.reason+(m.w>=0?(N.slot===m.w?' • You win':' • You lose'):'')+(m.change?' • '+(m.change>0?'+':'')+m.change+' rating':''))
 if(m.type==='waiting'){N.code=m.code;N.menu.show('waiting')}
 if(m.type==='pair'){
 N.invite=null;N.ticket=m.ticket;N.match=m.match;N.tick=0;N.seq=0;N.note='';S.arena=m.arena
 N.accountMatch=!!N.name;N.names=m.names;N.slot=m.slot;N.frames=[];N.prev=null;N.result=null;N.quit=0
 S.mode='online';S.ids=m.ids;S.target=m.wins;N.custom=m.mode==='custom';N.mismatches=0;N.ack=0
 const old=N.menu.scene.get('Fight')
 if(old.scene.isActive())old.leave('vs');else N.menu.show('vs')
 }
 if(m.type==='result'&&m.match===N.match){
 const f=N.menu.scene.get('Fight')
 if(m.state&&(f.awaitSync||N.frames.length===0||N.frames.length>60)){
   const final=Timeline.restore(m.state)
   if(f.M.phase!=='over'&&final.phase==='over'){
    f.M=final;N.frames=[];f.awaitSync=false;f.projection=null
    N.result=m;N.active=false
    f.onEvent({type:'matchover',winner:final.winner})
   }
 }
 N.result=m;N.active=false;if(m.reward)N.mastery[m.reward.id]=m.reward.xp;report()}
 }
}
function rewardText(a){
 return name(a.id)+(a.saved?'   +'+a.gain+' XP   •   LV '+a.level+'   '+a.xp%100+'/100'+(a.title?'   •   '+a.title:'')+(Encore.look(a.xp)>Encore.look(a.xp-a.gain)?'   •   '+Encore.styles[Encore.look(a.xp)]+' unlocked':''):'   •   Progress could not be saved')
}
function report(){
 const line=$('#onlineXP')
 if(line&&N.result?.reward)line.textContent=rewardText(N.result.reward)
 const el=$('#rankDelta')
 if(el&&N.result)el.textContent='　 '+N.rating+' ELO ('+(N.result.change>=0?'+':'')+N.result.change+')'
}
function refresh(){if(N.menu?.loadingRoster)return;if(['title',...modes].includes(N.menu?.screen))N.menu.show(N.menu.screen)}
function exit(reason){
 clearTimeout(N.disconnectTimer);N.disconnectTimer=null;N.active=false;N.rejoining=false;N.ticket=null;N.msg=reason
 const fight=N.menu.scene.get('Fight')
 if(fight.scene.isActive())fight.leave('title')
 else if(N.menu.screen==='starting')N.abort=true
 else N.menu.show('title')
}
const division=r=>['Bronze','Silver','Gold','Platinum','Diamond','Master','Grandmaster'][[900,1050,1200,1400,1600,1800].filter(x=>r>=x).length]
setInterval(()=>{if(N.online){N.sent=performance.now();N.send('ping')}},2500)
function openProfile(){
 if(document.querySelector('#profile'))return
 const d=document.createElement('dialog')
 d.id='profile'
 d.innerHTML=`<style>
 #profile{width:min(860px,96vw);max-height:94vh;overflow:auto;color:white;background:linear-gradient(125deg,#231945,#0b0920);border:1px solid #8479be;padding:clamp(14px,3vw,36px);font:16px Arial;pointer-events:auto;box-shadow:0 24px 80px #040212}
 #profile::backdrop{background:#060319db}
 #profile section{display:grid;grid-template-columns:1fr 1fr;gap:32px}
 #profile h2{font:italic 1000 30px Arial;margin:0 0 18px;text-transform:uppercase}
 #profile h3{color:#5eeaff;font:bold 14px Arial;letter-spacing:2px;margin:18px 0 12px}
 #profile input,#profile button{font:700 16px Arial;padding:12px;background:#151133;color:white;border:1px solid #665b98}
 #profile input{width:100%;margin:5px 0 14px;user-select:text}
 #profile button{cursor:pointer}#profile button:hover,#profile .gold{color:#110a29;background:#ffcd46}
 #profile p{line-height:1.5;color:#cac6e4;margin:12px 0}
 #profile #notice{color:#ffb893}
 #profile article{padding:9px 0;border-bottom:1px solid #ffffff20;display:flex;justify-content:space-between}
 #profile b{color:#ffcd46}
 @media(max-width:620px){#profile section{grid-template-columns:1fr}}
 </style><button style="float:right" id="closePanel">Close ×</button><h2>Player account</h2>
 <section><div>`+(N.name?`<h3>RANKED RECORD</h3><h2>${N.name}</h2><b>${division(N.rating)}　 /　 ${N.rating} Elo</b><p id="record"></p><button id="logout">Sign out</button><h3>LAST FIVE SETS</h3><div id="recent"></div>`:N.secure?`<form>
 <label>Username<input name="name" autocomplete="username" required pattern="[a-zA-Z0-9_]{3,14}" maxlength="14" placeholder="3–14 letters, numbers or _"></label>
 <label>Password<input name="password" autocomplete="current-password" type="password" required minlength="10" maxlength="128" placeholder="10 characters minimum"></label>
 <button class="gold" value="login">Sign in</button> <button value="register">Create account</button></form><p>Your name appears on this server’s leaderboard. Use a unique password. Free beta • Accounts and ratings may reset on restart. No password recovery.</p>`:'<p>Sign in on HTTPS or localhost. Guest casual matches and private rooms are available on LAN.</p>')+`<p id="notice" role="status"></p></div><div><h3>SERVER TOP 10　 /　 ELO</h3><div id="board">Loading…</div></div></section>`
 document.body.append(d);d.showModal()
 d.onclose=()=>d.remove()
 d.querySelector('#closePanel').onclick=()=>d.close()
 d.onkeydown=e=>e.stopPropagation()
 if(N.name)d.querySelector('#logout').onclick=()=>{let token;try{token=localStorage.ottoGuest}catch{}N.send('logout',{token})}
 else if(N.secure)d.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const form=new FormData(e.target)
 d.querySelector('#notice').textContent='Connecting…'
 N.send(e.submitter?.value||'login',Object.fromEntries(form))
 }
 N.send('stats')
}
function showStats(m){
 const d=document.querySelector('#profile');if(!d)return
 const row=(label,value)=>'<article><span>'+label+'</span><b>'+value+'</b></article>'
 d.querySelector('#board').innerHTML=m.board.map((p,i)=>row((i+1)+'　 '+p.name,p.rating)).join('')||'<p>Complete a ranked set to claim the first spot.</p>'
 if(d.querySelector('#recent')){
 d.querySelector('#record').textContent=m.wins+' wins　 /　 '+(N.games-m.wins)+' losses'
 d.querySelector('#recent').innerHTML=m.recent.map(r=>row((r.won?'W':'L')+'　 '+r.rival,(r.delta>0?'+':'')+r.delta)).join('')||'<p>No ranked sets yet.</p>'
 }
}

connect()
const paths={
 profile:'M12 3a4 4 0 1 0 .01 8A4 4 0 0 0 12 3M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2Z',
 casual:'M3 3l5 1 11 13-2 2L4 8zM13 19l6-6M18 18l3 3M3 21l3-3M5 13l6 6M6 15l3-3M13 8l3-4 5-1-1 5-4 4',
 ranked:'M6 3h12v5c0 9-12 9-12 0zM6 5H2q0 6 6 6M18 5h4q0 6-6 6M12 15v5M7 21h10',
 custom:'M7 10V7a5 5 0 0 1 10 0v3M4 10h16v11H4zM12 14v3',
 controls:'M7 5h10q3 0 4 5l1 7q-1 5-6-1H8q-5 6-6 1l1-7q1-5 4-5M6 11h4M8 9v4M15 12h.2M18 10h.2',
 settings:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h11m4 0h3M7 4h4v4H7zM14 10h4v4h-4zM13 16h4v4h-4z',
 pvp:'M3 3l5 1 11 13-2 2L4 8zM13 19l6-6M18 18l3 3M3 21l3-3M5 13l6 6M6 15l3-3M13 8l3-4 5-1-1 5-4 4',
 cpu:'M4 7h16v13H4zM12 3v4M8 12v2M16 12v2M2 11v5M22 11v5M10 17h4',
 train:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l9-9m-4 1v3h3'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
function hub(menu,screen){
 N.menu=menu
 const home=screen==='title',wait=screen==='waiting',mode=wait?N.mode:screen,index=modes.indexOf(mode)
 if(home){S.arena='roof';S.mode='pvp';S.target=3}
 const status='<div class="connection '+(N.online?'live':'')+'">'+(N.online?'ONLINE <small id="ping">'+(N.ping!=null?N.ping+' ms':'')+'</small>':'LOCAL PLAY')+'</div>'
 const head='<header><div class="mark"></div><strong>'+(home?'Play':mode)+'</strong>'+status+(N.online&&!wait?'<button class="tool" data-go="profile">'+(home?icon('profile'):'')+(N.name||'Account')+'</button>':'')+(home?['controls','settings'].map(k=>'<button class="tool" data-go="'+k+'">'+icon(k)+k+'</button>').join(''):'<button class="tool" data-go="back">‹　 Lobby</button>')+'</header>'
 const local=(k,label)=>'<button class="quick" data-go="'+k+'">'+icon(k)+label+'</button>'
 const act=(k,label,main=false)=>'<button class="action '+(main?'primary':'')+'" data-go="'+k+'">'+label+'</button>'
 const row=html=>'<div class="strip">'+html+'</div>'
 let html
 if(home){
 const desc=['Quick 1v1 • Unrated',N.online?division(N.rating)+' · '+N.rating+' Elo':'Competitive 1v1',N.online?'Create or join a room':'Set your own rules']
 html='<div class="festivalLogo" role="img" aria-label="Otto Brawl"></div>'+
 '<nav class="playList" aria-label="Match types">'+modes.map((k,i)=>'<button class="playChoice" data-go="'+k+'">'+icon(k)+'<span><b>'+k+'</b><small>'+desc[i]+'</small></span><i aria-hidden="true">›</i></button>').join('')+'</nav>'+
 '<div class="solo"><div class="divider">Local play</div><div class="strip">'+local('pvp','Versus')+local('cpu','Vs CPU')+local('train','Training')+'</div></div>'+
 '<div class="sparks" aria-hidden="true">'+Array.from({length:16},(_,i)=>'<i style="left:'+(43+i*17%55)+'%;animation-delay:-'+(i*1.37)+'s;animation-duration:'+(5+i%5)+'s"></i>').join('')+'</div>'
 }else if(wait){
 html='<div class="wait"><div class="portrait" style="'+style(N.pick)+'"></div><p class="tag">'+(N.code?'SHARE ROOM CODE':'SEARCHING FOR A RIVAL')+'</p><h1>'+(N.code||'00:00')+'</h1><p>'+name(N.pick)+'　 /　 '+(N.code?'WAITING FOR PLAYER 2':'1V1')+'</p><div style="display:flex;justify-content:center;gap:18px">'+(N.code?'<button class="quick" data-go="copy">Copy invite</button>':'')+'<button class="quick" data-go="back">Cancel</button></div></div>'
 }else{
 const custom=index===2,rank=index===1
 const desc=['Unrated 1v1. First to three wins.','First to three wins. Leaving a live match counts as a loss.',N.invite?'Invite • '+stageName(N.invite.arena)+' • First to '+N.invite.wins+'. Pick a fighter and join.':'Set the arena and wins, or enter a room code.'][index]
 html='<div class="detail"><div class="lineup">'+ids.map(k=>'<button class="fighter" style="'+style(k)+'" data-go="'+k+'"><div class="portrait"></div><span>'+k+'</span></button>').join('')+'</div><div class="info"><div class="tag" id="subtitle"></div><h1 id="chosen"></h1><p class="intel"></p><div class="loadout"></div><p>'+desc+'</p>'+
 (custom?row(act('wins','First to '+N.wins)+act('arena',stageName(N.arena))):'')+
 (N.online?(custom?row(act('host','Create room',true)+act('pvp','Local versus'))+row('<input aria-label="Room code" maxlength="6" placeholder="Code" autocomplete="off" spellcheck="false">'+act('join','Join room')):row(act('find',rank?(N.name?'Find ranked match':'Sign in to rank'):'Find casual match',true))):'<p>Open the game through the OTTO BRAWL server for '+(custom?'private rooms.':rank?'ranked matchmaking.':'online matchmaking.')+'</p>')+
 (!custom?row(act('cpu',rank?'Practice vs CPU':'Vs computer')+act('pvp','Local versus')):'')+'</div></div>'
 }
 page(head+html+'<div class="msg" role="status"></div>',home?'city hub festival'+(S.ambient?'':' still'):'city hub')
 $('.hub').style.setProperty('--accent',home?'#ffca4a':colors[index]||colors[0])
 $('.msg').textContent=N.msg||'';N.msg=''
 if(home&&!$('.msg').textContent)$('.msg').innerHTML='<span class="location"><i></i>Piazza Nuova　<a href="https://otto-brawl-midnight.onrender.com/home" style="color:#ffda93;pointer-events:auto">Game guide ↗</a></span><span class="guide">'+(I.connected(0)?'<kbd>D-pad</kbd> Move　 <kbd>A</kbd> Select':'<kbd>← ↑ ↓ →</kbd> Move　 <kbd>Enter</kbd> Select')+'</span>'
 const back=()=>{if(wait)N.cancel();else{N.invite=null;menu.show('title')}}
 function pick(k){
 N.pick=k;$('.intel').textContent=data(k).blurb;$('.loadout').innerHTML=['special','ultimate'].map(n=>'<span>'+data(k).moves[n].title+'</span>').join('');$('#chosen').textContent=k;$('#subtitle').textContent=titles[ids.indexOf(k)].toUpperCase()+(index===1&&N.online?'　 /　 '+N.rating+' ELO':'')
 const xp=N.name?G.Mastery.info(k,N.mastery[k]||0):G.Mastery.read(k);$('#subtitle').textContent+='   •   LV '+xp.level+'   '+xp.xp%100+'/100 XP';$('.intel').textContent+='   •   '+(xp.title||xp.goal+' +10 XP')
 const tier=Encore.look(xp.xp)
 $('.loadout').insertAdjacentHTML('beforeend','<span class="kitName">'+Encore.styles[tier]+(tier===0?' → Frost LV2':tier===1?' → Ember LV5':' ★')+'</span>')
 for(const b of all('.fighter'))b.classList.toggle('picked',b.dataset.go===k)
 }
 if(!home&&!wait)pick(N.pick)
 function action(k){
 if(menu.loadingRoster)return
 if(home&&k!=='profile')N.focus=k
 if(!G.rosterReady&&['train','pvp','cpu','host','join','find'].includes(k))return G.loadRoster(menu,()=>action(k))
 A.play('ui')
 if(k==='profile'||(k==='find'&&mode==='ranked'&&!N.name))return openProfile()
 if(k==='back')return back()
 if(k==='copy'){
   const b=$('[data-go=copy]')
   try{navigator.clipboard.writeText(location.origin+location.pathname+'#room='+N.code).then(()=>b.textContent='Copied',()=>b.textContent=N.code)}catch{b.textContent=N.code}
   return
 }
 if(ids.includes(k)){pick(k);A.pick(k,false);return}
 if(k==='arena'){N.arena=N.arena==='roof'?'train':'roof';$('[data-go=arena]').textContent=stageName(N.arena);return}
 if(k==='wins'){N.wins=N.wins%3+1;$('[data-go=wins]').textContent='First to '+N.wins;return}
 if(['pvp','cpu','train'].includes(k)){
 S.arena=index===2?N.arena:'roof';S.mode=k;S.target=index===2?N.wins:3
 if(!home){S.ids[0]=N.pick;if(S.ids[1]===N.pick)S.ids[1]=ids[(ids.indexOf(N.pick)+1)%4]}
 return menu.show('select')
 }
 if(['host','join','find'].includes(k)){
 let code=k==='join'?$('input').value.trim().toUpperCase():null
 if(k==='join'&&!/^[A-F0-9]{6}$/.test(code)){$('.msg').textContent='Enter the six-character room code.';$('input').focus();return}
 N.mode=mode;N.active=true;N.slot=-1;N.code=null;N.since=Date.now()
 N.send('play',{mode,code,id:N.pick,wins:N.wins,arena:N.arena});menu.show('waiting');return
 }
 menu.show(k==='settings'?'options':k)
 }
 const field=$('input');if(field&&N.invite){
   field.value=N.invite.code
   for(const k of ['arena','wins','host','pvp'])$('[data-go="'+k+'"]')?.remove()
   field.readOnly=true
 }
 if(field)field.onkeydown=e=>{if(e.repeat)return;if(e.key==='Enter')action('join');if(e.key==='Escape')field.blur()}
 const buttons=all('.hub button')
 let cur
 function mark(b){cur?.classList.remove('hot');cur=b;b.classList.add('hot')}
 buttons.forEach(b=>{b.onfocus=()=>mark(b);b.onmouseenter=()=>{if(cur!==b)A.play('ui');mark(b)};b.onclick=()=>action(b.dataset.go)})
 mark($('[data-go="'+(home?N.focus||'casual':wait?'back':N.pick)+'"]')||buttons[0])
 menu.list={update(m){
 if(!home&&!wait&&mode==='custom'&&N.invite&&m.ok&&ids.includes(cur.dataset.go)){pick(cur.dataset.go);mark($('[data-go=join]'));return}
 if(wait&&!N.code){const n=Math.floor((Date.now()-N.since)/1000);$('.wait h1').textContent=[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')}
 if(m.back&&!home)return back()
 if(m.ok&&!m.left&&!m.right&&!m.up&&!m.down)return cur.click()
 let dx=+m.right- +m.left,dy=+m.down- +m.up
 if(!dx&&!dy)return
 if(home){
  const rows=[...modes.map(k=>[k]),['pvp','cpu','train',...(N.online?['profile']:[]),'controls','settings']]
  const key=cur.dataset.go,r=rows.findIndex(row=>row.includes(key))
  if(r<0)return
  const dest=dy?rows[r+dy]?.[r+dy===3?1:0]:r===3?rows[r][rows[r].indexOf(key)+dx]:dx>0?'train':null
  if(dest){A.play('ui');mark(buttons.find(b=>b.dataset.go===dest))}
  return
 }
 const pos=b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
 const [x,y]=pos(cur)
 let score=Infinity,to
 for(const b of buttons){const [u,v]=pos(b),d=(u-x)*dx+(v-y)*dy,cross=Math.abs((u-x)*dy-(v-y)*dx)
 if(d>15&&d+cross*2<score){score=d+cross*2;to=b}}
 if(to){A.play('ui');mark(to)}
 }}
}

class Menu extends Phaser.Scene{
 constructor(){super('Menu')}
 create(){this.show(this.startScreen||(N.invite?'custom':'title'));this.startScreen=null;G.loaded();G.Bench?.lobby()}
 show(screen){
 A.panel(screen);this.screen=screen;this.list=null
 const back=()=>this.show('title')
 if(screen==='controls')this.list=controls(back)
 if(screen==='options')this.list=settings(this,back)
 if(['title','waiting',...modes].includes(screen))hub(this,screen)
 if(screen==='select'){
 this.locks=[false,false];this.picks=S.ids.slice()
 this.focus=0
 page('<section class="duel a"></section><section class="duel b"></section><div class="roster"><h1>CHOOSE YOUR<br><em>FIGHTER</em></h1><button class="tab">P1</button><button class="tab">'+(S.mode==='pvp'?'P2':S.mode==='cpu'?'CPU':'DUMMY')+'</button><div class="grid"></div>'+(S.mode==='cpu'?'<button class="level"></button>':'')+'<div class="keys">'+(S.mode==='pvp'?[0,1].map(p=>'P'+(p+1)+'　'+['left','right','light'].map(a=>I.bindings.label(I.MAP[p][a][0])).join(' / ')).join('<br>'):'← / →　 SELECT　　　 ENTER　 LOCK')+'</div></div><button id="back">‹ BACK</button>','select')
 if(S.mode==='train'){
  const btn=document.createElement('button');btn.className='stageSwitch'
  const show=()=>{
   btn.textContent='F2  /  '+stageName(S.arena)
   btn.setAttribute('aria-label','Change arena · '+stageName(S.arena)+' · F2')
  }
  btn.setAttribute('aria-keyshortcuts','F2');btn.onclick=e=>{if(e?.detail)btn.blur();S.arena=S.arena==='train'?'roof':'train';show()};show();$('.roster').append(btn)
 }
 $('#back').onclick=back;this.cards=all('.duel');this.card(0);this.card(1)
 }
 if(screen==='vs'){
 let [a,b]=S.ids
 page(S.ids.map((id,p)=>'<article style="'+style(id)+'"><div class="hero portrait '+((ids.indexOf(id)>=2)!==!!p?'mirror':'')+'"></div><div class="caption"><h1>'+name(id)+'</h1>'+titles[ids.indexOf(id)].toUpperCase()+'</div></article>').join('')+'<div class="line"></div><div class="display vs">VS</div>','versus')
 this.until=this.time.now+(this.seenIntro||S.reduce?500:2100);$('.versus').insertAdjacentHTML('beforeend','<div class="venue">'+stageName(S.arena)+'　 /　 '+(S.mode==='train'?'TRAINING':'FIRST TO '+(S.target||3))+'</div>');this.seenIntro=true;$('.versus').onclick=()=>this.startFight();A.play('versus')
 }
 }
 startFight(){if(this.screen!=='vs')return;this.screen='starting';root.innerHTML='';I.clear();this.scene.start('Fight')}
 coaching(el,id,p){
  const q=S.mode==='pvp'?p:0
  const label=k=>I.bindings.label(I.MAP[q][k][0])
  const pad=k=>I.padOptions.name(q,k)
  const keys=I.connected(q)?['↓ '+pad(1),'Side '+pad(1),pad(1),'↑ '+pad(0)]:['skill','drive','special','lift'].map(label)
  const plan={joey:['Slow grab recovery',0,1,2],nick:['Vulnerable after a rush',1,0,3],landon:['Slow at close range',2,0,3],logan:['Watch your cooldowns',0,3,1]}[id]
  const kit=['skill','drive','special','lift']
  el.querySelector('.matchup').textContent=data(id).blurb+'  •  '+keys[plan[1]]+' '+data(id).moves[kit[plan[1]]].title
 }
 card(p){
  const el=this.cards[p],id=this.picks[p],i=ids.indexOf(id),cpu=p&&S.mode==='cpu',dummy=p&&S.mode==='train'
  const player=cpu?'CPU':dummy?'DUMMY':'P'+(p+1),keys=S.mode==='pvp'?(I.connected(p)?I.padOptions.faces[I.padOptions.profiles[p].labels][0]:I.bindings.label(I.MAP[p].light[0])):I.connected(0)?I.padOptions.faces[I.padOptions.profiles[0].labels][0]:'ENTER'
  delete el.dataset.peek;el.classList.toggle('locked',this.locks[p]);el.style.cssText=style(id)
  el.innerHTML='<div class="poster portrait '+((i>=2)!==!!p?'mirror':'')+'"></div><div class="edge"></div><span class="embers" style="--accent:var(--c)"></span><div class="fighterText"><div class="identity">'+player+'　 /　 '+titles[i].toUpperCase()+'</div><h2>'+id+'</h2><div class="role">'+['Gravity bruiser','Momentum striker','Rhythm brawler','Tactical engineer'][i]+'</div><button class="ready">'+(this.locks[p]?'✓　READY':keys+'　 /　 LOCK IN')+'</button></div><div class="matchup"></div><canvas width="256" height="160"></canvas>'
  const ready=el.querySelector('.ready')
  ready.setAttribute('aria-label',(this.locks[p]?'Unlock ':'Lock in ')+player+' · '+id)
  ready.setAttribute('aria-pressed',String(this.locks[p]))
  this.coaching(el,id,p);ready.onclick=()=>this.lock(p)
  const xp=G.Mastery.read(id)
  if(!dummy&&!cpu)el.querySelector('.role').insertAdjacentHTML('afterend','<div class="kitLine">LV '+xp.level+'　/　'+Encore.styles[Encore.look(xp.xp)]+'　·　'+xp.xp%100+'/100 XP</div>')
  const focus=this.locks[this.focus]?1-this.focus:this.focus
  this.focus=focus
  $('.grid').innerHTML=ids.map((k,j)=>'<button class="portrait tile" aria-label="Select '+k+'" style="'+style(k)+'">'+this.picks.map((v,q)=>v===k?'<span class="flag f'+q+'">'+(q&&S.mode==='train'?'DUMMY':q&&S.mode==='cpu'?'CPU':'P'+(q+1))+'</span>':'').join('')+'</button>').join('')
  all('.tile').forEach((b,j)=>{
   b.dataset.fighter=ids[j]
   b.setAttribute('aria-label','Choose '+ids[j]+' for '+(this.focus?(S.mode==='train'?'dummy':S.mode==='cpu'?'CPU':'P2'):'P1'))
   b.onclick=()=>{this.choose(this.focus,j);this.lock(this.focus)}
  })
  all('.tab').forEach((b,j)=>{b.classList.toggle('active',j===this.focus);b.onclick=()=>{if(!this.locks[j]){this.focus=j;this.card(j);b.blur()}}})
  const cpuButton=$('.level')
  if(cpuButton){cpuButton.textContent='CPU　 /　 '+S.level.toUpperCase()+'　›';cpuButton.onclick=()=>this.difficulty(1)}
 }
 difficulty(n){let l=['easy','normal','hard'];S.level=l[(l.indexOf(S.level)+n+3)%3];save();this.card(1)}
 choose(p,i){if(this.locks[p])return;this.focus=p;this.picks[p]=ids[(i+4)%4];this.card(p);A.pick(this.picks[p],false)}
 lock(p){this.locks[p]=!this.locks[p];if(this.locks[p])A.pick(this.picks[p],true);A.play('confirm');this.card(p)
 if(this.locks.every(Boolean)){S.ids=this.picks.slice();this.show('vs')}}
 update(t){
 I.poll();if(this.loadingRoster){I.clear();return}if(document.querySelector('#profile')){I.clear();return}let m=I.menu();
 if(this.screen==='select'){
 if(S.mode==='train'&&m.stage)$('.stageSwitch').click()
 this.cards.forEach((el,p)=>{
 let id=this.picks[p],ctx=el.querySelector('canvas').getContext('2d'),arr=this.locks[p]?CLIPS[id].win||CLIPS[id].idle:CLIPS[id].idle,n=arr[Math.floor(t/116)%arr.length]
 if(S.reduce)n=arr[0];if(ctx.last===id+n)return;ctx.last=id+n;ctx.setTransform(p?-1:1,0,0,1,p?256:0,0);ctx.clearRect(0,0,256,160);ctx.drawImage(this.textures.get(id).getSourceImage(),n%8*256,Math.floor(n/8)*160,256,160,0,0,256,160)})
 if(m.back){A.play('ui');this.show('title')}
 else if(S.mode!=='pvp'){
 let p=this.focus
 const keys=I.player(0);if(keys.leftP||keys.rightP||m.left||m.right)this.choose(p,ids.indexOf(this.picks[p])+((keys.leftP||(!keys.rightP&&m.left))?-1:1))
 if(S.mode==='cpu'&&(m.up||m.down))this.difficulty(m.up?1:-1)
 if(m.ok&&!m.left&&!m.right&&!keys.leftP&&!keys.rightP)this.lock(p)
 }else for(let p=0;p<2;p++){
 let a=I.player(p);if(a.leftP||a.rightP)this.choose(p,ids.indexOf(this.picks[p])+(a.leftP?-1:1));if(a.lightP||a.okP)this.lock(p)
 }
 }else if(this.screen==='vs'){if(m.back)S.mode==='online'?N.cancel():this.show('select');else if(m.ok||t>=this.until)this.startFight()}
 else this.list?.update(m)
 I.clear()
 }
}
const set=(el,txt)=>{if(el.textContent!==txt)el.textContent=txt}
class Hud extends Phaser.Scene{
 constructor(){super('Hud')}
 create(){
 this.g=true;this.pauseList=null;this.fightT=0;this.tt=[0,0]
 root.innerHTML=S.ids.map((id,p)=>'<div style="'+style(id)+';'+(p?'right':'left')+':23px" class="pbar '+(p?'right':'')+'"><div class="portrait rev"></div><div class="upper"><b class="rev">'+id+'</b><span class="rev">'+(p&&S.mode==='cpu'?'CPU':p&&S.mode==='train'?'BOT':S.mode==='online'?(p===N.slot?'YOU':N.names[p].slice(0,10)):'P'+(p+1))+'</span><div class="wins"></div></div><div class="pct rev"><b>0</b><small>%</small></div><div class="meter guard"><i></i></div><div class="meter charge"><i></i></div><div class="status rev"></div></div><div class="shout display" style="'+(p?'right':'left')+':40px"></div><div class="move display" style="'+style(id)+';'+(p?'right':'left')+':24px"></div>').join('')+'<div class="time"><b></b><div></div></div><div class="notice display"></div><div id="modal"></div>'
 root.insertAdjacentHTML('beforeend','<div id="labMoves" hidden></div><div id="labhelp"></div><div id="netnote"></div><div id="labline"></div><div id="pips"><span></span><span></span></div>')
 this.bars=all('.pbar').map(el=>({wins:el.querySelector('.wins'),status:el.querySelector('.status'),pct:el.querySelector('.pct b'),fills:el.querySelectorAll('i')}))
 this.shouts=all('.shout');this.moves=all('.move');this.notice=$('.notice');this.clock=$('.time b');this.round=$('.time div')
 this.events.once('shutdown',()=>{this.g=null;this.pauseList=null})
 }
 shout(p,txt){if(!this.g)return;this.tt[p]=48;set(this.shouts[p],txt);if(!S.reduce)this.shouts[p].animate([{transform:'scale(1.17)'},{transform:'scale(1)'}],160)}
 combo(p,n){this.shout(p,n+' HITS')}
 draw(M){
 if(this.pauseList)return
 const fight=this.scene.get('Fight')
 $('#netnote').textContent=S.mode==='online'?N.note||(fight.networkDebug?[(N.ping||0)+'ms','jitter '+(N.jitter||0),'queue '+N.frames.length,'ack '+N.ack,'sync errors '+N.mismatches,'corrections '+(fight.projection?.corrections||0),'max depth '+(fight.projection?.maxDepth||0)].join('  /  '):N.ping!=null?N.ping+' ms  ·  ±'+(N.jitter||0)+' ms':''):''
 if(S.mode==='train'){set($('#labline'),fight.labStatus());set($('#labhelp'),Drills.coach(fight));Drills.draw(fight)}
 const pips=$('#pips').children
 M.fighters.forEach((f,i)=>{const text=(f.ground?'':(f.jumps?'◆ Jump':'◇ Jump')+'   '+(f.riseUsed?'◇ Rise':'◆ Rise'));set(pips[i],text)})

 M.fighters.forEach((f,p)=>{
 let {wins,status,fills,pct}=this.bars[p]
 set(wins,'◆'.repeat(M.wins[p])+'◇'.repeat(M.target-M.wins[p]))
 fills.forEach((el,i)=>el.style.transform='scaleX('+[f.guard,f.meter][i]/100+')')
 fills[0].style.background=f.guard<25?'#ff4365':'#adfaff'
 fills[1].parentNode.classList.toggle('ready',f.meter===100)
 fills[0].parentNode.classList.toggle('low',f.guard<25)
 if(pct.textContent!==String(f.damage)){
  set(pct,String(f.damage));pct.parentNode.style.color=f.damage>=135?'#ff4155':f.damage>=85?'#ff8150':f.damage>=45?'#ffdc55':'#fff'
  pct.parentNode.style.fontSize=f.damage>999?'45px':'61px'
  pct.parentNode.classList.toggle('danger',f.damage>=135)
  if(!S.reduce)pct.parentNode.animate([{scale:'1.2',translate:'0 -3px'},{scale:'1',translate:'0 0'}],180)
 }
 const local=S.mode==='online'?p===N.slot:p===0||S.mode==='pvp'
 const ult=local&&f.meter===100?'ULT '+(I.connected(S.mode==='online'?0:p)?I.padOptions.name(S.mode==='online'?0:p,9):I.bindings.label(I.MAP[S.mode==='online'?0:p].ult[0])):'ULT READY'
 set(status,(f.meter===100?ult:'ULT '+Math.floor(f.meter))+'   /   '+(f.specialCd?'SP '+(f.specialCd/60).toFixed(1):'SP READY'))
 status.style.color=f.meter===100?'#ffd342':'white'
 let text=f.wall?(f.climb?'WALL CLIMB':'GRIP '+Math.ceil(f.grip*100/96)+'%'):f.kickTicks?'WALL JUMP':f.move?f.d.moves[f.move].title:f.cool.skill?'Mine '+(f.cool.skill/60).toFixed(1):f.cool.lift?'Shield '+(f.cool.lift/60).toFixed(1):''
 const beat=f.clock%30
 const passive=f.id==='joey'?(f.power?'ASCENDED '+(f.power/60).toFixed(1)+'s':'AURA '+f.charge):
 f.id==='nick'?(f.charge>=60?'REDLINE ':'PACE ')+f.charge:
 f.id==='landon'?(beat<5||beat>=26?'◆ BEAT ◆':'BEAT '+Math.ceil((26-beat)/6)):
 (f.hot?'COOLING ':'HEAT ')+f.charge
 text=f.shift>=0?'RAGE • AWAKENING':f.rage?'RAGE '+(f.rage/60).toFixed(1)+'s':text||passive
 set(this.moves[p],text);this.moves[p].hidden=!text
 if(this.tt[p]>0&&!--this.tt[p])set(this.shouts[p],'')
 })
 set(this.clock,S.mode==='train'?'∞':''+Math.ceil(M.clock/60));this.clock.parentNode.classList.toggle('clutch',S.mode!=='train'&&M.clock<=600)
 const final=M.wins.every(w=>w===M.target-1)
 set(this.round,S.mode==='train'?'TRAINING':final?'FINAL':'ROUND '+M.round)
 let msg=M.phase==='intro'?(final?'FINAL ROUND':M.message):M.phase==='ko'?(M.timer>96?M.message.split('  ')[0]:M.message.includes('DRAW')?'DRAW':M.fighters.some(f=>f.victory&&f.damage===0)?'PERFECT!':name(M.fighters.find(f=>f.victory)?.id||'')+' WINS'):this.fightT>0?'FIGHT!':''
 if(this.notice.textContent!==msg){set(this.notice,msg);if(msg&&!S.reduce)this.notice.animate([{transform:'scale(1.5)',opacity:0},{transform:'scale(1)',opacity:1}],175)}
 if(this.fightT>0)this.fightT--
 }
 closeMenu(){this.pauseList=null;$('#modal').innerHTML='';I.clear()}
 openMenu(title,items){
 let host=$('#modal'),resume=items[0].go
 const back=()=>this.openMenu(title,items)
 if(title==='PAUSED'){
 page('<div class="eyebrow">'+stageName(this.scene.get('Fight').M.arena).toUpperCase()+'</div><h1>GAME <em>PAUSED</em></h1><div class="list"></div>'+(S.mode==='train'?Drills.guide:''),'scrim',host)
 this.pauseList=new List($('.list'),[['Resume',resume],['Restart match',items[3].go],['Controls',()=>this.pauseList=controls(back,host)],['Settings',()=>this.pauseList=settings(this,back,host)],['Character select',items[4].go],['Main menu',items[5].go]],resume)
 this.pauseList.top=true;return
 }
 const fight=this.scene.get('Fight'),m=fight.M,p=m.winner,id=S.ids[p],st=fight.stats
 const rows=[['Damage',...st.map(q=>Math.round(q.damage))],['Hits',...st.map(q=>q.hits)],['Best combo',...st.map(q=>q.best)],['Blocks',...st.map(q=>q.blocks)],['Parries',...st.map(q=>q.parry)],['Specials',...st.map(q=>q.special)],['Ultimates',...st.map(q=>q.ultimate)],['Ring-outs won',...st.map(q=>q.out)]]
 page('<div class="winner portrait" style="'+style(id)+'"></div><div style="position:absolute;left:52px;bottom:72px"><span class="eyebrow">'+(S.mode==='online'?(p===N.slot?'YOU WIN':'RIVAL WINS'):p&&S.mode==='cpu'?'CPU VICTORY':('PLAYER '+(p+1)+' VICTORY'))+'</span><h1 style="font-size:109px">'+id+'</h1><span class="eyebrow">'+titles[ids.indexOf(id)]+'</span></div><div class="surface scorecard"><div class="eyebrow">MATCH REPORT　 /　 '+Math.floor(fight.elapsed/60)+' S'+(S.mode==='online'&&N.mode==='ranked'?'<span id=rankDelta></span>':'')+'</div><h2 style="margin:12px 0">'+name(S.ids[0])+'　<em>'+m.wins.join(' – ')+'</em>　'+name(S.ids[1])+'</h2>'+rows.map(([n,a,b])=>'<div class="row"><span>'+a+'</span><span>'+n+'</span><span>'+b+'</span></div>').join('')+'<div class="list"></div></div>','city',host)
 const loser=m.fighters[1-p],online=S.mode==='online'
 const reason=loser.out?(loser.jumps>0?'P'+(2-p)+' went out with a jump left.':!loser.riseUsed?'P'+(2-p)+' went out with rising recovery available.':'P'+(2-p)+' spent both jump and rising recovery.'):'Time • '+m.fighters[p].damage+'% vs '+loser.damage+'%'
 const summary=document.createElement('div')
 summary.className='verdict';summary.textContent=reason
 const synced=online&&!!N.accountMatch
 const earned=synced?[]:G.Mastery.award(m,S.mode,N.slot,st)
 if(synced){
  const line=document.createElement('div');line.id='onlineXP';line.style.cssText='color:#ffdb79;font:bold 15px Arial;margin-top:4px'
  line.textContent=N.result?.reward?rewardText(N.result.reward):'Saving online XP…';summary.append(line)
 }
 for(const a of earned){const line=document.createElement('div');line.style.cssText='color:#ffdb79;font:bold 15px Arial;margin-top:4px';line.textContent=rewardText(a);summary.append(line)}
 $('.scorecard .list').before(summary)
 const note=document.createElement('div');note.id='rematchNote';$('.scorecard').append(note)
 function dismiss(){if(online){N.asking=false;N.send('dismiss')}}
 if(online){
  items=[{label:'Rematch',go:()=>{
   if(!N.online){note.textContent='Offline • return to lobby';return}
   N.asking=true;N.send('rematch',{match:N.match})
  }},{label:'Change fighter',go:()=>{dismiss();fight.leave(N.mode)}},{label:'Lobby',go:()=>{dismiss();fight.leave('title')}}];report()
 }
 if(fight.clip)items.splice(1,0,{label:'Practice last 5s',go:()=>{
   dismiss()
   S.practice={clip:fight.clip,slot:online?N.slot:S.mode==='cpu'?0:1-p}
   S.mode='train';this.closeMenu();fight.scene.restart()
 }})
 this.pauseList=new List($('.list'),items.map(o=>[o.label,o.go]));A.play('victory')
 }
}
G.Scenes={Menu,Hud}
})(window)
