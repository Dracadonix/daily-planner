import { describe, it, expect } from 'vitest';
import { PALETTES, LIME, paletteById, isLime } from '../../src/data/palettes.js';
import { paletteFor } from '../../src/app/theme.js';

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

describe('colour themes', () => {
  it('every theme keeps text and buttons readable (WCAG AA, 4.5:1 on cards and the page)', () => {
    for (const p of [...PALETTES, LIME]) {
      for (const bg of ['#fffdf9', '#f6f1e9']) expect(contrast(p.light[0], bg), `${p.id} light on ${bg}`).toBeGreaterThanOrEqual(4.5);
      // Softer panels and selected chips: at least 4:1.
      for (const bg of ['#f0e9dd', p.light[1]]) expect(contrast(p.light[0], bg), `${p.id} light on ${bg}`).toBeGreaterThanOrEqual(4);
      for (const bg of ['#26231f', '#1c1a17', '#302c26']) expect(contrast(p.dark[0], bg), `${p.id} dark on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('picks the person\'s choice, Sage by default, lime for Lime', () => {
    expect(paletteFor({})).toBe('sage');
    expect(paletteFor({ palette: 'sea' })).toBe('sea');
    expect(paletteFor({ name: ' LiMe ' })).toBe('lime');
    expect(paletteFor({ name: 'Lime', palette: 'rose' })).toBe('rose');
    expect(isLime('Limerick')).toBe(false);
    expect(paletteById('nope').id).toBe('sage');
  });
});

import { isDark } from '../../src/app/theme.js';
import { yearReview, reviewSeason } from '../../src/features/year/year.js';
import { specialDayFor, showedUpFor, SHOWED_UP } from '../../src/content/days.js';

describe('1.4 extras', () => {
  it('"Dark in the evening" follows the person\'s evening and morning', () => {
    const p = { eveningStart: '18:00', morningStart: '07:00' };
    expect(isDark('evening', p, new Date('2026-12-10T17:59:00'))).toBe(false);
    expect(isDark('evening', p, new Date('2026-12-10T18:00:00'))).toBe(true);
    expect(isDark('evening', p, new Date('2026-12-11T06:30:00'))).toBe(true);
    expect(isDark('evening', p, new Date('2026-12-11T07:00:00'))).toBe(false);
    expect(isDark('dark', p)).toBe(true);
    expect(isDark('light', p)).toBe(false);
  });
  it('special days and the daily "showed up" line', () => {
    expect(specialDayFor(new Date('2026-10-31T09:00:00'))).toContain('Halloween');
    expect(specialDayFor(new Date('2026-10-30T09:00:00'))).toBeNull();
    const a = showedUpFor(new Date('2026-12-10T08:00:00'));
    expect(showedUpFor(new Date('2026-12-10T22:00:00'))).toBe(a); // same all day
    expect(SHOWED_UP).toContain(showedUpFor(new Date('2026-12-11T08:00:00')));
    expect(showedUpFor(new Date('2026-12-11T08:00:00'))).not.toBe(a);
  });
  it('year in review: shows from mid-December to early January', () => {
    expect(reviewSeason(new Date('2026-12-14T12:00:00'))).toBeNull();
    expect(reviewSeason(new Date('2026-12-15T12:00:00'))).toBe(2026);
    expect(reviewSeason(new Date('2027-01-07T12:00:00'))).toBe(2026);
    expect(reviewSeason(new Date('2027-01-08T12:00:00'))).toBeNull();
  });
  it('year in review: counts only that year, only live records, and never changes them', () => {
    const data = {
      tasks: [{ id: 't1', doneAt: '2026-03-02T10:00:00Z' }, { id: 't2', doneAt: '2025-03-02T10:00:00Z' }, { id: 't3', doneAt: '2026-05-01T10:00:00Z', deletedAt: '2026-05-02T00:00:00Z' }],
      entries: [
        { id: 'w1', kind: 'win', date: '2026-02-01', text: 'Ran 5k' }, { id: 'w2', kind: 'win', date: '2025-02-01', text: 'old' },
        { id: 'm1', kind: 'mood', date: '2026-01-05', mood: 4 }, { id: 'm2', kind: 'mood', date: '2026-01-06', mood: 4 }, { id: 'm3', kind: 'mood', date: '2026-01-07', mood: 2 },
        { id: 'g1', kind: 'gratitude', date: '2026-06-01', text: 'sun' },
      ],
      events: [
        { id: 'e1', kind: 'trip', title: 'Lisbon', start: '2026-07-10T09:00:00Z' },
        { id: 'e2', kind: 'event', title: 'A', start: '2026-07-12T09:00:00Z' },
        { id: 'e3', kind: 'event', title: 'B', start: '2026-08-12T09:00:00Z' },
      ],
      habits: [{ id: 'h1', name: 'Walk', days: ['2026-01-01', '2026-01-02', '2025-12-31'] }],
      people: [{ id: 'p1', lastContactAt: '2026-04-01T12:00:00Z' }],
    };
    const frozen = structuredClone(data);
    const r = yearReview(data, 2026, ['x']);
    expect(data).toEqual(frozen);
    expect(r.tasksDone).toBe(1);
    expect(r.wins.map((w) => w.text)).toEqual(['Ran 5k']);
    expect(r.grateful).toBe(1);
    expect(r.moodByMonth[0].mood).toBe(4);
    expect(r.moodByMonth[1].mood).toBeNull();
    expect(r.trips).toEqual(['Lisbon']);
    expect(r.busiestMonth).toBe('July');
    expect(r.habitDays).toEqual([{ name: 'Walk', n: 2 }]);
    expect(r.talkedTo).toBe(1);
    expect(r.favorites).toBe(1);
    expect(r.empty).toBe(false);
    expect(yearReview({}, 2026).empty).toBe(true);
  });
});
