<script>
  import { onMount } from 'svelte';
  import PrivacyNote from './PrivacyNote.svelte';
  import PinnedNote from './PinnedNote.svelte';
  import Greeting from './Greeting.svelte';
  import PerspectiveCarousel from '../perspective/PerspectiveCarousel.svelte';
  import Briefing from './Briefing.svelte';
  import QuickCapture from './QuickCapture.svelte';
  import NextUp from './NextUp.svelte';
  import NudgeCard from '../selfcare/NudgeCard.svelte';
  import WinsOnToday from '../selfcare/WinsOnToday.svelte';
  import YourEvening from '../evening/YourEvening.svelte';
  import Birthday from '../welcome/Birthday.svelte';
  import Countdowns from '../welcome/Countdowns.svelte';
  import WindDown from '../welcome/WindDown.svelte';
  import YearCard from '../year/YearCard.svelte';
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { localDate } from '../../data/ids.js';
  import { isEvening, reviewDue } from '../evening/evening.js';

  // Re-check the clock every minute so evening mode arrives on its own.
  let now = $state(new Date());
  onMount(() => {
    const id = setInterval(() => (now = new Date()), 60000);
    return () => clearInterval(id);
  });
  const evening = $derived(isEvening(now, prefs.eveningStart, prefs.dayClose?.closedOn, prefs.morningStart));
  const review = $derived(reviewDue(now, prefs.weeklyReviewedOn));
  function skipReview() {
    prefs.weeklyReviewedOn = localDate();
    persist();
  }
</script>

<div class="stack">
  <PinnedNote />
  <Birthday />
  <Greeting />
  <WindDown />
  <PerspectiveCarousel />
  <NudgeCard />
  {#if review}
    <section class="card review" aria-label="Weekly review">
      <p><strong>It's Sunday.</strong> Your week in review is ready: what got done, what's coming, and a moment to reflect.</p>
      <div class="row">
        <a class="btn primary" href="#/week">Look back at the week</a>
        <button onclick={skipReview}>Not this week</button>
      </div>
    </section>
  {/if}
  <YearCard />
  <Countdowns />
  <WinsOnToday />
  {#if evening}
    <YourEvening />
    <details class="donebar">
      <summary>✓ Done for today <span class="small muted">(tap to open)</span></summary>
      <div class="stack folded">
        <NextUp />
        <Briefing />
      </div>
    </details>
    <QuickCapture />
  {:else}
    <NextUp />
    <QuickCapture />
    <Briefing />
  {/if}
  <PrivacyNote />
</div>

<style>
  .review { background: color-mix(in srgb, var(--primary) 7%, var(--surface)); }
  .review p { margin-bottom: var(--space-3); }
  .btn { text-decoration: none; display: inline-flex; align-items: center; }
  .btn.primary { background: var(--primary); border-color: var(--primary); color: var(--surface); }
  .donebar summary {
    cursor: pointer; list-style: none; font-weight: 600; padding: var(--space-3) var(--space-4);
    background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius);
  }
  .donebar summary::-webkit-details-marker { display: none; }
  .donebar[open] summary { margin-bottom: var(--space-4); }
</style>
