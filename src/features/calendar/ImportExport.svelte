<script>
  // Bring events in from Google, Apple or Outlook (an .ics file), or send yours out.
  // The file is read on this device; nothing is uploaded and there are no sign-ins.
  import { list, create, update } from '../../data/repo.js';
  import { AREAS, areaForNewRecord } from '../../data/areas.js';
  import { localDate } from '../../data/ids.js';
  import { viewState } from '../../app/view.svelte.js';
  import { parseICS, planImport, toICS, downloadText } from './ics.js';

  let { events } = $props();
  let preview = $state.raw(null);
  let error = $state('');
  let done = $state('');
  let area = $state(areaForNewRecord(viewState.view));
  let skipPast = $state(true);
  let parsed = $state.raw(null);
  let busy = $state(false);

  async function pick(e) {
    error = done = '';
    preview = parsed = null;
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    try {
      parsed = parseICS(await file.text());
      await refreshPreview();
    } catch (err) {
      error = err.message;
    }
  }
  async function refreshPreview() {
    if (!parsed) return;
    const existing = await list('events', { includeDeleted: true });
    preview = { ...planImport(parsed.events, existing, { skipPastBefore: skipPast ? localDate() : null }), repeating: parsed.repeating, skipped: parsed.skipped };
  }
  async function confirm() {
    busy = true;
    try {
      for (const ev of preview.toCreate) {
        await create('events', { title: ev.title, start: ev.start, end: ev.end, allDay: ev.allDay, location: ev.location, notes: ev.notes, kind: 'event', unusual: false, icsUid: ev.uid, area });
      }
      for (const u of preview.toUpdate) await update('events', u.id, u.patch);
      done = `Imported ${preview.toCreate.length} new ${preview.toCreate.length === 1 ? 'event' : 'events'}${preview.toUpdate.length ? ` and updated ${preview.toUpdate.length}` : ''}.`;
      preview = parsed = null;
    } catch (err) {
      error = `Import stopped: ${err.message}`;
    } finally {
      busy = false;
    }
  }
  function exportAll() {
    const live = events.filter((e) => !e.deletedAt);
    downloadText(toICS(live), `daily-planner-calendar-${localDate()}.ics`);
    done = `Exported ${live.length} ${live.length === 1 ? 'event' : 'events'}. Open the file to add them to your calendar.`;
  }
</script>

<details class="card ie">
  <summary>Import or export a calendar</summary>
  <div class="stack inner">
    <div>
      <p class="sub">Import</p>
      <p class="small muted">From Google Calendar (Settings → Import &amp; export), Apple Calendar (File → Export) or Outlook, save an .ics file, then pick it here. Importing the same file again won't make copies.</p>
      <label class="btn file">Choose .ics file<input type="file" accept=".ics,text/calendar" onchange={pick} /></label>
    </div>
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    {#if preview}
      <div class="preview" role="status">
        <p><strong>{preview.toCreate.length}</strong> new, <strong>{preview.toUpdate.length}</strong> changed, {preview.unchanged} already here{preview.past ? `, ${preview.past} in the past (skipped)` : ''}.</p>
        {#if preview.repeating}<p class="small muted">{preview.repeating} repeating {preview.repeating === 1 ? 'event comes' : 'events come'} in once, on {preview.repeating === 1 ? 'its' : 'their'} first date.</p>{/if}
        {#if preview.toCreate.length}
          <ul class="small">{#each preview.toCreate.slice(0, 5) as ev (ev.uid)}<li>{ev.title}</li>{/each}{#if preview.toCreate.length > 5}<li>…and {preview.toCreate.length - 5} more</li>{/if}</ul>
        {/if}
        <div class="row">
          <label for="ie-area" class="small">Put new ones in</label>
          <select id="ie-area" bind:value={area}>{#each AREAS as a}<option value={a.id}>{a.label}</option>{/each}</select>
        </div>
        <label class="check small"><input type="checkbox" bind:checked={skipPast} onchange={refreshPreview} /> Skip events that already happened</label>
        <div class="row">
          <button class="primary" onclick={confirm} disabled={busy || !(preview.toCreate.length + preview.toUpdate.length)}>Import</button>
          <button onclick={() => (preview = parsed = null)}>Cancel</button>
        </div>
      </div>
    {/if}
    <div>
      <p class="sub">Export</p>
      <p class="small muted">Saves every event as one .ics file that Google, Apple and Outlook calendars can open. Each event also has its own buttons to add it to another calendar.</p>
      <button onclick={exportAll}>Export calendar (.ics)</button>
    </div>
    {#if done}<p class="ok" role="status">{done}</p>{/if}
  </div>
</details>

<style>
  .ie { margin-top: var(--space-3); }
  .ie summary { cursor: pointer; font-weight: 600; }
  .inner { margin-top: var(--space-3); }
  .sub { margin: 0 0 var(--space-1); }
  .file { display: inline-flex; align-items: center; cursor: pointer; border: 1px solid var(--border); border-radius: 999px; padding: 8px 14px; font-weight: 600; font-size: var(--text-sm); margin: 0; }
  .file input { position: absolute; width: 1px; height: 1px; opacity: 0; }
  .preview { background: var(--surface-2); border-radius: var(--radius-sm); padding: var(--space-3); display: grid; gap: var(--space-2); }
  .preview p, .preview ul { margin: 0; }
  .preview select { width: auto; }
  .check { display: flex; gap: var(--space-2); align-items: center; font-weight: 500; margin: 0; }
  .error { color: var(--danger); }
  .ok { color: var(--primary); font-weight: 600; }
</style>
