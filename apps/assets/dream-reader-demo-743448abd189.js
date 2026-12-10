const dream = document.querySelector("[data-dream-campaign]");

if (dream) {
  const options = Array.from(dream.querySelectorAll("[data-dream-symbol]"));
  const excerpts = Array.from(dream.querySelectorAll("[data-dream-excerpt]"));
  const result = dream.querySelector("[data-dream-result]");

  for (const option of options) {
    option.disabled = false;
    option.addEventListener("click", () => {
      const symbol = option.getAttribute("aria-expanded") === "true" ? null : option.dataset.dreamSymbol;
      for (const entry of options) entry.setAttribute("aria-expanded", String(entry.dataset.dreamSymbol === symbol));
      for (const excerpt of excerpts) excerpt.hidden = excerpt.dataset.dreamExcerpt !== symbol;
      result.hidden = symbol === null;
      const active = excerpts.find((excerpt) => !excerpt.hidden);
      if (active) active.querySelector("h3").focus();
    });
  }
}
