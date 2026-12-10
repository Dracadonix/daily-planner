// Tiny hash router: #/, #/tasks, #/calendar, ... #/alerts, #/more, #/record/<store>/<id>.
// Hash routing works on GitHub Pages with no server configuration.

// Everything you can go to. `bar: true` items also sit in the phone's bottom bar;
// the rest live under "More" on phones and in the sidebar on bigger screens.
export const NAV = [
  { path: '/', label: 'Today', icon: 'sun', bar: true },
  { path: '/tasks', label: 'Tasks', icon: 'tasks', bar: true },
  { path: '/calendar', label: 'Calendar', icon: 'calendar', bar: true },
  { path: '/people', label: 'People', icon: 'people' },
  { path: '/bills', label: 'Bills', icon: 'bill' },
  { path: '/care', label: 'Care', icon: 'heart' },
  { path: '/tools', label: 'Tools', icon: 'tools' },
  { path: '/inbox', label: 'Inbox', icon: 'inbox', bar: true },
  { path: '/perspective', label: 'Perspective', icon: 'leaf' },
  { path: '/settings', label: 'Settings', icon: 'gear' },
];
export const MORE = { path: '/more', label: 'More', icon: 'more' };
const PAGES = [...NAV.map((n) => n.path), '/alerts', '/more', '/reset', '/week', '/lists', '/meals', '/habits', '/templates', '/decide', '/plans', '/whats-new', '/capture', '/year'];
const RECORD = /^\/record\/(tasks|events|people|bills)\/([^/]+)$/;

export function parse(hash) {
  const p = (hash ?? '').replace(/^#/, '') || '/';
  if (PAGES.includes(p)) return { path: p, params: {} };
  const m = p.match(RECORD);
  if (m) return { path: '/record', params: { store: m[1], id: decodeURIComponent(m[2]) } };
  return { path: '/', params: {} };
}

export const route = $state(parse(globalThis.location?.hash));

globalThis.addEventListener?.('hashchange', () => {
  Object.assign(route, parse(location.hash));
  globalThis.scrollTo?.(0, 0);
});

export function go(path) {
  location.hash = path;
}
