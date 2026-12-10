const almanac = document.querySelector("[data-almanac-campaign]");

if (almanac) {
  const buttons = Array.from(almanac.querySelectorAll("[data-almanac-month]"));
  const months = Array.from(almanac.querySelectorAll("[data-almanac-result]"));
  function showMonth(active) {
    const target = active.dataset.almanacMonth;
    for (const button of buttons) button.setAttribute("aria-pressed", String(button === active));
    for (const month of months) month.hidden = month.dataset.almanacResult !== target;
  }

  for (const [index, button] of buttons.entries()) {
    button.disabled = false;
    button.addEventListener("click", () => showMonth(button));
    button.addEventListener("keydown", (event) => {
      const offset = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4}[event.key];
      if (offset === undefined) return;
      const adjacent = buttons[index + offset];
      if (!adjacent) return;
      event.preventDefault();
      adjacent.focus();
    });
  }
}
