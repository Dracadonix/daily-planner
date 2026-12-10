// Public holidays, worked out on the device from simple rules: no API, works offline.
// Dates are the holidays themselves. When one falls on a weekend, the day off may move.

const pad = (n) => String(n).padStart(2, '0');
const ymd = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const dow = (y, m, d) => new Date(y, m - 1, d).getDay();

/** The nth weekday (0 = Sunday) of a month; n = -1 means the last one. */
function nthWeekday(y, m, weekday, n) {
  if (n > 0) {
    const first = dow(y, m, 1);
    return ymd(y, m, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7);
  }
  const lastDay = new Date(y, m, 0).getDate();
  const last = dow(y, m, lastDay);
  return ymd(y, m, lastDay - ((last - weekday + 7) % 7));
}

/** Easter Sunday (Western), by the anonymous Gregorian algorithm. */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return ymd(y, month, day);
}
const shift = (date, days) => {
  const [y, m, d] = date.split('-').map(Number);
  const t = new Date(y, m - 1, d + days);
  return ymd(t.getFullYear(), t.getMonth() + 1, t.getDate());
};

export const COUNTRIES = [
  { id: 'US', label: 'United States' },
  { id: 'GB', label: 'United Kingdom (England and Wales)' },
  { id: 'CA', label: 'Canada' },
  { id: 'AU', label: 'Australia' },
];

const RULES = {
  US: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [nthWeekday(y, 1, 1, 3), 'Martin Luther King Jr. Day'],
    [nthWeekday(y, 2, 1, 3), "Presidents' Day"],
    [nthWeekday(y, 5, 1, -1), 'Memorial Day'],
    [ymd(y, 6, 19), 'Juneteenth'],
    [ymd(y, 7, 4), 'Independence Day'],
    [nthWeekday(y, 9, 1, 1), 'Labor Day'],
    [nthWeekday(y, 10, 1, 2), "Columbus Day / Indigenous Peoples' Day"],
    [ymd(y, 11, 11), 'Veterans Day'],
    [nthWeekday(y, 11, 4, 4), 'Thanksgiving'],
    [ymd(y, 12, 25), 'Christmas Day'],
  ],
  GB: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [shift(easter(y), -2), 'Good Friday'],
    [shift(easter(y), 1), 'Easter Monday'],
    [nthWeekday(y, 5, 1, 1), 'Early May bank holiday'],
    [nthWeekday(y, 5, 1, -1), 'Spring bank holiday'],
    [nthWeekday(y, 8, 1, -1), 'Summer bank holiday'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Boxing Day'],
  ],
  CA: (y) => {
    // Victoria Day: the last Monday on or before May 24.
    const may24 = dow(y, 5, 24);
    return [
      [ymd(y, 1, 1), "New Year's Day"],
      [shift(easter(y), -2), 'Good Friday'],
      [ymd(y, 5, 24 - ((may24 - 1 + 7) % 7)), 'Victoria Day'],
      [ymd(y, 7, 1), 'Canada Day'],
      [nthWeekday(y, 9, 1, 1), 'Labour Day'],
      [ymd(y, 9, 30), 'National Day for Truth and Reconciliation'],
      [nthWeekday(y, 10, 1, 2), 'Thanksgiving'],
      [ymd(y, 11, 11), 'Remembrance Day'],
      [ymd(y, 12, 25), 'Christmas Day'],
      [ymd(y, 12, 26), 'Boxing Day'],
    ];
  },
  AU: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 26), 'Australia Day'],
    [shift(easter(y), -2), 'Good Friday'],
    [shift(easter(y), 1), 'Easter Monday'],
    [ymd(y, 4, 25), 'Anzac Day'],
    [nthWeekday(y, 6, 1, 2), "King's Birthday (most states)"],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Boxing Day'],
  ],
};

/** Holidays between two dates (YYYY-MM-DD, inclusive), sorted. Unknown country or 'none' -> []. */
export function holidaysBetween(country, from, to) {
  const rule = RULES[country];
  if (!rule) return [];
  const out = [];
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    for (const [date, name] of rule(y)) if (date >= from && date <= to) out.push({ date, name });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** A starting guess from the device's language setting (e.g. en-GB -> GB), else US. */
export function guessCountry(lang = globalThis.navigator?.language ?? '') {
  const region = lang.split('-')[1]?.toUpperCase();
  if (region === 'UK') return 'GB';
  return RULES[region] ? region : 'US';
}

/** The country whose holidays to show: the person's choice, or a guess. 'none' = off. */
export const holidayCountryOf = (prefs) => prefs?.holidayCountry ?? guessCountry();
