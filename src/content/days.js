// Little extras for the greeting. Plain, generic text: nothing personal lives here.

// Fun and special days, by month and day.
export const SPECIAL_DAYS = {
  '01-01': '🎆 Happy New Year! A fresh page, no pressure to fill it.',
  '02-14': '💌 Happy Valentine\'s Day, to you and everyone you love.',
  '03-14': '🥧 Happy Pi Day. A good excuse for pie.',
  '03-20': '🌱 Around now the seasons turn. Something new is on its way.',
  '04-01': '🃏 April Fools\' Day. Trust no one, especially the calendar.',
  '04-22': '🌍 Happy Earth Day. Step outside if you can.',
  '06-21': '☀️ One of the longest or shortest days of the year, depending where you are.',
  '10-31': '🎃 Happy Halloween! Treats are allowed.',
  '11-13': '🤝 World Kindness Day. Be kind to yourself too.',
  '12-21': '🕯️ The solstice. The light starts turning back around from here.',
  '12-24': '✨ Christmas Eve. Hope tonight is cozy.',
  '12-25': '🎄 Merry Christmas to everyone celebrating, and a calm day to everyone else.',
  '12-31': '🥂 Last day of the year. You made it.',
};

// "You showed up today": a different gentle line each day. No streaks, no score.
export const SHOWED_UP = [
  'You showed up today. That counts.',
  'You\'re here. That\'s the hard part done.',
  'Showing up is enough for today.',
  'Nice to see you today.',
  'You came back. No streaks, no score, just glad you\'re here.',
  'Here you are again. Good.',
  'Today counts, however it goes.',
];

export const specialDayFor = (now) =>
  SPECIAL_DAYS[`${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`] ?? null;

export const showedUpFor = (now) => {
  const n = Math.floor(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / 86400000);
  return SHOWED_UP[((n % SHOWED_UP.length) + SHOWED_UP.length) % SHOWED_UP.length];
};
