// Picks the Perspective set once per app open, so moving between screens
// does not reshuffle it. A fresh set comes the next time the app opens.
import { MESSAGES, CATEGORIES } from '../../content/perspective.js';
import { pickSet } from './pick.js';
import { loadLog, markSeen } from './log.js';

let current = null;

export function todaysSet() {
  if (!current) {
    current = (async () => {
      const log = await loadLog();
      const set = pickSet(MESSAGES, CATEGORIES, log);
      await markSeen(set.map((m) => m.id));
      return set;
    })();
  }
  return current;
}
