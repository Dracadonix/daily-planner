<script>
  // Alerts under the four briefing headings. With a cap, similar alerts fold
  // into a group and only the first few items show.
  import { SECTIONS, groupAndCap } from '../../awareness/engine.js';
  import AlertItem from './AlertItem.svelte';

  let { alerts, cap = Infinity } = $props();
  const shown = $derived(groupAndCap(alerts, cap));
  const bySection = $derived(SECTIONS.map((s) => ({ ...s, items: shown.items.filter((i) => i.section === s.id) })).filter((s) => s.items.length));
</script>

{#each bySection as s (s.id)}
  <section class="sec" aria-label={s.label}>
    <h3 class="sub">{s.label}</h3>
    <ul>
      {#each s.items as item (item.group ? `group:${item.rule}` : item.key)}
        {#if item.group}
          <li class="group">
            <details>
              <summary><strong>{item.title}</strong> <span class="small muted">Show</span></summary>
              <ul>{#each item.alerts as a (a.key)}<AlertItem alert={a} />{/each}</ul>
            </details>
          </li>
        {:else}
          <AlertItem alert={item} />
        {/if}
      {/each}
    </ul>
  </section>
{/each}
{#if shown.hidden > 0}
  <p class="small"><a href="#/alerts">See all {shown.total} heads-ups</a></p>
{/if}

<style>
  ul { list-style: none; padding: 0; margin: 0; }
  .group { padding: var(--space-3) 0; border-top: 1px solid var(--border); }
  summary { cursor: pointer; min-height: 32px; display: flex; gap: var(--space-2); align-items: center; }
</style>
