<script>
  // Circle Back: Today, Waiting on someone, and Later. Unfinished tasks carry
  // forward on their own list; nothing is ever deleted automatically.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create, update } from '../../data/repo.js';
  import { completeTask, REPEAT_LABELS } from '../../data/recurrence.js';
  import { localDate } from '../../data/ids.js';
  import { shortDate } from '../../awareness/time.js';
  import { viewState } from '../../app/view.svelte.js';
  import { prefs } from '../../data/prefs.svelte.js';
  import RecordForm from '../records/RecordForm.svelte';
  import { LIST_LABELS } from '../records/fields.js';
  import { tasksForTab, recentlyDone } from './taskLists.js';

  const tasks = liveList('tasks');
  const TABS = ['today', 'waiting', 'later'];
  let tab = $state('today');
  let title = $state('');
  let showMore = $state(false);
  let toast = $state(null);
  const today = $derived(localDate());
  const mine = $derived(filterByView(tasks.items, viewState.view));
  const shown = $derived(tasksForTab(mine, tab, today));
  const counts = $derived(Object.fromEntries(TABS.map((t) => [t, tasksForTab(mine, t, today).length])));
  const done = $derived(recentlyDone(mine));

  async function quickAdd(e) {
    e.preventDefault();
    const text = title.trim();
    if (!text) return;
    title = ''; // clear first, so typing the next one straight away isn't wiped
    await create('tasks', { title: text, list: tab, area: areaForNewRecord(viewState.view) });
  }
  async function addFull(patch) {
    await create('tasks', patch);
    showMore = false;
    tab = patch.list;
  }
  async function tick(t) {
    const before = { doneAt: t.doneAt, dueDate: t.dueDate, followUpDate: t.followUpDate, lastDoneAt: t.lastDoneAt ?? null };
    const { patch, next } = completeTask(t);
    await update('tasks', t.id, patch);
    toast = { id: t.id, before, text: next ? `Nice. "${t.title}" is next due ${shortDate(next)}.` : `Done: "${t.title}".` };
  }
  async function undo() {
    await update('tasks', toast.id, toast.before);
    toast = null;
  }
  const reopen = (t) => update('tasks', t.id, { doneAt: null });
  const due = (t) => {
    if (!t.dueDate) return '';
    if (t.dueDate < today) return `Was due ${shortDate(t.dueDate)}`;
    if (t.dueDate === today) return 'Due today';
    return `Due ${shortDate(t.dueDate)}`;
  };
</script>

<h1>Circle back</h1>
<p class="muted">Things to do, things you're waiting on, and things for later.</p>

<div class="row tabs" role="group" aria-label="Task list">
  {#each TABS as t}
    <button class="chip" aria-pressed={tab === t} onclick={() => (tab = t)}>
      {LIST_LABELS[t]} {#if counts[t]}<span class="count">{counts[t]}</span>{/if}
    </button>
  {/each}
</div>

<form class="row add" onsubmit={quickAdd}>
  <input aria-label="New task" placeholder={tab === 'waiting' ? 'What are you waiting on?' : 'Add a task'} bind:value={title} />
  <button class="primary" type="submit">Add</button>
</form>
<button class="link small" onclick={() => (showMore = !showMore)} aria-expanded={showMore}>
  {showMore ? 'Hide details' : 'Add with details (due date, repeat, priority...)'}
</button>
{#if showMore}
  <div class="card">
    <RecordForm store="tasks" record={{ list: tab, area: areaForNewRecord(viewState.view), priority: 'normal', repeat: 'none' }}
      submitLabel="Add task" onsave={addFull} oncancel={() => (showMore = false)} />
  </div>
{/if}

{#if toast}
  <div class="card row toast" role="status">
    <span>{toast.text}</span>
    <button onclick={undo}>Undo</button>
  </div>
{/if}

{#if tasks.loaded && !shown.length}
  <p class="card muted empty">
    {tab === 'today' ? 'Nothing on today\'s list. Enjoy the space.' : tab === 'waiting' ? 'Not waiting on anyone right now.' : 'Nothing saved for later.'}
  </p>
{/if}

<ul class="list">
  {#each shown as t (t.id)}
    <li class="card item" class:high={t.priority === 'high'}>
      <button class="tick" aria-label={`Mark done: ${t.title}`} onclick={() => tick(t)}></button>
      <div class="body">
        <a class="title" href={`#/record/tasks/${encodeURIComponent(t.id)}`}>{t.title}</a>
        <p class="small muted meta">
          <span class="area-dot" style:background={prefs.areaColors[t.area]}></span>
          {#if t.list === 'waiting' && t.waitingOn}<span>Waiting on {t.waitingOn}</span>{/if}
          {#if t.dueDate}<span class:late={t.dueDate < today}>{due(t)}</span>{/if}
          {#if t.repeat && t.repeat !== 'none'}<span>↻ {REPEAT_LABELS[t.repeat]}</span>{/if}
          {#if t.followUpDate}<span>Follow up {shortDate(t.followUpDate)}</span>{/if}
          {#if tab === 'today' && t.list === 'later'}<span>from Later</span>{/if}
          {#if t.priority === 'high'}<span>High priority</span>{/if}
        </p>
      </div>
    </li>
  {/each}
</ul>

{#if done.length}
  <details class="done">
    <summary>Done this week ({done.length})</summary>
    <ul class="list">
      {#each done as t (t.id)}
        <li class="row doneitem">
          <span class="strike">{t.title}</span>
          <button class="link small" onclick={() => reopen(t)}>Not done yet</button>
        </li>
      {/each}
    </ul>
  </details>
{/if}

<style>
  .tabs { margin: var(--space-3) 0; }
  .count { font-size: 0.75rem; background: var(--surface-2); border-radius: 999px; padding: 0 6px; }
  .add { flex-wrap: nowrap; }
  .add input { flex: 1; }
  .link { background: none; border: 0; padding: 4px 0; min-height: 0; color: var(--primary); font-weight: 500; }
  .list { list-style: none; padding: 0; margin: var(--space-3) 0 0; display: grid; gap: var(--space-2); }
  .item { display: flex; gap: var(--space-3); align-items: flex-start; padding: var(--space-3); }
  .item.high { border-left: 4px solid var(--accent); }
  .tick {
    flex: none; width: 26px; height: 26px; min-height: 0; padding: 0; margin-top: 2px;
    border-radius: 50%; border: 2px solid var(--area, var(--primary));
  }
  .tick:hover { background: color-mix(in srgb, var(--area, var(--primary)) 25%, var(--surface)); }
  .body { min-width: 0; flex: 1; }
  .title { color: var(--text); text-decoration: none; font-weight: 500; overflow-wrap: anywhere; }
  .title:hover { text-decoration: underline; }
  .meta { margin: 2px 0 0; display: flex; flex-wrap: wrap; gap: 4px 10px; align-items: center; }
  .late { color: var(--accent); font-weight: 600; }
  .toast { justify-content: space-between; margin-top: var(--space-3); flex-wrap: nowrap; }
  .empty { margin-top: var(--space-3); }
  .done { margin-top: var(--space-5); }
  .done summary { cursor: pointer; color: var(--muted); font-weight: 600; }
  .doneitem { justify-content: space-between; padding: var(--space-1) 0; border-bottom: 1px solid var(--border); }
  .strike { text-decoration: line-through; color: var(--muted); }
</style>
