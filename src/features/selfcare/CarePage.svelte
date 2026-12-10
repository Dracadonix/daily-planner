<script>
  // Taking care of yourself: mood, one good thing, a journal prompt, the Wins Jar, and a focus timer.
  import { liveList } from '../../data/live.svelte.js';
  import MoodCheck from './MoodCheck.svelte';
  import GratitudeJournal from './GratitudeJournal.svelte';
  import WinsJar from './WinsJar.svelte';
  import FocusTimer from './FocusTimer.svelte';

  const entries = liveList('entries');
</script>

<h1>Care</h1>
<p class="muted">Small things for you. All optional, all private, all on this device.</p>

<div class="stack">
  <MoodCheck entries={entries.items} />
  <WinsJar entries={entries.items} />
  <GratitudeJournal entries={entries.items} />
  <FocusTimer />
  <p class="small muted">Gentle reminders (mindful moments, water, stretching...) show on Today while the app is open. Change or turn them off in <a href="#/settings">Settings</a>.</p>
</div>
