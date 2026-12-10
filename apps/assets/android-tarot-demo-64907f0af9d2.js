(() => {
  const table = document.querySelector("[data-tarot]");
  if (!table) return;
  const get = (name, area = table) => area.querySelector(`[data-tarot-${name}]`);
  const controls = get("controls");
  const cardButtons = [...controls.querySelectorAll("[data-tarot-pick]")];
  const slots = [...table.querySelectorAll("[data-tarot-slot]")];
  const readings = [...table.querySelectorAll("[data-tarot-reading]")];
  const summary = get("reading-section");
  const status = get("status");
  let cards;
  let deck;
  let first = 0;
  let selected = [];

  function shuffle() {
    const order = cards.slice();
    for (let index = order.length - 1; index > 0; index -= 1) {
      const random = Math.floor(Math.random() * (index + 1));
      [order[index], order[random]] = [order[random], order[index]];
    }
    return order;
  }

  function updateDeck() {
    const last = Math.min(first + cardButtons.length, deck.length);
    get("range").textContent = table.dataset.section.replace("{start}", String(first + 1)).replace("{end}", String(last));
    get("previous").disabled = first === 0;
    get("next").disabled = last === deck.length;
    cardButtons.forEach((button, index) => {
      const position = first + index;
      button.hidden = position >= deck.length;
      if (button.hidden) return;
      const alreadyUsed = selected.some((item) => item.position === position);
      const name = alreadyUsed ? table.dataset.selected : table.dataset.pick;
      button.setAttribute("aria-label", name.replace("{number}", String(position + 1)));
      button.setAttribute("aria-disabled", String(alreadyUsed));
      get("pick-number", button).textContent = String(position + 1);
    });
  }

  function updateSlots() {
    slots.forEach((slot, index) => {
      const item = selected[index];
      const art = get("face", slot);
      const name = get("card-title", slot);
      get("empty", slot).hidden = !!item;
      art.hidden = !item;
      if (item) {
        art.src = item.card.image;
        art.classList.toggle("tarot-reversed", !item.upright);
        name.textContent = `${item.card.name} · ${item.direction}`;
      } else {
        art.removeAttribute("src");
        art.classList.remove("tarot-reversed");
        name.textContent = "";
      }
    });
  }

  function reset() {
    deck = shuffle();
    selected = [];
    first = 0;
    summary.hidden = true;
    controls.hidden = false;
    status.textContent = table.dataset.wait;
    updateSlots();
    updateDeck();
  }

  function reveal() {
    selected.forEach((item, index) => {
      const reading = readings[index];
      const detail = item.upright ? item.card.upright : item.card.reversed;
      get("reading-card", reading).textContent = ` · ${item.card.name} · ${item.direction}`;
      get("theme", reading).textContent = detail.theme;
      get("keywords", reading).textContent = detail.keywords.join(" · ");
    });
    controls.hidden = true;
    summary.hidden = false;
    const heading = summary.querySelector("h3");
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: "nearest"});
  }

  cardButtons.forEach((button, localIndex) => {
    button.addEventListener("click", () => {
      const position = first + localIndex;
      if (!deck[position] || selected.length === slots.length || selected.some((item) => item.position === position)) return;
      const card = deck[position];
      const upright = Math.random() < 0.5;
      const direction = upright ? table.dataset.upright : table.dataset.reversed;
      selected.push({card, upright, direction, position});
      updateSlots();
      updateDeck();
      const slot = slots[selected.length - 1];
      status.textContent = table.dataset.announce
        .replace("{position}", slot.querySelector("figcaption").textContent)
        .replace("{name}", card.name).replace("{direction}", direction)
        .replace("{count}", String(selected.length));
      if (selected.length === slots.length) reveal();
    });
  });

  get("previous").addEventListener("click", () => {
    first = Math.max(0, first - cardButtons.length);
    updateDeck();
    if (get("previous").disabled) (cardButtons.find((button) => button.getAttribute("aria-disabled") === "false") || get("next")).focus({preventScroll: true});
  });
  get("next").addEventListener("click", () => {
    if (first + cardButtons.length >= deck.length) return;
    first += cardButtons.length;
    updateDeck();
    if (get("next").disabled) (cardButtons.find((button) => button.getAttribute("aria-disabled") === "false") || get("previous")).focus({preventScroll: true});
  });
  table.querySelectorAll("[data-tarot-reset]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!cards) return;
      reset();
      focusSpread();
    });
  });
  function focusSpread() {
    const destination = summary.hidden ? document.querySelector("#tarot-draw-heading") : summary.querySelector("h3");
    destination.focus({preventScroll: true});
    destination.scrollIntoView({block: "start"});
  }
  get("start").addEventListener("click", (event) => {
    if (!cards) return;
    event.preventDefault();
    focusSpread();
  });

  fetch(table.dataset.deck)
    .then((response) => {
      if (!response.ok) throw new Error("deck unavailable");
      return response.json();
    })
    .then((loaded) => { cards = loaded; reset(); })
    .catch(() => { status.textContent = table.dataset.loadError; });
})();
