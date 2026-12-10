document.querySelectorAll("[data-pfd]").forEach((demo) => {
  const inspections = Array.from(demo.querySelectorAll("[data-pfd-inspect]"), (button) => ({
    button,
    note: demo.querySelector("#" + button.getAttribute("aria-controls"))
  }));
  const phases = Array.from(demo.querySelectorAll("[data-pfd-phase]"));
  const board = demo.querySelector("[data-pfd-board]");
  const replayRecorded = demo.querySelector('[data-pfd-next="live"]');
  demo.querySelectorAll("[data-pfd-controls]").forEach((control) => {
    control.hidden = false;
  });

  function explainTactic(name) {
    board.dataset.pfdView = name;
    inspections.forEach(({ button, note }) => {
      const expanded = button.dataset.pfdInspect === name;
      button.setAttribute("aria-expanded", String(expanded));
      note.hidden = !expanded;
    });
  }

  function showPhase(name) {
    const next = phases.find((phase) => phase.dataset.pfdPhase === name);
    phases.forEach((phase) => {
      phase.hidden = phase !== next;
    });
    if (name === "tactics") {
      explainTactic("");
      replayRecorded.focus();
      return;
    }
    next.querySelector(".pfd-state").focus();
  }

  inspections.forEach(({ button }) => {
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      explainTactic(expanded ? "" : button.dataset.pfdInspect);
    });
  });
  demo.querySelectorAll("[data-pfd-next]").forEach((button) => {
    button.addEventListener("click", () => showPhase(button.dataset.pfdNext));
  });
});
