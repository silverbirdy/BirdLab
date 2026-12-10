(() => {
  const practice = document.querySelector('[data-pago-demo]');
  if (!practice) return;

  const board = practice.querySelector('[data-pago-board]');
  const tiles = practice.querySelector('[data-pago-tiles]');
  const mole = practice.querySelector('[data-pago-mole]');
  const fallingRock = practice.querySelector('[data-pago-rock]');
  const status = practice.querySelector('[data-pago-status]');
  const depth = practice.querySelector('[data-pago-depth]');
  const energy = practice.querySelector('[data-pago-stamina]');
  const result = practice.querySelector('[data-pago-result]');
  const reset = practice.querySelector('[data-pago-reset]');
  const buttons = [...practice.querySelectorAll('[data-pago-direction]')];
  const layout = ['##.r#', '#sss#', '#ss.#', '#psp#', '#sss#', '#...#', '#sss#', '#####'];
  const visibleTiles = { '#': 'wall', s: 'soil', r: 'rock', p: 'potato', '.': 'space' };
  const key = { ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right' };
  const startDepth = 13;
  const targetRow = 6;
  const maxStamina = 100;
  const number = new Intl.NumberFormat(practice.dataset.locale, { maximumFractionDigits: 2 });
  const cells = [];
  let grid;
  let rock;
  let x;
  let row;
  let stamina;
  let done;
  let queuedFall = 0;
  let frame = 0;
  let pointer = null;

  function say(message, gain) {
    status.textContent = practice.dataset[message].replace('{gain}', number.format(gain || 0));
  }

  for (const char of layout.join('')) {
    const cell = document.createElement('span');
    cell.className = 'pago-tile';
    cell.dataset.type = visibleTiles[char];
    tiles.append(cell);
    cells.push(cell);
  }

  function tile(column, y) {
    return grid[y]?.[column] || '#';
  }

  function open(column, y) {
    const contents = tile(column, y);
    return contents === '.' || contents === 'p';
  }

  function paintPosition(piece, column, y) {
    piece.style.setProperty('--pago-column', column);
    piece.style.setProperty('--pago-row', y);
  }

  function render() {
    let i = 0;
    for (const [y, line] of grid.entries()) {
      for (const [column, value] of line.entries()) {
        const cell = cells[i++];
        cell.dataset.type = visibleTiles[value];
        cell.toggleAttribute('data-unstable', rock?.mode === 'wobble' && rock.x === column && rock.y === y);
      }
    }
    paintPosition(mole, x, row);
    if (rock?.mode === 'falling') {
      paintPosition(fallingRock, rock.x, rock.position);
      fallingRock.hidden = false;
    } else {
      fallingRock.hidden = true;
    }
    depth.textContent = `${startDepth + row} m`;
    energy.textContent = `${number.format(stamina)} / ${maxStamina}`;
    board.setAttribute('aria-label', `${practice.dataset.depthlabel} ${depth.textContent} · ${practice.dataset.staminalabel} ${energy.textContent}`);
    for (const button of buttons) button.disabled = done;
    result.hidden = !done;
  }

  function end(message) {
    const hasGameFocus = board.contains(document.activeElement) || buttons.includes(document.activeElement);
    done = true;
    window.clearTimeout(queuedFall);
    cancelAnimationFrame(frame);
    say(message);
    render();
    if (hasGameFocus) result.querySelector('.pago-install').focus({ preventScroll: true });
  }

  function drawRock(now) {
    if (done || rock?.mode !== 'falling') return;
    const dt = Math.min(.05, (now - rock.time) / 1000);
    rock.time = now;
    rock.speed = Math.min(17, rock.speed + 40 * dt);
    const next = Math.min(rock.landing, rock.position + rock.speed * dt);
    if (rock.x === x && rock.position < row && next + 1 > row + .3) {
      rock.position = next;
      end('rockhit');
      return;
    }
    for (let crossed = Math.floor(rock.position) + 1; crossed <= Math.floor(next); crossed++) {
      if (tile(rock.x, crossed) === 'p') grid[crossed][rock.x] = '.';
    }
    rock.position = next;
    if (next >= rock.landing) {
      rock.y = rock.landing;
      grid[rock.y][rock.x] = 'r';
      rock.mode = 'rest';
      say('rockland');
    }
    render();
    if (rock.mode === 'falling') frame = requestAnimationFrame(drawRock);
  }

  function markRock() {
    if (!rock || rock.mode !== 'rest' || !open(rock.x, rock.y + 1)) return;
    rock.mode = 'wobble';
    say('warn');
    queuedFall = window.setTimeout(() => {
      if (done || rock?.mode !== 'wobble') return;
      rock.landing = rock.y;
      while (open(rock.x, rock.landing + 1)) rock.landing++;
      rock.mode = 'falling';
      rock.position = rock.y;
      rock.speed = 3;
      rock.time = performance.now();
      grid[rock.y][rock.x] = '.';
      frame = requestAnimationFrame(drawRock);
    }, 650);
  }

  function eat() {
    if (tile(x, row) !== 'p') return false;
    grid[row][x] = '.';
    const previous = stamina;
    stamina = Math.min(maxStamina, stamina + 30);
    say('snack', stamina - previous);
    return true;
  }

  function gravity() {
    const initialRow = row;
    let foundFood = eat();
    while (open(x, row + 1)) {
      row++;
      foundFood = eat() || foundFood;
    }
    if (row !== initialRow && !foundFood) say('fall');
  }

  function dig(direction) {
    if (done) return;
    if (mole.dataset.stance === 'down') mole.dataset.stance = '';
    const horizontal = direction === 'down' ? 0 : direction === 'left' ? -1 : 1;
    const nx = x + horizontal;
    const ny = row + (horizontal ? 0 : 1);
    const kind = tile(nx, ny);
    if (kind === '#' || (rock?.mode === 'falling' && nx === rock.x && Math.abs(rock.position - ny) < 1)) {
      say(kind === '#' ? 'wall' : 'warn');
      return;
    }

    if (!open(nx, ny)) {
      stamina -= .5;
      say(kind === 'r' ? 'rockchip' : 'dig');
      mole.dataset.stance = direction === 'down' ? 'down' : '';
      if (kind === 'r') {
        rock.health -= 1;
        if (rock.health > 0) {
          if (stamina <= 0) { stamina = 0; end('tired'); } else render();
          return;
        }
        window.clearTimeout(queuedFall);
        rock = null;
      }
      grid[ny][nx] = '.';
    }

    if (horizontal) {
      x = nx;
      stamina -= .25;
      say('side');
    }
    if (stamina <= 0) { stamina = 0; end('tired'); return; }
    gravity();
    if (row >= targetRow) { end('goal'); return; }
    markRock();
    render();
  }

  function start() {
    window.clearTimeout(queuedFall);
    cancelAnimationFrame(frame);
    pointer = null;
    grid = layout.map(line => [...line]);
    rock = { x: 3, y: 0, health: 6 * (1 + startDepth / 100 * .08), mode: 'rest' };
    x = 2;
    row = 0;
    stamina = 78;
    done = false;
    mole.dataset.stance = '';
    say('ready');
    render();
  }

  for (const button of buttons) button.addEventListener('click', () => dig(button.dataset.pagoDirection));
  practice.addEventListener('keydown', event => {
    const direction = key[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || done) return;
    event.preventDefault();
    dig(direction);
  });
  board.addEventListener('pointerdown', event => {
    if (done || pointer || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    board.setPointerCapture(event.pointerId);
    board.focus({ preventScroll: true });
  });
  board.addEventListener('pointerup', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 17) return;
    if (Math.abs(dx) > Math.abs(dy)) dig(dx < 0 ? 'left' : 'right');
    else if (dy > 0) dig('down');
  });
  for (const event of ['pointercancel', 'lostpointercapture']) board.addEventListener(event, () => { pointer = null; });
  reset.addEventListener('click', start);

  practice.querySelector('[data-pago-fallback]').hidden = true;
  practice.querySelector('[data-pago-controls]').hidden = false;
  mole.hidden = reset.hidden = false;
  start();
})();
