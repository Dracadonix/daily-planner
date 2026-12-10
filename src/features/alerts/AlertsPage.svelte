<script>
  import { awareness } from '../../awareness/awareness.svelte.js';
  import { alertsForView } from '../../awareness/engine.js';
  import { clearAlertState } from '../../awareness/alertState.js';
  import { viewState } from '../../app/view.svelte.js';
  import AlertSections from './AlertSections.svelte';

  const visible = $derived(alertsForView(awareness.visible, viewState.view));
  const hiddenNow = $derived.by(() => {
    const shownKeys = new Set(awareness.visible.map((a) => a.key));
    return alertsForView(awareness.all, viewState.view).filter((a) => !shownKeys.has(a.key));
  });
  const label = { dismissed: 'Dismissed', handled: 'Handled', snoozed: 'Snoozed' };
</script>

<h1>Heads-ups</h1>
<p class="muted">Things worth a look. Nothing here changes your plans; that's always your call.</p>

<section class="card">
  {#if awareness.ready && !visible.length}
    <p class="muted">All quiet. Nothing needs you right now.</p>
  {/if}
  <AlertSections alerts={visible} />
</section>

{#if hiddenNow.length}
  <section class="card hidden-list">
    <h2>Set aside</h2>
    <ul>
      {#each hiddenNow as a (a.key)}
        <li class="row">
          <span>{a.title} <span class="small muted">· {label[awareness.states[a.key]?.status]}</span></span>
          <button onclick={() => clearAlertState(a.key)}>Bring back</button>
        </li>
      {/each}
    </ul>
  </section>
{/if}

<style>
  .card { margin-top: var(--space-4); }
  .hidden-list ul { list-style: none; padding: 0; margin: 0; display: grid; gap: var(--space-2); }
  .hidden-list li { justify-content: space-between; }
</style>
