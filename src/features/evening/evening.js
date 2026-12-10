// Evening mode and end-of-day logic. Pure, so it can be tested with any clock.
import { localDate } from '../../data/ids.js';
import { addDays } from '../../awareness/time.js';

const mins = (hm, fallback) => {
  const [h, m] = (hm || fallback).split(':').map(Number);
  return h * 60 + m;
};

/**
 * Which day the person is living in. Before their morning starts, it is still "last night",
 * so 1 AM after a long Tuesday still counts as Tuesday.
 */
export function dayOf(now, morningStart = '06:00') {
  const before = now.getHours() * 60 + now.getMinutes() < mins(morningStart, '06:00');
  return before ? addDays(localDate(now), -1) : localDate(now);
}

/**
 * Evening from the chosen time until the next morning starts, or once you've closed the day.
 * Mornings start fresh.
 */
export function isEvening(now, eveningStart = '17:00', closedOn = null, morningStart = '06:00') {
  if (closedOn && closedOn === dayOf(now, morningStart)) return true;
  const t = now.getHours() * 60 + now.getMinutes();
  const eve = mins(eveningStart, '17:00');
  const morn = mins(morningStart, '06:00');
  if (eve > morn) return t >= eve || t < morn;
  return t >= eve && t < morn; // an evening that starts after midnight
}

/** "morning", "afternoon" or "evening", following the person's own morning and evening times. */
export function partOfDay(now, morningStart = '06:00', eveningStart = '17:00') {
  const t = now.getHours() * 60 + now.getMinutes();
  const morn = mins(morningStart, '06:00');
  const eve = mins(eveningStart, '17:00');
  if (isEvening(now, eveningStart, null, morningStart)) return 'evening';
  if (t >= morn && t < Math.max(12 * 60, morn + 60)) return 'morning';
  return t < eve || eve <= morn ? 'afternoon' : 'evening';
}

/** Tomorrow's priorities, if they were chosen for `today`. */
export const prioritiesFor = (dayClose, today) => (dayClose?.priorities?.for === today ? dayClose.priorities.ids : []);

/** What "Close the day" saves. Up to 3 priorities, for tomorrow. */
export function closeDay(today, ids) {
  return { closedOn: today, priorities: { for: addDays(today, 1), ids: [...new Set(ids)].slice(0, 3) } };
}

/** A stable pick for the evening, changed with "Another idea". */
export const ideaFor = (list, today, salt, offset = 0) =>
  list[(Number(today.replaceAll('-', '')) * 3 + salt * 7 + offset) % list.length];

/** Is a weekly review due? Sundays, unless it's already done this Sunday. */
export const reviewDue = (now, reviewedOn) => now.getDay() === 0 && reviewedOn !== localDate(now);

/**
 * The week in review: the 7 days ending today.
 * Returns plain counts and lists; nothing is changed.
 */
export function weekReview({ tasks = [], events = [], bills = [], people = [], entries = [] }, today, helpers) {
  const start = addDays(today, -6);
  const inWeek = (d) => d >= start && d <= today;
  const live = (r) => !r.deletedAt;
  const done = tasks.filter((t) => live(t) && ((t.doneAt && inWeek(localDate(new Date(t.doneAt)))) || (t.lastDoneAt && inWeek(localDate(new Date(t.lastDoneAt))))));
  const open = tasks.filter((t) => live(t) && !t.doneAt);
  const overdue = open.filter((t) => t.dueDate && t.dueDate < today);
  const waiting = open.filter((t) => t.list === 'waiting');
  const wins = entries.filter((e) => live(e) && e.kind === 'win' && inWeek(e.date));
  const grateful = entries.filter((e) => live(e) && e.kind === 'gratitude' && inWeek(e.date));
  const end = addDays(today, 7);
  const nextWeek = events.filter((e) => live(e)).filter((e) => { const d = localDate(new Date(e.start)); return d > today && d <= end; })
    .sort((a, b) => a.start.localeCompare(b.start));
  const birthdays = helpers?.nextBirthday
    ? people.filter((p) => live(p) && p.birthday).map((p) => ({ p, d: helpers.nextBirthday(p.birthday, addDays(today, 1)) })).filter(({ d }) => d && d <= end)
    : [];
  const billsDue = helpers?.nextDue
    ? bills.filter(live).map((b) => ({ b, d: helpers.nextDue(b, addDays(today, 1)) })).filter(({ d }) => d && d <= end)
    : [];
  return { start, done, overdue, waiting, wins, grateful, nextWeek, birthdays, billsDue };
}
