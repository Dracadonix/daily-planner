<script>
  import { prefs } from '../data/prefs.svelte.js';
  import { applyTheme } from './theme.js';
  import Setup from './Setup.svelte';
  import Shell from './Shell.svelte';

  $effect(() => {
    applyTheme(prefs.theme);
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme(prefs.theme);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  });
</script>

{#if prefs.setupDone}
  <Shell />
{:else}
  <Setup />
{/if}
