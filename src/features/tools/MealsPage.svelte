<script>
  // A simple weekly meal plan. One tap turns its ingredients into a grocery list.
  import { liveList } from '../../data/live.svelte.js';
  import { create, update, mutate, get } from '../../data/repo.js';
  import { localDate } from '../../data/ids.js';
  import { addDays, shortDate } from '../../awareness/time.js';
  import { weekStartOf, WEEKDAYS, ingredientsFrom, mergeItems } from './tools.js';

  const meals = liveList('meals');
  const lists = liveList('lists');
  let week = $state(weekStartOf(localDate()));
  const plan = $derived(meals.items.find((m) => m.weekStart === week) ?? null);
  let msg = $state('');

  // Edits are queued and each reads the saved plan fresh, so quick typing in
  // several boxes never overwrites an earlier box.
  let queue = Promise.resolve();
  function setDay(day, field, value) {
    const id = `meals-${week}`;
    const ws = week;
    queue = queue.then(async () => {
      const cur = await get('meals', id);
      const days = { ...(cur?.days ?? {}), [day]: { ...(cur?.days?.[day] ?? {}), [field]: value } };
      if (cur) await update('meals', id, { days });
      // Meal plans are shared across areas: food is food.
      else await create('meals', { id, weekStart: ws, days, area: 'shared' });
    });
    return queue;
  }
  async function toGroceries() {
    await queue;
    const want = ingredientsFrom((await get('meals', `meals-${week}`))?.days);
    if (!want.length) { msg = 'Add some ingredients to the plan first.'; return; }
    let g = lists.items.find((l) => l.kind === 'list' && l.title.toLowerCase() === 'groceries');
    if (!g) g = await create('lists', { title: 'Groceries', kind: 'list', area: 'shared' });
    let added = 0;
    await mutate('lists', g.id, (c) => { const m = mergeItems(c.items, want); added = m.added; return { items: m.items }; });
    msg = added ? `Added ${added} ${added === 1 ? 'item' : 'items'} to your Groceries list.` : 'Everything is already on your Groceries list.';
  }
</script>

<p><a href="#/tools">← Tools</a></p>
<h1>Meals</h1>
<div class="row weeknav">
  <button class="icon" aria-label="Previous week" onclick={() => { week = addDays(week, -7); msg = ''; }}>‹</button>
  <strong>Week of {shortDate(week)}</strong>
  <button class="icon" aria-label="Next week" onclick={() => { week = addDays(week, 7); msg = ''; }}>›</button>
</div>

<ul class="days">
  {#each WEEKDAYS as day, i (day)}
    <li class="card">
      <p class="sub">{day} <span class="muted">· {shortDate(addDays(week, i)).replace(/^\w+,?\s*/, '')}</span></p>
      <input aria-label={`${day} meal`} placeholder="What's for dinner?" value={plan?.days?.[day]?.meal ?? ''} onchange={(e) => setDay(day, 'meal', e.currentTarget.value)} />
      <input aria-label={`${day} ingredients`} class="ing" placeholder="Ingredients to buy, separated by commas" value={plan?.days?.[day]?.ingredients ?? ''} onchange={(e) => setDay(day, 'ingredients', e.currentTarget.value)} />
    </li>
  {/each}
</ul>

<div class="row actions">
  <button class="primary" onclick={toGroceries}>Add ingredients to grocery list</button>
  {#if msg}<span class="small" role="status">{msg} {#if msg.includes('Groceries')}<a href="#/lists">Open lists</a>{/if}</span>{/if}
</div>

<style>
  .weeknav { justify-content: space-between; margin: var(--space-2) 0 var(--space-3); flex-wrap: nowrap; }
  .days { list-style: none; padding: 0; margin: 0; display: grid; gap: var(--space-2); }
  .days li { padding: var(--space-3); display: grid; gap: var(--space-2); }
  .days .sub { margin: 0; }
  .ing { font-size: var(--text-sm); }
  .actions { margin-top: var(--space-4); }
</style>
