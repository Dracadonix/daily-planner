import { describe, it, expect, beforeEach } from 'vitest';
import { nextUp, inWords } from '../../src/features/dashboard/nextUp.js';
import { roundCoord, resolveUnit, forecastUrl, parseForecast, getForecast, searchPlaces, weatherLine, describeCode } from '../../src/features/weather/weather.js';

const NOW = new Date(2026, 11, 10, 9, 0);
const iso = (h, m = 0, d = 10) => new Date(2026, 11, d, h, m).toISOString();
const ev = (x) => ({ id: x.title, area: 'personal', deletedAt: null, allDay: false, end: null, ...x });
const tk = (x) => ({ id: x.title, area: 'personal', deletedAt: null, list: 'today', doneAt: null, priority: 'normal', dueDate: null, ...x });

describe('Next up', () => {
  it('shows the next timed event today', () => {
    const r = nextUp({ events: [ev({ title: 'Lunch', start: iso(12) }), ev({ title: 'Gym', start: iso(18) })] }, 'everything', NOW);
    expect(r).toMatchObject({ kind: 'event', title: 'Lunch', when: 'in 3 h' });
  });
  it('says "Happening now" for an event in progress', () => {
    const r = nextUp({ events: [ev({ title: 'Standup', start: iso(8, 45), end: iso(9, 15) })] }, 'everything', NOW);
    expect(r.when).toBe('Happening now');
  });
  it('falls back to the most important task, then to nothing', () => {
    const r = nextUp({ tasks: [tk({ title: 'Low', priority: 'low' }), tk({ title: 'Big', priority: 'high' })] }, 'everything', NOW);
    expect(r).toMatchObject({ kind: 'task', title: 'Big' });
    expect(nextUp({}, 'everything', NOW)).toBeNull();
  });
  it('respects the area view', () => {
    const r = nextUp({ events: [ev({ title: 'Work thing', area: 'work', start: iso(10) })] }, 'home', NOW);
    expect(r).toBeNull();
  });
  it('time in words', () => {
    expect(inWords(5 * 60000)).toBe('in 5 min');
    expect(inWords(130 * 60000)).toBe('in 2 h 10 min');
  });
});

describe('weather', () => {
  beforeEach(() => {
    const m = new Map();
    globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  });
  const sample = { daily: { time: ['2026-12-10', '2026-12-11'], weather_code: [61, 2], temperature_2m_max: [52.4, 49], temperature_2m_min: [41.6, 38], precipitation_probability_max: [80, 10] } };
  const okFetch = (body) => async () => ({ ok: true, json: async () => body });

  it('only sends coordinates rounded to about 10 km', () => {
    expect(roundCoord(47.60621)).toBe(47.6);
    const url = new URL(forecastUrl({ lat: 47.60621, lon: -122.33207 }, 'fahrenheit'));
    expect(url.searchParams.get('latitude')).toBe('47.6');
    expect(url.searchParams.get('longitude')).toBe('-122.3');
    expect(url.searchParams.get('temperature_unit')).toBe('fahrenheit');
  });
  it('picks °F for the US and °C elsewhere unless chosen', () => {
    expect(resolveUnit('auto', 'en-US')).toBe('fahrenheit');
    expect(resolveUnit('auto', 'en-GB')).toBe('celsius');
    expect(resolveUnit('celsius', 'en-US')).toBe('celsius');
  });
  it('parses the forecast and writes a friendly line with an umbrella nudge', () => {
    const f = parseForecast(sample, { place: 'Seattle', unit: 'fahrenheit', fetchedAt: NOW.toISOString() });
    expect(f.days[0]).toEqual({ date: '2026-12-10', code: 61, max: 52, min: 42, rainChance: 80 });
    const line = weatherLine(f, '2026-12-10');
    expect(line.text).toBe('Rain, 42° to 52°F');
    expect(line.umbrella).toMatch(/80% chance of rain/);
    expect(weatherLine(f, '2026-12-11').umbrella).toBeNull();
    expect(describeCode(999)).toBe('Mixed weather');
  });
  it('does nothing while weather is off', async () => {
    let called = false;
    expect(await getForecast({ enabled: false }, { fetchFn: async () => { called = true; } })).toBeNull();
    expect(called).toBe(false);
  });
  it('caches for an hour and falls back to the last forecast when offline', async () => {
    const settings = { enabled: true, lat: 47.6, lon: -122.3, place: 'Seattle', units: 'fahrenheit' };
    let calls = 0;
    const fetchFn = async () => { calls++; return { ok: true, json: async () => sample }; };
    const t0 = Date.parse('2026-12-10T17:00:00Z');
    await getForecast(settings, { fetchFn, now: t0 });
    await getForecast(settings, { fetchFn, now: t0 + 30 * 60000 });
    expect(calls).toBe(1);
    const offline = async () => { throw new Error('offline'); };
    const f = await getForecast(settings, { fetchFn: offline, now: t0 + 2 * 3600000 });
    expect(f.place).toBe('Seattle');
  });
  it('searches places and rounds their coordinates', async () => {
    const r = await searchPlaces('Leeds', { fetchFn: okFetch({ results: [{ name: 'Leeds', admin1: 'England', country: 'United Kingdom', latitude: 53.79648, longitude: -1.54785 }] }) });
    expect(r).toEqual([{ label: 'Leeds, England, United Kingdom', lat: 53.8, lon: -1.5 }]);
  });
});
