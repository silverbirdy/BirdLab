(() => {
  const replay = document.querySelector("[data-signal-replay]");
  if (!replay) return;

  const find = (name) => replay.querySelector(`[data-signal-${name}]`);
  const consolePanel = find("console");
  const action = find("action");
  const place = find("place");
  const restart = find("reset");
  const field = find("field");
  const tiles = [...replay.querySelectorAll("[data-signal-tile]")];

  const media = "/apps/assets/android/signal-keep-campaign-board-";
  const rehearsal = [
    { board: "reel", action: "Spin the reel",
      description: "Three lanes at Lantern Shoal, with a Warden guarding the middle lane.",
      instruction: "The middle lane already has a Warden. Spin once to reveal the recorded choices." },
    { board: "reel", action: "Select the Warden",
      description: "Three lanes at Lantern Shoal, with a Warden guarding the middle lane.",
      instruction: "This spin drew Warden, Lancer and Lancer. Follow the recorded Warden at zero scrap. It costs 2 in the workshop." },
    { board: "reel", action: "",
      description: "Three lanes at Lantern Shoal, with the empty top lane ready for Warden.",
      instruction: "Place the free Warden on the highlighted pad in lane I." },
    { board: "deployed", action: "Send wave",
      description: "Wardens now hold the top and middle lanes. The bottom lane is open.",
      instruction: "The free placement leaves 8 scrap. Send the wave with Wardens in lanes I and II." },
    { board: "wave", action: "See wave result",
      description: "A captured frame of the wave in motion. All three lanes have their own Surge buttons in the app.",
      instruction: "The Wardens block the top two lanes. During battle the Android game lets you Surge a lane once." },
    { board: "cleared", action: "",
      description: "The Android Wave Cleared screen with +2 scrap and three supplies.",
      instruction: "Wave cleared. This run gained 2 scrap and finished with 10 of 12 hull." },
  ];
  const ready = rehearsal.map(({ board }) => {
    const preview = new Image();
    preview.src = `${media}${board}.webp`;
    return preview;
  });
  let step = 0;

  function render(moveFocus = false) {
    const state = rehearsal[step];
    const done = step === rehearsal.length - 1;
    const currentAsset = ready[step].getAttribute("src");
    if (field.getAttribute("src") !== currentAsset) field.src = currentAsset;
    field.alt = state.description;
    field.parentElement.classList.toggle("signal-field-cleared", done);
    field.parentElement.classList.toggle("signal-field-placing", step === 2);
    find("hull").textContent = done ? "10 / 12" : "12 / 12";
    find("scrap").textContent = done ? "10" : "8";
    find("status").textContent = state.instruction;
    find("status").hidden = done;

    tiles.forEach((tile, i) => {
      tile.querySelector("span").hidden = step !== 0;
      tile.querySelector("img").hidden = step === 0;
      tile.querySelector("strong").hidden = step === 0;
      tile.classList.toggle("signal-tile-selected", i === 0 && step > 1);
    });
    action.hidden = !state.action;
    action.textContent = state.action;
    place.hidden = step !== 2;
    restart.hidden = step === 0;
    find("result").hidden = !done;
    find("capture").href = step === 0 ? "#signal-android-proof" : `#signal-proof-${state.board}`;
    if (moveFocus) {
      const focus = done ? find("result-head") : step === 2 ? place : action;
      focus.focus({ preventScroll: true });
      if (step === 2 || done || !focus.getBoundingClientRect().height) {
        focus.scrollIntoView({ block: "nearest" });
      }
    }
  }

  action.addEventListener("click", () => {
    if (step === 2 || step >= rehearsal.length - 1) return;
    step += 1;
    render(true);
  });
  place.addEventListener("click", () => {
    if (step !== 2) return;
    step += 1;
    render(true);
    action.scrollIntoView({ block: "nearest" });
  });
  restart.addEventListener("click", () => {
    step = 0;
    render(true);
    action.scrollIntoView({ block: "nearest" });
  });

  render();
  consolePanel.hidden = false;
})();
