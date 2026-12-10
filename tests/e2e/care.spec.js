import { test, expect } from '@playwright/test';
import { setup, area } from './helpers.js';

const nav = (page, name) => page.locator('.sidebar').getByRole('link', { name, exact: true }).click();

test('care: mood, wins jar, gratitude and journal are saved and survive a reload', async ({ page }) => {
  await setup(page);
  await nav(page, 'Care');
  await page.getByRole('group', { name: "Today's mood" }).getByRole('button', { name: /Good/ }).click();
  await page.getByLabel('A word for today (optional)').fill('cozy');
  await page.getByRole('button', { name: 'Add', exact: true }).first().click();
  await expect(page.getByText('Today in a word:')).toContainText('cozy');

  await page.getByLabel('A small win').fill('Finally fixed the door');
  await page.locator('section', { hasText: 'Wins Jar' }).getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText('1 win in the jar. Shake it.')).toBeVisible();
  await page.getByRole('button', { name: 'Shake the jar' }).click();
  await expect(page.locator('.win')).toHaveText('"Finally fixed the door"');

  await page.getByLabel("Something you're thankful for today").fill('Warm tea');
  await page.locator('section', { hasText: 'One good thing' }).getByRole('button', { name: 'Save' }).click();
  await page.getByLabel('Your answer').fill('The quiet morning.');
  await page.locator('section', { hasText: "Today's prompt" }).getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved. Only on this device.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('group', { name: "Today's mood" }).getByRole('button', { name: /Good/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Warm tea')).toBeVisible();
  await expect(page.getByText('The quiet morning.')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Moods this week' }).getByRole('listitem').last()).toHaveAccessibleName(/Good/);
  // Self-care entries are shared, so they show in every area view.
  await area(page, 'Work');
  await expect(page.getByText('Warm tea')).toBeVisible();
});

test('focus timer counts down, shows in the header, pauses and resets', async ({ page }) => {
  await setup(page);
  await nav(page, 'Care');
  await page.getByLabel('Focus length (minutes)').fill('1');
  await page.getByRole('button', { name: 'Start focus' }).click();
  const chip = page.getByRole('link', { name: /Focus timer:/ });
  await expect(chip).toBeVisible();
  await expect(page.getByRole('timer')).toHaveAccessibleName(/Focus: 0:5\d left/);
  await nav(page, 'Today');
  await expect(chip).toBeVisible(); // stays visible on other screens
  await chip.click();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(chip).toBeHidden();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByRole('button', { name: 'Start focus' })).toBeVisible();
});

test('nudges: one card at a time on Today, and Settings can turn them off', async ({ page }) => {
  // Pin the clock to 10:05 so a mindful moment is due.
  await setup(page, 'Sam', { time: new Date('2026-12-10T10:05:00') });
  const card = page.getByRole('region', { name: 'Self-care' });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('A mindful moment');
  await card.getByRole('button', { name: 'Breathe with me' }).click();
  await expect(card.getByText('Breathe in as the circle grows')).toBeVisible();
  await card.getByRole('button', { name: 'Done' }).click();
  await expect(card).toHaveCount(0);
  // Ten minutes later: still inside the gap, so nothing new.
  await page.clock.fastForward('10:00');
  await page.reload();
  await expect(card).toHaveCount(0);
  // Forty minutes later a body nudge may show; turning nudges off hides it.
  await page.clock.fastForward('30:00');
  await page.reload();
  await expect(card).toHaveCount(1);
  await nav(page, 'Settings');
  await page.getByLabel('Body nudges').uncheck();
  await nav(page, 'Today');
  await expect(card).toHaveCount(0);
});

test('a hard day brings back wins from the jar', async ({ page }) => {
  await setup(page);
  await page.evaluate(async () => {
    const db = await new Promise((res) => { const r = indexedDB.open('daily-planner'); r.onsuccess = () => res(r.result); });
    const tx = db.transaction('entries', 'readwrite');
    const base = { area: 'shared', links: [], createdAt: '2026-11-01T10:00:00.000Z', updatedAt: '2026-11-01T10:00:00.000Z', deletedAt: null, mood: null, prompt: '' };
    tx.objectStore('entries').put({ ...base, id: 'w1', kind: 'win', date: '2026-11-01', text: 'Got the job' });
    await new Promise((res) => { tx.oncomplete = res; });
  });
  await nav(page, 'Care');
  await page.getByRole('group', { name: "Today's mood" }).getByRole('button', { name: /Rough/ }).click();
  await nav(page, 'Today');
  await expect(page.getByRole('region', { name: 'From your Wins Jar' })).toContainText('Got the job');
});
