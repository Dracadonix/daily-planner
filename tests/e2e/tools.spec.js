import { test, expect } from '@playwright/test';
import { setup, capture, area } from './helpers.js';

const nav = (page, name) => page.locator('.sidebar').getByRole('link', { name, exact: true }).click();
const ymd = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const readStore = (page, store) => page.evaluate(async (s) => {
  const db = await new Promise((res) => { const r = indexedDB.open('daily-planner'); r.onsuccess = () => res(r.result); });
  return new Promise((res) => { const g = db.transaction(s).objectStore(s).getAll(); g.onsuccess = () => res(g.result); });
}, store);

test.beforeEach(async ({ page }) => {
  await setup(page);
  await area(page, 'Everything');
});

test('tasks: add, tick off with undo, and it carries over a reload', async ({ page }) => {
  await nav(page, 'Tasks');
  await page.getByLabel('New task').fill('Water the plants');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByLabel('New task').fill('Reply to Jo');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('main .item')).toHaveCount(2);

  await page.getByRole('button', { name: 'Mark done: Water the plants' }).click();
  await expect(page.getByRole('status')).toContainText('Done: "Water the plants"');
  await expect(page.locator('main .item')).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('main .item')).toHaveCount(2);

  await page.getByRole('button', { name: 'Mark done: Reply to Jo' }).click();
  await expect(page.getByRole('status')).toContainText('Done: "Reply to Jo"');
  await page.reload();
  await expect(page.locator('main .item')).toHaveCount(1);
  await page.getByText('Done this week (1)').click();
  await page.getByRole('button', { name: 'Not done yet' }).click();
  await expect(page.locator('main .item')).toHaveCount(2);
  // Nothing was deleted along the way.
  expect((await readStore(page, 'tasks')).every((t) => !t.deletedAt)).toBe(true);
});

test('tasks: a weekly task moves to next week when ticked, and Waiting/Later tabs filter', async ({ page }) => {
  await nav(page, 'Tasks');
  await page.getByRole('button', { name: /Add with details/ }).click();
  await page.getByLabel('What needs doing?').fill('Take the bins out');
  await page.getByLabel('Due').fill(ymd(0));
  await page.getByLabel('Repeats').selectOption('weekly');
  await page.getByRole('button', { name: 'Add task' }).click();
  await expect(page.locator('main .item')).toContainText('Every week');
  await page.getByRole('button', { name: 'Mark done: Take the bins out' }).click();
  await expect(page.getByRole('status')).toContainText('is next due');
  const [t] = await readStore(page, 'tasks');
  expect(t.dueDate).toBe(ymd(7));
  expect(t.doneAt).toBeNull();

  await page.getByRole('button', { name: /Waiting on someone/ }).click();
  await page.getByLabel('New task').fill('Quote from the plumber');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('main .item')).toHaveCount(1);
  await page.getByRole('button', { name: /^Later/ }).click();
  await expect(page.getByText('Nothing saved for later.')).toBeVisible();
});

test('tasks: opening one lets you edit and remove it, and bring it back', async ({ page }) => {
  await nav(page, 'Tasks');
  await page.getByLabel('New task').fill('Buy stamps');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('link', { name: 'Buy stamps' }).click();
  await page.getByLabel('What needs doing?').fill('Buy stamps and envelopes');
  await page.getByLabel('Priority').selectOption('high');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.getByRole('button', { name: 'Remove this task' }).click();
  await expect(page.getByText('This task was removed.')).toBeVisible();
  await page.getByRole('button', { name: 'Bring it back' }).click();
  await page.getByRole('link', { name: '← Back' }).click();
  await expect(page.locator('main .item.high')).toContainText('Buy stamps and envelopes');
});

test('calendar: add an event, see it on Today, and birthdays from People show up', async ({ page }) => {
  await nav(page, 'Calendar');
  await page.getByRole('button', { name: 'New event' }).click();
  await page.getByLabel('What is it?').fill('Dentist');
  await page.getByLabel('Date').fill(ymd(0));
  await page.getByLabel('Starts').fill('23:30');
  await page.getByLabel('Ends (optional)').fill('23:00');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('before the start');
  await page.getByLabel('Ends (optional)').fill('23:50');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Today' })).toBeVisible();
  await expect(page.locator('main .item', { hasText: 'Dentist' })).toBeVisible();

  await nav(page, 'People');
  await page.getByRole('button', { name: 'Add someone' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Ana');
  const t = new Date();
  t.setDate(t.getDate() + 3);
  await page.getByLabel('Birthday month').selectOption(String(t.getMonth() + 1).padStart(2, '0'));
  await page.getByLabel('Birthday day').fill(String(t.getDate()));
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('main .item')).toContainText('in 3 days');
  await page.getByRole('button', { name: 'Talked today' }).click();
  await expect(page.locator('main .item')).toContainText('Talked today');

  await nav(page, 'Calendar');
  await expect(page.getByText("Ana's birthday")).toBeVisible();
  await nav(page, 'Today');
  await expect(page.getByRole('region', { name: 'Today' }).getByRole('link', { name: 'Dentist' })).toBeVisible();
});

test('bills: add a monthly bill and mark it paid', async ({ page }) => {
  await nav(page, 'Bills');
  await page.getByRole('button', { name: 'Add a bill' }).click();
  await page.getByLabel('Bill or renewal').fill('Phone');
  await page.getByLabel('Due on day of the month').fill(String(new Date().getDate()));
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('main .item')).toContainText('Due today');
  await page.getByRole('button', { name: 'Mark paid' }).click();
  await expect(page.locator('main .item')).not.toContainText('Due today');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('main .item')).toContainText('Due today');
});

test('inbox notes can become tasks', async ({ page }) => {
  await capture(page, 'Call the vet');
  await nav(page, 'Inbox');
  await page.getByRole('button', { name: 'Make a task' }).click();
  await expect(page.getByRole('status')).toContainText("Added \"Call the vet\" to today's tasks");
  await nav(page, 'Tasks');
  await expect(page.locator('main .item')).toContainText('Call the vet');
});

test('phone: bottom bar has More, which reaches every other screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const bar = page.locator('.bottombar');
  await expect(bar.getByRole('link')).toHaveCount(5);
  await bar.getByRole('link', { name: 'More' }).click();
  await page.locator('main').getByRole('link', { name: /People/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'People' })).toBeVisible();
  await expect(bar.getByRole('link', { name: 'More' })).toHaveAttribute('aria-current', 'page');
});
