(() => {
  const drill = document.querySelector('[data-pandemic-demo]');
  if (!drill) return;

  const get = name => drill.querySelector(`[data-pandemic-${name}]`);
  const tap = get('tap');
  const tapLabel = get('tap-label');
  const reset = get('reset');
  const indicators = [...get('meter').children];
  const milestone = indicators.length;
  let taps = 0;
  let score = 0;

  function render() {
    const complete = taps === milestone;
    get('score').textContent = String(score).padStart(2, '0');
    get('multiplier').textContent = complete ? '×2' : '×1';
    indicators.forEach((indicator, index) => {
      indicator.classList.toggle('pandemic-lit', index < taps);
    });
    drill.dataset.complete = String(complete);
    tap.setAttribute('aria-disabled', String(complete));
    tapLabel.textContent = complete ? drill.dataset.completedButton : drill.dataset.tapButton;
    get('result').hidden = !complete;
    reset.disabled = taps === 0;
    if (!taps) {
      get('status').textContent = drill.dataset.ready;
    } else if (complete) {
      get('status').textContent = drill.dataset.completeLabel;
      get('bonus').textContent = drill.dataset.bonus;
    } else {
      get('status').textContent = drill.dataset.progress
        .replace('{taps}', taps)
        .replace('{score}', score);
    }
  }

  tap.addEventListener('click', () => {
    if (taps === milestone) return;
    taps += 1;
    // The first five-step combo breakpoint is shared with the arcade game.
    score += taps === milestone ? 2 : 1;
    render();
  });

  reset.addEventListener('click', () => {
    taps = 0;
    score = 0;
    render();
    tap.focus({preventScroll: true});
  });

  tap.disabled = false;
  render();
})();
