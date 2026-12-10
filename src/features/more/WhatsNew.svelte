<script>
  import { onMount } from 'svelte';
  import { RELEASES } from '../../content/changelog.js';
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { atMidnight } from '../../awareness/time.js';

  // Opening this page counts as having seen the latest notes.
  onMount(() => {
    if (prefs.lastSeenVersion !== RELEASES[0].version) {
      prefs.lastSeenVersion = RELEASES[0].version;
      persist();
    }
  });
  const when = (d) => atMidnight(d).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
</script>

<h1>What's new</h1>
<div class="stack">
  {#each RELEASES as r, i (r.version)}
    {#if i === 0}
      <article class="card">
        <p class="small muted">Version {r.version} · {when(r.date)}</p>
        <h2>{r.title}</h2>
        {#each r.sections as s}
          <h3 class="sub">{s.heading}</h3>
          <ul>{#each s.items as it}<li>{it}</li>{/each}</ul>
        {/each}
      </article>
    {:else}
      <details class="card older">
        <summary>Version {r.version} · {r.title}</summary>
        {#each r.sections as s}
          <h3 class="sub">{s.heading}</h3>
          <ul>{#each s.items as it}<li>{it}</li>{/each}</ul>
        {/each}
      </details>
    {/if}
  {/each}
</div>

<style>
  ul { margin: 0 0 var(--space-3); padding-left: 1.1em; }
  li { margin: var(--space-1) 0; }
  .older summary { cursor: pointer; font-weight: 600; }
</style>
