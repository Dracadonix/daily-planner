<script>
  import { awareness } from '../../awareness/awareness.svelte.js';
  import { viewState } from '../../app/view.svelte.js';
  import { nextUp } from './nextUp.js';

  let now = $state(new Date());
  $effect(() => {
    const id = setInterval(() => (now = new Date()), 30 * 1000);
    return () => clearInterval(id);
  });
  const next = $derived(nextUp(awareness.records, viewState.view, now));
  const time = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
</script>

<section class="next" aria-label="Next up">
  <span class="label">Next up</span>
  {#if next}
    <a class="what" href={`#/record/${next.kind === 'event' ? 'events' : 'tasks'}/${encodeURIComponent(next.id)}`}>{next.title}</a>
    <span class="when">{next.kind === 'event' && next.when !== 'Happening now' ? `${time(next.at)}, ${next.when}` : next.when}</span>
  {:else}
    <span class="what quiet">Nothing next. Enjoy the space.</span>
  {/if}
</section>

<style>
  .next {
    display: flex; flex-wrap: wrap; column-gap: var(--space-3); row-gap: 2px; align-items: baseline;
    background: var(--surface); border: 1px solid var(--border); border-left: 4px solid var(--area, var(--primary));
    border-radius: var(--radius); padding: var(--space-3) var(--space-4);
  }
  .label { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.07em; color: var(--primary); font-weight: 700; }
  .label { flex-basis: 100%; }
  .what { font-weight: 600; color: var(--text); text-decoration: none; }
  .quiet { font-weight: 400; color: var(--muted); }
  .when { font-size: var(--text-sm); color: var(--muted); white-space: nowrap; }
</style>
