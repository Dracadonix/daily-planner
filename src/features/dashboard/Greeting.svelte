<script>
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { pickGreetingQuote } from '../../content/greetings.js';

  const now = new Date();
  const hour = now.getHours();
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  // A different quote every time the app opens (never the same twice in a row).
  const quote = pickGreetingQuote(prefs.lastGreetingId);
  prefs.lastGreetingId = quote.id;
  persist();
</script>

<section aria-label="Greeting">
  <h1>Good {part}{prefs.name ? `, ${prefs.name}` : ''}</h1>
  <p class="muted">{date}</p>
  <blockquote>
    <p>"{quote.text}"</p>
    <cite class="small">{quote.source}</cite>
  </blockquote>
</section>

<style>
  h1 { font-family: var(--font-serif); font-weight: 500; font-size: 1.75rem; margin: var(--space-2) 0 0; }
  blockquote { margin: var(--space-3) 0 0; padding-left: var(--space-3); border-left: 3px solid var(--primary-soft); }
  blockquote p { margin: 0; color: var(--muted); font-size: 0.95rem; }
  cite { color: var(--muted); }
</style>
