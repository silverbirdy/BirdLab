const practice = document.querySelector('[data-snow-practice]');

if (practice) {
  const canvas = practice.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const board = practice.querySelector('[data-snow-board]');
  const status = practice.querySelector('[data-snow-status]');
  const finish = practice.querySelector('[data-snow-finish]');
  const controls = practice.querySelector('[data-snow-controls]');
  const fallback = practice.querySelector('[data-snow-fallback]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const origin = {x:320, y:311};
  const rivals = [{x:235, y:150, coat:'#b29fed'}, {x:452, y:185, coat:'#72a8b8'}];
  const offsets = {left:[-40,0], up:[0,-40], down:[0,40], right:[40,0]};
  let player, safe, hit, shot, pointer, frame;

  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function square(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function block(x, y, w, h, colors) {
    square(x, y, w, h, colors[0]);
    ctx.fillStyle = colors[1];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 6, y - 5);
    ctx.lineTo(x + w + 6, y - 5);
    ctx.lineTo(x + w, y);
    ctx.fill();
    ctx.fillStyle = colors[2];
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    ctx.lineTo(x + w + 6, y - 5);
    ctx.lineTo(x + w + 6, y + h - 5);
    ctx.lineTo(x + w, y + h);
    ctx.fill();
  }

  function oval(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function character({x, y, coat}, rabbit) {
    const fur = ['#e4edf8','#fff','#97aecb'];
    const jacket = rabbit ? ['#ed7d3f','#ffb877','#9d4831'] : [coat,'#b9d7e8','#474e82'];
    oval(x + 1, y + 2, 23, 8, '#08172c9e');
    block(x - 15, y - 8, 12, 9, fur);
    block(x + 5, y - 8, 12, 9, fur);
    block(x - 16, y - 28, 33, 23, jacket);
    block(x - 22, y - 24, 8, 13, fur);
    block(x + 17, y - 24, 8, 13, fur);
    block(x - 16, y - 52, 33, 24, fur);
    block(x - 17, y - 57, 35, 9, jacket);
    if (rabbit) {
      block(x - 12, y - 76, 8, 21, fur);
      block(x + 7, y - 77, 8, 21, fur);
      square(x - 10, y - 73, 3, 15, '#e99eae');
      square(x + 9, y - 74, 3, 15, '#e99eae');
    }
    square(x - 9, y - 43, 4, 6, '#18243d');
    square(x + 8, y - 43, 4, 6, '#18243d');
    square(x - 1, y - 37, 5, 4, '#d8789b');
  }

  function paint(now = 0) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!safe) {
      oval(origin.x, origin.y, 69, 43, '#a8244780');
      ctx.strokeStyle = '#ff9d9f';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    for (const rival of rivals) {
      if (rival !== hit) character(rival, false);
    }
    character(player, true);
    if (shot) {
      const progress = clamp((now - shot.start) / 360, 0, 1);
      const x = shot.from.x + (shot.to.x - shot.from.x) * progress;
      const y = shot.from.y - 30 + (shot.to.y - shot.from.y + 2) * progress;
      block(x - 6, y - 6, 12, 12, ['#e0f7ff','#fff','#8dcff6']);
    }
  }

  function updateStatus() {
    status.textContent = safe && hit ? practice.dataset.hit
      : hit ? practice.dataset.ready
      : safe ? practice.dataset.clear
      : practice.dataset.wait;
    finish.hidden = !(safe && hit);
  }

  function fly(now) {
    if (now - shot.start < 360) {
      paint(now);
      frame = requestAnimationFrame(fly);
      return;
    }
    hit = shot.to;
    shot = null;
    frame = null;
    paint();
    updateStatus();
  }

  function move(x, y) {
    player.x = clamp(x, 35, canvas.width - 40);
    player.y = clamp(y, 92, canvas.height - 19);
    safe = safe || Math.hypot((player.x - origin.x) / 69, (player.y - origin.y) / 43) > 1;
    if (!hit && !shot) {
      const nearest = rivals.reduce((a, b) => distance(player, a) < distance(player, b) ? a : b);
      if (distance(player, nearest) <= 135) {
        if (reducedMotion.matches) hit = nearest;
        else {
          shot = {from:{...player}, to:nearest, start:performance.now()};
          frame = requestAnimationFrame(fly);
        }
      }
    }
    paint(performance.now());
    updateStatus();
  }

  function step(direction) {
    const [dx, dy] = offsets[direction];
    move(player.x + dx, player.y + dy);
  }

  function reset() {
    if (frame !== null) cancelAnimationFrame(frame);
    player = {...origin};
    safe = false;
    hit = null;
    shot = null;
    pointer = null;
    frame = null;
    paint();
    updateStatus();
  }

  if (ctx) {
    practice.querySelectorAll('[data-snow-direction]').forEach(button => {
      button.addEventListener('click', () => step(button.dataset.snowDirection));
    });
    practice.querySelector('[data-snow-reset]').addEventListener('click', () => {
      reset();
      canvas.focus();
    });
    canvas.addEventListener('keydown', event => {
      const direction = event.key.startsWith('Arrow') && event.key.slice(5).toLowerCase();
      if (direction && direction in offsets) {
        event.preventDefault();
        step(direction);
      }
    });
    canvas.addEventListener('pointerdown', event => {
      if (pointer || event.button !== 0) return;
      pointer = {id:event.pointerId, x:event.clientX, y:event.clientY, player:{...player}};
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove', event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      const bounds = canvas.getBoundingClientRect();
      move(pointer.player.x + (event.clientX - pointer.x) * canvas.width / bounds.width,
           pointer.player.y + (event.clientY - pointer.y) * canvas.height / bounds.height);
    });
    canvas.addEventListener('lostpointercapture', () => { pointer = null; });

    reset();
    fallback.hidden = true;
    canvas.hidden = false;
    controls.hidden = false;
    board.classList.add('is-active');
  }
}
