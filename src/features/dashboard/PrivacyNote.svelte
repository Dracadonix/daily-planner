<script>
  // A short, friendly reminder each time the app opens. Dismissing hides it until next open.
  let open = $state(!sessionStorage.getItem('dp:privacySeen'));
  function close() {
    sessionStorage.setItem('dp:privacySeen', '1');
    open = false;
  }
</script>

{#if open}
  <aside class="privacy small" aria-label="Privacy">
    <span>This app is a personal gift. What you add stays only on this device, unless you export a backup.</span>
    <button class="icon" aria-label="Dismiss privacy note" onclick={close}>✕</button>
  </aside>
{/if}

<style>
  .privacy {
    display: flex; gap: var(--space-2); align-items: center; justify-content: space-between;
    color: var(--muted); border: 1px dashed var(--border); border-radius: var(--radius);
    padding: var(--space-2) var(--space-3);
  }
  .privacy .icon { border: none; background: transparent; min-height: 32px; min-width: 32px; }
</style>
