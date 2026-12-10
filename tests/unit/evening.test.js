import { describe, it, expect } from 'vitest';
import { isEvening, closeDay, prioritiesFor, ideaFor, reviewDue, weekReview } from '../../src/features/evening/evening.js';
import { nextBirthday } from '../../src/awareness/rules/people.js';
import { nextDue } from '../../src/awareness/rules/bills.js';
import { COZY, WITH_FRIENDS, JUST_FOR_YOU, LEAVE_IT } from '../../src/content/evening.js';

const at = (s) => new Date(s);
const base = { area: 'home', links: [], createdAt: '2026-12-01T09:00:00.000Z', updatedAt: '2026-12-01T09:00:00.000Z', deletedAt: null };

describe('evening mode', () => {
  it('starts at the chosen time, or once the day is closed, and mornings start fresh', () => {
    expect(isEvening(at('2026-12-10T16:59:00'), '17:00')).toBe(false);
    expect(isEvening(at('2026-12-10T17:00:00'), '17:00')).toBe(true);
    expect(isEvening(at('2026-12-10T15:00:00'), '17:00', '2026-12-10')).toBe(true);
    expect(isEvening(at('2026-12-11T08:00:00'), '17:00', '2026-12-10')).toBe(false);
    expect(isEvening(at('2026-12-10T19:00:00'), '20:30')).toBe(false);
  });
  it('closing the day keeps up to 3 unique priorities, for tomorrow only', () => {
    const c = closeDay('2026-12-10', ['a', 'b', 'a', 'c', 'd']);
    expect(c).toEqual({ closedOn: '2026-12-10', priorities: { for: '2026-12-11', ids: ['a', 'b', 'c'] } });
    expect(prioritiesFor(c, '2026-12-11')).toEqual(['a', 'b', 'c']);
    expect(prioritiesFor(c, '2026-12-12')).toEqual([]);
    expect(prioritiesFor(null, '2026-12-11')).toEqual([]);
  });
  it('ideas are stable for a day and "another idea" changes them', () => {
    expect(ideaFor(COZY, '2026-12-10', 1)).toBe(ideaFor(COZY, '2026-12-10', 1));
    expect(ideaFor(COZY, '2026-12-10', 1, 1)).not.toBe(ideaFor(COZY, '2026-12-10', 1));
    for (const l of [COZY, WITH_FRIENDS, JUST_FOR_YOU]) expect(l.length).toBeGreaterThanOrEqual(15);
    expect(LEAVE_IT.length).toBeGreaterThan(2);
  });
  it('weekly review is due on Sundays until done', () => {
    expect(reviewDue(at('2026-12-13T10:00:00'), null)).toBe(true); // Sunday
    expect(reviewDue(at('2026-12-13T10:00:00'), '2026-12-13')).toBe(false);
    expect(reviewDue(at('2026-12-14T10:00:00'), null)).toBe(false);
  });
});

describe('week in review', () => {
  it('counts what got done and looks a week ahead without changing anything', () => {
    const data = {
      tasks: [
        { ...base, id: 't1', title: 'Done', doneAt: '2026-12-09T10:00:00.000Z', list: 'today' },
        { ...base, id: 't2', title: 'Old done', doneAt: '2026-11-01T10:00:00.000Z', list: 'today' },
        { ...base, id: 't3', title: 'Weekly', doneAt: null, lastDoneAt: '2026-12-08T10:00:00.000Z', dueDate: '2026-12-15', list: 'today' },
        { ...base, id: 't4', title: 'Late', doneAt: null, dueDate: '2026-12-01', list: 'today' },
        { ...base, id: 't5', title: 'Wait', doneAt: null, list: 'waiting' },
      ],
      events: [{ ...base, id: 'e1', title: 'Trip', start: new Date('2026-12-12T09:00:00').toISOString(), allDay: false }],
      people: [{ ...base, id: 'p1', name: 'Ana', birthday: '12-14' }],
      bills: [{ ...base, id: 'b1', name: 'Rent', repeat: 'monthly', dueDay: 15, dueDate: null, lastPaidAt: null }],
      entries: [{ ...base, id: 'w', kind: 'win', date: '2026-12-08', text: 'Yay' }],
    };
    const before = JSON.stringify(data);
    const r = weekReview(data, '2026-12-10', { nextBirthday, nextDue });
    expect(r.done.map((t) => t.id)).toEqual(['t1', 't3']);
    expect(r.overdue.map((t) => t.id)).toEqual(['t4']);
    expect(r.waiting.map((t) => t.id)).toEqual(['t5']);
    expect(r.wins).toHaveLength(1);
    expect(r.nextWeek.map((e) => e.id)).toEqual(['e1']);
    expect(r.birthdays.map(({ d }) => d)).toEqual(['2026-12-14']);
    expect(r.billsDue.map(({ d }) => d)).toEqual(['2026-12-15']);
    expect(JSON.stringify(data)).toBe(before);
  });
});

import { dayOf, partOfDay } from '../../src/features/evening/evening.js';
describe('morning start', () => {
  const at = (s) => new Date(s);
  it('evening lasts until the next morning, not just until midnight', () => {
    expect(isEvening(at('2026-12-11T01:00:00'), '17:00', null, '06:00')).toBe(true);
    expect(isEvening(at('2026-12-11T05:59:00'), '17:00', null, '06:00')).toBe(true);
    expect(isEvening(at('2026-12-11T06:00:00'), '17:00', null, '06:00')).toBe(false);
    expect(isEvening(at('2026-12-11T07:00:00'), '17:00', null, '08:00')).toBe(true);
  });
  it('closing the day still counts after midnight, until morning', () => {
    expect(dayOf(at('2026-12-11T01:00:00'), '06:00')).toBe('2026-12-10');
    expect(isEvening(at('2026-12-11T01:00:00'), '23:00', '2026-12-10', '06:00')).toBe(true);
    expect(isEvening(at('2026-12-11T09:00:00'), '23:00', '2026-12-10', '06:00')).toBe(false);
  });
  it('the greeting follows the person\'s own times', () => {
    expect(partOfDay(at('2026-12-10T07:00:00'), '06:00', '17:00')).toBe('morning');
    expect(partOfDay(at('2026-12-10T13:00:00'), '06:00', '17:00')).toBe('afternoon');
    expect(partOfDay(at('2026-12-10T18:00:00'), '06:00', '20:00')).toBe('afternoon');
    expect(partOfDay(at('2026-12-10T20:00:00'), '06:00', '20:00')).toBe('evening');
    expect(partOfDay(at('2026-12-10T02:00:00'), '06:00', '17:00')).toBe('evening');
    expect(partOfDay(at('2026-12-10T09:30:00'), '09:00', '17:00')).toBe('morning');
  });
});
