<script>
  // Bills and renewals: due dates with gentle heads-ups. No banking connections, ever.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create, update } from '../../data/repo.js';
  import { localDate, nowIso } from '../../data/ids.js';
  import { daysBetween, shortDate, plural } from '../../awareness/time.js';
  import { nextDue } from '../../awareness/rules/bills.js';
  import { viewState } from '../../app/view.svelte.js';
  import RecordForm from '../records/RecordForm.svelte';
  import { BILL_REPEAT_LABELS } from '../records/fields.js';

  const bills = liveList('bills');
  let adding = $state(false);
  let toast = $state(null);
  const today = $derived(localDate());
  const shown = $derived(
    filterByView(bills.items, viewState.view)
      .map((b) => ({ b, due: nextDue(b, today) }))
      .sort((x, y) => (x.due ?? '9999').localeCompare(y.due ?? '9999') || x.b.name.localeCompare(y.b.name)),
  );
  const when = (due) => {
    if (!due) return 'Paid, nothing due';
    const d = daysBetween(today, due);
    if (d < 0) return `Was due ${shortDate(due)}`;
    if (d === 0) return 'Due today';
    return `Due ${shortDate(due)} (in ${plural(d, 'day')})`;
  };
  async function save(patch) {
    await create('bills', patch);
    adding = false;
  }
  async function paid(b) {
    const before = b.lastPaidAt;
    await update('bills', b.id, { lastPaidAt: nowIso() });
    toast = { id: b.id, before, text: `Marked ${b.name} as paid.` };
  }
  async function undo() {
    await update('bills', toast.id, { lastPaidAt: toast.before });
    toast = null;
  }
</script>

<h1>Bills and renewals</h1>
<p class="muted">Just dates and reminders. Nothing here connects to a bank.</p>

<button class="primary" onclick={() => (adding = !adding)} aria-expanded={adding}>{adding ? 'Close' : 'Add a bill'}</button>
{#if adding}
  <div class="card add">
    <RecordForm store="bills" record={{ repeat: 'monthly', dueDay: 1, area: areaForNewRecord(viewState.view) }} submitLabel="Add" onsave={save} oncancel={() => (adding = false)} />
  </div>
{/if}

{#if toast}
  <div class="card row toast" role="status"><span>{toast.text}</span><button onclick={undo}>Undo</button></div>
{/if}

{#if bills.loaded && !shown.length}
  <p class="card muted empty">No bills yet. Add rent, phone, subscriptions or yearly renewals to get a heads-up before they're due.</p>
{/if}

<ul class="list">
  {#each shown as { b, due } (b.id)}
    <li class="card item">
      <div class="body">
        <a class="title" href={`#/record/bills/${encodeURIComponent(b.id)}`}>{b.name}{b.amount ? ` · ${b.amount}` : ''}</a>
        <p class="small muted meta">
          <span class:late={due && due < today}>{when(due)}</span>
          <span>{BILL_REPEAT_LABELS[b.repeat]}</span>
        </p>
      </div>
      {#if due}<button class="small" onclick={() => paid(b)}>Mark paid</button>{/if}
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
  .late { color: var(--accent); font-weight: 600; }
</style>
