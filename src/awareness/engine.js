// The Gentle Awareness engine. It READS a snapshot of the data and returns
// suggestions. It never edits, completes, sends or deletes anything: the snapshot
// is frozen, so any attempt to change a record throws.
import { overdueTasks, followUpsDue, waitingTooLong } from './rules/tasks.js';
import { doubleBookings, upcomingEvents, unusualTomorrow } from './rules/events.js';
import { birthdays, haventTalked } from './rules/people.js';
import { billsDue } from './rules/bills.js';
import { rainTomorrow } from './rules/weather.js';
import { localDate } from './time.js';
import { clone } from '../data/compat.js';

export const RULES = [overdueTasks, followUpsDue, doubleBookings, upcomingEvents, birthdays, billsDue, waitingTooLong, haventTalked, unusualTomorrow, rainTomorrow];

export const SECTIONS = [
  { id: 'attention', label: 'Needs attention' },
  { id: 'coming', label: 'Coming up' },
  { id: 'waiting', label: 'Waiting on' },
  { id: 'ahead', label: 'Looking ahead' },
];

export const DEFAULT_SETTINGS = {
  upcomingDays: 2, birthdayDays: 7, billDays: 5, waitingDays: 7,
  overlapDays: 14, earlyHour: 8, rainChance: 50,
};

export const GROUP_NOUNS = {
  overdue: ['task is overdue', 'tasks are overdue'],
  followup: ['follow-up is due', 'follow-ups are due'],
  overlap: ['plans overlap', 'sets of plans overlap'],
  event: ['event coming up', 'events coming up'],
  birthday: ['birthday coming up', 'birthdays coming up'],
  bill: ['bill due soon', 'bills due soon'],
  waiting: ['thing you are waiting on', 'things you are waiting on'],
  checkin: ['person to check in with', 'people to check in with'],
};

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

/** All alerts the rules suggest right now, without duplicates. */
export function computeAlerts(data, now = new Date(), settings = {}) {
  // Rules get a frozen COPY: they can read everything and change nothing.
  const snapshot = deepFreeze(clone({
    tasks: data.tasks ?? [], events: data.events ?? [], people: data.people ?? [],
    bills: data.bills ?? [], weather: data.weather ?? null, holidays: data.holidays ?? [],
  }));
  const ctx = { now, today: localDate(now), settings: { ...DEFAULT_SETTINGS, ...settings } };
  const byKey = new Map();
  for (const rule of RULES) for (const a of rule(snapshot, ctx)) if (!byKey.has(a.key)) byKey.set(a.key, a);
  return [...byKey.values()].sort((a, b) => sectionIndex(a) - sectionIndex(b) || String(a.sort).localeCompare(String(b.sort)));
}
const sectionIndex = (a) => SECTIONS.findIndex((s) => s.id === a.section);

/**
 * Hide alerts the person dismissed, handled or snoozed.
 * A dismissal only holds while the alert's fingerprint is unchanged: moving a
 * task's due date, for example, allows a fresh reminder.
 */
export function visibleAlerts(alerts, states, now = new Date()) {
  return alerts.filter((a) => {
    const s = states[a.key];
    if (!s || s.fingerprint !== a.fingerprint) return true;
    if (s.status === 'snoozed') return Date.parse(s.snoozeUntil) <= now.getTime();
    return false; // dismissed or handled
  });
}

/** Alerts for an area view; shared records count everywhere. */
export function alertsForView(alerts, view) {
  if (view === 'everything') return alerts;
  return alerts.filter((a) => a.areas.some((ar) => ar === view || ar === 'shared'));
}

/**
 * Turn alerts into display items: three or more of the same kind fold into one
 * group ("3 tasks are overdue"), then only the first `cap` items are shown.
 */
export function groupAndCap(alerts, cap = 5) {
  const items = [];
  const counts = {};
  for (const a of alerts) counts[a.rule] = (counts[a.rule] ?? 0) + 1;
  const grouped = new Set();
  for (const a of alerts) {
    if (counts[a.rule] >= 3 && GROUP_NOUNS[a.rule]) {
      if (grouped.has(a.rule)) continue;
      grouped.add(a.rule);
      const members = alerts.filter((x) => x.rule === a.rule);
      items.push({ group: true, rule: a.rule, section: a.section, title: `${members.length} ${GROUP_NOUNS[a.rule][1]}`, alerts: members });
    } else {
      items.push({ group: false, ...a });
    }
  }
  return { items: items.slice(0, cap), hidden: Math.max(0, items.length - cap), total: alerts.length };
}

/** When a snooze ends. */
export function snoozeUntil(choice, now = new Date()) {
  const d = new Date(now);
  if (choice === 'later') d.setHours(d.getHours() + 3);
  else if (choice === 'tomorrow') { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); }
  else if (choice === 'week') { d.setDate(d.getDate() + 7); d.setHours(9, 0, 0, 0); }
  else throw new Error(`unknown snooze "${choice}"`);
  return d.toISOString();
}
