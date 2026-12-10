<script>
  import { PINNED_NOTE, LIME_NOTE } from '../../content/pinned.js';
  import Icon from '../../components/Icon.svelte';
  import { prefs } from '../../data/prefs.svelte.js';
  import { isLime } from '../../data/palettes.js';
  const note = $derived(isLime(prefs.name) ? LIME_NOTE : PINNED_NOTE);
</script>

<section class="pinned" aria-label="Pinned note">
  <span class="heart"><Icon name="heart" size={16} /></span>
  <p>"{note.text}"{#if note.from}{" "}<span class="from">-{note.from}</span>{/if}</p>
</section>

<style>
  .pinned {
    display: flex; gap: var(--space-3); align-items: flex-start;
    background: var(--accent-soft); border-radius: var(--radius);
    padding: var(--space-3) var(--space-4);
  }
  .heart { color: var(--accent); padding-top: 3px; }
  .heart :global(path) { fill: currentColor; }
  p { margin: 0; font-family: var(--font-serif); font-size: 1.05rem; }
  .from { font-family: var(--font); font-size: var(--text-sm); color: var(--muted); }
</style>
