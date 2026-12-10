// Applies light/dark mode. 'system' follows the device setting.
export function applyTheme(theme) {
  const dark = theme === 'dark' ||
    (theme === 'system' && globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#1c1a17' : '#f6f1e9');
}
