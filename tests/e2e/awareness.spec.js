import { test, expect } from '@playwright/test';
import { setup, area } from './helpers.js';

// Put records straight into the app's database, as if made by the (future) Tasks and Calendar screens.
async function seed(page, stores) {
  await page.evaluate(async (stores) => {
    const db = await new Promise((res, rej) => {
      const r = indexedDB.open('daily-planner');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    const tx = db.transaction(Object.keys(stores), 'readwrite');
    for (const [name, rows] of Object.entries(stores)) for (const row of rows) tx.objectStore(name).put(row);
    await new Promise((res) => (tx.oncomplete = res));
    db.close();
  }, stores);
}

const day = (offset, h = 12, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  d.setHours(h, m, 0, 0);
  return d;
};
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const rec = (id, area, extra) => ({ id, area, links: [], createdAt: day(-1).toISOString(), updatedAt: day(-1).toISOString(), deletedAt: null, ...extra });
const task = (id, area, extra) => rec(id, area, { title: id, notes: '', list: 'today', dueDate: null, followUpDate: null, priority: 'normal', waitingOn: '', doneAt: null, ...extra });

test('alerts show in the briefing and bell, and dismiss/snooze persist', async ({ page }) => {
  await setup(page);
  await seed(page, {
    tasks: [
      task('Send the report', 'work', { dueDate: ymd(day(-2)) }),
      task('Fix the fence', 'home', { dueDate: ymd(day(-3)) }),
    ],
    people: [rec('p1', 'shared', { name: 'Ana', birthday: ymd(day(3)), notes: '', giftIdeas: '', lastContactAt: null, checkInEvery: null })],
  });
  await page.reload();
  await area(page, 'Everything');
  const bell = page.getByRole('link', { name: /heads-ups/ });
  await expect(bell).toHaveAccessibleName('3 heads-ups');
  const heads = page.getByRole('region', { name: 'Needs attention' });
  await expect(heads.getByText('Send the report')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Coming up' }).getByText("Ana's birthday")).toBeVisible();

  // Area views filter alerts too (shared birthday shows in Work).
  await area(page, 'Work');
  await expect(bell).toHaveAccessibleName('2 heads-ups');
  await area(page, 'Everything');

  // Dismiss one and snooze another; both stay hidden after a reload.
  await heads.locator('li', { hasText: 'Send the report' }).getByRole('button', { name: 'Dismiss' }).click();
  await heads.locator('li', { hasText: 'Fix the fence' }).getByRole('button', { name: 'Snooze' }).click();
  await heads.locator('li', { hasText: 'Fix the fence' }).getByRole('button', { name: 'Tomorrow' }).click();
  await expect(bell).toHaveAccessibleName('1 heads-ups');
  await page.reload();
  await expect(page.getByRole('link', { name: /heads-ups/ })).toHaveAccessibleName('1 heads-ups');

  // The alerts screen lists what was set aside and can bring it back.
  await page.getByRole('link', { name: /heads-ups/ }).click();
  await expect(page.getByRole('heading', { name: 'Set aside' })).toBeVisible();
  await page.locator('.hidden-list li', { hasText: 'Send the report' }).getByRole('button', { name: 'Bring back' }).click();
  await expect(page.getByRole('link', { name: /heads-ups/ })).toHaveAccessibleName('2 heads-ups');

  // "Open" goes to the record, which is unchanged: awareness never edits anything.
  await page.getByRole('region', { name: 'Needs attention' }).getByRole('link', { name: 'Open' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Send the report' })).toBeVisible();
  const stored = await page.evaluate(async () => {
    const db = await new Promise((res) => { const r = indexedDB.open('daily-planner'); r.onsuccess = () => res(r.result); });
    return new Promise((res) => { const g = db.transaction('tasks').objectStore('tasks').get('Send the report'); g.onsuccess = () => res(g.result); });
  });
  expect(stored.doneAt).toBeNull();
  expect(stored.deletedAt).toBeNull();
});

test('three of the same kind fold into one line', async ({ page }) => {
  await setup(page);
  await seed(page, { tasks: [1, 2, 3].map((i) => task(`Late ${i}`, 'home', { dueDate: ymd(day(-i)) })) });
  await page.reload();
  await area(page, 'Everything');
  await expect(page.getByText('3 tasks are overdue')).toBeVisible();
  await page.getByText('3 tasks are overdue').click();
  await expect(page.getByRole('region', { name: 'Needs attention' }).getByText('Late 2')).toBeVisible();
});

test('Next up shows the next event today', async ({ page }) => {
  await setup(page);
  const soon = new Date((await page.evaluate(() => Date.now())) + 90 * 60000); // the page's (pinned) clock
  // Skip near midnight, when "later today" doesn't exist.
  test.skip(soon.getDate() !== new Date().getDate(), 'too close to midnight');
  await seed(page, { events: [rec('e1', 'shared', { title: 'Coffee with Jo', start: soon.toISOString(), end: null, allDay: false, kind: 'event', unusual: false })] });
  await page.reload();
  await expect(page.getByRole('region', { name: 'Next up' })).toContainText('Coffee with Jo');
  await expect(page.getByRole('region', { name: 'Next up' })).toContainText(/in 1 h (29|30) min/);
});

test('weather is off by default, then shows for a typed city', async ({ page }) => {
  await page.route('https://geocoding-api.open-meteo.com/**', (r) => r.fulfill({ json: { results: [{ name: 'Leeds', admin1: 'England', country: 'United Kingdom', latitude: 53.79648, longitude: -1.54785 }] } }));
  let forecastUrl = null;
  await page.route('https://api.open-meteo.com/**', (r) => {
    forecastUrl = r.request().url();
    const t = new Date();
    const dates = [0, 1, 2].map((o) => { const d = new Date(t); d.setDate(d.getDate() + o); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
    return r.fulfill({ json: { daily: { time: dates, weather_code: [61, 3, 0], temperature_2m_max: [9, 8, 7], temperature_2m_min: [3, 2, 1], precipitation_probability_max: [80, 60, 0] } } });
  });
  await setup(page);
  await expect(page.getByLabel('Weather')).toHaveCount(0);
  expect(forecastUrl).toBeNull();

  await page.goto('./#/settings');
  await page.getByLabel('Temperature').selectOption('celsius');
  await page.getByPlaceholder('Or type a city').fill('Leeds');
  await page.getByRole('button', { name: 'Search' }).click();
  await page.getByRole('button', { name: 'Leeds, England, United Kingdom' }).click();
  await expect(page.getByText('Weather is on.')).toBeVisible();
  const u = new URL(forecastUrl);
  expect(u.searchParams.get('latitude')).toBe('53.8');
  expect(u.searchParams.get('longitude')).toBe('-1.5');

  await page.goto('./#/');
  await expect(page.getByLabel('Weather')).toContainText('Rain, 3° to 9°C');
  await expect(page.getByLabel('Weather')).toContainText('umbrella');
  await expect(page.getByRole('region', { name: 'Looking ahead' })).toContainText('Umbrella day tomorrow');

  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Turn weather off' }).click();
  await page.goto('./#/');
  await expect(page.getByLabel('Weather')).toHaveCount(0);
});

test('weather can use the device location', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 40.71277, longitude: -74.00597 });
  let url = null;
  await page.route('https://api.open-meteo.com/**', (r) => { url = r.request().url(); return r.fulfill({ json: { daily: { time: ['2026-01-01'], weather_code: [0], temperature_2m_max: [40], temperature_2m_min: [30], precipitation_probability_max: [0] } } }); });
  await setup(page);
  await page.goto('./#/settings');
  await page.getByRole('button', { name: 'Use my location' }).click();
  await expect(page.getByText('Weather is on.')).toBeVisible();
  expect(new URL(url).searchParams.get('latitude')).toBe('40.7');
  expect(new URL(url).searchParams.get('longitude')).toBe('-74');
});
