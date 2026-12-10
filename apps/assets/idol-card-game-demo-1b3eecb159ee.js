(() => {
  const preview = document.querySelector('[data-audition-demo]');
  if (!preview) return;

  const catalog = JSON.parse(preview.dataset.auditionCards);
  const buttons = [...preview.querySelectorAll('[data-audition-sub]')];
  const lastSlot = preview.querySelector('[data-audition-slot="3"]');
  const lastPhoto = lastSlot.querySelector('img');
  const lastName = lastSlot.querySelector('figcaption strong');
  const lastRole = lastSlot.querySelector('figcaption span');
  const power = preview.querySelector('[data-audition-power]');
  const basePower = preview.querySelector('[data-audition-base]');
  const gain = preview.querySelector('[data-audition-gain]');
  const metrics = [...preview.querySelectorAll('[data-audition-stat]')];
  const badges = [...preview.querySelectorAll('[data-audition-bonus]')];
  const reason = preview.querySelector('[data-audition-reason]');
  const announcement = preview.querySelector('[data-audition-announcement]');

  function formation(lastCard) {
    const lineup = [catalog.ari, catalog.yuna, catalog[lastCard]];
    const roles = new Set(lineup.map(card => card.role));
    const base = [0, 0, 0, 0];
    for (const card of lineup) {
      for (const [index, stat] of card.stats.entries()) base[index] += stat;
    }

    // The four sample cards never form a same-attribute trio. Their skills affect
    // live battles, not formation power. The positional rules match formation.ts.
    const unique = roles.size === 3;
    const stage = ['vocal', 'dance', 'visual'].some(role => roles.has(role));
    const viral = ['rap', 'variety'].some(role => roles.has(role));
    const adjusted = base.map(stat => stat * (unique ? 1.1 : 1));
    if (stage) adjusted[1] *= 1.15;
    if (viral) adjusted[2] *= 1.15;

    return {
      power: Math.round(adjusted.reduce((a, b) => a + b, 0)),
      base: base.reduce((a, b) => a + b, 0),
      stats: adjusted.map(Math.round),
      active: { unique, stage, viral },
    };
  }

  function select(key, speak) {
    const selection = catalog[key];
    const result = formation(key);
    lastPhoto.src = selection.image;
    lastName.textContent = selection.name;
    lastRole.textContent = selection.roleLabel;
    power.textContent = result.power;
    basePower.textContent = result.base;
    gain.textContent = `+${result.power - result.base}`;
    for (const [index, stat] of metrics.entries()) stat.textContent = result.stats[index];
    for (const badge of badges) badge.hidden = !result.active[badge.dataset.auditionBonus];
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.auditionSub === key));
    reason.textContent = preview.dataset[key];
    if (speak) announcement.textContent = preview.dataset.now.replace('{name}', selection.name).replace('{power}', result.power);
  }

  for (const button of buttons) {
    button.disabled = false;
    button.addEventListener('click', () => select(button.dataset.auditionSub, true));
  }
  select('seoa', false);
})();
