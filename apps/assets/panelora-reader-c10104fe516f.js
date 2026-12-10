const reader = document.querySelector('[data-panelora-reader]');
const book = reader.querySelector('[data-panelora-book]');
const library = reader.querySelector('[data-panelora-library]');
const closeBook = reader.querySelector('[data-panelora-close]');
const openBook = reader.querySelector('[data-panelora-open]');
const turns = [...reader.querySelectorAll('[data-panelora-turn]')];
const pages = [...reader.querySelectorAll('[data-panelora-image]')];
const pageNumber = reader.querySelector('[data-panelora-page] b');
const lastPage = reader.querySelector('[data-panelora-saved]');
const storageMessage = reader.querySelector('[data-panelora-storage]');
const storageKey = 'panelora:paper-lanterns:page';
let page = 1;

try {
  if (localStorage.getItem(storageKey) === '2') page = 2;
} catch {
  // Reading still works when browser storage is unavailable.
}

function showPage() {
  pages.forEach((image, index) => { image.hidden = index + 1 !== page; });
  turns[0].disabled = page === 1;
  turns[1].disabled = page === pages.length;
  pageNumber.textContent = page;
  lastPage.textContent = page;
  try {
    localStorage.setItem(storageKey, String(page));
    storageMessage.hidden = false;
  } catch {
    storageMessage.hidden = true;
  }
}

turns.forEach(button => button.addEventListener('click', () => {
  page += Number(button.dataset.paneloraTurn);
  showPage();
  if (button.disabled) turns.find(turn => !turn.disabled)?.focus();
}));

closeBook.addEventListener('click', () => {
  book.hidden = true;
  library.hidden = false;
  openBook.focus();
});

openBook.addEventListener('click', () => {
  library.hidden = true;
  book.hidden = false;
  closeBook.focus();
});

showPage();
reader.querySelector('[data-panelora-controls]').hidden = false;
