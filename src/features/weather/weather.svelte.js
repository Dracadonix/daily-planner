// Live weather for the screens. Refreshes when the app opens and hourly while open.
import { prefs } from '../../data/prefs.svelte.js';
import { getForecast, readCache } from './weather.js';
import { emitChange } from '../../data/repo.js';

export const weatherState = $state({ forecast: readCache()?.data ?? null, loading: false });

export async function refreshWeather(force = false) {
  if (!prefs.weather?.enabled) {
    weatherState.forecast = null;
    emitChange('weather');
    return;
  }
  weatherState.loading = true;
  weatherState.forecast = await getForecast($state.snapshot(prefs.weather), { force });
  weatherState.loading = false;
  emitChange('weather');
}

if (globalThis.window) {
  refreshWeather();
  setInterval(refreshWeather, 60 * 60 * 1000);
}
