<script>
  // One gentle self-care card at a time, while the app is open.
  import { onMount } from 'svelte';
  import { prefs } from '../../data/prefs.svelte.js';
  import { NUDGES } from '../../content/selfcare.js';
  import Breathe from '../../components/Breathe.svelte';
  import { pickNudge, markShown, markAnswered, loadNudgeLog, saveNudgeLog } from './nudges.js';

  let nudge = $state(null);
  let breathing = $state(false);

  function check() {
    const now = new Date();
    const log = loadNudgeLog();
    const n = pickNudge(now, prefs.selfCare, log);
    if (n) saveNudgeLog(markShown(log, n, now));
    if (n?.key !== nudge?.key) breathing = false;
    nudge = n;
  }
  function answer() {
    saveNudgeLog(markAnswered(loadNudgeLog(), nudge, new Date()));
    nudge = null;
    breathing = false;
  }
  onMount(() => {
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  });
  $effect(() => { prefs.selfCare; check(); });
  const title = $derived(nudge ? (nudge.kind === 'mindful' ? 'A mindful moment' : NUDGES[nudge.kind].label) : '');
</script>

{#if nudge}
  <section class="card nudge" aria-label="Self-care">
    <p class="kicker">{title}</p>
    <p class="text">{nudge.text}</p>
    {#if nudge.kind === 'mindful'}
      {#if breathing}
        <Breathe />
      {/if}
      <button class="link" onclick={() => (breathing = !breathing)} aria-pressed={breathing}>
        {breathing ? 'Stop breathing circle' : 'Breathe with me'}
      </button>
    {/if}
    <div class="row">
      <button class="primary" onclick={answer}>Done</button>
      <button onclick={answer}>Not now</button>
    </div>
  </section>
{/if}

<style>
  .nudge { background: color-mix(in srgb, var(--primary) 8%, var(--surface)); border-color: color-mix(in srgb, var(--primary) 30%, var(--border)); }
  .kicker { font-size: var(--text-sm); color: var(--primary); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 0 0 var(--space-1); }
  .text { font-size: 1.1rem; margin-bottom: var(--space-3); }
  .link { background: none; border: 0; padding: 0; min-height: 0; color: var(--primary); font-weight: 600; margin-bottom: var(--space-3); }

</style>
