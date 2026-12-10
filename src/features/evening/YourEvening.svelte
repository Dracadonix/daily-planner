<script>
  // Shown in the evening where the day's briefing was.
  import { localDate } from '../../data/ids.js';
  import { prefs } from '../../data/prefs.svelte.js';
  import { LEAVE_IT, COZY, WITH_FRIENDS, JUST_FOR_YOU } from '../../content/evening.js';
  import { ideaFor } from './evening.js';

  const today = localDate();
  let off = $state({ cozy: 0, friends: 0, you: 0 });
  const IDEAS = [
    ['cozy', 'Cheap and cozy', COZY, 1],
    ['friends', 'Fun with friends', WITH_FRIENDS, 2],
    ['you', 'Just for you', JUST_FOR_YOU, 3],
  ];
  const closed = $derived(prefs.dayClose?.closedOn === today);
</script>

<section class="card evening" aria-labelledby="eve-h">
  <h2 id="eve-h">Your evening</h2>
  <p class="leave">{ideaFor(LEAVE_IT, today, 0)}</p>
  <ul class="ideas">
    {#each IDEAS as [key, label, list, salt]}
      <li>
        <p class="sub">{label}</p>
        <p class="idea">{ideaFor(list, today, salt, off[key])}</p>
        <button class="link small" onclick={() => off[key]++} aria-label={`Another idea: ${label}`}>Another idea</button>
      </li>
    {/each}
  </ul>
  <p class="small muted wind">Winding down?
    <a href="#/care">Write a short reflection</a> ·
    <a href="#/care">Shake the Wins Jar</a> ·
    <a href="#/perspective">A calm message</a>
  </p>
  {#if !closed}<p class="small"><a href="#/reset">Close the day</a> to set tomorrow's top three.</p>{/if}
</section>

<style>
  .evening { background: color-mix(in srgb, #6f6aa6 8%, var(--surface)); }
  .leave { font-family: var(--font-serif); font-size: 1.15rem; }
  .ideas { list-style: none; padding: 0; margin: 0; display: grid; gap: var(--space-3); }
  .ideas .sub { margin: 0; }
  .idea { margin: 2px 0; }
  .link { background: none; border: 0; padding: 0; min-height: 0; color: var(--primary); font-weight: 600; }
  .wind { margin-top: var(--space-3); }
</style>
