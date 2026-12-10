import { describe, it, expect } from 'vitest';
import { pickNudge, markShown, markAnswered } from '../../src/features/selfcare/nudges.js';
import { weekMoods, shakeJar, resurface, onThisDay, latestFor } from '../../src/features/selfcare/entries.js';
import { promptFor, JOURNAL_PROMPTS } from '../../src/content/selfcare.js';
import { validateRecord } from '../../src/data/models.js';
import { DEFAULT_PREFS, loadPrefs, storage } from '../../src/data/prefsStorage.js';
import { getDB, closeDB, deleteDatabase } from '../../src/data/db.js';

const S = DEFAULT_PREFS.selfCare;
const empty = { current: null, last: {}, lastAny: null, mindfulHour: null };
const at = (hhmm, day = '2026-12-10') => new Date(`${day}T${hhmm}:00`);

describe('self-care nudges', () => {
  it('nothing outside the chosen hours', () => {
    expect(pickNudge(at('07:05'), S, empty)).toBeNull();
    expect(pickNudge(at('21:05'), S, empty)).toBeNull();
  });
  it('a mindful moment near the top of the hour, once per hour', () => {
    const n = pickNudge(at('10:05'), S, empty);
    expect(n.kind).toBe('mindful');
    const log = markAnswered(empty, n, at('10:06'));
    // 30 minutes later (past the gap) it is no longer the top of the hour, so a body nudge instead.
    expect(pickNudge(at('10:40'), S, log).kind).not.toBe('mindful');
  });
  it('only one at a time, and nothing new within the gap (never under 20 minutes)', () => {
    const n = pickNudge(at('10:20'), S, empty);
    expect(n.kind).toBe('water');
    const shown = markShown(empty, n, at('10:20'));
    expect(pickNudge(at('10:30'), S, shown).key).toBe(n.key); // same card stays up
    const answered = markAnswered(shown, n, at('10:31'));
    expect(pickNudge(at('10:45'), { ...S, gapMinutes: 5 }, answered)).toBeNull(); // 5 is raised to 20
    expect(pickNudge(at('10:52'), { ...S, gapMinutes: 5 }, answered)).not.toBeNull();
  });
  it('answered nudges rest for their own interval', () => {
    let log = empty;
    const seen = [];
    for (const t of ['10:20', '10:51', '11:22', '11:53']) {
      const n = pickNudge(at(t), { ...S, mindful: false }, log);
      if (!n) continue;
      seen.push(n.kind);
      log = markAnswered(log, n, at(t));
    }
    expect(seen.filter((k) => k === 'water').length).toBe(1);
  });
  it('meals only around meal times; turning a kind off works; turning all off shows nothing', () => {
    const off = { ...S, mindful: false, kinds: { water: false, stretch: false, outside: false, moment: false, meal: true } };
    expect(pickNudge(at('10:20'), off, empty)).toBeNull();
    expect(pickNudge(at('12:20'), off, empty).kind).toBe('meal');
    expect(pickNudge(at('12:20'), { ...S, mindful: false, nudges: false }, empty)).toBeNull();
  });
});

const e = (o) => ({ id: Math.random().toString(36).slice(2), area: 'shared', links: [], createdAt: `${o.date}T10:00:00.000Z`, updatedAt: `${o.date}T10:00:00.000Z`, deletedAt: null, text: '', mood: null, prompt: '', ...o });

describe('wins, moods and prompts', () => {
  const today = '2026-12-10';
  const entries = [
    e({ kind: 'mood', date: '2026-12-08', mood: 4 }),
    e({ kind: 'mood', date: today, mood: 2 }),
    e({ kind: 'win', date: '2025-12-10', text: 'Ran 5k' }),
    e({ kind: 'win', date: '2026-12-01', text: 'Fixed the door' }),
    e({ kind: 'win', date: '2026-12-02', text: 'Called Gran' }),
    e({ kind: 'win', date: today, text: 'Today win' }),
    e({ kind: 'win', date: '2026-11-01', text: 'Gone', deletedAt: '2026-11-02T00:00:00Z' }),
  ];
  it('week view shows seven days with gaps', () => {
    const w = weekMoods(entries, today);
    expect(w).toHaveLength(7);
    expect(w.filter((d) => d.mood).map((d) => d.date)).toEqual(['2026-12-08', today]);
  });
  it('shaking never returns removed wins and avoids repeating the last one', () => {
    const first = shakeJar(entries, () => 0);
    expect(first.text).not.toBe('Gone');
    expect(shakeJar(entries, () => 0, first.id).id).not.toBe(first.id);
    expect(shakeJar([], () => 0)).toBeNull();
  });
  it('a hard day brings back up to 3 older wins; an ordinary day brings none', () => {
    const r = resurface(entries, today);
    expect(r.reason).toBe('hard');
    expect(r.wins.length).toBe(3);
    expect(r.wins.map((w) => w.text)).not.toContain('Today win');
    expect(resurface(entries, '2026-12-08').reason).toBeNull();
    expect(resurface(entries, '2026-12-08', 6).reason).toBe('busy');
  });
  it('one year ago today', () => {
    expect(onThisDay(entries, today).map((w) => w.text)).toEqual(['Ran 5k']);
  });
  it('journal prompt is stable for a day and changes with "another"', () => {
    expect(promptFor(today)).toBe(promptFor(today));
    expect(promptFor(today, 1)).not.toBe(promptFor(today));
    expect(JOURNAL_PROMPTS.length).toBeGreaterThanOrEqual(30);
  });
  it('entry validation', () => {
    expect(validateRecord('entries', e({ kind: 'mood', date: today, mood: 6 }))).toContain('mood invalid');
    expect(validateRecord('entries', e({ kind: 'win', date: today, text: ' ' }))).toContain('text is empty');
    expect(validateRecord('entries', e({ kind: 'gratitude', date: today, text: 'Tea' }))).toEqual([]);
    expect(latestFor(entries, 'mood', today).mood).toBe(2);
  });
});

describe('settings and storage', () => {
  it('older saved prefs get the new self-care settings filled in', () => {
    storage.setItem('dp:prefs', JSON.stringify({ name: 'Sam', selfCare: { mindful: false, kinds: { water: false } } }));
    const p = loadPrefs();
    expect(p.selfCare.mindful).toBe(false);
    expect(p.selfCare.kinds.water).toBe(false);
    expect(p.selfCare.kinds.meal).toBe(true);
    expect(p.selfCare.gapMinutes).toBe(30);
    storage.removeItem('dp:prefs');
  });
  it('the database upgrade adds the entries store', async () => {
    await deleteDatabase();
    const db = await getDB();
    expect([...db.objectStoreNames]).toContain('entries');
    await closeDB();
  });
});
