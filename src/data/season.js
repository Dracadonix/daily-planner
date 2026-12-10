// A gentle accent colour that shifts with the season.
export const SEASONS = {
  winter: { label: 'Winter', color: '#6f8fae', emoji: '❄️' },
  spring: { label: 'Spring', color: '#8fb07a', emoji: '🌱' },
  summer: { label: 'Summer', color: '#d0a24a', emoji: '☀️' },
  autumn: { label: 'Autumn', color: '#c47a45', emoji: '🍂' },
};

/** Meteorological seasons. The southern hemisphere is six months the other way. */
export function seasonOf(date, hemisphere = 'north') {
  let m = date.getMonth(); // 0 = January
  if (hemisphere === 'south') m = (m + 6) % 12;
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'spring';
  if (m <= 7) return 'summer';
  return 'autumn';
}
