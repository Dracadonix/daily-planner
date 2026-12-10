<script>
  // Quick-capture inbox: sort each note into a task, mark it done, or remove it.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, AREAS } from '../../data/areas.js';
  import { create, update, softDelete, restore } from '../../data/repo.js';
  import { viewState } from '../../app/view.svelte.js';
  import { prefs } from '../../data/prefs.svelte.js';

  const captures = liveList('captures');
  const visible = $derived(
    filterByView(captures.items, viewState.view)
      .filter((c) => !c.sortedInto)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  );
  let undo = $state(null);
  let made = $state(null);

  async function makeTask(c) {
    const t = await create('tasks', { title: c.text.trim().slice(0, 200), list: 'today', area: c.area });
    await update('captures', c.id, { sortedInto: `tasks:${t.id}` });
    made = t;
  }

  async function remove(c) {
    await softDelete('captures', c.id);
    undo = c;
  }
  async function undoRemove() {
    await restore('captures', undo.id);
    undo = null;
  }
  const label = (id) => AREAS.find((a) => a.id === id)?.label;
</script>

<h1>Inbox</h1>
<p class="muted">Things you jotted down, waiting to be sorted.</p>

{#if undo}
  <div class="card row undo" role="status">
    <span>Removed "{undo.text}".</span>
    <button onclick={undoRemove}>Undo</button>
  </div>
{/if}

{#if made}
  <div class="card row undo" role="status">
    <span>Added "{made.title}" to today's tasks.</span>
    <a href={`#/record/tasks/${encodeURIComponent(made.id)}`}>Open it</a>
  </div>
{/if}

{#if captures.loaded && !visible.length}
  <p class="card muted">All clear. Use quick capture on Today to jot something down.</p>
{/if}

<ul class="list">
  {#each visible as c (c.id)}
    <li class="card item">
      <div>
        <p class="text">{c.text}</p>
        <p class="small muted row">
          <span class="area-dot" style:background={prefs.areaColors[c.area]}></span>{label(c.area)}
          · {new Date(c.createdAt).toLocaleDateString()}
        </p>
      </div>
      <div class="row actions">
        <select aria-label="Move to area" value={c.area} onchange={(e) => update('captures', c.id, { area: e.currentTarget.value })}>
          {#each AREAS as a}<option value={a.id}>{a.label}</option>{/each}
        </select>
        <button onclick={() => makeTask(c)}>Make a task</button>
        <button onclick={() => update('captures', c.id, { sortedInto: 'done' })}>Done</button>
        <button class="danger" onclick={() => remove(c)}>Remove</button>
      </div>
    </li>
  {/each}
</ul>

<style>
  .list { list-style: none; padding: 0; margin: var(--space-4) 0 0; display: grid; gap: var(--space-3); }
  .item { display: grid; gap: var(--space-2); }
  .text { margin: 0; }
  .actions select { width: auto; min-height: 40px; }
  .undo { justify-content: space-between; margin-top: var(--space-3); }
</style>
