import { test, expect } from '@playwright/test';
import { setup } from './helpers.js';

// The app must work for people anywhere: other languages, time zones, calendars and number systems.
const PLACES = [
  ['de-DE', 'Europe/Berlin'], ['fr-FR', 'Europe/Paris'], ['en-GB', 'Europe/London'],
  ['ja-JP', 'Asia/Tokyo'], ['zh-CN', 'Asia/Shanghai'], ['ko-KR', 'Asia/Seoul'],
  ['hi-IN', 'Asia/Kolkata'], ['ar-SA', 'Asia/Riyadh'], ['fa-IR', 'Asia/Tehran'],
  ['th-TH', 'Asia/Bangkok'], ['he-IL', 'Asia/Jerusalem'], ['ru-RU', 'Europe/Moscow'],
  ['pt-BR', 'America/Sao_Paulo'], ['es-MX', 'America/Mexico_City'], ['en-AU', 'Australia/Sydney'],
  ['en-NZ', 'Pacific/Auckland'], ['tr-TR', 'Europe/Istanbul'], ['en-IN', 'Asia/Kathmandu'],
  ['es-419', 'America/Caracas'], ['am-ET', 'Africa/Addis_Ababa'],
];

for (const [locale, timezoneId] of PLACES) {
  test.describe(`${locale} in ${timezoneId}`, () => {
    test.use({ locale, timezoneId });
    test('first run and every main screen load without errors', async ({ page }) => {
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await setup(page);
      for (const path of ['#/', '#/tasks', '#/calendar', '#/care', '#/alerts', '#/inbox', '#/settings', '#/week', '#/whats-new']) {
        await page.goto(`./${path}`);
        await page.locator('main h1').first().waitFor();
      }
      await page.goto('./#/');
      await expect(page.getByRole('heading', { level: 1, name: /Sam/ })).toBeVisible();
      expect(errors).toEqual([]);
    });
  });
}

test('older browsers without structuredClone or crypto.randomUUID still work', async ({ page }) => {
  await page.addInitScript(() => {
    delete globalThis.structuredClone;
    if (globalThis.crypto) Object.defineProperty(Object.getPrototypeOf(crypto), 'randomUUID', { value: undefined });
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await setup(page);
  await page.getByLabel('Quick capture').fill('Works on old phones');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Saved to your inbox.')).toBeVisible();
  expect(errors).toEqual([]);
});

test('if the app cannot start, a friendly message shows instead of a blank page', async ({ page }) => {
  await page.route(/assets\/index-.*\.js$/, (route) => route.fulfill({ contentType: 'text/javascript', body: 'this is not javascript(' }));
  await page.goto('./');
  await expect(page.getByRole('heading', { name: "Sorry, Daily Planner couldn't start" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.locator('#boot-fail-detail')).toContainText('Code loaded: no');
});

test('a missing picture does not trigger the "couldn\'t start" message', async ({ page }) => {
  await page.route(/apple-touch-icon\.png$/, (route) => route.abort());
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const img = document.createElement('img'); img.src = './nope.png'; img.alt = ''; document.body.append(img);
  }));
  await page.goto('./');
  await page.getByLabel('What should we call you?').waitFor();
  await expect(page.locator('#boot-fail')).toBeHidden();
});

test('the friendly message stays hidden when the app starts normally', async ({ page }) => {
  await setup(page);
  await expect(page.locator('#boot-fail')).toBeHidden();
});
