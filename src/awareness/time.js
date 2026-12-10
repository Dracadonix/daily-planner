// Small date helpers that work in the person's local time.
import { localDate } from '../data/ids.js';

export const DAY = 24 * 60 * 60 * 1000;
export { localDate };

/** Local midnight of a YYYY-MM-DD string. */
export const atMidnight = (ymd) => new Date(`${ymd}T00:00:00`);
export const addDays = (ymd, n) => {
  const d = atMidnight(ymd);
  d.setDate(d.getDate() + n);
  return localDate(d);
};
/** Whole days from a to b (both YYYY-MM-DD). */
export const daysBetween = (a, b) => Math.round((atMidnight(b) - atMidnight(a)) / DAY);
export const shortDate = (ymd) => atMidnight(ymd).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
export const timeOf = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
