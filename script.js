const $ = (id) => document.getElementById(id);

const S = {
  mode: 'pomodoro',
  phase: 'work',
  left: 25 * 60,
  cycles: 0,
  work: 25,
  short: 5,
  long: 15,
  free: 10,
  end: 0,
  timer: null
};

const duration = () => S.phase === 'work' ? S.work * 60
  : S.phase === 'short' ? S.short * 60
  : S.phase === 'long' ? S.long * 60
  : S.free * 60;

const clamp = (value, min, max, fallback) => {
  value = Math.round(Number(value));
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
};

function show() {
  const m = String(Math.floor(S.left / 60)).padStart(2, '0');
  const s = String(S.left % 60).padStart(2, '0');

  $('time').textContent = `${m}:${s}`;
  $('phase').textContent = {
    work: 'Работа',
    short: 'Короткий перерыв',
    long: 'Длинный перерыв',
    free: 'Свободный таймер'
  }[S.phase];
  $('cycles').textContent = `Циклов: ${S.cycles}`;

  $('tabPomodoro').classList.toggle('active', S.mode === 'pomodoro');
  $('tabFree').classList.toggle('active', S.mode === 'free');
}

function start() {
  if (S.timer) return;
  if (S.left <= 0) S.left = duration();

  S.end = Date.now() + S.left * 1000;
  S.timer = setInterval(tick, 250);
}

function pause() {
  if (!S.timer) return;

  clearInterval(S.timer);
  S.timer = null;
  S.left = Math.max(0, Math.ceil((S.end - Date.now()) / 1000));
  show();
}

function tick() {
  S.left = Math.max(0, Math.ceil((S.end - Date.now()) / 1000));
  show();
  if (S.left === 0) next();
}

function next() {
  const running = Boolean(S.timer);
  clearInterval(S.timer);
  S.timer = null;

  if (S.mode === 'free') {
    S.phase = 'free';
    S.left = duration();
    show();
    return;
  }

  if (S.phase === 'work') {
    S.cycles++;
    S.phase = S.cycles % 4 === 0 ? 'long' : 'short';
  } else {
    S.phase = 'work';
  }

  S.left = duration();
  show();
  if (running) start();
}

function reset() {
  clearInterval(S.timer);
  S.timer = null;
  S.phase = S.mode === 'free' ? 'free' : 'work';
  S.cycles = 0;
  S.left = duration();
  show();
}

function skip() {
  clearInterval(S.timer);
  S.timer = null;
  next();
}

function setMode(mode) {
  if (S.timer) return;

  S.mode = mode;
  S.phase = mode === 'free' ? 'free' : 'work';
  S.cycles = 0;
  S.left = duration();
  show();
}

function readSettings() {
  S.work = clamp($('work').value, 1, 60, 25);
  S.short = clamp($('short').value, 1, 30, 5);
  S.long = clamp($('long').value, 1, 30, 15);
  S.free = clamp($('free').value, 1, 180, 10);

  $('work').value = S.work;
  $('short').value = S.short;
  $('long').value = S.long;
  $('free').value = S.free;

  if (!S.timer) {
    S.left = duration();
    show();
  }
}

$('start').onclick = start;
$('pause').onclick = pause;
$('reset').onclick = reset;
$('skip').onclick = skip;
$('tabPomodoro').onclick = () => setMode('pomodoro');
$('tabFree').onclick = () => setMode('free');

['work', 'short', 'long', 'free'].forEach((id) => {
  $(id).onchange = readSettings;
});

show();
