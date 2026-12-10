document.querySelectorAll("[data-goyorim]").forEach((practice) => {
  const ring = practice.querySelector("[data-goyorim-ring]");
  const cord = ring.querySelector(".goyorim-cord");
  const beads = Array.from(cord.querySelectorAll(".goyorim-bead"));
  const counter = ring.querySelector("[data-goyorim-count]");
  const next = practice.querySelector("[data-goyorim-next]");
  const reset = practice.querySelector("[data-goyorim-reset]");
  const result = practice.querySelector("[data-goyorim-result]");
  const resultHeading = result.querySelector("h3");
  // The Android gesture uses 32 CSS px per bead and records a crossing at 0.65.
  const pixelsPerBead = 32;
  const crossing = 0.65;
  let count = 0;
  let rotation = 0;
  let pointer = null;

  function render() {
    const complete = count === beads.length;
    counter.value = count + " / " + beads.length;
    beads.forEach((bead, index) => bead.classList.toggle("is-counted", index < count));
    cord.style.setProperty("--goyorim-turn", rotation + "deg");
    next.disabled = complete;
    result.hidden = !complete;
  }

  function turn(steps) {
    if (steps === 0 || count === beads.length) return;
    const advanced = Math.min(Math.abs(steps), beads.length - count);
    count += advanced;
    rotation += Math.sign(steps) * advanced * 360 / beads.length;
    render();
    if (count === beads.length) resultHeading.focus({ preventScroll: true });
  }

  next.addEventListener("click", () => turn(1));
  reset.addEventListener("click", () => {
    pointer = null;
    count = 0;
    rotation = 0;
    render();
    next.focus({ preventScroll: true });
  });
  ring.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    if (!event.repeat) turn(event.key === "ArrowUp" ? -1 : 1);
  });
  ring.addEventListener("pointerdown", (event) => {
    if (pointer || event.button !== 0 || count === beads.length) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    ring.setPointerCapture(event.pointerId);
  });
  ring.addEventListener("pointerup", (event) => {
    if (pointer?.id !== event.pointerId) return;
    const distance = event.clientY - pointer.y;
    const horizontal = event.clientX - pointer.x;
    pointer = null;
    if (Math.abs(horizontal) > Math.abs(distance)) return;
    const steps = Math.floor(Math.abs(distance) / pixelsPerBead + 1 - crossing);
    turn(Math.sign(distance) * steps);
  });
  for (const type of ["pointercancel", "lostpointercapture"]) {
    ring.addEventListener(type, () => { pointer = null; });
  }
  practice.querySelector("[data-goyorim-controls]").hidden = false;
  render();
});
