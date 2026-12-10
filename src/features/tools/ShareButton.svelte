<script>
  import { shareText, SHARE_MESSAGES } from '../../lib/share.js';
  let { text, title = '', label = 'Share as text' } = $props();
  let msg = $state('');
  async function go() {
    msg = SHARE_MESSAGES[await shareText(typeof text === 'function' ? text() : text, title)];
    if (msg) setTimeout(() => (msg = ''), 3000);
  }
</script>

<button class="small" onclick={go}>{label}</button>
{#if msg}<span class="small muted" role="status">{msg}</span>{/if}
