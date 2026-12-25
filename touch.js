  const touchPlayers = [0, 1].map(() => ({ held: new Map(), edge: new Set() }));
  let touchPause = false;

  function touchReset() {
    for (const player of touchPlayers) {
      player.held.clear();
      player.edge.clear();
    }
    touchPause = false;
    for (const button of document.querySelectorAll?.('.touchFight [data-held]') || []) delete button.dataset.held;
  }

  function mountTouch(mode) {
    const controls = document.createElement('div');
    controls.className = 'touchFight';
    controls.dataset.mode = mode;
    controls.setAttribute('aria-label', 'Touch controls');
    const directions = [
      ['left', '◀', 'Move left'], ['up', '▲', 'Jump'],
      ['right', '▶', 'Move right'], ['down', '▼', 'Crouch'],
      ['dash', 'Dash'], ['block', 'Guard']
    ];
    const attacks = [
      ['light', 'Light'], ['heavy', 'Heavy'], ['grab', 'Grab'],
      ['special', 'Special'], ['drive', 'Drive'], ['lift', 'Lift'],
      ['skill', 'Skill'], ['ult', 'Ult', 'Ultimate']
    ];
    for (let slot = 0; slot < (mode === 'pvp' ? 2 : 1); slot++) {
      const group = document.createElement('div');
      group.className = 'touchPlayer';
      group.setAttribute('aria-label', 'Player ' + (slot + 1));
      const player = touchPlayers[slot];
      for (const [name, actions] of [['move', directions], ['attack', attacks]]) {
        const cluster = document.createElement('div');
        cluster.className = 'touchCluster touch-' + name;
        for (const [action, label, accessible = label] of actions) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = label;
          button.dataset.touch = action;
          button.setAttribute('aria-label', accessible);
          button.addEventListener('pointerdown', event => {
            if (event.button !== 0) return;
            event.preventDefault();
            if (![...player.held.values()].includes(action)) player.edge.add(action);
            player.held.set(event.pointerId, action);
            button.dataset.held = '';
            button.setPointerCapture(event.pointerId);
          });
          const release = event => {
            player.held.delete(event.pointerId);
            if (![...player.held.values()].includes(action)) delete button.dataset.held;
          };
          for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            button.addEventListener(event, release);
          }
          cluster.append(button);
        }
        group.append(cluster);
      }
      controls.append(group);
    }
    const pause = document.createElement('button');
    pause.type = 'button';
    pause.className = 'touchPause';
    pause.textContent = mode === 'online' ? 'Leave' : 'Pause';
    pause.addEventListener('click', () => { touchPause = true; });
    const toolbar = document.createElement('div');
    toolbar.className = 'touchToolbar';
    toolbar.append(pause);
    if (document.fullscreenEnabled) {
      const fullscreen = document.createElement('button');
      fullscreen.type = 'button';
      fullscreen.className = 'touchFullscreen';
      fullscreen.textContent = '⛶';
      fullscreen.setAttribute('aria-label', 'Toggle fullscreen');
      fullscreen.addEventListener('click', async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
        } catch {}
      });
      toolbar.append(fullscreen);
    }
    controls.append(toolbar);
    document.body.append(controls);
    const reset = () => touchReset();
    document.addEventListener('visibilitychange', reset);
    return {
      set active(value) {
        if (controls.hidden === !value) return;
        controls.hidden = !value;
        if (!value) reset();
      },
      destroy() {
        reset();
        document.removeEventListener('visibilitychange', reset);
        controls.remove();
      }
    };
  }
