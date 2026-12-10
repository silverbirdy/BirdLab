// Trace the four engraved curves on the bundled porcelain illustration.
const engravedPaths = {
  life: [
    [299, 322],
    [251, 337, 228, 365, 215, 398],
    [199, 439, 200, 478, 221, 503],
    [239, 522, 263, 527, 277, 524],
  ],
  heart: [
    [78, 347],
    [95, 329, 118, 343, 139, 339],
    [165, 338, 189, 328, 204, 318],
    [221, 309, 234, 294, 244, 275],
  ],
  head: [
    [78, 402],
    [97, 373, 126, 387, 160, 374],
    [194, 360, 229, 335, 259, 324],
    [273, 319, 283, 313, 290, 306],
  ],
  fate: [
    [205, 257],
    [197, 271, 202, 304, 200, 335],
    [200, 384, 197, 420, 192, 455],
    [191, 488, 184, 509, 168, 521],
  ],
};

for (const guide of document.querySelectorAll("[data-palm-guide]")) {
  const controls = guide.querySelector("[data-palm-controls]");
  const buttons = Array.from(guide.querySelectorAll("[data-palm-line]"));
  const clear = guide.querySelector("[data-palm-clear]");
  const name = guide.querySelector("[data-palm-name]");
  const description = guide.querySelector("[data-palm-description]");
  const canvas = guide.querySelector("[data-palm-canvas]");
  const context = canvas.getContext("2d");
  if (!context) continue;

  context.scale(2, 2);
  context.lineCap = "round";
  context.lineJoin = "round";

  function render(selected) {
    context.clearRect(0, 0, 433, 650);
    for (const button of buttons) button.setAttribute("aria-pressed", String(button === selected));
    clear.disabled = !selected;
    name.textContent = selected?.textContent ?? "";
    description.textContent = selected?.dataset.palmDetail ?? guide.dataset.ready;
    if (!selected) return;

    const [start, ...segments] = engravedPaths[selected.dataset.palmLine];
    context.beginPath();
    context.moveTo(...start);
    for (const segment of segments) context.bezierCurveTo(...segment);
    context.lineWidth = 10;
    context.strokeStyle = "#fff0cb";
    context.stroke();
    context.lineWidth = 5;
    context.strokeStyle = "#18534f";
    context.stroke();
  }

  for (const button of buttons) button.addEventListener("click", () => render(button));
  clear.addEventListener("click", () => {
    const previous = buttons.find((button) => button.getAttribute("aria-pressed") === "true");
    render(null);
    previous?.focus();
  });
  controls.hidden = false;
}
