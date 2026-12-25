const display = document.getElementById('display');
const phaseEl = document.getElementById('phase');
const cyclesEl = document.getElementById('cycles');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const skipBtn = document.getElementById('skipBtn');
const tabPomodoro = document.getElementById('tabPomodoro');
const tabFree = document.getElementById('tabFree');
const settings = document.getElementById('settings');
const workInput = document.getElementById('workInput');
const shortInput = document.getElementById('shortInput');
const longInput = document.getElementById('longInput');
const freeInput = document.getElementById('freeInput');
const themeToggle = document.getElementById('themeToggle');

const STORAGE_KEY = 'pomodoro-state-v1';

const state = {
  mode: 'pomodoro',       // pomodoro | free
  phase: 'work',          // work | short | long | free
  running: false,
  remaining: 25 * 60,
  cycles: 0,
  work: 25,
  short: 5,
  long: 15,
  free: 10,
  endAt: 0,
  timerId: null,
  theme: 'light'
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    Object.assign(state, saved);
    state.running = false;
    state.timerId = null;
    state.endAt = 0;
  } catch (e) {
    console.warn('Не удалось загрузить состояние', e);
  }
}

function saveState() {
  const toSave = {
    mode: state.mode,
    phase: state.phase,
    remaining: state.remaining,
    cycles: state.cycles,
    work: state.work,
    short: state.short,
    long: state.long,
    free: state.free,
    theme: state.theme
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
}

function phaseDuration(phase) {
  if (phase === 'work') return state.work * 60;
  if (phase === 'short') return state.short * 60;
  if (phase === 'long') return state.long * 60;
  return state.free * 60;
}

function formatTime(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function phaseLabel() {
  if (state.phase === 'work') return 'Работа';
  if (state.phase === 'short') return 'Короткий перерыв';
  if (state.phase === 'long') return 'Длинный перерыв';
  return 'Свободный таймер';
}

function render() {
  display.textContent = formatTime(state.remaining);
  phaseEl.textContent = phaseLabel();
  cyclesEl.textContent = `Циклов: ${state.cycles}`;
  document.title = `${formatTime(state.remaining)} — ${phaseLabel()}`;

  tabPomodoro.classList.toggle('active', state.mode === 'pomodoro');
  tabFree.classList.toggle('active', state.mode === 'free');
  settings.classList.toggle('disabled', state.mode === 'free');
  document.body.classList.toggle('dark', state.theme === 'dark');
  themeToggle.textContent = state.theme === 'dark' ? '☀️' : '🌙';
}

function playSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch (e) {
    console.warn('Звук недоступен', e);
  }
}

function start() {
  if (state.running) return;
  if (state.remaining <= 0) state.remaining = phaseDuration(state.phase);
  state.running = true;
  state.endAt = Date.now() + state.remaining * 1000;
  state.timerId = setInterval(tick, 250);
  render();
}

function pause() {
  if (!state.running) return;
  state.running = false;
  clearInterval(state.timerId);
  state.timerId = null;
  state.remaining = Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
  saveState();
  render();
}

function tick() {
  state.remaining = Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
  render();
  if (state.remaining === 0) nextPhase();
}

function nextPhase() {
  const wasRunning = state.running;
  state.running = false;
  clearInterval(state.timerId);
  state.timerId = null;

  if (state.mode === 'free') {
    state.phase = 'free';
    state.remaining = phaseDuration('free');
    state.running = false;
    playSound();
    saveState();
    render();
    return;
  }

  if (state.phase === 'work') {
    state.cycles += 1;
    state.phase = state.cycles % 4 === 0 ? 'long' : 'short';
  } else {
    state.phase = 'work';
  }

  state.remaining = phaseDuration(state.phase);
  playSound();

  if (wasRunning) {
    start();
  } else {
    saveState();
    render();
  }
}

function reset() {
  state.running = false;
  clearInterval(state.timerId);
  state.timerId = null;
  state.phase = state.mode === 'free' ? 'free' : 'work';
  state.cycles = 0;
  state.remaining = phaseDuration(state.phase);
  saveState();
  render();
}

function skip() {
  state.running = false;
  clearInterval(state.timerId);
  state.timerId = null;
  state.remaining = 0;

  if (state.mode === 'free') {
    state.phase = 'free';
    state.remaining = phaseDuration('free');
    saveState();
    render();
    return;
  }

  if (state.phase === 'work') {
    state.cycles += 1;
    state.phase = state.cycles % 4 === 0 ? 'long' : 'short';
  } else {
    state.phase = 'work';
  }

  state.remaining = phaseDuration(state.phase);
  saveState();
  render();
}

function readSettings() {
  state.work = clamp(Number(workInput.value), 1, 60, 25);
  state.short = clamp(Number(shortInput.value), 1, 30, 5);
  state.long = clamp(Number(longInput.value), 1, 30, 15);
  state.free = clamp(Number(freeInput.value), 1, 180, 10);
  workInput.value = state.work;
  shortInput.value = state.short;
  longInput.value = state.long;
  freeInput.value = state.free;

  if (!state.running) {
    state.remaining = phaseDuration(state.phase);
    render();
  }
  saveState();
}

function clamp(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function switchMode(mode) {
  if (state.running) return;
  state.mode = mode;
  state.phase = mode === 'free' ? 'free' : 'work';
  state.cycles = 0;
  state.remaining = phaseDuration(state.phase);
  saveState();
  render();
}

startBtn.addEventListener('click', start);
pauseBtn.addEventListener('click', pause);
resetBtn.addEventListener('click', reset);
skipBtn.addEventListener('click', skip);
tabPomodoro.addEventListener('click', () => switchMode('pomodoro'));
tabFree.addEventListener('click', () => switchMode('free'));
themeToggle.addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  saveState();
  render();
});

[workInput, shortInput, longInput, freeInput].forEach((input) => {
  input.addEventListener('change', readSettings);
});

loadState();
workInput.value = state.work;
shortInput.value = state.short;
longInput.value = state.long;
freeInput.value = state.free;
render();
