<script>
  // Plan with friends: date, who's coming and who brings what. Share it as text.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create, update, mutate, softDelete, restore } from '../../data/repo.js';
  import { newId, localDate } from '../../data/ids.js';
  import { viewState } from '../../app/view.svelte.js';
  import { planToText } from './tools.js';
  import ShareButton from './ShareButton.svelte';

  const plans = liveList('plans');
  const today = localDate();
  const shown = $derived(filterByView(plans.items, viewState.view).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999')));
  let title = $state('');
  let openId = $state(null);
  let guest = $state({});
  let removed = $state(null);

  async function add(e) {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    title = '';
    const p = await create('plans', { title: t, area: areaForNewRecord(viewState.view) });
    openId = p.id;
  }
  const set = (p, field, value) => update('plans', p.id, { [field]: value });
  async function addGuest(e, p) {
    e.preventDefault();
    const g = guest[p.id] ?? {};
    if (!g.name?.trim()) return;
    guest[p.id] = {};
    await mutate('plans', p.id, (c) => ({ guests: [...c.guests, { id: newId(), name: g.name.trim(), bringing: (g.bringing ?? '').trim() }] }));
  }
  const setBringing = (p, g, v) => mutate('plans', p.id, (c) => ({ guests: c.guests.map((x) => (x.id === g.id ? { ...x, bringing: v } : x)) }));
  const dropGuest = (p, g) => mutate('plans', p.id, (c) => ({ guests: c.guests.filter((x) => x.id !== g.id) }));
  async function remove(p) {
    await softDelete('plans', p.id);
    removed = p;
    openId = null;
  }
</script>

<p><a href="#/tools">← Tools</a></p>
<h1>Plan with friends</h1>

<form class="row add" onsubmit={add}>
  <input aria-label="New plan" placeholder="e.g. Games night, Picnic, Birthday dinner" bind:value={title} />
  <button class="primary" type="submit">Start a plan</button>
</form>

{#if removed}
  <div class="card row toast" role="status"><span>Removed "{removed.title}".</span><button onclick={async () => { await restore('plans', removed.id); removed = null; }}>Undo</button></div>
{/if}

<ul class="plans">
  {#each shown as p (p.id)}
    <li class="card" class:past={p.date && p.date < today}>
      <button class="head" aria-expanded={openId === p.id} onclick={() => (openId = openId === p.id ? null : p.id)}>
        <strong>{p.title}</strong>
        <span class="small muted">{p.date ?? 'No date yet'} · {p.guests.length} coming</span>
      </button>
      {#if openId === p.id}
        <div class="body stack">
          <div class="grid">
            <label for={`d-${p.id}`}>Date</label><input id={`d-${p.id}`} type="date" value={p.date ?? ''} onchange={(e) => set(p, 'date', e.currentTarget.value || null)} />
            <label for={`t-${p.id}`}>Time</label><input id={`t-${p.id}`} type="time" value={p.time} onchange={(e) => set(p, 'time', e.currentTarget.value)} />
            <label for={`p-${p.id}`}>Where</label><input id={`p-${p.id}`} value={p.place} onchange={(e) => set(p, 'place', e.currentTarget.value)} />
          </div>
          <div>
            <p class="sub">Who's coming</p>
            <ul class="guests">
              {#each p.guests as g (g.id)}
                <li>
                  <span class="gname">{g.name}</span>
                  <input aria-label={`${g.name} is bringing`} placeholder="Bringing..." value={g.bringing} onchange={(e) => setBringing(p, g, e.currentTarget.value)} />
                  <button class="x" aria-label={`Remove ${g.name}`} onclick={() => dropGuest(p, g)}>×</button>
                </li>
              {/each}
            </ul>
            <form class="row add" onsubmit={(e) => addGuest(e, p)}>
              <input aria-label="Guest name" placeholder="Name" value={guest[p.id]?.name ?? ''} oninput={(e) => (guest[p.id] = { ...guest[p.id], name: e.currentTarget.value })} />
              <input aria-label="Bringing (optional)" placeholder="Bringing (optional)" value={guest[p.id]?.bringing ?? ''} oninput={(e) => (guest[p.id] = { ...guest[p.id], bringing: e.currentTarget.value })} />
              <button type="submit">Add</button>
            </form>
          </div>
          <div><label for={`n-${p.id}`}>Notes</label><textarea id={`n-${p.id}`} rows="2" value={p.notes} onchange={(e) => set(p, 'notes', e.currentTarget.value)}></textarea></div>
          <div class="row">
            <ShareButton text={() => planToText(p)} title={p.title} />
            <button class="small danger" onclick={() => remove(p)}>Remove plan</button>
          </div>
        </div>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .add { flex-wrap: nowrap; }
  .add input { flex: 1; min-width: 0; }
  .toast { justify-content: space-between; margin-top: var(--space-3); }
  .plans { list-style: none; padding: 0; margin: var(--space-4) 0 0; display: grid; gap: var(--space-2); }
  .plans > li { padding: 0; }
  .past { opacity: 0.7; }
  .head { width: 100%; display: flex; justify-content: space-between; gap: var(--space-2); border: 0; background: none; padding: var(--space-3) var(--space-4); text-align: left; border-radius: var(--radius); flex-wrap: wrap; }
  .body { padding: 0 var(--space-4) var(--space-4); }
  .grid { display: grid; grid-template-columns: max-content 1fr; gap: var(--space-2) var(--space-3); align-items: center; }
  .grid label { margin: 0; }
  .guests { list-style: none; padding: 0; margin: 0 0 var(--space-2); }
  .guests li { display: flex; gap: var(--space-2); align-items: center; padding: 4px 0; }
  .gname { min-width: 6em; font-weight: 500; }
  .guests input { flex: 1; min-height: 36px; padding: 4px 10px; }
  .x { border: 0; background: none; color: var(--muted); font-size: 1.2rem; min-height: 36px; padding: 0 8px; }
</style>
