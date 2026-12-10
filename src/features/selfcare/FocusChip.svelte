<script>
  // While the focus timer runs, a small countdown sits in the header on every screen.
  import { onMount } from 'svelte';
  import { prefs } from '../../data/prefs.svelte.js';
  import { focus, tick, fmt, chime } from './focus.svelte.js';

  let now = $state(Date.now());
  onMount(() => {
    const id = setInterval(() => {
      now = Date.now();
      if (tick(now) && prefs.selfCare.focusSound) chime();
    }, 1000);
    return () => clearInterval(id);
  });
</script>

{#if focus.endsAt}
  <a class="focuschip" href="#/care" aria-label={`Focus timer: ${fmt(Math.max(0, focus.endsAt - now))} left`}>
    ⏱ {fmt(Math.max(0, focus.endsAt - now))}
  </a>
{/if}

<style>
  .focuschip {
    flex: none; font-size: var(--text-sm); font-weight: 600; font-variant-numeric: tabular-nums;
    padding: 6px 10px; border-radius: 999px; text-decoration: none; color: var(--text);
    background: var(--surface); border: 1px solid var(--area, var(--border));
  }
</style>
