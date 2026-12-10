const compare = document.querySelector('[data-compare]');
const track = compare?.querySelector('input');
const scene = compare?.querySelector('.pretty-pair');
if (track && scene) {
  const control = track.closest('label');
  const zoom = compare.querySelector('.pretty-zoom');
  control.hidden = false;
  zoom.hidden = false;
  track.addEventListener('input', () => {
    scene.style.setProperty('--pretty-split', track.value + '%');
  });
  zoom.addEventListener('click', () => {
    const enlarged = scene.classList.toggle('pretty-pair-zoomed');
    zoom.setAttribute('aria-pressed', String(enlarged));
  });
}

const tone = document.querySelector('[data-pretty-adjust]');
const preview = document.querySelector('[data-pretty-preview]');
const context = preview?.getContext('2d');

if (tone && context) {
  const original = compare.querySelector('[data-pretty-original]');
  const preset = scene.querySelector('img.pretty-result');
  const sliders = [...tone.querySelectorAll('[data-pretty-value]')];
  const status = tone.querySelector('[data-pretty-status]');
  const save = tone.querySelector('[data-pretty-save]');
  let previewPixels;
  let renderFrame;
  let fullImage;

  function amounts() {
    return sliders.map(slider => Number(slider.value));
  }

  // These coefficients are the three global tone controls in Pretty's renderer.
  function applyTone(pixels, target, [brightness, contrast, saturation]) {
    const offset = brightness * (0.18 / 100) * 255;
    const contrastScale = 1 + contrast * (0.45 / 100);
    const saturationScale = 1 + saturation * (0.70 / 100);
    const output = target.createImageData(pixels.width, pixels.height);
    for (let index = 0; index < pixels.data.length; index += 4) {
      const red = (pixels.data[index] + offset - 127.5) * contrastScale + 127.5;
      const green = (pixels.data[index + 1] + offset - 127.5) * contrastScale + 127.5;
      const blue = (pixels.data[index + 2] + offset - 127.5) * contrastScale + 127.5;
      const light = red * 0.2126 + green * 0.7152 + blue * 0.0722;
      output.data[index] = light + (red - light) * saturationScale;
      output.data[index + 1] = light + (green - light) * saturationScale;
      output.data[index + 2] = light + (blue - light) * saturationScale;
      output.data[index + 3] = pixels.data[index + 3];
    }
    target.putImageData(output, 0, 0);
  }

  function updateLabels() {
    sliders.forEach(slider => {
      const value = Number(slider.value);
      slider.closest('label').querySelector('output').textContent = value > 0 ? '+' + value : String(value);
    });
  }

  sliders.forEach(slider => slider.addEventListener('input', () => {
    updateLabels();
    status.textContent = '';
    cancelAnimationFrame(renderFrame);
    renderFrame = requestAnimationFrame(() => {
      applyTone(previewPixels, context, amounts());
      preset.hidden = true;
      preview.hidden = false;
    });
  }));

  tone.querySelector('[data-pretty-reset]').addEventListener('click', () => {
    cancelAnimationFrame(renderFrame);
    sliders.forEach(slider => { slider.value = slider.defaultValue; });
    updateLabels();
    preview.hidden = true;
    preset.hidden = false;
    status.textContent = '';
  });

  save.addEventListener('click', async () => {
    const adjustments = amounts();
    save.disabled = true;
    status.textContent = '';
    try {
      if (!fullImage) {
        fullImage = new Image();
        fullImage.src = tone.dataset.original;
      }
      await fullImage.decode();
      const output = document.createElement('canvas');
      output.width = fullImage.naturalWidth;
      output.height = fullImage.naturalHeight;
      const outputContext = output.getContext('2d');
      outputContext.drawImage(fullImage, 0, 0);
      applyTone(outputContext.getImageData(0, 0, output.width, output.height), outputContext, adjustments);
      const file = await new Promise(resolve => output.toBlob(resolve, 'image/jpeg', 0.93));
      if (!file) throw new Error('JPEG encoding failed');
      const href = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = href;
      link.download = 'pretty-portrait-tone.jpg';
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      status.textContent = tone.dataset.saved;
    } catch {
      fullImage = null;
      status.textContent = tone.dataset.error;
    } finally {
      save.disabled = false;
    }
  });

  original.decode().then(() => {
    context.drawImage(original, 0, 0, preview.width, preview.height);
    previewPixels = context.getImageData(0, 0, preview.width, preview.height);
    tone.hidden = false;
    document.querySelector('[data-pretty-jump]').hidden = false;
  }).catch(() => {
    // Keep the preset comparison visible when the live preview cannot initialize.
  });
}
