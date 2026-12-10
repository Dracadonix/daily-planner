import { uuid } from './compat.js';
// One place to make ids and timestamps, so every record looks the same.
export const newId = () => uuid();
export const nowIso = () => new Date().toISOString();

/** Local calendar date as YYYY-MM-DD (not UTC, so "today" matches the person's clock). */
export function localDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
