import { test, expect } from '@playwright/test';
import { setup } from './helpers.js';

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = (y, m, d, h = 9, min = 0) => new Date(y, m - 1, d, h, min);
const YEAR = new Date().getFullYear();

test('welcome tour: shows after setup, steps through, and can be replayed from Settings', async ({ page }) => {
  await setup(page, 'Sam', { tour: true });
  const tour = page.getByRole('dialog');
  await expect(tour.getByRole('heading', { name: 'Your day at a glance' })).toBeVisible();
  await tour.getByRole('button', { name: 'Next' }).click();
  await expect(tour.getByRole('heading', { name: 'Home, Work and Personal' })).toBeVisible();
  await tour.getByRole('button', { name: 'Back' }).click();
  await tour.getByRole('button', { name: 'Next' }).click();
  await tour.getByRole('button', { name: 'Next' }).click();
  await tour.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /Sam/ })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Show the welcome tour again' }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Your day at a glance' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('birthday mode: set a birthday in Settings and Today celebrates', async ({ page }) => {
  await setup(page);
  const now = new Date(await page.evaluate(() => Date.now()));
  await page.goto('./#/settings');
  await page.getByLabel('Your birthday month').selectOption(String(now.getMonth() + 1).padStart(2, '0'));
  await page.getByLabel('Your birthday day').fill(String(now.getDate()));
  await page.getByLabel('Your birthday day').blur();
  await expect(page.getByText('Saved.')).toBeVisible();
  await page.goto('./#/');
  const card = page.getByRole('region', { name: 'Happy birthday' });
  await expect(card).toContainText('Happy birthday, Sam!');
  await expect(card).toContainText('-lime');
});

test('public holidays: on the calendar, in the bell for tomorrow, and can be turned off', async ({ page }) => {
  await setup(page, 'Sam', { time: at(YEAR, 12, 24) });
  await page.goto('./#/calendar');
  await expect(page.locator('main .item', { hasText: 'Christmas Day' })).toContainText('public holiday');
  await page.goto('./#/alerts');
  await expect(page.locator('main')).toContainText('Christmas Day (public holiday)');

  await page.goto('./#/settings');
  await page.getByLabel('Public holidays on the calendar').selectOption('none');
  await page.goto('./#/calendar');
  await expect(page.locator('main .item', { hasText: 'Christmas Day' })).toHaveCount(0);
});

test('countdowns: an event marked to count down shows on Today', async ({ page }) => {
  await setup(page);
  const now = new Date(await page.evaluate(() => Date.now()));
  const later = new Date(now); later.setDate(later.getDate() + 5);
  await page.goto('./#/calendar');
  await page.getByRole('button', { name: 'New event' }).click();
  await page.getByLabel('What is it?').fill('Beach trip');
  await page.getByLabel('Date').fill(ymd(later));
  await page.getByLabel('All day').check();
  await page.getByLabel('Count down to this on Today').check();
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.locator('main .item', { hasText: 'Beach trip' })).toBeVisible();
  await page.goto('./#/');
  const cd = page.getByRole('region', { name: 'Countdowns' });
  await expect(cd).toContainText('Beach trip');
  await expect(cd).toContainText('5 days');
});

test('bedtime wind-down: shows in the 45 minutes before bedtime and can be hidden', async ({ page }) => {
  await setup(page, 'Sam', { time: at(YEAR, 3, 10, 22, 0) });
  await page.goto('./#/settings');
  await page.getByLabel('Bedtime wind-down reminder').check();
  await page.getByLabel('Bedtime', { exact: true }).fill('22:30');
  await page.getByLabel('Bedtime', { exact: true }).blur();
  await page.goto('./#/');
  const card = page.getByRole('region', { name: 'Bedtime soon' });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Hide' }).click();
  await expect(card).toHaveCount(0);
});

test('seasonal accent shows the season, and the quick-capture shortcut focuses the box', async ({ page }) => {
  await setup(page, 'Sam', { time: at(YEAR, 7, 10) });
  await expect(page.locator('main')).toContainText('Summer');
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Southern hemisphere' }).click();
  await page.goto('./#/');
  await expect(page.locator('main')).toContainText('Winter');

  await page.goto('./#/capture');
  await expect(page.getByLabel('Quick capture')).toBeFocused();
});

test('accessibility basics on the main screens: every control has a name, images have alt text, one h1', async ({ page }) => {
  await setup(page);
  for (const path of ['#/', '#/tasks', '#/calendar', '#/care', '#/settings', '#/alerts', '#/inbox']) {
    await page.goto(`./${path}`);
    await page.locator('main h1').first().waitFor();
    const problems = await page.evaluate(() => {
      const out = [];
      const name = (el) => (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'))?.textContent || el.textContent || el.getAttribute('title') || el.getAttribute('value') || '').trim();
      for (const el of document.querySelectorAll('button, a[href], [role=button]')) if (el.checkVisibility() && !name(el) && !el.querySelector('img[alt]:not([alt=""])')) out.push(`unnamed ${el.tagName} ${el.outerHTML.slice(0, 80)}`);
      for (const el of document.querySelectorAll('input:not([type=hidden]), select, textarea')) {
        if (!el.checkVisibility()) continue;
        const labelled = el.labels?.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title');
        if (!labelled) out.push(`unlabelled ${el.outerHTML.slice(0, 80)}`);
      }
      for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt')) out.push(`img without alt ${img.src}`);
      const h1s = [...document.querySelectorAll('h1')].filter((h) => h.checkVisibility()).length;
      if (h1s !== 1) out.push(`h1 count ${h1s}`);
      if (!document.documentElement.lang) out.push('no lang');
      return out;
    });
    expect(problems, path).toEqual([]);
  }
});

test('first run asks when mornings and evenings start, as simple lists', async ({ page }) => {
  await page.clock.install({ time: at(YEAR, 3, 10, 7, 30) });
  await page.goto('./');
  await page.getByLabel('What should we call you?').fill('Sam');
  await page.getByLabel('When does your morning start?').selectOption('08:00');
  await page.getByLabel('When does your evening start?').selectOption('18:30');
  await page.getByRole('button', { name: "Let's begin" }).click();
  await page.getByRole('button', { name: 'Skip tour' }).click();
  // 7:30 is before this person's morning, so it's still evening.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Good evening, Sam');
  await page.goto('./#/settings');
  await expect(page.getByLabel('Morning starts at')).toHaveValue('08:00');
  await expect(page.getByLabel('Evening starts at')).toHaveValue('18:30');
});

test('colour themes: picking one changes the main colour and is remembered', async ({ page }) => {
  await setup(page);
  const primary = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  expect(await primary()).toBe('#567557');
  await page.goto('./#/settings');
  await page.getByRole('group', { name: 'Colour theme' }).getByRole('button', { name: 'Lavender' }).click();
  expect(await primary()).toBe('#6b5c8f');
  await page.reload();
  await expect(page.getByRole('group', { name: 'Colour theme' }).getByRole('button', { name: 'Lavender' })).toHaveAttribute('aria-pressed', 'true');
  expect(await primary()).toBe('#6b5c8f');
  await expect(page.getByRole('group', { name: 'Colour theme' }).getByRole('button', { name: 'Lime' })).toHaveCount(0);
});

test('a little surprise for someone called lime', async ({ page }) => {
  await setup(page, 'lime');
  await expect(page.getByText("oh hey, it's you")).toBeVisible();
  await expect(page.getByRole('region', { name: 'Pinned note' })).toHaveText('"huh nice name -lime"');
  await expect(page.getByRole('status').filter({ hasText: 'huh nice name' })).toBeVisible();
  await expect(page.locator('.shower .lime').first()).toBeAttached();
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  expect(primary).toBe('#4a7420');
  await page.reload();
  await page.getByText("oh hey, it's you").waitFor();
  await expect(page.locator('.shower')).toHaveCount(0); // once a day is plenty
  await expect(page.getByRole('status').filter({ hasText: 'huh nice name' })).toHaveCount(0); // the popup only comes once
});

test('changing your name to lime later in Settings also gets the popup', async ({ page }) => {
  await setup(page);
  await page.goto('./#/settings');
  await page.getByLabel('Your name').fill('Lime');
  await expect(page.getByRole('status').filter({ hasText: 'huh nice name' })).toBeVisible();
});

test('year in review: a card on Today in late December opens a cozy recap', async ({ page }) => {
  await setup(page, 'Sam', { time: at(YEAR, 12, 20, 10) });
  await page.getByLabel('Quick capture').waitFor();
  await page.goto('./#/care');
  await page.goto('./#/');
  const card = page.getByRole('region', { name: 'Your year' });
  await expect(card).toContainText(`Your ${YEAR}, looking back`);
  await card.getByRole('link', { name: 'Take a look' }).click();
  await expect(page.getByRole('heading', { level: 1, name: `Your ${YEAR}` })).toBeVisible();
  await page.goto('./#/');
  await card.getByRole('button', { name: 'Not now' }).click();
  await expect(card).toHaveCount(0);
});

test('greeting extras: special days, "showed up", and tap the quote for another', async ({ page }) => {
  await setup(page, 'Sam', { time: at(YEAR, 10, 31, 9) });
  await expect(page.getByText('Happy Halloween!')).toBeVisible();
  const quote = page.getByRole('button', { name: /Show another quote/ });
  const before = await quote.locator('blockquote p').textContent();
  await quote.click();
  await expect(quote.locator('blockquote p')).not.toHaveText(before);
});

test('"Dark in the evening" switches to dark after the evening starts', async ({ page }) => {
  await setup(page, 'Sam', { time: at(YEAR, 3, 10, 19, 0) });
  await page.goto('./#/settings');
  await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Light' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Dark in the evening' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
