<script>
  // Phones: everything that doesn't fit in the bottom bar.
  import { NAV } from '../../app/router.svelte.js';
  import Icon from '../../components/Icon.svelte';
  const items = [
    ...NAV.filter((n) => !n.bar),
    { path: '/reset', label: 'End of day', icon: 'check' },
    { path: '/week', label: 'Your week', icon: 'calendar' },
    { path: '/year', label: 'Your year', icon: 'spark' },
    { path: '/alerts', label: 'Heads-ups', icon: 'bell' },
    { path: '/whats-new', label: "What's new", icon: 'spark' },
  ];
  const NOTES = {
    '/people': 'Birthdays, gift ideas, checking in',
    '/bills': 'Due dates and renewals',
    '/care': 'Mood, Wins Jar, journal, focus timer',
    '/tools': 'Lists, meals, habits, templates, decide, plans',
    '/perspective': 'Favourites, history, categories',
    '/settings': 'Your name, areas, backup, weather',
    '/alerts': 'Everything the app has noticed',
    '/reset': 'Close the day and pick tomorrow\'s top three',
    '/week': 'A look back and a look ahead',
    '/year': 'A cozy recap of your year',
    '/whats-new': 'Patch notes for each version',
  };
</script>

<h1>More</h1>
<ul class="list">
  {#each items as it}
    <li>
      <a class="card item" href={'#' + it.path}>
        <Icon name={it.icon} />
        <span><strong>{it.label}</strong><br /><span class="small muted">{NOTES[it.path] ?? ''}</span></span>
      </a>
    </li>
  {/each}
</ul>

<style>
  .list { list-style: none; padding: 0; margin: var(--space-3) 0 0; display: grid; gap: var(--space-2); }
  .item { display: flex; gap: var(--space-3); align-items: center; color: var(--text); text-decoration: none; padding: var(--space-3); }
  .item:hover { border-color: var(--area, var(--primary)); }
</style>
