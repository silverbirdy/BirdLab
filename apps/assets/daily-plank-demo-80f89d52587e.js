(() => {
  const timer = document.querySelector('[data-daily-plank]');
  if (!timer) return;

  const part = key => timer.querySelector('[data-daily-plank-' + key + ']');
  const time = part('time');
  const progress = part('progress');
  const action = part('action');
  const stop = part('stop');
  const reset = part('reset');
  const quick = part('quick');
  const mascot = part('buddle');
  const status = part('status');
  const presets = [...timer.querySelectorAll('[data-daily-plank-preset]')];
  const steps = [...timer.querySelectorAll('[data-daily-plank-step]')];
  const min = 5;
  const max = 600;
  const interval = 1000;
  const dates = new Set();
  let selected = 60;
  let remaining = selected * interval;
  let deadline = 0;
  let scheduled = 0;
  let phase = 'ready';
  const formatter = new Intl.DateTimeFormat(document.documentElement.lang === 'ko' ? 'ko-KR' : 'en-US',
    { month: 'long', day: 'numeric', year: 'numeric' });

  function format(seconds) {
    return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
  }

  function drawTime() {
    const left = Math.ceil(remaining / interval);
    const value = format(left);
    if (time.value !== value) time.value = value;
    timer.dataset.dailyPlankFinal = String(phase === 'running' && left <= 3);
    progress.value = Math.max(0, Math.min(100, 100 - remaining / (selected * interval) * 100));
  }

  function transition(mode, message) {
    phase = mode;
    timer.dataset.dailyPlankPhase = mode;
    status.textContent = message;
    const active = mode === 'running' || mode === 'paused';
    action.textContent = mode === 'running' ? timer.dataset.pause :
      mode === 'paused' ? timer.dataset.continue : mode === 'completed' ? timer.dataset.restart : timer.dataset.start;
    stop.disabled = !active;
    quick.disabled = active;
    for (const preset of presets) {
      preset.disabled = active;
      preset.setAttribute('aria-pressed', String(Number(preset.dataset.dailyPlankPreset) === selected));
    }
    for (const step of steps) {
      const choice = selected + Number(step.dataset.dailyPlankStep);
      step.disabled = active || choice < min || choice > max;
    }
    part('duration').value = format(selected);
    const artwork = mode === 'completed' ? timer.dataset.cheer : active ? timer.dataset.active : timer.dataset.still;
    if (mascot.getAttribute('src') !== artwork) mascot.src = artwork;
    drawTime();
  }

  function clearScheduled() {
    clearTimeout(scheduled);
    scheduled = 0;
  }

  function complete() {
    clearScheduled();
    remaining = 0;
    const today = new Date();
    const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
      .map(value => String(value).padStart(2, '0')).join('-');
    const repeat = dates.has(date);
    if (!repeat) {
      dates.add(date);
      const node = document.createElement('li');
      const label = document.createElement('time');
      label.dateTime = date;
      label.textContent = formatter.format(today);
      node.append(label);
      part('dates').prepend(node);
    }
    part('completion').hidden = false;
    transition('completed', repeat ? timer.dataset.repeated : timer.dataset.completed);
  }

  function sync() {
    if (phase !== 'running') return;
    remaining = Math.max(0, deadline - performance.now());
    if (!remaining) {
      complete();
      return;
    }
    drawTime();
    scheduled = setTimeout(sync, Math.min(remaining, 120));
  }

  function start() {
    if (phase !== 'paused') remaining = selected * interval;
    deadline = performance.now() + remaining;
    transition('running', timer.dataset.running);
    sync();
  }

  function halt(mode, message) {
    if (phase === 'running') {
      remaining = Math.max(0, deadline - performance.now());
      if (!remaining) {
        complete();
        return;
      }
    }
    clearScheduled();
    transition(mode, message);
  }

  function choose(seconds) {
    if (phase === 'running' || phase === 'paused') return;
    selected = Math.max(min, Math.min(max, seconds));
    remaining = selected * interval;
    transition('ready', timer.dataset.ready);
  }

  action.addEventListener('click', () => {
    if (phase === 'running') halt('paused', timer.dataset.paused);
    else start();
  });
  stop.addEventListener('click', () => halt('stopped', timer.dataset.stopped));
  reset.addEventListener('click', () => {
    clearScheduled();
    remaining = selected * interval;
    transition('ready', timer.dataset.reset);
  });
  quick.addEventListener('click', () => {
    choose(min);
    start();
  });
  for (const preset of presets) {
    preset.addEventListener('click', () => choose(Number(preset.dataset.dailyPlankPreset)));
  }
  for (const step of steps) {
    step.addEventListener('click', () => choose(selected + Number(step.dataset.dailyPlankStep)));
  }
  document.addEventListener('visibilitychange', () => {
    if (phase === 'running' && !document.hidden) {
      clearScheduled();
      sync();
    }
  });
  part('controls').hidden = false;
  transition('ready', timer.dataset.ready);
})();
