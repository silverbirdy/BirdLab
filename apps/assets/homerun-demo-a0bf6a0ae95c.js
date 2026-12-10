const homerun = document.querySelector('[data-homerun-demo]');

if (homerun) {
  const action = homerun.querySelector('[data-homerun-action]');
  const ball = homerun.querySelector('[data-homerun-ball]');
  const outcome = homerun.querySelector('[data-homerun-outcome]');
  const timing = homerun.querySelector('[data-homerun-timing]');
  const result = homerun.querySelector('[data-homerun-result]');
  const text = homerun.dataset;
  // Native timing drill uses an 840 ms windup and 105 ms swing lead.
  const PITCHER_WINDUP = 840;
  const SWING_WINDUP = 105;
  const TOLERANCE = 65;
  const TAKE_DELAY = 200;
  // The observed 139 km/h fastball sets the speed of this fixed web example.
  const FLIGHT = 720 * 1.4 * (147 / 139);
  const METER_END = FLIGHT + TAKE_DELAY;
  const target = FLIGHT - SWING_WINDUP;
  let releaseAt = null;
  let swingAt = null;
  let frame = null;
  let phase = 'ready';

  homerun.style.setProperty('--window-start', `${(target - TOLERANCE) / METER_END * 100}%`);
  homerun.style.setProperty('--window-width', `${2 * TOLERANCE / METER_END * 100}%`);

  function setPhase(state, disabled = false) {
    phase = state;
    homerun.dataset.homerunState = state;
    action.textContent = text[state];
    action.setAttribute('aria-disabled', String(disabled));
  }

  function displayFlight(elapsed) {
    const flight = Math.max(0, Math.min(elapsed / FLIGHT, 1));
    const meter = Math.max(0, Math.min(elapsed / METER_END, 1));
    homerun.style.setProperty('--flight', flight);
    homerun.style.setProperty('--meter', `${meter * 100}%`);
  }

  function finish(error, interrupted = false) {
    cancelAnimationFrame(frame);
    releaseAt = null;
    swingAt = null;
    ball.hidden = true;
    setPhase(interrupted ? 'ready' : 'again');
    if (error === null) {
      outcome.textContent = interrupted ? text.pause : text.miss;
      timing.textContent = '';
    } else {
      const early = error < 0;
      const rounded = Math.round(Math.abs(error));
      const success = Math.abs(error) <= TOLERANCE;
      outcome.textContent = success ? text.good : text[early ? 'early' : 'late'];
      timing.textContent = rounded
        ? `${early ? '−' : '+'}${rounded} ms · ${early ? text.earlyDetail : text.lateDetail}`
        : `0 ms · ${text.exact}`;
    }
    result.hidden = interrupted;
    homerun.dataset.homerunOutcome = interrupted ? '' : error === null ? 'take'
      : Math.abs(error) <= TOLERANCE ? 'success' : error < 0 ? 'early' : 'late';
  }

  function advance(now) {
    if (releaseAt === null || now < releaseAt) return;
    const elapsed = now - releaseAt;
    if (phase === 'windup') {
      setPhase('swing');
      ball.hidden = false;
    }
    displayFlight(swingAt === null ? elapsed : swingAt - releaseAt);
    if (swingAt !== null && now >= swingAt + SWING_WINDUP) {
      finish(swingAt + SWING_WINDUP - releaseAt - FLIGHT);
    } else if (swingAt === null && elapsed >= METER_END) {
      finish(null);
    }
  }

  function step(now) {
    advance(now);
    if (releaseAt !== null) frame = requestAnimationFrame(step);
  }

  function start(now) {
    releaseAt = now + PITCHER_WINDUP;
    swingAt = null;
    result.hidden = true;
    outcome.textContent = '';
    timing.textContent = '';
    homerun.dataset.homerunOutcome = '';
    displayFlight(0);
    setPhase('windup', true);
    frame = requestAnimationFrame(step);
  }

  action.disabled = false;
  action.addEventListener('keydown', event => {
    if (event.repeat) event.preventDefault();
  });
  action.addEventListener('click', () => {
    const now = performance.now();
    if (releaseAt === null) {
      start(now);
      return;
    }
    advance(now);
    if (phase !== 'swing') return;
    swingAt = now;
    setPhase('impact', true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && releaseAt !== null) finish(null, true);
  });
}
