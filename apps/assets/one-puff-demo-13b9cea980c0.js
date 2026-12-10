(() => {
  const gallery = document.querySelector('[data-puff-gallery]');
  if (!gallery) return;

  const scenes = [...gallery.querySelectorAll('[data-puff-scene]')];
  const frames = [...gallery.querySelectorAll('[data-puff-frame]')];
  const light = gallery.querySelector('[data-puff-light]');
  const reset = gallery.querySelector('[data-puff-reset]');
  const status = gallery.querySelector('[data-puff-status]');
  let selected = 'coast';
  let dimmed = false;

  function render() {
    for (const control of scenes) {
      control.setAttribute('aria-pressed', String(control.dataset.puffScene === selected));
    }
    for (const frame of frames) {
      frame.hidden = frame.dataset.puffFrame !== selected;
    }
    gallery.dataset.dimmed = String(dimmed);
    light.setAttribute('aria-pressed', String(dimmed));
    reset.disabled = selected === 'coast' && !dimmed;
    const name = gallery.dataset[selected + 'Label'];
    const brightness = dimmed ? gallery.dataset.dimmedLabel : gallery.dataset.originalLabel;
    status.textContent = `${name} · ${brightness}`;
  }

  for (const control of scenes) {
    control.disabled = false;
    control.addEventListener('click', () => {
      selected = control.dataset.puffScene;
      render();
    });
  }
  light.disabled = false;
  light.addEventListener('click', () => {
    dimmed = !dimmed;
    render();
  });
  reset.addEventListener('click', () => {
    selected = 'coast';
    dimmed = false;
    render();
    scenes[0].focus({preventScroll: true});
  });

  render();
})();
