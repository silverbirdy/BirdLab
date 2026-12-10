(() => {
  const chart = document.querySelector('[data-dalassi]');
  if (!chart) return;
  const choices = [...chart.querySelectorAll('[data-dalassi-pillar]')];
  const entries = [...chart.querySelectorAll('[data-dalassi-record]')];

  function select(key) {
    for (const choice of choices) {
      choice.setAttribute('aria-pressed', String(choice.dataset.dalassiPillar === key));
    }
    for (const entry of entries) {
      entry.hidden = entry.dataset.dalassiRecord !== key;
    }
  }

  choices.forEach((choice, index) => {
    choice.disabled = false;
    choice.addEventListener('click', () => select(choice.dataset.dalassiPillar));
    choice.addEventListener('keydown', event => {
      let target;
      if (event.key === 'ArrowLeft') target = (index + choices.length - 1) % choices.length;
      else if (event.key === 'ArrowRight') target = (index + 1) % choices.length;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = choices.length - 1;
      else return;

      event.preventDefault();
      choices[target].focus();
      select(choices[target].dataset.dalassiPillar);
    });
  });
})();
