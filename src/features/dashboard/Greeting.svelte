<script>
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { pickGreetingQuote } from '../../content/greetings.js';
  import { SEASONS, seasonOf } from '../../data/season.js';
  import { partOfDay } from '../evening/evening.js';

  const now = new Date();
  const part = partOfDay(now, prefs.morningStart, prefs.eveningStart);
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const season = SEASONS[seasonOf(now, prefs.hemisphere)];

  // A different quote every time the app opens (never the same twice in a row).
  const quote = pickGreetingQuote(prefs.lastGreetingId);
  prefs.lastGreetingId = quote.id;
  persist();
</script>

<section aria-label="Greeting">
  <h1>Good {part}{prefs.name ? `, ${prefs.name}` : ''}</h1>
  <p class="muted">{date}{#if prefs.seasonal}<span class="season"><span aria-hidden="true">{season.emoji}</span> {season.label}</span>{/if}</p>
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
  .season { margin-left: var(--space-2); font-size: var(--text-sm); padding: 1px 8px; border-radius: 999px; border: 1px solid var(--season); color: var(--text); background: color-mix(in srgb, var(--season) 12%, transparent); }
</style>
