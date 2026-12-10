<script>
  // One tap to jot a thought or to-do. It lands in the Inbox to sort later.
  import { create } from '../../data/repo.js';
  import { areaForNewRecord } from '../../data/areas.js';
  import { viewState } from '../../app/view.svelte.js';
  import { route } from '../../app/router.svelte.js';

  // Opened from the home-screen "Quick capture" shortcut: jump straight to typing.
  let input;
  $effect(() => {
    if (route.path === '/capture' && input) {
      input.focus();
      input.scrollIntoView({ block: 'center' });
    }
  });

  let text = $state('');
  let saved = $state('');

  async function save(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    text = ''; // clear first, so a second note typed straight away isn't wiped
    await create('captures', { text: t, area: areaForNewRecord(viewState.view) });
    saved = 'Saved to your inbox.';
    setTimeout(() => (saved = ''), 2500);
  }
</script>

<form class="capture" onsubmit={save}>
  <label for="capture" class="visually-hidden">Quick capture</label>
  <input id="capture" bind:this={input} bind:value={text} placeholder="Jot a thought or to-do…" autocomplete="off" />
  <button class="primary" type="submit" disabled={!text.trim()}>Save</button>
</form>
<p class="small muted status" role="status">{saved}</p>

<style>
  .capture { display: flex; gap: var(--space-2); }
  .capture input { flex: 1; }
  .status { min-height: 1.2em; margin: calc(-1 * var(--space-2)) 0 0; }
</style>
