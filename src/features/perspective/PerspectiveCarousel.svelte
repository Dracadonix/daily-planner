<script>
  // One message from each category. Arrows, dots, swipe and keyboard arrows.
  import { onMount } from 'svelte';
  import Icon from '../../components/Icon.svelte';
  import MessageCard from './MessageCard.svelte';
  import { todaysSet } from './session.js';
  import { loadLog, setFavorite } from './log.js';

  let set = $state([]);
  let favs = $state({});
  let index = $state(0);
  let startX = null;

  onMount(async () => {
    set = await todaysSet();
    const log = await loadLog();
    favs = Object.fromEntries(Object.values(log).map((r) => [r.messageId, !!r.favorite]));
  });

  const go = (d) => { index = (index + d + set.length) % set.length; };
  function onKey(e) {
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === 'ArrowRight') go(1);
  }
  function down(e) { startX = e.clientX; }
  function up(e) {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  }
  async function fav(id, value) {
    favs[id] = value;
    await setFavorite(id, value);
  }
</script>

<section class="card perspective" aria-roledescription="carousel" aria-label="A little perspective">
  <h2>A little perspective</h2>
  {#if set.length}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div class="slide" tabindex="0" role="group" aria-roledescription="slide"
      aria-label={`${index + 1} of ${set.length}`}
      onkeydown={onKey} onpointerdown={down} onpointerup={up}>
      <MessageCard message={set[index]} favorite={favs[set[index].id]} onfavorite={(v) => fav(set[index].id, v)} />
    </div>
    <div class="controls">
      <button class="icon" aria-label="Previous message" onclick={() => go(-1)}><Icon name="left" /></button>
      <div class="dots" role="group" aria-label="Choose message">
        {#each set as m, i}
          <button class="dot" aria-label={`Message ${i + 1}`} aria-pressed={i === index} onclick={() => (index = i)}></button>
        {/each}
      </div>
      <button class="icon" aria-label="Next message" onclick={() => go(1)}><Icon name="right" /></button>
    </div>
  {/if}
</section>

<style>
  .slide { touch-action: pan-y; min-height: 170px; user-select: none; }
  .controls { display: flex; align-items: center; justify-content: space-between; margin-top: var(--space-2); }
  .controls .icon { border: none; background: transparent; }
  .dots { display: flex; gap: 2px; }
  .dot { min-height: 28px; min-width: 22px; padding: 0; border: none; background: transparent; position: relative; }
  .dot::after {
    content: ''; position: absolute; inset: 0; margin: auto; width: 8px; height: 8px; border-radius: 50%;
    background: var(--border);
  }
  .dot[aria-pressed='true']::after { background: var(--primary); width: 10px; height: 10px; }
</style>
