// What each kind of record looks like as a form. One form component reads these,
// so adding a field is a one-line change here.
import { AREAS } from '../../data/areas.js';
import { REPEAT_LABELS } from '../../data/recurrence.js';
import { localDate } from '../../data/ids.js';

const opts = (o) => Object.entries(o).map(([value, label]) => ({ value, label }));
const AREA_OPTS = AREAS.map((a) => ({ value: a.id, label: a.label }));
export const LIST_LABELS = { today: 'Today', waiting: 'Waiting on someone', later: 'Later' };
export const KIND_LABELS = { event: 'Event', trip: 'Trip', holiday: 'Holiday', birthday: 'Birthday' };
export const BILL_REPEAT_LABELS = { monthly: 'Every month', yearly: 'Every year (renewal)', none: 'Just once' };
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// `show(values)` hides fields that don't apply right now.
export const FIELDS = {
  tasks: [
    { key: 'title', label: 'What needs doing?', type: 'text', required: true },
    { key: 'list', label: 'List', type: 'select', options: opts(LIST_LABELS) },
    { key: 'waitingOn', label: 'Waiting on who?', type: 'text', show: (v) => v.list === 'waiting' },
    { key: 'dueDate', label: 'Due', type: 'date' },
    { key: 'repeat', label: 'Repeats', type: 'select', options: opts(REPEAT_LABELS), hint: 'Needs a due date.' },
    { key: 'followUpDate', label: 'Follow up on', type: 'date' },
    { key: 'priority', label: 'Priority', type: 'select', options: opts({ low: 'Low', normal: 'Normal', high: 'High' }) },
    { key: 'area', label: 'Area', type: 'select', options: AREA_OPTS },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
  events: [
    { key: 'title', label: 'What is it?', type: 'text', required: true },
    { key: 'kind', label: 'Kind', type: 'select', options: opts(KIND_LABELS) },
    { key: 'date', label: 'Date', type: 'date', required: true },
    { key: 'allDay', label: 'All day', type: 'checkbox' },
    { key: 'time', label: 'Starts', type: 'time', show: (v) => !v.allDay },
    { key: 'endTime', label: 'Ends (optional)', type: 'time', show: (v) => !v.allDay },
    { key: 'location', label: 'Where (optional)', type: 'text' },
    { key: 'countdown', label: 'Count down to this on Today', type: 'checkbox' },
    { key: 'unusual', label: 'Flag as an unusual day (heads-up the day before)', type: 'checkbox' },
    { key: 'area', label: 'Area', type: 'select', options: AREA_OPTS },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ],
  people: [
    { key: 'name', label: 'Name', type: 'text', required: true },
    { key: 'birthday', label: 'Birthday', type: 'birthday' },
    { key: 'checkInEvery', label: 'Remind me to check in every (days)', type: 'number', min: 1 },
    { key: 'lastContactAt', label: 'Last talked', type: 'date' },
    { key: 'giftIdeas', label: 'Gift ideas', type: 'textarea' },
    { key: 'notes', label: 'Notes (favourite coffee order, kids\' names...)', type: 'textarea' },
    { key: 'area', label: 'Area', type: 'select', options: AREA_OPTS },
  ],
  bills: [
    { key: 'name', label: 'Bill or renewal', type: 'text', required: true },
    { key: 'amount', label: 'Amount (optional)', type: 'text' },
    { key: 'repeat', label: 'Repeats', type: 'select', options: opts(BILL_REPEAT_LABELS) },
    { key: 'dueDay', label: 'Due on day of the month', type: 'number', min: 1, max: 31, show: (v) => v.repeat === 'monthly' },
    { key: 'dueDate', label: 'Due date', type: 'date', show: (v) => v.repeat !== 'monthly', required: true },
    { key: 'lastPaidAt', label: 'Last paid', type: 'date' },
    { key: 'area', label: 'Area', type: 'select', options: AREA_OPTS },
  ],
};

const two = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${two(d.getHours())}:${two(d.getMinutes())}`;
const dateOnly = (iso) => (iso ? localDate(new Date(iso)) : '');

/** Record -> plain form values (strings, booleans). */
export function toForm(store, r) {
  const v = { ...r };
  for (const f of FIELDS[store]) if (v[f.key] === null || v[f.key] === undefined) v[f.key] = f.type === 'checkbox' ? false : '';
  if (store === 'events') {
    const s = r.start ? new Date(r.start) : null;
    v.date = s ? localDate(s) : (r.date ?? '');
    v.time = s && !r.allDay ? hhmm(s) : '';
    v.endTime = r.end && !r.allDay ? hhmm(new Date(r.end)) : '';
  }
  if (store === 'people') v.lastContactAt = dateOnly(r.lastContactAt);
  if (store === 'bills') v.lastPaidAt = dateOnly(r.lastPaidAt);
  if (store === 'tasks') v.repeat ||= 'none';
  return v;
}

/** Form values -> record patch, or { error } in plain words. */
export function fromForm(store, v) {
  const blank = (x) => (x === '' || x === undefined ? null : x);
  const missing = FIELDS[store].find((f) => f.required && (!f.show || f.show(v)) && !String(v[f.key] ?? '').trim());
  if (missing) return { error: `Please fill in "${missing.label}".` };
  if (store === 'tasks') {
    const repeat = v.repeat || 'none';
    if (repeat !== 'none' && !v.dueDate) return { error: 'A repeating task needs a due date.' };
    return { patch: {
      title: v.title.trim(), list: v.list, waitingOn: v.list === 'waiting' ? (v.waitingOn ?? '').trim() : '',
      dueDate: blank(v.dueDate), followUpDate: blank(v.followUpDate), priority: v.priority, repeat,
      area: v.area, notes: v.notes ?? '',
    } };
  }
  if (store === 'events') {
    if (!v.allDay && !v.time) return { error: 'Please add a start time, or tick "All day".' };
    const start = new Date(`${v.date}T${v.allDay ? '00:00' : v.time}`);
    let end = null;
    if (!v.allDay && v.endTime) {
      end = new Date(`${v.date}T${v.endTime}`);
      if (end <= start) return { error: 'The end time is before the start time.' };
    }
    return { patch: {
      title: v.title.trim(), kind: v.kind, allDay: !!v.allDay, unusual: !!v.unusual,
      start: start.toISOString(), end: end ? end.toISOString() : null, area: v.area, notes: v.notes ?? '',
      location: (v.location ?? '').trim(), countdown: !!v.countdown,
    } };
  }
  if (store === 'people') {
    const every = blank(v.checkInEvery);
    return { patch: {
      name: v.name.trim(), birthday: blank(v.birthday), area: v.area,
      checkInEvery: every === null ? null : Math.max(1, Math.round(Number(every))),
      lastContactAt: v.lastContactAt ? new Date(`${v.lastContactAt}T12:00`).toISOString() : null,
      giftIdeas: v.giftIdeas ?? '', notes: v.notes ?? '',
    } };
  }
  if (store === 'bills') {
    const day = Math.round(Number(v.dueDay));
    if (v.repeat === 'monthly' && !(day >= 1 && day <= 31)) return { error: 'The due day should be between 1 and 31.' };
    return { patch: {
      name: v.name.trim(), amount: (v.amount ?? '').trim(), repeat: v.repeat, area: v.area,
      dueDay: v.repeat === 'monthly' ? day : (Number(v.dueDay) || 1),
      dueDate: v.repeat === 'monthly' ? null : blank(v.dueDate),
      lastPaidAt: v.lastPaidAt ? new Date(`${v.lastPaidAt}T12:00`).toISOString() : null,
    } };
  }
  return { error: 'Unknown kind of record.' };
}

export const TITLES = { tasks: 'task', events: 'event', people: 'person', bills: 'bill' };
export const BACK = { tasks: '#/tasks', events: '#/calendar', people: '#/people', bills: '#/bills' };
