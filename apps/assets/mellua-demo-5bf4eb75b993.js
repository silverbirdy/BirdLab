(() => {
  const editor = document.querySelector('[data-mellua]');
  if (!editor) return;

  const part = name => editor.querySelector('[data-mellua-' + name + ']');
  const photo = part('photo');
  const comparison = part('compare');
  const before = part('before');
  const after = part('after');
  const canvas = part('canvas');
  const widthSlider = part('width');
  const lengthSlider = part('length');
  const widthValue = part('width-value');
  const lengthValue = part('length-value');
  const guide = part('guide');
  const result = part('result');
  const save = part('save');
  const downloadStatus = part('download-status');
  const context = canvas.getContext('2d');
  const referenceWidth = Number(widthSlider.value);
  const referenceLength = Number(lengthSlider.value);

  function moveDivider() {
    const original = Number(comparison.value);
    photo.style.setProperty('--mellua-split', original + '%');
    photo.dataset.edge = original === 0 ? 'start' : original === 100 ? 'end' : 'middle';
    comparison.setAttribute('aria-valuetext', editor.dataset.comparePattern
      .replace('{value}', original)
      .replace('{after}', 100 - original));
  }

  comparison.hidden = false;
  editor.querySelector('.mellua-compare-help').hidden = false;
  comparison.addEventListener('input', moveDivider);
  moveDivider();
  if (!context) return;

  // Nora is opaque. The Android renderer's RGBA sampler reduces to bilinear RGB for this fixture.
  // The position, radii and inverse warp match PortraitRenderer.BodyRegion in the recorded Nora run.
  function warp(source, target, width, length) {
    const pixels = source.data;
    const out = target.data;
    const w = source.width;
    const h = source.height;
    const cx = w * 0.5;
    const cy = h * 0.6;
    const rx = w * 0.27;
    const ry = h * 0.32;
    out.set(pixels);
    if (!width && !length) return;

    for (let y = Math.ceil(cy - ry); y < cy + ry; y += 1) {
      const dy = y - cy;
      const normalizedY = dy / ry;
      for (let x = Math.ceil(cx - rx); x < cx + rx; x += 1) {
        const dx = x - cx;
        const normalizedX = dx / rx;
        const inside = 1 - normalizedX ** 2 - normalizedY ** 2;
        if (inside <= 0) continue;
        const weight = inside ** 2;
        const sx = x - width * 0.005 * dx * weight;
        const sy = y - length * 0.005 * dy * weight;
        const x0 = Math.floor(sx);
        const y0 = Math.floor(sy);
        const tx = sx - x0;
        const ty = sy - y0;
        const tl = (y0 * w + x0) * 4;
        const bl = tl + w * 4;
        const output = (y * w + x) * 4;
        for (let channel = 0; channel < 3; channel += 1) {
          const top = pixels[tl + channel] * (1 - tx) + pixels[tl + 4 + channel] * tx;
          const bottom = pixels[bl + channel] * (1 - tx) + pixels[bl + 4 + channel] * tx;
          out[output + channel] = Math.round(top * (1 - ty) + bottom * ty);
        }
      }
    }
  }

  function sampleImage(image, width, height) {
    const stage = document.createElement('canvas');
    stage.width = width;
    stage.height = height;
    const surface = stage.getContext('2d', { willReadFrequently: true });
    surface.drawImage(image, 0, 0, width, height);
    return surface.getImageData(0, 0, width, height);
  }

  function setResult(message) {
    if (result.textContent.trim() !== message) result.textContent = message;
  }

  function formatAmount(amount) {
    if (amount > 0) return '+' + amount;
    if (amount < 0) return '−' + Math.abs(amount);
    return '0';
  }

  let preview;
  let destination;
  let pendingRender = 0;
  function updatePreview() {
    pendingRender = 0;
    const width = Number(widthSlider.value);
    const length = Number(lengthSlider.value);
    if (width === referenceWidth && length === referenceLength) {
      canvas.hidden = true;
      after.hidden = false;
      setResult(editor.dataset.reference);
      return;
    }
    warp(preview, destination, width, length);
    context.putImageData(destination, 0, 0);
    canvas.hidden = false;
    after.hidden = true;
    setResult(width || length ? editor.dataset.custom : editor.dataset.neutral);
  }

  function updateEdits() {
    widthValue.value = formatAmount(Number(widthSlider.value));
    lengthValue.value = formatAmount(Number(lengthSlider.value));
    downloadStatus.hidden = true;
    if (!pendingRender) pendingRender = requestAnimationFrame(updatePreview);
  }

  function setEdits(width, length) {
    widthSlider.value = width;
    lengthSlider.value = length;
    updateEdits();
  }

  function showGuide() {
    const visible = guide.getAttribute('aria-pressed') !== 'true';
    guide.setAttribute('aria-pressed', String(visible));
    part('oval').hidden = !visible;
  }

  function loadOriginal() {
    const original = new Image();
    original.src = editor.dataset.original;
    return original.decode().then(() => original);
  }

  let original;
  let editRevision = 0;
  async function saveEdit() {
    const width = Number(widthSlider.value);
    const length = Number(lengthSlider.value);
    const revision = editRevision;
    save.disabled = true;
    downloadStatus.textContent = editor.dataset.saving;
    downloadStatus.hidden = false;
    try {
      original = original || await loadOriginal();
      const source = sampleImage(original, original.naturalWidth, original.naturalHeight);
      const output = document.createElement('canvas');
      output.width = source.width;
      output.height = source.height;
      const surface = output.getContext('2d');
      const pixels = surface.createImageData(source.width, source.height);
      warp(source, pixels, width, length);
      surface.putImageData(pixels, 0, 0);
      const blob = await new Promise((resolve, reject) => {
        output.toBlob(file => file ? resolve(file) : reject(new Error('PNG export failed')), 'image/png');
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'mellua-nora-edit.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      if (revision === editRevision) {
        downloadStatus.textContent = editor.dataset.saved;
        downloadStatus.hidden = false;
      }
    } catch {
      downloadStatus.textContent = editor.dataset.error;
      downloadStatus.hidden = false;
    } finally {
      save.disabled = false;
    }
  }

  before.decode().then(() => {
    preview = sampleImage(before, canvas.width, canvas.height);
    destination = context.createImageData(canvas.width, canvas.height);
    const update = () => {
      editRevision += 1;
      updateEdits();
    };
    for (const slider of [widthSlider, lengthSlider]) slider.addEventListener('input', update);
    guide.addEventListener('click', showGuide);
    part('neutral').addEventListener('click', () => {
      editRevision += 1;
      setEdits(0, 0);
    });
    part('reference').addEventListener('click', () => {
      editRevision += 1;
      setEdits(referenceWidth, referenceLength);
    });
    save.addEventListener('click', saveEdit);
    save.hidden = false;
    editor.querySelectorAll('[data-mellua-interactive]').forEach(control => { control.hidden = false; });
  }).catch(() => setResult(editor.dataset.error));
})();
