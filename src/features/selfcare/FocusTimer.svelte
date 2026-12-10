<script>
  // A simple focus timer: 25 minutes on, 5 off, or your own length.
  import { onMount } from 'svelte';
  import { focus, start, pause, resume, reset, fmt } from './focus.svelte.js';

  let now = $state(Date.now());
  let custom = $state(focus.minutes);
  onMount(() => {
    const id = setInterval(() => {
      now = Date.now(); // the header chip does the ticking and the chime
    }, 1000);
    return () => clearInterval(id);
  });
  const left = $derived(focus.endsAt ? Math.max(0, focus.endsAt - now) : focus.leftMs ?? focus.minutes * 60000);
  const isRunning = $derived(focus.endsAt !== null);
  const isPaused = $derived(focus.endsAt === null && focus.leftMs !== null);
  const pct = $derived(1 - left / (focus.minutes * 60000));
</script>

<section class="card" aria-labelledby="focus-h">
  <h2 id="focus-h">Focus timer</h2>
  <div class="dial" style:--pct={pct} role="timer" aria-label={`${focus.mode === 'break' ? 'Break' : 'Focus'}: ${fmt(left)} left`}>
    <span class="time">{fmt(left)}</span>
    <span class="small muted">{focus.mode === 'break' ? 'Break' : 'Focus'}</span>
  </div>
  {#if focus.finished}
    <p class="done" role="status">{focus.mode === 'break' ? 'Break over. Ease back in.' : "Time's up. Nice focus. Take a breather."}</p>
  {/if}
  <div class="row center">
    {#if isRunning}
      <button onclick={pause}>Pause</button>
    {:else if isPaused}
      <button class="primary" onclick={resume}>Resume</button>
    {:else}
      <button class="primary" onclick={() => start(Number(custom) || 25, 'focus')}>Start focus</button>
      <button onclick={() => start(5, 'break')}>5-minute break</button>
    {/if}
    {#if isRunning || isPaused || focus.finished}<button onclick={reset}>Reset</button>{/if}
  </div>
  {#if !isRunning && !isPaused}
    <div class="row center len">
      <label for="focus-min" class="small">Focus length (minutes)</label>
      <input id="focus-min" type="number" min="1" max="180" bind:value={custom} />
    </div>
  {/if}
  <p class="small muted">Keep the app open for the chime. Your phone's own timer is best for anything important.</p>
</section>

<style>
  .dial {
    width: 170px; height: 170px; border-radius: 50%; margin: var(--space-3) auto;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    background:
      radial-gradient(closest-side, var(--surface) 86%, transparent 87%),
      conic-gradient(var(--area, var(--primary)) calc(var(--pct) * 360deg), var(--surface-2) 0);
  }
  .time { font-size: 2.2rem; font-variant-numeric: tabular-nums; font-weight: 600; }
  .center { justify-content: center; }
  .done { text-align: center; color: var(--primary); font-weight: 600; }
  .len { margin-top: var(--space-2); }
  .len label { margin: 0; }
  .len input { width: 5em; }
</style>
