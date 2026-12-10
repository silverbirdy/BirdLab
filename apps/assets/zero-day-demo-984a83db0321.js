(() => {
  const demo = document.querySelector('[data-zero-demo]');
  if (!demo) return;

  const element = name => demo.querySelector('[data-zero-' + name + ']');
  const config = JSON.parse(element('config').textContent);
  const { records, baselines, labels, categories, messages, currency, locale } = config;
  const format = new Intl.NumberFormat(locale, { style: 'currency', currency });
  const digits = format.resolvedOptions().maximumFractionDigits;
  const money = minor => format.format(minor / 10 ** digits);
  const calendar = element('dates');
  const dayButtons = [...calendar.querySelectorAll('[data-zero-day]')];
  const entry = element('entry');
  const amount = element('amount');
  const category = element('category');
  const error = element('error');
  const ledger = element('ledger');
  const announce = element('announcement');
  const startDay = 18;
  const noSpendDay = 19;
  let selected = startDay;
  let calendarRecords = copyRecords();

  function copyRecords() {
    return records.map(record => ({ ...record, expenses: record.expenses.map(expense => ({ ...expense })) }));
  }

  function dailyBaseline(day) {
    let first = null;
    let active = null;
    for (const baseline of baselines) {
      if (!first || baseline.from < first.from) first = baseline;
      if (baseline.from <= day && (!active || baseline.from > active.from)) active = baseline;
    }
    return (active || first)?.amount || 0;
  }

  function renderCalendar() {
    for (const button of dayButtons) {
      const day = Number(button.dataset.zeroDay);
      const kind = calendarRecords[day - 1].kind;
      button.dataset.zeroKind = kind;
      button.tabIndex = day === selected ? 0 : -1;
      button.setAttribute('aria-pressed', String(day === selected));
      button.setAttribute('aria-label', button.dataset.zeroDate + ', ' + labels[kind]);
    }
  }

  function updateSummary() {
    let spent = 0;
    let saved = 0;
    let successful = 0;
    for (const record of calendarRecords) {
      spent += record.expenses.reduce((sum, expense) => sum + expense.amount, 0);
      if (record.kind === 'nospend') {
        successful += 1;
        saved += dailyBaseline(record.date);
      }
    }
    const count = locale === 'ko-KR' ? '무지출 ' + successful + '일' :
      successful + (successful === 1 ? ' no-spend day' : ' no-spend days');
    element('saved').textContent = money(saved);
    element('spending').textContent = money(spent);
    element('count').textContent = count;
  }

  function renderEntries(record) {
    ledger.replaceChildren();
    for (const [index, expense] of record.expenses.entries()) {
      const row = document.createElement('li');
      const label = document.createElement('span');
      const value = document.createElement('strong');
      label.textContent = categories[expense.category];
      value.textContent = money(expense.amount);
      row.append(label, value);
      if (record.date === startDay) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.dataset.zeroRemove = String(index);
        remove.textContent = messages.delete;
        remove.setAttribute('aria-label', messages.delete + ' ' + label.textContent + ' ' + value.textContent);
        row.append(remove);
      }
      ledger.append(row);
    }
    ledger.hidden = record.expenses.length === 0;
  }

  function clearError() {
    error.textContent = '';
    error.hidden = true;
    amount.removeAttribute('aria-invalid');
  }

  function showError(text) {
    error.textContent = text;
    error.hidden = false;
    amount.setAttribute('aria-invalid', 'true');
    amount.focus();
  }

  function renderDay() {
    const record = calendarRecords[selected - 1];
    const target = dayButtons[selected - 1];
    element('selected-date').textContent = target.dataset.zeroDate;
    const status = element('selected-kind');
    status.textContent = labels[record.kind];
    status.dataset.zeroKind = record.kind;
    entry.hidden = selected !== startDay;
    element('clear').hidden = selected !== noSpendDay || record.kind !== 'nospend';
    element('mark').hidden = selected !== noSpendDay || record.kind !== 'unrecorded';
    const note = element('selection-note');
    note.hidden = selected === startDay || selected === noSpendDay;
    note.textContent = messages.readOnly;
    element('next').hidden = selected !== startDay;
    renderEntries(record);
  }

  function update() {
    renderCalendar();
    renderDay();
    updateSummary();
  }

  function select(day, focus = false) {
    selected = day;
    amount.value = '';
    clearError();
    announce.textContent = '';
    renderCalendar();
    renderDay();
    if (focus) dayButtons[day - 1].focus();
  }

  function toMinor(raw) {
    const places = digits === 0 ? '' : '(?:\\.\\d{1,2})?';
    const pattern = new RegExp('^(?:\\d+|\\d{1,3}(?:,\\d{3})+)' + places + '$');
    if (!pattern.test(raw)) return 0;
    const [whole, fraction = ''] = raw.replaceAll(',', '').split('.');
    return Number(whole) * (10 ** digits) + Number(fraction.padEnd(digits, '0'));
  }

  calendar.addEventListener('click', event => {
    const button = event.target.closest('[data-zero-day]');
    if (button) select(Number(button.dataset.zeroDay));
  });
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
  calendar.addEventListener('keydown', event => {
    if (!(event.key in offsets)) return;
    event.preventDefault();
    const target = selected + offsets[event.key];
    if (target >= 1 && target <= dayButtons.length) select(target, true);
  });
  amount.addEventListener('input', clearError);
  entry.addEventListener('submit', event => {
    event.preventDefault();
    if (selected !== startDay) return;
    const value = toMinor(amount.value.trim());
    if (value <= 0) {
      showError(messages.invalid);
      return;
    }
    if (!Number.isSafeInteger(value) || value > 1000000000) {
      showError(messages.tooHigh);
      return;
    }
    const record = calendarRecords[selected - 1];
    record.expenses.push({ amount: value, category: category.value });
    if (record.kind !== 'rest') record.kind = 'spent';
    amount.value = '';
    clearError();
    update();
    announce.textContent = messages.added;
  });
  ledger.addEventListener('click', event => {
    const remove = event.target.closest('[data-zero-remove]');
    if (!remove || selected !== startDay) return;
    const record = calendarRecords[selected - 1];
    record.expenses.splice(Number(remove.dataset.zeroRemove), 1);
    if (record.kind === 'spent' && !record.expenses.length) record.kind = 'unrecorded';
    update();
    announce.textContent = messages.removed;
    amount.focus();
  });

  function setNoSpend(kind, message, nextControl) {
    if (selected !== noSpendDay) return;
    calendarRecords[selected - 1].kind = kind;
    update();
    announce.textContent = message;
    element(nextControl).focus();
  }

  element('clear').addEventListener('click', () => setNoSpend('unrecorded', messages.cleared, 'mark'));
  element('mark').addEventListener('click', () => setNoSpend('nospend', messages.marked, 'clear'));
  element('next').addEventListener('click', () => select(noSpendDay, true));
  const reset = element('reset');
  reset.addEventListener('click', () => {
    calendarRecords = copyRecords();
    category.selectedIndex = 0;
    select(startDay);
    updateSummary();
    announce.textContent = messages.reset;
  });
  reset.hidden = false;
  update();
})();
