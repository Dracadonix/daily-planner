// Which life area is being shown. Changing it only changes this filter.
import { prefs, setViewOverride } from '../data/prefs.svelte.js';
import { resolveView } from '../data/areas.js';
import { localDate } from '../data/ids.js';

export const viewState = $state({ view: resolveView(prefs, localDate()) });

export function setView(view) {
  viewState.view = view;
  setViewOverride(view);
}
