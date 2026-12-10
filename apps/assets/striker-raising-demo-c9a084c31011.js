/* Native equivalents: game/rules.gd power_meter; game/main.gd _release;
   game/techniques.gd TIMES[1] and impact_quality for instep (id 0). */
(() => {
  const drill = document.querySelector('[data-striker-drill]');
  if (!drill) return;

  const find = name => drill.querySelector('[data-striker-' + name + ']');
  const zones = [...drill.querySelectorAll('[data-striker-zone]')];
  const shoot = find('shot');
  const reset = find('reset');
  const track = find('track');
  const result = find('result');
  const status = find('status');
  const runUpSeconds = .94;
  let phase = 'ready';
  let started = 0;
  let power = 0;
  let target = zones[4];
  let frame = 0;

  const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
  const format = value => Math.round(100 * value) + '%';
  const powerAt = seconds => clamp(.34 + seconds * 1.23, .34, 1);
  const getImpact = progress => 1 - clamp((Math.abs(progress - .88) - .045) / .18, 0, .58);
  const elapsed = () => (performance.now() - started) / 1000;

  function meter(value) {
    track.style.setProperty('--striker-meter', value * 100 + '%');
    find('value').value = format(value);
  }

  function setPhase(next) {
    phase = next;
    drill.dataset.phase = next;
    shoot.textContent = drill.dataset['drill' + next[0].toUpperCase() + next.slice(1)];
    shoot.setAttribute('aria-disabled', String(next === 'done'));
    find('phase-label').textContent = next === 'approach' ? drill.dataset.impact : drill.dataset.power;
    for (const zone of zones) {
      zone.disabled = next !== 'ready';
    }
    if (drill.dataset[next]) status.textContent = drill.dataset[next];
  }

  function pick(zone) {
    target.setAttribute('aria-pressed', 'false');
    target = zone;
    target.setAttribute('aria-pressed', 'true');
  }

  function finish(impact, automatic) {
    cancelAnimationFrame(frame);
    meter(power);
    find('shot-power').textContent = format(power);
    find('impact').textContent = format(impact);
    find('aim').textContent = target.getAttribute('aria-label');
    result.hidden = false;
    setPhase('done');
    status.textContent = drill.dataset[automatic ? 'auto' : 'manual'].replace('{percent}', Math.round(impact * 100));
  }

  function tick() {
    if (phase === 'charging') {
      meter(powerAt(elapsed()));
    } else if (phase === 'approach') {
      const progress = elapsed() / runUpSeconds;
      if (progress >= 1) {
        finish(.84, true);
        return;
      }
      meter(progress);
    } else {
      return;
    }
    frame = requestAnimationFrame(tick);
  }

  function charge() {
    if (phase !== 'ready') return;
    started = performance.now();
    setPhase('charging');
    tick();
  }

  function release() {
    if (phase === 'charging') {
      const held = elapsed();
      power = held < .075 ? .59 : powerAt(held);
      started = performance.now();
      cancelAnimationFrame(frame);
      setPhase('approach');
      tick();
    } else if (phase === 'approach') {
      const progress = elapsed() / runUpSeconds;
      if (progress >= 1) finish(.84, true);
      else if (progress >= .58) finish(getImpact(progress), false);
      else status.textContent = drill.dataset.early;
    }
  }

  function startOver(clearTarget) {
    cancelAnimationFrame(frame);
    if (clearTarget) pick(zones[4]);
    result.hidden = true;
    setPhase('ready');
    meter(0);
  }

  for (const [index, zone] of zones.entries()) {
    zone.addEventListener('click', () => pick(zone));
    zone.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: index % 3 > 0 ? index - 1 : index,
        ArrowRight: index % 3 < 2 ? index + 1 : index,
        ArrowUp: index >= 3 ? index - 3 : index,
        ArrowDown: index <= 5 ? index + 3 : index,
      };
      if (!Object.hasOwn(next, event.key)) return;
      event.preventDefault();
      const candidate = zones[next[event.key]];
      pick(candidate);
      candidate.focus();
    });
  }
  shoot.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || phase === 'done') return;
    shoot.setPointerCapture(event.pointerId);
    charge();
  });
  shoot.addEventListener('pointerup', event => {
    if (shoot.hasPointerCapture(event.pointerId)) release();
  });
  shoot.addEventListener('pointercancel', () => {
    if (phase === 'charging') startOver(false);
  });
  shoot.addEventListener('keydown', event => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!event.repeat) charge();
  });
  shoot.addEventListener('keyup', event => {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    release();
  });
  shoot.addEventListener('click', event => {
    if (event.detail !== 0 || phase === 'done') return;
    if (phase === 'ready') charge();
    release();
  });
  shoot.addEventListener('blur', () => {
    if (phase === 'charging') startOver(false);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (phase === 'charging' || phase === 'approach')) startOver(false);
  });
  reset.addEventListener('click', () => {
    startOver(true);
    shoot.focus({preventScroll: true});
  });

  shoot.disabled = false;
  reset.disabled = false;
  startOver(true);
})();
