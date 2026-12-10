const demo = document.querySelector("[data-reply-campaign]");

if (demo) {
  const sceneButtons = Array.from(demo.querySelectorAll("[data-reply-scene]"));
  const toneButtons = Array.from(demo.querySelectorAll("[data-reply-tone]"));
  const message = demo.querySelector("[data-reply-message]");
  const output = demo.querySelector("[data-reply-output]");
  const copy = demo.querySelector("[data-reply-copy]");
  const status = demo.querySelector("[data-reply-status]");
  const sources = new Map(Array.from(demo.querySelectorAll("[data-reply-source]"), (item) => [item.dataset.replySource, item]));
  let scene = sceneButtons[0].dataset.replyScene;
  let tone = toneButtons[0].dataset.replyTone;
  let revision = 0;

  function showReply() {
    const source = sources.get(scene);
    message.textContent = source.querySelector("[data-reply-source-message]").textContent;
    output.value = source.querySelector(`[data-reply-source-draft="${tone}"]`).textContent;
    for (const control of sceneButtons) control.setAttribute("aria-pressed", String(control.dataset.replyScene === scene));
    for (const control of toneButtons) control.setAttribute("aria-pressed", String(control.dataset.replyTone === tone));
    status.dataset.visible = "false";
    status.textContent = `${demo.dataset.updated} ${output.value}`;
    revision += 1;
  }

  for (const control of sceneButtons) {
    control.disabled = false;
    control.addEventListener("click", () => {
      if (scene === control.dataset.replyScene) return;
      scene = control.dataset.replyScene;
      showReply();
    });
  }
  for (const control of toneButtons) {
    control.disabled = false;
    control.addEventListener("click", () => {
      if (tone === control.dataset.replyTone) return;
      tone = control.dataset.replyTone;
      showReply();
    });
  }

  copy.disabled = false;
  copy.addEventListener("click", async () => {
    const current = revision;
    status.dataset.visible = "false";
    status.textContent = "";
    try {
      await navigator.clipboard.writeText(output.value);
      if (current === revision) {
        status.dataset.visible = "true";
        status.textContent = demo.dataset.copied;
      }
    } catch {
      if (current !== revision) return;
      output.focus();
      output.select();
      status.dataset.visible = "true";
      status.textContent = demo.dataset.copyFallback;
    }
  });
}
