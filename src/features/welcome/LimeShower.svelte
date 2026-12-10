<script>
  // A tiny surprise for anyone called Lime: a few limes fall, at most once a day.
  import { onMount } from 'svelte';
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { localDate } from '../../data/ids.js';

  let limes = $state([]);
  onMount(() => {
    const today = localDate();
    if (prefs.limeDay === today) return;
    prefs.limeDay = today;
    persist();
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    limes = Array.from({ length: 14 }, (_, i) => ({
      id: i, left: Math.random() * 96, delay: Math.random() * 0.9, size: 16 + Math.random() * 14, spin: Math.random() * 360,
    }));
    setTimeout(() => (limes = []), 3600);
  });
</script>

{#if limes.length}
  <div class="shower" aria-hidden="true">
    {#each limes as l (l.id)}
      <span class="lime" style:left="{l.left}vw" style:width="{l.size}px" style:height="{l.size}px" style:animation-delay="{l.delay}s" style:--spin="{l.spin}deg"></span>
    {/each}
  </div>
{/if}

<style>
  .shower { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 50; }
  .lime {
    position: absolute; top: -40px; border-radius: 50%;
    background: radial-gradient(circle at 50% 50%, #e9f7c8 0 22%, #b6dc6a 23% 58%, #5e9a2a 60% 100%);
    box-shadow: inset 0 0 0 2px #4a7a20;
    animation: fall 2.4s cubic-bezier(0.3, 0.1, 0.6, 1) forwards;
  }
  @keyframes fall {
    to { transform: translateY(110vh) rotate(var(--spin)); opacity: 0.9; }
  }
</style>
