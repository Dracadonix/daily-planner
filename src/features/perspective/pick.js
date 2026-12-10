// Pure logic for choosing which Perspective messages to show. No storage here,
// so it is easy to test with a fixed clock and a fixed random number source.

const DAY = 24 * 60 * 60 * 1000;

/**
 * One message per category, avoiding anything seen in the last `recentDays`.
 * If every message in a category was seen recently, the least recently seen one is used.
 * log: { [messageId]: { seenAt: ISO string, favorite: bool } }
 */
export function pickSet(messages, categories, log, { now = new Date(), recentDays = 21, rng = Math.random } = {}) {
  const cutoff = now.getTime() - recentDays * DAY;
  const seenAt = (m) => (log[m.id]?.seenAt ? Date.parse(log[m.id].seenAt) : 0);
  const set = [];
  for (const cat of categories) {
    const inCat = messages.filter((m) => m.category === cat.id);
    if (!inCat.length) continue;
    const fresh = inCat.filter((m) => seenAt(m) < cutoff);
    if (fresh.length) {
      set.push(fresh[Math.floor(rng() * fresh.length)]);
    } else {
      set.push([...inCat].sort((a, b) => seenAt(a) - seenAt(b))[0]);
    }
  }
  return set;
}
