import { expect, test } from '@playwright/test';
import { SMALL_SAVINGS } from '../src/data/small-savings.ts';

const SLUGS = [
  'ppf-calculator',
  'sukanya-samriddhi-calculator',
  'scss-calculator',
  'nsc-calculator',
  'post-office-mis-calculator',
  'post-office-rd-calculator',
  'post-office-fd-calculator',
];

test('the hub lists every scheme with its notified rate and the period it applies to', async ({ page }) => {
  await page.goto('/schemes/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const table = page.getByTestId('rates-table');
  await expect(table).toContainText(`${SMALL_SAVINGS.rates.ppf}%`);
  await expect(table).toContainText(`${SMALL_SAVINGS.rates.ssy}%`);
  await expect(table).toContainText(`${SMALL_SAVINGS.rates.scss}%`);
  await expect(page.locator('main')).toContainText(SMALL_SAVINGS.period.label);
  for (const slug of SLUGS) await expect(table.locator(`a[href="/schemes/${slug}/"]`).first()).toBeVisible();
});

for (const slug of SLUGS) {
  test(`${slug}: the default result equals the worked example, and the rate and rules are shown`, async ({ page }) => {
    await page.goto(`/schemes/${slug}/`);
    const result = (await page.getByTestId('scheme-result').innerText()).trim();
    expect(result).toMatch(/₹/);
    await expect(page.getByTestId('worked-example')).toContainText(result);
    await expect(page.getByTestId('rate-notice')).toContainText(SMALL_SAVINGS.notice.number);
    await expect(page.getByTestId('conventions')).toBeVisible();
  });
}

test('PPF reproduces the published figure and responds to inputs', async ({ page }) => {
  await page.goto('/schemes/ppf-calculator/');
  await expect(page.getByTestId('scheme-result')).toHaveText('₹40,68,209');
  await page.getByRole('button', { name: /every month/i }).click();
  const monthly = (await page.getByTestId('scheme-result').innerText()).trim();
  expect(monthly).not.toBe('₹40,68,209');
});

test('the KVP calculator has moved to its own subdomain: no page here, and every link goes straight there', async ({ page }) => {
  expect((await page.request.get('/schemes/kvp-calculator/')).status()).toBe(404);
  expect((await page.request.get('/hi/schemes/kvp-calculator/')).status()).toBe(404);
  await page.goto('/schemes/');
  await expect(page.getByRole('link', { name: /KVP/ }).first()).toHaveAttribute('href', 'https://kvp.mutualfundcompare.in/');
  await page.goto('/hi/schemes/');
  await expect(page.getByRole('link', { name: /KVP|किसान/ }).first()).toHaveAttribute('href', 'https://kvp.mutualfundcompare.in/hi/');
  await page.goto('/schemes/ppf-calculator/');
  await expect(page.getByRole('link', { name: 'KVP calculator' })).toHaveAttribute('href', 'https://kvp.mutualfundcompare.in/');
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'KVP calculator' })).toHaveAttribute('href', 'https://kvp.mutualfundcompare.in/');
  // a calculator that has a rate still shows its rate field
  await page.goto('/schemes/nsc-calculator/');
  await expect(page.getByTestId('scheme-calculator').getByText(/notified/i)).toBeVisible();
});

test('Hindi page declares hi-IN, links both languages and the switch leads to the English page', async ({ page }) => {
  await page.goto('/hi/schemes/ppf-calculator/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi-IN');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('PPF');
  await expect(page.locator('link[rel="alternate"][hreflang="en-IN"]')).toHaveAttribute('href', /\/schemes\/ppf-calculator\/$/);
  await expect(page.locator('link[rel="alternate"][hreflang="hi-IN"]')).toHaveAttribute('href', /\/hi\/schemes\/ppf-calculator\/$/);
  await expect(page.getByTestId('scheme-result')).toHaveText('₹40,68,209');
  await page.getByTestId('lang-switch').click();
  await expect(page).toHaveURL(/\/schemes\/ppf-calculator\/$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-IN');
});

test('Hindi hub shows the same rates in Hindi and no stale-rate warning while the period is current', async ({ page }) => {
  await page.goto('/hi/schemes/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi-IN');
  await expect(page.getByTestId('rates-table')).toContainText(`${SMALL_SAVINGS.rates.ppf}%`);
  const today = new Date().toISOString().slice(0, 10);
  if (today <= SMALL_SAVINGS.period.to) await expect(page.getByTestId('stale-rates')).toHaveCount(0);
});

test('scheme pages fit a phone without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ['/schemes/', '/schemes/ppf-calculator/', '/hi/schemes/ppf-calculator/']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('scheme pages link to their guides (Hindi pages to the Hindi guides), and the guides link back to the calculators', async ({ page }) => {
  await page.goto('/schemes/ppf-calculator/');
  await expect(page.getByTestId('scheme-guides').getByRole('link', { name: 'PPF explained' })).toBeVisible();
  await page.getByTestId('scheme-guides').getByRole('link', { name: 'PPF explained' }).click();
  await expect(page).toHaveURL(/\/learn\/ppf-explained\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('PPF explained');
  await expect(page.locator('main a[href="/schemes/ppf-calculator/"]').first()).toBeVisible();
  await page.goto('/hi/schemes/ppf-calculator/');
  await expect(page.getByTestId('scheme-guides').getByRole('link').first()).toHaveAttribute('href', /^\/hi\/learn\//);
});

test('the rent vs buy page links to its guide', async ({ page }) => {
  await page.goto('/tools/rent-vs-buy-calculator/');
  await page.getByTestId('tool-guide').getByRole('link').click();
  await expect(page).toHaveURL(/\/learn\/rent-vs-buy-house-india\/$/);
  await expect(page.locator('main a[href="/tools/rent-vs-buy-calculator/"]').first()).toBeVisible();
});

test('every form control on the Hindi pages has its own id, and each label points at its own input', async ({ page }) => {
  await page.goto('/hi/schemes/ppf-calculator/');
  const ids = await page.locator('[data-testid="scheme-calculator"] input[id]').evaluateAll((els) => els.map((e) => e.id));
  expect(ids.length).toBe(3);
  expect(new Set(ids).size).toBe(ids.length);
  const broken = await page.locator('[data-testid="scheme-calculator"] label[for]').evaluateAll((ls) => ls.filter((l) => document.getElementById((l as HTMLLabelElement).htmlFor) === null).length);
  expect(broken).toBe(0);
});

test('scheme pages show the current rate under the heading and a table of worked answers', async ({ page }) => {
  await page.goto('/schemes/post-office-rd-calculator/');
  await expect(page.getByTestId('current-rate')).toContainText('6.7%');
  const table = page.getByTestId('reckoner');
  await expect(table.getByRole('heading')).toContainText('Post Office RD');
  await expect(table.getByRole('row', { name: /₹5,000/ })).toContainText('₹3,56,829');
  await page.goto('/hi/schemes/sukanya-samriddhi-calculator/');
  await expect(page.getByTestId('current-rate')).toContainText('मौजूदा दर');
  await expect(page.getByTestId('reckoner').locator('tbody tr')).toHaveCount(21);
});
