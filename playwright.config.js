import { defineConfig, devices } from '@playwright/test';

// Browser tests run against the real production build (vite build + preview),
// so the offline service worker is tested too.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:4173/',
    ...devices['Desktop Chrome'],
    // Optional: point at an already-installed Chromium (CHROMIUM_PATH=/path/to/chrome).
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
