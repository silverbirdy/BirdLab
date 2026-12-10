for (const demo of document.querySelectorAll("[data-sipotter]")) {
  const controls = demo.querySelector("[data-sipotter-controls]");
  const display = demo.querySelector("[data-sipotter-total]");
  const status = demo.querySelector("[data-sipotter-status]");
  const undo = demo.querySelector("[data-sipotter-undo]");
  const reset = demo.querySelector("[data-sipotter-reset]");
  const firstCup = controls.querySelector("[data-sipotter-add]");
  const entries = [];
  const formatter = new Intl.NumberFormat(document.documentElement.lang);
  // An internal scene scale for this sample, independent of anyone's intake.
  const sampleScale = 1000;
  // Match Android's RiverLevel.of and OtterPoses.resting for an awake otter.
  const floatProgress = 0.1;
  const floatLevel = 0.2;
  const highestLevel = 1.04;
  let total = 0;

  function render(action, amount) {
    const progress = total / sampleScale;
    let level;
    if (progress <= floatProgress) {
      level = progress / floatProgress * floatLevel;
    } else if (progress <= 1) {
      level = floatLevel + (progress - floatProgress) / (1 - floatProgress) * (1 - floatLevel);
    } else {
      level = Math.min(1 + (progress - 1) * 0.1, highestLevel);
    }

    const pose = progress >= 1 ? "happy" : progress >= floatProgress ? "float" : "empty";
    demo.dataset.pose = pose;
    demo.style.setProperty("--sipotter-rise", String(level));
    display.textContent = formatter.format(total);
    status.textContent = [
      demo.dataset[action].replace("{amount}", formatter.format(amount)),
      demo.dataset[pose],
    ].join(" · ");
    undo.disabled = !entries.length;
    reset.disabled = !entries.length;
  }

  for (const button of controls.querySelectorAll("[data-sipotter-add]")) {
    button.addEventListener("click", () => {
      const amount = Number(button.dataset.sipotterAdd);
      entries.push(amount);
      total += amount;
      render("added", amount);
    });
  }
  undo.addEventListener("click", (event) => {
    const amount = entries.pop();
    total -= amount;
    render("removed", amount);
    if (event.detail === 0 && undo.disabled) firstCup.focus();
  });
  reset.addEventListener("click", (event) => {
    entries.length = 0;
    total = 0;
    render("cleared", 0);
    if (event.detail === 0) firstCup.focus();
  });
  controls.hidden = false;
}
