import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { setup, area } from './helpers.js';

const ICS = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Test//EN',
  'BEGIN:VEVENT', 'UID:one@test', 'DTSTART:20991212T180000Z', 'DTEND:20991212T190000Z', 'SUMMARY:Dinner with Jo', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:two@test', 'DTSTART;VALUE=DATE:20991224', 'SUMMARY:Holiday party', 'END:VEVENT',
  'BEGIN:VEVENT', 'UID:old@test', 'DTSTART:20200101T100000Z', 'SUMMARY:Long ago', 'END:VEVENT',
  'END:VCALENDAR',
].join('\r\n');
const file = { name: 'calendar.ics', mimeType: 'text/calendar', buffer: Buffer.from(ICS) };

test('calendar: import an .ics file, re-import makes no copies, export downloads a file', async ({ page }) => {
  await setup(page);
  await area(page, 'Everything');
  await page.goto('./#/calendar');
  await page.getByText('Import or export a calendar').click();
  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('status').first()).toContainText('2 new, 0 changed, 0 already here, 1 in the past (skipped)');
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByText('Imported 2 new events.')).toBeVisible();

  await page.locator('input[type=file]').setInputFiles(file);
  await expect(page.getByRole('status').first()).toContainText('0 new, 0 changed, 2 already here');
  await expect(page.getByRole('button', { name: 'Import', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Cancel' }).click();

  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export calendar (.ics)' }).click();
  const text = await readFile(await (await dl).path(), 'utf8');
  expect(text).toContain('SUMMARY:Dinner with Jo');
  expect(text).toContain('UID:one@test'); // keeps the original id, so the other calendar won't duplicate it either
});

test('after adding an event, the app offers (never forces) adding it to the phone calendar', async ({ page }) => {
  await setup(page);
  await page.goto('./#/calendar');
  await page.getByRole('button', { name: 'New event' }).click();
  await page.getByLabel('What is it?').fill('Dentist');
  await page.getByLabel('Starts').fill('15:00');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  const prompt = page.getByRole('status').filter({ hasText: "Add it to your phone's calendar too?" });
  await expect(prompt).toBeVisible();
  await expect(prompt.getByRole('link', { name: 'Google Calendar' })).toHaveAttribute('href', /calendar\.google\.com.*text=Dentist/);
  const dl = page.waitForEvent('download');
  await prompt.getByRole('button', { name: 'Apple / Outlook (.ics)' }).click();
  expect((await dl).suggestedFilename()).toBe('Dentist.ics');
  await prompt.getByRole('button', { name: 'No thanks' }).click();
  await expect(prompt).toBeHidden();
});

test("what's new: in the sidebar with v1.2.1, marked New until opened", async ({ page }) => {
  await setup(page);
  const link = page.locator('.sidebar').getByRole('link', { name: /What's new/ });
  await expect(link).toContainText('New v1.2.1');
  await link.click();
  await expect(page.getByRole('heading', { level: 1, name: "What's new" })).toBeVisible();
  await expect(page.getByText('Version 1.2.1')).toBeVisible();
  await expect(link).not.toContainText('New');
  await expect(link).toContainText('v1.2.1');
  // Phones: reachable from More.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.bottombar').getByRole('link', { name: 'More' }).click();
  await expect(page.locator('main').getByRole('link', { name: /What's new/ })).toBeVisible();
});
