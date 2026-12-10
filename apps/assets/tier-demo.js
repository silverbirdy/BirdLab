const tierDemo = document.querySelector('.tier-demo');

if (tierDemo) {
  const rows = Array.from(tierDemo.querySelectorAll('[data-tier-row]'));
  const photos = tierDemo.querySelectorAll('.tier-photo');
  const moves = tierDemo.querySelectorAll('[data-tier-move]');
  const status = tierDemo.querySelector('output');
  const download = tierDemo.querySelector('[data-tier-download]');
  const exampleImage = document.querySelector('[data-tier-result-image]');
  const exampleDownload = document.querySelector('[data-tier-result-download]');
  let selected = tierDemo.querySelector('.tier-photo[aria-pressed="true"]');
  let draggedPhoto = null;
  let dragTarget = null;
  let latestResult = null;
  let displayedResult = null;

  function report(template, photo, rank) {
    status.textContent = template.replace('{photo}', () => photo.getAttribute('aria-label'))
      .replace('{rank}', () => rank);
  }

  function selectPhoto(photo) {
    selected.setAttribute('aria-pressed', 'false');
    selected = photo;
    selected.setAttribute('aria-pressed', 'true');
    report(tierDemo.dataset.selectedMessage, selected, '');
  }

  function movePhoto(photo, row) {
    if (photo.parentNode !== row) {
      row.append(photo);
      refreshExample();
    }
    report(tierDemo.dataset.movedMessage, photo, row.dataset.tierRow);
  }

  function setDragTarget(target) {
    dragTarget?.classList.remove('tier-drop-active');
    dragTarget = target;
    dragTarget?.classList.add('tier-drop-active');
  }

  for (const photo of photos) {
    photo.disabled = false;
    photo.draggable = true;
    photo.addEventListener('click', () => selectPhoto(photo));
    photo.addEventListener('dragstart', event => {
      draggedPhoto = photo;
      selectPhoto(photo);
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', photo.getAttribute('aria-label'));
    });
    photo.addEventListener('dragend', () => {
      draggedPhoto = null;
      setDragTarget(null);
    });
  }

  for (const row of rows) {
    const target = row.parentElement;
    target.addEventListener('dragover', event => {
      if (!draggedPhoto) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      if (dragTarget !== target) setDragTarget(target);
    });
    target.addEventListener('dragleave', event => {
      if (dragTarget === target && !target.contains(event.relatedTarget)) setDragTarget(null);
    });
    target.addEventListener('drop', event => {
      if (!draggedPhoto) return;
      event.preventDefault();
      movePhoto(draggedPhoto, row);
      draggedPhoto = null;
      setDragTarget(null);
    });
  }

  for (const move of moves) {
    move.disabled = false;
    move.addEventListener('click', () => {
      const rank = move.dataset.tierMove;
      const row = rows.find(candidate => candidate.dataset.tierRow === rank);
      movePhoto(selected, row);
    });
  }

  async function renderExample() {
    const board = rows.map(row => ({
      rank: row.dataset.tierRow,
      photos: Array.from(row.querySelectorAll('img')),
      color: getComputedStyle(row.previousElementSibling).backgroundColor,
    }));
    await Promise.all(board.flatMap(row => row.photos.map(photo => photo.decode())));
    const tile = 124;
    const gap = 12;
    const margin = 30;
    const labelWidth = 86;
    const headerHeight = 99;
    const columns = Math.max(3, ...board.map(row => row.photos.length));
    const canvas = document.createElement('canvas');
    canvas.width = margin * 2 + labelWidth + gap + (tile + gap) * columns;
    canvas.height = headerHeight + margin + (tile + gap) * board.length;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff8ec';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#782034';
    context.font = 'bold 42px system-ui, sans-serif';
    context.textBaseline = 'middle';
    context.fillText(tierDemo.querySelector('h2').textContent.trim(), margin, 53);
    board.forEach((row, rowIndex) => {
      const y = headerHeight + rowIndex * (tile + gap);
      context.fillStyle = '#f0e2d6';
      context.fillRect(margin, y, canvas.width - margin * 2, tile);
      context.fillStyle = row.color;
      context.fillRect(margin, y, labelWidth, tile);
      context.fillStyle = '#3b2527';
      context.font = 'bold 38px Georgia, serif';
      context.fillText(row.rank, margin + 28, y + tile / 2);
      row.photos.forEach((photo, photoIndex) => {
        const x = margin + labelWidth + gap + photoIndex * (tile + gap);
        context.drawImage(photo, x, y, tile, tile);
      });
    });
    const file = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!file) throw Error('Could not export the board');
    return { file, width: canvas.width, height: canvas.height };
  }

  function refreshExample() {
    const result = renderExample().catch(() => null);
    latestResult = result;
    result.then(image => {
      if (result !== latestResult) return;
      if (!image) {
        status.textContent = tierDemo.dataset.exportError;
        return;
      }
      const previousUrl = exampleDownload.href;
      const url = URL.createObjectURL(image.file);
      exampleImage.src = url;
      exampleImage.width = image.width;
      exampleImage.height = image.height;
      exampleDownload.href = url;
      displayedResult = result;
      if (previousUrl.startsWith('blob:')) URL.revokeObjectURL(previousUrl);
    });
  }

  async function saveExample() {
    if (displayedResult === latestResult) {
      exampleDownload.click();
      return;
    }
    const image = await latestResult;
    if (!image) {
      refreshExample();
      status.textContent = tierDemo.dataset.exportError;
      return;
    }
    const url = URL.createObjectURL(image.file);
    const link = document.createElement('a');
    link.href = url;
    link.download = exampleDownload.download;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  download.disabled = false;
  download.addEventListener('click', saveExample);
  exampleDownload.addEventListener('click', event => {
    if (displayedResult === latestResult) return;
    event.preventDefault();
    saveExample();
  });
}
