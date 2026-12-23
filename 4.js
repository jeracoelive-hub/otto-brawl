
// Every tuning number and per-frame hitbox lives here. Units: world pixels and 60 Hz ticks.
// Boxes are [x1, y1, x2, y2] relative to the fighter's feet, for a right-facing fighter.
(function (G) {
  const C = G.CFG = {
    rage:{breathe:45,sparks:85,threshold:100,hunch:6,tear:60,burst:72,grown:100,blastEnd:108,
      blend:126,settle:150,soft:170,lock:180,duration:600,fade:30,damage:1.2,speed:1.15,reach:4},
    view: { w: 1280, h: 720, zooms: [5, 4, 3, 2] },
    stage: {
      w: 640, h: 360,
      platforms: [
        { x: 110, y: 270, w: 190, h: 90, solid: true },
        { x: 340, y: 270, w: 190, h: 90, solid: true },
        { x: 150, y: 224, w: 80, h: 6 },
        { x: 410, y: 224, w: 80, h: 6 },
        { x: 280, y: 184, w: 80, h: 6 }
      ],
      spawns: [180, 460],
      blast: { left: -50, right: 690, bottom: 430 }
    },
    rules: { hp: 100, roundsToWin: 3, roundSeconds: 99 },
    phys: {
      gravity: 0.28, maxFall: 5.5, fastFall: 7.5, jumpCut: 0.5, coyote: 6, jumpBuffer: 8, attackBuffer: 10,
      dashTime: 11, dashCooldown: 42, dashInvuln: [2, 8], landLag: 7, dropTime: 12, ledge: { side: 13, below: 26 }
    },
    combat: {
      knockbackGrowth: 80,     // knockback = base * (1 + damageTaken / this)
      comboLimit: 4,           // the hit after this many always knocks down
      knockdownTime: 40, airRecover: 22, getupInvuln: 45,
      hitstunDecay: 2,         // ticks removed per earlier hit in the combo
      guard: { max: 100, perDamage: 3.5, regen: 0.35, breakStun: 70, chip: 0.1 }
    },
    ai: {
      easy:   { react: 26, attack: 0.3,  block: 0.1,  combo: 0.2,  dash: 0.02 },
      normal: { react: 14, attack: 0.55, block: 0.35, combo: 0.6,  dash: 0.08 },
      hard:   { react: 6,  attack: 0.8,  block: 0.65, combo: 0.95, dash: 0.14 }
    }
  };

  // A move is a list of [sheetFrame, ticks, hitbox?]. All active frames of one move share a single hit.
  const move = (frames, o) => Object.assign({ frames, total: frames.reduce((a, f) => a + f[1], 0) }, o);
  C.fighters={}
  C.arenas={roof:C.stage.platforms,train:[
    {x:82,y:270,w:210,h:90,solid:true},{x:348,y:270,w:210,h:90,solid:true},
    {x:110,y:213,w:88,h:6},{x:442,y:213,w:88,h:6},{x:262,y:236,w:116,h:6},{x:282,y:168,w:76,h:6}]}
  // Timing is authored per technique. No inherited attacks.
  function fighter(id,title,blurb,color,speed,weight,dash,accel,airAccel,friction,jump,airJump,gravity){
    const clips=G.CLIPS[id]
    const d=C.fighters[id]={name:id.toUpperCase()+' · '+title.toUpperCase(),title,blurb,color,speed,weight,dash,accel,airAccel,friction,jump,airJump,gravity,
      frame:[256,160],anchor:[128,144],sheet:id,lift:{},hurtbox:[-6,-23,7,0],anims:{idle:{f:clips.idle,t:7}},
      light:'jab',heavy:'kick',special:'special',ultimate:'ultimate',moves:{}}
    return (key,title,wind,active,end,damage,box,kb,extra={})=>{
      const heavy=damage>=11
      d.moves[key]=move([[0,wind],[1,active,box],[2,end]],{title,wind,active,damage,kb,heavy,launch:heavy,
        stop:heavy?8:4,stun:Math.min(21,10+damage),block:Math.min(13,5+Math.floor(damage/2)),lunge:heavy?1.6:1,pose:key,...extra})
    }
  }
  let add=fighter('joey','The Ascendant','Hit or parry to build Aura',0xffaf36,1.81,1.01,4.25,.31,.19,.47,5.5,5.15,.275)
  add('jab','Divine Pressure',5,4,10,7,[0,-19,21,-5],[.8,0],{next:{light:'jab2',heavy:'kick'}})
  add('jab2','Compression',4,4,13,9,[1,-20,24,-4],[2,0],{next:{heavy:'kick'}})
  add('kick','Worldbreaker',16,5,23,17,[-3,-25,29,1],[3.25,3.3])
  add('low','Fault Line',9,5,16,10,[-6,-8,34,1],[2.1,1])
  add('grab','Submission',7,3,20,13,[0,-23,16,0],[2.9,4],{grab:true})
  add('skill','Gravity Lock',11,4,24,13,[0,-21,18,-2],[2.5,3],{grab:true})
  add('drive','Golden Rush',8,6,18,13,[0,-23,22,-3],[3,3],{rush:4})
  add('lift','Rising Dominion',8,6,18,12,[-7,-42,17,-6],[1,5])
  add('special','Singularity',23,5,23,13,[-29,-30,29,1],[2.35,3],{pull:55,slam:true})
  add('air','Orbital Pulse',7,6,13,9,[-20,-23,20,1],[2,3])
  add('forwardAir','Sovereign Fist',10,5,16,14,[0,-22,28,2],[3.2,2.8],{pose:'kick'})
  add('dive','Judgment',8,9,18,15,[-12,-13,15,15],[2,4],{meteor:5,pose:'low'})
  add('ascend','Ascend',4,10,13,8,[-13,-32,13,0],[1,4],{pose:'lift',boost:6.1})
  add('ultimate','Event Horizon',32,8,28,31,[-44,-45,44,2],[4.3,4.8],{pull:102,stop:14,slam:true})
  add=fighter('nick','The Redline','Chain hits at 60 momentum',0xff435c,2.85,.88,6.4,.65,.34,.66,5.65,5.4,.31)
  add('jab','Rapid Fire',3,3,6,4,[1,-18,16,-6],[.5,0],{next:{light:'jab2',heavy:'kick'},stop:2})
  add('jab2','Cross',2,3,7,5,[1,-19,18,-5],[.6,0],{next:{heavy:'kick',skill:'skill'},stop:3})
  add('kick','Blackout',8,4,15,12,[1,-22,19,-4],[3.1,3])
  add('low','Leg Reaper',4,3,8,5,[1,-8,19,0],[1,0],{next:{light:'jab2'}})
  add('grab','Clinch',4,3,14,8,[0,-22,13,-3],[2.3,3],{grab:true,launch:true})
  add('skill','Spinning Elbow',5,4,11,7,[-6,-20,17,-6],[.8,0],{rush:2.4,next:{heavy:'kick'}})
  add('drive','Redline',5,5,15,11,[0,-21,20,0],[2.5,3],{rush:5})
  add('lift','Flash Knee',4,5,15,10,[-3,-33,14,-3],[1,4.6],{rush:2,launch:true})
  add('special','Slipstream',9,5,17,14,[0,-20,21,-1],[3.2,3],{rush:3.5,evade:7})
  add('air','Cyclone',3,6,9,6,[-15,-20,16,2],[2,2])
  add('forwardAir','Flying Knee',4,5,12,10,[0,-22,20,-3],[2.8,3],{rush:3,pose:'lift'})
  add('dive','Axe Kick',5,6,11,11,[-5,-14,17,12],[2,3],{meteor:4.7,pose:'kick'})
  add('ascend','Skybreaker',3,8,16,9,[-10,-28,15,0],[1,4],{boost:7.35,pose:'lift'})
  add('ultimate','Zero to Hundred',12,9,24,24,[-12,-27,26,1],[4.5,3],{double:true,rush:4,stop:9})
  add=fighter('landon','The Headliner','On beat = extra reach',0xff4ca9,2.14,1.01,5,.41,.22,.28,5.9,5.1,.28)
  add('jab','Soundcheck',6,5,10,6,[1,-19,26,-6],[1,0],{next:{light:'jab2'}})
  add('jab2','Upstroke',5,6,12,7,[1,-27,25,-5],[1,0],{next:{heavy:'kick'}})
  add('kick','Amp Breaker',13,6,20,15,[-5,-29,32,1],[2.8,4])
  add('low','Bassline',7,6,14,7,[-10,-9,31,1],[2,0])
  add('grab','Mic Check',8,3,18,10,[0,-19,20,-2],[3,3],{grab:true,launch:true})
  add('skill','Power Chord',8,4,15,8,[0,-22,27,-3],[1.8,0],{next:{light:'jab2'}})
  add('drive','Stage Dive',9,6,16,12,[-8,-21,28,0],[2.5,3],{rush:2.7})
  add('lift','High Note',7,6,15,11,[-10,-39,22,-6],[1,4.5])
  add('special','Feedback Wave',14,4,18,12,null,[2.7,3],{shot:'wave'})
  add('air','Spin Cycle',6,7,11,8,[-25,-24,26,4],[2,3])
  add('forwardAir','Headliner',9,6,15,13,[0,-25,32,5],[3.2,3],{pose:'kick'})
  add('dive','Bass Drop',7,8,17,13,[-18,-12,18,15],[2,3],{meteor:4,pose:'drive'})
  add('ascend','Crowd Surf',5,8,11,7,[-22,-27,22,0],[2,3],{pose:'lift',boost:6.75})
  add('ultimate','Final Encore',23,9,24,27,[-52,-33,52,2],[3.8,4.3],{stop:12,slam:true})
  add=fighter('logan','The Architect','Tech overheats at 100',0x42dfff,2.02,1.02,5.2,.39,.29,.43,5.6,5.5,.27)
  add('jab','Plasma Cannon',6,3,14,6,null,[1,0],{shot:'bolt',heat:22})
  add('jab2','Pulse Gauntlet',4,3,10,6,[0,-19,18,-5],[1,0])
  add('kick','Rail Impact',12,4,19,14,[0,-21,26,-2],[3.5,3])
  add('low','Static Field',6,5,12,7,[-13,-9,20,0],[1,0])
  add('grab','Magnetic Lock',8,3,19,9,[1,-22,20,-2],[3,3],{grab:true,launch:true})
  add('skill','Proximity Mine',10,3,16,12,null,[2,4],{shot:'mine',cool:170,heat:36})
  add('drive','Repulsor',6,4,17,11,[1,-19,24,-3],[3,3],{rush:4,evade:4})
  add('lift','Energy Barrier',4,5,14,0,null,[0,0],{barrier:54,cool:130,heat:32})
  add('special','Drone Command',9,4,20,15,null,[2.5,4],{shot:'drone',heat:44})
  add('air','Arc Field',4,6,13,7,[-17,-23,16,1],[2,3])
  add('forwardAir','Airburst',6,4,16,9,null,[2,3],{shot:'bolt',heat:22,pose:'jab'})
  add('dive','Thruster Crush',6,7,14,12,[-9,-13,11,13],[2,4],{meteor:5.3,pose:'drive'})
  add('ascend','Vector Boost',3,6,13,6,[-9,-24,10,1],[2,3],{boost:7,pose:'lift'})
  add('ultimate','System Override',24,6,24,29,null,[4,4],{shot:'orbital',stop:13})
})(typeof window !== 'undefined' ? window : globalThis);
