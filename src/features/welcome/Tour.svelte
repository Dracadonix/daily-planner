<script>
  // A three-step welcome, shown once after setup. It can be skipped, and replayed from Settings.
  import { onMount } from 'svelte';
  import { prefs, persist } from '../../data/prefs.svelte.js';

  const STEPS = [
    { emoji: '☀️', title: 'Your day at a glance',
      body: 'Today shows what\'s happening, what needs you and what\'s next. Jot anything down with quick capture and sort it later.' },
    { emoji: '🏡', title: 'Home, Work and Personal',
      body: 'Tap an area at the top to see just that part of life. Nothing moves; it only filters. The bell gently mentions things worth knowing, and never changes anything for you.' },
    { emoji: '🌙', title: 'Look after yourself',
      body: 'Care has a mood check, a Wins Jar and a focus timer. In the evening the day folds away. Tip: add the app to your home screen so it opens like an app and works offline.' },
  ];
  let step = $state(0);
  let dialog;
  onMount(() => { dialog?.showModal?.(); });
  function finish() {
    prefs.tourDone = true;
    persist();
    dialog?.close?.();
  }
</script>

<dialog bind:this={dialog} class="tour" aria-labelledby="tour-title" oncancel={(e) => { e.preventDefault(); finish(); }}>
  <p class="emoji" aria-hidden="true">{STEPS[step].emoji}</p>
  <h2 id="tour-title">{STEPS[step].title}</h2>
  <p>{STEPS[step].body}</p>
  <div class="dots" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
    {#each STEPS as _, i}<span class:on={i === step}></span>{/each}
  </div>
  <div class="row actions">
    <button class="quiet" onclick={finish}>Skip tour</button>
    {#if step > 0}<button onclick={() => step--}>Back</button>{/if}
    {#if step < STEPS.length - 1}
      <button class="primary" onclick={() => step++}>Next</button>
    {:else}
      <button class="primary" onclick={finish}>Start</button>
    {/if}
  </div>
</dialog>

<style>
  .tour {
    border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); color: var(--text);
    max-width: 420px; width: calc(100% - 32px); padding: var(--space-5); text-align: center; box-shadow: var(--shadow);
  }
  .tour::backdrop { background: rgb(30 25 20 / 45%); }
  .emoji { font-size: 2.6rem; margin: 0; }
  h2 { font-family: var(--font-serif); font-size: 1.4rem; margin: var(--space-2) 0; }
  .dots { display: flex; gap: 6px; justify-content: center; margin: var(--space-4) 0; }
  .dots span { width: 8px; height: 8px; border-radius: 50%; background: var(--border); }
  .dots span.on { background: var(--primary); }
  .actions { justify-content: center; }
  .quiet { border: 0; background: none; color: var(--muted); }
</style>
