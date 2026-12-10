// Remembers what the person did with each alert. This is the ONLY thing the
// awareness feature ever saves.
import { getDB } from '../data/db.js';
import { emitChange } from '../data/repo.js';
import { nowIso } from '../data/ids.js';

export async function loadAlertStates() {
  const rows = await (await getDB()).getAll('alertState');
  return Object.fromEntries(rows.map((r) => [r.key, r]));
}

/** status: 'dismissed' | 'handled' | 'snoozed'. */
export async function setAlertState(alert, status, snoozeUntil = null) {
  await (await getDB()).put('alertState', { key: alert.key, status, fingerprint: alert.fingerprint, snoozeUntil, at: nowIso() });
  emitChange('alertState');
}

export async function clearAlertState(key) {
  await (await getDB()).delete('alertState', key);
  emitChange('alertState');
}
