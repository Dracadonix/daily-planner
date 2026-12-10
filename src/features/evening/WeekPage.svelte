<script>
  // Weekly review: look back at the last seven days and ahead at the next seven.
  import { liveList } from '../../data/live.svelte.js';
  import { filterByView } from '../../data/areas.js';
  import { create } from '../../data/repo.js';
  import { localDate } from '../../data/ids.js';
  import { shortDate, timeOf } from '../../awareness/time.js';
  import { nextBirthday } from '../../awareness/rules/people.js';
  import { nextDue } from '../../awareness/rules/bills.js';
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { viewState } from '../../app/view.svelte.js';
  import { weekReview } from './evening.js';
  import { weekMoods } from '../selfcare/entries.js';
  import { MOODS } from '../../content/selfcare.js';

  const stores = Object.fromEntries(['tasks', 'events', 'bills', 'people', 'entries'].map((s) => [s, liveList(s)]));
  const today = localDate();
  const r = $derived(weekReview({
    tasks: filterByView(stores.tasks.items, viewState.view),
    events: filterByView(stores.events.items, viewState.view),
    bills: filterByView(stores.bills.items, viewState.view),
    people: filterByView(stores.people.items, viewState.view),
    entries: stores.entries.items,
  }, today, { nextBirthday, nextDue }));
  const moods = $derived(weekMoods(stores.entries.items, today));
  const emoji = (v) => MOODS.find((m) => m.value === v)?.emoji;
  let wentWell = $state('');
  let carry = $state('');
  const reviewed = $derived(prefs.weeklyReviewedOn === today);

  async function finish(e) {
    e.preventDefault();
    const parts = [];
    if (wentWell.trim()) parts.push(`What went well: ${wentWell.trim()}`);
    if (carry.trim()) parts.push(`Carry into next week: ${carry.trim()}`);
    if (parts.length) await create('entries', { kind: 'journal', date: today, text: parts.join('\n\n'), prompt: 'Weekly review', area: 'shared' });
    wentWell = '';
    carry = '';
    prefs.weeklyReviewedOn = today;
    persist();
  }
</script>

<h1>Your week</h1>
<p class="muted">{shortDate(r.start)} to {shortDate(today)}. Just a look; nothing here changes anything.</p>

<div class="stack">
  <section class="card" aria-labelledby="w-back">
    <h2 id="w-back">Looking back</h2>
    <p><strong>{r.done.length}</strong> {r.done.length === 1 ? 'task' : 'tasks'} done{r.done.length ? '. Nice work.' : '. Some weeks are like that, and that is okay.'}</p>
    {#if r.done.length}<ul>{#each r.done.slice(0, 10) as t (t.id)}<li>{t.title}</li>{/each}</ul>{/if}
    {#if r.wins.length}
      <h3 class="sub">Wins</h3>
      <ul>{#each r.wins as w (w.id)}<li>{w.text}</li>{/each}</ul>
    {/if}
    {#if r.grateful.length}
      <h3 class="sub">Good things</h3>
      <ul>{#each r.grateful as g (g.id)}<li>{g.text}</li>{/each}</ul>
    {/if}
    {#if moods.some((d) => d.mood)}
      <h3 class="sub">Moods</h3>
      <p class="moods" aria-label="Moods this week">{#each moods as d (d.date)}<span>{d.mood ? emoji(d.mood.mood) : '·'}</span>{/each}</p>
    {/if}
  </section>

  {#if r.overdue.length || r.waiting.length}
    <section class="card" aria-labelledby="w-open">
      <h2 id="w-open">Still open</h2>
      {#if r.overdue.length}<p>{r.overdue.length} past {r.overdue.length === 1 ? 'its' : 'their'} due date. Worth a fresh date, or letting go?</p>{/if}
      {#if r.waiting.length}<p>Waiting on {r.waiting.length} {r.waiting.length === 1 ? 'thing' : 'things'}. A gentle nudge might help.</p>{/if}
      <p class="small"><a href="#/tasks">Go to tasks</a></p>
    </section>
  {/if}

  <section class="card" aria-labelledby="w-ahead">
    <h2 id="w-ahead">The week ahead</h2>
    {#if !r.nextWeek.length && !r.birthdays.length && !r.billsDue.length}
      <p class="muted">A quiet week ahead, so far.</p>
    {/if}
    <ul>
      {#each r.nextWeek as e (e.id)}<li>{shortDate(localDate(new Date(e.start)))}{e.allDay ? '' : `, ${timeOf(e.start)}`}: {e.title}</li>{/each}
      {#each r.birthdays as { p, d } (p.id)}<li>{shortDate(d)}: {p.name}'s birthday 🎂</li>{/each}
      {#each r.billsDue as { b, d } (b.id)}<li>{shortDate(d)}: {b.name} due</li>{/each}
    </ul>
  </section>

  <section class="card" aria-labelledby="w-reflect">
    <h2 id="w-reflect">A moment to reflect</h2>
    {#if reviewed}
      <p class="ok" role="status">✓ Week reviewed. See you next Sunday.</p>
    {:else}
      <form class="stack" onsubmit={finish}>
        <div><label for="well">What went well this week?</label><textarea id="well" rows="2" bind:value={wentWell}></textarea></div>
        <div><label for="carry">What do you want to carry into next week?</label><textarea id="carry" rows="2" bind:value={carry}></textarea></div>
        <button class="primary" type="submit">Finish the review</button>
      </form>
      <p class="small muted">Both optional. Answers are saved to your journal on this device.</p>
    {/if}
  </section>
</div>

<style>
  ul { margin: 0 0 var(--space-2); padding-left: 1.1em; }
  .moods { display: flex; gap: var(--space-2); font-size: 1.4rem; }
  .ok { color: var(--primary); font-weight: 600; }
</style>
