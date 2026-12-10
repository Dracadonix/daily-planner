import { describe, it, expect } from 'vitest';
import { filterByView, matchesView, resolveView, defaultViewFor, areaForNewRecord } from '../../src/data/areas.js';

const rec = (id, area, extra = {}) => ({ id, area, deletedAt: null, ...extra });
const records = [rec('h', 'home'), rec('w', 'work'), rec('p', 'personal'), rec('s', 'shared'), rec('gone', 'home', { deletedAt: '2026-01-01T00:00:00Z' })];

describe('area filtering', () => {
  it('Everything shows every non-deleted record', () => {
    expect(filterByView(records, 'everything').map((r) => r.id)).toEqual(['h', 'w', 'p', 's']);
  });
  it('a single area shows its own records plus shared ones', () => {
    expect(filterByView(records, 'home').map((r) => r.id)).toEqual(['h', 's']);
    expect(filterByView(records, 'work').map((r) => r.id)).toEqual(['w', 's']);
  });
  it('shared records appear in every view', () => {
    for (const v of ['everything', 'home', 'work', 'personal']) expect(matchesView(records[3], v)).toBe(true);
  });
  it('switching views never changes, moves or removes records', () => {
    const before = structuredClone(records);
    for (const v of ['home', 'work', 'personal', 'everything']) filterByView(records, v);
    expect(records).toEqual(before);
  });
});

describe('default view', () => {
  const schedule = { 0: 'personal', 1: 'work', 2: 'work', 3: 'work', 4: 'work', 5: 'work', 6: 'personal' };
  it('follows the weekday schedule', () => {
    expect(defaultViewFor(new Date('2026-12-07T10:00'), schedule)).toBe('work'); // Monday
    expect(defaultViewFor(new Date('2026-12-06T10:00'), schedule)).toBe('personal'); // Sunday
  });
  it('a manual override lasts only for the day it was set', () => {
    const override = { date: '2026-12-07', view: 'home' };
    expect(resolveView({ schedule, override }, '2026-12-07', new Date('2026-12-07T10:00'))).toBe('home');
    expect(resolveView({ schedule, override }, '2026-12-08', new Date('2026-12-08T10:00'))).toBe('work');
  });
  it('new records from Everything go to Personal', () => {
    expect(areaForNewRecord('everything')).toBe('personal');
    expect(areaForNewRecord('work')).toBe('work');
  });
});
