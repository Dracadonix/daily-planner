<script>
  // Open any task, event, person or bill to read or change it.
  import { get, update, softDelete, restore } from '../../data/repo.js';
  import { AREAS } from '../../data/areas.js';
  import { route } from '../../app/router.svelte.js';
  import RecordForm from '../records/RecordForm.svelte';
  import { TITLES, BACK } from '../records/fields.js';
  import AddToCalendar from '../calendar/AddToCalendar.svelte';

  let record = $state.raw(null);
  let loaded = $state(false);
  let saved = $state(false);
  let version = $state(0);
  const store = $derived(route.params.store);

  async function load() {
    const { store: s, id } = route.params;
    record = (await get(s, id)) ?? null;
    loaded = true;
  }
  $effect(() => {
    route.params.id;
    loaded = false;
    saved = false;
    load();
  });

  async function save(patch) {
    record = await update(store, record.id, patch);
    version++;
    saved = true;
  }
  async function remove() {
    record = await softDelete(store, record.id);
  }
  async function bringBack() {
    record = await restore(store, record.id);
    version++;
  }
  function back(e) {
    if (history.length > 1) { e.preventDefault(); history.back(); }
  }
</script>

<p><a href={BACK[store] ?? '#/'} onclick={back}>← Back</a></p>
{#if loaded && !record}
  <p class="card muted">This item no longer exists.</p>
{:else if record}
  <article class="card">
    <h1>{record.title ?? record.name}</h1>
    <p class="small muted">
      {AREAS.find((a) => a.id === record.area)?.label}{record.doneAt ? ' · done' : ''}
    </p>
    {#if record.deletedAt}
      <div class="row removed" role="status">
        <span>This {TITLES[store]} was removed.</span>
        <button onclick={bringBack}>Bring it back</button>
      </div>
    {:else}
      {#if saved}<p class="ok" role="status">Saved.</p>{/if}
      {#key version}
        <RecordForm {store} {record} onsave={save} />
      {/key}
      {#if store === 'events'}<AddToCalendar event={record} />{/if}
      <div class="row footer">
        <button class="danger" onclick={remove}>Remove this {TITLES[store]}</button>
      </div>
    {/if}
  </article>
{/if}

<style>
  .removed { justify-content: space-between; margin-top: var(--space-3); }
  .ok { color: var(--primary); margin: 0; }
  .footer { margin-top: var(--space-4); border-top: 1px solid var(--border); padding-top: var(--space-3); }
</style>
