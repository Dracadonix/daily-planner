<script>
  // End-of-Day Reset: empty your head, look over what's left, pick 1 to 3 things
  // for tomorrow, then close the day. Every change here is one you choose.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create, update } from '../../data/repo.js';
  import { completeTask } from '../../data/recurrence.js';
  import { localDate } from '../../data/ids.js';
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { viewState } from '../../app/view.svelte.js';
  import { tasksForTab } from '../tasks/taskLists.js';
  import { closeDay } from './evening.js';

  const tasks = liveList('tasks');
  const today = localDate();
  const open = $derived(tasksForTab(filterByView(tasks.items, viewState.view), 'today', today));
  const later = $derived(tasksForTab(filterByView(tasks.items, viewState.view), 'later', today));
  let thoughts = $state('');
  let thoughtsSaved = $state(0);
  let picked = $state(prefs.dayClose?.closedOn === today ? [...prefs.dayClose.priorities.ids] : []);
  let newPriority = $state('');
  const closed = $derived(prefs.dayClose?.closedOn === today);

  async function saveThoughts(e) {
    e.preventDefault();
    const lines = thoughts.split('\n').map((l) => l.trim()).filter(Boolean);
    thoughts = '';
    for (const text of lines) await create('captures', { text, area: areaForNewRecord(viewState.view) });
    thoughtsSaved += lines.length;
  }
  const done = (t) => update('tasks', t.id, completeTask(t).patch);
  const toLater = (t) => update('tasks', t.id, { list: 'later' });
  function toggle(id) {
    if (picked.includes(id)) picked = picked.filter((x) => x !== id);
    else if (picked.length < 3) picked = [...picked, id];
  }
  async function addPriority(e) {
    e.preventDefault();
    const title = newPriority.trim();
    if (!title || picked.length >= 3) return;
    newPriority = '';
    const t = await create('tasks', { title, list: 'today', area: areaForNewRecord(viewState.view) });
    picked = [...picked, t.id];
  }
  function close() {
    prefs.dayClose = closeDay(today, picked);
    persist();
  }
  function reopen() {
    prefs.dayClose = null;
    persist();
  }
</script>

<h1>End of day</h1>
<p class="muted">Four small steps, then the day is done.</p>

<div class="stack">
  <section class="card" aria-labelledby="s1">
    <h2 id="s1">1. Empty your head</h2>
    <p class="small muted">Anything still buzzing around. One thought per line; it goes to your inbox for another day.</p>
    <form class="stack" onsubmit={saveThoughts}>
      <textarea aria-label="Thoughts to set down" rows="3" bind:value={thoughts}></textarea>
      <div class="row">
        <button type="submit">Save to inbox</button>
        {#if thoughtsSaved}<span class="small ok" role="status">Saved {thoughtsSaved} to your inbox.</span>{/if}
      </div>
    </form>
  </section>

  <section class="card" aria-labelledby="s2">
    <h2 id="s2">2. What's left from today</h2>
    {#if !open.length}
      <p class="muted small">Nothing left over. Lovely.</p>
    {:else}
      <p class="small muted">It's fine to leave things. Anything you don't touch stays on today's list for tomorrow.</p>
      <ul class="list">
        {#each open as t (t.id)}
          <li>
            <span class="title">{t.title}</span>
            <span class="row actions">
              <button class="small" onclick={() => done(t)} aria-label={`Done: ${t.title}`}>Done</button>
              {#if t.list === 'today'}<button class="small" onclick={() => toLater(t)} aria-label={`Move to Later: ${t.title}`}>Later</button>{/if}
            </span>
          </li>
        {/each}
      </ul>
    {/if}
  </section>

  <section class="card" aria-labelledby="s3">
    <h2 id="s3">3. Tomorrow's top three</h2>
    <p class="small muted">Pick up to three. They'll be first in tomorrow's briefing.</p>
    {#if open.length || later.length}
      <ul class="list picks">
        {#each [...open, ...later] as t (t.id)}
          <li>
            <label class="check">
              <input type="checkbox" checked={picked.includes(t.id)} disabled={!picked.includes(t.id) && picked.length >= 3} onchange={() => toggle(t.id)} />
              {t.title}
            </label>
          </li>
        {/each}
      </ul>
    {/if}
    <form class="row line" onsubmit={addPriority}>
      <input aria-label="Add a priority for tomorrow" placeholder="Or add something new" bind:value={newPriority} disabled={picked.length >= 3} />
      <button type="submit" disabled={picked.length >= 3}>Add</button>
    </form>
    <p class="small muted">{picked.length} of 3 picked.</p>
  </section>

  <section class="card" aria-labelledby="s4">
    <h2 id="s4">4. Close the day</h2>
    {#if closed}
      <p class="ok" role="status">✓ Day closed. Today has folded away; enjoy your evening.</p>
      <div class="row">
        <a class="btn" href="#/">See your evening</a>
        <button onclick={close}>Update priorities</button>
        <button class="linkish" onclick={reopen}>Reopen the day</button>
      </div>
    {:else}
      <button class="primary" onclick={close}>Close the day</button>
    {/if}
  </section>
</div>

<style>
  .ok { color: var(--primary); font-weight: 600; }
  .list { list-style: none; padding: 0; margin: var(--space-2) 0; }
  .list li { display: flex; justify-content: space-between; align-items: center; gap: var(--space-2); padding: var(--space-2) 0; border-bottom: 1px solid var(--border); }
  .title { overflow-wrap: anywhere; }
  .actions { flex-wrap: nowrap; }
  .actions button { min-height: 34px; padding: 4px 12px; }
  .check { display: flex; gap: var(--space-2); align-items: center; font-weight: 500; margin: 0; }
  .check input { width: 20px; height: 20px; flex: none; }
  .line { flex-wrap: nowrap; }
  .btn { text-decoration: none; display: inline-flex; align-items: center; }
  .linkish { border: 0; background: none; color: var(--muted); }
</style>
