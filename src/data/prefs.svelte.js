// Reactive preferences for the UI. Call persist() after changing a field.
import { localDate } from './ids.js';
import { emitChange } from './repo.js';
import { DEFAULT_PREFS, loadPrefs, savePrefs } from './prefsStorage.js';
import { clone } from './compat.js';

export { DEFAULT_PREFS };

/** The live preferences object the screens read and change. */
export const prefs = $state(loadPrefs());

export function persist() {
  savePrefs($state.snapshot(prefs));
  emitChange('prefs');
}

export function setPrefs(next) {
  Object.assign(prefs, { ...clone(DEFAULT_PREFS), ...next });
  persist();
}

export function setViewOverride(view) {
  prefs.viewOverride = { date: localDate(), view };
  persist();
}
