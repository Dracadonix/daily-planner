<script>
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { AREAS, VIEWS } from '../../data/areas.js';
  import BackupPanel from './BackupPanel.svelte';
  import WeatherSettings from './WeatherSettings.svelte';
  import SelfCareSettings from './SelfCareSettings.svelte';
  import SpecialSettings from './SpecialSettings.svelte';
  import TimeSelect from '../../components/TimeSelect.svelte';
  import { PALETTES, LIME, isLime } from '../../data/palettes.js';
  import { paletteFor } from '../../app/theme.js';
  import { onMount } from 'svelte';

  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let persisted = $state(null);
  onMount(async () => { persisted = (await navigator.storage?.persisted?.()) ?? null; });
</script>

<h1>Settings</h1>
<div class="stack">
  <section class="card stack" aria-labelledby="you-h">
    <h2 id="you-h">You</h2>
    <div>
      <label for="name">Your name</label>
      <input id="name" bind:value={prefs.name} oninput={persist} />
    </div>
    <div class="times">
      <div>
        <label for="morning">Morning starts at</label>
        <TimeSelect id="morning" bind:value={prefs.morningStart} onchange={persist} from={3} to={13} />
      </div>
      <div>
        <label for="evening">Evening starts at</label>
        <TimeSelect id="evening" bind:value={prefs.eveningStart} onchange={persist} from={12} to={24} />
      </div>
    </div>
    <p class="small muted">Evening mode lasts from your evening until your next morning.</p>
  </section>

  <section class="card stack" aria-labelledby="look-h">
    <h2 id="look-h">Appearance</h2>
    <div class="row" role="group" aria-label="Theme">
      {#each [['system', 'Match device'], ['light', 'Light'], ['dark', 'Dark'], ['evening', 'Dark in the evening']] as [id, label]}
        <button class="chip" aria-pressed={prefs.theme === id} onclick={() => { prefs.theme = id; persist(); }}>{label}</button>
      {/each}
    </div>
    <div class="row" role="group" aria-label="Colour theme">
      {#each [...PALETTES, ...(isLime(prefs.name) ? [LIME] : [])] as p (p.id)}
        <button class="chip swatch" style:--sw={p.light[0]} aria-pressed={paletteFor(prefs) === p.id} onclick={() => { prefs.palette = p.id; persist(); }}>
          <span class="dot" aria-hidden="true"></span>{p.label}
        </button>
      {/each}
    </div>
  </section>

  <section class="card stack" aria-labelledby="areas-h">
    <h2 id="areas-h">Areas</h2>
    <p class="small muted">Switching areas only changes what you see. Shared items show everywhere.</p>
    <div class="colors">
      {#each AREAS as a}
        <label class="color">
          <input type="color" bind:value={prefs.areaColors[a.id]} onchange={persist} />
          {a.label}
        </label>
      {/each}
    </div>
    <h3>Default view by day</h3>
    <div class="days">
      {#each DAYS as d, i}
        <label for={'day-' + i}>{d}</label>
        <select id={'day-' + i} bind:value={prefs.weekdaySchedule[i]} onchange={persist}>
          {#each VIEWS as v}<option value={v.id}>{v.label}</option>{/each}
        </select>
      {/each}
    </div>
    <p class="small muted">Picking an area at the top overrides this until tomorrow.</p>
  </section>

  <section class="card stack" aria-labelledby="heads-h">
    <h2 id="heads-h">Heads-ups</h2>
    <p class="small muted">How early the app mentions things. It only ever suggests; it never changes anything for you.</p>
    <div class="days">
      {#each [['upcomingDays', 'Events, days ahead'], ['birthdayDays', 'Birthdays, days ahead'], ['billDays', 'Bills, days ahead'], ['waitingDays', 'Waiting on someone, after days']] as [key, label]}
        <label for={key}>{label}</label>
        <input id={key} type="number" min="1" max="60" bind:value={prefs.awareness[key]} onchange={persist} />
      {/each}
    </div>
  </section>

  <SpecialSettings />

  <SelfCareSettings />

  <WeatherSettings />

  <BackupPanel />

  <section class="card stack" aria-labelledby="about-h">
    <h2 id="about-h">About and privacy</h2>
    <p class="small">Everything stays on this device. There are no accounts, no tracking and no analytics. If you turn on weather, only a rough location is sent to fetch the forecast.</p>
    <p class="small">
      Reminders only show while the app is open; a web app can't alert you when it's closed.
      For anything important, set a phone alarm too.
    </p>
    {#if persisted !== null}
      <p class="small muted">Storage: {persisted ? 'protected from automatic clean-up' : 'not yet protected. Adding the app to your home screen helps, and regular backups are the real safety net.'}</p>
    {/if}
  </section>
</div>

<style>
  .swatch .dot { width: 12px; height: 12px; border-radius: 50%; background: var(--sw); display: inline-block; }
  .times { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: var(--space-3); }
  .colors { display: flex; flex-wrap: wrap; gap: var(--space-3); }
  .color { display: flex; align-items: center; gap: var(--space-2); font-weight: 500; }
  .color input { width: 40px; height: 32px; border: none; background: none; padding: 0; }
  .days { display: grid; grid-template-columns: max-content 1fr; gap: var(--space-2) var(--space-3); align-items: center; }
  .days label { margin: 0; font-weight: 500; }
  .days input[type='number'] { max-width: 90px; font: inherit; padding: 8px 10px; border: 1px solid var(--border); border-radius: var(--radius-sm); background: var(--surface); color: var(--text); }
</style>
