// Repeating tasks. When you tick off a repeating task, it moves to its next date
// instead of disappearing. One record, so nothing piles up.
import { localDate } from './ids.js';

const parse = (ymd) => new Date(`${ymd}T00:00:00`);

/** The next date after `ymd` for a repeat rule. Monthly keeps the day, clamped to short months. */
export function nextDate(ymd, repeat, anchorDay = Number(ymd.slice(8))) {
  const d = parse(ymd);
  if (repeat === 'daily') d.setDate(d.getDate() + 1);
  else if (repeat === 'weekly') d.setDate(d.getDate() + 7);
  else if (repeat === 'monthly') {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const last = new Date(y, m + 1, 0).getDate();
    return localDate(new Date(y, m, Math.min(anchorDay, last)));
  } else return null;
  return localDate(d);
}

/**
 * What changes when a task is ticked off. A one-off task gets doneAt.
 * A repeating task stays open and moves to its next date that is after today,
 * so a task you were behind on doesn't come back already overdue.
 * Returns { patch, next } where next is the new due date or null.
 */
export function completeTask(task, now = new Date()) {
  const nowIso = now.toISOString();
  const repeat = task.repeat ?? 'none';
  if (repeat === 'none' || !task.dueDate) return { patch: { doneAt: nowIso }, next: null };
  const today = localDate(now);
  const anchor = Number(task.dueDate.slice(8));
  let next = nextDate(task.dueDate, repeat, anchor);
  while (next <= today) next = nextDate(next, repeat, anchor);
  const patch = { dueDate: next, lastDoneAt: nowIso, doneAt: null };
  if (task.followUpDate) patch.followUpDate = null;
  return { patch, next };
}

export const REPEAT_LABELS = { none: 'Does not repeat', daily: 'Every day', weekly: 'Every week', monthly: 'Every month' };
