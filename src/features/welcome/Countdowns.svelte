<script>
  // Countdowns on Today, for events marked "Count down to this".
  import { filterByView } from '../../data/areas.js';
  import { viewState } from '../../app/view.svelte.js';
  import { awareness } from '../../awareness/awareness.svelte.js';
  import { countdowns, countdownWords } from './special.js';

  const items = $derived(countdowns(filterByView(awareness.records.events ?? [], viewState.view)));
  const ICON = { trip: '🧳', birthday: '🎂', holiday: '🎉', event: '⏳' };
</script>

{#if items.length}
  <section class="card" aria-label="Countdowns">
    <ul class="cd">
      {#each items as c (c.id)}
        <li>
          <a href={`#/record/events/${encodeURIComponent(c.id)}`}><span aria-hidden="true">{ICON[c.kind] ?? '⏳'}</span> {c.title}</a>
          <strong class="days">{countdownWords(c.days)}</strong>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .cd { list-style: none; padding: 0; margin: 0; display: grid; gap: var(--space-2); }
  .cd li { display: flex; justify-content: space-between; gap: var(--space-3); align-items: baseline; }
  .cd a { color: var(--text); text-decoration: none; }
  .cd a:hover { text-decoration: underline; }
  .days { color: var(--season, var(--primary)); font-variant-numeric: tabular-nums; white-space: nowrap; }
</style>
