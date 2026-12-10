// Small date checks for special moments. Pure, so they can be tested.
import { localDate } from '../../data/ids.js';
import { daysBetween } from '../../awareness/time.js';

/** Is today their birthday? birthday is 'MM-DD'. Feb 29 birthdays celebrate on Feb 28 in other years. */
export function isBirthday(birthday, now = new Date()) {
  if (!birthday || !/^\d{2}-\d{2}$/.test(birthday)) return false;
  const md = localDate(now).slice(5);
  if (md === birthday) return true;
  const y = now.getFullYear();
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  return birthday === '02-29' && !leap && md === '02-28';
}

/** Upcoming countdowns: events marked "count down", still ahead, soonest first (max 3). */
export function countdowns(events, now = new Date(), max = 3) {
  const today = localDate(now);
  return events
    .filter((e) => !e.deletedAt && e.countdown && localDate(new Date(e.start)) >= today)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, max)
    .map((e) => ({ id: e.id, title: e.title, days: daysBetween(today, localDate(new Date(e.start))), kind: e.kind }));
}

export const countdownWords = (days) => (days === 0 ? 'Today!' : days === 1 ? 'Tomorrow' : `${days} days`);

/** Bedtime wind-down: the 45 minutes before bedtime ('HH:MM'). Handles bedtimes after midnight. */
export function windDown(now, bedtime, minutes = 45) {
  if (!bedtime) return false;
  const [h, m] = bedtime.split(':').map(Number);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const bed = h * 60 + m;
  const start = (bed - minutes + 1440) % 1440;
  return start < bed ? nowMin >= start && nowMin < bed : nowMin >= start || nowMin < bed;
}
