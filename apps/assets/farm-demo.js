const garden = document.querySelector('.garden-try');

if (garden) {
  const trigger = garden.querySelector('[data-garden-step]');
  const status = garden.querySelector('[data-garden-status]');
  const field = garden.querySelector('.garden-try-field');
  const carrot = garden.querySelector('.garden-try-carrot');
  const plot = garden.querySelector('[data-garden-plot]');
  const market = garden.querySelector('[data-garden-market]');
  const receipt = garden.querySelector('[data-garden-receipt]');
  const next = garden.querySelector('[data-garden-next]');
  const continueLink = next.querySelector('a');
  const emptyField = field.src;
  const plantedField = new Image();
  plantedField.src = '/apps/assets/point-farm-demo-field.webp';
  const phases = [
    { name: 'idle', label: trigger.textContent, status: '' },
    { name: 'grown', label: garden.dataset.harvestLabel, status: garden.dataset.ready },
    { name: 'market', label: garden.dataset.saleLabel, status: garden.dataset.harvested },
    { name: 'sold', label: garden.dataset.againLabel, status: garden.dataset.sold },
  ];
  let phaseIndex = 0;

  trigger.addEventListener('click', () => {
    phaseIndex = (phaseIndex + 1) % phases.length;
    const { name, label, status: message } = phases[phaseIndex];
    const sold = name === 'sold';
    garden.dataset.gardenPhase = name;
    status.textContent = message;
    trigger.textContent = label;
    plot.hidden = name !== 'idle' && name !== 'grown';
    carrot.hidden = name !== 'grown';
    market.hidden = name !== 'market';
    receipt.hidden = !sold;
    next.hidden = !sold;
    if (!plot.hidden) field.src = carrot.hidden ? emptyField : plantedField.src;
    if (document.activeElement === trigger) {
      const focusTarget = sold ? continueLink : trigger;
      focusTarget.focus({ preventScroll: true });
      focusTarget.scrollIntoView({ block: 'nearest' });
    }
  });

  trigger.disabled = false;
}
