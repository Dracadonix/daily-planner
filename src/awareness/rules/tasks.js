// Task rules: overdue, follow-ups due, and waiting on someone for a long time.
import { daysBetween, shortDate, plural } from '../time.js';

const open = (t) => !t.deletedAt && !t.doneAt;

export function overdueTasks({ tasks }, { today }) {
  return tasks.filter((t) => open(t) && t.dueDate && t.dueDate < today).map((t) => ({
    key: `overdue:${t.id}`,
    rule: 'overdue',
    section: 'attention',
    title: t.title,
    detail: `Was due ${shortDate(t.dueDate)}`,
    record: { store: 'tasks', id: t.id },
    areas: [t.area],
    fingerprint: t.dueDate,
    sort: t.dueDate,
  }));
}

export function followUpsDue({ tasks }, { today }) {
  return tasks.filter((t) => open(t) && t.followUpDate && t.followUpDate <= today).map((t) => ({
    key: `followup:${t.id}`,
    rule: 'followup',
    section: 'attention',
    title: `Follow up: ${t.title}`,
    detail: t.followUpDate === today ? 'Follow-up is today' : `Follow-up was ${shortDate(t.followUpDate)}`,
    record: { store: 'tasks', id: t.id },
    areas: [t.area],
    fingerprint: t.followUpDate,
    sort: t.followUpDate,
  }));
}

export function waitingTooLong({ tasks }, { today, settings }) {
  const limit = settings.waitingDays;
  return tasks
    .filter((t) => open(t) && t.list === 'waiting')
    .map((t) => ({ t, days: daysBetween(t.createdAt.slice(0, 10), today) }))
    .filter(({ days }) => days >= limit)
    .map(({ t, days }) => ({
      key: `waiting:${t.id}`,
      rule: 'waiting',
      section: 'waiting',
      title: t.waitingOn ? `Waiting on ${t.waitingOn}: ${t.title}` : `Still waiting: ${t.title}`,
      detail: `${plural(days, 'day')} so far. Maybe a gentle nudge?`,
      record: { store: 'tasks', id: t.id },
      areas: [t.area],
      fingerprint: t.createdAt,
      sort: t.createdAt,
    }));
}
