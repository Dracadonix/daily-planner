// Calendar rules: double bookings, upcoming events, and unusual days tomorrow.
import { localDate, addDays, shortDate, timeOf, DAY } from '../time.js';

const HOUR = 60 * 60 * 1000;
const live = (e) => !e.deletedAt;
const startMs = (e) => Date.parse(e.start);
/** Events with no end are treated as one hour long. */
const endMs = (e) => (e.end ? Date.parse(e.end) : startMs(e) + HOUR);

export function doubleBookings({ events }, { now, settings }) {
  const horizon = now.getTime() + settings.overlapDays * DAY;
  const timed = events
    .filter((e) => live(e) && !e.allDay && endMs(e) > now.getTime() && startMs(e) < horizon)
    .sort((a, b) => startMs(a) - startMs(b) || a.id.localeCompare(b.id));
  const out = [];
  for (let i = 0; i < timed.length; i++) {
    for (let j = i + 1; j < timed.length; j++) {
      const a = timed[i];
      const b = timed[j];
      if (startMs(b) >= endMs(a)) break; // sorted by start: nothing later can overlap a
      const [x, y] = [a, b].sort((p, q) => p.id.localeCompare(q.id));
      out.push({
        key: `overlap:${x.id}:${y.id}`,
        rule: 'overlap',
        section: 'attention',
        title: `${a.title} overlaps ${b.title}`,
        detail: `${shortDate(localDate(new Date(a.start)))}, ${timeOf(a.start)} and ${timeOf(b.start)}`,
        record: { store: 'events', id: a.id },
        areas: [a.area, b.area],
        fingerprint: [a.start, a.end, b.start, b.end].join('|'),
        sort: a.start,
      });
    }
  }
  return out;
}

export function upcomingEvents({ events }, { now, settings }) {
  const until = now.getTime() + settings.upcomingDays * DAY;
  return events
    .filter((e) => live(e) && e.kind !== 'birthday' && startMs(e) > now.getTime() && startMs(e) <= until)
    .map((e) => {
      const day = localDate(new Date(e.start));
      const when = day === localDate(now) ? 'Today' : day === addDays(localDate(now), 1) ? 'Tomorrow' : shortDate(day);
      return {
        key: `event:${e.id}`,
        rule: 'event',
        section: 'coming',
        title: e.title,
        detail: e.allDay ? when : `${when} at ${timeOf(e.start)}`,
        record: { store: 'events', id: e.id },
        areas: [e.area],
        fingerprint: e.start,
        sort: e.start,
      };
    });
}

export function unusualTomorrow({ events, holidays = [] }, { today, settings }) {
  const tomorrow = addDays(today, 1);
  const reasons = [];
  const ids = [];
  const areas = new Set();
  // Public holidays (from Settings) count too. They belong to every area.
  const publicHoliday = holidays.find((h) => h.date === tomorrow);
  if (publicHoliday) {
    reasons.push(`${publicHoliday.name} (public holiday)`);
    areas.add('shared');
  }
  for (const e of events.filter((x) => live(x) && localDate(new Date(x.start)) === tomorrow)) {
    let why = null;
    if (e.kind === 'trip') why = `${e.title} (trip)`;
    else if (e.kind === 'holiday') why = `${e.title} (holiday)`;
    else if (e.unusual) why = e.title;
    else if (!e.allDay && new Date(e.start).getHours() < settings.earlyHour) why = `an early start: ${e.title} at ${timeOf(e.start)}`;
    if (why) {
      reasons.push(why);
      ids.push(e.id);
      areas.add(e.area);
    }
  }
  if (!reasons.length) return [];
  return [{
    key: `tomorrow:${tomorrow}`,
    rule: 'tomorrow',
    section: 'ahead',
    title: 'Tomorrow is a bit different',
    detail: `Heads up: ${reasons.join('; ')}.`,
    record: ids.length ? { store: 'events', id: ids[0] } : null,
    areas: [...areas],
    fingerprint: [...ids.sort(), publicHoliday?.name ?? ''].join('|'),
    sort: tomorrow,
  }];
}
