<script>
  // Message templates: fill in the blanks, then copy, share or open in Mail.
  // The app never sends anything itself.
  import { liveList } from '../../data/live.svelte.js';
  import { create, update, softDelete } from '../../data/repo.js';
  import { prefs } from '../../data/prefs.svelte.js';
  import { BUILTIN_TEMPLATES, blanksIn, fillTemplate } from '../../content/templates.js';
  import { copyText, shareText, mailtoLink, SHARE_MESSAGES } from '../../lib/share.js';

  const saved = liveList('templates');
  // Your edited copy of a built-in replaces it; your own ones come after.
  const all = $derived([
    ...BUILTIN_TEMPLATES.map((b) => saved.items.find((t) => !t.deletedAt && t.builtinId === b.builtinId) ?? { ...b, id: null }),
    ...saved.items.filter((t) => !t.deletedAt && !t.builtinId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  ]);
  let current = $state(null); // index key: builtinId or id
  const keyOf = (t) => t.builtinId ?? t.id;
  const tpl = $derived(all.find((t) => keyOf(t) === current) ?? null);
  let values = $state({});
  let editing = $state(false);
  let draft = $state({ name: '', subject: '', body: '' });
  let msg = $state('');

  const blanks = $derived(tpl ? blanksIn(tpl.subject ?? '', tpl.body) : []);
  const filled = $derived(tpl ? { subject: fillTemplate(tpl.subject ?? '', values), body: fillTemplate(tpl.body, values) } : null);

  function open(t) {
    current = keyOf(t);
    values = { me: prefs.name ?? '' };
    editing = false;
    msg = '';
  }
  function startEdit(t) {
    draft = t ? { name: t.name, subject: t.subject ?? '', body: t.body } : { name: '', subject: '', body: 'Hi {name},\n\n' };
    editing = true;
    if (!t) current = null;
  }
  async function saveEdit(e) {
    e.preventDefault();
    if (!draft.name.trim() || !draft.body.trim()) { msg = 'A template needs a name and some text.'; return; }
    const patch = { name: draft.name.trim(), subject: draft.subject, body: draft.body };
    let rec;
    if (tpl?.id) rec = await update('templates', tpl.id, patch);
    else rec = await create('templates', { ...patch, builtinId: tpl?.builtinId ?? null, area: 'shared' });
    editing = false;
    current = keyOf(rec);
    msg = 'Template saved.';
  }
  async function removeOrRestore() {
    if (!tpl?.id) return;
    await softDelete('templates', tpl.id);
    msg = tpl.builtinId ? 'Back to the original wording.' : '';
    if (!tpl.builtinId) current = null;
  }
  async function copy() { msg = (await copyText(filled.subject ? `${filled.body}` : filled.body)) ? 'Copied. Paste it into any message.' : SHARE_MESSAGES.failed; }
  async function share() { msg = SHARE_MESSAGES[await shareText(filled.body, filled.subject)]; }
</script>

<p><a href="#/tools">← Tools</a></p>
<h1>Message templates</h1>
<p class="muted">Fill in the blanks, then copy it or open it in your mail app. Nothing is sent for you.</p>

<div class="row chips" role="group" aria-label="Templates">
  {#each all as t (keyOf(t))}
    <button class="chip" aria-pressed={current === keyOf(t)} onclick={() => open(t)}>{t.name}</button>
  {/each}
  <button class="chip" onclick={() => startEdit(null)}>+ New</button>
</div>

{#if editing}
  <form class="card stack" onsubmit={saveEdit}>
    <div><label for="t-name">Name</label><input id="t-name" bind:value={draft.name} /></div>
    <div><label for="t-subj">Email subject (optional)</label><input id="t-subj" bind:value={draft.subject} /></div>
    <div><label for="t-body">Message</label><textarea id="t-body" rows="7" bind:value={draft.body}></textarea>
      <p class="small muted">Put blanks in curly brackets, like {'{name}'} or {'{day}'}. {'{me}'} fills in your name.</p></div>
    <div class="row"><button class="primary" type="submit">Save template</button><button type="button" onclick={() => (editing = false)}>Cancel</button></div>
  </form>
{:else if tpl}
  <section class="card stack">
    {#if blanks.length}
      <div class="blanks">
        {#each blanks as b (b)}
          <label for={`b-${b}`}>{b === 'me' ? 'your name' : b}</label>
          <input id={`b-${b}`} bind:value={values[b]} />
        {/each}
      </div>
    {/if}
    <div class="preview" aria-label="Preview">
      {#if filled.subject}<p class="small muted">Subject: {filled.subject}</p>{/if}
      <p class="msg">{filled.body}</p>
    </div>
    <div class="row">
      <button class="primary" onclick={copy}>Copy</button>
      <a class="btn" href={mailtoLink(filled.subject, filled.body)}>Open in Mail</a>
      <button onclick={share}>Share</button>
    </div>
    <div class="row">
      <button class="small" onclick={() => startEdit(tpl)}>Edit template</button>
      {#if tpl.id}<button class="small" onclick={removeOrRestore}>{tpl.builtinId ? 'Restore original' : 'Delete template'}</button>{/if}
    </div>
  </section>
{:else}
  <p class="card muted">Pick a template above.</p>
{/if}
{#if msg}<p class="small" role="status">{msg}</p>{/if}

<style>
  .chips { margin: var(--space-3) 0; }
  .blanks { display: grid; grid-template-columns: max-content 1fr; gap: var(--space-2) var(--space-3); align-items: center; }
  .blanks label { margin: 0; text-transform: capitalize; }
  .preview { background: var(--surface-2); border-radius: var(--radius-sm); padding: var(--space-3); }
  .msg { white-space: pre-wrap; margin: 0; }
  .btn { text-decoration: none; display: inline-flex; align-items: center; }
</style>
