(() => {
  const studio = document.querySelector('[data-sketchnest]');
  if (!studio) return;

  const part = key => studio.querySelector('[data-sketchnest-' + key + ']');
  const canvas = part('canvas');
  const display = canvas.getContext('2d', { willReadFrequently: true });
  if (!display) return;
  const ink = document.createElement('canvas');
  ink.width = canvas.width;
  ink.height = canvas.height;
  const brush = ink.getContext('2d');
  if (!brush) return;
  const toggles = [...studio.querySelectorAll('[data-sketchnest-layer]')];
  const sourceOrder = ['paper', 'flowers', 'vase'];
  const images = new Map();
  const visible = new Set(sourceOrder);
  const format = part('format');
  const message = part('message');
  const drawButton = part('ink');
  const clearButton = part('clear-ink');
  const save = part('save');
  let drawing = false;
  let pointer = null;
  let hasInk = false;
  let previousPoint = null;
  let frame = 0;

  function composite() {
    frame = 0;
    display.clearRect(0, 0, canvas.width, canvas.height);
    for (const name of sourceOrder) {
      if (visible.has(name)) display.drawImage(images.get(name), 0, 0, canvas.width, canvas.height);
    }
    if (hasInk) display.drawImage(ink, 0, 0);
  }

  function requestComposite() {
    if (!frame) frame = requestAnimationFrame(composite);
  }

  function updateLayers() {
    for (const toggle of toggles) {
      const on = visible.has(toggle.dataset.sketchnestLayer);
      toggle.setAttribute('aria-pressed', String(on));
      toggle.querySelector('[data-sketchnest-layer-state]').textContent = on ? studio.dataset.on : studio.dataset.off;
    }
    format.textContent = visible.has('paper') ? studio.dataset.solid : studio.dataset.clear;
    clearButton.hidden = !hasInk;
    requestComposite();
  }

  function setDrawing(active) {
    drawing = active;
    canvas.dataset.painting = String(active);
    drawButton.setAttribute('aria-pressed', String(active));
    if (!active) endStroke();
  }

  function canvasPoint(event) {
    const bounds = canvas.getBoundingClientRect();
    return [
      (event.clientX - bounds.left) / bounds.width * canvas.width,
      (event.clientY - bounds.top) / bounds.height * canvas.height,
    ];
  }

  function strokeTo(point) {
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    brush.strokeStyle = '#301b27';
    brush.fillStyle = '#301b27';
    brush.lineWidth = 5;
    brush.beginPath();
    if (previousPoint) {
      brush.moveTo(previousPoint[0], previousPoint[1]);
      brush.lineTo(point[0], point[1]);
      brush.stroke();
    } else {
      brush.arc(point[0], point[1], 2.5, 0, Math.PI * 2);
      brush.fill();
    }
    previousPoint = point;
    hasInk = true;
    clearButton.hidden = false;
    requestComposite();
  }

  function endStroke() {
    const ended = pointer;
    pointer = null;
    previousPoint = null;
    if (ended !== null && canvas.hasPointerCapture(ended)) canvas.releasePointerCapture(ended);
  }

  function clearInk() {
    endStroke();
    brush.clearRect(0, 0, ink.width, ink.height);
    hasInk = false;
    clearButton.hidden = true;
    requestComposite();
  }

  function download() {
    save.disabled = true;
    message.textContent = '';
    if (frame) cancelAnimationFrame(frame);
    composite();
    canvas.toBlob(blob => {
      save.disabled = false;
      if (!blob) {
        message.textContent = studio.dataset.downloadError;
        return;
      }
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.download = 'sketchnest-poppy-study.png';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10000);
      message.textContent = studio.dataset.downloaded;
    }, 'image/png');
  }

  function bindStudio() {
    for (const toggle of toggles) {
      toggle.addEventListener('click', () => {
        const layer = toggle.dataset.sketchnestLayer;
        if (!visible.delete(layer)) visible.add(layer);
        message.textContent = '';
        updateLayers();
      });
    }
    drawButton.addEventListener('click', () => {
      setDrawing(!drawing);
      message.textContent = drawing ? studio.dataset.painting : '';
    });
    clearButton.addEventListener('click', () => {
      clearInk();
      message.textContent = studio.dataset.inkCleared;
      drawButton.focus();
    });
    part('reset').addEventListener('click', () => {
      setDrawing(false);
      clearInk();
      sourceOrder.forEach(name => visible.add(name));
      updateLayers();
      message.textContent = studio.dataset.restored;
    });
    canvas.addEventListener('pointerdown', event => {
      if (!drawing || pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      canvas.setPointerCapture(pointer);
      strokeTo(canvasPoint(event));
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId === pointer) strokeTo(canvasPoint(event));
    });
    canvas.addEventListener('pointerup', event => {
      if (event.pointerId !== pointer) return;
      strokeTo(canvasPoint(event));
      endStroke();
    });
    canvas.addEventListener('pointercancel', event => {
      if (event.pointerId === pointer) endStroke();
    });
    canvas.addEventListener('lostpointercapture', event => {
      if (event.pointerId === pointer) endStroke();
    });
    save.addEventListener('click', download);

    composite();
    canvas.hidden = false;
    part('preview').hidden = true;
    part('fallback').hidden = true;
    for (const key of ['controls', 'ink-controls', 'controls-help', 'save', 'reset']) part(key).hidden = false;
  }

  Promise.all(toggles.map(async toggle => {
    const image = toggle.querySelector('img');
    await image.decode();
    images.set(toggle.dataset.sketchnestLayer, image);
  })).then(bindStudio).catch(() => { message.textContent = studio.dataset.downloadError; });
})();
