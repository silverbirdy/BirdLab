const demo = document.querySelector('.spin-demo');
if (demo) {
  const button = demo.querySelector('[type="submit"]');
  const notes = demo.querySelector('textarea');
  const noteLabel = demo.querySelector('label');
  const exampleEntry = demo.querySelector('.spin-example-entry');
  const exampleTurn = demo.querySelector('.spin-example-turn');
  const clearExample = demo.querySelector('.spin-clear-example');
  const drawModes = demo.querySelector('.spin-draw-modes');
  const result = demo.querySelector('output');
  const resultLabel = demo.querySelector('.spin-order-label');
  const actions = demo.querySelector('.spin-result-actions');
  const download = demo.querySelector('[download]');
  const projection = document.querySelector('.spin-projection');
  const wheel = document.querySelector('.spin-full-tool');
  const live = document.querySelector('.spin-live');
  const liveLaunch = document.querySelector('.spin-live-launch');
  const liveLaunchLabel = liveLaunch.textContent;
  const liveProgress = live.querySelector('[data-live-progress]');
  const liveLabel = live.querySelector('[data-live-label]');
  const liveName = live.querySelector('[data-live-name]');
  const liveRank = live.querySelector('[data-live-rank]');
  const liveDraw = live.querySelector('[data-live-draw]');
  const liveRestart = live.querySelector('[data-live-restart]');
  const liveOrder = live.querySelector('ol');
  const liveEmpty = live.querySelector('[data-live-empty]');
  const liveDownload = live.querySelector('[download]');
  const liveInstruction = live.querySelector('[data-live-instruction]');
  const liveTitle = live.querySelector('.spin-live-roster h3');
  const liveFinish = live.querySelector('.spin-live-finish');
  const liveCopy = live.querySelector('[data-live-copy]');
  const liveCopyStatus = live.querySelector('.spin-live-copy-status');
  const liveManual = live.querySelector('.spin-live-manual');
  const liveRemaining = live.querySelector('.spin-live-remaining');
  const livePresent = live.querySelector('[data-live-present]');
  const wheelUrl = wheel.href;
  let file;
  let liveFile;
  let remaining;
  let drawn = [];
  function readEntries() {
    return notes.value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  }
  function validNames(entries) {
    return entries.length <= 300 && entries.every(name => name.length <= 60 && !/[\x00-\x1f\x7f]/u.test(name));
  }
  function updateWheel() {
    const entries = readEntries();
    wheel.href = wheelUrl;
    if (!entries.length || !validNames(entries)) return;
    const bytes = new TextEncoder().encode(JSON.stringify(entries));
    const groupList = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    const destination = new URL(wheelUrl);
    destination.hash = `names=${groupList}`;
    wheel.href = destination.href;
  }
  function randomIndex(size) {
    const random = new Uint32Array(1);
    const limit = 2 ** 32 - 2 ** 32 % size;
    do crypto.getRandomValues(random); while (random[0] >= limit);
    return random[0] % size;
  }
  function rosterError(entries) {
    if (entries.length < 2) return demo.dataset.error;
    if (!validNames(entries)) return demo.dataset.limit;
    if (new Set(entries).size !== entries.length) return demo.dataset.duplicate;
    return '';
  }
  function orderText(entries) {
    return entries.map((entry, index) => `${index + 1}. ${entry}`).join('\n');
  }
  function orderFile(entries) {
    return URL.createObjectURL(new Blob([orderText(entries) + '\n'], {type: 'text/plain;charset=utf-8'}));
  }
  function renderRemaining() {
    const entries = remaining ?? [];
    liveRemaining.hidden = entries.length === 0;
    liveRemaining.querySelector('summary').textContent = live.dataset.remaining.replace('{count}', String(entries.length));
    liveRemaining.querySelector('ul').replaceChildren(...entries.map(name => {
      const item = document.createElement('li');
      item.textContent = name;
      return item;
    }));
  }
  function resetLive(entries) {
    if (liveFile) URL.revokeObjectURL(liveFile);
    liveFile = undefined;
    remaining = entries;
    drawn = [];
    liveOrder.replaceChildren();
    liveDownload.removeAttribute('href');
    liveFinish.hidden = true;
    live.classList.remove('spin-live-complete');
    liveInstruction.textContent = live.dataset.instruction;
    liveLaunch.textContent = liveLaunchLabel;
    liveTitle.textContent = live.dataset.order;
    liveCopyStatus.textContent = '';
    liveManual.hidden = true;
    liveRemaining.open = false;
    renderRemaining();
    liveDraw.hidden = false;
    liveEmpty.hidden = false;
    liveDraw.textContent = live.dataset.first;
    liveLabel.textContent = live.dataset.ready;
    liveName.textContent = '';
    liveRank.hidden = true;
    liveProgress.textContent = `0 / ${entries?.length ?? 0}`;
  }
  button.disabled = false;
  liveLaunch.hidden = false;
  clearExample.hidden = false;
  clearExample.addEventListener('click', () => {
    exampleEntry.hidden = true;
    exampleTurn.hidden = true;
    noteLabel.hidden = false;
    notes.hidden = false;
    clearExample.hidden = true;
    drawModes.hidden = false;
    notes.dispatchEvent(new Event('input', {bubbles:true}));
    notes.focus();
  });
  notes.addEventListener('input', () => {
    updateWheel();
    if (file) URL.revokeObjectURL(file);
    file = undefined;
    resetLive();
    actions.hidden = true;
    demo.classList.remove('spin-has-result');
    resultLabel.textContent = demo.dataset.resultLabel;
    result.textContent = demo.dataset.changed;
  });
  demo.addEventListener('submit', (event) => {
    event.preventDefault();
    const entries = readEntries();
    if (file) URL.revokeObjectURL(file);
    file = undefined;
    actions.hidden = true;
    demo.classList.remove('spin-has-result');
    resultLabel.textContent = demo.dataset.resultLabel;
    const error = rosterError(entries);
    if (error) {
      result.textContent = error;
      notes.focus();
      return;
    }
    for (let i = entries.length - 1; i > 0; i -= 1) {
      const j = randomIndex(i + 1);
      [entries[i], entries[j]] = [entries[j], entries[i]];
    }
    result.textContent = orderText(entries);
    file = orderFile(entries);
    download.href = file;
    actions.hidden = false;
    demo.classList.add('spin-has-result');
  });
  actions.querySelector('.spin-project').addEventListener('click', () => {
    projection.querySelector('pre').textContent = result.textContent;
    projection.showModal();
  });
  liveLaunch.addEventListener('click', () => {
    const entries = readEntries();
    const error = rosterError(entries);
    if (error) {
      resultLabel.textContent = demo.dataset.resultLabel;
      result.textContent = error;
      notes.focus();
      return;
    }
    if (!remaining) resetLive(entries);
    live.showModal();
    (liveDraw.hidden ? liveCopy : liveDraw).focus();
  });
  livePresent.addEventListener('click', () => {
    const larger = live.classList.toggle('spin-live-presenting');
    livePresent.setAttribute('aria-pressed', String(larger));
  });
  liveDraw.addEventListener('click', () => {
    if (!remaining?.length) return;
    const [name] = remaining.splice(randomIndex(remaining.length), 1);
    drawn.push(name);
    renderRemaining();
    const item = document.createElement('li');
    item.textContent = name;
    liveOrder.append(item);
    liveOrder.scrollTop = liveOrder.scrollHeight;
    liveEmpty.hidden = true;
    liveName.textContent = name;
    liveRank.textContent = String(drawn.length).padStart(2, '0');
    liveRank.hidden = false;
    liveProgress.textContent = `${drawn.length} / ${drawn.length + remaining.length}`;
    liveLabel.textContent = live.dataset.current;
    liveDraw.textContent = live.dataset.next;
    if (remaining.length) {
      liveInstruction.textContent = live.dataset.resumable;
      liveLaunch.textContent = liveLaunch.dataset.resume;
      return;
    }
    liveLaunch.textContent = liveLaunchLabel;
    liveDraw.hidden = true;
    liveFile = orderFile(drawn);
    liveDownload.href = liveFile;
    live.classList.add('spin-live-complete');
    liveInstruction.textContent = live.dataset.complete.replace('{count}', String(drawn.length));
    liveTitle.textContent = live.dataset.orderComplete;
    liveFinish.hidden = false;
    liveOrder.scrollTop = 0;
    liveCopy.focus();
  });
  liveCopy.addEventListener('click', async () => {
    const text = orderText(drawn);
    const orderLink = liveFile;
    try {
      await navigator.clipboard.writeText(text);
      if (orderLink === liveFile) liveCopyStatus.textContent = live.dataset.copied;
    } catch {
      if (orderLink !== liveFile) return;
      liveManual.value = text;
      liveManual.hidden = false;
      liveManual.select();
      liveCopyStatus.textContent = live.dataset.selected;
    }
  });
  liveRestart.addEventListener('click', () => {
    resetLive(readEntries());
    liveDraw.focus();
  });
}

const visibility = document.querySelector('[data-layerly-visibility]');
if (visibility) {
  const root = visibility.closest('.layerly-composite');
  visibility.hidden = false;
  visibility.addEventListener('click', () => {
    const shown = visibility.getAttribute('aria-pressed') === 'true';
    visibility.setAttribute('aria-pressed', String(!shown));
    root.querySelector('[data-layerly-text]').hidden = shown;
    root.querySelector('[data-layerly-base]').hidden = !shown;
  });
}
