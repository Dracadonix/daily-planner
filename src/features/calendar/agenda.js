// Builds the calendar's day-by-day list from events and people's birthdays.
import { localDate } from '../../data/ids.js';
import { addDays } from '../../awareness/time.js';
import { nextBirthday } from '../../awareness/rules/people.js';

/**
 * Returns [{ date, items: [{ kind, title, time, allDay, unusual, href, id }] }]
 * for dates from `from` to `to` (inclusive, YYYY-MM-DD), sorted by date then time.
 */
export function buildAgenda(events, people, from, to, holidays = []) {
  const byDate = new Map();
  const add = (date, item) => {
    if (date < from || date > to) return;
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date).push(item);
  };
  for (const e of events) {
    if (e.deletedAt) continue;
    add(localDate(new Date(e.start)), {
      id: e.id, kind: e.kind, title: e.title, start: e.start, end: e.end, allDay: e.allDay, area: e.area,
      unusual: e.unusual || e.kind === 'trip' || e.kind === 'holiday',
      href: `#/record/events/${encodeURIComponent(e.id)}`,
    });
  }
  for (const p of people) {
    if (p.deletedAt || !p.birthday) continue;
    // Walk year by year so a long window still catches each birthday once.
    let d = nextBirthday(p.birthday, from);
    while (d && d <= to) {
      add(d, { id: `bday-${p.id}-${d}`, kind: 'birthday', title: `${p.name}'s birthday`, allDay: true, area: p.area,
        unusual: false, href: `#/record/people/${encodeURIComponent(p.id)}` });
      d = nextBirthday(p.birthday, addDays(d, 1));
    }
  }
  for (const h of holidays) {
    add(h.date, { id: `hol-${h.date}-${h.name}`, kind: 'holiday', title: h.name, allDay: true, area: 'shared', unusual: false, href: null, publicHoliday: true });
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({
      date,
      items: items.sort((a, b) => (b.allDay - a.allDay) || (a.start ?? '').localeCompare(b.start ?? '')),
    }));
}
