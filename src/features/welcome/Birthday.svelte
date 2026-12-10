<script>
  // Birthday mode: on their birthday, a special note and (once) a little confetti.
  import { onMount } from 'svelte';
  import { prefs, persist } from '../../data/prefs.svelte.js';
  import { BIRTHDAY_NOTE } from '../../content/pinned.js';
  import { isBirthday } from './special.js';

  const now = new Date();
  const today = isBirthday(prefs.birthday, now);
  let confetti = $state(false);
  const pieces = Array.from({ length: 36 }, (_, i) => ({
    left: (i * 37) % 100, delay: (i % 9) * 0.12, hue: [12, 40, 140, 200, 330][i % 5], rot: (i * 47) % 360,
  }));
  onMount(() => {
    if (!today || prefs.confettiYear === now.getFullYear()) return;
    prefs.confettiYear = now.getFullYear();
    persist();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    confetti = true;
    setTimeout(() => (confetti = false), 4000);
  });
</script>

{#if today}
  <section class="card bday" aria-label="Happy birthday">
    <p class="big">🎂 Happy birthday{prefs.name ? `, ${prefs.name}` : ''}!</p>
    <p class="note">"{BIRTHDAY_NOTE.text}"{#if BIRTHDAY_NOTE.from}{" "}<span class="from">-{BIRTHDAY_NOTE.from}</span>{/if}</p>
  </section>
{/if}
{#if confetti}
  <div class="confetti" aria-hidden="true">
    {#each pieces as p}<span style:left={`${p.left}%`} style:animation-delay={`${p.delay}s`} style:background={`hsl(${p.hue} 70% 60%)`} style:rotate={`${p.rot}deg`}></span>{/each}
  </div>
{/if}

<style>
  .bday { background: color-mix(in srgb, var(--accent) 12%, var(--surface)); text-align: center; }
  .big { font-family: var(--font-serif); font-size: 1.5rem; margin: 0 0 var(--space-2); }
  .note { font-family: var(--font-serif); margin: 0; }
  .from { font-family: var(--font); font-size: var(--text-sm); color: var(--muted); }
  .confetti { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 50; }
  .confetti span { position: absolute; top: -12px; width: 8px; height: 14px; border-radius: 2px; animation: fall 3.2s ease-in forwards; }
  @keyframes fall { to { transform: translateY(105vh) rotate(540deg); opacity: 0.6; } }
</style>
