import { describe, it, expect } from 'vitest';
import { MESSAGES, CATEGORIES } from '../../src/content/perspective.js';
import { GREETING_QUOTES, pickGreetingQuote } from '../../src/content/greetings.js';
import { pickSet } from '../../src/features/perspective/pick.js';

describe('Perspective content', () => {
  it('has at least 150 messages, unique ids, each with a note', () => {
    expect(MESSAGES.length).toBeGreaterThanOrEqual(150);
    expect(new Set(MESSAGES.map((m) => m.id)).size).toBe(MESSAGES.length);
    for (const m of MESSAGES) {
      expect(m.text.length, m.id).toBeGreaterThan(5);
      expect(m.note.length, m.id).toBeGreaterThan(5);
    }
  });
  it('covers every category', () => {
    for (const c of CATEGORIES) expect(MESSAGES.filter((m) => m.category === c.id).length, c.id).toBeGreaterThanOrEqual(15);
  });
  it('philosophy has a source and a "think about today" question', () => {
    for (const m of MESSAGES.filter((x) => x.category === 'philosophy')) {
      expect(m.source, m.id).toBeTruthy();
      expect(m.question, m.id).toMatch(/\?$/);
    }
  });
  it('proverbs show the original characters and a reading', () => {
    for (const m of MESSAGES.filter((x) => x.category === 'proverbs')) {
      expect(m.original, m.id).toMatch(/[぀-ヿ一-鿿]/);
      expect(m.reading, m.id).toMatch(/\((Japanese|Chinese)\)$/);
    }
  });
  it('appreciation messages are marked for review', () => {
    expect(MESSAGES.filter((m) => m.category === 'appreciation').every((m) => m.review)).toBe(true);
  });
});

describe('Perspective selection', () => {
  const now = new Date('2026-12-10T09:00:00Z');
  it('picks exactly one message per category', () => {
    const set = pickSet(MESSAGES, CATEGORIES, {}, { now });
    expect(set.map((m) => m.category)).toEqual(CATEGORIES.map((c) => c.id));
  });
  it('avoids messages seen recently', () => {
    const log = {};
    for (const m of MESSAGES) if (!m.id.endsWith('-07')) log[m.id] = { seenAt: '2026-12-09T09:00:00Z' };
    const set = pickSet(MESSAGES, CATEGORIES, log, { now });
    expect(set.every((m) => m.id.endsWith('-07'))).toBe(true);
  });
  it('when everything was seen, uses the least recently seen', () => {
    const log = Object.fromEntries(MESSAGES.map((m) => [m.id, { seenAt: '2026-12-09T09:00:00Z' }]));
    log['enc-03'] = { seenAt: '2026-12-01T09:00:00Z' };
    const set = pickSet(MESSAGES, CATEGORIES, log, { now });
    expect(set[0].id).toBe('enc-03');
  });
});

describe('greeting quotes', () => {
  it('each has a source', () => {
    expect(GREETING_QUOTES.length).toBeGreaterThanOrEqual(10);
    for (const q of GREETING_QUOTES) expect(q.source).toBeTruthy();
  });
  it('never repeats the previous quote', () => {
    for (let i = 0; i < 50; i++) {
      const last = GREETING_QUOTES[i % GREETING_QUOTES.length].id;
      expect(pickGreetingQuote(last).id).not.toBe(last);
    }
  });
});

describe('quote accuracy guards', () => {
  const all = [...GREETING_QUOTES, ...MESSAGES.filter((m) => m.category === 'philosophy')];
  // Lines widely misattributed or paraphrased in circulation. None may appear.
  const banned = [
    /luck is what happens when preparation/i,
    /every new beginning comes from/i,
    /happiness of your life depends upon the quality/i,
    /very little is needed to make a happy life/i,
    /waste no more time arguing/i,
    /supposition of its being his duty/i,
    /opportunity for a kindness/i,
  ];
  it('contains no known misattributed or paraphrased lines', () => {
    for (const q of all) for (const re of banned) expect(re.test(q.text), `${q.id}: ${re}`).toBe(false);
  });
  it('ids and texts are unique', () => {
    expect(new Set(GREETING_QUOTES.map((q) => q.id)).size).toBe(GREETING_QUOTES.length);
    expect(new Set(all.map((q) => q.text)).size).toBe(all.length);
  });
  it('every philosophy message has a source and a question', () => {
    for (const m of all.filter((q) => q.category)) {
      expect(m.source, m.id).toBeTruthy();
      expect(m.question, m.id).toBeTruthy();
    }
  });
});
