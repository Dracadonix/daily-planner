/**
 * Pins the browser clock (it still ticks) so tests don't depend on when they run.
 * Default: today at 8:30, before self-care cards and well before evening mode.
 */
export async function setup(page, name = 'Sam', { time, tour = false } = {}) {
  const at = time ?? (() => { const d = new Date(); d.setHours(8, 30, 0, 0); return d; })();
  await page.clock.install({ time: at });
  await page.goto('./');
  await page.getByLabel('What should we call you?').fill(name);
  await page.getByRole('button', { name: "Let's begin" }).click();
  if (!tour) await page.getByRole('button', { name: 'Skip tour' }).click();
  await page.getByRole('heading', { level: 1, name: new RegExp(`Good \\w+, ${name}`) }).waitFor();
}

export async function capture(page, text) {
  await page.getByLabel('Quick capture').fill(text);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByText('Saved to your inbox.').waitFor();
}

export const area = (page, label) =>
  page.getByRole('group', { name: 'Show area' }).getByRole('button', { name: label }).click();
