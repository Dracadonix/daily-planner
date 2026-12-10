<script>
  // A few habits, kindly tracked. You can tick today or fill in a day you forgot.
  // No streaks, nothing to lose.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create, update, mutate } from '../../data/repo.js';
  import { localDate } from '../../data/ids.js';
  import { atMidnight } from '../../awareness/time.js';
  import { viewState } from '../../app/view.svelte.js';
  import { habitWeek, toggleDay, habitWords } from './tools.js';

  const habits = liveList('habits');
  const today = localDate();
  const shown = $derived(filterByView(habits.items, viewState.view).filter((h) => !h.archived).sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
  const resting = $derived(filterByView(habits.items, viewState.view).filter((h) => h.archived));
  let name = $state('');

  async function add(e) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    name = '';
    await create('habits', { name: n, area: areaForNewRecord(viewState.view) });
  }
  const toggle = (h, date) => mutate('habits', h.id, (c) => ({ days: toggleDay(c.days, date) }));
  const dayLetter = (d) => atMidnight(d).toLocaleDateString(undefined, { weekday: 'narrow' });
  const dayLong = (d) => atMidnight(d).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
</script>

<p><a href="#/tools">← Tools</a></p>
<h1>Habits</h1>
<p class="muted">A few at a time is plenty. Missing a day is just a day.</p>

<form class="row add" onsubmit={add}>
  <input aria-label="New habit" placeholder="e.g. Read 10 pages, Drink water, Stretch" bind:value={name} />
  <button class="primary" type="submit">Add</button>
</form>

<ul class="habits">
  {#each shown as h (h.id)}
    {@const w = habitWeek(h, today)}
    <li class="card">
      <div class="row top">
        <strong>{h.name}</strong>
        <button class="link small" onclick={() => update('habits', h.id, { archived: true })}>Rest this habit</button>
      </div>
      <div class="week" role="group" aria-label={`${h.name}, last 7 days`}>
        {#each w.days as d (d.date)}
          <button class="day" class:on={d.done} class:today={d.date === today} aria-pressed={d.done}
            aria-label={`${h.name} on ${dayLong(d.date)}`} onclick={() => toggle(h, d.date)}>
            <span aria-hidden="true">{d.done ? '✓' : ''}</span>
            <span class="small muted letter" aria-hidden="true">{dayLetter(d.date)}</span>
          </button>
        {/each}
      </div>
      <p class="small muted">{habitWords(w.count)}</p>
    </li>
  {/each}
</ul>

{#if resting.length}
  <details class="resting">
    <summary>Resting habits ({resting.length})</summary>
    <ul>{#each resting as h (h.id)}<li class="row">{h.name} <button class="link small" onclick={() => update('habits', h.id, { archived: false })}>Bring back</button></li>{/each}</ul>
  </details>
{/if}

<style>
  .add { flex-wrap: nowrap; }
  .add input { flex: 1; }
  .habits { list-style: none; padding: 0; margin: var(--space-4) 0 0; display: grid; gap: var(--space-2); }
  .top { justify-content: space-between; }
  .link { background: none; border: 0; padding: 0; min-height: 0; color: var(--primary); font-weight: 500; }
  .week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin: var(--space-3) 0 var(--space-1); }
  .day { display: flex; flex-direction: column; align-items: center; padding: 6px 0; border-radius: var(--radius-sm); min-height: 52px; font-weight: 700; }
  .day.on { background: color-mix(in srgb, var(--area, var(--primary)) 25%, var(--surface)); border-color: var(--area, var(--primary)); }
  .day.today { outline: 2px solid color-mix(in srgb, var(--area, var(--primary)) 50%, transparent); outline-offset: 1px; }
  .letter { font-weight: 500; }
  .resting { margin-top: var(--space-4); }
  .resting summary { cursor: pointer; color: var(--muted); font-weight: 600; }
  .resting ul { list-style: none; padding: 0; }
</style>
