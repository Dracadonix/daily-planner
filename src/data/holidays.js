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

// Shorthands: day before/after Easter, and fixed dates.
const E = (y, n) => shift(easter(y), n);
const W = (y, m, wd, n) => nthWeekday(y, m, wd, n);
/** The first given weekday on or after a date (e.g. Midsummer: the Saturday from June 20). */
const onOrAfter = (y, m, d, weekday) => ymd(y, m, d + ((weekday - dow(y, m, d) + 7) % 7));

// New Zealand's Matariki follows the stars; the government set the dates through 2052.
const MATARIKI = {
  2022: '06-24', 2023: '07-14', 2024: '06-28', 2025: '06-20', 2026: '07-10', 2027: '06-25', 2028: '07-14',
  2029: '07-06', 2030: '06-21', 2031: '07-11', 2032: '07-02', 2033: '06-24', 2034: '07-07', 2035: '06-29',
  2036: '07-18', 2037: '07-10', 2038: '06-25', 2039: '07-15', 2040: '07-06', 2041: '07-19', 2042: '07-11',
  2043: '07-03', 2044: '06-24', 2045: '07-07', 2046: '06-29', 2047: '07-19', 2048: '07-03', 2049: '06-25',
  2050: '07-15', 2051: '06-30', 2052: '06-21',
};

/** Japan's equinox days, by the standard formula (good for 1980 to 2099). */
const equinox = (y, base) => Math.floor(base + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));

// `note` is shown in Settings when some holidays can't be worked out ahead of time.
export const COUNTRIES = [
  { id: 'AU', label: 'Australia', note: 'National holidays only; state holidays are not included.' },
  { id: 'AT', label: 'Austria' },
  { id: 'BE', label: 'Belgium' },
  { id: 'BR', label: 'Brazil', note: 'National holidays only; state and city holidays are not included.' },
  { id: 'CA', label: 'Canada', note: 'National holidays; some provinces differ.' },
  { id: 'DK', label: 'Denmark' },
  { id: 'FR', label: 'France' },
  { id: 'DE', label: 'Germany', note: 'National holidays only; state holidays are not included.' },
  { id: 'IN', label: 'India', note: 'The three national holidays only. Festivals that follow the moon are not included.' },
  { id: 'IE', label: 'Ireland' },
  { id: 'IT', label: 'Italy' },
  { id: 'JP', label: 'Japan', note: 'When a holiday falls on a Sunday, the next weekday is also off; that day is not shown.' },
  { id: 'MX', label: 'Mexico' },
  { id: 'NL', label: 'Netherlands' },
  { id: 'NZ', label: 'New Zealand', note: 'Regional anniversary days are not included.' },
  { id: 'NO', label: 'Norway' },
  { id: 'PH', label: 'Philippines', note: 'Eid holidays and Chinese New Year are set each year, so they are not included.' },
  { id: 'PL', label: 'Poland' },
  { id: 'PT', label: 'Portugal' },
  { id: 'ZA', label: 'South Africa', note: 'When a holiday falls on a Sunday, the Monday is also off; that day is not shown.' },
  { id: 'ES', label: 'Spain', note: 'National holidays only; regional holidays are not included.' },
  { id: 'SE', label: 'Sweden' },
  { id: 'GB', label: 'United Kingdom (England and Wales)' },
  { id: 'US', label: 'United States' },
];

const RULES = {
  US: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [W(y, 1, 1, 3), 'Martin Luther King Jr. Day'],
    [W(y, 2, 1, 3), "Presidents' Day"],
    [W(y, 5, 1, -1), 'Memorial Day'],
    [ymd(y, 6, 19), 'Juneteenth'],
    [ymd(y, 7, 4), 'Independence Day'],
    [W(y, 9, 1, 1), 'Labor Day'],
    [W(y, 10, 1, 2), "Columbus Day / Indigenous Peoples' Day"],
    [ymd(y, 11, 11), 'Veterans Day'],
    [W(y, 11, 4, 4), 'Thanksgiving'],
    [ymd(y, 12, 25), 'Christmas Day'],
  ],
  GB: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Easter Monday'],
    [W(y, 5, 1, 1), 'Early May bank holiday'],
    [W(y, 5, 1, -1), 'Spring bank holiday'],
    [W(y, 8, 1, -1), 'Summer bank holiday'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Boxing Day'],
  ],
  IE: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    // St Brigid's Day: the first Monday in February, or 1 February when that is a Friday.
    [dow(y, 2, 1) === 5 ? ymd(y, 2, 1) : W(y, 2, 1, 1), "St Brigid's Day"],
    [ymd(y, 3, 17), "St Patrick's Day"],
    [E(y, 1), 'Easter Monday'],
    [W(y, 5, 1, 1), 'May bank holiday'],
    [W(y, 6, 1, 1), 'June bank holiday'],
    [W(y, 8, 1, 1), 'August bank holiday'],
    [W(y, 10, 1, -1), 'October bank holiday'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), "St Stephen's Day"],
  ],
  CA: (y) => {
    // Victoria Day: the last Monday on or before May 24.
    const may24 = dow(y, 5, 24);
    return [
      [ymd(y, 1, 1), "New Year's Day"],
      [E(y, -2), 'Good Friday'],
      [ymd(y, 5, 24 - ((may24 - 1 + 7) % 7)), 'Victoria Day'],
      [ymd(y, 7, 1), 'Canada Day'],
      [W(y, 9, 1, 1), 'Labour Day'],
      [ymd(y, 9, 30), 'National Day for Truth and Reconciliation'],
      [W(y, 10, 1, 2), 'Thanksgiving'],
      [ymd(y, 11, 11), 'Remembrance Day'],
      [ymd(y, 12, 25), 'Christmas Day'],
      [ymd(y, 12, 26), 'Boxing Day'],
    ];
  },
  AU: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 26), 'Australia Day'],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 4, 25), 'Anzac Day'],
    [W(y, 6, 1, 2), "King's Birthday (most states)"],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Boxing Day'],
  ],
  NZ: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 2), 'Day after New Year'],
    [ymd(y, 2, 6), 'Waitangi Day'],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 4, 25), 'Anzac Day'],
    [W(y, 6, 1, 1), "King's Birthday"],
    ...(MATARIKI[y] ? [[`${y}-${MATARIKI[y]}`, 'Matariki']] : []),
    [W(y, 10, 1, 4), 'Labour Day'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Boxing Day'],
  ],
  PH: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, -3), 'Maundy Thursday'],
    [E(y, -2), 'Good Friday'],
    [E(y, -1), 'Black Saturday'],
    [ymd(y, 4, 9), 'Araw ng Kagitingan'],
    [ymd(y, 5, 1), 'Labor Day'],
    [ymd(y, 6, 12), 'Independence Day'],
    [ymd(y, 8, 21), 'Ninoy Aquino Day'],
    [W(y, 8, 1, -1), 'National Heroes Day'],
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 11, 2), "All Souls' Day"],
    [ymd(y, 11, 30), 'Bonifacio Day'],
    [ymd(y, 12, 8), 'Feast of the Immaculate Conception'],
    [ymd(y, 12, 24), 'Christmas Eve'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 30), 'Rizal Day'],
    [ymd(y, 12, 31), 'Last day of the year'],
  ],
  IN: (y) => [
    [ymd(y, 1, 26), 'Republic Day'],
    [ymd(y, 8, 15), 'Independence Day'],
    [ymd(y, 10, 2), 'Gandhi Jayanti'],
  ],
  ZA: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 3, 21), 'Human Rights Day'],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Family Day'],
    [ymd(y, 4, 27), 'Freedom Day'],
    [ymd(y, 5, 1), "Workers' Day"],
    [ymd(y, 6, 16), 'Youth Day'],
    [ymd(y, 8, 9), "National Women's Day"],
    [ymd(y, 9, 24), 'Heritage Day'],
    [ymd(y, 12, 16), 'Day of Reconciliation'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Day of Goodwill'],
  ],
  JP: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [W(y, 1, 1, 2), 'Coming of Age Day'],
    [ymd(y, 2, 11), 'National Foundation Day'],
    [ymd(y, 2, 23), "Emperor's Birthday"],
    [ymd(y, 3, equinox(y, 20.8431)), 'Vernal Equinox Day'],
    [ymd(y, 4, 29), 'Showa Day'],
    [ymd(y, 5, 3), 'Constitution Memorial Day'],
    [ymd(y, 5, 4), 'Greenery Day'],
    [ymd(y, 5, 5), "Children's Day"],
    [W(y, 7, 1, 3), 'Marine Day'],
    [ymd(y, 8, 11), 'Mountain Day'],
    [W(y, 9, 1, 3), 'Respect for the Aged Day'],
    [ymd(y, 9, equinox(y, 23.2488)), 'Autumnal Equinox Day'],
    [W(y, 10, 1, 2), 'Sports Day'],
    [ymd(y, 11, 3), 'Culture Day'],
    [ymd(y, 11, 23), 'Labour Thanksgiving Day'],
  ],
  DE: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 5, 1), 'Labour Day'],
    [E(y, 39), 'Ascension Day'],
    [E(y, 50), 'Whit Monday'],
    [ymd(y, 10, 3), 'German Unity Day'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Second day of Christmas'],
  ],
  AT: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 6), 'Epiphany'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 5, 1), 'Labour Day'],
    [E(y, 39), 'Ascension Day'],
    [E(y, 50), 'Whit Monday'],
    [E(y, 60), 'Corpus Christi'],
    [ymd(y, 8, 15), 'Assumption Day'],
    [ymd(y, 10, 26), 'National Day'],
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 12, 8), 'Immaculate Conception'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), "St Stephen's Day"],
  ],
  BE: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 5, 1), 'Labour Day'],
    [E(y, 39), 'Ascension Day'],
    [E(y, 50), 'Whit Monday'],
    [ymd(y, 7, 21), 'National Day'],
    [ymd(y, 8, 15), 'Assumption Day'],
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 11, 11), 'Armistice Day'],
    [ymd(y, 12, 25), 'Christmas Day'],
  ],
  FR: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 5, 1), 'Labour Day'],
    [ymd(y, 5, 8), 'Victory in Europe Day'],
    [E(y, 39), 'Ascension Day'],
    [E(y, 50), 'Whit Monday'],
    [ymd(y, 7, 14), 'Bastille Day'],
    [ymd(y, 8, 15), 'Assumption Day'],
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 11, 11), 'Armistice Day'],
    [ymd(y, 12, 25), 'Christmas Day'],
  ],
  ES: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 6), 'Epiphany'],
    [E(y, -2), 'Good Friday'],
    [ymd(y, 5, 1), 'Labour Day'],
    [ymd(y, 8, 15), 'Assumption Day'],
    [ymd(y, 10, 12), 'National Day of Spain'],
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 12, 6), 'Constitution Day'],
    [ymd(y, 12, 8), 'Immaculate Conception'],
    [ymd(y, 12, 25), 'Christmas Day'],
  ],
  IT: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 6), 'Epiphany'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 4, 25), 'Liberation Day'],
    [ymd(y, 5, 1), 'Labour Day'],
    [ymd(y, 6, 2), 'Republic Day'],
    [ymd(y, 8, 15), 'Ferragosto'],
    ...(y >= 2026 ? [[ymd(y, 10, 4), 'St Francis of Assisi']] : []),
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 12, 8), 'Immaculate Conception'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), "St Stephen's Day"],
  ],
  NL: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, 1), 'Easter Monday'],
    // King's Day moves to the 26th when the 27th is a Sunday.
    [dow(y, 4, 27) === 0 ? ymd(y, 4, 26) : ymd(y, 4, 27), "King's Day"],
    [ymd(y, 5, 5), 'Liberation Day'],
    [E(y, 39), 'Ascension Day'],
    [E(y, 50), 'Whit Monday'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Second day of Christmas'],
  ],
  PT: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, -2), 'Good Friday'],
    [E(y, 0), 'Easter Sunday'],
    [ymd(y, 4, 25), 'Freedom Day'],
    [ymd(y, 5, 1), 'Labour Day'],
    [E(y, 60), 'Corpus Christi'],
    [ymd(y, 6, 10), 'Portugal Day'],
    [ymd(y, 8, 15), 'Assumption Day'],
    [ymd(y, 10, 5), 'Republic Day'],
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 12, 1), 'Restoration of Independence'],
    [ymd(y, 12, 8), 'Immaculate Conception'],
    [ymd(y, 12, 25), 'Christmas Day'],
  ],
  PL: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 6), 'Epiphany'],
    [E(y, 0), 'Easter Sunday'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 5, 1), 'Labour Day'],
    [ymd(y, 5, 3), 'Constitution Day'],
    [E(y, 49), 'Pentecost'],
    [E(y, 60), 'Corpus Christi'],
    [ymd(y, 8, 15), 'Assumption Day'],
    [ymd(y, 11, 1), "All Saints' Day"],
    [ymd(y, 11, 11), 'Independence Day'],
    ...(y >= 2025 ? [[ymd(y, 12, 24), 'Christmas Eve']] : []),
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Second day of Christmas'],
  ],
  SE: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [ymd(y, 1, 6), 'Epiphany'],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 5, 1), 'May Day'],
    [E(y, 39), 'Ascension Day'],
    [ymd(y, 6, 6), 'National Day'],
    [onOrAfter(y, 6, 19, 5), 'Midsummer Eve'],
    [onOrAfter(y, 6, 20, 6), 'Midsummer Day'],
    [onOrAfter(y, 10, 31, 6), "All Saints' Day"],
    [ymd(y, 12, 24), 'Christmas Eve'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Boxing Day'],
    [ymd(y, 12, 31), "New Year's Eve"],
  ],
  NO: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, -3), 'Maundy Thursday'],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Easter Monday'],
    [ymd(y, 5, 1), 'Labour Day'],
    [ymd(y, 5, 17), 'Constitution Day'],
    [E(y, 39), 'Ascension Day'],
    [E(y, 50), 'Whit Monday'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Boxing Day'],
  ],
  DK: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, -3), 'Maundy Thursday'],
    [E(y, -2), 'Good Friday'],
    [E(y, 1), 'Easter Monday'],
    [E(y, 39), 'Ascension Day'],
    [E(y, 50), 'Whit Monday'],
    [ymd(y, 12, 25), 'Christmas Day'],
    [ymd(y, 12, 26), 'Second day of Christmas'],
  ],
  MX: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [W(y, 2, 1, 1), 'Constitution Day'],
    [W(y, 3, 1, 3), "Benito Juárez's Birthday"],
    [ymd(y, 5, 1), 'Labour Day'],
    [ymd(y, 9, 16), 'Independence Day'],
    ...((y - 2024) % 6 === 0 ? [[ymd(y, 10, 1), 'Change of federal government']] : []),
    [W(y, 11, 1, 3), 'Revolution Day'],
    [ymd(y, 12, 25), 'Christmas Day'],
  ],
  BR: (y) => [
    [ymd(y, 1, 1), "New Year's Day"],
    [E(y, -48), 'Carnival Monday'],
    [E(y, -47), 'Carnival Tuesday'],
    [E(y, -2), 'Good Friday'],
    [ymd(y, 4, 21), 'Tiradentes'],
    [ymd(y, 5, 1), 'Labour Day'],
    [E(y, 60), 'Corpus Christi'],
    [ymd(y, 9, 7), 'Independence Day'],
    [ymd(y, 10, 12), 'Our Lady of Aparecida'],
    [ymd(y, 11, 2), "All Souls' Day"],
    [ymd(y, 11, 15), 'Republic Day'],
    ...(y >= 2024 ? [[ymd(y, 11, 20), 'Black Consciousness Day']] : []),
    [ymd(y, 12, 25), 'Christmas Day'],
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

// Time zones that point clearly at one country. Many people keep their phone in US English
// wherever they live, so the time zone is a better first guess than the language.
const ZONES = {
  'Asia/Manila': 'PH', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Tokyo': 'JP',
  'Africa/Johannesburg': 'ZA', 'Pacific/Auckland': 'NZ', 'Pacific/Chatham': 'NZ',
  'Europe/London': 'GB', 'Europe/Dublin': 'IE', 'Europe/Berlin': 'DE', 'Europe/Paris': 'FR', 'Europe/Madrid': 'ES',
  'Atlantic/Canary': 'ES', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE', 'Europe/Vienna': 'AT',
  'Europe/Lisbon': 'PT', 'Atlantic/Madeira': 'PT', 'Atlantic/Azores': 'PT', 'Europe/Warsaw': 'PL',
  'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO', 'Europe/Copenhagen': 'DK',
  'America/Mexico_City': 'MX', 'America/Cancun': 'MX', 'America/Monterrey': 'MX', 'America/Tijuana': 'MX',
  'America/Merida': 'MX', 'America/Chihuahua': 'MX', 'America/Hermosillo': 'MX', 'America/Mazatlan': 'MX',
  'America/Sao_Paulo': 'BR', 'America/Bahia': 'BR', 'America/Fortaleza': 'BR', 'America/Recife': 'BR',
  'America/Manaus': 'BR', 'America/Belem': 'BR',
  'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA',
  'America/Halifax': 'CA', 'America/St_Johns': 'CA', 'America/Regina': 'CA', 'America/Montreal': 'CA',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
  'America/Phoenix': 'US', 'America/Anchorage': 'US', 'Pacific/Honolulu': 'US', 'America/Detroit': 'US', 'America/Boise': 'US',
};
const US_ZONES = ['America/Juneau', 'America/Sitka', 'America/Nome', 'America/Adak', 'America/Yakutat', 'America/Metlakatla', 'America/Menominee'];
const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };

/**
 * A starting guess: the time zone (Asia/Manila -> PH), then the language (en-GB -> GB).
 * Somewhere we have no holidays for -> 'none', so nobody gets another country's holidays by surprise.
 */
export function guessCountry(lang = globalThis.navigator?.language ?? '', zone = deviceZone()) {
  if (ZONES[zone]) return ZONES[zone];
  if (zone.startsWith('Australia/')) return 'AU';
  if (/^America\/(Indiana|Kentucky|North_Dakota)\//.test(zone) || US_ZONES.includes(zone)) return 'US';
  const unknownZone = !zone || zone === 'UTC' || zone.startsWith('Etc/');
  if (!unknownZone) return 'none'; // somewhere we don't cover yet
  const region = lang.split('-')[1]?.toUpperCase();
  if (region === 'UK') return 'GB';
  if (RULES[region]) return region;
  return 'US';
}

/** The country whose holidays to show: the person's choice, or a guess. 'none' = off. */
export const holidayCountryOf = (prefs) => prefs?.holidayCountry ?? guessCountry();
