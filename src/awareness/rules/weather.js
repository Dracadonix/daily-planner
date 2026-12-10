// Weather rule: a heads-up the evening before a rainy day. Only runs when the
// person has turned weather on; the forecast itself is fetched elsewhere.
import { addDays } from '../time.js';

export function rainTomorrow({ weather }, { today, settings }) {
  const tomorrow = addDays(today, 1);
  const day = weather?.days?.find((d) => d.date === tomorrow);
  if (!day || day.rainChance < settings.rainChance) return [];
  return [{
    key: `rain:${tomorrow}`,
    rule: 'rain',
    section: 'ahead',
    title: 'Umbrella day tomorrow',
    detail: `${day.rainChance}% chance of rain${weather.place ? ` in ${weather.place}` : ''}.`,
    record: null,
    areas: ['shared'],
    fingerprint: tomorrow,
    sort: tomorrow,
  }];
}
