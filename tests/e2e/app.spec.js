import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { setup, capture, area } from './helpers.js';

test('first run asks for a name, then shows the dashboard in order', async ({ page }) => {
  await setup(page, 'Robin');
  const main = page.locator('main');
  await expect(main.getByLabel('Pinned note')).toHaveText('"hey, welcome in, hope this helps -lime"');
  await expect(main.getByRole('heading', { level: 1 })).toContainText('Robin');
  await expect(main.locator('blockquote cite')).not.toBeEmpty();
  await expect(main.getByRole('complementary', { name: 'Privacy' })).toContainText('stays only on this device');
  // Pinned note comes first, before the greeting.
  const pinnedBox = await main.getByLabel('Pinned note').boundingBox();
  const greetBox = await main.getByLabel('Greeting').boundingBox();
  expect(pinnedBox.y).toBeLessThan(greetBox.y);
});

test('quick capture is saved and survives a reload', async ({ page }) => {
  await setup(page);
  await capture(page, 'Book a haircut');
  await page.reload();
  await expect(page.getByText('1 note waiting in your inbox')).toBeVisible();
  await page.getByRole('link', { name: '1 note waiting in your inbox' }).click();
  await expect(page.getByText('Book a haircut')).toBeVisible();
});

test('area views only filter: nothing is moved or lost', async ({ page }) => {
  await setup(page);
  await area(page, 'Work');
  await capture(page, 'Work note');
  await area(page, 'Home');
  await capture(page, 'Home note');
  await page.goto('./#/inbox');
  await area(page, 'Work');
  await expect(page.getByText('Work note')).toBeVisible();
  await expect(page.getByText('Home note')).toHaveCount(0);
  // Move the home note to Shared: now it shows in every view.
  await area(page, 'Home');
  await page.getByRole('combobox', { name: 'Move to area' }).selectOption('shared');
  await area(page, 'Work');
  await expect(page.getByText('Home note')).toBeVisible();
  await area(page, 'Everything');
  await expect(page.locator('.item')).toHaveCount(2);
  await page.reload();
  await area(page, 'Everything');
  await expect(page.locator('.item')).toHaveCount(2);
});

test('perspective carousel shows one message per category and saves favourites', async ({ page }) => {
  await setup(page);
  const carousel = page.getByLabel('A little perspective');
  await expect(carousel.getByRole('group', { name: 'Choose message' }).getByRole('button')).toHaveCount(8);
  const first = await carousel.locator('.text').textContent();
  await carousel.getByRole('button', { name: 'Next message' }).click();
  await expect(carousel.locator('.text')).not.toHaveText(first);
  await carousel.getByRole('button', { name: 'Save to favorites' }).click();
  const fav = await carousel.locator('.text').textContent();
  await page.goto('./#/perspective');
  await page.getByRole('button', { name: 'Favorites', exact: true }).click();
  await expect(page.locator('.list .text')).toHaveText([fav]);
});

test('phone layout uses a bottom bar; desktop uses a fixed sidebar', async ({ page }) => {
  await setup(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.bottombar')).toBeVisible();
  await expect(page.locator('.sidebar')).toBeHidden();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('.bottombar')).toBeHidden();
  await expect(page.locator('.sidebar')).toBeVisible();
  await page.goto('./#/perspective');
  await page.mouse.wheel(0, 3000);
  await page.waitForTimeout(200);
  const top = await page.locator('.sidebar').evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('works offline after the first visit', async ({ page, context }) => {
  await setup(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // let the service worker take control
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel('Pinned note')).toBeVisible();
  await capture(page, 'Written offline');
  await page.goto('./#/inbox');
  await expect(page.getByText('Written offline')).toBeVisible();
  await context.setOffline(false);
});

test('backup export, rejected file, replace restore and undo', async ({ page }, info) => {
  await setup(page);
  await capture(page, 'Keep me');
  await page.goto('./#/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export a backup' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^daily-planner-backup-\d{4}-\d{2}-\d{2}\.json$/);
  const path = info.outputPath('backup.json');
  await file.saveAs(path);
  const json = JSON.parse(await readFile(path, 'utf8'));
  expect(json.counts.captures).toBe(1);

  // A damaged file is rejected and nothing changes.
  await page.getByLabel('Restore from a backup file').setInputFiles({
    name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"daily-planner"'),
  });
  await expect(page.getByRole('alert')).toContainText("can't be restored");

  // Add something new, then restore the backup with Replace: the new item goes away.
  await page.goto('./#/');
  await capture(page, 'Added after backup');
  await page.goto('./#/settings');
  await page.getByLabel('Restore from a backup file').setInputFiles(path);
  await expect(page.getByText(/with \d+ items/)).toBeVisible();
  await page.getByLabel('Replace everything on this device with the backup').check();
  const restore = page.getByRole('button', { name: 'Restore', exact: true });
  await expect(restore).toBeDisabled();
  await page.getByLabel('Type REPLACE to confirm').fill('REPLACE');
  await restore.click();
  await expect(page.getByText('Restored. Everything now matches the backup.')).toBeVisible();
  await page.goto('./#/inbox');
  await expect(page.getByText('Keep me')).toBeVisible();
  await expect(page.getByText('Added after backup')).toHaveCount(0);

  // Undo brings the newer item back.
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Undo restore' }).click();
  await page.goto('./#/inbox');
  await expect(page.getByText('Added after backup')).toBeVisible();
});

test('dark mode can be chosen and is remembered', async ({ page }) => {
  await setup(page);
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Dark', exact: true }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('each area view has its own visual tint', async ({ page }) => {
  await setup(page);
  const bg = () => page.locator('.layout').evaluate((el) => getComputedStyle(el).backgroundColor);
  await area(page, 'Everything');
  const everything = await bg();
  await area(page, 'Home');
  const home = await bg();
  await area(page, 'Work');
  const work = await bg();
  expect(new Set([everything, home, work]).size).toBe(3);
  await expect(page.locator('.layout')).toHaveAttribute('data-area', 'work');
});
