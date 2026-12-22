
// Every tuning number and per-frame hitbox lives here. Units: world pixels and 60 Hz ticks.
// Boxes are [x1, y1, x2, y2] relative to the fighter's feet, for a right-facing fighter.
(function (G) {
  const C = G.CFG = {
    view: { w: 1280, h: 720, zooms: [4, 3, 2] },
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
  C.fighters = {
    male: {
      name: 'KAI', blurb: 'Fast. Quick punches into kicks.', sheet: 'male_body', fx: 'male_fx', frame: [64, 48], anchor: [32, 48],
      color: 0x67b7ff, speed: 2.25, accel: 0.42, airAccel: 0.24, friction: 0.45, jump: 5.7, airJump: 5.1, dash: 5.4, weight: 0.96,
      hurtbox: [-6, -23, 7, 0],
      anims: {
        idle: { f: [0, 1, 2, 3, 4, 5], t: 7 }, run: { f: [6, 7, 8, 9], t: 6 },
        rise: { f: [13], t: 1 }, apex: { f: [14], t: 1 }, fall: { f: [15], t: 1 },
        dash: { f: [7], t: 1 }, block: { f: [11], t: 1 }, hurt: { f: [31, 32, 33], t: 5 },
        down: { f: [37], t: 1 }, air_hit: { f: [36], t: 1 }, dead: { f: [34, 35, 36, 37, 38, 39], t: 8 }
      },
      lift: { 13: 19, 14: 18, 15: 14 },   // height already drawn into the jump frames
      moves: {
        jab: move([[18, 3], [19, 3], [20, 3, [5, -14, 20, -6]], [21, 3, [5, -14, 21, -6]], [22, 4], [23, 5]],
          { damage: 6, stun: 15, block: 9, kb: [0.9, 0], stop: 4, lunge: 1.4, next: { light: 'jab2', heavy: 'kick' } }),
        jab2: move([[18, 2], [19, 3], [20, 3, [5, -14, 20, -6]], [21, 3, [5, -14, 21, -6]], [22, 4], [23, 5]],
          { damage: 6, stun: 16, block: 9, kb: [0.9, 0], stop: 4, lunge: 1.8, next: { heavy: 'kick' } }),
        kick: move([[24, 4], [25, 5], [26, 4, [3, -12, 15, -4]], [27, 5, [4, -23, 19, -7]], [28, 5, [4, -13, 20, -5]], [29, 9]],
          { damage: 13, stun: 20, block: 12, kb: [2.6, 2.6], stop: 8, lunge: 1.6, heavy: true, launch: true })
      },
      light: 'jab', heavy: 'kick'
    },
  };

const base=C.fighters.male;
const roster={};
const specs=[['joey','JOEY · THE GLITCH','Heavy bruiser / slow recovery',0xb66cff,1.65,1.25,1.5,1.05,4.3],['nick','NICK · THE SPEEDSTER','Rushdown / short reach',0xff435c,2.85,.86,.8,.85,6.4],['landon','LANDON · THE ROCKSTAR','Wide swings / lower damage',0xc58aff,2.05,1.0,.85,1.45,5.0],['logan','LOGAN · THE TECHNICIAN','Long reach / light defense',0x42dfff,1.95,.88,.9,1.7,5.2]];
for(const [id,name,blurb,color,speed,weight,damage,reach,dash] of specs){
 const d=JSON.parse(JSON.stringify(base)); Object.assign(d,{name,blurb,color,speed,weight,dash,sheet:id,fx:null});
 for(const m of Object.values(d.moves)){m.damage=Math.round(m.damage*damage); for(const fr of m.frames){if(fr[2])fr[2][2]=Math.round(fr[2][2]*reach); if(id==='joey')fr[1]+=2; if(id==='nick')fr[1]=Math.max(2,fr[1]-1);}m.total=m.frames.reduce((a,f)=>a+f[1],0);}
 const special=JSON.parse(JSON.stringify(d.moves.kick)); special.damage=id==='joey'?19:id==='nick'?12:id==='landon'?13:14; special.stop=9; special.launch=true; special.frames[2][2]=[2,-25,id==='logan'?49:id==='landon'?39:25,-3]; special.frames[3][2]=special.frames[2][2]; special.frames[0][1]+=5; special.total=special.frames.reduce((a,f)=>a+f[1],0); d.moves.special=special; d.special='special';
 const ult=JSON.parse(JSON.stringify(special)); ult.damage=28;ult.kb=[4,4];ult.stop=13;ult.frames[0][1]+=8;ult.total=ult.frames.reduce((a,f)=>a+f[1],0);d.moves.ultimate=ult;d.ultimate='ultimate';
 roster[id]=d;
} C.fighters=roster;
C.arenas={roof:C.stage.platforms,train:[
 {x:82,y:270,w:210,h:90,solid:true},{x:348,y:270,w:210,h:90,solid:true},
 {x:110,y:213,w:88,h:6},{x:442,y:213,w:88,h:6},{x:262,y:236,w:116,h:6},
 {x:282,y:168,w:76,h:6}]}
const clips=G.CLIPS;
const names=[
['Glitch Punch','Reality Breaker','Cyber Grapple','Dimensional Slam','Corruption Uppercut','Glitch Step','Reality Collapse'],
['Rapid Jab Chain','Velocity Kick','Spinning Elbow','Afterimage Strike','Flash Knee','Crimson Dash','Redline Overdrive'],
['Rhythm Combo','Guitar Smash','Power Chord','Feedback Wave','Sonic Uppercut','Bass Drop','Encore Overload'],
['Plasma Shot','EMP Burst','Tech Mine','Drone Strike','Energy Barrier','Tactical Warp','System Override']]
const keys=['jab','kick','skill','special','lift','drive','ultimate']
Object.values(C.fighters).forEach((d,i)=>{
 d.frame=[256,160];d.anchor=[128,144];d.lift={};d.anims.idle={f:clips[d.sheet].idle,t:7}
 const M=d.moves
 function make(k,wind,duration,end,damage,box,extra={}){
 M[k]=move([[0,wind],[1,duration,box],[2,end]],{damage,block:10,stop:damage>10?7:4,kb:[2.5,3],stun:16,lunge:1.4,launch:damage>=11,heavy:damage>=11,...extra})
 }
 make('grab',6,3,17,10,[0,-22,14,-3],{grab:true,launch:true})
 make('low',5,4,10,6,[0,-10,20,0],{kb:[1,0]})
 make('air',5,5,11,9,[1,-18,21,4],{launch:true})
 make('lift',6,6,17,11,[-4,-34,15,-5],{kb:[1,4.6]})
 make('drive',5,5,15,11,[0,-21,20,0],{rush:3.5})
 make('skill',7,4,13,9,[0,-21,19,-4])
 if(i===0){
 make('skill',9,4,21,16,[0,-21,18,-2],{grab:true,kb:[3.2,3]})
 Object.assign(M.special,{slam:true,kb:[3.6,3.5]})
 Object.assign(M.drive,{rush:4,evade:6})
 }else if(i===1){
 Object.assign(M.skill,{rush:2.4,kb:[1,0],next:{heavy:'kick'}})
 Object.assign(M.special,{rush:3.5,evade:7})
 // Two separately gated waves on Redline, with a launch only on the second.
 M.ultimate.double=true
 M.drive.rush=5;M.lift.rush=2
 }else if(i===2){
 make('skill',8,4,15,8,[0,-22,27,-3],{kb:[1.8,0],next:{light:'jab2'}})
 M.special.shot='wave';M.drive.slam=true;M.drive.rush=1
 }else{
 M.jab.shot='bolt';M.jab.next=null
 make('skill',10,3,16,12,null,{shot:'mine',cool:170})
 M.special.shot='drone'
 make('lift',4,5,14,5,null,{barrier:54,cool:130})
 Object.assign(M.drive,{rush:5,evade:9})
 M.kick.slam=true
 }
 for(let [k,m] of Object.entries(M)){
 m.title=names[i][keys.indexOf(k)]||({jab2:'Follow-up',air:'Air strike',low:'Sweep',grab:'Throw'})[k]
 m.wind=m.frames[0][1]
 if(m.shot||m.barrier){for(let fr of m.frames)fr[2]=null}
 else m.wind=m.frames.slice(0,m.frames.findIndex(fr=>fr[2])).reduce((n,f)=>n+f[1],0)
 if(m.slam||k==='ultimate'){
 let range=k==='ultimate'?[36,25,42,48][i]:[27,20,31,32][i]
 for(let fr of m.frames)if(fr[2])fr[2]=[-range,-27,range,1]
 }
 if(k==='ultimate'){m.evade=6;m.rush=[0,2.2,0,0][i]}
 }
})

})(typeof window !== 'undefined' ? window : globalThis);
