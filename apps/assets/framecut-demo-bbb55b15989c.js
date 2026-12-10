const editor = document.querySelector('[data-framecut-demo]');
const length = Number(editor.dataset.duration);
const movie = editor.querySelector('video');
const caption = editor.querySelector('[data-frame-subtitle]');
const controls = editor.querySelector('[data-frame-controls]');
const cueButtons = [...editor.querySelectorAll('[data-frame-cue]')];
const text = editor.querySelector('[data-frame-words]');
const start = editor.querySelector('[data-frame-start]');
const clock = editor.querySelector('[data-frame-display]');
const download = editor.querySelector('[data-frame-download]');
const status = editor.querySelector('[data-frame-status]');
const cues = cueButtons.map(button => ({ start: Number(button.dataset.start), text: button.dataset.caption }));
const seconds = new Intl.NumberFormat(document.documentElement.lang, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const unit = document.documentElement.lang === 'ko' ? '초' : 's';
let selected = 0;

function preview() {
  const time = movie.currentTime * 1000;
  const visible = movie.paused
    ? cues[selected]
    : cues.find((cue, index) => time >= cue.start && time < (cues[index + 1]?.start ?? length));
  caption.textContent = visible?.text ?? '';
}

function pick(index) {
  selected = index;
  movie.pause();
  cueButtons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === selected)));
  const cue = cues[selected];
  text.value = cue.text;
  start.min = cues[selected - 1] ? cues[selected - 1].start + 250 : 0;
  start.max = (cues[selected + 1]?.start ?? length) - 250;
  start.value = cue.start;
  clock.textContent = `${seconds.format(cue.start / 1000)} ${unit}`;
  status.textContent = '';
  preview();
}

function timestamp(time) {
  return [Math.floor(time / 3600000), Math.floor(time / 60000) % 60, Math.floor(time / 1000) % 60]
    .map(value => String(value).padStart(2, '0')).join(':') + ',' + String(time % 1000).padStart(3, '0');
}

cueButtons.forEach((button, index) => button.addEventListener('click', () => {
  pick(index);
  if (movie.readyState) movie.currentTime = cues[index].start / 1000;
}));
text.addEventListener('input', () => {
  cues[selected].text = text.value.replace(/\s*[\r\n]+\s*/g, ' ');
  status.textContent = '';
  preview();
});
start.addEventListener('input', () => {
  const time = Number(start.value);
  cues[selected].start = time;
  clock.textContent = `${seconds.format(time / 1000)} ${unit}`;
  status.textContent = '';
  if (movie.readyState) movie.currentTime = time / 1000;
  preview();
});
for (const event of ['play', 'pause', 'seeked', 'timeupdate', 'ended']) movie.addEventListener(event, preview);

download.addEventListener('click', () => {
  if (cues.some(cue => !cue.text.trim())) {
    status.textContent = editor.dataset.empty;
    const empty = cues.findIndex(cue => !cue.text.trim());
    pick(empty);
    status.textContent = editor.dataset.empty;
    text.focus();
    return;
  }
  const srt = cues.map((cue, index) => {
    const end = cues[index + 1]?.start ?? length;
    return `${index + 1}\n${timestamp(cue.start)} --> ${timestamp(end)}\n${cue.text.trim()}\n`;
  }).join('\n');
  const href = URL.createObjectURL(new Blob([srt], { type: 'application/x-subrip;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = href;
  link.download = 'framecut-coastal-caption.srt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
  status.textContent = editor.dataset.exported;
});

pick(0);
controls.hidden = false;
