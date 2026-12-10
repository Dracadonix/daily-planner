<script>
  // First-run screen: each person types their own name. Nothing is sent anywhere.
  import { prefs, persist } from '../data/prefs.svelte.js';
  import TimeSelect from '../components/TimeSelect.svelte';

  let name = $state('');
  let morning = $state(prefs.morningStart);
  let evening = $state(prefs.eveningStart);

  async function finish(e) {
    e.preventDefault();
    prefs.name = name.trim();
    prefs.morningStart = morning;
    prefs.eveningStart = evening;
    prefs.setupDone = true;
    persist();
    // Ask the browser to keep our data even when storage runs low.
    try { await navigator.storage?.persist?.(); } catch { /* not supported: fine */ }
  }
</script>

<main class="setup">
  <form class="card stack" onsubmit={finish}>
    <h1>Welcome to Daily Planner</h1>
    <p class="muted">A calm place for your day. Everything you add stays on this device only. There is no account and nothing is sent anywhere.</p>
    <div>
      <label for="setup-name">What should we call you?</label>
      <input id="setup-name" autocomplete="given-name" bind:value={name} placeholder="Your first name" required />
    </div>
    <div class="times">
      <div>
        <label for="setup-morning">When does your morning start?</label>
        <TimeSelect id="setup-morning" bind:value={morning} from={3} to={13} />
      </div>
      <div>
        <label for="setup-evening">When does your evening start?</label>
        <TimeSelect id="setup-evening" bind:value={evening} from={12} to={24} />
      </div>
    </div>
    <p class="small muted">Your day runs from morning to evening. After your evening starts, the app shifts into a quieter evening mode until the next morning. You can change both later in Settings.</p>
    <p class="small muted">Tip: add it to your home screen so it opens like an app and works offline. On iPhone: Share, then Add to Home Screen.</p>
    <button class="primary" type="submit">Let's begin</button>
  </form>
</main>

<style>
  .setup { min-height: 100dvh; display: grid; place-items: center; padding: var(--space-4); }
  form { max-width: 440px; width: 100%; }
  .times { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: var(--space-3); }
</style>
