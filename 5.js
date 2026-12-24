// Fighter state machine and movement. No Phaser here, so it can be tested in Node.
// States: idle run air dash attack block hit down dead
(function (G) {
  const C = G.CFG, P = C.phys;
  const NONE = {};

  function create(id, slot) {
    const d = C.fighters[id];
    return {
      id, d, slot, ...(id==="joey"?{shift:-1,rage:0,spent:false,fade:0}:{}), platforms:C.arenas.roof, x: C.stage.spawns[slot], y: 270, vx: 0, vy: 0, dir: slot ? -1 : 1,
      clock:0,charge:0,power:0,hot:0,rest:0,onBeat:false,cool:{},shield:0,shots:[],land:0,meter: 0, specialCd: 0, damage:0,grip:96,wall:0,climb:0,wallCd:0,kickTicks:0, guard: C.combat.guard.max, state: 'idle', t: 0, ground: true, jumps: 1,
      move: null, hasHit: false, contact: false, combo: 0, stun: 0, invuln: 0, dashCd: 0,
      coyote: 0, jumpBuf: 0, atkBuf: null, atkBufT: 0, drop: 0, lag: 0, out: false
    };
  }

  function set(f, state) {
    if(f.state==='block'&&state==='idle')f.release=6
    else f.release=0
    if(state==='block'){f.reaction=null;f.recoil=0}
 if(state!=='air'){f.wall=0;f.climb=0;f.kickTicks=0} f.state = state; f.t = 0; if (state !== 'attack') { f.move = null; } }

function buffer(f,n){
 let key=n.riseP?'rise':n.hopAttackP?'hopAttack':n.smashP?'smash':n.lowP?'low':n.ultP||n.heavyP&&n.block?'ultimate':n.grabP?'grab':n.skillP?'skill':n.driveP?'drive':n.liftP?'lift':n.specialP||n.heavyP&&n.down?'special':n.heavyP?'heavy':n.lightP?n.down?'low':'light':null
 if(!key)return false
 f.airDir=n.down||n.lowP?-1:n.left||n.right||n.aimLeftP||n.aimRightP?1:0
 f.aim=n.aimLeftP?-1:n.aimRightP?1:0
 f.atkBuf=key;f.atkBufT=P.attackBuffer;return true
}
function activate(f,events){
 let key=f.atkBuf,k=typeof f.d[key]==='string'?f.d[key]:key
 if(key==='rise'){
  if(f.riseUsed)return false
  k='ascend'
 }
 if(key==='hopAttack')k='air'
 if(key==='smash')k=f.d.heavy
 if(!f.ground&&['light','heavy','smash','low'].includes(key))k=f.airDir<0?'dive':f.airDir>0||key!=='light'?'forwardAir':'air'
 if(f.hot&&k==='jab')k='jab2'
 if(f.hot&&k==='forwardAir')k='air'
 if(f.hot&&f.d.moves[k]?.heat)return false
 if(f.ground&&key==='heavy'&&f.state==='run'&&f.t>9)k='drive'
 const m=f.d.moves[k]
 if(k==='ultimate'&&f.meter<100||k==='special'&&f.specialCd||f.cool[k])return false
 if(f.aim)f.dir=f.aim
 if(key==='rise'||(key==='hopAttack'&&f.ground)){
  f.vy=key==='rise'?-m.boost:-f.d.jump*.7
  if(key==='rise')f.riseUsed=true
  f.ground=false;f.coyote=0;f.jumpBuf=0
  events.push({type:'jump',f,air:key==='rise'})
 }
 startMove(f,k);if(m.cool)f.cool[k]=m.cool
 events.push({type:'swing',f,heavy:m.heavy});return true
}
function emit(f,m,foe){
 if(m.barrier)f.shield=m.barrier
 if(!m.shot)return
 if(m.shot==='orbital'){
   f.shots.push({kind:'orbital',m,x:foe.x,y:foe.y-120,vx:0,vy:10,r:15,life:29,delay:16})
   return
 }
 if(f.onBeat)m={...m,damage:m.damage+3}
 let mine=m.shot==='mine',drone=m.shot==='drone'
 f.shots.push({kind:m.shot,m,x:drone?foe.x:f.x+(mine?5:12)*f.dir,y:drone?foe.y-68:f.y-(mine?3:13),vx:mine||drone?0:f.dir*(m.shot==='wave'?2.5:4),vy:drone?3:0,r:mine?5:drone?6:m.shot==='wave'?(f.onBeat?14:10):3,life:mine?300:55,delay:mine?22:drone?12:0})
}
  function startMove(f, key) {
    const m=f.d.moves[key]
    f.onBeat=f.id==='landon'&&(f.clock%30<=4||f.clock%30>=26)
    if(m.heat){
      f.charge=Math.min(100,f.charge+m.heat);f.rest=36
      if(f.charge===100)f.hot=100
    }
    set(f, 'attack'); if(key==='ultimate')f.meter=0; if(key==='special')f.specialCd=100; f.move = key; f.hasHit = false; f.contact = false; f.atkBuf = null; f.atkBufT = 0;
  }

  // inp: held {left,right,up,down,block} and pressed-this-tick {upP,lightP,heavyP,dashP}
 // s points from the fighter into the solid roof. Jump into the wall to climb,
 // or release / press away to push off. Passive contact gives a short catch window.
 function traverse(f,inp,mx,events){
   if(f.kickTicks)f.kickTicks--
   if(f.wallCd)f.wallCd--
   if(f.ground){f.grip=96;f.wallCd=0;f.kickTicks=0}
   let old=f.wall;f.wall=0
   if(f.state!=='air'||f.out||f.ground||inp.down||f.wallCd||!f.grip){f.climb=0;return false}
   for(const p of f.platforms){
    if(!p.solid||f.y<=p.y||f.y>p.y+p.h+9)continue
    const s=f.x<p.x+p.w/2?1:-1,lip=s===1?p.x:p.x+p.w,dist=(lip-f.x)*s
    if(dist<0||dist> (mx===s?12:6)||(!old&&f.vy<-.5))continue
    if(!old&&mx!==s)continue
    if(mx===-s&&!f.jumpBuf&&!f.climb){f.wallCd=9;continue}
    f.wall=s;f.dir=s;f.x=lip-5*s;f.vx=0;f.coyote=0;f.grip--
    if(!old){events.push({type:'grip',f});f.wallTime=0}
    f.wallTime++
    if(f.jumpBuf&&!f.climb){
     f.jumpBuf=0
     if(mx===s){
      f.climb=1;events.push({type:'climb',f})
     }else{
      f.wall=0;f.wallCd=12;f.kickTicks=10;f.kickDir=s
      f.vx=-s*2.55;f.vy=-6.9;f.grip=Math.max(0,f.grip-24)
      events.push({type:'spring',f});return true
     }
    }
    if(f.climb){
     f.climb++
     f.vy=-({joey:3.1,nick:4,landon:3.45,logan:3.65}[f.id])
    }else f.vy=mx===s?.47:1.64
    f.y+=f.vy
    if(f.y<=p.y){
     f.wall=0;f.climb=0;f.x=lip+s*8;f.y=p.y;f.vy=0;f.jumps=1;f.ground=true
     f.land=6;f.soft=true;f.coyote=P.coyote;f.grip=96;set(f,'idle')
     events.push({type:'land',f})
    }
    return true
   }
   f.climb=0
   return false
 }

  function update(f, inp, foe, events) {
    if(f.out)return; if(f.release)f.release--
    if(f.recoil)f.recoil--
    inp = inp || NONE; f.t++;f.clock++
    if(f.power)f.power--
    if(f.id==='nick'){
      const running=f.state==='run'&&Math.abs(f.vx)>2&&f.vx*(foe.x-f.x)>0
      f.charge=Math.max(0,Math.min(100,f.charge+(running?2:f.state==='dash'?1:f.state==='hit'?-3:f.state==='attack'?0:-1)))
    }
    if(f.hot){f.charge=--f.hot;f.rest=0}
    else if(f.id==='logan'){if(f.rest)f.rest--;else f.charge=Math.max(0,f.charge-1)}
    if (f.invuln > 0) f.invuln--; if(f.specialCd>0)f.specialCd--;
    if (f.dashCd > 0) f.dashCd--;
    if (f.drop > 0) f.drop--;
    if(f.ground)f.riseUsed=false
    if(inp.dashP||(inp.evadeP&&!f.ground))f.dashBuf=6
    else if(f.dashBuf)f.dashBuf--
    if (inp.upP) f.jumpBuf = P.jumpBuffer; else if (f.jumpBuf > 0) f.jumpBuf--;
    for(let k in f.cool)if(f.cool[k])f.cool[k]--;
    for(let key of ['brake','turn','recover','spawn'])if(f[key])f[key]--
    f.back=foe&&(Number(!!inp.right)-Number(!!inp.left))*(foe.x-f.x)<0
    if(f.shield)f.shield--;if(f.land)f.land--;f.crouch=!!inp.down
    if(buffer(f,inp)){} else if (f.atkBufT > 0) f.atkBufT--; else f.atkBuf = null;
    if (f.state !== 'block') f.guard = Math.min(C.combat.guard.max, f.guard + C.combat.guard.regen);

    const d = f.d, mx = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
    if(traverse(f,inp,mx,events))return;
    const free = f.state === 'idle' || f.state === 'run' || f.state === 'air';

    if (f.state === 'hit') {
      f.vx *= 0.86;
      if (--f.stun <= 0) { f.combo = 0; set(f, f.ground ? 'idle' : 'air'); }
    } else if (f.state === 'down') {
      if (f.ground) { f.vx *= 0.85; if (--f.stun <= 0) { set(f, 'idle'); f.combo = 0; f.recover=10;f.invuln = C.combat.getupInvuln; } }
      else if (f.vx = f.vx*0.965+mx*.045, f.t >= (f.launchLock||C.combat.airRecover)) {   // flip out of a launch and get back to the stage
        set(f, 'air'); f.combo = 0; f.jumps = 1; f.dashCd = 0; f.invuln = 14;
      }
    } else if (f.state === 'dead') {
      if (f.ground) f.vx *= 0.85;
    } else if (f.state === 'dash') {
      f.vx = f.dir * d.dash*(f.rage?C.rage.speed:1); f.vy = 0;
      if(f.ground && f.jumpBuf && f.t>=4){set(f,'idle');f.vx=f.dir*d.speed*1.2}
      else if (f.t >= P.dashTime) { f.brake=4; set(f, f.ground ? 'idle' : 'air'); f.vx = f.dir * d.speed; }
    } else if (f.state === 'attack') {
      const m = d.moves[f.move];
      if(m.double&&f.t===m.wind+3)f.hasHit=false;
      if(m.pull&&f.t<m.wind&&foe.state!=='block'&&!invulnerable(foe)&&['run','air','idle'].includes(foe.state)&&Math.abs(foe.y-f.y)<39){
        const gap=f.x-foe.x
        if(Math.abs(gap)<m.pull&&Math.abs(gap)>15)foe.vx=Math.sign(gap)*1.85
      }
      if(f.t===m.wind)emit(f,m,foe)
      if(f.t<=m.evade)f.invuln=2
      if(f.t<=m.wind&&m.rush)f.vx=Math.min(m.rush,Math.max(0,(foe.x-f.x)*f.dir-10))*f.dir;
      else 
      if (f.ground) f.vx = f.t === m.frames[0][1] + 1 ? f.dir * m.lunge : f.vx * 0.82;
      else f.vx += (mx * d.speed - f.vx) * d.airAccel * 0.5;
      // hit-confirm cancel: only after touching the opponent (hit or block)
      const redline=f.id==='nick'&&f.charge>=60&&f.atkBuf==='lift'&&['drive','skill','jab2'].includes(f.move)
      const next = redline?'lift':f.atkBuf && m.next && m.next[f.atkBuf];
      if (next && f.contact && f.t >= firstActive(m) + 2) { if(redline)f.charge-=60;f.atkBufT = 0; if (mx) f.dir = mx; startMove(f, next); events.push({ type: 'swing', f, heavy: !!d.moves[next].heavy }); }
      else if (f.t >= m.total) set(f, f.ground ? 'idle' : 'air');
    } else if (f.state === 'block') {
      f.vx *= 0.7;
      if (foe) f.dir = foe.x >= f.x ? 1 : -1;
      if (f.stun > 0) f.stun--;
      else if(f.dashBuf&&!f.dashCd){
        if(mx)f.dir=mx
        f.dashBuf=0;f.retreat=f.back;set(f,'dash');f.dashCd=P.dashCooldown
        events.push({type:'dash',f})
      }else if(f.atkBuf&&activate(f,events)){} else if (!inp.block || !f.ground) set(f, f.ground ? 'idle' : 'air');
    }

    if (free) {
      if (f.lag > 0) { f.lag--; f.vx *= 0.6; }
      else {
        if(mx&&mx!==f.dir)f.turn=3;if (mx) f.dir = mx;
        const reversing=mx*f.vx<0;
        const acc = f.ground ? d.accel*(reversing?1.6:1) : d.airAccel*(reversing?1.25:1);
        const speed=d.speed*(f.rage?C.rage.speed:f.power?1.22:f.id==='nick'?1+f.charge*.0016:1)*(inp.slow?.38:inp.walk?.68:1)
        if(mx&&inp.burstP&&f.ground&&!inp.block)f.vx=mx*speed
        else if (mx) f.vx += Math.max(-acc, Math.min(acc, mx * speed - f.vx));
        else f.vx -= Math.sign(f.vx) * Math.min(Math.abs(f.vx), f.ground ? d.friction : 0.07);
        if (f.dashBuf && f.dashCd === 0) { f.dashBuf=0; f.retreat=f.back;set(f, 'dash'); f.dashCd = P.dashCooldown; events.push({ type: 'dash', f }); }
        else if (f.atkBuf&&activate(f,events)){}
        else if (inp.block && f.ground) set(f, 'block');
        else if (inp.down && f.ground && onSoft(f)) { f.drop = P.dropTime; f.ground = false; f.coyote = 0; set(f, 'air'); }
      }
    }
    // jumping (also allowed to cancel a fresh block)
    if (f.jumpBuf > 0 && (['idle','run','air'].includes(f.state) || f.state === 'block' && !f.stun) && !f.lag) {
      const fromGround = f.ground || f.coyote > 0;
      if (fromGround || f.jumps > 0) {
        if (!fromGround) f.jumps--;
        f.vy = -(fromGround ? d.jump : d.airJump); f.ground = false; f.coyote = 0; f.jumpBuf = 0; set(f, 'air');
        events.push({ type: 'jump', f, air: !fromGround });
      }
    }
    physics(f, inp, events);
    if (f.state === 'idle' || f.state === 'run' || f.state === 'air') {
      const s = !f.ground ? 'air' : Math.abs(f.vx) > 0.4 ? 'run' : 'idle';
      if (s !== f.state) set(f, s);
    }
  }

  const onSoft = f => f.platforms.some(p => !p.solid && f.y === p.y && f.x > p.x - 5 && f.x < p.x + p.w + 5);

  function physics(f, inp, events) {
    const controllable = f.state === 'air' || f.state === 'attack';
    if (f.state !== 'dash') {
      f.vy += f.power&&controllable&&f.vy>0?.165:f.d.gravity;
      if (!f.kickTicks && controllable && f.vy < -1.5 && !inp.up && f.state === 'air') f.vy = Math.min(-1.5, f.vy * (1 - (1 - P.jumpCut) * 0.25));
      let cap = P.maxFall;
      if (controllable && inp.down && !f.ground && f.vy > -1) { f.vy = Math.max(f.vy, P.fastFall); cap = P.fastFall; }
      f.vy = Math.min(f.vy, cap);
    }
    // your own lunge or blocked pushback never carries you off a ledge (knockback still can)
    if (f.ground && (f.state === 'attack' || f.state === 'block') && f.vx) {
      const standing = x => f.platforms.some(p => p.y === f.y && x + 3 > p.x && x - 3 < p.x + p.w);
      if (!standing(f.x + f.vx)) f.vx = 0;
    }
    // ledge catch: falling just beside the top corner of solid ground pulls you up
    if (f.state === 'air' && f.vy > 0 && !inp.down) for (const p of f.platforms) {
      if (!p.solid || f.y <= p.y || f.y > p.y + P.ledge.below) continue;
      const left = f.x <= p.x && p.x - f.x < P.ledge.side, right = f.x >= p.x + p.w && f.x - p.x - p.w < P.ledge.side;
      if (!f.wallCd && ((left && inp.right && !inp.left) || (right && inp.left && !inp.right))) { f.x = left ? p.x + 6 : p.x + p.w - 6; f.y = p.y; f.vy = 0; f.vx = 0; events.push({ type: 'land', f }); break; }
    }
    const px = f.x, py = f.y, was = f.ground, fell = f.vy;
    f.x += f.vx; f.y += f.vy; f.ground = false;
    for (const p of f.platforms) {
      if (f.x + 5 <= p.x || f.x - 5 >= p.x + p.w) continue;
      if (f.vy >= 0 && py <= p.y && f.y >= p.y && (p.solid || !f.drop)) { f.y = p.y; f.vy = 0; f.ground = true; }
      else if (p.solid && f.y > p.y && f.y - 20 < p.y + p.h) { f.x = px < p.x + p.w / 2 ? p.x - 5 : p.x + p.w + 5; f.vx = 0; }
    }
    if (f.ground) {
      f.jumps = 1; f.coyote = P.coyote;
      if (!was) { f.land=6;f.soft=fell<3;
        if (fell > 2) events.push({ type: 'land', f });
        if (f.state === 'attack') { set(f, 'idle'); f.lag = P.landLag; }
      }
    } else if (f.coyote > 0) f.coyote--;
    const b = C.stage.blast;
    if (!f.out && (f.y > b.bottom || f.x < b.left || f.x > b.right)) { f.out = true; set(f,'dead'); events.push({ type: 'ringout', f }); }
  }

  function firstActive(m) { let t = 0; for (const fr of m.frames) { if (fr[2]) return t + 1; t += fr[1]; } return t; }

  // The single source of truth for what is drawn AND which hitbox is live.
  function moveFrame(f) {
    let t = 0; const m = f.d.moves[f.move];
    for (const fr of m.frames) { t += fr[1]; if (f.t < t) return fr; }
    return m.frames[m.frames.length - 1];
  }
 function frameOf(f) {
 const get=(key,t=0)=>G.CLIPS[f.id][key][Math.min(G.CLIPS[f.id][key].length-1,Math.floor(t))]
 const loop=(key,n)=>get(key,Math.floor(f.t/n)%G.CLIPS[f.id][key].length)
 if(f.defeat&&f.state!=='dead')return get('defeat',f.t/4)
 if(f.victory)return loop('win',8)
 if(f.state==='attack'){
 let m=f.d.moves[f.move],last=m.wind+3,t=0
 if(m.grab&&f.contact)return get('throw',(f.t-m.wind)/3)
 for(let fr of m.frames){t+=fr[1];if(fr[2])last=t}
 return get(f.move,f.t<m.wind?3*f.t/m.wind:f.t<last?3+2*(f.t-m.wind)/(last-m.wind):5+(G.CLIPS[f.id][f.move].length-5)*(f.t-last)/Math.max(1,m.total-last))
 }
 if(f.state==='hit'&&f.broken)return f.t<8?get('break',f.t/2):f.stun<9?get('guardRecover',(8-f.stun)/2):get('stun')
 if(f.state==='hit'&&f.heavyHit)return get('heavyhurt',f.t/3)
 if(f.state==='idle'||f.state==='run'){
   if(f.spawn)return get('spawn',(18-f.spawn)/3)
   if(f.recover)return get('recover',(10-f.recover)/2)
   if(f.brake)return get('brake',4-f.brake)
   if(f.turn)return get('turn',3-f.turn)
   if(f.back&&f.state==='run')return loop('back',4)
 }
 if(f.state==='dash'&&(!f.ground||f.retreat))return get(f.ground?'retreat':'dodge',f.t/3)
 if(f.state==='air'&&f.t<2&&f.vy<0&&f.jumps)return get('takeoff',f.t)
 if(f.state==='air')return get(f.vy>6?'fast':f.vy>1?'fall':f.vy>=-1?'apex':!f.jumps?'double':'rise',f.t/3)
 if(f.state==='down')return get(f.ground?'down':'air_hit',f.t/4)
 if(f.state==='block'){
  if(f.recoil)return get(f.reaction,(f.recoilMax-f.recoil)/2)
  if(f.t<4)return get('guardRaise',f.t)
  return loop('block',9)
 }
 if(f.state==='idle'&&f.release)return get('guardRelease',(6-f.release)/1.5)
 if(f.state==='run')return Math.abs(f.vx)<1.5?loop('walk',f.id==='joey'?4:5):loop('run',({joey:3,nick:2,landon:4,logan:3})[f.id])
 if(f.state==='idle')return f.land?get(f.soft?'soft':'land',(6-f.land)/2):f.crouch?get('crouch',f.t/3):loop('idle',({joey:10,nick:4,landon:5,logan:8})[f.id])
 return get(f.state==='hit'?'hurt':f.state,f.t/(f.state==='dead'?6:2))
 }
  const place = (f, b) => ({ x1: f.x + (f.dir > 0 ? b[0] : -b[2]), x2: f.x + (f.dir > 0 ? b[2] : -b[0]), y1: f.y + b[1], y2: f.y + b[3] });
  const hurtbox = f => place(f, f.state==="idle"&&f.crouch?[-6,-17,7,0]:f.d.hurtbox);
  const hitbox = f => { if (f.state !== 'attack') return null; const b=moveFrame(f)[2];if(!b)return null
    const ext=f.rage?C.rage.reach:f.d.moves[f.move].grab?0:f.onBeat?6:f.power?4:0
    return place(f,[b[0]-(b[0]<0?ext:0),b[1],b[2]+ext,b[3]]); };
  const invulnerable = f => f.invuln > 0 || f.state === 'down' && !(f.juggle&&!f.ground&&f.t>5&&f.t<19) || f.state === 'dead' || (f.state === 'dash' && f.t >= P.dashInvuln[0] && f.t <= P.dashInvuln[1]);

  G.Fighter = { buffer, create, update, set, startMove, frameOf, hitbox, hurtbox, invulnerable, firstActive };
})(typeof window !== 'undefined' ? window : globalThis);
