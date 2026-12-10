<script>
  // Browse every message, filter by category, revisit favourites and history.
  import { onMount } from 'svelte';
  import { MESSAGES, CATEGORIES } from '../../content/perspective.js';
  import { loadLog, setFavorite } from './log.js';
  import { onChange } from '../../data/repo.js';
  import MessageCard from './MessageCard.svelte';

  let tab = $state('browse');
  let category = $state('all');
  let log = $state({});

  onMount(() => {
    const refresh = async () => (log = await loadLog());
    refresh();
    return onChange((s) => s === 'perspectiveLog' && refresh());
  });

  const shown = $derived.by(() => {
    let list = MESSAGES;
    if (tab === 'favorites') list = list.filter((m) => log[m.id]?.favorite);
    if (tab === 'history') {
      list = list.filter((m) => log[m.id]?.seenAt)
        .sort((a, b) => log[b.id].seenAt.localeCompare(log[a.id].seenAt));
    }
    if (category !== 'all') list = list.filter((m) => m.category === category);
    return list;
  });
</script>

<h1>A little perspective</h1>
<p class="muted">{MESSAGES.length} messages to come back to whenever you like.</p>

<div class="row tabs" role="group" aria-label="Show">
  <button class="chip" aria-pressed={tab === 'browse'} onclick={() => (tab = 'browse')}>All</button>
  <button class="chip" aria-pressed={tab === 'favorites'} onclick={() => (tab = 'favorites')}>Favorites</button>
  <button class="chip" aria-pressed={tab === 'history'} onclick={() => (tab = 'history')}>Seen before</button>
</div>

<div class="filter">
  <label for="cat">Category</label>
  <select id="cat" bind:value={category}>
    <option value="all">All categories</option>
    {#each CATEGORIES as c}<option value={c.id}>{c.label}</option>{/each}
  </select>
</div>

{#if !shown.length}
  <p class="card muted">
    {tab === 'favorites' ? 'Tap the heart on any message to keep it here.' : 'Nothing here yet.'}
  </p>
{/if}

<ul class="list">
  {#each shown as m (m.id)}
    <li class="card">
      <MessageCard message={m} favorite={!!log[m.id]?.favorite} onfavorite={(v) => setFavorite(m.id, v)} />
    </li>
  {/each}
</ul>

<style>
  .tabs { margin: var(--space-4) 0 var(--space-3); }
  .filter { max-width: 280px; }
  .list { list-style: none; padding: 0; margin: var(--space-4) 0 0; display: grid; gap: var(--space-3); }
</style>
