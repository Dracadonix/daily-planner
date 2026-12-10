import { describe, it, expect, beforeEach } from 'vitest';
import { buildBackup, validateBackup, readBackupText, restoreBackup, undoLastRestore, listSnapshots } from '../../src/backup/backup.js';
import { create, list, update } from '../../src/data/repo.js';
import { deleteDatabase, SCHEMA_VERSION } from '../../src/data/db.js';
import { loadPrefs, savePrefs, DEFAULT_PREFS } from '../../src/data/prefsStorage.js';
import { markSeen, setFavorite, loadLog } from '../../src/features/perspective/log.js';

beforeEach(async () => {
  await deleteDatabase();
  savePrefs(structuredClone(DEFAULT_PREFS));
});

async function seed() {
  await create('captures', { text: 'buy milk', area: 'home' });
  await create('tasks', { title: 'send report', area: 'work', dueDate: '2026-12-10' });
  await create('events', { title: 'Dinner', start: '2026-12-10T19:00:00', area: 'shared' });
  await markSeen(['enc-01']);
  await setFavorite('enc-01', true);
  savePrefs({ ...loadPrefs(), name: 'Sam', theme: 'dark' });
}

const snapshotAll = async () => ({
  captures: await list('captures', { includeDeleted: true }),
  tasks: await list('tasks', { includeDeleted: true }),
  events: await list('events', { includeDeleted: true }),
  log: await loadLog(),
  prefs: loadPrefs(),
});

describe('backup and restore', () => {
  it('export then restore (replace) gives back identical data', async () => {
    await seed();
    const before = await snapshotAll();
    const file = JSON.parse(JSON.stringify(await buildBackup()));
    await deleteDatabase();
    savePrefs(structuredClone(DEFAULT_PREFS));
    const r = await restoreBackup(file, 'replace');
    expect(r.ok).toBe(true);
    expect(await snapshotAll()).toEqual(before);
  });

  it('backup carries version, counts and checksum', async () => {
    await seed();
    const b = await buildBackup();
    expect(b).toMatchObject({ app: 'daily-planner', schemaVersion: SCHEMA_VERSION });
    expect(b.counts).toMatchObject({ captures: 1, tasks: 1, events: 1, perspectiveLog: 1 });
    expect(b.checksum).toMatch(/^[0-9a-f]{64}$/);
  });

  it('rejects files that are not ours, damaged, truncated or from the future', async () => {
    await seed();
    const good = JSON.parse(JSON.stringify(await buildBackup()));
    expect((await validateBackup(good)).ok).toBe(true);
    expect((await validateBackup({ ...good, app: 'something-else' })).ok).toBe(false);
    expect((await validateBackup({ ...good, schemaVersion: SCHEMA_VERSION + 1 })).errors[0]).toMatch(/newer version/);
    const edited = structuredClone(good);
    edited.data.tasks[0].title = 'changed by hand';
    expect((await validateBackup(edited)).errors[0]).toMatch(/checksum/);
    const text = JSON.stringify(good);
    expect((await readBackupText(text.slice(0, text.length / 2))).errors[0]).toMatch(/not readable/);
    expect((await readBackupText('[]')).ok).toBe(false);
    expect((await validateBackup(null)).ok).toBe(false);
  });

  it('a rejected file changes nothing', async () => {
    await seed();
    const before = await snapshotAll();
    const bad = { ...(await buildBackup()), checksum: 'nope' };
    const r = await restoreBackup(bad, 'replace');
    expect(r.ok).toBe(false);
    expect(await snapshotAll()).toEqual(before);
    expect(await listSnapshots()).toHaveLength(0);
  });

  it('merge keeps the newer version of each record and adds missing ones', async () => {
    const t = await create('tasks', { title: 'old title' });
    const file = JSON.parse(JSON.stringify(await buildBackup())); // has "old title"
    await new Promise((r) => setTimeout(r, 5));
    await update('tasks', t.id, { title: 'new title' }); // device is newer
    file.data.captures.push({
      id: 'from-backup', area: 'home', text: 'only in backup', sortedInto: null, links: [],
      createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z', deletedAt: null,
    });
    // re-sign the edited file the same way the app does
    const resigned = await resign(file);
    const r = await restoreBackup(resigned, 'merge');
    expect(r.ok).toBe(true);
    expect((await list('tasks'))[0].title).toBe('new title');
    expect((await list('captures')).map((c) => c.text)).toEqual(['only in backup']);
  });

  it('takes a safety snapshot and can undo a restore', async () => {
    await seed();
    const before = await snapshotAll();
    await deleteDatabase();
    await create('captures', { text: 'something else entirely' });
    const other = JSON.parse(JSON.stringify(await buildBackup()));
    // put the seeded data back, then restore "other" over it and undo
    await deleteDatabase();
    await seed();
    const seeded = await snapshotAll();
    await restoreBackup(other, 'replace');
    expect((await list('captures'))[0].text).toBe('something else entirely');
    expect(await undoLastRestore()).toBe(true);
    const after = await snapshotAll();
    expect(after.captures.map((c) => c.text)).toEqual(seeded.captures.map((c) => c.text));
    expect(after.prefs.name).toBe('Sam');
    expect(before.captures.length).toBe(1);
  });

  it('keeps at most 3 safety snapshots', async () => {
    await seed();
    const file = JSON.parse(JSON.stringify(await buildBackup()));
    for (let i = 0; i < 5; i++) await restoreBackup(file, 'merge');
    expect(await listSnapshots()).toHaveLength(3);
  });
});

// Recompute the checksum after a test edits a file on purpose.
async function resign(file) {
  const bytes = new TextEncoder().encode(JSON.stringify({ data: file.data, prefs: file.prefs }));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return { ...file, checksum: [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('') };
}
