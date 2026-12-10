<script>
  // Bedtime wind-down: in the 45 minutes before the bedtime set in Settings.
  import { onMount } from 'svelte';
  import { prefs } from '../../data/prefs.svelte.js';
  import { localDate } from '../../data/ids.js';
  import Breathe from '../../components/Breathe.svelte';
  import { windDown } from './special.js';

  let now = $state(new Date());
  let breathing = $state(false);
  let hidden = $state(false);
  onMount(() => {
    const id = setInterval(() => (now = new Date()), 60000);
    return () => clearInterval(id);
  });
  const on = $derived(windDown(now, prefs.bedtime) && !hidden);
  const closed = $derived(prefs.dayClose?.closedOn === localDate(now));
</script>

{#if on}
  <section class="card wind" aria-label="Bedtime soon">
    <p class="kicker">Bedtime soon</p>
    <p class="big">Time to start winding down.</p>
    <ul class="small">
      <li>Dim the lights and put the phone on the charger, away from the bed.</li>
      <li>{#if closed}Tomorrow's top three are already picked. Nice.{:else}<a href="#/reset">Close the day</a> so tomorrow is already sorted.{/if}</li>
      <li>A few slow breaths help your body get the message.</li>
    </ul>
    {#if breathing}<Breathe />{/if}
    <div class="row">
      <button onclick={() => (breathing = !breathing)} aria-pressed={breathing}>{breathing ? 'Stop breathing circle' : 'Breathe with me'}</button>
      <button class="quiet" onclick={() => (hidden = true)}>Hide</button>
    </div>
  </section>
{/if}

<style>
  .wind { background: color-mix(in srgb, #5a5f9a 12%, var(--surface)); }
  .kicker { font-size: var(--text-sm); color: var(--muted); font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; margin: 0; }
  .big { font-family: var(--font-serif); font-size: 1.2rem; margin: var(--space-1) 0 var(--space-2); }
  ul { margin: 0 0 var(--space-3); padding-left: 1.1em; }
  .quiet { border: 0; background: none; color: var(--muted); }
</style>
