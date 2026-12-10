<script>
  import { prefs } from '../data/prefs.svelte.js';
  import { applyTheme, paletteFor } from './theme.js';
  import Setup from './Setup.svelte';
  import Shell from './Shell.svelte';

  $effect(() => {
    const apply = () => applyTheme(prefs.theme, paletteFor(prefs), { eveningStart: prefs.eveningStart, morningStart: prefs.morningStart });
    apply();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    // "Dark in the evening" switches on its own when the evening starts and the morning comes.
    const timer = setInterval(apply, 60000);
    return () => { mq.removeEventListener('change', apply); clearInterval(timer); };
  });
</script>

{#if prefs.setupDone}
  <Shell />
{:else}
  <Setup />
{/if}
