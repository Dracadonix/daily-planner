// Record shapes. Every record shares the same base fields so filtering,
// backup and linking work the same everywhere.
import { AREA_IDS } from './areas.js';

const isStr = (v) => typeof v === 'string';
const isIsoOrNull = (v) => v === null || (isStr(v) && !Number.isNaN(Date.parse(v)));
export const REPEATS = ['none', 'daily', 'weekly', 'monthly'];
const isDateOrNull = (v) => v === null || (isStr(v) && /^\d{4}-\d{2}-\d{2}$/.test(v));

function validateBase(r) {
  const e = [];
  if (!r || typeof r !== 'object') return ['not an object'];
  if (!isStr(r.id) || !r.id) e.push('id missing');
  if (!AREA_IDS.includes(r.area)) e.push(`unknown area "${r.area}"`);
  if (!isIsoOrNull(r.createdAt) || !r.createdAt) e.push('createdAt invalid');
  if (!isIsoOrNull(r.updatedAt) || !r.updatedAt) e.push('updatedAt invalid');
  if (!isIsoOrNull(r.deletedAt ?? null)) e.push('deletedAt invalid');
  if (!Array.isArray(r.links)) e.push('links must be a list');
  return e;
}

export const MODELS = {
  captures: {
    defaults: { text: '', sortedInto: null },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.text) || !r.text.trim()) e.push('text is empty');
      return e;
    },
  },
  tasks: {
    defaults: {
      title: '', notes: '', list: 'today', dueDate: null, followUpDate: null,
      priority: 'normal', waitingOn: '', doneAt: null,
      // repeat: 'none' | 'daily' | 'weekly' | 'monthly'. A repeating task moves to its next
      // date when you tick it off (you did that, so it's not an automatic action).
      repeat: 'none', lastDoneAt: null,
    },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.title) || !r.title.trim()) e.push('title is empty');
      if (!['today', 'waiting', 'later'].includes(r.list)) e.push('list invalid');
      if (!isDateOrNull(r.dueDate)) e.push('dueDate invalid');
      if (!isDateOrNull(r.followUpDate)) e.push('followUpDate invalid');
      if (!['low', 'normal', 'high'].includes(r.priority)) e.push('priority invalid');
      if (!isIsoOrNull(r.doneAt)) e.push('doneAt invalid');
      if (!REPEATS.includes(r.repeat ?? 'none')) e.push('repeat invalid');
      if ((r.repeat ?? 'none') !== 'none' && !r.dueDate) e.push('a repeating task needs a due date');
      if (!isIsoOrNull(r.lastDoneAt ?? null)) e.push('lastDoneAt invalid');
      return e;
    },
  },
  events: {
    // icsUid: the event's id in another calendar it was imported from, so re-imports don't duplicate.
    defaults: { title: '', start: null, end: null, allDay: false, kind: 'event', unusual: false, notes: '', location: '', icsUid: null, countdown: false },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.title) || !r.title.trim()) e.push('title is empty');
      if (!isStr(r.start) || Number.isNaN(Date.parse(r.start))) e.push('start invalid');
      if (r.end !== null && r.end !== undefined && (!isStr(r.end) || Number.isNaN(Date.parse(r.end)))) e.push('end invalid');
      if (r.end && Date.parse(r.end) < Date.parse(r.start)) e.push('end is before start');
      if (!['event', 'birthday', 'holiday', 'trip'].includes(r.kind)) e.push('kind invalid');
      return e;
    },
  },
  people: {
    defaults: { name: '', birthday: null, notes: '', giftIdeas: '', lastContactAt: null, checkInEvery: null },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.name) || !r.name.trim()) e.push('name is empty');
      // Birthday is "MM-DD" or "YYYY-MM-DD" (the year is optional).
      if (r.birthday !== null && !(isStr(r.birthday) && /^(\d{4}-)?\d{2}-\d{2}$/.test(r.birthday))) e.push('birthday invalid');
      if (!isIsoOrNull(r.lastContactAt)) e.push('lastContactAt invalid');
      if (r.checkInEvery !== null && !(Number.isInteger(r.checkInEvery) && r.checkInEvery > 0)) e.push('checkInEvery invalid');
      return e;
    },
  },
  bills: {
    // repeat 'monthly' uses dueDay (1-31); 'yearly' (renewals) uses the month and day of dueDate;
    // 'none' uses dueDate.
    defaults: { name: '', amount: '', repeat: 'monthly', dueDay: 1, dueDate: null, lastPaidAt: null },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.name) || !r.name.trim()) e.push('name is empty');
      if (!['monthly', 'yearly', 'none'].includes(r.repeat)) e.push('repeat invalid');
      if (r.repeat === 'monthly' && !(Number.isInteger(r.dueDay) && r.dueDay >= 1 && r.dueDay <= 31)) e.push('dueDay invalid');
      if (r.repeat === 'none' && !isDateOrNull(r.dueDate)) e.push('dueDate invalid');
      if (r.repeat === 'yearly' && !(isStr(r.dueDate) && isDateOrNull(r.dueDate))) e.push('a yearly bill needs a date');
      if (!isIsoOrNull(r.lastPaidAt)) e.push('lastPaidAt invalid');
      return e;
    },
  },
  entries: {
    // Self-care: kind 'win' | 'mood' | 'gratitude' | 'journal'. `date` is the local day.
    // mood is 1 (rough) to 5 (great), only for kind 'mood'. prompt is the journal prompt.
    defaults: { kind: 'win', date: null, text: '', mood: null, prompt: '' },
    validate: (r) => {
      const e = validateBase(r);
      if (!ENTRY_KINDS.includes(r.kind)) e.push('kind invalid');
      if (!isStr(r.date) || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) e.push('date invalid');
      if (!isStr(r.text)) e.push('text invalid');
      if (r.kind === 'mood' && !(Number.isInteger(r.mood) && r.mood >= 1 && r.mood <= 5)) e.push('mood invalid');
      if (r.kind !== 'mood' && !r.text.trim()) e.push('text is empty');
      return e;
    },
  },
  // Message templates you wrote or changed. Built-in ones live in content/templates.js;
  // editing a built-in saves a copy here with `builtinId` set.
  templates: {
    defaults: { name: '', subject: '', body: '', builtinId: null },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.name) || !r.name.trim()) e.push('name is empty');
      if (!isStr(r.body)) e.push('body invalid');
      return e;
    },
  },
  // Notes and checklists (packing, gifts, movies, groceries...).
  lists: {
    defaults: { title: '', kind: 'list', items: [], body: '', pinned: false },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.title) || !r.title.trim()) e.push('title is empty');
      if (!['list', 'note'].includes(r.kind)) e.push('kind invalid');
      if (!Array.isArray(r.items) || r.items.some((i) => !isStr(i?.id) || !isStr(i?.text) || typeof i.done !== 'boolean')) e.push('items invalid');
      if (!isStr(r.body)) e.push('body invalid');
      return e;
    },
  },
  // Habits are kindly tracked: just which days you did it. No streaks.
  habits: {
    defaults: { name: '', days: [], archived: false },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.name) || !r.name.trim()) e.push('name is empty');
      if (!Array.isArray(r.days) || r.days.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))) e.push('days invalid');
      return e;
    },
  },
  // One meal plan per week. id is the Monday's date: "meals-YYYY-MM-DD".
  meals: {
    defaults: { weekStart: null, days: {} },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.weekStart) || !/^\d{4}-\d{2}-\d{2}$/.test(r.weekStart)) e.push('weekStart invalid');
      if (!r.days || typeof r.days !== 'object' || Array.isArray(r.days)) e.push('days invalid');
      return e;
    },
  },
  // Get-togethers: date, who's coming, who brings what. Shareable as text.
  plans: {
    defaults: { title: '', date: null, time: '', place: '', guests: [], notes: '' },
    validate: (r) => {
      const e = validateBase(r);
      if (!isStr(r.title) || !r.title.trim()) e.push('title is empty');
      if (!isDateOrNull(r.date)) e.push('date invalid');
      if (!Array.isArray(r.guests) || r.guests.some((g) => !isStr(g?.id) || !isStr(g?.name) || !isStr(g?.bringing ?? ''))) e.push('guests invalid');
      return e;
    },
  },
};

export const ENTRY_KINDS = ['win', 'mood', 'gratitude', 'journal'];
export const RECORD_STORES = Object.keys(MODELS);

export function validateRecord(store, record) {
  const model = MODELS[store];
  if (!model) return [`unknown record type "${store}"`];
  return model.validate(record);
}
