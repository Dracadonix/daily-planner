// Pure helpers for the Circle Back (tasks) screen, kept apart so they can be tested.
const PRI = { high: 0, normal: 1, low: 2 };

/** High priority first, then by due date (no date last), then oldest first. */
export function sortTasks(tasks) {
  return [...tasks].sort((a, b) =>
    (PRI[a.priority] ?? 1) - (PRI[b.priority] ?? 1)
    || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999')
    || a.createdAt.localeCompare(b.createdAt));
}

/**
 * Which open tasks show on each tab. "Later" tasks that come due show on
 * Today as well, so nothing slips. Nothing is moved or changed; this only filters.
 */
export function tasksForTab(tasks, tab, today) {
  const open = tasks.filter((t) => !t.deletedAt && !t.doneAt);
  if (tab === 'today') return sortTasks(open.filter((t) => t.list === 'today' || (t.list === 'later' && t.dueDate && t.dueDate <= today)));
  return sortTasks(open.filter((t) => t.list === tab));
}

/** Tasks finished in the last `days` days, newest first. */
export function recentlyDone(tasks, now = new Date(), days = 7) {
  const since = now.getTime() - days * 86400000;
  return tasks
    .filter((t) => !t.deletedAt && t.doneAt && Date.parse(t.doneAt) >= since)
    .sort((a, b) => b.doneAt.localeCompare(a.doneAt));
}
