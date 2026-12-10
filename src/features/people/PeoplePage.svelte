<script>
  // People I care about: birthdays, gift ideas, notes, and gentle check-in reminders.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create, update } from '../../data/repo.js';
  import { localDate, nowIso } from '../../data/ids.js';
  import { daysBetween, shortDate, plural } from '../../awareness/time.js';
  import { nextBirthday } from '../../awareness/rules/people.js';
  import { viewState } from '../../app/view.svelte.js';
  import RecordForm from '../records/RecordForm.svelte';

  const people = liveList('people');
  let adding = $state(false);
  let toast = $state(null);
  const today = $derived(localDate());
  const shown = $derived(filterByView(people.items, viewState.view).sort((a, b) => a.name.localeCompare(b.name)));

  const bday = (p) => {
    if (!p.birthday) return '';
    const next = nextBirthday(p.birthday, today);
    const d = daysBetween(today, next);
    return d === 0 ? '🎂 Birthday today!' : `🎂 ${shortDate(next)} (in ${plural(d, 'day')})`;
  };
  const talked = (p) => {
    if (!p.lastContactAt) return p.checkInEvery ? 'No check-in noted yet' : '';
    const d = daysBetween(localDate(new Date(p.lastContactAt)), today);
    return d === 0 ? 'Talked today' : `Talked ${plural(d, 'day')} ago`;
  };
  async function save(patch) {
    await create('people', patch);
    adding = false;
  }
  async function talkedToday(p) {
    const before = p.lastContactAt;
    await update('people', p.id, { lastContactAt: nowIso() });
    toast = { id: p.id, before, text: `Noted: you talked with ${p.name} today.` };
  }
  async function undo() {
    await update('people', toast.id, { lastContactAt: toast.before });
    toast = null;
  }
</script>

<h1>People</h1>
<p class="muted">The people in your corner. Private, and only on this device.</p>

<button class="primary" onclick={() => (adding = !adding)} aria-expanded={adding}>{adding ? 'Close' : 'Add someone'}</button>
{#if adding}
  <div class="card add">
    <RecordForm store="people" record={{ area: areaForNewRecord(viewState.view) }} submitLabel="Add" onsave={save} oncancel={() => (adding = false)} />
  </div>
{/if}

{#if toast}
  <div class="card row toast" role="status"><span>{toast.text}</span><button onclick={undo}>Undo</button></div>
{/if}

{#if people.loaded && !shown.length}
  <p class="card muted empty">No one here yet. Add a few people to remember birthdays and check in now and then.</p>
{/if}

<ul class="list">
  {#each shown as p (p.id)}
    <li class="card item">
      <div class="body">
        <a class="title" href={`#/record/people/${encodeURIComponent(p.id)}`}>{p.name}</a>
        <p class="small muted meta">
          {#if bday(p)}<span>{bday(p)}</span>{/if}
          {#if talked(p)}<span>{talked(p)}</span>{/if}
          {#if p.giftIdeas}<span>🎁 Gift ideas saved</span>{/if}
        </p>
      </div>
      <button class="small" onclick={() => talkedToday(p)}>Talked today</button>
    </li>
  {/each}
</ul>

<style>
  .add { margin-top: var(--space-3); }
  .toast { justify-content: space-between; margin-top: var(--space-3); flex-wrap: nowrap; }
  .empty { margin-top: var(--space-4); }
  .list { list-style: none; padding: 0; margin: var(--space-4) 0 0; display: grid; gap: var(--space-2); }
  .item { display: flex; gap: var(--space-3); align-items: center; padding: var(--space-3); }
  .body { flex: 1; min-width: 0; }
  .title { color: var(--text); text-decoration: none; font-weight: 600; }
  .title:hover { text-decoration: underline; }
  .meta { margin: 2px 0 0; display: flex; flex-wrap: wrap; gap: 4px 12px; }
</style>
