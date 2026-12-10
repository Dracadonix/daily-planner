<script>
  // Wins Jar: small good moments in a few words. Shake it for a random one.
  import { create, softDelete, restore } from '../../data/repo.js';
  import { localDate } from '../../data/ids.js';
  import { atMidnight } from '../../awareness/time.js';
  import { wins, shakeJar } from './entries.js';

  let { entries } = $props();
  const all = $derived(wins(entries));
  let text = $state('');
  let shaken = $state(null);
  let shaking = $state(false);
  let removed = $state(null);
  let showAll = $state(false);

  async function add(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    text = '';
    await create('entries', { kind: 'win', date: localDate(), text: t.slice(0, 200), area: 'shared' });
  }
  function shake() {
    shaking = true;
    setTimeout(() => { shaking = false; shaken = shakeJar(entries, Math.random, shaken?.id); }, 450);
  }
  async function remove(w) {
    await softDelete('entries', w.id);
    removed = w;
    if (shaken?.id === w.id) shaken = null;
  }
  const when = (d) => atMidnight(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
</script>

<section class="card" aria-labelledby="wins-h">
  <h2 id="wins-h">Wins Jar</h2>
  <p class="small muted">Small good moments, in a few words. They add up.</p>
  <form class="row line" onsubmit={add}>
    <input aria-label="A small win" placeholder="e.g. Finally fixed the squeaky door" maxlength="200" bind:value={text} />
    <button type="submit">Add</button>
  </form>

  <div class="jarrow">
    <button class="jar" class:shaking onclick={shake} disabled={!all.length} aria-label="Shake the jar">
      <span aria-hidden="true">🫙</span>
    </button>
    <div class="out" aria-live="polite">
      {#if shaken}
        <p class="win">"{shaken.text}"</p>
        <p class="small muted">{when(shaken.date)}</p>
      {:else}
        <p class="muted small">{all.length ? `${all.length} ${all.length === 1 ? 'win' : 'wins'} in the jar. Shake it.` : 'The jar is empty for now. Add your first win.'}</p>
      {/if}
    </div>
  </div>

  {#if removed}
    <p class="row small" role="status">Removed. <button class="link" onclick={async () => { await restore('entries', removed.id); removed = null; }}>Undo</button></p>
  {/if}

  {#if all.length}
    <button class="link small" onclick={() => (showAll = !showAll)} aria-expanded={showAll}>{showAll ? 'Hide' : 'See all'} wins</button>
    {#if showAll}
      <ul class="list">
        {#each all as w (w.id)}
          <li><span>{w.text} <span class="small muted">· {when(w.date)}</span></span>
            <button class="link small" onclick={() => remove(w)} aria-label={`Remove win: ${w.text}`}>Remove</button></li>
        {/each}
      </ul>
    {/if}
  {/if}
</section>

<style>
  .line { flex-wrap: nowrap; }
  .jarrow { display: flex; gap: var(--space-3); align-items: center; margin: var(--space-3) 0; }
  .jar { font-size: 2.2rem; width: 72px; height: 72px; border-radius: 50%; padding: 0; flex: none; }
  .shaking { animation: shake 0.45s ease-in-out; }
  @keyframes shake { 0%, 100% { transform: rotate(0); } 20% { transform: rotate(-14deg); } 40% { transform: rotate(12deg); } 60% { transform: rotate(-8deg); } 80% { transform: rotate(5deg); } }
  @media (prefers-reduced-motion: reduce) { .shaking { animation: none; } }
  .win { font-family: var(--font-serif); font-size: 1.15rem; margin: 0; }
  .out p { margin: 0; }
  .link { background: none; border: 0; padding: 0; min-height: 0; color: var(--primary); font-weight: 600; }
  .list { list-style: none; padding: 0; margin: var(--space-2) 0 0; }
  .list li { display: flex; justify-content: space-between; gap: var(--space-2); padding: var(--space-2) 0; border-bottom: 1px solid var(--border); }
</style>
