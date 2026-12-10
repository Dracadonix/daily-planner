// What's next today: the next (or current) timed event, else the most
// important task for today. Pure function, so it's easy to test.
import { localDate } from '../../data/ids.js';
import { filterByView } from '../../data/areas.js';

const HOUR = 60 * 60 * 1000;
const PRIORITY = { high: 0, normal: 1, low: 2 };

export function inWords(ms) {
  const mins = Math.max(1, Math.round(ms / 60000));
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `in ${h} h ${m} min` : `in ${h} h`;
}

export function nextUp({ events = [], tasks = [] }, view, now = new Date()) {
  const today = localDate(now);
  const t = now.getTime();
  const upcoming = filterByView(events, view)
    .filter((e) => !e.allDay && localDate(new Date(e.start)) === today)
    .filter((e) => (e.end ? Date.parse(e.end) : Date.parse(e.start) + HOUR) > t)
    .sort((a, b) => a.start.localeCompare(b.start));
  if (upcoming.length) {
    const e = upcoming[0];
    const start = Date.parse(e.start);
    return { kind: 'event', title: e.title, when: start <= t ? 'Happening now' : inWords(start - t), at: e.start, id: e.id };
  }
  const todo = filterByView(tasks, view)
    .filter((x) => !x.doneAt && (x.list === 'today' || (x.dueDate && x.dueDate <= today)))
    .sort((a, b) => PRIORITY[a.priority] - PRIORITY[b.priority] || (a.dueDate ?? '9').localeCompare(b.dueDate ?? '9'));
  if (todo.length) {
    const x = todo[0];
    return { kind: 'task', title: x.title, when: x.dueDate && x.dueDate < today ? 'Overdue' : 'For today', id: x.id };
  }
  return null;
}
