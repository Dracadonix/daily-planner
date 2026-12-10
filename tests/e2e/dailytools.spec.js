import { test, expect } from '@playwright/test';
import { setup, area } from './helpers.js';

const go = (page, hash) => page.goto(`./#${hash}`);

test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await setup(page);
  await area(page, 'Everything');
});

test('tools hub links to every tool', async ({ page }) => {
  await page.locator('.sidebar').getByRole('link', { name: 'Tools', exact: true }).click();
  for (const name of ['Lists and notes', 'Meals and groceries', 'Habits', 'Message templates', 'Decide for me', 'Plan with friends']) {
    await expect(page.locator('main').getByRole('link', { name: new RegExp(name) })).toBeVisible();
  }
});

test('lists: checklist items tick, persist, and share as text', async ({ page }) => {
  await go(page, '/lists');
  await page.getByLabel('New list or note title').fill('Packing');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  for (const t of ['Socks', 'Charger']) {
    await page.getByLabel('Add to Packing').fill(t);
    await page.getByLabel('Add to Packing').press('Enter');
    await expect(page.getByRole('checkbox', { name: t })).toBeVisible();
  }
  await page.getByRole('checkbox', { name: 'Socks' }).check();
  await expect(page.getByRole('button', { name: /Packing 1 to go/ })).toBeVisible(); // saved
  await page.reload();
  await page.getByRole('button', { name: /Packing/ }).click();
  await expect(page.getByRole('checkbox', { name: 'Socks' })).toBeChecked();
  await page.evaluate(() => { delete navigator.share; Object.defineProperty(navigator, 'share', { value: undefined }); });
  await page.getByRole('button', { name: 'Share as text' }).click();
  await expect(page.getByText('Copied.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Packing\n\n☑ Socks\n☐ Charger');
});

test('meals: ingredients become a grocery list without duplicates', async ({ page }) => {
  await go(page, '/meals');
  await page.getByLabel('Monday meal').fill('Pasta');
  await page.getByLabel('Monday ingredients').fill('pasta, tomatoes, basil');
  await page.getByLabel('Monday ingredients').blur();
  await page.getByLabel('Thursday ingredients').fill('Tomatoes, rice');
  await page.getByLabel('Thursday ingredients').blur();
  await page.getByRole('button', { name: 'Add ingredients to grocery list' }).click();
  await expect(page.getByRole('status')).toContainText('Added 4 items');
  await page.getByRole('button', { name: 'Add ingredients to grocery list' }).click();
  await expect(page.getByRole('status')).toContainText('already on your Groceries list');
  await go(page, '/lists');
  await page.getByRole('button', { name: /Groceries/ }).click();
  await expect(page.locator('.items li')).toHaveCount(4);
});

test('habits: tick today and a past day; it shows a count, not a streak', async ({ page }) => {
  await go(page, '/habits');
  await page.getByLabel('New habit').fill('Read 10 pages');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const days = page.getByRole('group', { name: 'Read 10 pages, last 7 days' }).getByRole('button');
  await days.nth(6).click();
  await days.nth(2).click();
  await expect(page.getByText('2 of the last 7 days.')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/streak/i);
  await page.reload();
  await expect(days.nth(6)).toHaveAttribute('aria-pressed', 'true');
});

test('templates: fill the blanks, copy, and edit a template', async ({ page }) => {
  await go(page, '/templates');
  await page.getByRole('button', { name: 'Running late' }).click();
  await page.getByLabel('name').fill('Jo');
  await page.getByLabel('minutes').fill('10');
  await expect(page.getByLabel('Preview')).toContainText("Hi Jo, so sorry, I'm running about 10 minutes late.");
  await expect(page.getByRole('link', { name: 'Open in Mail' })).toHaveAttribute('href', /^mailto:\?subject=Running/);
  await page.getByRole('button', { name: 'Copy' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Hi Jo');
  await page.getByRole('button', { name: 'Edit template' }).click();
  await page.getByLabel('Message').fill('Hey {name}, {minutes} min late, sorry!');
  await page.getByRole('button', { name: 'Save template' }).click();
  await expect(page.getByLabel('Preview')).toContainText('Hey Jo, 10 min late');
  await page.getByRole('button', { name: 'Restore original' }).click();
  await expect(page.getByLabel('Preview')).toContainText("so sorry, I'm running about");
});

test('decide for me picks from the options, which can be edited', async ({ page }) => {
  await go(page, '/decide');
  await page.getByRole('button', { name: 'What should we eat?' }).click();
  for (const o of ['Pasta', 'Tacos', 'Stir-fry', 'Soup and bread', 'Pizza', 'Curry', 'Breakfast for dinner', 'Salad bowls', 'Leftovers night']) {
    await page.getByRole('button', { name: `Remove option ${o}` }).click();
  }
  await expect(page.locator('.opts li')).toHaveCount(1);
  await page.getByRole('button', { name: 'Pick for me' }).click();
  await expect(page.locator('.result')).toHaveText('Something new from a recipe');
  await page.getByRole('button', { name: 'Go back to the starting options' }).click();
  await expect(page.locator('.opts li')).toHaveCount(10);
});

test('plan with friends: guests and what they bring, shared as text', async ({ page }) => {
  await go(page, '/plans');
  await page.getByLabel('New plan').fill('Games night');
  await page.getByRole('button', { name: 'Start a plan' }).click();
  await page.getByLabel('Where').fill("Sam's place");
  await page.getByLabel('Where').blur();
  await page.getByLabel('Guest name').fill('Jo');
  await page.getByLabel('Bringing (optional)').fill('snacks');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByLabel('Jo is bringing')).toHaveValue('snacks');
  await page.evaluate(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.getByRole('button', { name: 'Share as text' }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain("Where: Sam's place");
  expect(text).toContain('- Jo (bringing snacks)');
});
