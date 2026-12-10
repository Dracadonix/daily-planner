<script>
  // Decide for me: a random pick when nobody can choose. Options are yours to edit.
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { DECISION_SETS } from '../../content/decide.js';
  import { pickOne } from './tools.js';

  let set = $state('eat');
  let result = $state(null);
  let spinning = $state(false);
  let newOpt = $state('');
  const options = $derived(prefs.decisions?.[set] ?? DECISION_SETS[set].options);

  function save(next) {
    prefs.decisions = { ...(prefs.decisions ?? {}), [set]: next };
    persist();
  }
  function decide() {
    if (!options.length) return;
    spinning = true;
    let n = 0;
    const id = setInterval(() => {
      result = pickOne(options);
      if (++n >= 8) {
        clearInterval(id);
        result = pickOne(options, Math.random, result);
        spinning = false;
      }
    }, 70);
  }
  function add(e) {
    e.preventDefault();
    const o = newOpt.trim();
    if (!o || options.includes(o)) return;
    newOpt = '';
    save([...options, o]);
  }
  const reset = () => { const d = { ...(prefs.decisions ?? {}) }; delete d[set]; prefs.decisions = d; persist(); };
</script>

<p><a href="#/tools">← Tools</a></p>
<h1>Decide for me</h1>

<div class="row" role="group" aria-label="Question">
  {#each Object.entries(DECISION_SETS) as [id, s]}
    <button class="chip" aria-pressed={set === id} onclick={() => { set = id; result = null; }}>{s.label}</button>
  {/each}
</div>

<section class="card center">
  <p class="result" aria-live="polite">{#if result}{result}{:else}<span class="muted">Tap the button and let fate decide.</span>{/if}</p>
  <button class="primary big" onclick={decide} disabled={spinning || !options.length}>{result ? 'Pick again' : 'Pick for me'}</button>
</section>

<section class="card">
  <h2>Options</h2>
  <ul class="opts">
    {#each options as o (o)}
      <li class="chip">{o} <button class="x" aria-label={`Remove option ${o}`} onclick={() => save(options.filter((x) => x !== o))}>×</button></li>
    {/each}
  </ul>
  <form class="row add" onsubmit={add}>
    <input aria-label="Add an option" placeholder="Add an option" bind:value={newOpt} />
    <button type="submit">Add</button>
  </form>
  {#if prefs.decisions?.[set]}<button class="link small" onclick={reset}>Go back to the starting options</button>{/if}
</section>

<style>
  .center { text-align: center; margin: var(--space-4) 0; }
  .result { font-family: var(--font-serif); font-size: 1.6rem; min-height: 2.4em; display: grid; place-items: center; margin: 0 0 var(--space-3); }
  .big { padding: 12px 28px; font-size: 1rem; }
  .opts { list-style: none; padding: 0; margin: 0 0 var(--space-3); display: flex; flex-wrap: wrap; gap: 6px; }
  .x { border: 0; background: none; min-height: 0; padding: 0 0 0 4px; color: var(--muted); font-size: 1.1rem; }
  .add { flex-wrap: nowrap; }
  .link { background: none; border: 0; padding: 0; min-height: 0; color: var(--primary); font-weight: 500; margin-top: var(--space-2); }
</style>
