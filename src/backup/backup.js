// Backup and restore. A backup is one JSON file with every record and preference.
// Restore always validates first and saves a safety snapshot before writing.
import { getDB, SCHEMA_VERSION } from '../data/db.js';
import { RECORD_STORES, validateRecord } from '../data/models.js';
import { loadPrefs, savePrefs, DEFAULT_PREFS } from '../data/prefsStorage.js';
import { emitChange } from '../data/repo.js';
import { newId, nowIso } from '../data/ids.js';
import { clone } from '../data/compat.js';

export const BACKUP_APP = 'daily-planner';
export const APP_VERSION = '1.3.0';
const BACKED_UP_STORES = [...RECORD_STORES, 'perspectiveLog', 'alertState'];
const KEEP_SNAPSHOTS = 3;

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const checksumOf = (data, prefs) => sha256(JSON.stringify({ data, prefs }));

export async function buildBackup() {
  const db = await getDB();
  const data = {};
  for (const s of BACKED_UP_STORES) data[s] = await db.getAll(s);
  const prefs = loadPrefs();
  const counts = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length]));
  return {
    app: BACKUP_APP,
    appVersion: APP_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowIso(),
    counts,
    checksum: await checksumOf(data, prefs),
    data,
    prefs,
  };
}

/** Backup-file migrations: BACKUP_MIGRATIONS[n] turns a version n-1 file into version n. */
const BACKUP_MIGRATIONS = {
  // v2 added people, bills and alertState: older files simply have none.
  2: (f) => ({ ...f, data: { people: [], bills: [], alertState: [], ...f.data } }),
  // v3 added self-care entries.
  3: (f) => ({ ...f, data: { entries: [], ...f.data } }),
  // v4 added the daily tools.
  4: (f) => ({ ...f, data: { templates: [], lists: [], habits: [], meals: [], plans: [], ...f.data } }),
};
function migrateBackup(file) {
  let out = file;
  for (let v = file.schemaVersion + 1; v <= SCHEMA_VERSION; v++) {
    out = BACKUP_MIGRATIONS[v] ? BACKUP_MIGRATIONS[v](out) : out;
    out = { ...out, schemaVersion: v };
  }
  return out;
}

/**
 * Checks a parsed backup file. Never writes anything.
 * Returns { ok, errors, backup (migrated), summary }.
 */
export async function validateBackup(file) {
  const errors = [];
  if (!file || typeof file !== 'object' || Array.isArray(file)) {
    return { ok: false, errors: ['This is not a Daily Planner backup file.'] };
  }
  if (file.app !== BACKUP_APP) return { ok: false, errors: ['This is not a Daily Planner backup file.'] };
  if (!Number.isInteger(file.schemaVersion) || file.schemaVersion < 1) {
    return { ok: false, errors: ['The backup has no valid version number.'] };
  }
  if (file.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, errors: ['This backup was made by a newer version of the app. Update the app, then try again.'] };
  }
  if (!file.data || typeof file.data !== 'object') return { ok: false, errors: ['The backup has no data section.'] };
  if (typeof file.checksum !== 'string' || (await checksumOf(file.data, file.prefs)) !== file.checksum) {
    return { ok: false, errors: ['The backup file is damaged or was edited (checksum does not match).'] };
  }
  const backup = migrateBackup(file);
  for (const [store, records] of Object.entries(backup.data)) {
    if (!BACKED_UP_STORES.includes(store)) {
      errors.push(`Unknown section "${store}".`);
      continue;
    }
    if (!Array.isArray(records)) {
      errors.push(`Section "${store}" is not a list.`);
      continue;
    }
    if (store === 'perspectiveLog') {
      if (records.some((r) => typeof r?.messageId !== 'string')) errors.push('Perspective history has a broken entry.');
      continue;
    }
    if (store === 'alertState') {
      if (records.some((r) => typeof r?.key !== 'string')) errors.push('Alert history has a broken entry.');
      continue;
    }
    records.forEach((r, i) => {
      const e = validateRecord(store, r);
      if (e.length) errors.push(`${store} #${i + 1}: ${e.join(', ')}`);
    });
  }
  if (errors.length) return { ok: false, errors: errors.slice(0, 10) };
  const summary = {
    exportedAt: backup.exportedAt,
    counts: Object.fromEntries(Object.entries(backup.data).map(([k, v]) => [k, v.length])),
  };
  return { ok: true, errors: [], backup, summary };
}

/** Parse text from a chosen file; returns the same shape as validateBackup. */
export async function readBackupText(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['The file is not readable JSON (it may be cut off or damaged).'] };
  }
  return validateBackup(parsed);
}

async function takeSnapshot(reason) {
  const db = await getDB();
  const payload = await buildBackup();
  await db.put('snapshots', { id: newId(), takenAt: nowIso(), reason, payload });
  const all = (await db.getAll('snapshots')).sort((a, b) => b.takenAt.localeCompare(a.takenAt));
  for (const old of all.slice(KEEP_SNAPSHOTS)) await db.delete('snapshots', old.id);
}

export async function listSnapshots() {
  const all = await (await getDB()).getAll('snapshots');
  return all.sort((a, b) => b.takenAt.localeCompare(a.takenAt));
}

async function writeBackup(backup, mode) {
  const db = await getDB();
  const tx = db.transaction(BACKED_UP_STORES, 'readwrite');
  for (const store of BACKED_UP_STORES) {
    const os = tx.objectStore(store);
    const incoming = backup.data[store] ?? [];
    if (mode === 'replace') {
      await os.clear();
      for (const r of incoming) await os.put(r);
    } else {
      for (const r of incoming) {
        const key = store === 'perspectiveLog' ? r.messageId : store === 'alertState' ? r.key : r.id;
        const existing = await os.get(key);
        let newer;
        if (store === 'perspectiveLog') {
          newer = !existing || (r.seenAt ?? '') > (existing.seenAt ?? '') || (r.favorite && !existing.favorite);
        } else if (store === 'alertState') {
          newer = !existing || (r.at ?? '') > (existing.at ?? '');
        } else {
          newer = !existing || r.updatedAt > existing.updatedAt;
        }
        if (newer) await os.put(r);
      }
    }
  }
  await tx.done;
  if (mode === 'replace') savePrefs({ ...clone(DEFAULT_PREFS), ...backup.prefs });
  for (const s of BACKED_UP_STORES) emitChange(s);
}

/**
 * Restore a backup. mode: 'replace' (everything becomes the backup) or
 * 'merge' (records matched by id; the most recently updated one wins).
 */
export async function restoreBackup(file, mode) {
  if (!['replace', 'merge'].includes(mode)) throw new Error('mode must be replace or merge');
  const result = await validateBackup(file);
  if (!result.ok) return result;
  await takeSnapshot(`before-${mode}`);
  await writeBackup(result.backup, mode);
  return result;
}

/** Put things back exactly as they were before the most recent restore. */
export async function undoLastRestore() {
  const [latest] = (await listSnapshots()).filter((s) => s.reason.startsWith('before-'));
  if (!latest) return false;
  await writeBackup(latest.payload, 'replace');
  await (await getDB()).delete('snapshots', latest.id);
  return true;
}

export function backupFileName(date = new Date()) {
  return `daily-planner-backup-${date.toISOString().slice(0, 10)}.json`;
}
