<script>
  // Optional: put an event into the phone's own calendar too. Nothing happens
  // unless you tap, and the calendar app still asks you to confirm.
  import { toICS, googleCalendarLink, downloadText, icsFileName } from './ics.js';
  let { event, prompt = false, ondone = null } = $props();
</script>

<div class="atc" class:prompt role={prompt ? 'status' : undefined}>
  {#if prompt}<p><strong>Saved.</strong> Add it to your phone's calendar too?</p>{:else}<p class="small muted">Add to another calendar:</p>{/if}
  <div class="row">
    <button class="small" onclick={() => downloadText(toICS([event]), icsFileName(event.title))}>Apple / Outlook (.ics)</button>
    <a class="btn small" href={googleCalendarLink(event)} target="_blank" rel="noopener noreferrer">Google Calendar</a>
    {#if ondone}<button class="small quiet" onclick={ondone}>{prompt ? 'No thanks' : 'Close'}</button>{/if}
  </div>
  {#if prompt}<p class="small muted">On iPhone the .ics opens Calendar with an "Add" button. Google opens in a new tab with the event filled in.</p>{/if}
</div>

<style>
  .atc { margin-top: var(--space-3); }
  .prompt { background: color-mix(in srgb, var(--primary) 8%, var(--surface)); border: 1px solid var(--border); border-radius: var(--radius); padding: var(--space-3); }
  .atc p { margin: 0 0 var(--space-2); }
  .btn { text-decoration: none; display: inline-flex; align-items: center; min-height: 34px; padding: 4px 12px; }
  .row :global(button) { min-height: 34px; padding: 4px 12px; }
  .quiet { border: 0; background: none; color: var(--muted); }
</style>
