// Remembers which messages were seen and which are favourites (IndexedDB store "perspectiveLog").
import { getDB } from '../../data/db.js';
import { emitChange } from '../../data/repo.js';
import { nowIso } from '../../data/ids.js';

export async function loadLog() {
  const rows = await (await getDB()).getAll('perspectiveLog');
  return Object.fromEntries(rows.map((r) => [r.messageId, r]));
}

export async function markSeen(messageIds) {
  const db = await getDB();
  const tx = db.transaction('perspectiveLog', 'readwrite');
  const when = nowIso();
  for (const id of messageIds) {
    const cur = (await tx.store.get(id)) ?? { messageId: id, favorite: false, seenCount: 0 };
    await tx.store.put({ ...cur, seenAt: when, seenCount: (cur.seenCount ?? 0) + 1 });
  }
  await tx.done;
  emitChange('perspectiveLog');
}

export async function setFavorite(messageId, favorite) {
  const db = await getDB();
  const cur = (await db.get('perspectiveLog', messageId)) ?? { messageId, seenAt: null, seenCount: 0 };
  await db.put('perspectiveLog', { ...cur, favorite });
  emitChange('perspectiveLog');
}
