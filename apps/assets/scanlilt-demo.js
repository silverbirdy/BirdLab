const demo = document.querySelector('.scan-demo');

if (demo) {
  const photo = demo.querySelector('.scan-photo');
  const image = photo.querySelector('img');
  const overlay = photo.querySelector('svg');
  const polygon = overlay.querySelector('polygon');
  const handles = [...demo.querySelectorAll('[data-scan-corner]')];
  const actions = demo.querySelector('.scan-demo-actions');
  const hint = demo.querySelector('[data-scan-hint]');
  const correct = demo.querySelector('[data-scan-correct]');
  const reset = demo.querySelector('[data-scan-reset]');
  const back = demo.querySelector('[data-scan-back]');
  const download = demo.querySelector('[data-scan-download]');
  const status = demo.querySelector('.scan-status');
  const output = demo.querySelector('canvas');
  const width = 560;
  const height = 840;
  const originalCorners = [[39, 84], [508, 75], [542, 781], [21, 784]];
  let corners = originalCorners.slice();
  let resultUrl;

  function drawCorners() {
    polygon.setAttribute('points', corners.map(point => point.join(',')).join(' '));
    handles.forEach((handle, index) => {
      const [x, y] = corners[index];
      handle.style.left = `${x / width * 100}%`;
      handle.style.top = `${y / height * 100}%`;
    });
  }

  function moveCorner(index, x, y) {
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const next = corners.slice();
    next[index] = [clamp(x, 0, width - 1), clamp(y, 0, height - 1)];
    const convex = next.every(([ax, ay], i) => {
      const [bx, by] = next[(i + 1) % 4];
      const [cx, cy] = next[(i + 2) % 4];
      return (bx - ax) * (cy - by) - (by - ay) * (cx - bx) > 3000;
    });
    if (!convex) return;
    corners = next;
    drawCorners();
  }

  handles.forEach((handle, index) => {
    handle.addEventListener('pointerdown', event => handle.setPointerCapture(event.pointerId));
    handle.addEventListener('pointermove', event => {
      if (!handle.hasPointerCapture(event.pointerId)) return;
      const bounds = photo.getBoundingClientRect();
      moveCorner(index, (event.clientX - bounds.left) / bounds.width * width,
        (event.clientY - bounds.top) / bounds.height * height);
    });
    handle.addEventListener('keydown', event => {
      const delta = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key];
      if (!delta) return;
      event.preventDefault();
      const [x, y] = corners[index];
      const step = event.shiftKey ? 12 : 3;
      moveCorner(index, x + delta[0] * step, y + delta[1] * step);
      status.textContent = demo.dataset.moved;
    });
  });

  function straighten() {
    const source = document.createElement('canvas');
    source.width = width;
    source.height = height;
    const input = source.getContext('2d');
    input.drawImage(image, 0, 0, width, height);
    const pixels = input.getImageData(0, 0, width, height).data;
    const context = output.getContext('2d');
    const result = context.createImageData(output.width, output.height);
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;

    // Project the destination rectangle onto the four selected points in the photograph.
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3;
    const dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
    const determinant = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / determinant;
    const h = (dx1 * sy - sx * dy1) / determinant;
    const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3;
    const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
    for (let y = 0; y < output.height; y++) {
      const v = y / (output.height - 1);
      for (let x = 0; x < output.width; x++) {
        const u = x / (output.width - 1);
        const scale = 1 + g * u + h * v;
        const sx = (a * u + b * v + x0) / scale;
        const sy = (d * u + e * v + y0) / scale;
        const sourceIndex = (Math.round(sy) * width + Math.round(sx)) * 4;
        const targetIndex = (y * output.width + x) * 4;
        result.data[targetIndex] = pixels[sourceIndex];
        result.data[targetIndex + 1] = pixels[sourceIndex + 1];
        result.data[targetIndex + 2] = pixels[sourceIndex + 2];
        result.data[targetIndex + 3] = 255;
      }
    }
    context.putImageData(result, 0, 0);
  }

  correct.addEventListener('click', async () => {
    correct.disabled = true;
    try {
      await image.decode();
      straighten();
      const blob = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('PNG encoding failed');
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      resultUrl = URL.createObjectURL(blob);
      download.href = resultUrl;
      photo.hidden = hint.hidden = correct.hidden = reset.hidden = true;
      output.hidden = download.hidden = back.hidden = false;
      status.textContent = demo.dataset.ready;
      download.focus({ preventScroll: true });
    } catch {
      status.textContent = demo.dataset.failure;
    } finally {
      correct.disabled = false;
    }
  });
  back.addEventListener('click', () => {
    output.hidden = download.hidden = back.hidden = true;
    photo.hidden = hint.hidden = correct.hidden = reset.hidden = false;
    status.textContent = '';
    correct.focus({ preventScroll: true });
  });
  reset.addEventListener('click', () => {
    corners = originalCorners.slice();
    drawCorners();
    status.textContent = '';
  });

  drawCorners();
  overlay.hidden = handles[0].parentElement.hidden = hint.hidden = actions.hidden = false;
}
