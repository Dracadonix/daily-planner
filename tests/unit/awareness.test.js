import { describe, it, expect } from 'vitest';
import { RULES, computeAlerts, visibleAlerts, alertsForView, groupAndCap, snoozeUntil } from '../../src/awareness/engine.js';
import { nextBirthday } from '../../src/awareness/rules/people.js';
import { nextDue } from '../../src/awareness/rules/bills.js';

// "Now" is Thursday 10 Dec 2026, 9:00 local time.
const NOW = new Date(2026, 11, 10, 9, 0);
const iso = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).toISOString();
let n = 0;
const base = (extra) => ({ id: `r${++n}`, area: 'personal', links: [], createdAt: iso(2026, 12, 1), updatedAt: iso(2026, 12, 1), deletedAt: null, ...extra });
const task = (extra) => base({ title: 'Task', notes: '', list: 'today', dueDate: null, followUpDate: null, priority: 'normal', waitingOn: '', doneAt: null, ...extra });
const event = (extra) => base({ title: 'Event', start: iso(2026, 12, 10, 12), end: null, allDay: false, kind: 'event', unusual: false, ...extra });
const person = (extra) => base({ name: 'Ana', birthday: null, notes: '', giftIdeas: '', lastContactAt: null, checkInEvery: null, ...extra });
const bill = (extra) => base({ name: 'Rent', amount: '', repeat: 'monthly', dueDay: 1, dueDate: null, lastPaidAt: null, ...extra });
const keys = (alerts) => alerts.map((a) => a.key);

describe('task rules', () => {
  it('flags overdue tasks but not done, deleted or future ones', () => {
    const late = task({ dueDate: '2026-12-08' });
    const done = task({ dueDate: '2026-12-08', doneAt: iso(2026, 12, 9) });
    const gone = task({ dueDate: '2026-12-08', deletedAt: iso(2026, 12, 9) });
    const today = task({ dueDate: '2026-12-10' });
    const a = computeAlerts({ tasks: [late, done, gone, today] }, NOW);
    expect(keys(a)).toEqual([`overdue:${late.id}`]);
    expect(a[0].section).toBe('attention');
  });
  it('flags follow-ups due today or earlier', () => {
    const t = task({ followUpDate: '2026-12-10' });
    const later = task({ followUpDate: '2026-12-11' });
    expect(keys(computeAlerts({ tasks: [t, later] }, NOW))).toEqual([`followup:${t.id}`]);
  });
  it('flags things waited on for 7+ days (adjustable)', () => {
    const old = task({ list: 'waiting', waitingOn: 'Sam', createdAt: iso(2026, 12, 2) });
    const fresh = task({ list: 'waiting', createdAt: iso(2026, 12, 8) });
    const a = computeAlerts({ tasks: [old, fresh] }, NOW);
    expect(keys(a)).toEqual([`waiting:${old.id}`]);
    expect(a[0].title).toContain('Sam');
    expect(keys(computeAlerts({ tasks: [old, fresh] }, NOW, { waitingDays: 2 }))).toHaveLength(2);
  });
});

describe('event rules', () => {
  it('finds double bookings once per pair', () => {
    const a = event({ title: 'Dentist', start: iso(2026, 12, 11, 10), end: iso(2026, 12, 11, 11) });
    const b = event({ title: 'Call', start: iso(2026, 12, 11, 10, 30) });
    const c = event({ title: 'Lunch', start: iso(2026, 12, 11, 11) }); // starts as a ends: fine... but overlaps b
    const alerts = computeAlerts({ events: [a, b, c] }, NOW).filter((x) => x.rule === 'overlap');
    expect(alerts).toHaveLength(2);
    expect(new Set(keys(alerts)).size).toBe(2);
  });
  it('ignores all-day events and past events for overlaps', () => {
    const a = event({ allDay: true, start: iso(2026, 12, 11) });
    const b = event({ start: iso(2026, 12, 11, 10) });
    const old1 = event({ start: iso(2026, 12, 9, 10) });
    const old2 = event({ start: iso(2026, 12, 9, 10, 15) });
    expect(computeAlerts({ events: [a, b, old1, old2] }, NOW).filter((x) => x.rule === 'overlap')).toHaveLength(0);
  });
  it('lists events in the next 2 days under Coming up', () => {
    const soon = event({ start: iso(2026, 12, 11, 18) });
    const far = event({ start: iso(2026, 12, 15, 18) });
    const past = event({ start: iso(2026, 12, 10, 8) });
    const a = computeAlerts({ events: [soon, far, past] }, NOW).filter((x) => x.rule === 'event');
    expect(keys(a)).toEqual([`event:${soon.id}`]);
    expect(a[0].detail).toMatch(/^Tomorrow at/);
  });
  it('notices an unusual day tomorrow: trips, holidays, flagged days, early starts', () => {
    const early = event({ title: 'Flight', start: iso(2026, 12, 11, 6, 30) });
    const normal = event({ start: iso(2026, 12, 11, 13) });
    const a = computeAlerts({ events: [early, normal] }, NOW).filter((x) => x.rule === 'tomorrow');
    expect(a).toHaveLength(1);
    expect(a[0].section).toBe('ahead');
    expect(a[0].detail).toContain('early start');
    const trip = event({ kind: 'trip', allDay: true, start: iso(2026, 12, 11) });
    expect(computeAlerts({ events: [trip] }, NOW).some((x) => x.rule === 'tomorrow')).toBe(true);
    expect(computeAlerts({ events: [normal] }, NOW).some((x) => x.rule === 'tomorrow')).toBe(false);
  });
});

describe('people and bills', () => {
  it('birthdays within 7 days, including next year and leap days', () => {
    expect(nextBirthday('1990-12-15', '2026-12-10')).toBe('2026-12-15');
    expect(nextBirthday('01-02', '2026-12-30')).toBe('2027-01-02');
    expect(nextBirthday('02-29', '2027-02-01')).toBe('2027-02-28');
    const soon = person({ name: 'Ana', birthday: '1990-12-15' });
    const later = person({ name: 'Bo', birthday: '12-25' });
    const a = computeAlerts({ people: [soon, later] }, NOW);
    expect(a.map((x) => x.title)).toEqual(["Ana's birthday"]);
  });
  it("haven't talked in a while, only when a check-in interval is set", () => {
    const due = person({ lastContactAt: iso(2026, 11, 1), checkInEvery: 30 });
    const fine = person({ lastContactAt: iso(2026, 12, 1), checkInEvery: 30 });
    const noInterval = person({ lastContactAt: iso(2026, 1, 1) });
    expect(keys(computeAlerts({ people: [due, fine, noInterval] }, NOW))).toEqual([`checkin:${due.id}`]);
  });
  it('monthly bills: next unpaid due date, clamped to month end', () => {
    expect(nextDue(bill({ dueDay: 12 }), '2026-12-10')).toBe('2026-12-12');
    expect(nextDue(bill({ dueDay: 12, lastPaidAt: iso(2026, 12, 9) }), '2026-12-10')).toBe('2027-01-12');
    expect(nextDue(bill({ dueDay: 31 }), '2027-02-10')).toBe('2027-02-28');
    expect(nextDue(bill({ dueDay: 5 }), '2026-12-10')).toBe('2027-01-05');
  });
  it('bills due within 5 days get a heads-up', () => {
    const soon = bill({ dueDay: 12, amount: '$40' });
    const later = bill({ dueDay: 25 });
    const a = computeAlerts({ bills: [soon, later] }, NOW);
    expect(a.map((x) => x.title)).toEqual(['Rent ($40)']);
    expect(a[0].section).toBe('coming');
  });
  it('one-off unpaid bills show until marked paid, overdue under Needs attention', () => {
    const late = bill({ repeat: 'none', dueDate: '2026-12-08' });
    const paid = bill({ repeat: 'none', dueDate: '2026-12-08', lastPaidAt: iso(2026, 12, 7) });
    const a = computeAlerts({ bills: [late, paid] }, NOW);
    expect(a).toHaveLength(1);
    expect(a[0].section).toBe('attention');
  });
});

describe('rain tomorrow', () => {
  it('nudges when tomorrow has a high rain chance', () => {
    const weather = { place: 'Leeds', days: [{ date: '2026-12-11', rainChance: 70 }] };
    const a = computeAlerts({ weather }, NOW);
    expect(a[0]).toMatchObject({ rule: 'rain', section: 'ahead', title: 'Umbrella day tomorrow' });
    expect(computeAlerts({ weather: { days: [{ date: '2026-12-11', rainChance: 20 }] } }, NOW)).toHaveLength(0);
  });
});

describe('engine guarantees', () => {
  it('never changes records: rules get a frozen copy, so a rule that tries to edit throws', () => {
    const t = task({ dueDate: '2026-12-01' });
    const before = structuredClone(t);
    const sneaky = ({ tasks }) => { tasks[0].doneAt = 'now'; return []; };
    RULES.push(sneaky);
    try {
      expect(() => computeAlerts({ tasks: [t] }, NOW)).toThrow();
    } finally {
      RULES.pop();
    }
    expect(t).toEqual(before);
  });
  it('produces no duplicate keys', () => {
    const t = task({ dueDate: '2026-12-01', followUpDate: '2026-12-01' });
    const a = computeAlerts({ tasks: [t, t] }, NOW);
    expect(new Set(keys(a)).size).toBe(a.length);
  });
  it('orders by section: attention, coming, waiting, ahead', () => {
    const a = computeAlerts({
      tasks: [task({ list: 'waiting', createdAt: iso(2026, 11, 1) }), task({ dueDate: '2026-12-01' })],
      events: [event({ start: iso(2026, 12, 11, 18) }), event({ kind: 'trip', allDay: true, start: iso(2026, 12, 11) })],
    }, NOW);
    expect(a.map((x) => x.section)).toEqual(['attention', 'coming', 'coming', 'waiting', 'ahead']);
  });
});

describe('dismiss, snooze, handled', () => {
  const t = task({ dueDate: '2026-12-08' });
  const [alert] = computeAlerts({ tasks: [t] }, NOW);
  it('dismissed and handled alerts stay hidden while nothing changes', () => {
    for (const status of ['dismissed', 'handled']) {
      expect(visibleAlerts([alert], { [alert.key]: { status, fingerprint: alert.fingerprint } }, NOW)).toHaveLength(0);
    }
  });
  it('a dismissed alert comes back if its record changes (new due date)', () => {
    const [moved] = computeAlerts({ tasks: [{ ...t, dueDate: '2026-12-09' }] }, NOW);
    expect(visibleAlerts([moved], { [alert.key]: { status: 'dismissed', fingerprint: alert.fingerprint } }, NOW)).toHaveLength(1);
  });
  it('a dismissal survives unrelated edits like a new title', () => {
    const [renamed] = computeAlerts({ tasks: [{ ...t, title: 'Renamed' }] }, NOW);
    expect(visibleAlerts([renamed], { [alert.key]: { status: 'dismissed', fingerprint: alert.fingerprint } }, NOW)).toHaveLength(0);
  });
  it('snoozed alerts return when the snooze ends', () => {
    const state = { [alert.key]: { status: 'snoozed', fingerprint: alert.fingerprint, snoozeUntil: snoozeUntil('later', NOW) } };
    expect(visibleAlerts([alert], state, NOW)).toHaveLength(0);
    expect(visibleAlerts([alert], state, new Date(2026, 11, 10, 12, 1))).toHaveLength(1);
  });
  it('snooze choices', () => {
    expect(new Date(snoozeUntil('tomorrow', NOW)).getDate()).toBe(11);
    expect(new Date(snoozeUntil('tomorrow', NOW)).getHours()).toBe(9);
    expect(new Date(snoozeUntil('week', NOW)).getDate()).toBe(17);
  });
  it('a completed task makes its alert disappear by itself', () => {
    expect(computeAlerts({ tasks: [{ ...t, doneAt: iso(2026, 12, 10) }] }, NOW)).toHaveLength(0);
  });
});

describe('not overwhelming', () => {
  it('groups 3+ alerts of the same kind and caps what is shown', () => {
    const tasks = [1, 2, 3, 4].map((d) => task({ dueDate: `2026-12-0${d}` }));
    const events = [11, 12].map((h) => event({ start: iso(2026, 12, 11, h, 30), end: iso(2026, 12, 11, h, 45) }));
    const people = ['A', 'B', 'C'].map((name, i) => person({ name, birthday: `12-1${i + 1}` }));
    const alerts = computeAlerts({ tasks, events, people }, NOW);
    const { items, hidden, total } = groupAndCap(alerts, 3);
    expect(items[0]).toMatchObject({ group: true, title: '4 tasks are overdue' });
    expect(items).toHaveLength(3);
    expect(total).toBe(alerts.length);
    expect(hidden).toBeGreaterThan(0);
  });
  it('two of a kind stay separate', () => {
    const alerts = computeAlerts({ tasks: [task({ dueDate: '2026-12-01' }), task({ dueDate: '2026-12-02' })] }, NOW);
    expect(groupAndCap(alerts).items.every((i) => !i.group)).toBe(true);
  });
});

describe('area views', () => {
  it('filters alerts by area; shared shows everywhere', () => {
    const alerts = computeAlerts({ tasks: [task({ area: 'work', dueDate: '2026-12-01' }), task({ area: 'shared', dueDate: '2026-12-01' }), task({ area: 'home', dueDate: '2026-12-01' })] }, NOW);
    expect(alertsForView(alerts, 'work')).toHaveLength(2);
    expect(alertsForView(alerts, 'everything')).toHaveLength(3);
  });
});
