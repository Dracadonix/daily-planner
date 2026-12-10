<script>
  // A gratitude line and a daily journal prompt. Both optional.
  import { create, update } from '../../data/repo.js';
  import { localDate } from '../../data/ids.js';
  import { promptFor } from '../../content/selfcare.js';
  import { latestFor } from './entries.js';

  let { entries } = $props();
  const today = localDate();
  const grat = $derived(latestFor(entries, 'gratitude', today));
  const journal = $derived(latestFor(entries, 'journal', today));
  let thanks = $state('');
  let offset = $state(0);
  const prompt = $derived(journal?.prompt || promptFor(today, offset));
  let writing = $state('');
  let editing = $state(false);
  let saved = $state(false);

  async function saveThanks(e) {
    e.preventDefault();
    if (!thanks.trim()) return;
    const text = thanks.trim();
    thanks = '';
    if (grat) await update('entries', grat.id, { text });
    else await create('entries', { kind: 'gratitude', date: today, text, area: 'shared' });
  }
  async function saveJournal(e) {
    e.preventDefault();
    if (!writing.trim()) return;
    if (journal) await update('entries', journal.id, { text: writing.trim() });
    else await create('entries', { kind: 'journal', date: today, text: writing.trim(), prompt, area: 'shared' });
    editing = false;
    saved = true;
  }
  function edit() {
    writing = journal.text;
    editing = true;
    saved = false;
  }
</script>

<section class="card" aria-labelledby="grat-h">
  <h2 id="grat-h">One good thing</h2>
  {#if grat}
    <p>Today you're thankful for: <strong>{grat.text}</strong></p>
    <button class="link small" onclick={() => { thanks = grat.text; }}>Change it</button>
  {/if}
  {#if !grat || thanks}
    <form class="row line" onsubmit={saveThanks}>
      <input aria-label="Something you're thankful for today" placeholder="Something you're thankful for today" bind:value={thanks} />
      <button type="submit">Save</button>
    </form>
  {/if}
</section>

<section class="card" aria-labelledby="journal-h">
  <h2 id="journal-h">Today's prompt</h2>
  <p class="prompt">{prompt}</p>
  {#if journal && !editing}
    <p class="entry">{journal.text}</p>
    {#if saved}<p class="small ok" role="status">Saved. Only on this device.</p>{/if}
    <button class="link small" onclick={edit}>Edit</button>
  {:else}
    <form class="stack" onsubmit={saveJournal}>
      <textarea aria-label="Your answer" rows="4" placeholder="A few words or a few paragraphs. Or skip it." bind:value={writing}></textarea>
      <div class="row">
        <button class="primary" type="submit">Save</button>
        {#if !journal}<button type="button" onclick={() => offset++}>Another prompt</button>{/if}
      </div>
    </form>
  {/if}
</section>

<style>
  .line { flex-wrap: nowrap; }
  .link { background: none; border: 0; padding: 0; min-height: 0; color: var(--primary); font-weight: 600; margin-bottom: var(--space-2); }
  .prompt { font-family: var(--font-serif); font-size: 1.15rem; }
  .entry { white-space: pre-wrap; border-left: 3px solid var(--border); padding-left: var(--space-3); }
  .ok { color: var(--primary); }
</style>
