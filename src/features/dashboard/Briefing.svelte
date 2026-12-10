<script>
  // Today's weather, schedule, tasks and unsorted notes, then the gentle heads-ups.
  // Everything is filtered by the current area view.
  import { liveList } from '../../data/live.svelte.js';
  import { tasksForTab } from '../tasks/taskLists.js';
  import { prioritiesFor } from '../evening/evening.js';
  import { filterByView } from '../../data/areas.js';
  import { localDate } from '../../data/ids.js';
  import { viewState } from '../../app/view.svelte.js';
  import { awareness } from '../../awareness/awareness.svelte.js';
  import { alertsForView } from '../../awareness/engine.js';
  import { weatherState } from '../weather/weather.svelte.js';
  import { weatherLine } from '../weather/weather.js';
  import { prefs } from '../../data/prefs.svelte.js';
  import AlertSections from '../alerts/AlertSections.svelte';

  const captures = liveList('captures');
  const today = localDate();

  const todaysEvents = $derived(
    filterByView(awareness.records.events ?? [], viewState.view)
      .filter((e) => localDate(new Date(e.start)) === today)
      .sort((a, b) => a.start.localeCompare(b.start)),
  );
  const todaysTasks = $derived(
    tasksForTab(filterByView(awareness.records.tasks ?? [], viewState.view), 'today', today),
  );
  // Top three chosen at last night's End-of-Day reset come first.
  const priorities = $derived(
    prioritiesFor(prefs.dayClose, today)
      .map((id) => (awareness.records.tasks ?? []).find((t) => t.id === id))
      .filter((t) => t && !t.deletedAt),
  );
  const inboxCount = $derived(filterByView(captures.items, viewState.view).filter((c) => !c.sortedInto).length);
  const alerts = $derived(alertsForView(awareness.visible, viewState.view));
  const weather = $derived(prefs.weather?.enabled ? weatherLine(weatherState.forecast, today) : null);

  const time = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
</script>

<section class="card" aria-labelledby="briefing-h">
  <h2 id="briefing-h">Today</h2>

  {#if weather}
    <p class="weather" aria-label="Weather">
      {weather.text}{#if weather.place}{" "}<span class="muted">in {weather.place}</span>{/if}
      {#if weather.umbrella}<br /><span class="umbrella">☂ {weather.umbrella}</span>{/if}
    </p>
  {/if}

  {#if priorities.length}
    <h3 class="sub">Your top {priorities.length === 1 ? 'one' : priorities.length === 2 ? 'two' : 'three'}</h3>
    <ol class="top">
      {#each priorities as t (t.id)}
        <li class:done={t.doneAt}><a class="plain" href={`#/record/tasks/${encodeURIComponent(t.id)}`}>{t.title}</a></li>
      {/each}
    </ol>
  {/if}

  <h3 class="sub">Schedule</h3>
  {#if todaysEvents.length}
    <ul>
      {#each todaysEvents as e (e.id)}
        <li><span class="when">{e.allDay ? 'All day' : time(e.start)}</span> <a class="plain" href={`#/record/events/${encodeURIComponent(e.id)}`}>{e.title}</a></li>
      {/each}
    </ul>
  {:else}
    <p class="muted small">Nothing scheduled. A blank page is a nice thing.</p>
  {/if}

  <h3 class="sub">Tasks</h3>
  {#if todaysTasks.length}
    <ul>
      {#each todaysTasks as t (t.id)}<li><a class="plain" href={`#/record/tasks/${encodeURIComponent(t.id)}`}>{t.title}</a></li>{/each}
    </ul>
  {:else}
    <p class="muted small">No tasks for today yet.</p>
  {/if}
  <p class="small links"><a href="#/tasks">All tasks</a> · <a href="#/calendar">Calendar</a> · <a href="#/reset">End-of-day reset</a></p>

  {#if inboxCount}
    <p class="small"><a href="#/inbox">{inboxCount} {inboxCount === 1 ? 'note' : 'notes'} waiting in your inbox</a></p>
  {/if}
</section>

{#if alerts.length}
  <section class="card" aria-labelledby="heads-h">
    <h2 id="heads-h">Heads-ups</h2>
    <AlertSections {alerts} cap={5} />
  </section>
{/if}

<style>
  ul { margin: 0; padding-left: 1.1em; }
  .plain { color: inherit; text-decoration: none; }
  .top { margin: 0 0 var(--space-3); padding-left: 1.3em; font-weight: 600; }
  .top .done { text-decoration: line-through; color: var(--muted); font-weight: 400; }
  .plain:hover { text-decoration: underline; }
  .links { margin-top: var(--space-2); }
  li { margin: var(--space-1) 0; }
  .when { color: var(--muted); font-variant-numeric: tabular-nums; margin-right: var(--space-2); }
  .weather { margin: 0 0 var(--space-2); }
  .umbrella { font-size: var(--text-sm); color: var(--accent); }
</style>
