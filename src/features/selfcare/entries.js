// Pure helpers for wins, moods, gratitude and journal entries.
import { addDays } from '../../awareness/time.js';

const live = (es, kind) => es.filter((e) => !e.deletedAt && e.kind === kind);
const newestFirst = (a, b) => b.createdAt.localeCompare(a.createdAt);

/** The latest entry of a kind for a day, or null. */
export const latestFor = (entries, kind, day) => live(entries, kind).filter((e) => e.date === day).sort(newestFirst)[0] ?? null;

/** Seven days ending today: [{ date, mood|null }]. Latest mood of each day. */
export function weekMoods(entries, today) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, mood: latestFor(entries, 'mood', date) };
  });
}

export const wins = (entries) => live(entries, 'win').sort(newestFirst);

/** A random win, avoiding the one just shown when possible. */
export function shakeJar(entries, rng = Math.random, avoidId = null) {
  const all = wins(entries);
  const pool = all.length > 1 ? all.filter((w) => w.id !== avoidId) : all;
  return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
}

/**
 * On a hard day (today's mood is rough or low) or a busy one (`busyCount` of
 * 6 or more things today), bring back up to 3 older wins. Stable for the day.
 */
export function resurface(entries, today, busyCount = 0) {
  const mood = latestFor(entries, 'mood', today);
  const hard = mood && mood.mood <= 2;
  const busy = busyCount >= 6;
  if (!hard && !busy) return { reason: null, wins: [] };
  const older = wins(entries).filter((w) => w.date < today);
  const seed = Number(today.replaceAll('-', ''));
  const picked = [...older].sort((a, b) => hash(a.id, seed) - hash(b.id, seed)).slice(0, 3);
  return { reason: hard ? 'hard' : 'busy', wins: picked };
}
function hash(s, seed) {
  let h = seed;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

/** Wins saved on this day in earlier years ("One year ago today..."). */
export const onThisDay = (entries, today) =>
  wins(entries).filter((w) => w.date.slice(5) === today.slice(5) && w.date < today);
