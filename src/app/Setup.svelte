<script>
  // First-run screen: each person types their own name. Nothing is sent anywhere.
  import { prefs, persist } from '../data/prefs.svelte.js';

  let name = $state('');
  let evening = $state(prefs.eveningStart);

  async function finish(e) {
    e.preventDefault();
    prefs.name = name.trim();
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
    <div>
      <label for="setup-evening">When does your evening start?</label>
      <input id="setup-evening" type="time" bind:value={evening} />
      <p class="small muted">After this time the app shifts into a quieter evening mode. You can change it later.</p>
    </div>
    <p class="small muted">Tip: add it to your home screen so it opens like an app and works offline. On iPhone: Share, then Add to Home Screen.</p>
    <button class="primary" type="submit">Let's begin</button>
  </form>
</main>

<style>
  .setup { min-height: 100dvh; display: grid; place-items: center; padding: var(--space-4); }
  form { max-width: 440px; width: 100%; }
</style>
