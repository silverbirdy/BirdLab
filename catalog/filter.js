const search = document.querySelector('[data-app-search]');
const input = search.querySelector('input');
const reset = search.querySelector('[type="reset"]');
const status = search.querySelector('[role="status"]');
const entries = [...document.querySelectorAll('[data-app-entry]')];
const sections = [...document.querySelectorAll('[data-app-list]')];
const normalize = (value) => value.normalize('NFKC').toLocaleLowerCase().trim();
const names = entries.map((entry) => normalize(entry.querySelector('div').textContent));

function filterApps() {
  const terms = normalize(input.value).split(/\s+/).filter(Boolean);
  let visible = 0;
  entries.forEach((entry, index) => {
    entry.hidden = !terms.every((term) => names[index].includes(term));
    if (!entry.hidden) visible += 1;
  });
  sections.forEach((section) => {
    section.hidden = !section.querySelector('[data-app-entry]:not([hidden])');
  });
  search.toggleAttribute("data-filtering", terms.length > 0);
  reset.hidden = !terms.length;
  status.textContent = terms.length ? search.dataset.results.replace('{count}', visible) : '';
  if (terms.length && !visible) status.textContent = search.dataset.empty;
}

search.addEventListener('submit', (event) => event.preventDefault());
search.addEventListener('reset', (event) => {
  event.preventDefault();
  input.value = '';
  filterApps();
  input.focus();
});
input.addEventListener('input', filterApps);
input.addEventListener('search', filterApps);
search.hidden = false;

if (navigator.clipboard?.writeText) {
  const feedback = document.querySelector('#copy-status');
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.hidden = false;
    const label = button.textContent;
    let timeout;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = feedback.dataset.done;
      } catch {
        button.textContent = feedback.dataset.error;
      }
      feedback.textContent = button.textContent;
      clearTimeout(timeout);
      timeout = setTimeout(() => { button.textContent = label; }, 2200);
    });
  }
}
