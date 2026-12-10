(() => {
  const practice = document.querySelector('[data-grave-practice]');
  if (!practice) return;

  const canvas = practice.querySelector('[data-grave-canvas]');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const { width, height } = canvas;
  const status = practice.querySelector('[data-grave-status]');
  const toggle = practice.querySelector('[data-grave-toggle]');
  const reset = practice.querySelector('[data-grave-reset]');
  const completion = practice.querySelector('[data-grave-completion]');
  const timeValue = practice.querySelector('[data-grave-time]');
  const hpValue = practice.querySelector('[data-grave-health]');
  const killValue = practice.querySelector('[data-grave-kills]');
  const directions = [...practice.querySelectorAll('[data-grave-move]')];
  const vectors = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  const keyDirections = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
  const keys = new Set();
  const storageKey = 'gravewake-practice-v1';
  const goalSeconds = 12;
  const step = 1 / 60;
  const movementSpeed = 108;
  const volleyInterval = .92;
  const boltSpeed = 380;
  const boltRange = 315;
  const boltDamage = 21.5;
  const positions = [[22, 167], [513, 144], [468, 325], [115, 67], [31, 312], [541, 275], [422, 63], [192, 344]];
  const newEnemy = (x, y) => ({ x, y, hp: 21, flash: 0 });

  function fresh() {
    return {
      ticks: 0,
      x: 282,
      y: 190,
      hp: 100,
      kills: 0,
      hurt: 0,
      volley: 0,
      spawnTicks: 0,
      nextSpawn: 0,
      enemies: [newEnemy(121, 146), newEnemy(399, 254), newEnemy(317, 306)],
      bolts: [],
      embers: []
    };
  }

  function forget() {
    try { sessionStorage.removeItem(storageKey); } catch {}
  }

  function restore() {
    try {
      const data = JSON.parse(sessionStorage.getItem(storageKey));
      if (!data || !Number.isInteger(data.ticks) || data.ticks < 0 || data.ticks >= goalSeconds / step ||
          !Number.isFinite(data.x) || !Number.isFinite(data.y) || !(data.hp > 0 && data.hp <= 100) ||
          !Array.isArray(data.enemies) || !Array.isArray(data.bolts) || !Array.isArray(data.embers)) {
        return null;
      }
      return data;
    } catch {
      return null;
    }
  }

  let state = restore();
  let mode = state ? 'paused' : 'ready';
  state ||= fresh();
  let drag = null;
  let animationId = 0;
  let lastFrame = 0;
  let elapsed = 0;

  function terrain() {
    const map = document.createElement('canvas');
    map.width = width;
    map.height = height;
    const paint = map.getContext('2d');
    paint.fillStyle = '#25202c';
    paint.fillRect(0, 0, width, height);
    for (let y = 0; y < height; y += 24) {
      for (let x = 0; x < width; x += 28) {
        const path = (x > 200 && x < 312) || (y > 114 && y < 181);
        const offset = (x / 28 * 11 + y / 24 * 3) % 4;
        const swatches = path ? ['#35303b', '#3a333c', '#38313c', '#3d343c'] : ['#28222f', '#2c2633', '#2e2834', '#332936'];
        paint.fillStyle = swatches[offset];
        paint.fillRect(x, y, 27, 23);
        paint.fillStyle = path ? '#443b46' : '#3a2e42';
        paint.fillRect(x + offset * 3 + 2, y + 6 + offset, path ? 13 : 5, 3);
      }
    }
    for (const [x, y] of [[62, 142], [165, 101], [112, 241], [441, 142], [376, 242], [497, 281], [190, 324], [340, 84], [45, 280], [541, 191]]) {
      paint.fillStyle = '#1d1822';
      paint.fillRect(x - 6, y - 3, 30, 10);
      paint.fillStyle = '#514558';
      paint.fillRect(x + 3, y - 23, 14, 24);
      paint.fillStyle = '#716275';
      paint.fillRect(x + 5, y - 24, 10, 5);
      paint.fillStyle = '#403646';
      paint.fillRect(x + 14, y - 18, 5, 18);
      paint.fillRect(x - 1, y, 22, 6);
    }
    for (const [x, y] of [[45, 106], [410, 93], [153, 292], [461, 291]]) {
      paint.fillStyle = '#473140';
      paint.fillRect(x, y - 28, 10, 32);
      paint.fillRect(x - 11, y - 21, 15, 6);
      paint.fillRect(x - 12, y - 29, 5, 14);
      paint.fillRect(x + 8, y - 23, 13, 6);
      paint.fillRect(x + 17, y - 34, 5, 18);
      paint.fillStyle = '#765363';
      paint.fillRect(x, y - 28, 3, 28);
    }
    return map;
  }

  const ground = terrain();

  function rectangle(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function skeleton(enemy) {
    const { x, y } = enemy;
    rectangle(x - 10, y - 2, 20, 5, '#1a1621');
    rectangle(x - 8, y - 29, 15, 13, enemy.flash > 0 ? '#ffab77' : '#beb49b');
    rectangle(x - 5, y - 32, 13, 4, '#e0d3af');
    rectangle(x + 7, y - 27, 3, 13, '#71646b');
    rectangle(x - 6, y - 24, 4, 4, '#3f323b');
    rectangle(x + 2, y - 24, 4, 4, '#3f323b');
    rectangle(x - 5, y - 17, 11, 11, '#948593');
    rectangle(x - 6, y - 3, 4, 5, '#c1b49b');
    rectangle(x + 2, y - 4, 4, 5, '#c1b49b');
    rectangle(x - 10, y - 13, 4, 8, '#9e9290');
    rectangle(x + 7, y - 13, 4, 8, '#9e9290');
  }

  function lanternKeeper() {
    const { x, y } = state;
    const glow = ctx.createRadialGradient(x + 9, y - 8, 2, x + 9, y - 8, 74);
    glow.addColorStop(0, '#eabb664c');
    glow.addColorStop(1, '#dfa95600');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 65, y - 82, 148, 148);
    rectangle(x - 14, y - 1, 28, 6, '#1a131b');
    rectangle(x - 8, y - 9, 7, 10, '#55434a');
    rectangle(x + 1, y - 9, 7, 10, '#403541');
    rectangle(x - 10, y - 20, 22, 12, state.hurt > .45 ? '#b16673' : '#6e3655');
    rectangle(x - 10, y - 32, 20, 15, '#a45c47');
    rectangle(x - 5, y - 35, 19, 5, '#c77c50');
    rectangle(x - 7, y - 27, 13, 10, '#e3af8b');
    rectangle(x + 9, y - 29, 5, 12, '#6d3f4a');
    rectangle(x - 4, y - 24, 3, 3, '#392e3a');
    rectangle(x + 3, y - 24, 3, 3, '#392e3a');
    rectangle(x + 10, y - 13, 11, 12, '#a86641');
    rectangle(x + 12, y - 11, 7, 8, '#ffd985');
    rectangle(x + 13, y - 11, 4, 5, '#fff0ba');
  }

  function draw() {
    ctx.drawImage(ground, 0, 0);
    for (const ember of state.embers) {
      ctx.fillStyle = '#e3a15244';
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, 9, 0, Math.PI * 2);
      ctx.fill();
      rectangle(ember.x - 3, ember.y - 3, 6, 6, '#ffbb69');
    }
    for (const enemy of state.enemies) skeleton(enemy);
    for (const bolt of state.bolts) {
      rectangle(bolt.x - 4, bolt.y - 4, 8, 8, '#fcbc64');
      rectangle(bolt.x - 2, bolt.y - 2, 4, 4, '#fff5c7');
    }
    lanternKeeper();
    if (mode === 'paused') {
      rectangle(0, 0, width, height, '#120f1838');
      rectangle(width / 2 - 13, height / 2 - 19, 9, 38, '#f8d6b1');
      rectangle(width / 2 + 4, height / 2 - 19, 9, 38, '#f8d6b1');
    }
  }

  function shiftPlayer(dx, dy) {
    state.x = Math.max(18, Math.min(width - 18, state.x + dx));
    state.y = Math.max(68, Math.min(height - 12, state.y + dy));
  }

  function pressDirection(direction) {
    if (!keys.has(direction)) {
      const [x, y] = vectors[direction];
      shiftPlayer(x * 5, y * 5);
    }
    keys.add(direction);
  }

  function advance() {
    state.ticks++;
    let dx = 0;
    let dy = 0;
    for (const direction of keys) {
      dx += vectors[direction][0];
      dy += vectors[direction][1];
    }
    if (drag?.target) {
      dx = drag.target.x - state.x;
      dy = drag.target.y - state.y;
    }
    const speed = movementSpeed * step;
    const distance = Math.hypot(dx, dy);
    if (distance > 0) {
      const travel = drag?.target ? Math.min(speed, distance) : speed;
      shiftPlayer(dx / distance * travel, dy / distance * travel);
    }

    if (state.ticks >= state.spawnTicks + 72) {
      const [x, y] = positions[state.nextSpawn % positions.length];
      state.enemies.push(newEnemy(x, y));
      state.nextSpawn++;
      state.spawnTicks = state.ticks;
    }

    state.hurt = Math.max(0, state.hurt - step);
    let target = null;
    let closest = boltRange;
    for (const enemy of state.enemies) {
      const ox = state.x - enemy.x;
      const oy = state.y - enemy.y;
      const separation = Math.hypot(ox, oy);
      if (separation > 0) {
        const chase = Math.min(separation, 49 * step);
        enemy.x += ox / separation * chase;
        enemy.y += oy / separation * chase;
      }
      enemy.flash = Math.max(0, enemy.flash - step);
      if (separation < 13 && !state.hurt) {
        state.hp = Math.max(0, state.hp - 12);
        state.hurt = .64;
      }
      if (separation < closest) {
        closest = separation;
        target = enemy;
      }
    }

    state.volley -= step;
    if (state.volley <= 0) {
      state.volley = volleyInterval;
      if (target) {
        const angle = Math.atan2(target.y - state.y, target.x - state.x);
        state.bolts.push({
          x: state.x, y: state.y, vx: Math.cos(angle) * boltSpeed, vy: Math.sin(angle) * boltSpeed, life: .9,
        });
      }
    }
    for (const bolt of state.bolts) {
      bolt.x += bolt.vx * step;
      bolt.y += bolt.vy * step;
      bolt.life -= step;
      if (bolt.life <= 0) continue;
      const index = state.enemies.findIndex(enemy => Math.hypot(bolt.x - enemy.x, bolt.y - enemy.y) < 11);
      if (index < 0) continue;
      const enemy = state.enemies[index];
      enemy.hp -= boltDamage;
      enemy.flash = .18;
      bolt.life = 0;
      if (enemy.hp <= 0) {
        state.enemies.splice(index, 1);
        state.kills++;
        state.embers.push({ x: enemy.x, y: enemy.y });
      }
    }
    state.bolts = state.bolts.filter(bolt => bolt.life > 0);
  }

  function updateCounters() {
    const seconds = Math.floor(state.ticks * step);
    timeValue.textContent = `00:${String(seconds).padStart(2, '0')}`;
    hpValue.textContent = String(state.hp);
    killValue.textContent = String(state.kills);
  }

  function clearInput() {
    keys.clear();
    drag = null;
  }

  function show() {
    toggle.textContent = mode === 'playing' ? practice.dataset.pause :
      mode === 'paused' ? practice.dataset.continue : practice.dataset.start;
    toggle.hidden = mode === 'done' || mode === 'lost';
    reset.hidden = mode === 'ready' || mode === 'playing';
    completion.hidden = mode !== 'done';
    for (const button of directions) button.disabled = mode !== 'playing';
    const statusKey = mode === 'playing' ? 'active' : mode;
    status.textContent = practice.dataset[statusKey];
    if (mode === 'paused' || mode === 'done' || mode === 'lost') {
      status.textContent += ` ${practice.dataset.time} ${timeValue.textContent} · ${practice.dataset.health} ${state.hp} · ${practice.dataset.kills} ${state.kills}`;
    }
    draw();
  }

  function frame(now) {
    if (mode !== 'playing') return;
    if (lastFrame) elapsed += Math.min(.07, (now - lastFrame) / 1000);
    lastFrame = now;
    while (elapsed >= step && state.hp > 0 && state.ticks < goalSeconds / step) {
      advance();
      elapsed -= step;
    }
    updateCounters();
    if (state.hp <= 0 || state.ticks >= goalSeconds / step) {
      mode = state.hp <= 0 ? 'lost' : 'done';
      clearInput();
      forget();
      const hadGameFocus = practice.contains(document.activeElement);
      show();
      if (hadGameFocus) reset.focus({ preventScroll: true });
      return;
    }
    draw();
    animationId = requestAnimationFrame(frame);
  }

  function play() {
    mode = 'playing';
    lastFrame = 0;
    elapsed = 0;
    show();
    animationId = requestAnimationFrame(frame);
  }

  function pause() {
    if (mode !== 'playing') return;
    cancelAnimationFrame(animationId);
    clearInput();
    mode = 'paused';
    updateCounters();
    try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
    show();
  }

  toggle.addEventListener('click', () => mode === 'playing' ? pause() : play());
  reset.addEventListener('click', () => {
    cancelAnimationFrame(animationId);
    clearInput();
    forget();
    mode = 'ready';
    state = fresh();
    updateCounters();
    show();
    toggle.focus({ preventScroll: true });
  });

  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'playing' || (event.pointerType === 'mouse' && event.button !== 0)) return;
    canvas.setPointerCapture(event.pointerId);
    const bounds = canvas.getBoundingClientRect();
    drag = { id: event.pointerId, bounds, x: event.clientX, y: event.clientY, startX: state.x, startY: state.y };
    canvas.focus({ preventScroll: true });
  });
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    drag.target = {
      x: drag.startX + (event.clientX - drag.x) * width / drag.bounds.width,
      y: drag.startY + (event.clientY - drag.y) * height / drag.bounds.height,
    };
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(event, () => { drag = null; });
  }
  practice.addEventListener('keydown', event => {
    if (mode !== 'playing' || !keyDirections[event.key]) return;
    event.preventDefault();
    pressDirection(keyDirections[event.key]);
  });
  window.addEventListener('keyup', event => {
    if (keyDirections[event.key]) keys.delete(keyDirections[event.key]);
  });
  for (const button of directions) {
    const direction = button.dataset.graveMove;
    button.addEventListener('pointerdown', event => {
      if (mode !== 'playing' || (event.pointerType === 'mouse' && event.button !== 0)) return;
      button.setPointerCapture(event.pointerId);
      pressDirection(direction);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      button.addEventListener(event, () => keys.delete(direction));
    }
    button.addEventListener('keydown', event => {
      if (mode === 'playing' && (event.key === ' ' || event.key === 'Enter')) pressDirection(direction);
    });
    button.addEventListener('keyup', event => {
      if (event.key === ' ' || event.key === 'Enter') keys.delete(direction);
    });
  }
  window.addEventListener('blur', clearInput);
  window.addEventListener('pagehide', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });

  const recordSwitcher = document.querySelector('[data-grave-record-controls]');
  const recordButtons = [...recordSwitcher.querySelectorAll('[data-grave-record]')];
  const figures = [...document.querySelectorAll('[data-grave-figure]')];
  for (const button of recordButtons) {
    button.addEventListener('click', () => {
      for (const stepButton of recordButtons) stepButton.setAttribute('aria-pressed', String(stepButton === button));
      for (const figure of figures) figure.dataset.graveCurrent = String(figure.dataset.graveFigure === button.dataset.graveRecord);
    });
  }
  recordSwitcher.hidden = false;
  recordSwitcher.nextElementSibling.classList.add('grave-frames-switchable');
  practice.querySelector('[data-grave-fallback]').hidden = true;
  for (const element of [canvas, practice.querySelector('[data-grave-hud]'), practice.querySelector('[data-grave-controls]')]) {
    element.hidden = false;
  }
  updateCounters();
  show();
})();
