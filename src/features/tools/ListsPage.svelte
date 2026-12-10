<script>
  // Notes and checklists. Share any of them as plain text.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create, update, mutate, softDelete, restore } from '../../data/repo.js';
  import { newId } from '../../data/ids.js';
  import { viewState } from '../../app/view.svelte.js';
  import { listToText } from './tools.js';
  import ShareButton from './ShareButton.svelte';

  const lists = liveList('lists');
  const shown = $derived(filterByView(lists.items, viewState.view).sort((a, b) => (b.pinned - a.pinned) || b.updatedAt.localeCompare(a.updatedAt)));
  let title = $state('');
  let kind = $state('list');
  let openId = $state(null);
  let newItem = $state({});
  let removed = $state(null);
  const SUGGEST = ['Packing list', 'Gift ideas', 'Movies to watch', 'Places to try', 'Books to read'];

  async function add(e, t = title) {
    e?.preventDefault();
    const name = t.trim();
    if (!name) return;
    title = '';
    const l = await create('lists', { title: name, kind, area: areaForNewRecord(viewState.view) });
    openId = l.id;
  }
  async function addItem(e, l) {
    e.preventDefault();
    const text = (newItem[l.id] ?? '').trim();
    if (!text) return;
    newItem[l.id] = '';
    await mutate('lists', l.id, (c) => ({ items: [...c.items, { id: newId(), text, done: false }] }));
  }
  const tick = (l, i) => mutate('lists', l.id, (c) => ({ items: c.items.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)) }));
  const dropItem = (l, i) => mutate('lists', l.id, (c) => ({ items: c.items.filter((x) => x.id !== i.id) }));
  const clearTicked = (l) => mutate('lists', l.id, (c) => ({ items: c.items.filter((x) => !x.done) }));
  const saveBody = (l, body) => body !== l.body && update('lists', l.id, { body });
  const pin = (l) => update('lists', l.id, { pinned: !l.pinned });
  async function remove(l) {
    await softDelete('lists', l.id);
    removed = l;
    openId = null;
  }
</script>

<p><a href="#/tools">← Tools</a></p>
<h1>Lists and notes</h1>

<form class="row add" onsubmit={add}>
  <input aria-label="New list or note title" placeholder="New list or note" bind:value={title} />
  <select aria-label="Kind" bind:value={kind}>
    <option value="list">Checklist</option>
    <option value="note">Note</option>
  </select>
  <button class="primary" type="submit">Add</button>
</form>
{#if lists.loaded && !shown.length}
  <p class="small muted">Ideas: {#each SUGGEST as s, i}<button class="link" onclick={() => add(null, s)}>{s}</button>{i < SUGGEST.length - 1 ? ', ' : ''}{/each}</p>
{/if}

{#if removed}
  <div class="card row toast" role="status"><span>Removed "{removed.title}".</span><button onclick={async () => { await restore('lists', removed.id); removed = null; }}>Undo</button></div>
{/if}

<ul class="lists">
  {#each shown as l (l.id)}
    <li class="card">
      <button class="head" aria-expanded={openId === l.id} onclick={() => (openId = openId === l.id ? null : l.id)}>
        <span class="t">{l.pinned ? '📌 ' : ''}{l.title}</span>
        <span class="small muted">{l.kind === 'note' ? 'Note' : `${l.items.filter((i) => !i.done).length} to go`}</span>
      </button>
      {#if openId === l.id}
        <div class="body">
          {#if l.kind === 'note'}
            <textarea aria-label={`Note: ${l.title}`} rows="6" value={l.body} onchange={(e) => saveBody(l, e.currentTarget.value)}></textarea>
            <p class="small muted">Saves when you click away.</p>
          {:else}
            <ul class="items">
              {#each l.items as i (i.id)}
                <li>
                  <label class="check" class:done={i.done}><input type="checkbox" checked={i.done} onchange={() => tick(l, i)} /> {i.text}</label>
                  <button class="x" aria-label={`Remove ${i.text}`} onclick={() => dropItem(l, i)}>×</button>
                </li>
              {/each}
            </ul>
            <form class="row add" onsubmit={(e) => addItem(e, l)}>
              <input aria-label={`Add to ${l.title}`} placeholder="Add an item" bind:value={newItem[l.id]} />
              <button type="submit">Add</button>
            </form>
          {/if}
          <div class="row tools">
            <ShareButton text={() => listToText(l)} title={l.title} />
            {#if l.kind === 'list' && l.items.some((i) => i.done)}<button class="small" onclick={() => clearTicked(l)}>Clear ticked</button>{/if}
            <button class="small" onclick={() => pin(l)}>{l.pinned ? 'Unpin' : 'Pin to top'}</button>
            <button class="small danger" onclick={() => remove(l)}>Remove</button>
          </div>
        </div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .add { flex-wrap: nowrap; margin-top: var(--space-2); }
  .add input { flex: 1; }
  .add select { width: auto; }
  .link { background: none; border: 0; padding: 0; min-height: 0; color: var(--primary); font-weight: 500; font-size: inherit; }
  .toast { justify-content: space-between; margin-top: var(--space-3); }
  .lists { list-style: none; padding: 0; margin: var(--space-4) 0 0; display: grid; gap: var(--space-2); }
  .lists > li { padding: 0; }
  .head { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: var(--space-2); border: 0; border-radius: var(--radius); background: none; padding: var(--space-3) var(--space-4); text-align: left; }
  .t { font-weight: 600; font-size: 1rem; }
  .body { padding: 0 var(--space-4) var(--space-4); }
  .items { list-style: none; padding: 0; margin: 0; }
  .items li { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); }
  .check { display: flex; gap: var(--space-2); align-items: center; font-weight: 400; margin: 0; padding: var(--space-2) 0; flex: 1; }
  .check input { width: 20px; height: 20px; flex: none; }
  .done { text-decoration: line-through; color: var(--muted); }
  .x { border: 0; background: none; color: var(--muted); font-size: 1.2rem; min-height: 36px; padding: 0 8px; }
  .tools { margin-top: var(--space-3); }
  .tools :global(button) { min-height: 34px; padding: 4px 12px; }
</style>
