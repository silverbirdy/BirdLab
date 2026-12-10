(() => {
  const calculator = document.querySelector('[data-quit-calc]');
  if (!calculator) return;

  const form = calculator.querySelector('[data-quit-form]');
  const dateInput = form.querySelector('[data-quit-date]');
  const timeInput = form.querySelector('[data-quit-time]');
  const amountInput = form.querySelector('[data-quit-amount]');
  const sizeInput = form.querySelector('[data-quit-size]');
  const priceInput = form.querySelector('[data-quit-price]');
  const fields = [dateInput, timeInput, amountInput, sizeInput, priceInput];
  const dateLabel = calculator.querySelector('[data-quit-reference]');
  const source = calculator.querySelector('[data-quit-context]');
  const elapsedOutput = calculator.querySelector('[data-quit-elapsed]');
  const savingsOutput = calculator.querySelector('[data-quit-savings]');
  const skippedOutput = calculator.querySelector('[data-quit-skipped]');
  const status = calculator.querySelector('[data-quit-status]');
  const { locale, currency } = calculator.dataset;
  const currencyFormat = new Intl.NumberFormat(locale, { style: 'currency', currency });
  const referenceFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const integerFormat = new Intl.NumberFormat(locale);
  const currencyDigits = currencyFormat.resolvedOptions().maximumFractionDigits;
  const currencyScale = 10n ** BigInt(currencyDigits);
  const dayMillis = 86_400_000;
  const daySeconds = 86_400n;
  const largestAmount = 9_223_372_036_854_775_807n;
  let reference = Math.floor(Date.now() / 60_000) * 60_000;
  let isExample = true;

  function inputStrings(date) {
    const pad = n => String(n).padStart(2, '0');
    return [
      `${String(date.getFullYear()).padStart(4, '0')}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      `${pad(date.getHours())}:${pad(date.getMinutes())}`,
    ];
  }

  function selectedStart() {
    const date = dateInput.value;
    const time = timeInput.value;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
    const value = new Date(`${date}T${time}:00`);
    if (!Number.isFinite(value.getTime())) return null;
    const [actualDate, actualTime] = inputStrings(value);
    return date === actualDate && time === actualTime ? value.getTime() : null;
  }

  function count(input) {
    if (!/^\d{1,4}$/.test(input.value) || !input.validity.valid) return null;
    return Number(input.value);
  }

  function priceInMinorUnits(input) {
    if (!/^\d{1,19}(\.\d{1,2})?$/.test(input.value)) return null;
    const [major, fraction = ''] = input.value.split('.');
    if (fraction.length > currencyDigits) return null;
    const amount = BigInt(major) * currencyScale + BigInt(fraction.padEnd(currencyDigits, '0') || '0');
    return amount <= largestAmount ? amount : null;
  }

  function estimate(start, cigarettes, packSize, packPrice) {
    const elapsed = Math.max(0, reference - start);
    const interval = cigarettes > 0 ? Math.floor(dayMillis / cigarettes) : 0;
    const skipped = interval > 0 ? Math.floor(elapsed / interval) : 0;
    const seconds = BigInt(Math.floor(elapsed / 1000));
    const saved = seconds * packPrice * BigInt(cigarettes) / (BigInt(packSize) * daySeconds);
    return { elapsed, skipped, savings: saved > largestAmount ? largestAmount : saved };
  }

  function formatMoney(amount) {
    const major = amount / currencyScale;
    const fraction = (amount % currencyScale).toString().padStart(currencyDigits, '0');
    return currencyFormat.formatToParts(major).map(part => part.type === 'fraction' ? fraction : part.value).join('');
  }

  function formatTime(elapsed) {
    const minutes = Math.floor(elapsed / 60_000);
    const dayCount = Math.floor(minutes / 1440);
    const hours = Math.floor(minutes / 60) % 24;
    const remainingMinutes = minutes % 60;
    const parts = [
      [dayCount, calculator.dataset.day],
      [hours, calculator.dataset.hour],
      [remainingMinutes, calculator.dataset.minute],
    ];
    return parts.map(([value, suffix]) => integerFormat.format(value) + (locale === 'ko-KR' ? '' : ' ') + suffix).join(' ');
  }

  function validation(field, invalid) {
    if (invalid) {
      field.setAttribute('aria-invalid', 'true');
      field.setAttribute('aria-errormessage', 'quit-validation');
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-errormessage');
    }
  }

  function show() {
    const start = selectedStart();
    const cigarettes = count(amountInput);
    const packSize = count(sizeInput);
    const packPrice = priceInMinorUnits(priceInput);
    const invalid = [
      ...(start === null ? [dateInput, timeInput] : []),
      ...(cigarettes === null ? [amountInput] : []),
      ...(packSize === null || packSize < 1 ? [sizeInput] : []),
      ...(packPrice === null ? [priceInput] : []),
    ];
    for (const field of fields) validation(field, invalid.includes(field));

    dateLabel.dateTime = new Date(reference).toISOString();
    dateLabel.textContent = referenceFormat.format(reference);
    source.textContent = isExample ? calculator.dataset.example : calculator.dataset.own;
    if (invalid.length) {
      elapsedOutput.textContent = savingsOutput.textContent = skippedOutput.textContent = '—';
      status.textContent = calculator.dataset.error;
      return invalid[0];
    }

    const result = estimate(start, cigarettes, packSize, packPrice);
    elapsedOutput.textContent = formatTime(result.elapsed);
    savingsOutput.textContent = formatMoney(result.savings);
    skippedOutput.textContent = integerFormat.format(result.skipped);
    status.textContent = start > reference ? calculator.dataset.future : '';
    return null;
  }

  function setExample() {
    const [date, time] = inputStrings(new Date(reference - 3 * dayMillis));
    dateInput.value = date;
    timeInput.value = time;
    amountInput.value = '15';
    sizeInput.value = '20';
    priceInput.value = calculator.dataset.price;
    isExample = true;
    show();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    reference = Math.floor(Date.now() / 60_000) * 60_000;
    const invalid = show();
    if (invalid) {
      invalid.focus();
    } else if (!status.textContent) {
      status.textContent = [elapsedOutput, savingsOutput, skippedOutput].map(output =>
        `${output.previousElementSibling.textContent} ${output.textContent}`).join(' · ');
    }
  });

  form.addEventListener('input', event => {
    if (!fields.includes(event.target)) return;
    isExample = false;
    show();
  });

  calculator.querySelector('[data-quit-reset]').addEventListener('click', () => {
    reference = Math.floor(Date.now() / 60_000) * 60_000;
    setExample();
  });

  setExample();
  calculator.querySelector('[data-quit-enhanced]').hidden = false;
})();
