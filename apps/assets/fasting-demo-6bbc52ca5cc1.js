(() => {
  const demo = document.querySelector('[data-dandi-demo]');
  if (!demo) return;

  const find = name => demo.querySelector(`[data-dandi-${name}]`);
  const start = find('start');
  const advance = find('advance');
  const advanceTime = find('advance-time');
  const end = find('end');
  const reset = find('reset');
  const status = find('status');
  const history = find('record');
  const markers = [...demo.querySelectorAll('[data-dandi-mark]')];
  // Minutes on a fixed fictional clock. The visitor's device clock is unused.
  const checkpoints = [8 * 60 + 40, 8 * 60 + 55, 9 * 60 + 5];
  const clockText = minutes => [Math.floor(minutes / 60), minutes % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
  const minuteText = minutes => demo.dataset.minute.replace('{minutes}', minutes);
  let step = 0;
  let phase = 'ready';

  function render() {
    const now = checkpoints[step];
    const localTime = clockText(now);
    const duration = now - checkpoints[0];
    const howLong = minuteText(duration);
    demo.dataset.phase = phase;
    find('clock').textContent = localTime;
    find('elapsed').textContent = clockText(duration);
    start.disabled = phase !== 'ready';
    advance.disabled = phase !== 'active' || step === checkpoints.length - 1;
    advanceTime.hidden = phase === 'ended' || step === checkpoints.length - 1;
    advanceTime.textContent = advanceTime.hidden ? '' : clockText(checkpoints[step + 1]);
    end.disabled = phase !== 'active' || duration === 0;
    reset.disabled = phase === 'ready';
    history.hidden = phase !== 'ended';
    markers.forEach((marker, index) => {
      if (index === step) marker.setAttribute('aria-current', 'step');
      else marker.removeAttribute('aria-current');
    });

    if (phase === 'ready') {
      status.textContent = demo.dataset.ready;
    } else if (phase === 'ended') {
      const endTime = find('record-end');
      endTime.dateTime = localTime;
      endTime.textContent = localTime;
      find('record-length').textContent = howLong;
      status.textContent = demo.dataset.finished.replace('{elapsed}', howLong);
    } else {
      status.textContent = step === 0 ? demo.dataset.started : demo.dataset.moved
        .replace('{clock}', localTime).replace('{elapsed}', howLong);
    }
  }

  start.addEventListener('click', () => {
    phase = 'active';
    render();
    advance.focus({preventScroll: true});
  });

  advance.addEventListener('click', () => {
    step += 1;
    render();
    if (advance.disabled) end.focus({preventScroll: true});
  });

  end.addEventListener('click', () => {
    phase = 'ended';
    render();
    reset.focus({preventScroll: true});
  });

  reset.addEventListener('click', () => {
    step = 0;
    phase = 'ready';
    render();
    start.focus({preventScroll: true});
  });

  render();
})();
