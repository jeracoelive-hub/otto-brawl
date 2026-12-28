
// CPU opponent. It only produces the same input object a human would.
(function (G) {
  const C = G.CFG, F = G.Fighter;
  const solid = (me,x) => me.platforms.some(p => x > p.x && x < p.x + p.w && p.solid);
  const under = (me,x, y) => me.platforms.some(p => x > p.x + 2 && x < p.x + p.w - 2 && p.y >= y - 2);

  function create(level, rand) { return { lv: C.ai[level], rand: rand || Math.random, wait: 0, plan: { want: 0 }, wasHit: false }; }

  function think(ai, me, foe) {
    if(me.wall)return {left:me.wall<0,right:me.wall>0,up:true,upP:me.wallTime===3}
    if(!me.ground&&me.y>270&&me.state==='air'){
      const decks=me.platforms.filter(p=>p.solid)
      const landing=decks.map(p=>Math.max(p.x+10,Math.min(me.x,p.x+p.w-10)))
       .sort((a,b)=>Math.abs(a-me.x)-Math.abs(b-me.x))[0]
      const s=Math.sign(landing-me.x)
      return {left:s<0,right:s>0,up:true,upP:me.vy>0&&me.jumps>0,riseP:me.vy>0&&!me.jumps&&!me.riseUsed}
    }
    const r = ai.rand, lv = ai.lv, o = {};
    const dx = foe.x - me.x, dy = foe.y - me.y, ax = Math.abs(dx), side = Math.sign(dx) || 1;
    const reach = me.id==='landon'?30:me.id==='nick'?18:23;
    if (--ai.wait <= 0) {
      ai.wait = lv.react + Math.floor(r() * 6);
      const p = ai.plan = { want: ax > reach - 4 ? side : 0 };
      if (foe.state === 'attack' && ax < 40 && Math.abs(dy) < 30) { if (r() < lv.block) p.block = lv.react + 14; else if (r() < lv.dash) p.dash = true; }
      else if (ax < reach && Math.abs(dy) < 24 && r() < lv.attack) p.attack = r() < 0.72 ? 'light' : 'heavy';
      else if (ax > 90 && r() < lv.dash && solid(me,me.x + side * 60)) p.dash = true;
      if(foe.shots.some(q=>Math.abs(q.x-me.x)<45&&Math.abs(q.y-me.y)<35)&&r()<lv.attack){p.jump=true;p.attack=null}
      else if(Math.abs(dy)<24&&r()<lv.attack){
       if(me.meter===100&&ax<28)p.attack='ult'
       else if(me.id==="logan"&&!me.hot&&ax>40&&ax<185){p.attack=me.specialCd?'light':'special';p.want=side}
       else if(me.id==='landon'&&ax>35&&ax<145&&!me.specialCd)p.attack='special'
       else if(me.id==="joey"&&ax>=26&&ax<52&&!me.specialCd)p.attack="special"
       else if(me.id==="joey"&&ax<19&&r()<.65)p.attack='skill'
       else if(me.id==='nick'&&ax>25&&ax<50&&solid(me,me.x+side*40))p.attack='drive'
       else if(ax<16&&foe.state==='block')p.attack='grab'
       else if(me.id==='logan'&&ax<35&&!me.hot&&me.charge<64&&!me.cool.skill)p.attack='skill'
      }
      // Logan spends heat on cover against a committed approach, not a delayed mine at point blank.
      if(me.id==='logan'&&me.ground&&Math.abs(dy)<25&&r()<lv.attack*.34){
        const closing=foe.vx*side<-.8
        const threat=foe.state==='attack'||foe.shots.some(q=>Math.abs(q.x-me.x)<48)
        const tech=!me.hot&&me.charge<=65
        if(p.attack==='skill'||p.attack==='light'&&ax<22)p.attack=null
        if(threat&&ax<43&&tech&&!me.cool.lift&&!me.shield&&r()<lv.attack){
          p.attack='lift';p.block=0;p.jump=p.dash=false
        }else if(!p.block&&!p.jump&&r()<lv.attack){
          if(me.meter===100&&ax>28&&ax<145&&!closing)p.attack='ult'
          else if(ax<17&&foe.state==='block')p.attack='grab'
          else if(ax<32&&under(me,me.x+side*23,me.y))p.attack=ax<13?'low':'drive'
          else if(ax<55&&ax>=25&&closing&&tech&&!me.cool.skill)p.attack='skill'
          else if(ax>35&&ax<160&&!me.hot)p.attack=!me.specialCd&&Math.abs(foe.vx)<.65?'special':'light'
        }
        if(p.attack==='drive'||p.attack==='lift'||p.attack==='skill')p.dash=false
      }
      if (dy < -30 && ax < 100 && r() < 0.6) p.jump = true;
      if (dy > 30 && me.ground) p.down = true;
      if (foe.state === 'down') p.want = ax < 45 ? -side : 0;
    }
    const p = ai.plan;
    let want = p.want;
    if (p.block > 0) { p.block--; o.block = true; want = 0; }
    if(me.id==="landon"&&p.attack&&me.clock%30>=21&&me.clock%30<26)p.hold=true;else p.hold=false
    if (p.attack&&!p.hold) { o[p.attack + 'P'] = true; if (ax < 45) want = side; p.attack = null; }
    // follow up a confirmed hit
    if (me.state === 'attack' && me.contact && !me.queued) { me.queued = true; if (r() < lv.combo) { const m = me.d.moves[me.move]; if(me.id==="nick"&&me.charge>=60&&["drive","skill","jab2"].includes(me.move))o.liftP=true;else if (m.next) o[m.next.heavy && r() < 0.6 ? 'heavyP' : 'lightP'] = true; } }
    if (!me.contact) me.queued = false;
    if(me.id==='logan'&&ax>68&&ax<135&&!me.hot&&me.dir===side&&Math.abs(dy)<20&&ai.wait>6)want=0
    if (p.jump) { o.upP = true; p.jump = false; }
    if (p.down) { o.down = true; p.down = false; }
    if (p.dash) { o.dashP = true; p.dash = false; want = side; }
    // footing, checked every tick: jump the gap, never walk off the edge, recover when over the void
    if (me.ground) {
      ai.cross=0
      if(me.id==='logan'&&o.driveP&&!under(me,me.x+side*25,me.y)){delete o.driveP;o.lowP=ax<16}
      if (want && !under(me,me.x + want * 14, me.y)) { if (under(me,me.x + want * 83, me.y) && ax > 50) {o.upP = true;ai.cross=want;delete o.dashP;delete o.specialP;delete o.driveP} else want = 0; }
      if (o.dashP && !under(me,me.x + me.dir * 65, me.y)) o.dashP = false;
    } else if(ai.cross&&me.y<270){want=ai.cross;o.up=true;if(me.vy>0&&me.jumps&&!under(me,me.x,me.y))o.upP=true}
    else if (!under(me,me.x, me.y) || !under(me,me.x + me.vx * 24, me.y)) {
      const mid = C.stage.w / 2;
      want = me.x < 112 ? 1 : me.x > 528 ? -1 : (Math.abs(me.vx) > 0.8 ? Math.sign(me.vx) : (me.x < mid ? -1 : 1));
      for(let key in o)if(key.endsWith("P"))o[key]=false; o.down = false;
      if (me.vy > 0.5 && me.jumps > 0 && (me.y > 245 || me.x < 80 || me.x > 560)) o.upP = true;
      else if (me.vy > 3 && me.dashCd === 0 && under(me,me.x + want * 55, me.y - 20)) o.dashP = true;
    }
    o.left = want < 0; o.right = want > 0; o.up = me.vy < 0;
    return o;
  }
  G.AI = { create, think };
})(typeof window !== 'undefined' ? window : globalThis);
