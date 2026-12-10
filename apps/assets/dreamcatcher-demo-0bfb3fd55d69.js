(() => {
  const mixer = document.querySelector('[data-dreamcatcher-mixer]');
  if (!mixer) return;

  const part = (key, scope = mixer) => scope.querySelector('[data-dreamcatcher-' + key + ']');
  const Context = window.AudioContext || window.webkitAudioContext;
  const status = part('status');
  if (!Context) {
    status.textContent = mixer.dataset.unsupported;
    return;
  }

  const play = part('play');
  const stop = part('stop');
  const reset = part('reset');
  const tracks = [...mixer.querySelectorAll('[data-dreamcatcher-track]')].map(row => {
    const volume = part('volume', row);
    return {
      source: row.dataset.dreamcatcherSrc,
      volume,
      toggle: part('toggle', row),
      onoff: part('onoff', row),
      level: part('level', row),
      enabled: true,
      initial: Number(volume.value),
      buffer: null,
    };
  });
  const headroom = .68;
  let context;
  let session;
  let phase = 'idle';

  function show(text) {
    if (status.textContent.trim() !== text) status.textContent = text;
  }

  function updateControls() {
    play.disabled = phase !== 'idle';
    stop.disabled = phase === 'idle';
    mixer.dataset.dreamcatcherPhase = phase;
  }

  function levelOf(track) {
    return track.enabled ? Number(track.volume.value) / 100 * headroom : 0;
  }

  function updateTracks() {
    for (const track of tracks) {
      track.toggle.setAttribute('aria-pressed', String(track.enabled));
      track.onoff.textContent = track.enabled ? mixer.dataset.on : mixer.dataset.off;
      track.level.value = track.volume.value + '%';
      track.volume.setAttribute('aria-valuetext', track.level.value);
    }
    if (phase !== 'playing') return;

    for (const { track, gain } of session.nodes) {
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setTargetAtTime(levelOf(track), context.currentTime, .018);
    }
    if (!tracks.some(track => track.enabled)) {
      show(mixer.dataset.silent);
    } else {
      show(tracks.some(track => levelOf(track) > 0) ? mixer.dataset.playing : mixer.dataset.muted);
    }
  }

  async function prepare(track, audio, signal) {
    if (track.buffer) return track.buffer;
    const response = await fetch(track.source, { signal });
    if (!response.ok) throw new Error('Demo track request failed');
    const buffer = await audio.decodeAudioData(await response.arrayBuffer());
    if (signal.aborted) return null;
    track.buffer = buffer;
    return buffer;
  }

  function stopSession(message) {
    const previous = session;
    session = undefined;
    phase = 'idle';
    if (previous) {
      previous.controller.abort();
      for (const { source, gain } of previous.nodes) {
        source.stop();
        source.disconnect();
        gain.disconnect();
      }
    }
    updateControls();
    show(message);
  }

  async function startMix() {
    if (phase !== 'idle') return;
    if (!tracks.some(track => track.enabled)) {
      show(mixer.dataset.silent);
      return;
    }

    const active = { controller: new AbortController(), nodes: [] };
    session = active;
    phase = 'loading';
    updateControls();
    show(mixer.dataset.loading);
    try {
      context ||= new Context();
      const audio = context;
      // iOS requires resume() from the real click. The tracks are not fetched until then.
      const ready = audio.resume();
      const buffers = await Promise.all([ready, ...tracks.map(track => prepare(track, audio, active.controller.signal))]);
      if (session !== active) return;

      const startAt = audio.currentTime + .025;
      for (const [index, track] of tracks.entries()) {
        const source = audio.createBufferSource();
        source.buffer = buffers[index + 1];
        source.loop = true;
        const gain = audio.createGain();
        gain.gain.value = levelOf(track);
        source.connect(gain);
        gain.connect(audio.destination);
        source.start(startAt);
        active.nodes.push({ track, source, gain });
      }
      phase = 'playing';
      updateControls();
      updateTracks();
    } catch {
      if (session === active) stopSession(mixer.dataset.error);
    }
  }

  for (const track of tracks) {
    track.toggle.addEventListener('click', () => {
      track.enabled = !track.enabled;
      updateTracks();
      if (phase === 'idle') show(tracks.some(item => item.enabled) ? mixer.dataset.ready : mixer.dataset.silent);
    });
    track.volume.addEventListener('input', updateTracks);
  }
  play.addEventListener('click', startMix);
  stop.addEventListener('click', () => stopSession(mixer.dataset.stopped));
  reset.addEventListener('click', () => {
    stopSession(mixer.dataset.reset);
    for (const track of tracks) {
      track.enabled = true;
      track.volume.value = track.initial;
    }
    updateTracks();
  });
  window.addEventListener('pagehide', () => stopSession(mixer.dataset.stopped));

  part('controls').hidden = false;
  part('tracks').hidden = false;
  updateControls();
  updateTracks();
})();
