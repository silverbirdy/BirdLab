(() => {
  const studio = document.querySelector("[data-anbu]");
  if (!studio) return;

  const canvas = studio.querySelector("[data-anbu-canvas]");
  const context = canvas.getContext("2d");
  const form = studio.querySelector(".anbu-form");
  const fields = studio.querySelector("[data-anbu-fields]");
  const recipient = form.elements.recipient;
  const title = form.elements.greeting;
  const message = form.elements.message;
  const save = studio.querySelector("[data-anbu-save]");
  const status = studio.querySelector("[data-anbu-status]");
  const result = studio.querySelector("[data-anbu-result]");
  const fallback = studio.querySelector("[data-anbu-fallback]");
  const preview = studio.querySelector("#anbu-preview");
  const art = new Map();
  const font = 'Georgia, AppleMyungjo, Batang, "Noto Serif CJK KR", serif';
  const maxWidth = 850;
  const segmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(studio.dataset.lang, {granularity: "grapheme"})
    : null;
  let drawing = 0;
  let exporting = false;

  if (!context || !canvas.toBlob) return;

  function wrap(text) {
    const lines = [];
    for (const paragraph of text.split(/\r?\n/)) {
      let line = "";
      for (const token of paragraph.trim().split(/\s+/)) {
        const withToken = line ? `${line} ${token}` : token;
        if (context.measureText(withToken).width <= maxWidth) {
          line = withToken;
          continue;
        }
        if (line) lines.push(line);
        line = "";
        const letters = segmenter
          ? [...segmenter.segment(token)].map(({segment}) => segment)
          : Array.from(token);
        for (const letter of letters) {
          if (line && context.measureText(line + letter).width > maxWidth) {
            lines.push(line);
            line = "";
          }
          line += letter;
        }
      }
      lines.push(line);
    }
    return lines;
  }

  function fit(text, weight, size, min, lineLimit) {
    for (let px = size; px >= min; px -= 2) {
      const family = `${weight} ${px}px ${font}`;
      context.font = family;
      const lines = wrap(text);
      if (lines.length <= lineLimit) return {family, lines, lineHeight: Math.round(px * 1.27)};
    }
    return null;
  }

  function imageFor(choice) {
    if (!art.has(choice)) {
      const picture = new Image();
      picture.src = `/apps/assets/android/anbu-campaign-bg-${choice}.webp`;
      art.set(choice, picture);
    }
    return art.get(choice);
  }

  async function render() {
    const request = ++drawing;
    const choice = form.elements.theme.value;
    const picture = imageFor(choice);
    save.disabled = true;
    result.hidden = true;
    try {
      await picture.decode();
    } catch {
      art.delete(choice);
      if (drawing === request) status.textContent = studio.dataset.imageError;
      return;
    }
    if (drawing !== request) return;

    const name = recipient.value.trim();
    const salutation = name
      ? studio.dataset.prefix + name
      : "";
    const heading = title.value.trim();
    const body = message.value.trim();
    const text = [
      salutation ? fit(salutation, 400, 46, 32, 2) : undefined,
      heading ? fit(heading, 700, 80, 46, 2) : undefined,
      body ? fit(body, 400, 48, 32, 5) : undefined,
    ];
    if (text.includes(null)) {
      status.textContent = studio.dataset.fitError;
      return;
    }

    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const blocks = text.filter(Boolean);
    if (blocks.length) {
      const used = blocks.reduce((height, block) => height + block.lineHeight * block.lines.length, 0);
      const blockHeight = Math.max(330, used + (blocks.length - 1) * 22 + 96);
      context.fillStyle = "#f9f1e2";
      context.fillRect(61, 64, 958, blockHeight);
      context.strokeStyle = "#d9c6aa";
      context.lineWidth = 2;
      context.strokeRect(78, 81, 924, blockHeight - 34);
      context.fillStyle = "#402e35";
      context.textAlign = "center";
      context.textBaseline = "middle";
      let y = 64 + (blockHeight - used - (blocks.length - 1) * 22) / 2;
      for (const block of blocks) {
        context.font = block.family;
        for (const line of block.lines) {
          context.fillText(line, canvas.width / 2, y + block.lineHeight / 2);
          y += block.lineHeight;
        }
        y += 22;
      }
    }
    canvas.setAttribute("aria-label", [studio.dataset.previewLabel, salutation, heading, body].filter(Boolean).join(" · "));
    canvas.hidden = false;
    fallback.hidden = true;
    status.textContent = "";
    save.disabled = exporting;
  }

  form.addEventListener("input", render);
  form.addEventListener("reset", () => setTimeout(render, 0));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (save.disabled) return;
    exporting = true;
    save.disabled = true;
    const request = drawing;
    canvas.toBlob((blob) => {
      exporting = false;
      if (drawing !== request) {
        render();
        return;
      }
      save.disabled = false;
      if (!blob) {
        status.textContent = studio.dataset.saveError;
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `anbu-greeting-${studio.dataset.lang}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status.textContent = studio.dataset.saved;
      result.hidden = false;
    }, "image/png");
  });

  studio.querySelector("[data-anbu-preview]").addEventListener("click", (event) => {
    event.preventDefault();
    preview.focus({preventScroll:true});
    preview.scrollIntoView({block:"start"});
  });
  studio.querySelector("[data-anbu-edit]").addEventListener("click", (event) => {
    event.preventDefault();
    recipient.focus({preventScroll:true});
    form.scrollIntoView({block:"start"});
  });
  fields.disabled = false;
  render();
})();
