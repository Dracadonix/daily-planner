// People rules: birthdays coming up, and "haven't talked in a while".
import { addDays, daysBetween, shortDate, plural } from '../time.js';

/** Next date (YYYY-MM-DD) a birthday falls on, today or later. Feb 29 falls on Feb 28 in other years. */
export function nextBirthday(birthday, today) {
  const mmdd = birthday.slice(-5);
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1]) {
    let candidate = `${y}-${mmdd}`;
    if (mmdd === '02-29' && !isLeap(y)) candidate = `${y}-02-28`;
    if (candidate >= today) return candidate;
  }
  return null;
}
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function birthdays({ people }, { today, settings }) {
  const out = [];
  for (const p of people.filter((x) => !x.deletedAt && x.birthday)) {
    const next = nextBirthday(p.birthday, today);
    const days = daysBetween(today, next);
    if (days > settings.birthdayDays) continue;
    out.push({
      key: `birthday:${p.id}:${next.slice(0, 4)}`,
      rule: 'birthday',
      section: 'coming',
      title: `${p.name}'s birthday`,
      detail: days === 0 ? 'Today!' : days === 1 ? 'Tomorrow' : `${shortDate(next)}, in ${plural(days, 'day')}`,
      record: { store: 'people', id: p.id },
      areas: [p.area],
      fingerprint: p.birthday,
      sort: next,
    });
  }
  return out;
}

export function haventTalked({ people }, { today }) {
  return people
    .filter((p) => !p.deletedAt && p.checkInEvery && p.lastContactAt)
    .map((p) => ({ p, days: daysBetween(p.lastContactAt.slice(0, 10), today) }))
    .filter(({ p, days }) => days >= p.checkInEvery)
    .map(({ p, days }) => ({
      key: `checkin:${p.id}`,
      rule: 'checkin',
      section: 'waiting',
      title: `Check in with ${p.name}?`,
      detail: `It's been ${plural(days, 'day')}.`,
      record: { store: 'people', id: p.id },
      areas: [p.area],
      fingerprint: p.lastContactAt,
      sort: addDays(p.lastContactAt.slice(0, 10), p.checkInEvery),
    }));
}
