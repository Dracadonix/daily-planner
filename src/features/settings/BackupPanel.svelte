<script>
  import { onMount } from 'svelte';
  import { buildBackup, readBackupText, restoreBackup, undoLastRestore, backupFileName, listSnapshots } from '../../backup/backup.js';
  import { loadPrefs } from '../../data/prefsStorage.js';
  import { prefs, persist, setPrefs } from '../../data/prefs.svelte.js';

  let checked = $state.raw(null); // result of validating a chosen file (raw: stored as-is in IndexedDB)
  let mode = $state('merge');
  let confirmText = $state('');
  let message = $state('');
  let undoFrom = $state(null); // time of the most recent restore that can be undone
  let fileInput;

  async function refreshUndo() {
    const [latest] = (await listSnapshots()).filter((x) => x.reason.startsWith('before-'));
    undoFrom = latest?.takenAt ?? null;
  }
  onMount(refreshUndo);
  async function exportNow() {
    const backup = await buildBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = backupFileName();
    a.click();
    URL.revokeObjectURL(a.href);
    prefs.lastBackupAt = new Date().toISOString();
    persist();
    message = 'Backup saved. Keep it somewhere safe, like Files or iCloud Drive.';
  }

  async function chooseFile(e) {
    const file = e.currentTarget.files?.[0];
    if (!file) return;
    checked = await readBackupText(await file.text());
    confirmText = '';
    message = '';
  }

  async function restoreNow() {
    const result = await restoreBackup(checked.backup, mode);
    if (!result.ok) {
      checked = result;
      return;
    }
    setPrefs(loadPrefs());
    checked = null;
    await refreshUndo();
    if (fileInput) fileInput.value = '';
    message = mode === 'replace' ? 'Restored. Everything now matches the backup.' : 'Merged. Newer versions of each item were kept.';
  }

  async function undo() {
    await undoLastRestore();
    setPrefs(loadPrefs());
    await refreshUndo();
    message = 'Undone. Your data is back to how it was before the restore.';
  }

  const total = (counts) => Object.values(counts).reduce((a, b) => a + b, 0);
</script>

<section class="card stack" aria-labelledby="backup-h">
  <h2 id="backup-h">Backup and restore</h2>
  <p class="small muted">
    Your data lives only on this device. A backup is a single file you can keep anywhere.
    {#if prefs.lastBackupAt}Last backup: {new Date(prefs.lastBackupAt).toLocaleDateString()}.{:else}You have not made a backup yet.{/if}
  </p>
  <div><button class="primary" onclick={exportNow}>Export a backup</button></div>

  <div>
    <label for="restore-file">Restore from a backup file</label>
    <input id="restore-file" type="file" accept="application/json,.json" bind:this={fileInput} onchange={chooseFile} />
  </div>

  {#if checked && !checked.ok}
    <div class="problem" role="alert">
      <strong>This file can't be restored.</strong> Nothing was changed.
      <ul>{#each checked.errors as err}<li>{err}</li>{/each}</ul>
    </div>
  {/if}

  {#if checked?.ok}
    <div class="preview stack">
      <p>
        Backup from <strong>{new Date(checked.summary.exportedAt).toLocaleString()}</strong>,
        with {total(checked.summary.counts)} items
        ({checked.summary.counts.captures ?? 0} notes, {checked.summary.counts.tasks ?? 0} tasks,
        {checked.summary.counts.events ?? 0} events).
      </p>
      <fieldset>
        <legend class="small"><strong>How should it be restored?</strong></legend>
        <label class="radio"><input type="radio" bind:group={mode} value="merge" />
          Merge: add what's missing and keep the newest version of each item</label>
        <label class="radio"><input type="radio" bind:group={mode} value="replace" />
          Replace everything on this device with the backup</label>
      </fieldset>
      {#if mode === 'replace'}
        <div>
          <label for="confirm">Type REPLACE to confirm</label>
          <input id="confirm" bind:value={confirmText} autocomplete="off" />
        </div>
      {/if}
      <p class="small muted">A safety copy of your current data is saved first, so you can undo.</p>
      <div class="row">
        <button class="primary" disabled={mode === 'replace' && confirmText !== 'REPLACE'} onclick={restoreNow}>Restore</button>
        <button onclick={() => (checked = null)}>Cancel</button>
      </div>
    </div>
  {/if}

  {#if message}<p role="status" class="small">{message}</p>{/if}
  {#if undoFrom}
    <div class="row">
      <button onclick={undo}>Undo restore</button>
      <span class="small muted">Goes back to how things were before the restore on {new Date(undoFrom).toLocaleString()}.</span>
    </div>
  {/if}
</section>

<style>
  .problem { background: var(--accent-soft); border-radius: var(--radius-sm); padding: var(--space-3); }
  .problem ul { margin: var(--space-2) 0 0; padding-left: 1.2em; }
  .preview { background: var(--surface-2); border-radius: var(--radius-sm); padding: var(--space-3); }
  fieldset { border: none; padding: 0; margin: 0; }
  .radio { display: flex; gap: var(--space-2); font-weight: 400; align-items: flex-start; margin-top: var(--space-2); }
  .radio input { margin-top: 5px; }
  input[type='file'] { font: inherit; font-size: var(--text-sm); }
</style>
