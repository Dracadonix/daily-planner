<script>
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { searchPlaces, roundCoord, clearCache } from '../weather/weather.js';
  import { refreshWeather, weatherState } from '../weather/weather.svelte.js';

  let query = $state('');
  let results = $state([]);
  let status = $state('');

  async function setPlace(lat, lon, place) {
    prefs.weather = { ...prefs.weather, enabled: true, lat: roundCoord(lat), lon: roundCoord(lon), place };
    persist();
    clearCache();
    results = [];
    status = 'Fetching the forecast…';
    await refreshWeather(true);
    status = weatherState.forecast ? 'Weather is on.' : "Couldn't reach the weather service. It will try again later.";
  }

  function useMyLocation() {
    if (!navigator.geolocation) { status = "This device can't share its location. Try typing a city instead."; return; }
    status = 'Asking your phone for your location…';
    navigator.geolocation.getCurrentPosition(
      (pos) => setPlace(pos.coords.latitude, pos.coords.longitude, 'your area'),
      () => (status = 'Location was not shared. You can type a city instead.'),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60 * 60 * 1000 },
    );
  }

  async function search(e) {
    e.preventDefault();
    if (!query.trim()) return;
    status = 'Searching…';
    try {
      results = await searchPlaces(query.trim());
      status = results.length ? '' : 'No places found. Try another spelling.';
    } catch {
      status = "Couldn't search right now. Check your connection.";
    }
  }

  function turnOff() {
    prefs.weather = { enabled: false, lat: null, lon: null, place: '', units: prefs.weather.units };
    persist();
    clearCache();
    refreshWeather();
    status = 'Weather is off, and your location was forgotten.';
  }
</script>

<section class="card stack" aria-labelledby="weather-h">
  <h2 id="weather-h">Weather</h2>
  <p class="small muted">
    Optional. Shows today's forecast in your briefing and a heads-up before rainy days. This is the only
    part of the app that goes online: a rough location (about 10 km) is sent to the free
    <a href="https://open-meteo.com/en/terms" target="_blank" rel="noopener">Open-Meteo</a> service. Nothing else is shared.
  </p>

  {#if prefs.weather.enabled}
    <p>Showing weather for <strong>{prefs.weather.place}</strong>.</p>
  {/if}

  <div class="row">
    <button class={prefs.weather.enabled ? '' : 'primary'} onclick={useMyLocation}>Use my location</button>
    {#if prefs.weather.enabled}<button class="danger" onclick={turnOff}>Turn weather off</button>{/if}
  </div>

  <form class="row search" onsubmit={search}>
    <label for="city" class="visually-hidden">City</label>
    <input id="city" bind:value={query} placeholder="Or type a city" autocomplete="address-level2" />
    <button type="submit">Search</button>
  </form>
  {#if results.length}
    <ul class="results">
      {#each results as r}
        <li><button onclick={() => setPlace(r.lat, r.lon, r.label)}>{r.label}</button></li>
      {/each}
    </ul>
  {/if}

  <div>
    <label for="units">Temperature</label>
    <select id="units" bind:value={prefs.weather.units} onchange={() => { persist(); clearCache(); refreshWeather(true); }}>
      <option value="auto">Automatic</option>
      <option value="fahrenheit">°F</option>
      <option value="celsius">°C</option>
    </select>
  </div>
  {#if status}<p class="small" role="status">{status}</p>{/if}
</section>

<style>
  .search input { flex: 1; min-width: 0; }
  .search { flex-wrap: nowrap; }
  .results { list-style: none; padding: 0; margin: 0; display: grid; gap: var(--space-2); }
  .results button { width: 100%; text-align: left; border-radius: var(--radius-sm); font-weight: 500; }
  select { max-width: 200px; }
</style>
