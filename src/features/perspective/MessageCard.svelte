<script>
  import Icon from '../../components/Icon.svelte';
  import { CATEGORIES } from '../../content/perspective.js';

  let { message, favorite = false, onfavorite } = $props();
  const category = $derived(CATEGORIES.find((c) => c.id === message.category)?.label);
</script>

<article class="message" aria-label={category}>
  <div class="top">
    <span class="category">{category}</span>
    <button class="icon fav" aria-pressed={favorite}
      aria-label={favorite ? 'Remove from favorites' : 'Save to favorites'}
      onclick={() => onfavorite?.(!favorite)}>
      <Icon name="heart" size={20} />
    </button>
  </div>
  {#if message.original}
    <p class="original" lang={message.reading?.includes('Chinese') ? 'zh' : 'ja'}>{message.original}</p>
    <p class="reading small muted">{message.reading}</p>
  {/if}
  <p class="text">{message.text}</p>
  {#if message.source}<p class="source small">{message.source}</p>{/if}
  <p class="note small muted">{message.note}</p>
  {#if message.question}<p class="question small"><strong>Think about today:</strong> {message.question}</p>{/if}
</article>

<style>
  .message { display: flex; flex-direction: column; gap: var(--space-1); }
  .top { display: flex; justify-content: space-between; align-items: center; }
  .category { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.06em; color: var(--primary); font-weight: 700; }
  .fav { border: none; background: transparent; color: var(--muted); }
  .fav[aria-pressed='true'] { color: var(--accent); }
  .fav[aria-pressed='true'] :global(path) { fill: currentColor; }
  .original { font-size: 1.6rem; margin: var(--space-1) 0 0; }
  .text { font-family: var(--font-serif); font-size: 1.2rem; line-height: 1.45; margin: var(--space-2) 0; }
  .source { color: var(--text); font-style: italic; }
  .question { background: var(--primary-soft); border-radius: var(--radius-sm); padding: var(--space-2) var(--space-3); margin-top: var(--space-2); }
</style>
