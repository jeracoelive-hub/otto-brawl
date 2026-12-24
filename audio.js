(function(G){
 const A=G.Audio8={muted:false},bank=G.SOUND_BANK||{},clips={},buses={},active=new Set(),memory=new WeakMap()
 let ctx,master,wind,ambient=false
 const library=G.SCORE
 let track='',duck,energy=0,nowSpeaking,priority=0,queue=[],started=false,quietUntil=0,paused=false
 let step=0,next=0,bpm=136,playTicks=0,accentUntil=0,vacuum=0,limit=false,activeTrack='',peakRound=false
 const playing=new Set()
 let roar=null,rageBuffer=null,shiftFrame=-1,offset=0
 function stopRoar(){
  if(roar){roar.stop();roar.disconnect();roar=null;mix()}
 }
 A.rageSync=frame=>{
  const rewind=frame<shiftFrame
  shiftFrame=frame
  if(rewind||frame<0||paused){stopRoar();return}
  if(!rageBuffer||!ctx)return
  const time=frame/60
  if(roar&&Math.abs(ctx.currentTime-offset-time)<.12)return
  stopRoar()
  if(time>=rageBuffer.duration)return
  roar=ctx.createBufferSource();roar.buffer=rageBuffer
  roar.connect(buses.voices);offset=ctx.currentTime-time;roar.start(0,time);mix()
 }
 function mix(){
  if(!duck)return
  const t=ctx.currentTime,g=duck.gain
  g.cancelScheduledValues(t)
  const duckLevel=u=>paused?.09:roar?.13:u<vacuum?.025:nowSpeaking?.29:u<accentUntil?.45:1
  g.setTargetAtTime(duckLevel(t),t,.018)
  for(const at of [vacuum,accentUntil].filter(x=>x>t).sort((a,b)=>a-b))g.setTargetAtTime(duckLevel(at),at,.055)
 }
 function carve(seconds,mute=0){
  if(!ctx)return
  accentUntil=Math.max(accentUntil,ctx.currentTime+seconds)
  vacuum=Math.max(vacuum,ctx.currentTime+mute);mix()
 }
 function fade(note,t){
  if(!note||!playing.has(note))return
  note.g.gain.cancelScheduledValues(t)
  note.g.gain.setTargetAtTime(0,t,.008);note.node.stop(t+.047)
 }
 function sample(k,t,p,v,d,pan,bus){
  if(!clips[k])return
  const node=ctx.createBufferSource(),g=ctx.createGain(),st=ctx.createStereoPanner()
  node.buffer=clips[k];node.playbackRate.value=2**(p/12);st.pan.value=pan
  g.gain.value=v;g.gain.setTargetAtTime(0,t+d,.011)
  node.connect(g).connect(st).connect(buses[bus])
  const note={node,g};playing.add(note)
  node.onended=()=>{playing.delete(note);node.disconnect();st.disconnect();g.disconnect()}
  node.start(t);node.stop(t+d+.068)
 }
 function beat(n,t){
  if(!activeTrack||n%16===0&&limit&&activeTrack==='battle'){activeTrack=limit?'limit':track}
  const grid=library[activeTrack].grid,unit=15/bpm
  for(const [k,p,v,l,pan,ch,delay] of grid[n%grid.length]){
   const level=ch===2?.22+.78*energy:1
   sample(k,t+delay*unit,p,v*level,l*unit,pan,ch===1?'vocals':'music')
  }
 }
 let backing=null,lobby=null,loop=null
 function currentMusic(){
  if(track==='title'||track==='select')return lobby
  if(track==='battle'||track==='final')return backing
  return null
 }
 function musicReady(){
  if(loop||!currentMusic())return
  for(const note of playing)fade(note,ctx.currentTime)
  startLoop()
 }
 const calls='title choose joey nick landon logan ready r1 r2 r3 r4 r5 fight out ko perfect time w1 w2 win loss broken parry streak wow counter'.split(' ')
 const samples=[35027,32368,34494,29011,31545,29079,35615,31186,30005,30366,31093,30283,27574,28637,29585,31402,31868,30414,31575,32602,32124,31444,29293,30753,28197,34926]
 function loadSound(url,ready){
  fetch(url).then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data)).then(ready).catch(()=>console.warn('Using fallback audio'))
 }
 function installCalls(src){
  let pos=0
  calls.forEach((k,i)=>{
   const start=Math.round(pos*src.sampleRate/24000)
   pos+=samples[i]
   const size=Math.round(pos*src.sampleRate/24000)-start
   const dst=ctx.createBuffer(1,size,src.sampleRate)
   dst.copyToChannel(src.getChannelData(0).subarray(start,start+size),0)
   clips['say'+k]=dst
  })
 }
 function stopLoop(){
  if(!loop)return
  const {node,g}=loop,t=ctx.currentTime
  g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.018);node.stop(t+.1);loop=null
 }
 function startLoop(){
  const node=ctx.createBufferSource(),g=ctx.createGain()
  node.buffer=currentMusic();node.loop=true
  g.gain.value=0
  g.gain.setTargetAtTime(.48,ctx.currentTime,.018)
  node.connect(g).connect(buses.music)
  node.onended=()=>{node.disconnect();g.disconnect()}
  node.start();loop={node,g};bpm=node.buffer===lobby?140:89.4032
 }
 function pump(){
  if(loop)return
  if(!ctx||!track||paused||document.hidden||ctx.state!=='running')return
  const t=ctx.currentTime
  if(next<t-.02)next=t+.012
  while(next<t+.18){
   beat(step++,Math.max(next,t+.002))
   next+=15/bpm
  }
 }
 A.song=k=>{
  if(!ctx||track===k)return
  for(const note of playing)fade(note,ctx.currentTime)
  if(loop&&loop.node.buffer===lobby&&(k==='title'||k==='select')){
   track=activeTrack=k;return
  }
  stopLoop();track=k;activeTrack=k;limit=false;energy=playTicks=step=0;paused=false;accentUntil=vacuum=0
  bpm=library[k]?.bpm||150;next=ctx.currentTime+.010;mix();if(currentMusic())startLoop();else pump()
 }
 A.tempo=()=>bpm
 function accelerate(m){
  if(loop||!['battle','final'].includes(track)||paused)return
  playTicks++
  const risk=Math.max(...m.fighters.map(f=>f.damage))
  const elapsed=Math.max(playTicks/60,99-m.clock/60)
  const peak=track==='final'
  const target=peak?Math.min(195,192+elapsed*.09+risk*.013):Math.min(190,155+Math.min(3,m.round-1)*2+elapsed*.37+Math.min(19,risk*.155))
  bpm=Math.max(bpm,Math.min(bpm+.14,target))
  if(!peak&&(risk>=85||bpm>=175))limit=true
  energy=Math.max(peak?1:bpm>=176?.88:bpm>=165?.53:.12,risk>=135?1:risk>=85?.75:ctx.currentTime<quietCombo?.85:0)
 }
 function startScore(){
  if(started)return;started=true
  duck=ctx.createGain();duck.connect(master)
  for(let k of ['music','vocals']){buses[k].disconnect();buses[k].connect(duck)}
  setInterval(pump,25);A.song('title');A.say('title',2)
 }
 function hush(){
  queue=[]
  if(nowSpeaking){nowSpeaking.onended=null;nowSpeaking.stop();nowSpeaking=null}
  mix()
 }
 A.say=(k,p=1,wait=false)=>{
  if(!ctx||!clips['say'+k]||!G.Settings.announcer||document.hidden)return
  if(nowSpeaking){
   if(wait&&queue.length<2){queue.push([k,p]);return}
   if(p<priority)return
   hush()
  }
  priority=p
  const src=nowSpeaking=ctx.createBufferSource(),v=ctx.createGain()
  src.buffer=clips['say'+k];v.gain.value=1.12;src.playbackRate.value=.99
  src.connect(v).connect(buses.announcer)
  src.onended=()=>{if(nowSpeaking!==src)return;nowSpeaking=null;mix();if(queue.length)A.say(...queue.shift())}
  mix();src.start()
 }
 A.panel=k=>{
  if(k==='select'){A.song(k);A.say('choose',3)}
  if(k==='vs'){A.song(k);A.say('ready',2,true)}
  if(['title','casual','ranked','custom','waiting'].includes(k)&&ctx){if(k==='title')hush();A.song('title')}
 }
 A.pick=(id,lock)=>{
  cue(({joey:'engine',nick:'red',landon:'stalk',logan:'fang'})[id],null,lock?.57:.33,lock?1:1.12,'menu')
  if(lock){cue(id+'ha',null,.31,1,'voices');A.say(id,4,priority===4&&!!nowSpeaking)}
 }
 A.pause=v=>{paused=v;A.rageSync(shiftFrame);if(v){hush();if(ctx)for(const note of playing)fade(note,ctx.currentTime)}else if(ctx)next=ctx.currentTime+.02;mix();cue('lock',null,.3,v?.69:1.36,'menu')}
 A.round=m=>{quietCombo=0;hush();A.song('');cue('inhale',null,.33,1,'voices');A.say('r'+(m.wins.every(x=>x===m.target-1)?5:m.round),5)}
 A.score=(m,events)=>{
  if(!ctx)return
  for(let e of events){
   const final=m.wins.every(x=>x===m.target-1)
   if(e.parried){carve(.2,.085);cue('suck',e.f,.31,1.65)}
   if(e.type==='swing'&&e.f.move==='ultimate'){carve(.4,.13);cue('inhale',e.f,.36,1.48,'voices')}
   if(e.type==='ringout'){carve(.42,.18);cue('collapse',e.f,.79,.92)}
   if(e.type==='hit'&&e.by.move==='ultimate'){carve(.55,.14);cue('floor',e.f,.86,1);cue('black',e.f,.55,.97)}
   else if(e.type==='hit'&&e.heavy){carve(.19);cue(clips.knockout?'knockout':'black',e.f,.43,1.12)}
   if(e.type==='grip')cue('skid',e.f,.44,1.45,'movement')
   if(e.type==='climb'||e.type==='spring'){cue('rise',e.f,.43,1.2,'movement');voice(e.f,'ex',.36)}
   if(e.type==='guardbreak')cue('crash',e.f,.39,1.28);if(e.parried)cue('hat',e.f,.42,.78);if(e.type==='jump'&&e.air)cue('swipe',e.f,.15,1.5,'movement');if(e.type==='dash')cue('cloth',e.f,.23,1.35,'movement');if(e.type==='land'&&!e.f.soft)cue('pedal',e.f,.2,1.4,'movement');if(e.type==='fight'){A.song(final?'final':'battle');A.say('fight',7);quietUntil=ctx.currentTime+1}
   if(e.type==='matchover'){
    A.song('win');A.say(G.Settings.mode==='cpu'?(e.winner?'loss':'win'):'w'+(e.winner+1),7)
   }
   if(e.type==='roundover'){
    if(e.winner>=0&&m.wins[e.winner]>=m.target&&m.fighters[1-e.winner].out)cue('knockout',null,.72,.79)
    A.song('');A.say(m.fighters.some(f=>f.out)?'out':m.clock<=0?'time':'ko',7)
    if(e.winner>=0&&m.fighters[e.winner].damage===0)A.say('perfect',6,true)
   }
   if(e.type==='hit'){
    cue(e.heavy?'crush':'step',e.f,e.heavy?.27:.19,1.42)
    if(e.combo>=2)quietCombo=ctx.currentTime+.9
    if(e.by.id==='landon'&&G.Settings.riff&&duck){
     carve(e.combo>=3?.75:.25)
    }
   }
   if(ctx.currentTime>quietUntil&&m.phase==='fight'){
    const key=e.type==='guardbreak'?'broken':e.parried?'parry':e.type==='hit'?(e.combo>=4?'streak':e.combo===3?'wow':e.counter?'counter':null):null
    if(key){A.say(key);quietUntil=ctx.currentTime+3.3}
   }
  }
  if(m.phase==='fight')accelerate(m)
 }
 let quietCombo=0
 function refresh(){
  if(!ctx)return
  const s=G.Settings,t=ctx.currentTime
  master.gain.setTargetAtTime(A.muted||document.hidden?0:s.master/100,t,.007)
  for(let [k,g] of Object.entries(buses))g.gain.setTargetAtTime(s[k]/100,t,.009)
 }
 A.refresh=refresh
 function init(){
  ctx=new AudioContext({latencyHint:'interactive'})
  master=ctx.createGain()
  const comp=ctx.createDynamicsCompressor()
  comp.threshold.value=-10;comp.knee.value=8;comp.ratio.value=12;comp.attack.value=.001;comp.release.value=.085
  const safety=ctx.createWaveShaper(),curve=new Float32Array(8193)
  for(let i=0;i<curve.length;i++){
   const x=i/4096-1,a=Math.abs(x)
   curve[i]=Math.sign(x)*(a<.69?a:.69+.18*Math.tanh((a-.69)/.18))
  }
  safety.curve=curve
  master.connect(comp).connect(safety).connect(ctx.destination)
  for(let k of ['menu','combat','wind','voices','movement','riff','music','vocals','announcer']){
   const b=buses[k]=ctx.createGain();b.connect(master)
  }
  refresh()
  if(G.RAGE_WAV)loadSound(G.RAGE_WAV,b=>{rageBuffer=b;A.rageSync(shiftFrame)})
  if(G.KNOCKOUT)loadSound(G.KNOCKOUT,data=>{clips.knockout=data})
  loadSound(G.CALLS,installCalls)
  loadSound(G.ANGEL,data=>{lobby=data;musicReady()})
  loadSound(G.DISTRICT,data=>{backing=data;musicReady()})
  if(G.AUDIO_URL){
   const fetchAudio=()=>fetch(G.AUDIO_URL).then(r=>r.json()).then(samples=>{Object.assign(bank,samples);decode()}).catch(()=>{addEventListener('pointerdown',fetchAudio,{once:true})})
   fetchAudio()
  }else decode()
 }
 function decode(){
  for(let [k,v] of Object.entries(bank)){
   if(k.startsWith('say')&&clips[k])continue
   const bytes=atob(v),buf=clips[k]=ctx.createBuffer(1,bytes.length/2,24000),d=buf.getChannelData(0)
   for(let i=0;i<d.length;i++)d[i]=((bytes.charCodeAt(i*2)|bytes.charCodeAt(i*2+1)<<8)<<16>>16)/32768
   delete bank[k]
  }
  if(ambient)A.ambience(true)
 }
 A.unlock=()=>{try{if(!ctx)init();startScore();if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}}
 for(let n of ['keydown','pointerdown','gamepadconnected'])addEventListener(n,A.unlock,true)
 document.addEventListener('visibilitychange',refresh)
 function cue(k,f,vol=.5,rate=1,bus='combat',delay=0){
  if(!ctx||!clips[k]||A.muted||document.hidden||!G.Settings[bus]||!G.Settings.master)return
  if(active.size>25&&bus==='movement'||active.size>44)return
  const src=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner()
  src.buffer=clips[k];src.playbackRate.value=rate*(.968+Math.random()*.064)
  g.gain.value=vol;p.pan.value=f?Math.max(-.52,Math.min(.52,(f.x-320)/375)):0
  src.connect(g).connect(p).connect(buses[bus])
  active.add(src);src.onended=()=>{active.delete(src);src.disconnect();g.disconnect();p.disconnect()}
  src.start(ctx.currentTime+delay)
 }
 A.ambience=on=>{
  if(!on)silence();ambient=on
  if(wind){wind.stop();wind=null}
  if(ctx&&on&&clips.wind){
   wind=ctx.createBufferSource();wind.loop=true;wind.buffer=clips.wind
   const g=ctx.createGain();g.gain.value=.09;wind.connect(g).connect(buses.wind);wind.start()
  }
 }
 A.play=k=>{
  if(k==='victory'||k==='fight'||k==='versus')return cue('floor',null,.39,k==='versus'?.91:1.12,'menu')
  if(k==='train')return cue(k,null,.28,1,'wind')
  const entry={ui:['click',.19],confirm:['lock',.38],versus:['vs',.61],victory:['win',.41],fight:['fight',.52],roundover:['round',.38]}[k]
  if(entry)cue(entry[0],null,entry[1],1,['fight','roundover'].includes(k)?'combat':'menu',k==='roundover'?.16:0)
 }
 function mem(f){if(!memory.has(f))memory.set(f,{next:0,step:0});return memory.get(f)}
 function voice(f,k,v,force=false){
  if(!ctx)return
  let m=mem(f)
  if(!force&&m.next>ctx.currentTime)return
  m.next=ctx.currentTime+(k==='ex'?.24:.31)
  cue(f.id+k,f,v,1,'voices')
 }
 // Impact-triggered 808 breaks at the current tempo.
 const phrases=new Map()
 function cut(slot){
  const band=phrases.get(slot)
  if(!band)return
  phrases.delete(slot)
  const t=ctx.currentTime
  band.out.gain.setTargetAtTime(0,t,.009)
  for(const s of band.notes)s.stop(t+.046)
 }
 function silence(){for(const slot of phrases.keys())cut(slot)}
 function riff(e){
  const f=e.by,m=mem(f),slot=f.slot
  cut(slot)
  if(!G.Settings.riff||!G.Settings.master||document.hidden||A.muted)return
  const n=e.combo,part=m.bar||0
  m.bar=(part+1)%12
  const root=[0,0,1,-2,0,3,0,-2,0,1,-2,0][part]
  const level=Math.min(4,n)
  const out=ctx.createGain(),notes=new Set(),start=ctx.currentTime
  phrases.set(slot,{out,notes})
  out.connect(buses.riff)
  const side=Math.max(-.22,Math.min(.22,(f.x-320)/700))
  function play(key,beat,pitch,gain,pan=0,len=2){
   if(!clips[key])return
   const src=ctx.createBufferSource(),vol=ctx.createGain(),st=ctx.createStereoPanner()
   const t=start+beat*15/bpm
   src.buffer=clips[key];src.playbackRate.value=2**(pitch/12)
   st.pan.value=pan+side
   vol.gain.setValueAtTime(gain,t);vol.gain.setTargetAtTime(0,t+len,.013)
   src.connect(vol).connect(st).connect(out)
   notes.add(src)
   src.onended=()=>{notes.delete(src);src.disconnect();vol.disconnect();st.disconnect()
    if(!notes.size){out.disconnect();if(phrases.get(slot)?.out===out)phrases.delete(slot)}}
   src.start(t);src.stop(t+Math.min(len+.07,src.buffer.duration/src.playbackRate.value))
  }
  const unit=15/bpm
  play('boot',0,0,.76,0,.16);play(level>=4?'engine':level===3?'red':level===2?'stalk':'blood',root===-2?0:.16,root,.69,0,level>=3?4*unit:2*unit)
  if(level>=2){play('clap',1,2,.45,.12);play('tick',1.5,3,.34,-.15)}
  if(level>=3){
   play('crash',0,0,.26);play('collapse',4,0,.63,0,4*unit)
   for(let i=0;i<8;i++)play('tick',2+i*.5,i-3,.21,i%2?.35:-.35)
   for(let i of [2,3,6])play('snare',i,i-4,.31)
   if(level===4)for(let i=0;i<6;i++)play('metal',i,2-i,.21,.16,.105)
  }
 }
 const pitch={joey:.8,nick:1.19,landon:.97,logan:1.05}
 const moves={jab:['swipe',1.25],jab2:['swipe',1.02],kick:['sweep',.91],grab:['cloth',.76],low:['sweep',1.23],air:['fall',1.21],lift:['rise',.94],drive:['rush',1.18],skill:['swipe',.88],special:['sweep',.82],ultimate:['rush',.74]}
 // Short original envelopes, routed through the existing volume and mute buses.
 function signature(f,key,m){
  const i=Object.keys(f.d.moves).indexOf(key)
  const chord=f.id==='landon',base=chord?[110,146.83,164.81,196,220][i%5]:({joey:82,nick:168,logan:580})[f.id]*(1+i*.04)
  const len=key==='ultimate'?.58:chord?.24:f.id==='nick'?.075:.17
  const tones=chord?(f.onBeat?[1,1.5,2,3]:[1,1.5]):f.id==='joey'?[1,.5]:[1,2]
  tones.forEach((mult,n)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
   const at=ctx.currentTime+n*(chord?.018:.009)
   osc.type=chord?'sawtooth':f.id==='logan'?'sine':'triangle'
   osc.frequency.setValueAtTime(base*mult,at)
   osc.frequency.exponentialRampToValueAtTime(base*mult*(chord?.99:f.id==='logan'?1.78:.32),at+len)
   gain.gain.setValueAtTime(.0001,at)
   gain.gain.exponentialRampToValueAtTime((chord?.035:m.heavy?.13:.08)/(1+n),at+.005)
   gain.gain.exponentialRampToValueAtTime(.0001,at+len)
   pan.pan.value=Math.max(-.8,Math.min(.8,(f.x-320)/320))
   osc.connect(gain).connect(pan).connect(buses[chord?'riff':'combat'])
   osc.onended=()=>{osc.disconnect();gain.disconnect();pan.disconnect()}
   osc.start(at);osc.stop(at+len+.01)
  })
 }
 function strike(f){
  const key=f.move,m=f.d.moves[key],r=pitch[f.id],t=f.t
  const [s,speed]=moves[m.pose]
  if(t===Math.max(1,m.wind-(m.heavy?5:3))){
   cue(s,f,m.heavy?.45:.3,r*speed)
   if(!m.shot&&!m.barrier&&key!=='ultimate')voice(f,m.heavy?'ha':'ex',m.heavy?.52:.31)
  }
  if(t===m.wind){
   signature(f,key,m)
   let sig=m.shot==='orbital'?'drone':m.shot||(m.barrier?'shield':f.id)
   if(sig!=='landon')cue(sig,f,m.shot||m.barrier?.55:key==='ultimate'?.62:m.heavy?.36:.18,speed)
   if(key==='ultimate'){cue('crush',f,.56,.77);if(f.id!=='landon')cue(f.id,f,.32,1.35,'combat',.089)}
   if(key==='drive')cue('skid',f,.22,r)
   if(m.shot&&key!=='jab')voice(f,'ex',.31)
  }
  if(m.double&&t===m.wind+3)cue('swipe',f,.49,1.44)
 }
 A.step=(fs,ev,frozen)=>{
  if(!ctx||frozen)return
  for(let f of fs){
   let m=mem(f),r=pitch[f.id],state=f.state
   const motion=(k,v,s=1)=>cue(k,f,v,r*s,'movement')
   if(state==='attack')strike(f)
   if(state==='run'){
    if(m.state!=='run'||m.step<=0){motion('step',.24,m.alt?1.08:.94);m.alt=!m.alt;m.step=Math.abs(f.vx)>1.5?9:14}
    m.step--
   }
   if(state==='block'&&m.state!=='block')motion('brace',.32)
   if(f.release===6||f.crouch&&!m.crouch&&f.ground)motion('cloth',.18)
   if(f.turn===3||f.brake===4)motion('skid',.23)
   if(f.recover===10||state==='air'&&m.state==='down')motion('rise',.23)
   if(f.spawn===17){cut(f.slot);motion('air',.25,.69)}
   if(f.vy>6&&!(m.vy>6))motion('fall',.22)
   if(f.shield===0&&m.shield===1)motion('shield',.21,.63)
   for(const q of f.shots)if((q.kind==='mine'||q.kind==='drone')&&!q.delay&&!mem(q).armed){
    mem(q).armed=true;cue(q.kind==='mine'?'arm':'fall',q,.34,1.18)
   }
   Object.assign(m,{state,crouch:f.crouch,vy:f.vy,shield:f.shield})
  }
  for(let e of ev){
   const f=e.f,r=f&&pitch[f.id]
   switch(e.type){
    case 'swing':
     cue('cloth',f,.17,r,'movement')
     if(f.move==='ultimate'){cue('charge',f,.48,22/f.d.moves.ultimate.wind);voice(f,'roar',.66,true)}
     else if(f.move==='special')cue('charge',f,.28,1.56)
     break
    case 'hit':
     cut(f.slot)
     if(e.by.id==='landon')riff(e)
     cue(e.dead?'ko':e.grab?'crush':e.heavy?'kick':'fist',f,.86,pitch[e.by.id]*(1+.03*Math.min(4,e.combo-1)))
     if(e.counter||e.dead)cue('break',f,.34,1.23)
     if(e.grab)cue('land',f,.55,.74,'combat',.085)
     voice(f,e.dead?'down':'hurt',e.dead?.73:.51,e.dead||e.heavy)
     break
    case 'guardbreak':cut(f.slot);cue('break',f,.75);cue('crush',f,.59);voice(f,'hurt',.52,true);break
    case 'blocked':cue(e.parried?'parry':'block',f,.67,r);if(e.parried)voice(f,'ex',.36);break
    case 'land':cue(f.state==='down'?'crush':f.soft?'step':'land',f,f.soft?.23:.46,r,'movement');break
    case 'jump':cue(e.air?'air':'rise',f,.32,r,'movement');if(e.air)voice(f,'ex',.26);break
    case 'dash':cue(f.retreat?'sweep':'rush',f,.38,r,'movement');if(f.id!=='landon')cue(f.id,f,.2,1.4,'movement');break
    case 'ringout':cut(f.slot);cue('ring',f,.62);voice(f,'down',.65,true);break
    case 'roundover':if(e.winner<0)silence();else cut(1-e.winner);if(e.winner>=0)cue(fs[e.winner].id+'ha',fs[e.winner],.34,.92,'voices',.45);break
   }
  }
 }
})(window)
