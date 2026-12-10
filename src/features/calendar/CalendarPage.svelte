<script>
  // Calendar and special days: events, trips, holidays and birthdays, day by day.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView, areaForNewRecord } from '../../data/areas.js';
  import { create } from '../../data/repo.js';
  import { localDate } from '../../data/ids.js';
  import { addDays, shortDate, timeOf } from '../../awareness/time.js';
  import { viewState } from '../../app/view.svelte.js';
  import { prefs } from '../../data/prefs.svelte.js';
  import RecordForm from '../records/RecordForm.svelte';
  import { buildAgenda } from './agenda.js';
  import { holidaysBetween, holidayCountryOf } from '../../data/holidays.js';
  import AddToCalendar from './AddToCalendar.svelte';
  import ImportExport from './ImportExport.svelte';

  const events = liveList('events');
  const people = liveList('people');
  let adding = $state(false);
  let showPast = $state(false);
  let range = $state(60);
  const today = $derived(localDate());
  const from = $derived(showPast ? addDays(today, -30) : today);
  const agenda = $derived(buildAgenda(
    filterByView(events.items, viewState.view), filterByView(people.items, viewState.view), from, addDays(today, range),
    holidaysBetween(holidayCountryOf(prefs), from, addDays(today, range)),
  ));
  const ICON = { birthday: '🎂', trip: '🧳', holiday: '🎉', event: '' };
  const dayLabel = (d) => (d === today ? 'Today' : d === addDays(today, 1) ? 'Tomorrow' : shortDate(d));

  let justSaved = $state.raw(null);
  async function save(patch) {
    justSaved = await create('events', patch);
    adding = false;
  }
</script>

<h1>Calendar</h1>
<p class="muted">Plans, trips, holidays and birthdays. Birthdays come from People.</p>

<div class="row">
  <button class="primary" onclick={() => (adding = !adding)} aria-expanded={adding}>{adding ? 'Close' : 'New event'}</button>
  <button class="chip" aria-pressed={showPast} onclick={() => (showPast = !showPast)}>Show the last 30 days</button>
</div>

{#if justSaved}
  <AddToCalendar event={justSaved} prompt ondone={() => (justSaved = null)} />
{/if}

{#if adding}
  <div class="card add">
    <RecordForm store="events" record={{ kind: 'event', allDay: false, unusual: false, area: areaForNewRecord(viewState.view), date: today }}
      submitLabel="Add" onsave={save} oncancel={() => (adding = false)} />
  </div>
{/if}

<ImportExport events={events.items} />

{#if events.loaded && people.loaded && !agenda.length}
  <p class="card muted empty">Nothing on the calendar for the next {range} days.</p>
{/if}

{#each agenda as day (day.date)}
  <section class="day" class:past={day.date < today}>
    <h2 class="dayname">{dayLabel(day.date)}</h2>
    <ul class="list">
      {#each day.items as it (it.id)}
        <li class="card item">
          <span class="when">{it.allDay ? 'All day' : timeOf(it.start)}{it.end && !it.allDay ? `–${timeOf(it.end)}` : ''}</span>
          {#if it.href}
            <a href={it.href} class="title">
              <span class="area-dot" style:background={prefs.areaColors[it.area]}></span>
              {#if ICON[it.kind]}<span aria-hidden="true">{ICON[it.kind]}</span>{/if}
              {it.title}
            </a>
          {:else}
            <span class="title"><span aria-hidden="true">🎉</span> {it.title} <span class="small muted">· public holiday</span></span>
          {/if}
          {#if it.unusual}<span class="flag small">Unusual day</span>{/if}
        </li>
      {/each}
    </ul>
  </section>
{/each}

{#if agenda.length}
  <button class="more" onclick={() => (range += 60)}>Show further ahead</button>
{/if}

<style>
  .add { margin-top: var(--space-3); }
  .empty { margin-top: var(--space-4); }
  .day { margin-top: var(--space-4); }
  .day.past { opacity: 0.65; }
  .dayname { font-size: var(--text-md); font-family: var(--font); color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; margin: 0 0 var(--space-2); }
  .list { list-style: none; padding: 0; margin: 0; display: grid; gap: var(--space-2); }
  .item { display: flex; gap: var(--space-3); align-items: center; padding: var(--space-3); flex-wrap: wrap; }
  .when { min-width: 5.5em; color: var(--muted); font-size: var(--text-sm); font-variant-numeric: tabular-nums; }
  .title { color: var(--text); text-decoration: none; font-weight: 500; display: inline-flex; gap: 6px; align-items: center; flex: 1; min-width: 0; }
  .title:hover { text-decoration: underline; }
  .flag { color: var(--accent); font-weight: 600; }
  .more { margin-top: var(--space-4); }
</style>
