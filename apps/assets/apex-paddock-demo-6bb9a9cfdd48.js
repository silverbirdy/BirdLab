(() => {
  const panel = document.querySelector('[data-apex-pit]');
  if (!panel) return;

  const driverButtons = [...panel.querySelectorAll('[data-apex-driver]')];
  const tyreButtons = [...panel.querySelectorAll('[data-apex-tyre]')];
  const tyres = Object.fromEntries(tyreButtons.map(button => [
    button.dataset.apexTyre,
    { name: button.dataset.apexName, detail: button.dataset.apexDetail },
  ]));
  const drivers = Object.fromEntries(driverButtons.map(button => [
    button.dataset.apexDriver, { prepared: 'H', booked: null },
  ]));
  const status = panel.querySelector('[data-apex-status]');
  const box = panel.querySelector('[data-apex-box]');
  const detail = panel.querySelector('[data-apex-tyre-detail]');
  const final = panel.querySelector('[data-apex-final-lap]');
  const wetness = panel.querySelector('[data-apex-wetness]');
  const rain = panel.querySelector('[data-apex-rain]');
  const weather = panel.querySelector('[data-apex-weather]');
  const next = panel.querySelector('[data-apex-next]');
  let driver = 'HAN';
  let closed = false;
  let tried = false;

  function announce(key, tyre) {
    status.textContent = panel.dataset[key].replace('{driver}', driver).replace('{tyre}', tyres[tyre]?.name || '');
  }

  function formatRecommendation() {
    const water = Number(wetness.value);
    const recommendation = water > 68 ? 'W' : water > 18 || rain.checked ? 'I' : 'M';
    const condition = water > 68 || (!rain.checked && water > 18) ? panel.dataset.wetsoaked
      : rain.checked ? panel.dataset.rain : panel.dataset.dry;
    panel.querySelector('[data-apex-condition]').textContent = closed ? '—' : condition;
    panel.querySelector('[data-apex-rec]').textContent = closed ? '—' : `${recommendation} · ${tyres[recommendation].name}`;
    panel.querySelector('[data-apex-water]').textContent = `${water}%`;
    for (const button of tyreButtons) button.dataset.recommended = String(button.dataset.apexTyre === recommendation);
  }

  function render() {
    const state = drivers[driver];
    panel.dataset.apexClosed = String(closed);
    for (const button of driverButtons) {
      const code = button.dataset.apexDriver;
      const badge = button.querySelector('[data-apex-booked]');
      const booked = drivers[code].booked;
      button.disabled = closed;
      button.setAttribute('aria-pressed', String(code === driver));
      badge.textContent = booked ? `BOX ${booked}` : '';
      badge.hidden = closed || !booked;
    }
    for (const button of tyreButtons) {
      button.disabled = closed;
      button.setAttribute('aria-pressed', String(button.dataset.apexTyre === state.prepared));
    }
    box.disabled = closed;
    box.textContent = closed ? panel.dataset.closedLabel : state.booked ? panel.dataset.cancelLabel : panel.dataset.boxLabel;
    final.setAttribute('aria-pressed', String(closed));
    panel.querySelector('[data-apex-lap]').textContent = closed ? '05 / 05' : '03 / 05';
    panel.querySelector('[data-apex-captured]').hidden = closed;
    detail.textContent = tyres[state.prepared].detail;
    weather.hidden = closed;
    next.hidden = !tried;
    formatRecommendation();
  }

  for (const button of driverButtons) {
    button.addEventListener('click', () => {
      driver = button.dataset.apexDriver;
      const state = drivers[driver];
      announce(state.booked ? 'queued' : 'draft', state.prepared);
      render();
    });
  }

  for (const button of tyreButtons) {
    button.addEventListener('click', () => {
      const state = drivers[driver];
      const choice = button.dataset.apexTyre;
      state.prepared = choice;
      if (state.booked && state.booked !== choice) {
        state.booked = choice;
        announce('replaced', choice);
      } else {
        announce(state.booked ? 'queued' : 'draft', choice);
      }
      render();
    });
  }

  box.addEventListener('click', () => {
    const state = drivers[driver];
    if (state.booked) {
      state.booked = null;
      announce('cancelled');
    } else {
      state.booked = state.prepared;
      tried = true;
      announce('queued', state.booked);
    }
    render();
  });

  final.addEventListener('click', () => {
    closed = !closed;
    tried = true;
    const state = drivers[driver];
    announce(closed ? 'closed' : state.booked ? 'queued' : 'draft', state.prepared);
    render();
  });

  wetness.addEventListener('input', formatRecommendation);
  rain.addEventListener('change', formatRecommendation);
  final.disabled = false;
  render();
})();
