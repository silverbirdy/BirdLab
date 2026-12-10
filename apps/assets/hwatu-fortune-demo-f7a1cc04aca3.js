"use strict";

const hwatuCampaign = document.querySelector("[data-hwatu-campaign]");

if (hwatuCampaign) {
  const selectionSize = 3;
  const choices = [...hwatuCampaign.querySelectorAll("[data-hwatu-card]")];
  const results = new Map(
    [...hwatuCampaign.querySelectorAll("[data-hwatu-result]")]
      .map(result => [result.dataset.hwatuResult, result])
  );
  const list = hwatuCampaign.querySelector(".hwatu-results");
  const count = hwatuCampaign.querySelector("[data-hwatu-count]");
  const status = hwatuCampaign.querySelector("[data-hwatu-status]");
  const reset = hwatuCampaign.querySelector("[data-hwatu-reset]");
  const next = hwatuCampaign.querySelector("[data-hwatu-next]");
  const originalLabels = new Map(choices.map(choice => [choice, choice.getAttribute("aria-label")]));
  const cardBack = choices[0].querySelector("img").getAttribute("src");
  const selected = new Set();

  choices.forEach(choice => {
    choice.disabled = false;

    choice.addEventListener("click", () => {
      const key = choice.dataset.hwatuCard;
      if (selected.has(key) || selected.size === selectionSize) return;

      selected.add(key);
      choice.querySelector("img").src = choice.dataset.face;
      choice.setAttribute("aria-label", choice.dataset.name);
      choice.setAttribute("aria-disabled", "true");
      choice.classList.add("hwatu-card-open");
      const result = results.get(key);
      result.hidden = false;
      list.append(result);

      const remaining = selectionSize - selected.size;
      count.textContent = `${selected.size} / ${selectionSize}`;
      const update = remaining ? status.dataset.remaining.replace("{n}", remaining) : status.dataset.done;
      status.textContent = `${choice.dataset.name} · ${update}`;
      reset.disabled = false;

      if (remaining === 0) {
        choices.forEach(card => card.setAttribute("aria-disabled", "true"));
        next.hidden = false;
      }
    });
  });

  reset.addEventListener("click", () => {
    selected.clear();
    choices.forEach(choice => {
      choice.querySelector("img").src = cardBack;
      choice.removeAttribute("aria-disabled");
      choice.setAttribute("aria-label", originalLabels.get(choice));
      choice.classList.remove("hwatu-card-open");
      results.get(choice.dataset.hwatuCard).hidden = true;
    });
    count.textContent = `0 / ${selectionSize}`;
    status.textContent = status.dataset.start;
    next.hidden = true;
    choices[0].focus();
    reset.disabled = true;
  });
}
