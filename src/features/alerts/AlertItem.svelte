<script>
  // One gentle alert with its actions. Nothing here changes the record itself.
  import { setAlertState } from '../../awareness/alertState.js';
  import { snoozeUntil } from '../../awareness/engine.js';

  let { alert } = $props();
  let snoozing = $state(false);

  const snooze = (choice) => setAlertState(alert, 'snoozed', snoozeUntil(choice));
</script>

<li class="alert">
  <div class="words">
    <p class="title">{alert.title}</p>
    <p class="small muted">{alert.detail}</p>
  </div>
  <div class="row actions">
    {#if alert.record}<a class="btn" href={`#/record/${alert.record.store}/${encodeURIComponent(alert.record.id)}`}>Open</a>{/if}
    {#if snoozing}
      <span class="small muted">Snooze until</span>
      <button onclick={() => snooze('later')}>Later today</button>
      <button onclick={() => snooze('tomorrow')}>Tomorrow</button>
      <button onclick={() => snooze('week')}>Next week</button>
      <button aria-label="Cancel snooze" onclick={() => (snoozing = false)}>✕</button>
    {:else}
      <button onclick={() => (snoozing = true)}>Snooze</button>
      <button onclick={() => setAlertState(alert, 'handled')}>Handled</button>
      <button onclick={() => setAlertState(alert, 'dismissed')}>Dismiss</button>
    {/if}
  </div>
</li>

<style>
  .alert { display: grid; gap: var(--space-2); padding: var(--space-3) 0; border-top: 1px solid var(--border); }
  .title { margin: 0; font-weight: 600; }
  .words p { margin: 0; }
  .actions { gap: var(--space-1); margin-left: calc(-1 * var(--space-2)); }
  .actions :global(button), .actions .btn {
    min-height: 32px; padding: 4px 8px; font-size: 0.8rem; font-weight: 600;
    border: none; background: transparent; color: var(--primary); border-radius: var(--radius-sm);
  }
  .actions :global(button:hover), .actions .btn:hover { background: var(--surface-2); }
  .btn { text-decoration: none; display: inline-flex; align-items: center; }
</style>
