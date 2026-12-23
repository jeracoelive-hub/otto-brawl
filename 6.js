// Hit resolution and the round/match referee. No Phaser here.
(function (G) {
  const C = G.CFG, K = C.combat, F = G.Fighter;
  const overlap = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

  function gain(f,n){
    if(f.id==='nick')f.charge=Math.min(100,f.charge+n)
    if(f.id==='joey'&&!f.power&&!f.rage){
      f.charge+=n
      if(f.charge>=100){f.power=300;f.charge=0}
    }
  }
  function apply(a, b, m, box, events, projectile=false) {
    const hb = F.hurtbox(b), dealt=m.damage*(a.rage?C.rage.damage:1);
    const x = (Math.max(box.x1, hb.x1) + Math.min(box.x2, hb.x2)) / 2, y = (Math.max(box.y1, hb.y1) + Math.min(box.y2, hb.y2)) / 2;
    const away = Math.sign(b.x - a.x) || a.dir;
    if(!projectile){a.hasHit=true;a.contact=true}
    if(!m.grab&&(b.shield||b.state==='block'&&b.t<3&&!b.stun&&(away===-b.dir||b.x===a.x))){
      if(!b.shield&&!projectile){F.set(a,'hit');a.stun=19;b.meter=Math.min(100,b.meter+15)}
      if(!b.shield){gain(b,30);b.recoil=b.recoilMax=8;b.reaction='parry'}events.push({type:'blocked',f:b,x,y,parried:!b.shield});return 5
    }
    if(m.double&&a.t<m.wind+3)m={...m,damage:6,kb:[.45,0],launch:false}
    else if(m.double)m={...m,damage:24}
    const counter=b.state==='attack'&&b.t<b.d.moves[b.move].wind;if(counter)m={...m,damage:m.damage+2}
     a.meter=Math.min(100,a.meter+m.damage*2); b.meter=Math.min(100,b.meter+m.damage);
    if (!m.grab && b.state === 'block' && (away === -b.dir || b.x === a.x)) {
      b.guard -= m.damage * K.guard.perDamage; b.damage += Math.round(dealt * K.guard.chip);
      b.vx = away * (m.heavy ? 3 : 1.8); a.vx = -away * 0.8;
      if (b.guard <= 0) { b.guard = K.guard.max * 0.5; F.set(b, 'hit'); b.broken=true;b.stun = K.guard.breakStun; events.push({ type: 'guardbreak', f: b, x, y }); }
      else { b.recoil=b.recoilMax=m.heavy?10:6;b.reaction=m.heavy?'guardHeavy':'guardLight';b.stun = m.block; events.push({ type: 'blocked', f: b, x, y }); }
      return Math.ceil(m.stop * 0.6);
    }
    gain(a,m.heavy?26:18)
    if(a.id==='nick'&&m===a.d.moves.drive&&a.charge>=60)m={...m,launch:false,kb:[.65,0]}
    if(!projectile&&a.onBeat)m={...m,damage:m.damage+2}
    b.heavyHit=!!m.heavy;b.broken=false;b.juggle=m===a.d.moves.lift&&b.state!=='down';const combo = (b.state === 'hit'||b.state==='down' ? b.combo : 0) + 1;
    b.combo = combo; b.damage += Math.max(1,Math.round((a.rage?dealt:m.damage)*Math.max(.65,1-(combo-1)*.1)));
    const scale = Math.min(6.2,(1 + b.damage / K.knockbackGrowth) / b.d.weight);
    b.launchLock = K.airRecover + Math.min(19, Math.max(0,Math.floor((b.damage-70)/6)));
    const dead = false, knock = m.launch || combo > K.comboLimit || !b.ground;
    b.dir = -away;if(m.grab){b.x=a.x+away*9;b.y=a.y-5}
    if (knock) {
      F.set(b, dead ? 'dead' : 'down'); b.stun = K.knockdownTime;
      b.vx = away * Math.max(m.kb[0], 2.2) * scale; b.vy = m.meteor&&!b.ground?m.meteor*Math.sqrt(scale):-Math.max(m.kb[1], 2.6) * Math.sqrt(scale); b.ground = false; b.coyote = 0;
    } else {
      F.set(b, 'hit'); b.stun = Math.max(8, m.stun - (combo - 1) * K.hitstunDecay); b.vx = away * m.kb[0] * Math.min(scale,1.45);
    }
    events.push({ type: 'hit', f: b, by: a, x, y, counter,grab:!!m.grab, heavy: !!m.heavy || dead, combo, dead });
    return dead ? 24 : m.stop;
  }

  // Both fighters' hits are tested before either is applied, so trades are fair to both sides.
  function resolve(fs, events) {
    const hits = [];let stop=0;
    for(let a of fs){
     const b=fs[1-a.slot]
     a.shots=a.shots.filter(q=>{
       if(q.delay){q.delay--;return true}
       q.x+=q.vx;q.y+=q.vy
       let box={x1:q.x-q.r,x2:q.x+q.r,y1:q.y-q.r,y2:q.y+q.r}
       if(!F.invulnerable(b)&&overlap(box,F.hurtbox(b))){
        stop=Math.max(stop,apply(a,b,q.m,box,events,true));return false
       }
       return --q.life>0
     })
    }
    for (let i = 0; i < 2; i++) {
      const a = fs[i], b = fs[1 - i], box = F.hitbox(a);
      if (box && !a.hasHit && !F.invulnerable(b) && overlap(box, F.hurtbox(b))) hits.push([a, b, a.d.moves[a.move], box]);
    }
    if(hits.length===2&&hits[0][2].grab!==hits[1][2].grab)hits.splice(hits[0][2].grab?0:1,1)
    for (const h of hits) stop = Math.max(stop, apply(...h, events));
    return stop;
  }

  function createMatch(ids,wins=C.rules.roundsToWin,arena='roof') {
    const M = { ids, target:wins,arena:arena==='train'?'train':'roof',wins: [0, 0], round: 0, fighters: null, phase: 'intro', timer: 0, clock: 0, hitstop: 0, winner: -1, message: '' };
    nextRound(M); return M;
  }
  function nextRound(M) {
    M.round++; M.fighters = [F.create(M.ids[0], 0), F.create(M.ids[1], 1)];
    for(let f of M.fighters){f.spawn=18;f.platforms=C.arenas[M.arena]}M.phase = 'intro'; M.timer = 80; M.clock = C.rules.roundSeconds * 60; M.hitstop = 0; M.message = 'ROUND ' + M.round;
  }
  function finishRound(M, events) {
    const [a, b] = M.fighters;
    const timeUp = M.clock <= 0;
    if (!a.out && !b.out && !timeUp) return;
    let w = -1;
    if(a.out!==b.out)w=a.out?1:0;else if(!a.out&&a.damage!==b.damage)w=a.damage<b.damage?0:1;
    if (w >= 0) M.wins[w]++;
    const how = a.out || b.out ? 'RING OUT' : timeUp ? 'TIME' : 'K.O.';
    if(w>=0){M.fighters[w].victory=true;M.fighters[1-w].defeat=true}for(let f of M.fighters)f.shots=[];M.message = w < 0 ? 'DRAW' : how + '  P' + (w + 1) + ' WINS';
    for(const f of M.fighters)if(f.id==='joey')Object.assign(f,{rage:0,shift:-1,fade:0,spent:false})
    M.phase = 'ko'; M.timer = 170;
    events.push({ type: 'roundover', winner: w });
  }

  // A single shared pause for simultaneous transformations. No input buffering.
  function transforming(M,events){
    const R=C.rage,fs=M.fighters
    if(M.phase!=='fight'||M.clock<=0||fs.some(f=>f.out||f.state==='dead'))return false
    const running=fs.some(f=>f.shift>=0)
    if(running){
      for(const f of fs)if(f.shift>=0){
        if(++f.shift===R.lock){f.shift=-1;f.rage=R.duration}
        else if(f.shift===R.burst)events.push({type:'rageBurst',f})
      }
      return fs.some(f=>f.shift>=0)
    }
    if(M.hitstop)return false
    let start=false
    for(const f of fs)if(f.id==='joey'&&!f.spent&&f.damage>=R.threshold&&
      f.state!=='hit'&&f.state!=='down'&&!(f.state==='block'&&f.stun>0)){
      Object.assign(f,{spent:true,shift:0,power:0,charge:0,fade:0})
      events.push({type:'rageStart',f});start=true
    }
    return start
  }
  function step(M, inputs, events) {
    if (M.phase === 'over') return;
    if(transforming(M,events))return
    if (M.hitstop > 0) {
      M.hitstop--;
      // keep button presses made during hitstop, so cancels feel responsive
      M.fighters.forEach((f, i) => { const n = inputs[i] || {}; F.buffer(f,n); if(n.dashP||(n.evadeP&&!f.ground))f.dashBuf=6; if (n.upP) f.jumpBuf = C.phys.jumpBuffer; });
      return;
    }
    const live = M.phase === 'fight';
    const fs = M.fighters;
    fs.forEach((f, i) => F.update(f, live ? inputs[i] : null, fs[1 - i], events));
    if (live) {
      M.hitstop = resolve(fs, events);
      for(const f of fs){
        if(f.fade)f.fade--
        if(f.rage&&--f.rage===0)f.fade=C.rage.fade
      }
      M.clock--;
      finishRound(M, events);
    } else if (M.phase === 'intro') {
      if (--M.timer <= 0) { M.phase = 'fight'; events.push({ type: 'fight' }); }
    } else if (M.phase === 'ko') {
      if (--M.timer <= 0) {
        const w = M.wins.findIndex(n => n >= M.target);
        if (w >= 0) { M.phase = 'over'; M.winner = w; events.push({ type: 'matchover', winner: w }); }
        else nextRound(M);
      }
    }
  }

  G.Match = { create: createMatch, step, resolve, overlap };
})(typeof window !== 'undefined' ? window : globalThis);
