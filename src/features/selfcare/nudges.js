// Decides which single gentle card (if any) to show right now.
// Pure and deterministic, so it can be tested with any clock.
import { MINDFUL, NUDGES } from '../../content/selfcare.js';
import { DEFAULT_PREFS, storage } from '../../data/prefsStorage.js';

const MIN = 60000;
const minutesOfDay = (d) => d.getHours() * 60 + d.getMinutes();
const hourKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${d.getHours()}`;
const pick = (lines, now, salt) => lines[(now.getDate() * 7 + now.getHours() + salt) % lines.length];

/**
 * log: { current: {kind, key, text, shownAt} | null, last: {kind: iso}, lastAny: iso | null, mindfulHour: key }
 * Returns the nudge to show, or null. Never more than one at a time, and at least
 * `gapMinutes` (never less than 20) after the last one was answered.
 */
export function pickNudge(now, settings, log) {
  const d = DEFAULT_PREFS.selfCare;
  const s = { ...d, ...settings, kinds: { ...d.kinds, ...settings?.kinds } };
  const t = now.getTime();
  const mins = minutesOfDay(now);
  if (now.getHours() < s.startHour || now.getHours() >= s.endHour) return null;
  // Keep showing the one already up (for up to an hour) until it's answered.
  if (log.current && t - Date.parse(log.current.shownAt) < 60 * MIN) {
    const stillOn = log.current.kind === 'mindful' ? s.mindful : s.nudges && s.kinds[log.current.kind];
    if (stillOn) return log.current;
  }
  const gap = Math.max(20, Number(s.gapMinutes) || 20);
  if (log.lastAny && t - Date.parse(log.lastAny) < gap * MIN) return null;

  if (s.mindful && now.getMinutes() < 15 && log.mindfulHour !== hourKey(now)) {
    return { kind: 'mindful', key: hourKey(now), text: pick(MINDFUL, now, 0) };
  }
  if (!s.nudges) return null;
  let salt = 1;
  for (const [kind, n] of Object.entries(NUDGES)) {
    salt++;
    if (!s.kinds[kind]) continue;
    if (n.from !== undefined && mins < n.from) continue;
    if (n.to !== undefined && mins >= n.to) continue;
    if (n.windows && !n.windows.some(([a, b]) => mins >= a && mins < b)) continue;
    const last = log.last?.[kind];
    if (last && t - Date.parse(last) < n.every * MIN) continue;
    return { kind, key: `${kind}:${hourKey(now)}`, text: pick(n.lines, now, salt) };
  }
  return null;
}

/** The log after a nudge is shown. */
export const markShown = (log, nudge, now) =>
  log.current?.key === nudge.key ? log : { ...log, current: { ...nudge, shownAt: now.toISOString() } };

/** The log after "Done" or "Not now". Both count, so the same nudge rests for a while. */
export function markAnswered(log, nudge, now) {
  const iso = now.toISOString();
  const out = { ...log, current: null, lastAny: iso, last: { ...log.last } };
  if (nudge.kind === 'mindful') out.mindfulHour = nudge.key;
  else out.last[nudge.kind] = iso;
  return out;
}

const KEY = 'dp:nudges';
export function loadNudgeLog() {
  try {
    return { current: null, last: {}, lastAny: null, mindfulHour: null, ...JSON.parse(storage.getItem(KEY) ?? '{}') };
  } catch {
    return { current: null, last: {}, lastAny: null, mindfulHour: null };
  }
}
export const saveNudgeLog = (log) => storage.setItem(KEY, JSON.stringify(log));
