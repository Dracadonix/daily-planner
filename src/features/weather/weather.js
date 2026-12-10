// Weather from Open-Meteo (free, no account, no key): https://open-meteo.com/en/terms
// Off until the person turns it on. Only rough coordinates (rounded to about 10 km)
// are sent; no names or records ever leave the device.

const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search';
const CACHE_KEY = 'dp:weather';
const MAX_AGE = 60 * 60 * 1000; // refresh at most once an hour

/** Round to one decimal place: about 11 km, enough for a forecast. */
export const roundCoord = (x) => Math.round(x * 10) / 10;

const FAHRENHEIT_REGIONS = ['US', 'LR', 'MM', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH'];
export function resolveUnit(units, locale = globalThis.navigator?.language ?? 'en-US') {
  if (units === 'fahrenheit' || units === 'celsius') return units;
  const region = locale.split('-')[1]?.toUpperCase();
  return FAHRENHEIT_REGIONS.includes(region) ? 'fahrenheit' : 'celsius';
}

// WMO weather codes, in plain words.
const CODES = [
  [[0], 'Clear'], [[1], 'Mostly clear'], [[2], 'Partly cloudy'], [[3], 'Cloudy'],
  [[45, 48], 'Foggy'], [[51, 53, 55, 56, 57], 'Drizzle'], [[61, 63, 66], 'Rain'], [[65, 67], 'Heavy rain'],
  [[71, 73, 77], 'Snow'], [[75], 'Heavy snow'], [[80, 81], 'Showers'], [[82], 'Heavy showers'],
  [[85, 86], 'Snow showers'], [[95], 'Thunderstorms'], [[96, 99], 'Thunderstorms with hail'],
];
export const describeCode = (code) => CODES.find(([list]) => list.includes(code))?.[1] ?? 'Mixed weather';

export function forecastUrl({ lat, lon }, unit) {
  const q = new URLSearchParams({
    latitude: String(roundCoord(lat)),
    longitude: String(roundCoord(lon)),
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '3',
    temperature_unit: unit,
  });
  return `${FORECAST}?${q}`;
}

export function parseForecast(json, { place, unit, fetchedAt }) {
  const d = json?.daily;
  if (!d?.time?.length) throw new Error('No forecast in response');
  return {
    place, unit, fetchedAt,
    days: d.time.map((date, i) => ({
      date,
      code: d.weather_code?.[i] ?? null,
      max: Math.round(d.temperature_2m_max?.[i]),
      min: Math.round(d.temperature_2m_min?.[i]),
      rainChance: d.precipitation_probability_max?.[i] ?? 0,
    })),
  };
}

const storage = () => globalThis.localStorage;
export function readCache() {
  try { return JSON.parse(storage()?.getItem(CACHE_KEY) ?? 'null'); } catch { return null; }
}
export function clearCache() { storage()?.removeItem(CACHE_KEY); }

/**
 * Get the forecast for the saved place. Uses the cached copy if it's under an hour
 * old; if the network fails, falls back to the last forecast (or null).
 */
export async function getForecast(settings, { fetchFn = globalThis.fetch, now = Date.now(), force = false } = {}) {
  if (!settings?.enabled || settings.lat == null) return null;
  const unit = resolveUnit(settings.units);
  const key = `${roundCoord(settings.lat)},${roundCoord(settings.lon)},${unit}`;
  const cached = readCache();
  if (!force && cached?.key === key && now - Date.parse(cached.data.fetchedAt) < MAX_AGE) return cached.data;
  try {
    const res = await fetchFn(forecastUrl(settings, unit));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = parseForecast(await res.json(), { place: settings.place, unit, fetchedAt: new Date(now).toISOString() });
    storage()?.setItem(CACHE_KEY, JSON.stringify({ key, data }));
    return data;
  } catch {
    return cached?.key === key ? cached.data : null;
  }
}

/** City search. Returns [{ label, lat, lon }]. */
export async function searchPlaces(name, { fetchFn = globalThis.fetch } = {}) {
  const q = new URLSearchParams({ name, count: '5', language: 'en', format: 'json' });
  const res = await fetchFn(`${GEOCODE}?${q}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return (json.results ?? []).map((r) => ({
    label: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
    lat: roundCoord(r.latitude),
    lon: roundCoord(r.longitude),
  }));
}

/** The one-line summary for the briefing, plus an umbrella nudge. */
export function weatherLine(forecast, today) {
  const day = forecast?.days?.find((d) => d.date === today);
  if (!day) return null;
  const deg = forecast.unit === 'fahrenheit' ? '°F' : '°C';
  const text = `${describeCode(day.code)}, ${day.min}° to ${day.max}${deg}`;
  const umbrella = day.rainChance >= 50 ? `${day.rainChance}% chance of rain. An umbrella would be smart.` : null;
  return { text, umbrella, place: forecast.place };
}
