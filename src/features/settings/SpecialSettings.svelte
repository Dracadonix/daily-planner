<script>
  // Birthday, bedtime, seasons, holidays and the welcome tour.
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { MONTHS } from '../records/fields.js';
  import { COUNTRIES, guessCountry, holidayCountryOf } from '../../data/holidays.js';

  let bm = $state(prefs.birthday?.slice(0, 2) ?? '');
  let bd = $state(prefs.birthday ? String(Number(prefs.birthday.slice(3))) : '');
  let bMsg = $state('');
  function saveBirthday() {
    bMsg = '';
    if (!bm || !bd) { if (!bm && !bd) { prefs.birthday = null; persist(); } return; }
    const max = new Date(2024, Number(bm), 0).getDate();
    const d = Number(bd);
    if (!(d >= 1 && d <= max)) { bMsg = `That month has ${max} days.`; return; }
    prefs.birthday = `${bm}-${String(d).padStart(2, '0')}`;
    persist();
    bMsg = 'Saved.';
  }
  function clearBirthday() {
    bm = bd = '';
    prefs.birthday = null;
    persist();
    bMsg = '';
  }
  let bedOn = $state(!!prefs.bedtime);
  function setBed() {
    if (!bedOn) prefs.bedtime = null;
    else prefs.bedtime ||= '22:30';
    persist();
  }
  const country = $derived(holidayCountryOf(prefs));
</script>

<section class="card stack" aria-labelledby="special-h">
  <h2 id="special-h">Special days</h2>
  <fieldset>
    <legend>Your birthday <span class="small muted">(optional, for a little celebration)</span></legend>
    <div class="row nowrap">
      <select aria-label="Your birthday month" bind:value={bm} onchange={saveBirthday}>
        <option value="">Month</option>
        {#each MONTHS as m, i}<option value={String(i + 1).padStart(2, '0')}>{m}</option>{/each}
      </select>
      <input aria-label="Your birthday day" type="number" min="1" max="31" placeholder="Day" bind:value={bd} onchange={saveBirthday} />
      {#if prefs.birthday}<button class="small" onclick={clearBirthday}>Clear</button>{/if}
    </div>
    {#if bMsg}<p class="small muted" role="status">{bMsg}</p>{/if}
  </fieldset>

  <div>
    <label for="hol-country">Public holidays on the calendar</label>
    <select id="hol-country" value={country} onchange={(e) => { prefs.holidayCountry = e.currentTarget.value; persist(); }}>
      {#each COUNTRIES as c}<option value={c.id}>{c.label}</option>{/each}
      <option value="none">Don't show holidays</option>
    </select>
    <p class="small muted">Worked out on this device, no internet needed. Holidays tomorrow get a heads-up. Days off can move when a holiday falls on a weekend.{#if !prefs.holidayCountry} (Guessed from your device: {COUNTRIES.find((c) => c.id === guessCountry())?.label ?? 'none for your country yet'}.){/if}</p>
    {#if COUNTRIES.find((c) => c.id === country)?.note}<p class="small muted">{COUNTRIES.find((c) => c.id === country).note}</p>{/if}
  </div>
</section>

<section class="card stack" aria-labelledby="calm-h">
  <h2 id="calm-h">Calm touches</h2>
  <label class="check"><input type="checkbox" bind:checked={bedOn} onchange={setBed} /> Bedtime wind-down reminder</label>
  {#if bedOn}
    <div class="row nowrap">
      <label for="bedtime" class="inline">Bedtime</label>
      <input id="bedtime" type="time" bind:value={prefs.bedtime} onchange={persist} />
    </div>
    <p class="small muted">A gentle card shows on Today in the 45 minutes before, while the app is open.</p>
  {/if}
  <label class="check"><input type="checkbox" bind:checked={prefs.seasonal} onchange={persist} /> Seasonal accent colour</label>
  {#if prefs.seasonal}
    <div class="row" role="group" aria-label="Hemisphere">
      {#each [['north', 'Northern hemisphere'], ['south', 'Southern hemisphere']] as [id, label]}
        <button class="chip" aria-pressed={prefs.hemisphere === id} onclick={() => { prefs.hemisphere = id; persist(); }}>{label}</button>
      {/each}
    </div>
  {/if}
  <button onclick={() => { prefs.tourDone = false; persist(); }}>Show the welcome tour again</button>
</section>

<style>
  fieldset { border: 0; padding: 0; margin: 0; }
  legend { font-size: var(--text-sm); font-weight: 600; margin-bottom: var(--space-1); padding: 0; }
  .nowrap { flex-wrap: nowrap; }
  .nowrap select { flex: 2; }
  .nowrap input { flex: 1; min-width: 0; }
  .check { display: flex; gap: var(--space-2); align-items: center; font-weight: 500; margin: 0; }
  .check input { width: 20px; height: 20px; flex: none; }
  .inline { margin: 0; }
</style>
