import { describe, it, expect, beforeEach } from 'vitest';
import { openDB } from 'idb';
import { getDB, closeDB, deleteDatabase, DB_NAME, SCHEMA_VERSION } from '../../src/data/db.js';
import { validateBackup } from '../../src/backup/backup.js';

beforeEach(async () => { await deleteDatabase(); });

describe('database migration', () => {
  it('upgrading from version 1 keeps existing records and adds the new stores', async () => {
    // Build a version-1 database the way Milestone 1 did.
    await getDB(1);
    const db1 = await getDB(1);
    await db1.put('captures', { id: 'c1', text: 'old note', area: 'home' });
    await closeDB();
    const db2 = await getDB();
    expect(db2.version).toBe(SCHEMA_VERSION);
    expect(await db2.get('captures', 'c1')).toMatchObject({ text: 'old note' });
    expect([...db2.objectStoreNames]).toEqual(expect.arrayContaining(['people', 'bills', 'alertState']));
    void openDB; void DB_NAME;
  });

  it('a version-1 backup file still restores (new sections are filled in empty)', async () => {
    const data = { captures: [], tasks: [], events: [], perspectiveLog: [] };
    const prefs = {};
    const bytes = new TextEncoder().encode(JSON.stringify({ data, prefs }));
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const r = await validateBackup({ app: 'daily-planner', schemaVersion: 1, exportedAt: '2026-12-01T00:00:00Z', checksum: hash, data, prefs });
    expect(r.ok).toBe(true);
    expect(r.backup.data.people).toEqual([]);
    expect(r.backup.data.entries).toEqual([]);
    expect(r.backup.schemaVersion).toBe(SCHEMA_VERSION);
  });
});
