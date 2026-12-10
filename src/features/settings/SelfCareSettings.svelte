<script>
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { NUDGES } from '../../content/selfcare.js';

  const sc = $derived(prefs.selfCare);
  function clampGap() {
    prefs.selfCare.gapMinutes = Math.max(20, Math.round(Number(prefs.selfCare.gapMinutes) || 20));
    persist();
  }
  function clampHours() {
    const s = prefs.selfCare;
    s.startHour = Math.min(23, Math.max(0, Math.round(Number(s.startHour) || 0)));
    s.endHour = Math.min(24, Math.max(s.startHour + 1, Math.round(Number(s.endHour) || 24)));
    persist();
  }
</script>

<section class="card stack" aria-labelledby="care-h">
  <h2 id="care-h">Self-care reminders</h2>
  <p class="small muted">
    Gentle cards on Today, one at a time. They only appear while the app is open; a web app can't
    alert you when it's closed, so use a phone alarm for anything that matters.
  </p>
  <label class="check"><input type="checkbox" bind:checked={prefs.selfCare.mindful} onchange={persist} /> Mindful moments near the top of each hour</label>
  <label class="check"><input type="checkbox" bind:checked={prefs.selfCare.nudges} onchange={persist} /> Body nudges</label>
  {#if sc.nudges}
    <div class="kinds">
      {#each Object.entries(NUDGES) as [k, n]}
        <label class="check"><input type="checkbox" bind:checked={prefs.selfCare.kinds[k]} onchange={persist} /> {n.label}</label>
      {/each}
    </div>
  {/if}
  <div class="grid">
    <label for="sc-start">From (hour, 0–23)</label>
    <input id="sc-start" type="number" min="0" max="23" bind:value={prefs.selfCare.startHour} onchange={clampHours} />
    <label for="sc-end">Until (hour, 1–24)</label>
    <input id="sc-end" type="number" min="1" max="24" bind:value={prefs.selfCare.endHour} onchange={clampHours} />
    <label for="sc-gap">Minutes between cards (20 or more)</label>
    <input id="sc-gap" type="number" min="20" max="240" bind:value={prefs.selfCare.gapMinutes} onchange={clampGap} />
  </div>
  <label class="check"><input type="checkbox" bind:checked={prefs.selfCare.wins} onchange={persist} /> Bring back a few wins on hard or busy days</label>
  <label class="check"><input type="checkbox" bind:checked={prefs.selfCare.focusSound} onchange={persist} /> Soft chime when the focus timer ends</label>
</section>

<style>
  .check { display: flex; gap: var(--space-2); align-items: center; font-weight: 500; }
  .check input { width: 20px; height: 20px; flex: none; }
  .kinds { display: grid; gap: var(--space-2); padding-left: var(--space-5); }
  .grid { display: grid; grid-template-columns: 1fr max-content; gap: var(--space-2) var(--space-3); align-items: center; }
  .grid label { margin: 0; font-weight: 500; }
  .grid input { width: 90px; }
</style>
