(() => {
  const box = document.querySelector('[data-paw-box]');
  if (!box) return;

  const board = box.querySelector('[data-paw-board]');
  const buttons = [...board.querySelectorAll('[data-paw-slot]')];
  const status = box.querySelector('[data-paw-status]');
  const completion = box.querySelector('[data-paw-completion]');
  const start = [1, 1, 0, 1];
  const toys = {
    1: { name: box.dataset.bell, src: box.dataset.bellSrc },
    2: { name: box.dataset.plane, src: box.dataset.planeSrc },
  };
  let slots = [...start];
  let selected = -1;
  let mergeSlot = -1;
  let drag = null;
  let suppressPointerClick = false;
  let clickTimer = 0;

  function announce(key, toy = '') {
    status.textContent = box.dataset[key].replace('{toy}', toy);
  }

  function render() {
    for (const [i, button] of buttons.entries()) {
      const level = slots[i];
      const toy = toys[level];
      const label = button.dataset.pawLabel;
      const image = button.querySelector('img');
      const badge = button.querySelector('[data-paw-level]');
      button.setAttribute('aria-pressed', String(selected === i));
      button.setAttribute('aria-label', toy ? `${label}, ${toy.name}, Lv. ${level}` : `${label}, ${box.dataset.empty}`);
      button.dataset.level = String(level);
      button.dataset.merge = String(mergeSlot === i);
      image.hidden = badge.hidden = !toy;
      button.querySelector('[data-paw-empty]').hidden = !!toy;
      if (toy) {
        image.src = toy.src;
        badge.textContent = `Lv. ${level}`;
      }
    }
    completion.hidden = !slots.includes(2);
  }

  function move(from, to) {
    if (from === to || !slots[from] || !Number.isInteger(to) || to < 0 || to >= slots.length) return;
    const first = slots[from];
    const second = slots[to];
    selected = -1;
    mergeSlot = -1;
    if (first === second) {
      slots[from] = 0;
      slots[to] = first + 1;
      announce('merged');
      mergeSlot = to;
    } else {
      slots[from] = second;
      slots[to] = first;
      announce(second ? 'swapped' : 'moved', toys[first].name);
    }
    render();
  }

  function select(i) {
    if (selected === i) {
      selected = -1;
      announce('ready');
    } else if (selected >= 0) {
      move(selected, i);
      return;
    } else if (slots[i]) {
      selected = i;
      announce('selected', toys[slots[i]].name);
    }
    mergeSlot = -1;
    render();
  }

  function nodeAt(x, y) {
    const button = document.elementFromPoint(x, y)?.closest('[data-paw-slot]');
    return buttons.includes(button) ? buttons.indexOf(button) : -1;
  }

  function moveGhost(event) {
    drag.ghost.style.left = `${event.clientX}px`;
    drag.ghost.style.top = `${event.clientY}px`;
  }

  function removeDrag() {
    if (!drag) return;
    buttons[drag.from].removeAttribute('data-drag-source');
    for (const button of buttons) button.removeAttribute('data-drag-target');
    drag.ghost?.remove();
    drag = null;
  }

  for (const [i, button] of buttons.entries()) {
    button.disabled = false;
    button.addEventListener('click', event => {
      if (event.detail > 0 && suppressPointerClick) {
        suppressPointerClick = false;
        window.clearTimeout(clickTimer);
        return;
      }
      select(i);
    });
    button.addEventListener('pointerdown', event => {
      if (drag || !slots[i] || (event.pointerType === 'mouse' && event.button !== 0)) return;
      drag = { pointer: event.pointerId, from: i, x: event.clientX, y: event.clientY, ghost: null };
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (!drag || drag.pointer !== event.pointerId) return;
      if (!drag.ghost) {
        if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
        drag.ghost = document.createElement('img');
        drag.ghost.className = 'paw-drag-ghost';
        drag.ghost.src = toys[slots[drag.from]].src;
        drag.ghost.alt = '';
        drag.ghost.setAttribute('aria-hidden', 'true');
        document.body.append(drag.ghost);
        button.setAttribute('data-drag-source', '');
      }
      moveGhost(event);
      const destination = nodeAt(event.clientX, event.clientY);
      for (const [index, target] of buttons.entries()) {
        target.toggleAttribute('data-drag-target', index === destination && index !== drag.from);
      }
    });
    button.addEventListener('pointerup', event => {
      if (!drag || drag.pointer !== event.pointerId) return;
      const from = drag.from;
      const destination = nodeAt(event.clientX, event.clientY);
      const didDrag = !!drag.ghost;
      removeDrag();
      if (!didDrag) return;
      suppressPointerClick = true;
      window.clearTimeout(clickTimer);
      clickTimer = window.setTimeout(() => { suppressPointerClick = false; }, 80);
      move(from, destination);
    });
    for (const event of ['pointercancel', 'lostpointercapture']) button.addEventListener(event, removeDrag);
  }

  box.querySelector('[data-paw-reset]').addEventListener('click', () => {
    removeDrag();
    selected = mergeSlot = -1;
    slots = [...start];
    announce('ready');
    render();
  });
  box.querySelector('[data-paw-actions]').hidden = false;
  render();
})();
