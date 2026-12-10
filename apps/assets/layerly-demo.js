const workbench = document.querySelector('.layerly-workbench');

if (workbench) {
  const canvas = workbench.querySelector('canvas');
  const context = canvas.getContext('2d');
  const photo = new Image();
  const captionInput = workbench.querySelector('#layerly-caption');
  const visibility = workbench.querySelector('[data-layerly-visible]');
  const original = workbench.querySelector('[data-layerly-original]');
  const view = workbench.querySelector('[data-layerly-view]');
  const pngButton = workbench.querySelector('[data-layerly-png]');
  const projectButton = workbench.querySelector('[data-layerly-project]');
  const feedback = workbench.querySelector('.layerly-feedback');
  let showOriginal = false;

  function edit() {
    const text = captionInput.value.trim();
    const fillColor = '#221713';
    const x = 56;
    const y = 47;
    const maxWidth = canvas.width - x * 2;
    context.font = '55px Arial, sans-serif';
    const width = context.measureText(text).width;
    const size = width > maxWidth ? Math.floor(55 * maxWidth / width) : 55;
    return {text, visible:visibility.checked && Boolean(text), fillColor, size, x, y};
  }

  function render() {
    const layer = edit();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    if (layer.visible && !showOriginal) {
      context.font = `${layer.size}px Arial, sans-serif`;
      context.textBaseline = 'top';
      context.fillStyle = layer.fillColor;
      context.fillText(layer.text, layer.x, layer.y);
    }
    canvas.setAttribute('aria-label', layer.visible && !showOriginal
      ? `${workbench.dataset.photoLabel}: ${layer.text}`
      : workbench.dataset.photoLabel);
    original.setAttribute('aria-pressed', String(showOriginal));
    original.disabled = !layer.visible;
    view.textContent = showOriginal ? workbench.dataset.original : workbench.dataset.edited;
  }

  function save(file, filename) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(file);
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }

  function renderEdit() {
    showOriginal = false;
    render();
  }

  photo.addEventListener('load', () => {
    render();
    canvas.hidden = false;
    workbench.querySelector('[data-layerly-static]').hidden = true;
    workbench.querySelector('.layerly-edit').hidden = false;
  });
  if (context) photo.src = workbench.dataset.source;

  captionInput.addEventListener('input', renderEdit);
  visibility.addEventListener('change', renderEdit);
  original.addEventListener('click', () => {
    showOriginal = !showOriginal;
    render();
  });
  pngButton.addEventListener('click', () => {
    canvas.toBlob(file => {
      if (!file) {
        feedback.textContent = workbench.dataset.error;
        return;
      }
      save(file, 'layerly-still-life.png');
      feedback.textContent = workbench.dataset.pngReady;
    }, 'image/png');
  });
  projectButton.addEventListener('click', async () => {
    const changes = edit();
    projectButton.disabled = true;
    try {
      const response = await fetch(workbench.dataset.project);
      if (!response.ok) throw Error('Project template not available');
      const project = await response.json();
      const textLayer = project.layers.find(layer => layer.type === 'text');
      textLayer.visible = changes.visible;
      textLayer.data = [[{text:changes.text, meta:{
        fill_color:changes.fillColor, size:changes.size, family:'Arial'
      }}]];
      save(new Blob([JSON.stringify(project)], {type:'application/json'}), 'layerly-still-life.json');
      feedback.textContent = workbench.dataset.projectReady;
    } catch {
      feedback.textContent = workbench.dataset.error;
    } finally {
      projectButton.disabled = false;
    }
  });
}
