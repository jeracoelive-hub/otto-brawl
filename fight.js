
// Phaser boot and the fight scene: fixed 60 Hz simulation, rendering and effects.
(function (G) {
  const C = G.CFG, S = G.Settings, F = G.Fighter, STEP = 1000 / 60;

  function queue(){
      this.load.spritesheet('encore',G.ASSETS.encore,{frameWidth:256,frameHeight:160})
      for(const id of ['joeyRage','joeyShift'])this.load.spritesheet(id,G.ASSETS[id],{frameWidth:256,frameHeight:192})
      this.load.spritesheet('powers',G.ASSETS.powers,{frameWidth:128,frameHeight:128})
      for(let k of ['deck','walkway','cutins','piazza'])this.load.image(k,G.ASSETS[k])
      for(const key of ['joeyWall','loganWall','landonWall'])this.load.spritesheet(key,G.ASSETS[key],{frameWidth:256,frameHeight:160})
      this.load.spritesheet('wallArt',G.ASSETS.wallArt,{frameWidth:256,frameHeight:160});this.load.spritesheet('effects',G.ASSETS.effects,{frameWidth:192,frameHeight:192});const size = {}; Object.values(C.fighters).forEach(d => [d.sheet, d.fx, d.clean].forEach(k => { if (k) size[k] = d.frame; }));
      for (const k in size) this.load.spritesheet(k, G.ASSETS[k], { frameWidth: size[k][0], frameHeight: size[k][1] });
  }
  function bake(){
      // Bake alternate palettes once. Canvas has no WebGL tint pipeline.
      for(const d of [...Object.values(C.fighters),{sheet:'encore',color:0xffffff}]){
        const src=this.textures.get(d.sheet).getSourceImage()
        for(const mode of ['mirror','trace','light']){
          const a=document.createElement('canvas');a.width=src.width;a.height=src.height
          const ctx=a.getContext('2d')
          if(mode==='mirror')ctx.filter='hue-rotate(120deg) brightness(1.22)'
          ctx.drawImage(src,0,0)
          if(mode!=='mirror'){
            ctx.globalCompositeOperation='source-in';ctx.fillStyle=mode==='light'?'#fff':'#'+d.color.toString(16).padStart(6,'0');ctx.fillRect(0,0,a.width,a.height)
          }
          this.textures.addSpriteSheet(mode+d.sheet,a,{frameWidth:256,frameHeight:160})
        }
      }
  }
  G.loadRoster=function(scene,done){
    if(G.rosterReady)return done()
    if(scene.loadingRoster)return
    scene.loadingRoster=true
    const curtain=document.createElement('div')
    curtain.className='curtain'
    curtain.innerHTML='<div class="loadTicket"><div class="loadCast" aria-hidden="true">'+Object.keys(C.fighters).map((id,i)=>'<i style="background-position:'+(i>1?100:0)+'% '+(i%2?100:0)+'%"></i>').join('')+'</div><strong>OTTO BRAWL　 /　 FIGHT NIGHT</strong><progress aria-label="Loading fighters and arenas" max="1" value="0"></progress><span role="status">Loading fighters…</span><p>Guard stops strikes. A grab beats guard.</p></div>'
    document.querySelector('#ui').append(curtain)
    const load=scene.load
    let failed=false
    const fail=()=>{failed=true}
    const progress=v=>{curtain.querySelector('progress').value=v;curtain.querySelector('span').textContent=(v===1?'Preparing palettes':'Loading fighters and arenas')+'   '+Math.round(v*100)+'%'}
    load.on('loaderror',fail);load.on('progress',progress)
    load.once('complete',()=>{
      load.off('loaderror',fail);load.off('progress',progress)
      if(failed){
       curtain.innerHTML='<button>Load failed • Reload and retry</button>'
       curtain.querySelector('button').onclick=()=>location.reload()
       return
      }
      bake.call(scene);G.rosterReady=true;scene.loadingRoster=false
      curtain.remove();G.Input.bindings.flush();done()
    })
    queue.call(scene);load.start()
  }
  class Boot extends Phaser.Scene {
    constructor() { super('Boot'); }
    preload() {
      this.load.on('progress',n=>window.loading(n))
      this.load.on('loaderror',f=>window.loadFail(f.key))
      this.load.image('brand',G.ASSETS.logo)
      this.load.image('city',G.ASSETS.city)
      this.load.image('night',G.ASSETS.night)
      if(G.LAB)queue.call(this)
    }
    create() {
      const g = this.make.graphics({ add: false }); g.fillStyle(0xffffff).fillRect(0, 0, 2, 2); g.generateTexture('px', 2, 2); g.destroy();
      if(G.LAB)bake.call(this)
      for(const col of [0xffe9a0,0xd81828,0xb9b4cc,0x9fd8ff]){
       const dot=this.make.graphics({add:false});dot.fillStyle(col).fillRect(0,0,2,2);dot.generateTexture('dot'+col,2,2);dot.destroy()
      }
      window.expandStage?.();if(G.LAB)G.loaded();this.scene.start(G.LAB?'Fight':'Menu');
    }
  }

  class Fight extends Phaser.Scene {
    constructor() { super('Fight'); }
    create() {
      G.Bench?.start();this.M = G.Match.create(S.ids.slice(),S.target||C.rules.roundsToWin,S.arena); this.acc = 0; this.paused = false; document.querySelector('#ui').classList.remove('labPaused'); this.debug = false; this.tickNo = 0; this.manual = false;
      this.networkDebug=new URLSearchParams(location.search).has('netstats')
      this.kits=S.ids.map((id,i)=>{
        const online=S.mode==='online'
        const xp=online&&Arena.accountMatch?Arena.mastery[id]||0:Mastery.read(id).xp
        const tier=online&&i!==Arena.slot||!online&&i&&S.mode!=='pvp'?0:Encore.look(xp)
        return {tier,base:Encore.palette(this,id,tier),extra:Encore.palette(this,'encore',tier)}
      })
      this.finish=new G.Finish();this.impact=null;this.motion=[];this.resetProjection()
      this.ahead=0;this.awaitSync=false;this.pendingEdges={}
      this.tape=new Timeline.Tape();this.clip=null;this.take=S.practice;S.practice=null
      this.route=false;this.tech=false;this.lesson=null;this.showMoves=false;this.guardAfter=false;this.advance=false
      this.rec=false;this.playback=false;this.samples=[];this.cursor=0;this.history=[]
      if(this.take)this.restoreTake()
      this.ai = S.mode === 'cpu' ? G.AI.create(S.level) : null;
      this.scenery();this.elapsed=0;this.guardBot=false;Audio8.round(this.M)
      this.stats=[0,1].map(()=>({damage:0,hits:0,best:0,parry:0,blocks:0,special:0,ultimate:0,out:0}))
      if(!G.LAB)Audio8.ambience(true)
 if(S.mode==='train'){
 const drill=e=>{if(this.paused||e.repeat||e.ctrlKey||e.metaKey||e.altKey&&!e.code.startsWith('Digit'))return
 if(e.code.startsWith('Digit')&&Object.values(G.Input.MAP[0]).some(keys=>keys.includes(e.code))&&!e.altKey)return
 if(e.code==='Digit6'&&!this.take){for(const f of this.M.fighters)if(f.id==='joey')f.damage=C.rage.threshold;return}
 if(e.code==='Digit1'&&e.shiftKey&&!this.take){
  G.Input.bindings.flush();this.route=!this.route;this.lesson=null;this.playback=this.rec=false;this.resetDrill();return
 }
 if(e.code==='Digit1'){if(this.take)this.restoreTake();else this.resetDrill()}
 if(e.code==='F2'){e.preventDefault();this.manual=!this.manual;Audio8.rageSync(this.manual?-1:this.M.fighters.find(f=>f.shift>=0)?.shift??-1);this.acc=0}
 if(e.code==='F3'&&this.manual){e.preventDefault();this.advance=true}
 if(e.code==='F4'&&!this.take&&!this.route){e.preventDefault();this.rec=!this.rec;this.playback=false;if(this.rec)this.samples=[]}
 if(e.code==='F6'&&!this.take&&!this.route&&this.samples.length){e.preventDefault();this.rec=false;this.playback=!this.playback;this.cursor=0}
 if(e.code==='F7'){e.preventDefault();this.guardAfter=!this.guardAfter;this.guardBot=false}
 if(e.code==='F10'&&!this.take){e.preventDefault();this.tech=!this.tech}
 if(e.code==='F9'&&!this.take){e.preventDefault();this.route=false;this.lesson=this.lesson==null?0:null;if(this.lesson===0)this.resetDrill()}
 if(e.code==='F8'){e.preventDefault();this.showMoves=!this.showMoves}

 if(e.code==='Digit4')this.M.fighters[1].damage+=25
 if(e.code==='Digit5'&&!this.take){this.route=false;this.resetDrill();let a=this.M.fighters[0];a.x=a.platforms[0].x+a.platforms[0].w+6;a.y=309;a.ground=false;a.state='air';a.jumps=0;a.vy=.5;a.wall=-1;a.wallTime=1;a.dir=-1}
 if(e.code==='Digit2'&&e.shiftKey){
   G.Input.bindings.flush()
   try{
    const clip=JSON.parse(localStorage.getItem('otto.lastRound'))
    const r=Timeline.rewind(clip)
    const check=Timeline.restore(Timeline.snapshot(r.m))
    for(const row of r.frames)Match.step(check,row,[])
    if(Timeline.checksum(check)!==clip.final)throw Error()
    S.arena=r.m.arena;S.ids=r.m.ids;S.target=r.m.target
    S.practice={clip,slot:check.wins[0]>r.m.wins[0]?1:0}
    this.scene.restart()
   }catch{this.scene.get('Hud').shout(0,'NO COMPATIBLE REPLAY')}
   return
 }
 if(e.code==='Digit2'){this.guardBot=!this.guardBot;this.scene.get('Hud').shout(1,this.guardBot?'GUARD':'IDLE')}
 if(e.code==='Digit3')this.M.fighters[0].meter=100}
 addEventListener('keydown',drill);this.events.once('shutdown',()=>removeEventListener('keydown',drill))
 }
      this.events.once('shutdown',()=>Audio8.ambience(false))
      this.views = [0, 1].map(p => ({
        ghosts:[0,1,2].map(()=>this.add.sprite(0,0,C.fighters[S.ids[p]].sheet).setScale(.238).setDepth(3)),shadow: this.add.ellipse(0, 0, 18, 4, 0x000000, 0.35).setDepth(2),
        body: this.add.sprite(0, 0, C.fighters[S.ids[p]].sheet).setDepth(5 + p),
        fx: C.fighters[S.ids[p]].fx ? this.add.sprite(0, 0, C.fighters[S.ids[p]].fx).setDepth(8) : null,
        tracker:this.add.text(0,0,'',{fontFamily:'monospace',fontSize:'23px',backgroundColor:'#080a20',color:p?'#ffcf70':'#85edff'}).setScale(.33).setOrigin(.5).setDepth(24),
        tag: this.add.triangle(0, 0, 0, 0, 7, 0, 3.5, 4, p ? 0xff8a5c : 0x67d0ff).setDepth(9)
      }));
      this.gfx = this.add.graphics().setDepth(20);
      this.dbgText = [0, 1].map(() => this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '20px', color: '#fff', backgroundColor: '#000a' }).setScale(0.25).setDepth(21).setOrigin(0.5, 1));
      const emit = (tint, cfg) => this.add.particles(0, 0, 'dot'+tint, Object.assign({ emitting: false, tint }, cfg)).setDepth(10);
      this.sparks = emit(0xffe9a0, { speed: { min: 40, max: 170 }, lifespan: 220, scale: { start: 1, end: 0 } });
      this.gore = emit(0xd81828, { speed: { min: 30, max: 120 }, gravityY: 400, lifespan: 450 });
      this.dust = emit(0xb9b4cc, { speedX: { min: -40, max: 40 }, speedY: { min: -18, max: 0 }, lifespan: 300, alpha: { start: 0.8, end: 0 } });
      this.blockFx = emit(0x9fd8ff, { speed: { min: 30, max: 90 }, lifespan: 180 });
      this.art=new G.StageFX(this);this.rageArt=new G.RageArt(this)
      this.events.once('shutdown',()=>Audio8.rageSync(-1));this.camera = new G.FightCamera(this.cameras.main);
      if (this.scene.isActive('Hud')) this.scene.stop('Hud');
      if(G.LAB){G.LAB.setup(this);return}this.scene.launch('Hud'); this.scene.bringToTop('Hud');
      this.camera.update(this.M.fighters, true); this.render();
      if(S.mode==='online'){
       if(Arena.abort){Arena.abort=false;this.leave('title');return}
       Arena.send('ready')
      }
    }
    scenery(){this.city=this.M.arena==='train'?new G.Midnight(this):new G.Piazza(this)}
    restoreTake(){
      const r=Timeline.rewind(this.take.clip)
      this.M=r.m;this.rivalFrames=r.frames;this.cursor=0
    }
    labStatus(){
      const f=this.M.fighters[this.take?.slot||0]
      const mode=this.take?'RETRY  /  P'+(1+this.take.slot):this.rec?'REC '+this.samples.length:this.playback?'LOOP':this.guardAfter?'GUARD AFTER HIT':this.guardBot?'GUARD':'LAB'
      const reason=f.atkBuf?(f.atkBuf==='ultimate'&&f.meter<100?'meter':f.atkBuf==='rise'&&f.riseUsed?'rise spent':f.cool[f.atkBuf]||f.atkBuf==='special'&&f.specialCd?'cooldown':f.lag?'landing':f.state):''
      const stick=G.Input.connected(0)?G.Input.padOptions.raw[0]:null
      return (this.tech?'DI + TECH  ':'')+(stick?'L '+stick.slice(0,2).map(n=>n.toFixed(1)).join(',')+'  ':'')+mode+'   •   '+(this.manual?'STEP':'LIVE')+'   /   '+(f.move||f.state)+' '+f.t+'   /   buffer '+(f.atkBuf?f.atkBuf+' '+(C.phys.attackBuffer-f.atkBufT)+'f '+reason:'–')+'   /   '+this.history.join('  ›  ')
    }
    inputs() {
      const a = G.Input.player(0);
      if(S.mode==='train'){
       const last=Object.keys(a).filter(k=>a[k]&&k.endsWith('P')&&k!=='okP').map(k=>k.slice(0,-1)).join('+')
       if(last){this.history.push(last);this.history=this.history.slice(-4)}
       if(this.take){
        const slot=this.take.slot,b=this.rivalFrames[this.cursor++]?.[1-slot]||{}
        return slot?[b,a]:[a,b]
       }
       if(this.route)return [a,Routes.patterns[S.ids[1]].script(this.routeFrame++)]
       if(this.rec){this.samples.push(Timeline.simple([a])[0]);if(this.samples.length>=600)this.rec=false}
       const b=this.playback?this.samples[this.cursor++%this.samples.length]:{block:this.guardBot||this.guardAfter&&this.M.fighters[1].damage>0}
       return [a,b]
      }
      return [a, this.ai ? G.AI.think(this.ai, this.M.fighters[1], this.M.fighters[0]) : G.Input.player(1)];
    }
    resetDrill(){
     Audio8.rageSync(-1)
     this.history=[];this.M=G.Match.create(S.ids.slice(),S.target||C.rules.roundsToWin,S.arena);this.M.phase='fight';this.M.fighters.forEach(f=>{f.spawn=0;f.meter=100})
     if(this.route){Routes.setup(this.M);this.routeFrame=0;this.verdict='';this.guarded=false}
     this.camera.update(this.M.fighters,true)
    }
    tick(inputs) {
      G.Bench?.tick();this.tickNo++;const frozen=this.M.hitstop>0||this.M.fighters.some(f=>f.shift>=0);
      const events = [], round = this.M.round;
      const fs=this.M.fighters,before=fs.map(f=>f.damage),live=this.M.phase==='fight'
      if(S.mode==='train'&&live){
 if(!this.M.fighters.some(f=>f.shift>=0))this.M.clock=5941
 if(this.tech&&!frozen&&!this.take){
  const a=fs[0],dir=Number(!!inputs[0].right)-Number(!!inputs[0].left)
  if(a.state==='down'&&!a.ground&&a.t<8)a.vx+=.06*dir
  if(a.state==='down'&&a.ground&&a.t>0&&a.stun===1)a.vx=2.5*dir
 }
 }
 if(live&&!S.reduce&&S.mode!=="train"&&this.M.wins.some(w=>w===this.M.target-1))this.finish.record(this.M)
 if(S.mode!=='train')this.tape.record(this.M,inputs)
 if(S.mode!=='online')this.motion=fs.map(f=>({x:f.x,y:f.y,state:f.state,dir:f.dir}))
 G.Match.step(this.M, inputs, events)
 if(S.mode!=='train'&&live&&this.M.phase==='ko')this.clip=this.tape.finish(this.M)
 if(S.mode==='train'&&this.M.phase==='ko'){if(this.take)this.restoreTake();else this.resetDrill();return}
 if(round!==this.M.round)Audio8.round(this.M)
 Audio8.score(this.M,events)
      if(live){
       this.elapsed++
       for(let p=0;p<2;p++){
        const f=fs[p],stat=this.stats[p]
        if(!frozen&&f.state==='attack'&&!f.t&&['special','ultimate'].includes(f.move))stat[f.move]++
        if(!f.out)this.stats[1-p].damage+=Math.max(0,f.damage-before[p])
       }
      }
      const shift=fs.find(f=>f.shift>=0)?.shift??-1
      Audio8.rageSync(this.manual?-1:shift)
      if(shift===C.rage.burst&&!S.reduce)this.camera.shake=6*S.shake
      this.art.step(events,frozen||shift>=0)
      if(G.LAB)return
      if(shift<0)G.Audio8.step(fs,events,frozen);events.forEach(e => this.onEvent(e));
      if(events.some(e=>['hit','guardbreak','ringout'].includes(e.type)))this.camera.shake*=S.shake
      if(round!==this.M.round)for(let em of [this.sparks,this.gore,this.dust,this.blockFx])em.killAll()
      if(!S.shake||S.reduce)this.camera.shake=0;this.camera.update(this.M.fighters, this.M.round !== round);
      if(round!==this.M.round||S.reduce||!S.shake||this.M.phase!=='fight'||shift>=0)this.impact=null
      if(this.impact){
       const k=this.impact,weight=[1,.63,.22,-.22,-.29,-.14,0][k.age++]
       const c=this.cameras.main
       c.scrollX+=k.x*weight;c.scrollY+=k.y*weight
       if(k.age>=7)this.impact=null
      }
    }
    onEvent(e) {
      const hud = this.scene.get('Hud'), A = G.Audio8, f = e.f;
      if(this.route&&!this.verdict){
       if(e.type==='blocked'&&f.slot===0)this.guarded=true
       if(e.type==='hit'&&f.slot===0)this.verdict='Caught'
       if(e.type==='hit'&&f.slot===1){
        const start={joey:28,nick:26,landon:35,logan:98}[S.ids[1]]
        this.verdict=this.routeFrame>start&&(S.ids[1]!=='nick'||this.guarded)?'Clean response!':'Early hit • Try the counter instead'
       }
      }
      if(e.type==='hit'){
       let stat=this.stats[e.by.slot];stat.hits++;stat.best=Math.max(stat.best,e.combo)
       if(e.counter)hud.shout(e.by.slot,'COUNTER!')
      }
      if(e.type==='blocked'){this.stats[f.slot][e.parried?'parry':'blocks']++;if(e.parried)hud.shout(f.slot,'PARRY!')}
      if(e.type==='guardbreak')hud.shout(f.slot,'GUARD BREAK!')
      if(e.type==='roundover'&&e.winner>=0&&this.M.fighters[1-e.winner].out)this.stats[e.winner].out++
      if (e.type === 'hit') {
         this.sparks.explode(S.reduce?3:e.heavy ? 18 : 8, e.x, e.y);
        if (S.blood) this.gore.explode(e.dead ? 40 : e.heavy ? 12 : 4, e.x, e.y);
        // A short kick along the confirmed launch vector, then a smaller rebound.
        const force=(e.heavy?2.5:e.counter?1.55:.72)*S.shake
        const vx=f.vx||e.by.dir,vy=f.ground?0:f.vy,len=Math.hypot(vx,vy)
        this.impact=S.reduce?null:{x:vx*force/len,y:vy*force/len,age:0}
        if (e.combo > 1 && hud.combo) hud.combo(e.by.slot, e.combo);
      }
      else if (e.type === 'blocked') {  this.blockFx.explode(7, e.x, e.y); }
      else if (e.type === 'guardbreak') {  this.blockFx.explode(30, e.x, e.y); this.camera.shake = 5; }
      else if (e.type === 'land') {  this.dust.explode(7, f.x, f.y - 1); }
      else if (e.type === 'jump') {  this.dust.explode(5, f.x, f.y); }
      else if (e.type === 'dash') {  this.dust.explode(6, f.x, f.y - 2); }
      else if (e.type === 'ringout') {  this.camera.shake = 9; this.sparks.explode(30, Math.max(0, Math.min(C.stage.w, f.x)), Math.min(C.stage.h - 4, f.y)); }
      else if (e.type === 'fight') { A.play('fight'); hud.fightT = 40; }
      else if (e.type === "roundover"){this.finish.end(this.M,e.winner);A.play("roundover")}
      else if (e.type === 'matchover') {
        Audio8.ambience(false);const who = S.mode === 'cpu' && e.winner === 1 ? 'CPU' : 'PLAYER ' + (e.winner + 1);
        hud.openMenu(who + ' WINS  ' + this.M.wins[e.winner] + '-' + this.M.wins[1 - e.winner], [
          { label: 'REMATCH', go: () => { hud.closeMenu(); this.scene.restart(); } },
          { label: 'CHARACTER SELECT', go: () => this.leave('select') },
          { label: 'MAIN MENU', go: () => this.leave('title') }
        ]);
      }
    }
    leave(screen) { this.scene.stop('Hud'); this.scene.get('Menu').startScreen = screen; this.scene.start(G.LAB?'Fight':'Menu'); }
    setPause(v) {
      const hud = this.scene.get('Hud'); this.paused = v;document.querySelector('#ui').classList.toggle('labPaused',v);Audio8.pause(v);Audio8.ambience(!v);
      if (v) { this.particlesPaused(true); hud.openMenu('PAUSED', [
        { label: 'RESUME', go: () => this.setPause(false) },
        { label: () => 'BLOOD: ' + (S.blood ? 'ON' : 'OFF'), cycle: () => { S.blood = !S.blood; this.render(); } },
        { label: () => 'SOUND: ' + (G.Audio8.muted ? 'OFF' : 'ON'), cycle: () => { G.Audio8.muted = !G.Audio8.muted; } },
        { label: 'RESTART MATCH', go: () => { hud.closeMenu(); this.scene.restart(); } },
        { label: 'CHARACTER SELECT', go: () => this.leave('select') },
        { label: 'MAIN MENU', go: () => this.leave('title') }
      ]); } else { this.particlesPaused(false); hud.closeMenu(); }
    }
    particlesPaused(v) { [this.sparks, this.gore, this.dust, this.blockFx].forEach(p => v ? p.pause() : p.resume()); }
    resetProjection(){
      this.projection=S.mode==='online'&&new URLSearchParams(location.search).get('predict')!=='0'?new Prediction(Arena.slot,8):null
      this.ahead=0;this.pendingEdges={}
    }
    update(time, delta) {
      if(G.LAB){G.LAB.update(this,delta);return}
      const hud = this.scene.get('Hud'); if (!hud.g) return;
      G.Input.poll(); const m = G.Input.menu();
      if(S.mode==='online'&&this.M.phase!=='over'){
       const n=G.Arena
       if(m.pause){
         if(n.quit>time){n.send('leave');G.Input.clear();return}
         n.quit=time+2000;hud.shout(n.slot,'AGAIN TO QUIT')
       }
       if(n.rejoining){this.projection=null;G.Input.clear();this.render();return}
       const keys=document.hidden?{}:G.Input.player(0),sig=JSON.stringify(keys)
       if(sig!==n.prev||time-(n.lastInput||0)>250||Object.keys(keys).some(k=>k.endsWith('P')&&keys[k])){
          n.send('input',{keys});n.prev=sig;n.lastInput=time
       }
       G.Input.clear()
       if(this.awaitSync&&!n.result){if(time-this.syncAt>700){n.send('sync',{match:n.match});this.syncAt=time}this.render();return}
       const resync=()=>{
        if(n.result?.state){
         this.M=Timeline.restore(n.result.state);this.projection=null;n.frames=[]
         this.onEvent({type:'matchover',winner:this.M.winner});return
        }
        this.awaitSync=true;this.syncAt=time;this.projection=null;n.send('sync',{match:n.match});n.frames=[]}
       for(let i=0;i<8&&n.frames.length&&this.M.phase!=='over';i++){
        const frame=n.frames.shift()
        if(frame.tick!==n.tick+1){resync();break}
        this.tick(frame.inputs);n.tick=frame.tick
        n.ack=frame.ack
        if(frame.check&&frame.check!==Timeline.checksum(this.M)){n.mismatches++;resync();break}
        this.projection?.confirm(frame,this.M,i<7&&n.frames.length>0&&this.M.phase!=='over')
       }
       if(this.projection&&this.M.phase!=='fight'){this.projection.pending=[];this.projection.view=null;this.pendingEdges={};this.ahead=0}
       if(this.projection&&this.M.phase==='fight'){
         for(const [k,v] of Object.entries(keys))if(v&&k.endsWith('P'))this.pendingEdges[k]=true
         this.ahead=Math.min(this.ahead+delta,STEP*3)
         while(this.ahead>=STEP){
          this.ahead-=STEP
          if(this.projection.pending.length>=this.projection.limit){this.ahead=0;this.pendingEdges={};break}
          this.projection.predict(this.M,{...keys,...this.pendingEdges},n.seq)
          this.pendingEdges={}
          for(const k in keys)if(k.endsWith('P'))delete keys[k]
         }
       }
       this.render();return
      }
      if (m.debug) { this.debug = !this.debug; this.render(); }
      if (this.M.phase === 'over') { if (hud.pauseList) hud.pauseList.update(m); G.Input.clear(); if (!hud.g) return; if (!this.manual) this.tick([{}, {}]); this.render(); return; }
      if (this.paused) { if (m.pause && !m.ok&&hud.pauseList?.top) this.setPause(false); else if (hud.pauseList) hud.pauseList.update(m); G.Input.clear(); return; }
      if (m.pause) { this.setPause(true); G.Input.clear(); return; }
      if(this.manual&&this.advance){this.advance=false;this.tick(this.inputs());G.Input.clear()}
      if (!this.manual) {
        this.acc = Math.min(this.acc + delta, STEP * 5);
        while (this.acc >= STEP) { this.acc -= STEP; this.tick(this.inputs()); G.Input.clear(); }
      }
      this.render();
    }
    render() {
      if(this.M.phase==='fight'&&!this.paused)G.Bench?.draw()
      const g = this.gfx; g.clear();
      const view=this.M.fighters.some(f=>f.shift>=0)?null:this.projection?.view
      const display=view?.phase==='fight'&&this.M.phase==='fight'?view:this.M
      display.fighters.forEach((f, p) => {
        if(display!==this.M&&p!==Arena.slot)f=this.M.fighters[p]
        const v = this.views[p], d = f.d, frame = F.frameOf(f), flip = f.dir < 0;
        const ox = d.anchor[0] / d.frame[0], oy = d.anchor[1] / d.frame[1];
        // Sub-tick movement is visual only. Never interpolate contacts or teleports.
        const prev=this.motion?.[p]
        const smooth=prev&&this.game.loop.actualFps>75&&!S.reduce&&!this.debug&&!this.paused&&!this.manual&&!this.M.hitstop&&this.M.phase==='fight'&&
          !f.wall&&!f.rage&&!(f.shift>=0)&&prev.state===f.state&&prev.dir===f.dir&&
          ['run','air','dash'].includes(f.state)&&Math.abs(f.x-prev.x)<10&&Math.abs(f.y-prev.y)<12
        const alpha=smooth?Math.min(1,this.acc/STEP):1
        const x=smooth?prev.x+(f.x-prev.x)*alpha:f.x
        const foot=smooth?prev.y+(f.y-prev.y)*alpha:f.y
        const y = foot + (d.lift[frame] || 0) + ((d.drop || {})[frame] || 0);
        // knockdowns and blood-off use the blood-free copy of the sheet
        const sheet = d.clean && (!S.blood || f.state === 'down') ? d.clean : d.sheet;
        for (const [s, key] of [[v.body, sheet], [v.fx, d.fx]]) {
          if (!s) continue;
          s.setScale(.238).setTexture(key, frame).setOrigin(flip ? 1 - ox : ox, oy).setFlipX(flip).setPosition(x, y);
          s.setAlpha(f.invuln > 0 && (this.tickNo >> 2) & 1 ? 0.45 : f.state === 'dash' ? 0.65 : 1);
        }
        const kit=this.kits[p],extra=Encore.pose(f,this.M,S.reduce)
        const mirror=p&&S.ids[0]===S.ids[1]&&(S.contrast||kit.tier===this.kits[0].tier)
        if(extra>=0){
          v.body.setTexture(S.contrast?'encore':kit.extra,extra)
          if(mirror)v.body.setTexture('mirrorencore',extra)
          if(!S.dim&&f.state==='hit'&&f.t<2)v.body.setTexture('lightencore',extra)
        }else if(!S.dim&&f.state==='hit'&&f.t<3)v.body.setTexture('light'+sheet,frame)
        else if(mirror)v.body.setTexture('mirror'+sheet,frame)
        else if(kit.tier&&!S.contrast)v.body.setTexture(kit.base,frame)
        if(f.state==='air'&&(f.wall||f.kickTicks)){
          const pose=f.kickTicks?2:f.climb&&f.climb%10<7?1:0
          const index=pose*4+['joey','nick','landon','logan'].indexOf(f.id)
          const wallKey=f.id+'Wall'
          v.body.setTexture(G.ASSETS[wallKey]?wallKey:'wallArt',G.ASSETS[wallKey]?pose:index).setOrigin(.5,.9).setFlipX((f.wall||f.kickDir)<0).setPosition(x,Math.round(f.y))
          if(v.fx)v.fx.setAlpha(0)
          if(f.wall){
           const hand=x+f.wall*5
           g.fillStyle(0x080716,.88).fillRect(x-10,y-35,20,2.2)
           g.fillStyle(f.grip<24?0xff4545:d.color,1).fillRect(x-10,y-35,20*f.grip/96,1.7)
           if(!S.reduce)for(let j=0;j<3;j++){
             let u=(f.wallTime+j*4)%12
             g.fillStyle(d.color,1-u/12).fillRect(hand-f.wall*u*.36,y-6+u*.86,1,1.6)
           }
          }
        }
        const floor = C.arenas[this.M.arena].filter(q => f.x > q.x && f.x < q.x + q.w && q.y >= f.y - 1).map(q => q.y).sort((a, b) => a - b)[0];
        const fade=1/(1+Math.max(0,(floor||y)-y)*.02)
        v.shadow.setVisible(floor !== undefined).setPosition(x,floor||0).setScale(fade).setAlpha(.45*fade)
        v.tag.setPosition(x, foot + d.hurtbox[1] - 16).setVisible(f.state !== 'dead');
        const cam=this.cameras.main,hw=cam.width/(2*cam.zoom),hh=cam.height/(2*cam.zoom)
        const dx=x-this.camera.x,dy=y-14-this.camera.y
        const off=Math.abs(dx)>hw||Math.abs(dy)>hh
        v.tracker.setVisible(off&&!f.out&&f.state!=='dead')
        if(off){
         const arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8]
         v.tracker.setText(arrow+' P'+(p+1)+(f.jumps?' J':'')+(!f.riseUsed?' ↑':''))
          .setPosition(this.camera.x+Math.min(hw-22,Math.max(22-hw,dx)),this.camera.y+Math.min(hh-16,Math.max(-hh+43,dy)))
        }
        const t = this.dbgText[p].setVisible(this.debug);
        if (this.debug) {
          const hb = F.hurtbox(f), a = F.hitbox(f), rect = (b, c) => { g.fillStyle(c, 0.25).fillRect(b.x1, b.y1, b.x2 - b.x1, b.y2 - b.y1); g.lineStyle(0.5, c, 1).strokeRect(b.x1, b.y1, b.x2 - b.x1, b.y2 - b.y1); };
          rect(hb, F.invulnerable(f) ? 0x8888ff : 0x44ff66); if (a) rect(a, 0xff3344);
          t.setText(f.state + (f.move ? ':' + f.move : '') + ' t' + f.t + ' f' + frame+'\n'+x+','+y+' v'+f.vx.toFixed(1)+','+f.vy.toFixed(1)+' '+Math.round(this.game.loop.actualFps)+'fps').setPosition(f.x, hb.y1 - 12);
        }
      });
      this.city.paint();this.art.draw();this.rageArt.draw(display);if(G.LAB)return;const hud = this.scene.get('Hud'); if (hud.g && !this.paused && this.M.phase !== 'over') hud.draw(this.M, ['P1', S.mode === 'cpu' ? 'CPU' : 'P2']);
      this.finish.draw(this,S.reduce||this.paused?null:this.finish.sample(this.M))
    }
  }

  G.game = new Phaser.Game({
    type: Phaser.CANVAS, parent: 'game', width: C.view.w, height: C.view.h, backgroundColor: '#14152b',
    pixelArt: true, loader: { imageLoadType: 'HTMLImageElement' }, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Boot, G.Scenes.Menu, Fight, G.Scenes.Hud], audio: { noAudio: true }
  });
})(window);
