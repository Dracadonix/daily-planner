// Applies light/dark mode and the colour theme. 'system' follows the device setting.
import { paletteById, isLime } from '../data/palettes.js';
import { isEvening } from '../features/evening/evening.js';

/** The colour theme to use: the person's choice, or Sage. (Someone called Lime gets lime.) */
export const paletteFor = (prefs) => prefs?.palette ?? (isLime(prefs?.name) ? 'lime' : 'sage');

/** Dark or light right now? 'evening' = dark from the evening until the morning. */
export function isDark(theme, prefs = {}, now = new Date()) {
  if (theme === 'dark') return true;
  if (theme === 'evening') return isEvening(now, prefs.eveningStart, null, prefs.morningStart);
  return theme === 'system' && !!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
}

export function applyTheme(theme, palette = 'sage', prefs = {}) {
  const dark = isDark(theme, prefs);
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  root.dataset.palette = palette;
  const [primary, soft] = paletteById(palette)[dark ? 'dark' : 'light'];
  root.style.setProperty('--primary', primary);
  root.style.setProperty('--primary-soft', soft);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1c1a17' : '#f6f1e9');
}
