<script>
  // On a hard or busy day, a few wins come back. On a win's anniversary, it says so.
  import { liveList } from '../../data/live.svelte.js';
  import { localDate } from '../../data/ids.js';
  import { filterByView } from '../../data/areas.js';
  import { prefs } from '../../data/prefs.svelte.js';
  import { viewState } from '../../app/view.svelte.js';
  import { awareness } from '../../awareness/awareness.svelte.js';
  import { tasksForTab } from '../tasks/taskLists.js';
  import { resurface, onThisDay } from './entries.js';

  const entries = liveList('entries');
  const today = localDate();
  const busyCount = $derived(
    filterByView(awareness.records.events ?? [], viewState.view).filter((e) => localDate(new Date(e.start)) === today).length
    + tasksForTab(filterByView(awareness.records.tasks ?? [], viewState.view), 'today', today).length,
  );
  const back = $derived(prefs.selfCare.wins ? resurface(entries.items, today, busyCount) : { reason: null, wins: [] });
  const anniversary = $derived(onThisDay(entries.items, today)[0] ?? null);
  const yearsAgo = (d) => Number(today.slice(0, 4)) - Number(d.slice(0, 4));
</script>

{#if back.reason === 'busy'}
  <section class="card soft" aria-label="You've got this">
    <p class="big">A full day today. You've got this.</p>
    {#if back.wins.length}<p class="small muted">A few things you've already pulled off:</p>{/if}
    <ul>{#each back.wins as w (w.id)}<li>{w.text}</li>{/each}</ul>
  </section>
{:else if back.reason === 'hard' && back.wins.length}
  <section class="card soft" aria-label="From your Wins Jar">
    <p class="big">Rough day. Here are a few wins, for the record.</p>
    <ul>{#each back.wins as w (w.id)}<li>{w.text}</li>{/each}</ul>
  </section>
{/if}
{#if anniversary}
  <section class="card soft" aria-label="On this day">
    <p class="small muted">{yearsAgo(anniversary.date) === 1 ? 'One year' : `${yearsAgo(anniversary.date)} years`} ago today</p>
    <p class="big">{anniversary.text}</p>
  </section>
{/if}

<style>
  .soft { background: color-mix(in srgb, var(--accent) 7%, var(--surface)); }
  .big { font-family: var(--font-serif); font-size: 1.15rem; margin: 0 0 var(--space-1); }
  ul { margin: var(--space-1) 0 0; padding-left: 1.1em; }
</style>
