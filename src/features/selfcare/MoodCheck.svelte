<script>
  // Optional, private, one tap. The weekly view just shows; it never judges.
  import { create, update } from '../../data/repo.js';
  import { localDate } from '../../data/ids.js';
  import { atMidnight } from '../../awareness/time.js';
  import { MOODS } from '../../content/selfcare.js';
  import { latestFor, weekMoods } from './entries.js';

  let { entries } = $props();
  const today = localDate();
  const todays = $derived(latestFor(entries, 'mood', today));
  const week = $derived(weekMoods(entries, today));
  let word = $state('');

  async function choose(value) {
    if (todays) await update('entries', todays.id, { mood: value });
    else await create('entries', { kind: 'mood', date: today, mood: value, text: '', area: 'shared' });
  }
  async function saveWord(e) {
    e.preventDefault();
    if (!todays || !word.trim()) return;
    await update('entries', todays.id, { text: word.trim().slice(0, 40) });
    word = '';
  }
  const m = (v) => MOODS.find((x) => x.value === v);
  const dayName = (d) => atMidnight(d).toLocaleDateString(undefined, { weekday: 'short' });
</script>

<section class="card" aria-labelledby="mood-h">
  <h2 id="mood-h">How are you, really?</h2>
  <p class="small muted">Optional and private. One tap is plenty.</p>
  <div class="moods" role="group" aria-label="Today's mood">
    {#each MOODS as mo}
      <button class="mood" aria-pressed={todays?.mood === mo.value} onclick={() => choose(mo.value)}>
        <span class="emoji" aria-hidden="true">{mo.emoji}</span>{mo.label}
      </button>
    {/each}
  </div>
  {#if todays}
    {#if todays.text}
      <p class="small">Today in a word: <strong>{todays.text}</strong></p>
    {:else}
      <form class="row word" onsubmit={saveWord}>
        <input aria-label="A word for today (optional)" placeholder="A word for today (optional)" maxlength="40" bind:value={word} />
        <button type="submit">Add</button>
      </form>
    {/if}
  {/if}
  <h3 class="sub">This week</h3>
  <ol class="week" aria-label="Moods this week">
    {#each week as d (d.date)}
      <li aria-label={`${dayName(d.date)}: ${d.mood ? m(d.mood.mood).label : 'no check-in'}`}>
        <span class="emoji" aria-hidden="true">{d.mood ? m(d.mood.mood).emoji : '·'}</span>
        <span class="small muted">{dayName(d.date)}</span>
      </li>
    {/each}
  </ol>
</section>

<style>
  .moods { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin: var(--space-2) 0; }
  .mood { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 2px; border-radius: var(--radius-sm); font-weight: 500; font-size: 0.8rem; }
  .mood[aria-pressed='true'] { background: var(--primary-soft); border-color: var(--primary); }
  .emoji { font-size: 1.5rem; line-height: 1.2; }
  .word { flex-wrap: nowrap; }
  .week { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; }
  .week li { display: flex; flex-direction: column; align-items: center; }
</style>
