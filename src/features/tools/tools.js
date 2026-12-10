// Pure helpers for the daily tools (lists, meals, habits, plans).
import { addDays, atMidnight, shortDate } from '../../awareness/time.js';
import { newId } from '../../data/ids.js';

/** A list or note as plain text, ready to share. */
export function listToText(list) {
  if (list.kind === 'note') return `${list.title}\n\n${list.body}`.trim();
  const lines = list.items.map((i) => `${i.done ? '☑' : '☐'} ${i.text}`);
  return [list.title, '', ...lines].join('\n').trim();
}

/** Add texts to list items, skipping ones already there (unticked, any case). */
export function mergeItems(items, texts) {
  const have = new Set(items.filter((i) => !i.done).map((i) => i.text.trim().toLowerCase()));
  const added = [];
  for (const t of texts.map((x) => x.trim()).filter(Boolean)) {
    const k = t.toLowerCase();
    if (have.has(k)) continue;
    have.add(k);
    added.push({ id: newId(), text: t, done: false });
  }
  return { items: [...items, ...added], added: added.length };
}

/** Monday of the week containing ymd. */
export function weekStartOf(ymd) {
  const d = atMidnight(ymd);
  const back = (d.getDay() + 6) % 7;
  return addDays(ymd, -back);
}
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Ingredients from a week's meal plan: "eggs, milk; bread" -> ["eggs", "milk", "bread"]. */
export function ingredientsFrom(days) {
  const out = [];
  const seen = new Set();
  for (const day of WEEKDAYS) {
    for (const raw of (days?.[day]?.ingredients ?? '').split(/[,;\n]/)) {
      const t = raw.trim();
      if (t && !seen.has(t.toLowerCase())) {
        seen.add(t.toLowerCase());
        out.push(t);
      }
    }
  }
  return out;
}

/** Habit: the last 7 days (oldest first) with done flags, and a gentle count. No streaks. */
export function habitWeek(habit, today) {
  const set = new Set(habit.days);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, done: set.has(date) };
  });
  return { days, count: days.filter((d) => d.done).length };
}
export const toggleDay = (days, date) => (days.includes(date) ? days.filter((d) => d !== date) : [...days, date].sort());

/** A kind word for a habit count, never a guilt trip. */
export function habitWords(count) {
  if (count === 0) return 'A fresh start whenever you like.';
  if (count >= 6) return `${count} of the last 7 days. Lovely.`;
  return `${count} of the last 7 days.`;
}

/** A get-together as text to share in a group chat. */
export function planToText(plan) {
  const when = [plan.date ? shortDate(plan.date) : '', plan.time].filter(Boolean).join(', ');
  const lines = [plan.title];
  if (when) lines.push(`When: ${when}`);
  if (plan.place) lines.push(`Where: ${plan.place}`);
  if (plan.guests.length) {
    lines.push('', "Who's coming:");
    for (const g of plan.guests) lines.push(`- ${g.name}${g.bringing ? ` (bringing ${g.bringing})` : ''}`);
  }
  if (plan.notes) lines.push('', plan.notes);
  return lines.join('\n');
}

/** Pick a random option, avoiding the last pick when there's a choice. */
export function pickOne(options, rng = Math.random, avoid = null) {
  const pool = options.length > 1 ? options.filter((o) => o !== avoid) : options;
  return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
}
