const bracket = document.querySelector('.bracket-worked');

if (bracket) {
  const matches = [...bracket.querySelectorAll('[data-match]')].map(card => ({
    key: card.dataset.match,
    title: card.querySelector('h3').textContent,
    edit: card.querySelector('[data-match-edit]'),
    rows: [...card.querySelectorAll('li')].map(element => ({
      element,
      team: element.querySelector('span'),
      score: element.querySelector('b'),
    })),
  }));
  const final = matches[2];
  const initialScores = Object.fromEntries(matches.map(match => [
    match.key, match.rows.map(row => Number(row.score.textContent)),
  ]));
  const originalFinalists = final.rows.map(row => row.team.textContent);
  const seeds = [
    matches[0].rows[0].team.textContent,
    matches[1].rows[0].team.textContent,
    matches[1].rows[1].team.textContent,
    matches[0].rows[1].team.textContent,
  ];
  const trophy = bracket.querySelector('.bracket-trophy');
  const champion = trophy.querySelector('strong');
  const trophyScore = trophy.querySelector('span');
  const pending = bracket.querySelector('.bracket-pending');
  const status = bracket.querySelector('[data-bracket-status]');
  const dialog = bracket.querySelector('.bracket-score-dialog');
  const form = dialog.querySelector('form');
  const title = dialog.querySelector('h3');
  const labels = [...form.querySelectorAll('[data-score-team]')];
  const inputs = [...form.querySelectorAll('[data-score-input]')];
  const error = form.querySelector('[data-score-error]');
  const reset = bracket.querySelector('[data-bracket-reset]');
  const handoff = bracket.querySelector('[data-bracket-handoff]');
  let scores = {...initialScores};
  let activeMatch;

  function winner(match) {
    const values = scores[match.key];
    return values ? match.rows[values[0] > values[1] ? 0 : 1].team.textContent : null;
  }

  function render() {
    matches.slice(0, 2).forEach((match, index) => {
      const row = final.rows[index];
      row.team.textContent = winner(match);
      row.element.classList.toggle('bracket-changed', !scores[final.key] && row.team.textContent !== originalFinalists[index]);
    });
    for (const match of matches) {
      const qualified = winner(match);
      match.rows.forEach((row, index) => {
        row.score.textContent = scores[match.key]?.[index] ?? '–';
        row.element.classList.toggle('bracket-winner', row.team.textContent === qualified);
      });
    }
    const finalScore = scores[final.key];
    const championName = winner(final);
    champion.textContent = championName ?? '—';
    trophyScore.textContent = finalScore ? `${Math.max(...finalScore)}–${Math.min(...finalScore)}` : '';
    trophy.hidden = !championName;
    pending.hidden = Boolean(championName);
  }

  for (const match of matches) {
    match.edit.hidden = false;
    match.edit.addEventListener('click', () => {
      activeMatch = match;
      title.textContent = match.title;
      match.rows.forEach((row, index) => {
        labels[index].textContent = row.team.textContent;
        inputs[index].value = scores[match.key]?.[index] ?? '';
      });
      error.textContent = '';
      dialog.showModal();
      inputs[0].select();
    });
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const values = inputs.map(input => Number(input.value));
    if (inputs.some(input => !input.validity.valid) || values[0] === values[1]) {
      error.textContent = bracket.dataset.error;
      inputs.find(input => !input.validity.valid)?.focus();
      return;
    }

    const previous = winner(activeMatch);
    scores[activeMatch.key] = values;
    const changedFinalist = activeMatch !== final && previous !== winner(activeMatch);
    if (changedFinalist) delete scores[final.key];

    render();
    status.textContent = changedFinalist ? bracket.dataset.change : bracket.dataset.saved;
    dialog.close();
    activeMatch.edit.focus();
  });

  form.querySelector('[data-bracket-cancel]').addEventListener('click', () => dialog.close());
  reset.addEventListener('click', () => {
    scores = {...initialScores};
    render();
    status.textContent = bracket.dataset.reset;
  });

  bracket.querySelector('.bracket-board-actions').hidden = false;
  if (typeof CompressionStream === 'function') {
    handoff.hidden = false;
    handoff.addEventListener('click', async () => {
      const schedule = Object.fromEntries(matches.map(match => [match.key, {time:'', venue:'', minutes:30}]));
      const state = {v:1, schedule, title:bracket.dataset.bracketTitle, mode:'knockout', teams:seeds, scores};
      handoff.disabled = true;
      try {
        const stream = new Blob([JSON.stringify(state)]).stream().pipeThrough(new CompressionStream('deflate'));
        const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
        const encoded = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
        const url = new URL(bracket.dataset.bracketEditor);
        url.hash = 'b=z.' + encoded;
        window.location.assign(url);
      } catch {
        status.textContent = bracket.dataset.handoffError;
        handoff.disabled = false;
      }
    });
  }
}
