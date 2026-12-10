function startWordGame(game) {
  const alphabet = [...game.querySelectorAll('[data-word-tile]')];
  const syllables = alphabet.map(button => button.textContent);
  const slots = [...game.querySelectorAll('[data-word-slot]')];
  const firstSyllableIndex = syllables.indexOf(game.dataset.answer[0]);
  const hint = game.querySelector('[data-word-hint]');
  const resets = [...game.querySelectorAll('[data-word-reset]')];
  const status = game.querySelector('[role="status"]');
  const remaining = game.querySelector('[data-word-tries]');
  const play = game.querySelector('[data-word-play]');
  const result = game.querySelector('[data-word-result]');
  const title = result.querySelector('[data-word-result-title]');
  const score = result.querySelector('[data-word-score]');
  const appStore = game.parentElement.querySelector('.and-launch > .and-install');
  if (appStore) result.querySelector('[data-word-store]').append(appStore.cloneNode(true));
  let chosen = [];
  let hasHint = false;
  let complete = false;
  let tries = 3;

  function update() {
    remaining.textContent = String(tries);
    alphabet.forEach((button, index) => {
      const selected = chosen.includes(index);
      button.setAttribute('aria-pressed', String(selected));
      button.setAttribute('aria-disabled', String(complete || selected));
    });
    slots.forEach((button, index) => {
      const syllable = syllables[chosen[index]];
      const locked = complete || (hasHint && index === 0);
      button.firstElementChild.textContent = syllable ?? '';
      const label = syllable
        ? (locked ? syllable : game.dataset.remove.replace('{letter}', syllable))
        : game.dataset.blank;
      button.setAttribute('aria-label', label.replace('{n}', String(index + 1)));
      button.setAttribute('aria-disabled', String(!syllable || locked));
    });
    hint.disabled = complete || hasHint;
  }

  function finish(points) {
    complete = true;
    title.textContent = points ? game.dataset.success : game.dataset.exhausted;
    score.textContent = game.dataset.score.replace('{points}', String(points));
    play.hidden = true;
    result.hidden = false;
    game.dataset.wordComplete = '';
    title.focus();
  }

  function select(index) {
    if (complete || chosen.includes(index)) return;
    chosen.push(index);
    status.textContent = '';
    if (chosen.length === slots.length) {
      const response = chosen.map(position => syllables[position]).join('');
      if (response === game.dataset.answer) {
        finish(hasHint ? 60 : 100);
        return;
      }
      tries -= 1;
      if (tries === 0) {
        finish(0);
        return;
      }
      chosen = hasHint ? [firstSyllableIndex] : [];
      status.textContent = game.dataset.wrong;
    }
    update();
  }

  alphabet.forEach((button, index) => button.addEventListener('click', () => select(index)));
  slots.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-disabled') === 'true') return;
      chosen.splice(index, 1);
      status.textContent = '';
      update();
    });
  });
  hint.addEventListener('click', () => {
    hasHint = true;
    chosen = [firstSyllableIndex];
    status.textContent = game.dataset.revealed;
    update();
  });
  resets.forEach(reset => {
    reset.disabled = false;
    reset.addEventListener('click', () => {
      chosen = [];
      hasHint = false;
      complete = false;
      tries = 3;
      status.textContent = '';
      result.hidden = true;
      play.hidden = false;
      delete game.dataset.wordComplete;
      update();
      alphabet[0].focus();
    });
  });
  update();
}

function startSudoku(game) {
  const square = game.querySelector('[data-sudoku-target]');
  const keypad = game.querySelector('.and-sudoku-numbers');
  const numbers = [...keypad.querySelectorAll('[data-sudoku-number]')];
  const reset = game.querySelector('[data-sudoku-reset]');
  const actions = game.querySelector('.and-sudoku-actions');
  const hint = game.querySelector('[data-sudoku-hint]');
  const hints = game.querySelector('.and-sudoku-hints');
  const steps = [...hints.querySelectorAll('[data-sudoku-step]')];
  const note = hints.querySelector('p[data-sudoku-note]');
  const result = game.querySelector('.and-sudoku-result');
  const next = game.querySelector('[data-sudoku-continue]');
  const install = game.closest('.and-hero').querySelector('.and-launch .and-install');
  const status = game.querySelector('[role="status"]');
  if (install?.href) {
    next.href = install.href;
    next.hidden = false;
  }
  function setHint(step) {
    hints.hidden = !step;
    hint.setAttribute('aria-expanded', String(Boolean(step)));
    game.dataset.sudokuUnit = step?.dataset.sudokuStep ?? '';
    note.textContent = step?.dataset.sudokuNote ?? '';
    steps.forEach(button => button.setAttribute('aria-pressed', String(button === step)));
  }
  function showResult(done) {
    keypad.hidden = done;
    actions.hidden = done;
    result.hidden = !done;
  }
  function check(number) {
    if (square.dataset.complete) return;
    if (number !== game.dataset.answer) {
      status.textContent = game.dataset.wrong;
      return;
    }
    square.textContent = number;
    square.dataset.complete = 'true';
    square.setAttribute('aria-label', `${game.dataset.target}: ${number}`);
    setHint();
    showResult(true);
    status.textContent = game.dataset.success;
    status.tabIndex = -1;
    status.focus({preventScroll:true});
  }
  numbers.forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => check(button.dataset.sudokuNumber));
  });
  hint.disabled = false;
  hint.addEventListener('click', () => setHint(hints.hidden ? steps[0] : undefined));
  steps.forEach(step => step.addEventListener('click', () => setHint(step)));
  reset.addEventListener('click', () => {
    delete square.dataset.complete;
    square.textContent = '?';
    square.setAttribute('aria-label', game.dataset.target);
    status.textContent = '';
    setHint();
    showResult(false);
    numbers[0].focus();
  });
}

const word = document.querySelector('.and-word');
if (word) startWordGame(word);
const sudoku = document.querySelector('.and-sudoku');
if (sudoku) startSudoku(sudoku);

const postcard = document.querySelector('.and-postcard-maker');
if (postcard) {
  const canvas = postcard.querySelector('canvas');
  const context = canvas.getContext('2d');
  const fallback = postcard.querySelector('img');
  const recipient = postcard.querySelector('[data-postcard-recipient]');
  const background = postcard.querySelector('[data-postcard-background]');
  const save = postcard.querySelector('[data-postcard-save]');
  const status = postcard.querySelector('[role="status"]');
  const pictures = new Map();
  let previewRequest = 0;

  function drawCard(picture) {
    const person = recipient.value.trim();
    const address = person ? postcard.dataset.recipientPrefix + person : postcard.dataset.recipientPrefix + postcard.dataset.recipientDefault;
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    context.fillStyle = '#fff9ec';
    context.fillRect(36, 35, 568, 257);
    context.fillStyle = '#482b21';
    context.textAlign = 'center';
    context.font = '27px Georgia, serif';
    context.fillText(address, 320, 95, 490);
    context.font = '700 45px Georgia, serif';
    context.fillText(postcard.dataset.cardTitle, 320, 157, 490);
    context.font = '27px Georgia, serif';
    postcard.dataset.cardLines.split('\n').forEach((line, index) => context.fillText(line, 320, 213 + index * 38, 490));
    canvas.setAttribute('aria-label', `${postcard.dataset.canvasLabel} · ${address}`);
  }

  async function updateCard() {
    const request = ++previewRequest;
    const theme = background.value;
    if (!pictures.has(theme)) {
      const picture = new Image();
      picture.src = `/apps/assets/android/anbu-demo-${theme}.webp`;
      pictures.set(theme, picture);
    }
    const picture = pictures.get(theme);
    save.disabled = true;
    try {
      await picture.decode();
      if (request !== previewRequest) return;
      drawCard(picture);
      canvas.hidden = false;
      fallback.hidden = true;
      status.textContent = '';
      save.disabled = false;
    } catch {
      pictures.delete(theme);
      if (request === previewRequest) status.textContent = postcard.dataset.cardError;
    }
  }

  recipient.disabled = false;
  background.disabled = false;
  recipient.addEventListener('input', updateCard);
  background.addEventListener('change', updateCard);
  save.addEventListener('click', () => {
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = 'anbu-greeting.png';
    link.click();
  });
  updateCard();
}

const calendar = document.querySelector('.and-calendar-demo');
if (calendar) {
  const days = [...calendar.querySelectorAll('[data-calendar-day]')];
  const actions = [...calendar.querySelectorAll('[data-calendar-mark]')];
  const total = calendar.querySelector('[data-calendar-total]');
  const status = calendar.querySelector('[role="status"]');
  const labels = { zero: calendar.dataset.labelZero, spent: calendar.dataset.labelSpent, none: calendar.dataset.labelNone };
  let selected = days[days.length - 1];

  function updateCalendar() {
    days.forEach(day => {
      day.setAttribute('aria-pressed', String(day === selected));
      day.setAttribute('aria-label', `${day.dataset.dateLabel} · ${labels[day.dataset.dayState]}`);
    });
    total.textContent = days.filter(day => day.dataset.dayState === 'zero').length;
    status.textContent = selected.getAttribute('aria-label');
  }

  days.forEach(day => {
    day.disabled = false;
    day.addEventListener('click', () => {
      selected = day;
      updateCalendar();
    });
  });
  actions.forEach(action => {
    action.disabled = false;
    action.addEventListener('click', () => {
      selected.dataset.dayState = action.dataset.calendarMark;
      updateCalendar();
    });
  });
}
