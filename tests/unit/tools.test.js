import { describe, it, expect } from 'vitest';
import { nextDate, completeTask } from '../../src/data/recurrence.js';
import { tasksForTab, recentlyDone, sortTasks } from '../../src/features/tasks/taskLists.js';
import { toForm, fromForm } from '../../src/features/records/fields.js';
import { buildAgenda } from '../../src/features/calendar/agenda.js';
import { nextDue } from '../../src/awareness/rules/bills.js';
import { validateRecord, MODELS } from '../../src/data/models.js';

const base = { id: 'x', area: 'home', links: [], createdAt: '2026-12-01T09:00:00.000Z', updatedAt: '2026-12-01T09:00:00.000Z', deletedAt: null };
const task = (o) => ({ ...base, ...MODELS.tasks.defaults, title: 'T', ...o });

describe('repeating tasks', () => {
  it('steps daily, weekly and monthly, clamping short months', () => {
    expect(nextDate('2026-12-10', 'daily')).toBe('2026-12-11');
    expect(nextDate('2026-12-31', 'weekly')).toBe('2027-01-07');
    expect(nextDate('2027-01-31', 'monthly')).toBe('2027-02-28');
    expect(nextDate('2027-02-28', 'monthly', 31)).toBe('2027-03-31');
    expect(nextDate('2026-12-10', 'none')).toBeNull();
  });
  it('a one-off task is marked done', () => {
    const { patch, next } = completeTask(task({ dueDate: '2026-12-10' }), new Date('2026-12-10T10:00:00'));
    expect(patch.doneAt).toBeTruthy();
    expect(next).toBeNull();
  });
  it('a repeating task stays open and moves past today, even when you were behind', () => {
    const now = new Date('2026-12-10T10:00:00');
    const { patch, next } = completeTask(task({ dueDate: '2026-11-20', repeat: 'weekly' }), now);
    expect(patch.doneAt).toBeNull();
    expect(next).toBe('2026-12-11');
    expect(patch.lastDoneAt).toBe(now.toISOString());
  });
  it('monthly on the 31st keeps coming back on the 31st where it can', () => {
    const { next } = completeTask(task({ dueDate: '2027-01-31', repeat: 'monthly' }), new Date('2027-01-31T10:00:00'));
    expect(next).toBe('2027-02-28');
    const again = completeTask(task({ dueDate: '2027-02-28', repeat: 'monthly' }), new Date('2027-02-28T10:00:00'));
    expect(again.next).toBe('2027-03-28'); // the anchor comes from the stored date
  });
  it('validation: repeating needs a due date; old records without repeat stay valid', () => {
    expect(validateRecord('tasks', task({ repeat: 'weekly' }))).toContain('a repeating task needs a due date');
    const old = task({});
    delete old.repeat;
    delete old.lastDoneAt;
    expect(validateRecord('tasks', old)).toEqual([]);
  });
});

describe('task lists', () => {
  const today = '2026-12-10';
  const ts = [
    task({ id: 'a', list: 'today', priority: 'low' }),
    task({ id: 'b', list: 'today', priority: 'high' }),
    task({ id: 'c', list: 'later', dueDate: '2026-12-09' }),
    task({ id: 'd', list: 'later' }),
    task({ id: 'e', list: 'waiting' }),
    task({ id: 'f', list: 'today', doneAt: '2026-12-09T10:00:00.000Z' }),
    task({ id: 'g', list: 'today', deletedAt: '2026-12-09T10:00:00.000Z' }),
  ];
  it('Today shows today plus Later items that came due, high priority first', () => {
    expect(tasksForTab(ts, 'today', today).map((t) => t.id)).toEqual(['b', 'c', 'a']);
  });
  it('other tabs show their own list only', () => {
    expect(tasksForTab(ts, 'later', today).map((t) => t.id)).toEqual(['c', 'd']);
    expect(tasksForTab(ts, 'waiting', today).map((t) => t.id)).toEqual(['e']);
  });
  it('recently done is newest first and skips removed', () => {
    expect(recentlyDone(ts, new Date('2026-12-10T12:00:00Z')).map((t) => t.id)).toEqual(['f']);
  });
  it('does not change the input', () => {
    const copy = JSON.stringify(ts);
    sortTasks(ts);
    tasksForTab(ts, 'today', today);
    expect(JSON.stringify(ts)).toBe(copy);
  });
});

describe('forms', () => {
  it('requires a title', () => {
    expect(fromForm('tasks', { title: '  ', list: 'today', priority: 'normal', repeat: 'none', area: 'home' }).error).toMatch(/fill in/);
  });
  it('task round trip, and waitingOn is dropped off the waiting list', () => {
    const { patch } = fromForm('tasks', { title: ' Call ', list: 'today', waitingOn: 'Bo', dueDate: '', followUpDate: '', priority: 'high', repeat: 'none', area: 'work', notes: '' });
    expect(patch).toMatchObject({ title: 'Call', waitingOn: '', dueDate: null, priority: 'high' });
    expect(validateRecord('tasks', { ...base, ...MODELS.tasks.defaults, ...patch })).toEqual([]);
  });
  it('events: times become ISO, end before start is refused, all-day needs no time', () => {
    const v = { title: 'Lunch', kind: 'event', date: '2026-12-12', allDay: false, time: '12:30', endTime: '13:30', unusual: false, area: 'home', notes: '' };
    const { patch } = fromForm('events', v);
    expect(new Date(patch.start).getHours()).toBe(12);
    expect(validateRecord('events', { ...base, ...patch })).toEqual([]);
    expect(fromForm('events', { ...v, endTime: '11:00' }).error).toMatch(/before/);
    expect(fromForm('events', { ...v, time: '' }).error).toMatch(/start time/);
    expect(fromForm('events', { ...v, allDay: true, time: '' }).patch.allDay).toBe(true);
    const back = toForm('events', { ...base, ...patch });
    expect(back).toMatchObject({ date: '2026-12-12', time: '12:30', endTime: '13:30' });
  });
  it('people and bills produce valid records', () => {
    const p = fromForm('people', { name: 'Ana', birthday: '03-04', checkInEvery: '14', lastContactAt: '2026-12-01', giftIdeas: '', notes: '', area: 'personal' }).patch;
    expect(p.checkInEvery).toBe(14);
    expect(validateRecord('people', { ...base, ...p })).toEqual([]);
    const b = fromForm('bills', { name: 'Domain', amount: '', repeat: 'yearly', dueDay: 1, dueDate: '2027-03-15', lastPaidAt: '', area: 'home' }).patch;
    expect(validateRecord('bills', { ...base, ...b })).toEqual([]);
    expect(fromForm('bills', { name: 'Rent', repeat: 'monthly', dueDay: 40, area: 'home' }).error).toMatch(/between 1 and 31/);
  });
});

describe('yearly bills', () => {
  const bill = { ...base, ...MODELS.bills.defaults, name: 'Domain', repeat: 'yearly', dueDate: '2025-03-15' };
  it('comes round every year', () => {
    expect(nextDue(bill, '2026-12-10')).toBe('2027-03-15');
    expect(nextDue(bill, '2027-03-15')).toBe('2027-03-15');
  });
  it('paying shortly before counts for that year', () => {
    expect(nextDue({ ...bill, lastPaidAt: '2027-03-01T12:00:00.000Z' }, '2027-03-10')).toBe('2028-03-15');
  });
});

describe('calendar agenda', () => {
  it('mixes events and birthdays by day and skips removed ones', () => {
    const events = [
      { ...base, id: 'e1', title: 'Late', start: new Date('2026-12-11T18:00:00').toISOString(), allDay: false, kind: 'event' },
      { ...base, id: 'e2', title: 'Trip', start: new Date('2026-12-11T00:00:00').toISOString(), allDay: true, kind: 'trip' },
      { ...base, id: 'e3', title: 'Gone', start: new Date('2026-12-11T09:00:00').toISOString(), allDay: false, kind: 'event', deletedAt: '2026-12-01T00:00:00Z' },
    ];
    const people = [{ ...base, id: 'p', name: 'Ana', birthday: '12-12' }];
    const days = buildAgenda(events, people, '2026-12-10', '2027-12-31');
    expect(days.map((d) => d.date)).toEqual(['2026-12-11', '2026-12-12', '2027-12-12']);
    expect(days[0].items.map((i) => i.title)).toEqual(['Trip', 'Late']);
    expect(days[0].items[0].unusual).toBe(true);
    expect(days[1].items[0].title).toBe("Ana's birthday");
  });
});
