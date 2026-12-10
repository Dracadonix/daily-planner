// Focus timer. It stores the end time rather than counting ticks, so it stays
// right across screens and reloads. It can't ring while the app is closed.
import { storage } from '../../data/prefsStorage.js';

const KEY = 'dp:focus';
const load = () => {
  try { return JSON.parse(storage.getItem(KEY) ?? 'null'); } catch { return null; }
};

// { mode: 'focus' | 'break', minutes, endsAt: ms | null, leftMs: ms | null (paused), finished: bool }
export const focus = $state(load() ?? { mode: 'focus', minutes: 25, endsAt: null, leftMs: null, finished: false });
const save = () => storage.setItem(KEY, JSON.stringify(focus));

export function remaining(now = Date.now()) {
  if (focus.endsAt) return Math.max(0, focus.endsAt - now);
  if (focus.leftMs !== null) return focus.leftMs;
  return focus.minutes * 60000;
}
export const running = () => focus.endsAt !== null;

export function start(minutes = focus.minutes, mode = focus.mode) {
  Object.assign(focus, { mode, minutes, endsAt: Date.now() + minutes * 60000, leftMs: null, finished: false });
  save();
}
export function resume() {
  if (focus.leftMs === null) return start();
  Object.assign(focus, { endsAt: Date.now() + focus.leftMs, leftMs: null });
  save();
}
export function pause() {
  Object.assign(focus, { leftMs: remaining(), endsAt: null });
  save();
}
export function reset() {
  Object.assign(focus, { endsAt: null, leftMs: null, finished: false });
  save();
}
/** Call every second. Returns true once, when time runs out. */
export function tick(now = Date.now()) {
  if (focus.endsAt && now >= focus.endsAt) {
    Object.assign(focus, { endsAt: null, leftMs: null, finished: true });
    save();
    return true;
  }
  return false;
}
export const fmt = (ms) => {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** A soft two-note chime made in the browser, no sound file needed. */
export function chime() {
  try {
    const ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    [523.25, 659.25].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      o.type = 'sine';
      const t = ctx.currentTime + i * 0.35;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.15, t + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 1.3);
    });
  } catch { /* no sound available: the screen message is enough */ }
}
