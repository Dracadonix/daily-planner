<script>
  // A gentle card on Today from mid-December to early January.
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { reviewSeason } from './year.js';
  const year = reviewSeason(new Date());
  const show = $derived(year && prefs.yearCardHidden !== year);
</script>

{#if show}
  <section class="card yc" aria-label="Your year">
    <p><strong>Your {year}, looking back.</strong> A cozy recap of your wins, moods and moments.</p>
    <div class="row">
      <a class="btn primary" href="#/year">Take a look</a>
      <button class="quiet" onclick={() => { prefs.yearCardHidden = year; persist(); }}>Not now</button>
    </div>
  </section>
{/if}

<style>
  .yc { background: var(--primary-soft); border-color: transparent; }
  .yc p { margin: 0 0 var(--space-2); }
  .btn { text-decoration: none; display: inline-flex; align-items: center; }
  .quiet { border: 0; background: none; color: var(--muted); }
</style>
