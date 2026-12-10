// Life areas. Switching the view ONLY filters what is shown:
// nothing here ever copies, moves or edits a record.

export const AREAS = [
  { id: 'home', label: 'Home' },
  { id: 'work', label: 'Work' },
  { id: 'personal', label: 'Personal' },
  { id: 'shared', label: 'Shared' },
];
export const AREA_IDS = AREAS.map((a) => a.id);

export const VIEWS = [
  { id: 'everything', label: 'Everything' },
  { id: 'home', label: 'Home' },
  { id: 'work', label: 'Work' },
  { id: 'personal', label: 'Personal' },
];
export const VIEW_IDS = VIEWS.map((v) => v.id);

/** Does a record belong in this view? Shared records appear everywhere. */
export function matchesView(record, view) {
  if (view === 'everything') return true;
  return record.area === view || record.area === 'shared';
}

/** Returns a NEW array of the visible, non-deleted records. The input is untouched. */
export function filterByView(records, view) {
  return records.filter((r) => !r.deletedAt && matchesView(r, view));
}

/** Default view for a date, from a weekday schedule {0: 'personal', 1: 'work', ...}. */
export function defaultViewFor(date, schedule) {
  const v = schedule?.[date.getDay()];
  return VIEW_IDS.includes(v) ? v : 'everything';
}

/** Manual override wins, but only on the day it was set. */
export function resolveView({ schedule, override }, today, now = new Date()) {
  if (override && override.date === today && VIEW_IDS.includes(override.view)) return override.view;
  return defaultViewFor(now, schedule);
}

/** Which area a new record gets when created from a view. */
export function areaForNewRecord(view) {
  return view === 'everything' ? 'personal' : view;
}
