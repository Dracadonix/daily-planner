// Keeps a list of records up to date on screen: loads it, then reloads
// whenever that store changes. Use inside a component's setup.
import { onMount } from 'svelte';
import { list, onChange } from './repo.js';

export function liveList(store) {
  const state = $state({ items: [], loaded: false });
  async function refresh() {
    state.items = await list(store);
    state.loaded = true;
  }
  onMount(() => {
    refresh();
    return onChange((s) => { if (s === store) refresh(); });
  });
  return state;
}
