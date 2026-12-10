import { describe, it, expect } from 'vitest';
import { listToText, mergeItems, weekStartOf, ingredientsFrom, habitWeek, toggleDay, habitWords, planToText, pickOne } from '../../src/features/tools/tools.js';
import { blanksIn, fillTemplate, BUILTIN_TEMPLATES } from '../../src/content/templates.js';
import { validateRecord } from '../../src/data/models.js';
import { getDB, closeDB, deleteDatabase } from '../../src/data/db.js';

const base = { id: 'x', area: 'home', links: [], createdAt: '2026-12-01T09:00:00.000Z', updatedAt: '2026-12-01T09:00:00.000Z', deletedAt: null };

describe('lists', () => {
  it('share as text with ticks', () => {
    const l = { title: 'Packing', kind: 'list', items: [{ id: '1', text: 'Socks', done: true }, { id: '2', text: 'Charger', done: false }], body: '' };
    expect(listToText(l)).toBe('Packing\n\n☑ Socks\n☐ Charger');
    expect(listToText({ title: 'Idea', kind: 'note', items: [], body: 'Paint the door' })).toBe('Idea\n\nPaint the door');
  });
  it('merging skips what is already there (any case)', () => {
    const { items, added } = mergeItems([{ id: '1', text: 'Milk', done: false }], ['milk', 'Eggs', 'eggs', ' ']);
    expect(added).toBe(1);
    expect(items.map((i) => i.text)).toEqual(['Milk', 'Eggs']);
  });
  it('validation', () => {
    expect(validateRecord('lists', { ...base, title: 'A', kind: 'list', items: [{ id: '1', text: 'x', done: 'no' }], body: '' })).toContain('items invalid');
  });
});

describe('meals', () => {
  it('weeks start on Monday', () => {
    expect(weekStartOf('2026-12-10')).toBe('2026-12-07');
    expect(weekStartOf('2026-12-13')).toBe('2026-12-07');
    expect(weekStartOf('2026-12-14')).toBe('2026-12-14');
  });
  it('ingredients are split and de-duplicated', () => {
    expect(ingredientsFrom({ Monday: { ingredients: 'eggs, milk; Bread' }, Friday: { ingredients: 'milk\ncheese' } })).toEqual(['eggs', 'milk', 'Bread', 'cheese']);
    expect(ingredientsFrom(undefined)).toEqual([]);
  });
});

describe('habits', () => {
  it('last 7 days, toggling, and kind words with no streaks', () => {
    const h = { days: ['2026-12-04', '2026-12-09', '2026-12-10'] };
    const w = habitWeek(h, '2026-12-10');
    expect(w.days).toHaveLength(7);
    expect(w.count).toBe(3);
    expect(w.days[0].date).toBe('2026-12-04');
    expect(toggleDay(h.days, '2026-12-09')).toEqual(['2026-12-04', '2026-12-10']);
    expect(toggleDay(['2026-12-10'], '2026-12-08')).toEqual(['2026-12-08', '2026-12-10']);
    expect(habitWords(0)).not.toMatch(/streak|miss|fail/i);
    expect(habitWords(3)).toBe('3 of the last 7 days.');
  });
});

describe('templates, plans and decisions', () => {
  it('finds blanks and fills them, leaving empty ones visible', () => {
    expect(blanksIn('Hi {name}', 'about {thing} with {name}')).toEqual(['name', 'thing']);
    expect(fillTemplate('Hi {name}, re {thing}', { name: ' Jo ' })).toBe('Hi Jo, re {thing}');
    expect(BUILTIN_TEMPLATES.map((t) => t.builtinId)).toEqual(expect.arrayContaining(['thanks', 'late', 'reschedule', 'checkin', 'congrats', 'no']));
  });
  it('plan as text', () => {
    const t = planToText({ title: 'Games night', date: '2026-12-12', time: '19:00', place: "Sam's", guests: [{ id: '1', name: 'Jo', bringing: 'snacks' }, { id: '2', name: 'Ana', bringing: '' }], notes: '' });
    expect(t).toContain('Games night');
    expect(t).toContain("Where: Sam's");
    expect(t).toContain('- Jo (bringing snacks)');
    expect(t).toContain('- Ana');
  });
  it('random pick avoids the last one when it can', () => {
    expect(pickOne(['a', 'b'], () => 0, 'a')).toBe('b');
    expect(pickOne(['a'], () => 0, 'a')).toBe('a');
    expect(pickOne([], () => 0)).toBeNull();
  });
  it('database v4 has the tool stores', async () => {
    await deleteDatabase();
    const db = await getDB();
    expect([...db.objectStoreNames]).toEqual(expect.arrayContaining(['templates', 'lists', 'habits', 'meals', 'plans']));
    await closeDB();
  });
});
