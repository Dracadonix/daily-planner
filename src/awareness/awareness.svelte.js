// Keeps the current alerts on screen up to date: recomputes whenever a record
// or an alert's state changes, and once a minute while the app is open.
import { list, onChange } from '../data/repo.js';
import { prefs } from '../data/prefs.svelte.js';
import { weatherState } from '../features/weather/weather.svelte.js';
import { computeAlerts, visibleAlerts } from './engine.js';
import { holidaysBetween, holidayCountryOf } from '../data/holidays.js';
import { localDate } from '../data/ids.js';
import { addDays } from './time.js';
import { loadAlertStates } from './alertState.js';

// $state.raw: these are replaced wholesale, never edited in place.
let all = $state.raw([]);
let visible = $state.raw([]);
let states = $state.raw({});
let records = $state.raw({});
let ready = $state(false);
export const awareness = {
  get all() { return all; },
  get visible() { return visible; },
  get states() { return states; },
  get records() { return records; },
  get ready() { return ready; },
};

const WATCHED = ['tasks', 'events', 'people', 'bills', 'alertState'];
let data = { tasks: [], events: [], people: [], bills: [] };

async function loadData() {
  const [tasks, events, people, bills, loaded] = await Promise.all([
    list('tasks'), list('events'), list('people'), list('bills'), loadAlertStates(),
  ]);
  data = { tasks, events, people, bills };
  states = loaded;
  records = data;
}

export function recompute(now = new Date()) {
  const today = localDate(now);
  const holidays = holidaysBetween(holidayCountryOf(prefs), today, addDays(today, 7));
  all = computeAlerts({ ...data, holidays, weather: $state.snapshot(weatherState.forecast) }, now, $state.snapshot(prefs.awareness));
  visible = visibleAlerts(all, states, now);
  ready = true;
}

let started = false;
export function startAwareness() {
  if (started) return;
  started = true;
  loadData().then(() => recompute());
  onChange(async (store) => {
    // A new forecast or changed settings only need the rules re-run.
    if (store === 'weather' || store === 'prefs') return recompute();
    if (!WATCHED.includes(store)) return;
    await loadData();
    recompute();
  });
  setInterval(() => recompute(), 60 * 1000);
}
