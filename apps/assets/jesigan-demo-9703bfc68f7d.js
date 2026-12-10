(() => {
  const demo = document.querySelector('[data-jesigan]');
  if (!demo) return;

  const part = name => demo.querySelector('[data-jesigan-' + name + ']');
  const meal = part('meal');
  const result = part('result');
  const relation = part('relation');
  const error = part('error');
  const done = part('done');
  const ledger = part('ledger');
  const undo = part('undo');
  const completedTime = part('done-time');
  const announcement = part('announcement');
  const choices = [...demo.querySelectorAll('[data-jesigan-offset]')];
  const steps = [...demo.querySelectorAll('[data-jesigan-step]')];
  const relations = { '-30': demo.dataset.before, 10: demo.dataset.rightAfter, 30: demo.dataset.after, 0: demo.dataset.without };
  const min = 4 * 60;
  const max = 11 * 60;
  const interval = 10;
  let breakfast = 7 * 60 + 50;
  let offset = 10;
  let recorded = false;

  function timeOf(minute) {
    const safe = Math.min(1439, Math.max(0, minute));
    return [Math.floor(safe / 60), safe % 60].map(part => String(part).padStart(2, '0')).join(':');
  }

  function update() {
    result.value = timeOf(breakfast + offset);
    relation.textContent = relations[offset];
    for (const choice of choices) {
      const amount = Number(choice.dataset.jesiganOffset);
      choice.setAttribute('aria-pressed', String(amount === offset));
      const time = choice.querySelector('time');
      time.dateTime = timeOf(breakfast + amount);
      time.textContent = time.dateTime;
    }
    for (const button of steps) {
      const target = breakfast + Number(button.dataset.jesiganStep);
      button.disabled = target < min || target > max;
    }
    done.hidden = recorded;
    ledger.hidden = !recorded;
  }

  function clearError() {
    meal.removeAttribute('aria-invalid');
    error.hidden = true;
    error.textContent = '';
    done.disabled = false;
  }

  function changeBreakfast(minute) {
    breakfast = minute;
    meal.value = timeOf(minute);
    clearError();
    update();
  }

  for (const step of steps) {
    step.addEventListener('click', () => changeBreakfast(breakfast + Number(step.dataset.jesiganStep)));
  }
  function readMeal(commit) {
    const text = meal.value.trim();
    const match = /^(\d{1,2}):(\d{2})$|^(\d{2})(\d{2})$/.exec(text);
    const minute = match && Number(match[2] || match[4]);
    const value = match ? Number(match[1] || match[3]) * 60 + minute : NaN;
    if (minute < 60 && value >= min && value <= max && value % interval === 0) {
      if (commit) meal.value = timeOf(value);
      breakfast = value;
      clearError();
      update();
      return;
    }
    const explain = commit || text.length >= 4;
    meal.setAttribute('aria-invalid', String(explain));
    error.hidden = !explain;
    error.textContent = explain ? demo.dataset.invalid : '';
    done.disabled = true;
  }

  meal.addEventListener('input', () => readMeal(false));
  meal.addEventListener('change', () => readMeal(true));
  meal.addEventListener('keydown', event => {
    if (event.key === 'Enter') readMeal(true);
  });
  for (const choice of choices) {
    choice.addEventListener('click', () => {
      offset = Number(choice.dataset.jesiganOffset);
      update();
    });
  }
  done.addEventListener('click', () => {
    if (meal.getAttribute('aria-invalid') === 'true') return;
    recorded = true;
    completedTime.dateTime = result.value;
    completedTime.textContent = completedTime.dateTime;
    update();
    announcement.textContent = demo.dataset.recorded;
    undo.focus();
  });
  undo.addEventListener('click', () => {
    recorded = false;
    update();
    announcement.textContent = demo.dataset.undone;
    done.focus();
  });
  part('controls').hidden = false;
  part('static').hidden = true;
  part('options').hidden = false;
  update();
})();
