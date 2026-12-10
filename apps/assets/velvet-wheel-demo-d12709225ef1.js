for (const gallery of document.querySelectorAll("[data-velvet-gallery]")) {
  const overview = gallery.querySelector("[data-velvet-overview]");
  const details = gallery.querySelectorAll("[data-velvet-detail]");
  let active = null;
  let previous = null;

  function backToExhibits() {
    if (!active) return;
    active.hidden = true;
    overview.hidden = false;
    previous.focus();
    active = null;
    previous = null;
  }

  for (const link of overview.querySelectorAll("[data-velvet-open]")) {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const detail = Array.from(details).find((item) => item.dataset.velvetDetail === link.dataset.velvetOpen);
      if (!detail) return;

      event.preventDefault();
      active = detail;
      previous = link;
      overview.hidden = true;
      active.hidden = false;
      active.querySelector("h3").focus({preventScroll: true});
    });
  }

  for (const button of gallery.querySelectorAll("[data-velvet-return]")) {
    button.addEventListener("click", backToExhibits);
  }
  gallery.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !active) return;
    event.preventDefault();
    backToExhibits();
  });
}
