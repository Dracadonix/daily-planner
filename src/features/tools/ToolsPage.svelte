<script>
  // Daily tools, all in one place.
  import Icon from '../../components/Icon.svelte';
  const TOOLS = [
    { path: '/lists', icon: 'list', label: 'Lists and notes', note: 'Packing, gifts, movies to watch, places to try' },
    { path: '/meals', icon: 'meal', label: 'Meals and groceries', note: 'Plan the week, build the shopping list' },
    { path: '/habits', icon: 'tasks', label: 'Habits', note: 'A few good habits, kindly tracked' },
    { path: '/templates', icon: 'message', label: 'Message templates', note: 'Thank-yous, running late, a polite no' },
    { path: '/decide', icon: 'dice', label: 'Decide for me', note: 'What should we eat, watch or do?' },
    { path: '/plans', icon: 'people', label: 'Plan with friends', note: "Date, who's coming, who brings what" },
  ];
</script>

<h1>Tools</h1>
<ul class="grid">
  {#each TOOLS as t}
    <li>
      <a class="card tool" href={'#' + t.path}>
        <Icon name={t.icon} />
        <span><strong>{t.label}</strong><br /><span class="small muted">{t.note}</span></span>
      </a>
    </li>
  {/each}
</ul>

<style>
  .grid { list-style: none; padding: 0; margin: var(--space-3) 0 0; display: grid; gap: var(--space-2); }
  @media (min-width: 600px) { .grid { grid-template-columns: 1fr 1fr; } }
  .tool { display: flex; gap: var(--space-3); align-items: center; color: var(--text); text-decoration: none; padding: var(--space-3); height: 100%; }
  .tool:hover { border-color: var(--area, var(--primary)); }
</style>
