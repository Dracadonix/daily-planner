import { describe, it, expect } from 'vitest';
import { easter, holidaysBetween, guessCountry, COUNTRIES } from '../../src/data/holidays.js';
import { seasonOf } from '../../src/data/season.js';
import { isBirthday, countdowns, countdownWords, windDown } from '../../src/features/welcome/special.js';
import { unusualTomorrow } from '../../src/awareness/rules/events.js';
import { loadPrefs, storage } from '../../src/data/prefsStorage.js';

describe('holidays', () => {
  it('Easter dates are right', () => {
    expect(easter(2024)).toBe('2024-03-31');
    expect(easter(2025)).toBe('2025-04-20');
    expect(easter(2026)).toBe('2026-04-05');
    expect(easter(2027)).toBe('2027-03-28');
  });
  it('US holidays for 2026 match the published dates', () => {
    const h = Object.fromEntries(holidaysBetween('US', '2026-01-01', '2026-12-31').map((x) => [x.name, x.date]));
    expect(h['Martin Luther King Jr. Day']).toBe('2026-01-19');
    expect(h["Presidents' Day"]).toBe('2026-02-16');
    expect(h['Memorial Day']).toBe('2026-05-25');
    expect(h['Labor Day']).toBe('2026-09-07');
    expect(h.Thanksgiving).toBe('2026-11-26');
  });
  it('UK, Canada and Australia', () => {
    const gb = Object.fromEntries(holidaysBetween('GB', '2026-01-01', '2026-12-31').map((x) => [x.name, x.date]));
    expect(gb['Good Friday']).toBe('2026-04-03');
    expect(gb['Early May bank holiday']).toBe('2026-05-04');
    expect(gb['Summer bank holiday']).toBe('2026-08-31');
    const ca = Object.fromEntries(holidaysBetween('CA', '2026-01-01', '2026-12-31').map((x) => [x.name, x.date]));
    expect(ca['Victoria Day']).toBe('2026-05-18');
    expect(ca.Thanksgiving).toBe('2026-10-12');
    expect(holidaysBetween('CA', '2027-05-01', '2027-05-31')[0].date).toBe('2027-05-24'); // May 24 is a Monday
    const au = Object.fromEntries(holidaysBetween('AU', '2026-01-01', '2026-12-31').map((x) => [x.name, x.date]));
    expect(au["King's Birthday (most states)"]).toBe('2026-06-08');
  });
  it('ranges across years, off, and guessing', () => {
    expect(holidaysBetween('US', '2026-12-20', '2027-01-05').map((x) => x.date)).toEqual(['2026-12-25', '2027-01-01']);
    expect(holidaysBetween('none', '2026-01-01', '2026-12-31')).toEqual([]);
    expect(guessCountry('en-GB', '')).toBe('GB');
    expect(guessCountry('fr-FR', 'UTC')).toBe('FR');
    expect(guessCountry('', '')).toBe('US');
  });
  it('a holiday tomorrow gets a heads-up', () => {
    const [a] = unusualTomorrow({ events: [], holidays: [{ date: '2026-12-25', name: 'Christmas Day' }] }, { today: '2026-12-24', settings: { earlyHour: 7 } });
    expect(a.detail).toContain('Christmas Day (public holiday)');
    expect(a.record).toBeNull();
    expect(a.areas).toEqual(['shared']);
  });
});

describe('special moments', () => {
  it('birthday, including Feb 29 in other years', () => {
    expect(isBirthday('12-10', new Date('2026-12-10T09:00:00'))).toBe(true);
    expect(isBirthday('12-11', new Date('2026-12-10T09:00:00'))).toBe(false);
    expect(isBirthday('02-29', new Date('2027-02-28T09:00:00'))).toBe(true);
    expect(isBirthday('02-29', new Date('2028-02-28T09:00:00'))).toBe(false);
    expect(isBirthday(null)).toBe(false);
  });
  it('countdowns: only flagged, upcoming, soonest first, at most 3', () => {
    const now = new Date('2026-12-10T09:00:00');
    const ev = (id, day, o = {}) => ({ id, title: id, start: new Date(`2026-12-${day}T10:00:00`).toISOString(), countdown: true, kind: 'event', ...o });
    const out = countdowns([ev('c', 20), ev('a', 10), ev('b', 12), ev('d', 25), ev('past', '09'), ev('off', 11, { countdown: false })], now);
    expect(out.map((c) => [c.id, c.days])).toEqual([['a', 0], ['b', 2], ['c', 10]]);
    expect(countdownWords(0)).toBe('Today!');
    expect(countdownWords(1)).toBe('Tomorrow');
    expect(countdownWords(12)).toBe('12 days');
  });
  it('bedtime wind-down window, also across midnight', () => {
    const t = (hm) => new Date(`2026-12-10T${hm}:00`);
    expect(windDown(t('21:44'), '22:30')).toBe(false);
    expect(windDown(t('21:45'), '22:30')).toBe(true);
    expect(windDown(t('22:30'), '22:30')).toBe(false);
    expect(windDown(t('23:50'), '00:15')).toBe(true);
    expect(windDown(t('00:10'), '00:15')).toBe(true);
    expect(windDown(t('21:00'), null)).toBe(false);
  });
  it('seasons, both hemispheres', () => {
    expect(seasonOf(new Date('2026-12-10T12:00:00'))).toBe('winter');
    expect(seasonOf(new Date('2026-04-10T12:00:00'))).toBe('spring');
    expect(seasonOf(new Date('2026-07-10T12:00:00'))).toBe('summer');
    expect(seasonOf(new Date('2026-10-10T12:00:00'))).toBe('autumn');
    expect(seasonOf(new Date('2026-12-10T12:00:00'), 'south')).toBe('summer');
  });
  it('people who set up before the tour existed are not shown it', () => {
    storage.setItem('dp:prefs', JSON.stringify({ setupDone: true, name: 'Sam' }));
    expect(loadPrefs().tourDone).toBe(true);
    storage.setItem('dp:prefs', JSON.stringify({}));
    expect(loadPrefs().tourDone).toBe(false);
    storage.removeItem('dp:prefs');
  });
});

describe('more countries', () => {
  const year = (c, y = 2026) => Object.fromEntries(holidaysBetween(c, `${y}-01-01`, `${y}-12-31`).map((x) => [x.name, x.date]));
  it('Philippines 2026 matches the official proclamation', () => {
    const h = year('PH');
    expect(h['Maundy Thursday']).toBe('2026-04-02');
    expect(h['Good Friday']).toBe('2026-04-03');
    expect(h['Black Saturday']).toBe('2026-04-04');
    expect(h['National Heroes Day']).toBe('2026-08-31');
    expect(h['Rizal Day']).toBe('2026-12-30');
  });
  it('rule-based dates for a few countries', () => {
    expect(year('NZ').Matariki).toBe('2026-07-10');
    expect(year('NZ')['Labour Day']).toBe('2026-10-26');
    expect(year('DE')['Ascension Day']).toBe('2026-05-14');
    expect(year('DE')['Whit Monday']).toBe('2026-05-25');
    expect(year('JP')['Vernal Equinox Day']).toBe('2026-03-20');
    expect(year('JP')['Autumnal Equinox Day']).toBe('2026-09-23');
    expect(year('IE')["St Brigid's Day"]).toBe('2026-02-02');
    expect(year('IE', 2030)["St Brigid's Day"]).toBe('2030-02-01'); // 1 Feb 2030 is a Friday
    expect(year('NL')["King's Day"]).toBe('2026-04-27');
    expect(year('NL', 2025)["King's Day"]).toBe('2025-04-26'); // 27 April 2025 was a Sunday
    expect(year('SE')['Midsummer Eve']).toBe('2026-06-19');
    expect(year('IT')['St Francis of Assisi']).toBe('2026-10-04');
    expect(year('IT', 2025)['St Francis of Assisi']).toBeUndefined();
    expect(year('BR')['Carnival Tuesday']).toBe('2026-02-17');
    expect(year('MX')['Constitution Day']).toBe('2026-02-02');
  });
  it('every country has rules, and every rule gives real dates', () => {
    for (const { id } of COUNTRIES) {
      const list = holidaysBetween(id, '2026-01-01', '2026-12-31');
      expect(list.length, id).toBeGreaterThan(2);
      for (const h of list) expect(Number.isNaN(new Date(`${h.date}T00:00:00`).getTime()), `${id} ${h.name}`).toBe(false);
    }
  });
  it('guesses from the time zone first, and never shows another country by surprise', () => {
    expect(guessCountry('en-US', 'Asia/Manila')).toBe('PH');
    expect(guessCountry('en-US', 'Europe/Berlin')).toBe('DE');
    expect(guessCountry('en-GB', '')).toBe('GB');
    expect(guessCountry('en-US', 'America/New_York')).toBe('US');
    expect(guessCountry('en-US', 'Asia/Singapore')).toBe('none');
    expect(guessCountry('', '')).toBe('US');
    expect(guessCountry('es-CO', 'America/Bogota')).toBe('none');
    expect(guessCountry('en-US', 'America/Indiana/Indianapolis')).toBe('US');
  });
});
