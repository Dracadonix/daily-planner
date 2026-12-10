<script>
  // Year in review. Only a look back: nothing here changes anything.
  import { onMount } from 'svelte';
  import { liveList } from '../../data/live.svelte.js';
  import { loadLog } from '../perspective/log.js';
  import { MESSAGES } from '../../content/perspective.js';
  import { MOODS } from '../../content/selfcare.js';
  import { prefs } from '../../data/prefs.svelte.js';
  import { yearReview, reviewSeason } from './year.js';

  const stores = Object.fromEntries(['tasks', 'events', 'entries', 'habits', 'people'].map((s) => [s, liveList(s)]));
  const thisYear = new Date().getFullYear();
  let year = $state(reviewSeason(new Date()) ?? thisYear);
  let favIds = $state([]);
  onMount(async () => {
    const log = await loadLog();
    favIds = Object.values(log).filter((r) => r.favorite).map((r) => r.messageId);
  });
  const r = $derived(yearReview({
    tasks: stores.tasks.items, events: stores.events.items, entries: stores.entries.items,
    habits: stores.habits.items, people: stores.people.items,
  }, year, favIds));
  const favs = $derived(MESSAGES.filter((m) => favIds.includes(m.id)).slice(0, 3));
  const emoji = (v) => MOODS.find((m) => m.value === v)?.emoji;
  // A few wins spread across the year, not just the first ones.
  const someWins = $derived(r.wins.length <= 5 ? r.wins : [0, 0.25, 0.5, 0.75, 1].map((f) => r.wins[Math.round(f * (r.wins.length - 1))]));
</script>

<h1>Your {r.year}</h1>
<p class="muted">A cozy look back{prefs.name ? `, ${prefs.name}` : ''}. Everything here comes from this device, and nothing changes.</p>
<div class="row" role="group" aria-label="Year">
  {#each [thisYear - 1, thisYear] as y}
    <button class="chip" aria-pressed={year === y} onclick={() => (year = y)}>{y}</button>
  {/each}
</div>

{#if r.empty}
  <section class="card"><p>Not much saved for {r.year} yet. That's okay. Next year's story starts whenever you like.</p></section>
{:else}
  <div class="stack">
    <section class="card big" aria-label="The year in numbers">
      <ul class="nums">
        <li><strong>{r.tasksDone}</strong> things done</li>
        <li><strong>{r.wins.length}</strong> {r.wins.length === 1 ? 'win' : 'wins'} in the jar</li>
        <li><strong>{r.grateful}</strong> good things noticed</li>
        <li><strong>{r.events}</strong> plans and moments</li>
        {#if r.journal}<li><strong>{r.journal}</strong> journal {r.journal === 1 ? 'entry' : 'entries'}</li>{/if}
        {#if r.talkedTo}<li><strong>{r.talkedTo}</strong> people you caught up with</li>{/if}
      </ul>
    </section>

    {#if someWins.length}
      <section class="card" aria-labelledby="y-wins">
        <h2 id="y-wins">Wins worth remembering</h2>
        <ul>{#each someWins as w (w.id)}<li>{w.text}</li>{/each}</ul>
      </section>
    {/if}

    {#if r.moodDays}
      <section class="card" aria-labelledby="y-moods">
        <h2 id="y-moods">How the months felt</h2>
        <ul class="months">
          {#each r.moodByMonth as m (m.month)}
            <li><span class="small muted">{m.month.slice(0, 3)}</span><span aria-label={m.mood ? MOODS.find((x) => x.value === m.mood)?.label : 'no check-ins'}>{m.mood ? emoji(m.mood) : '·'}</span></li>
          {/each}
        </ul>
        <p class="small muted">Every month counts, the cloudy ones too.</p>
      </section>
    {/if}

    {#if r.trips.length || r.busiestMonth}
      <section class="card" aria-labelledby="y-places">
        <h2 id="y-places">Out and about</h2>
        {#if r.trips.length}<p>Trips: {r.trips.join(', ')}.</p>{/if}
        {#if r.busiestMonth}<p>Your fullest month was {r.busiestMonth}. Hope it was the good kind of busy.</p>{/if}
      </section>
    {/if}

    {#if r.habitDays.length}
      <section class="card" aria-labelledby="y-habits">
        <h2 id="y-habits">Little habits</h2>
        <ul>{#each r.habitDays.slice(0, 3) as h (h.name)}<li>{h.name}: {h.n} {h.n === 1 ? 'day' : 'days'}</li>{/each}</ul>
      </section>
    {/if}

    {#if favs.length}
      <section class="card" aria-labelledby="y-favs">
        <h2 id="y-favs">Words you kept</h2>
        {#each favs as m (m.id)}<blockquote><p>"{m.text}"</p>{#if m.source}<cite class="small muted">{m.source}</cite>{/if}</blockquote>{/each}
      </section>
    {/if}

    <section class="card">
      <p>Whatever this year held, you got through it. Here's to the next one.</p>
    </section>
  </div>
{/if}

<style>
  .nums { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: var(--space-3); }
  .nums strong { display: block; font-family: var(--font-serif); font-size: 2rem; color: var(--primary); font-weight: 500; }
  .months { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(6, 1fr); gap: var(--space-2); text-align: center; }
  .months li { display: grid; gap: 2px; font-size: 1.3rem; }
  blockquote { margin: var(--space-2) 0; padding-left: var(--space-3); border-left: 3px solid var(--primary-soft); }
  blockquote p { margin: 0; }
</style>
