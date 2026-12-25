
// Keyboard + gamepad. Presses are latched until the next fixed tick consumes them.
(function (G) {
  const MAP = [
    { left: ['KeyA'], ult: ['KeyY'], special: ['KeyQ'], grab: ['KeyV'], drive: ['KeyE'], lift: ['KeyT'], skill: ['KeyR'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], light: ['KeyF'], heavy: ['KeyG'], block: ['KeyH'], dash: ['ShiftLeft'] },
    { left: ['ArrowLeft'], ult: ['KeyM'], special: ['KeyP'], grab: ['KeyJ'], drive: ['KeyO'], lift: ['KeyI'], skill: ['KeyU'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], light: ['KeyK', 'Numpad1'], heavy: ['KeyL', 'Numpad2'], block: ['Semicolon', 'Numpad3'], dash: ['ShiftRight', 'Numpad0'] }
  ];
  const held = {}, pressed = new Set(), used = new Set(Object.values(MAP[0]).concat(Object.values(MAP[1])).flat().concat('Space', 'Enter', 'Escape', 'Backquote', 'F1'));
  const pads = [{ now: {}, edge: {} }, { now: {}, edge: {} }];

/*@touch*/
/*@bindings*/
  addEventListener('keydown', e => { if(e.target instanceof HTMLInputElement)return; if (used.has(e.code)) e.preventDefault(); if (!e.repeat) pressed.add(e.code); held[e.code] = true; });
  addEventListener('keyup', e => { held[e.code] = false; });
  addEventListener('blur', flush);

/*@controller*/
  function player(i) {
    const o = {}, m = MAP[i], p = pads[i], touch = touchPlayers[i];
    const touchHeld = new Set([...touch.held.values(), ...touch.stick]);
    for (const n in m) { o[n] = m[n].some(k => held[k]) || !!p.now[n] || touchHeld.has(n); o[n + 'P'] = m[n].some(k => pressed.has(k)) || !!p.edge[n] || touch.edge.has(n); }
    for(const k of extra){
      if(p.edge[k])o[k+'P']=true
      if((k==='walk'||k==='slow')&&p.now[k]&&(p.now.left||p.now.right)&&!m.left.concat(m.right).some(k=>held[k]))o[k]=true
    }
    if(o.up&&o.liftP){o.riseP=true;o.liftP=false;o.upP=false}
    if(o.lightP&&o.upP){o.hopAttackP=true;o.lightP=false;o.upP=false}
    o.okP = !!p.edge.ok;
    return o;
  }
  const key = (...codes) => codes.some(c => pressed.has(c));
  const pad = n => pads.some(p => p.edge[n]);
  const menu = () => ({
    up: key('KeyW', 'ArrowUp') || pad('navUp'), down: key('KeyS', 'ArrowDown') || pad('navDown'),
    left: key('KeyA', 'ArrowLeft') || pad('navLeft'), right: key('KeyD', 'ArrowRight') || pad('navRight'),
    ok: key('Enter', 'Space', ...MAP.flatMap(row=>row.light).filter(k=>!['KeyA','KeyW','KeyS','KeyD'].includes(k)&&!k.startsWith('Arrow'))) || pad('ok'), back: key('Escape') || pad('back'),
    stage:key('Tab')||pad('grab'), pause: key('Escape') || pad('start') || touchPause, debug: key('Backquote', 'F1')
  });
  function clear() {
    pressed.clear();
    pads.forEach(p => { p.edge = {}; });
    touchPlayers.forEach(player => player.edge.clear());
    touchPause = false;
  }
  G.Input = { mountTouch, poll, player, menu, clear, MAP, bindings, padOptions, connected:i=>pads[i].index!=null };
})(window);
