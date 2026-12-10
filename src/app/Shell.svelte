<script>
  import { NAV, MORE, route } from './router.svelte.js';
  import { viewState, setView } from './view.svelte.js';
  import { VIEWS } from '../data/areas.js';
  import { prefs } from '../data/prefs.svelte.js';
  import Icon from '../components/Icon.svelte';
  import Dashboard from '../features/dashboard/Dashboard.svelte';
  import PerspectivePage from '../features/perspective/PerspectivePage.svelte';
  import Inbox from '../features/inbox/Inbox.svelte';
  import Settings from '../features/settings/Settings.svelte';
  import AlertsPage from '../features/alerts/AlertsPage.svelte';
  import RecordView from '../features/record/RecordView.svelte';
  import TasksPage from '../features/tasks/TasksPage.svelte';
  import CalendarPage from '../features/calendar/CalendarPage.svelte';
  import PeoplePage from '../features/people/PeoplePage.svelte';
  import BillsPage from '../features/bills/BillsPage.svelte';
  import MorePage from '../features/more/MorePage.svelte';
  import CarePage from '../features/selfcare/CarePage.svelte';
  import FocusChip from '../features/selfcare/FocusChip.svelte';
  import ResetPage from '../features/evening/ResetPage.svelte';
  import WeekPage from '../features/evening/WeekPage.svelte';
  import ToolsPage from '../features/tools/ToolsPage.svelte';
  import ListsPage from '../features/tools/ListsPage.svelte';
  import MealsPage from '../features/tools/MealsPage.svelte';
  import HabitsPage from '../features/tools/HabitsPage.svelte';
  import TemplatesPage from '../features/tools/TemplatesPage.svelte';
  import DecidePage from '../features/tools/DecidePage.svelte';
  import PlansPage from '../features/tools/PlansPage.svelte';
  import WhatsNew from '../features/more/WhatsNew.svelte';
  import YearPage from '../features/year/YearPage.svelte';
  import Tour from '../features/welcome/Tour.svelte';
  import LimeShower from '../features/welcome/LimeShower.svelte';
  import { isLime } from '../data/palettes.js';
  import { SEASONS, seasonOf } from '../data/season.js';
  import { RELEASES } from '../content/changelog.js';
  import { awareness, startAwareness } from '../awareness/awareness.svelte.js';
  import { alertsForView } from '../awareness/engine.js';

  startAwareness();
  const pages = {
    '/': Dashboard, '/tasks': TasksPage, '/calendar': CalendarPage, '/people': PeoplePage, '/bills': BillsPage, '/care': CarePage,
    '/perspective': PerspectivePage, '/inbox': Inbox, '/settings': Settings, '/alerts': AlertsPage, '/record': RecordView, '/more': MorePage, '/reset': ResetPage, '/week': WeekPage,
    '/tools': ToolsPage, '/lists': ListsPage, '/meals': MealsPage, '/habits': HabitsPage, '/templates': TemplatesPage, '/decide': DecidePage, '/plans': PlansPage, '/whats-new': WhatsNew, '/capture': Dashboard, '/year': YearPage,
  };
  const barItems = [...NAV.filter((n) => n.bar), MORE];
  // On phones, pages not in the bar count as "More", so the bar still shows where you are.
  const barCurrent = (item) => item === MORE
    ? !NAV.some((n) => n.bar && n.path === route.path) && route.path !== '/record' && route.path !== '/alerts'
    : route.path === item.path;
  const alertCount = $derived(alertsForView(awareness.visible, viewState.view).length);
  const Page = $derived(pages[route.path]);
  // Each area gets a gentle tint in its own colour, so you can tell at a glance where you are.
  const areaColor = $derived(viewState.view === 'everything' ? 'var(--primary)' : prefs.areaColors[viewState.view]);
  const tint = $derived(viewState.view === 'everything' ? '0%' : '8%');
  // A gentle seasonal accent (Settings can turn it off).
  const season = $derived(prefs.seasonal ? SEASONS[seasonOf(new Date(), prefs.hemisphere)].color : 'var(--primary)');
</script>

<div class="layout" data-area={viewState.view} style:--area={areaColor} style:--tint={tint} style:--season={season}>
  <nav class="sidebar" aria-label="Main">
    <div class="brand"><span class="seasondot" aria-hidden="true"></span>Daily Planner</div>
    {#each NAV as item}
      <a href={'#' + item.path} class="navlink" aria-current={route.path === item.path ? 'page' : undefined}>
        <Icon name={item.icon} /> {item.label}
      </a>
    {/each}
    <div class="navsep" aria-hidden="true"></div>
    {#each [{ path: '/reset', label: 'End of day', icon: 'check' }, { path: '/week', label: 'Your week', icon: 'calendar' }, { path: '/year', label: 'Your year', icon: 'spark' }] as item}
      <a href={'#' + item.path} class="navlink" aria-current={route.path === item.path ? 'page' : undefined}>
        <Icon name={item.icon} /> {item.label}
      </a>
    {/each}
    <a href="#/whats-new" class="navlink whatsnew" aria-current={route.path === '/whats-new' ? 'page' : undefined}>
      <Icon name="spark" /> What's new
      <span class="ver" class:fresh={prefs.lastSeenVersion !== RELEASES[0].version}>
        {prefs.lastSeenVersion !== RELEASES[0].version ? 'New' : ''} v{RELEASES[0].version}
      </span>
    </a>
  </nav>

  <div class="content">
    <header class="topbar">
      <div class="areas" role="group" aria-label="Show area">
        {#each VIEWS as v}
          <button class="chip" aria-pressed={viewState.view === v.id} onclick={() => setView(v.id)}>
            {#if v.id !== 'everything'}<span class="area-dot" style:background={prefs.areaColors[v.id]}></span>{/if}
            {v.label}
          </button>
        {/each}
      </div>
      <FocusChip />
      <a class="bell" href="#/alerts" aria-label={alertCount ? `${alertCount} heads-ups` : 'No heads-ups'}>
        <Icon name="bell" />
        {#if alertCount}<span class="badge" aria-hidden="true">{alertCount > 9 ? '9+' : alertCount}</span>{/if}
      </a>
    </header>
    <main id="main">
      <Page />
    </main>
  </div>

  <nav class="bottombar" aria-label="Main">
    {#each barItems as item}
      <a href={'#' + item.path} aria-current={barCurrent(item) ? 'page' : undefined}>
        <span class="iconwrap"><Icon name={item.icon} />{#if item === MORE && prefs.lastSeenVersion !== RELEASES[0].version}<span class="newdot" aria-label="New patch notes"></span>{/if}</span>
        <span>{item.label}</span>
      </a>
    {/each}
  </nav>
</div>

{#if !prefs.tourDone}<Tour />{/if}
{#if isLime(prefs.name)}<LimeShower />{/if}

<style>
  .sidebar { display: none; }
  .layout { min-height: 100dvh; background: color-mix(in srgb, var(--area) var(--tint), var(--bg)); transition: background-color 0.3s; }
  .content { min-height: 100dvh; }
  .topbar {
    position: sticky; top: 0; z-index: 5;
    background: color-mix(in srgb, color-mix(in srgb, var(--area) var(--tint), var(--bg)) 92%, transparent);
    backdrop-filter: blur(6px);
    padding: calc(env(safe-area-inset-top) + var(--space-2)) var(--space-4) var(--space-2);
    border-bottom: 3px solid color-mix(in srgb, var(--area) 70%, transparent);
  }
  .topbar { display: flex; align-items: center; gap: var(--space-2); }
  .areas { display: flex; gap: var(--space-2); overflow-x: auto; scrollbar-width: none; flex: 1; min-width: 0; }
  .bell {
    position: relative; flex: none; display: grid; place-items: center; width: 40px; height: 40px;
    border-radius: 50%; color: var(--text); border: 1px solid var(--border); background: var(--surface);
  }
  .badge {
    position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px; padding: 0 4px;
    border-radius: 9px; background: var(--accent); color: var(--surface);
    font-size: 0.7rem; font-weight: 700; display: grid; place-items: center;
  }
  .areas { gap: 6px; }
  .areas .chip[aria-pressed='true'] { background: color-mix(in srgb, var(--area) 22%, var(--surface)); border-color: var(--area); }
  .areas .chip { flex: none; min-height: 36px; padding: 4px 10px; font-weight: 500; }
  main {
    max-width: 760px; margin: 0 auto;
    padding: var(--space-4) var(--space-4) calc(var(--bottombar-h) + env(safe-area-inset-bottom) + var(--space-5));
  }

  .bottombar {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 10;
    display: grid; grid-template-columns: repeat(5, 1fr);
    background: var(--surface);
    border-top: 1px solid var(--border);
    padding-bottom: env(safe-area-inset-bottom);
    height: calc(var(--bottombar-h) + env(safe-area-inset-bottom));
  }
  .bottombar a {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
    color: var(--muted); text-decoration: none; font-size: 0.75rem;
  }
  .iconwrap { position: relative; display: inline-flex; }
  .newdot { position: absolute; top: -2px; right: -4px; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
  .bottombar a[aria-current='page'] { color: var(--text); font-weight: 600; box-shadow: inset 0 3px 0 var(--area); }

  /* Tablet and desktop: fixed sidebar, content scrolls beside it. */
  @media (min-width: 900px) {
    .bottombar { display: none; }
    .sidebar {
      display: flex; flex-direction: column; gap: var(--space-1);
      position: fixed; top: 0; bottom: 0; left: 0; width: var(--sidebar-w); overflow-y: auto;
      padding: var(--space-5) var(--space-3);
      background: var(--surface); border-right: 1px solid var(--border);
    }
    .whatsnew { margin-top: auto; white-space: nowrap; }
    .ver { margin-left: auto; white-space: nowrap; font-size: 0.72rem; font-weight: 600; color: var(--muted); border: 1px solid var(--border); border-radius: 999px; padding: 1px 7px; }
    .ver.fresh { color: var(--surface); background: var(--accent); border-color: var(--accent); }
    .navsep { border-top: 1px solid var(--border); margin: var(--space-2) var(--space-3); }
    .seasondot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--season); margin-right: 8px; vertical-align: middle; }
    .brand { font-family: var(--font-serif); font-size: 1.25rem; padding: 0 var(--space-3) var(--space-4); }
    .navlink {
      display: flex; align-items: center; gap: var(--space-3);
      padding: 10px var(--space-3); border-radius: var(--radius-sm);
      color: var(--text); text-decoration: none;
    }
    .navlink:hover { background: var(--surface-2); }
    .navlink[aria-current='page'] { background: color-mix(in srgb, var(--area) 16%, var(--surface)); color: var(--text); font-weight: 600; box-shadow: inset 3px 0 0 var(--area); }
    .content { margin-left: var(--sidebar-w); }
    main { padding-bottom: var(--space-6); }
  }
</style>
