import { test, expect } from '@playwright/test';
import { setup, area } from './helpers.js';

const nav = (page, name) => page.locator('.sidebar').getByRole('link', { name, exact: true }).click();
const todayAt = (h, m = 0) => { const d = new Date(); d.setHours(h, m, 0, 0); return d; };

test('end of day: set thoughts down, pick a top three, close the day, see them first tomorrow', async ({ page }) => {
  await setup(page, 'Sam', { time: todayAt(15) });
  await area(page, 'Everything');
  await nav(page, 'Tasks');
  for (const t of ['Pay rent', 'Email Jo', 'Fix bike']) {
    await page.getByLabel('New task').fill(t);
    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.locator('main .item', { hasText: t })).toBeVisible();
  }
  await nav(page, 'End of day');
  await page.getByLabel('Thoughts to set down').fill('Call the dentist\nBuy oat milk');
  await page.getByRole('button', { name: 'Save to inbox' }).click();
  await expect(page.getByText('Saved 2 to your inbox.')).toBeVisible();

  await page.getByRole('button', { name: 'Move to Later: Fix bike' }).click();
  await page.getByRole('button', { name: 'Done: Email Jo' }).click();
  await page.getByRole('checkbox', { name: 'Pay rent' }).check();
  await page.getByRole('checkbox', { name: 'Fix bike' }).check();
  await page.getByLabel('Add a priority for tomorrow').fill('Book the venue');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('3 of 3 picked.')).toBeVisible();
  await page.getByRole('button', { name: 'Close the day' }).click();
  await expect(page.getByText('Day closed.')).toBeVisible();

  // Closing the day turns on evening mode even at 3pm.
  await nav(page, 'Today');
  await expect(page.getByRole('heading', { name: 'Your evening' })).toBeVisible();
  await expect(page.getByText('✓ Done for today')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Today' })).toBeHidden();
  await page.getByText('✓ Done for today').click();
  await expect(page.getByRole('region', { name: 'Today' })).toBeVisible();

  // Next morning: the day is back, top three first.
  await page.clock.setSystemTime(new Date(todayAt(8).getTime() + 86400000));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your evening' })).toBeHidden();
  const today = page.getByRole('region', { name: 'Today' });
  await expect(today.getByRole('heading', { name: 'Your top three' })).toBeVisible();
  await expect(today.locator('ol.top li')).toHaveText(['Pay rent', 'Fix bike', 'Book the venue']);
});

test('evening mode arrives at the evening time and ideas can be swapped', async ({ page }) => {
  await setup(page, 'Sam', { time: todayAt(17, 30) });
  const eve = page.getByRole('region', { name: 'Your evening' });
  await expect(eve).toBeVisible();
  const first = await eve.locator('.idea').first().textContent();
  await eve.getByRole('button', { name: 'Another idea: Cheap and cozy' }).click();
  await expect(eve.locator('.idea').first()).not.toHaveText(first);
  // A later evening time in Settings puts the day back.
  await nav(page, 'Settings');
  await page.getByLabel('Evening starts at').fill('20:00');
  await page.getByLabel('Evening starts at').blur();
  await nav(page, 'Today');
  await expect(eve).toBeHidden();
});

test('weekly review shows on Sunday and can be finished', async ({ page }) => {
  const sunday = todayAt(10);
  sunday.setDate(sunday.getDate() + ((7 - sunday.getDay()) % 7));
  await setup(page, 'Sam', { time: sunday });
  const card = page.getByRole('region', { name: 'Weekly review' });
  await expect(card).toBeVisible();
  await card.getByRole('link', { name: 'Look back at the week' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your week' })).toBeVisible();
  await page.getByLabel('What went well this week?').fill('Slept better');
  await page.getByRole('button', { name: 'Finish the review' }).click();
  await expect(page.getByText('Week reviewed.')).toBeVisible();
  await nav(page, 'Today');
  await expect(card).toBeHidden();
});
