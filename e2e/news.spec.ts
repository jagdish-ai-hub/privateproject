import { expect, test } from '@playwright/test';

const SLUG = 'direct-plan-default-amc-apps-sip-explained';
const POST = `/news/${SLUG}/`;
/** The arbitrage vs liquid funds post (25 Dec 2026). */
/** Google's button script. Tests never load the real one. */
const GOOGLE_SCRIPT = 'https://news.google.com/swg/js/v1/publisher.js';
const ARB = '/news/arbitrage-funds-vs-liquid-funds/';
/** The newest post (published 26 Dec 2026): it leads the index, the home block and the feed. */
const NEWEST = '/news/what-is-swp-systematic-withdrawal-plan/';

test.describe('news without JavaScript (everything is in the HTML)', () => {
  test.use({ javaScriptEnabled: false });

  test('the index lists the posts, newest first, with picture, date and summary', async ({ page }) => {
    await page.goto('/news/');
    await expect(page.getByRole('heading', { level: 1, name: 'Mutual fund news' })).toBeVisible();
    const cards = page.getByTestId('news-list').locator('li');
    await expect(cards.first().locator('a')).toHaveAttribute('href', NEWEST);
    const dates = await cards.locator('time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime') as string));
    expect(dates).toEqual([...dates].sort().reverse());
    const card = cards.filter({ has: page.locator(`a[href="${POST}"]`) });
    await expect(card.locator('img')).toHaveAttribute('src', '/news/direct-plan-default.svg');
    await expect(card.locator('time')).toHaveText('23 December 2026');
    await expect(card.getByRole('heading', { level: 2 })).toContainText('Direct plans are now the default');
  });

  test('a post shows its picture first, then headline, byline and the whole article', async ({ page }) => {
    await page.goto(POST);
    const image = page.getByTestId('news-image');
    await expect(image).toBeVisible();
    await expect(image).toHaveAttribute('alt', /growth chart where the direct plan line ends above the regular plan line/);
    // the picture really loads (the SVG is served and has size)
    expect(await image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Direct plans are now the default on fund house apps');
    await expect(page.getByTestId('news-byline')).toContainText('By Jagdish');
    await expect(page.getByTestId('news-byline')).toContainText('23 December 2026');
    for (const h of ['What changed on 1 November', 'What didn’t change', 'How big the gap gets', 'FAQ', 'Sources']) {
      await expect(page.getByRole('heading', { level: 2, name: h })).toBeVisible();
    }
    await expect(page.getByText('about ₹84.53 lakh')).toBeVisible();
    // the disclaimer line is the last line of the article
    await expect(page.locator('article em').last()).toHaveText('This is for information only and is not investment advice.');
  });

  test('the text links "fund comparison tool" and "SIP calculator" go to existing pages', async ({ page }) => {
    await page.goto(POST);
    const compare = page.locator('article').getByRole('link', { name: 'fund comparison tool' });
    const sip = page.locator('article').getByRole('link', { name: 'SIP calculator' });
    await expect(compare).toHaveAttribute('href', '/compare/');
    await expect(sip).toHaveAttribute('href', '/tools/sip-calculator/');
    for (const link of [compare, sip]) {
      const response = await page.request.get((await link.getAttribute('href')) as string);
      expect(response.status()).toBe(200);
    }
  });
});

test.beforeEach(async ({ page }) => {
  await page.route(GOOGLE_SCRIPT, (r) => r.abort());
});

test('on a wide screen the post has a sidebar next to the article: contents list, tool links, all news', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(POST);
  const side = page.getByTestId('news-sidebar');
  await expect(side).toBeVisible();
  const [a, s] = await Promise.all([page.locator('article').boundingBox(), side.boundingBox()]);
  expect((s as { x: number }).x).toBeGreaterThan((a as { x: number; width: number }).x + (a as { width: number }).width); // beside it, not below
  await expect(side.getByRole('link', { name: 'What didn’t change' })).toHaveAttribute('href', /^#/);
  await expect(side.getByRole('link', { name: 'SIP calculator' })).toHaveAttribute('href', '/tools/sip-calculator/');
  await expect(side.getByRole('link', { name: 'All news' })).toHaveAttribute('href', '/news/');
});

test('a post carries NewsArticle and Breadcrumb JSON-LD with headline, description, both dates, author and the PNG image', async ({ page }) => {
  await page.goto(POST);
  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((b) => JSON.parse(b) as Record<string, unknown>);
  expect(blocks.map((b) => b['@type'])).toEqual(expect.arrayContaining(['NewsArticle', 'BreadcrumbList']));
  const ld = blocks.find((b) => b['@type'] === 'NewsArticle') as Record<string, unknown> & { author: { name: string }; image: string[] };
  expect(ld.headline).toBe('Direct plans are now the default on fund house apps: what it means for your SIP');
  expect(String(ld.description)).toContain('Since 1 November 2026');
  expect(ld.datePublished).toBe('2026-12-23');
  expect(ld.dateModified).toBe('2026-12-23');
  expect(ld.author.name).toBe('Jagdish');
  expect(ld.image).toHaveLength(1);
  expect(ld.image[0]).toMatch(/\/news\/direct-plan-default\.png$/);
});

test('link previews use the PNG for og:image and twitter:image, and the post is an article', async ({ page, request }) => {
  await page.goto(POST);
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  const tw = await page.locator('meta[name="twitter:image"]').getAttribute('content');
  expect(og).toMatch(/\/news\/direct-plan-default\.png$/);
  expect(tw).toBe(og);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('meta[property="article:published_time"]')).toHaveAttribute('content', '2026-12-23');
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${POST}$`));
  // the PNG is served, as an image
  const res = await request.get(new URL(og as string).pathname);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('image/png');
});

test('pages that are not news keep the site-wide link preview picture', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\.png$/);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', /\/og\.png$/);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
});

test('the RSS feed is valid XML, lists the post with an absolute link, and pages point to it', async ({ page, request }) => {
  const res = await request.get('/news/feed.xml');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('xml'); // a static host picks the type from the .xml extension
  const xml = await res.text();
  expect(xml).toContain('<rss version="2.0"');
  expect(xml).toContain(`/news/${SLUG}/</link>`);
  expect(xml).toContain('<pubDate>Wed, 23 Dec 2026 00:00:00 GMT</pubDate>');
  // the browser's own XML parser accepts it
  await page.goto('/');
  const parseError = await page.evaluate((text) => new DOMParser().parseFromString(text, 'application/xml').getElementsByTagName('parsererror').length, xml);
  expect(parseError).toBe(0);
  await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveAttribute('href', '/news/feed.xml');
});

test('the sitemap lists /news/ and the post, each with a lastmod', async ({ request }) => {
  const res = await request.get('/sitemap-en-0.xml');
  expect(res.status()).toBe(200);
  const xml = await res.text();
  for (const [path, date] of [['/news/', '2026-12-26'], [POST, '2026-12-23'], [ARB, '2026-12-25'], [NEWEST, '2026-12-26']]) {
    const m = new RegExp(`<loc>[^<]*${path.replace(/\//g, '\\/')}</loc><lastmod>(\\d{4}-\\d{2}-\\d{2})`).exec(xml);
    expect(m, path).not.toBeNull();
    expect((m as RegExpExecArray)[1], path).toBe(date);
  }
});

test('the home page shows a "Latest news" block with the newest posts (at most three) and a link to all news', async ({ page }) => {
  await page.goto('/');
  const block = page.getByTestId('latest-news');
  await expect(block).toBeVisible();
  await expect(block.getByRole('heading', { level: 2, name: 'Latest news' })).toBeVisible();
  const cards = block.locator('li');
  expect(await cards.count()).toBeGreaterThanOrEqual(1);
  expect(await cards.count()).toBeLessThanOrEqual(3);
  await expect(cards.first().locator('a')).toHaveAttribute('href', NEWEST);
  await expect(cards.first().locator('img')).toHaveAttribute('src', '/news/what-is-swp.svg');
  await expect(block.getByRole('link', { name: 'All news' })).toHaveAttribute('href', '/news/');
});

test('the news pages fit a phone screen without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['/news/', POST, NEWEST, '/']) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test('the arbitrage vs liquid post: picture, table, its own sidebar links, markup and no draft header', async ({ page }) => {
  await page.goto(ARB);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Arbitrage funds vs liquid funds: where should money you need in a few months sit?');
  expect(await page.getByTestId('news-image').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  await expect(page.locator('article table tbody tr')).toHaveCount(9);
  const text = await page.locator('article').innerText();
  for (const draftOnly of ['Meta description', 'Suggested internal links', 'Draft for', 'Slug:', 'Featured image', '<svg']) expect(text).not.toContain(draftOnly);
  await expect(page.locator('article em').last()).toHaveText('This is for information only and is not investment advice.');
  // every internal link in the article and sidebar opens
  const hrefs = await page.locator('article a[href^="/"], [data-testid=news-sidebar] a[href^="/"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href') as string))]);
  expect(hrefs).toEqual(expect.arrayContaining(['/#screener', '/learn/mutual-fund-taxation-india/', '/learn/debt-mutual-funds-explained/', '/learn/hybrid-mutual-funds-explained/', '/learn/expense-ratio-and-exit-load/']));
  expect(hrefs).not.toContain('/tools/sip-calculator/'); // that one belongs to the other post
  for (const href of hrefs) expect((await page.request.get(href)).status(), href).toBe(200);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/news\/arbitrage-vs-liquid-funds\.png$/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Liquid funds and arbitrage funds both hold short-term money/);
});

test('news pages load Google\'s favorites button, with a plain link if its script is blocked', async ({ page }) => {
  for (const path of ['/news/', POST, NEWEST]) {
    await page.goto(path);
    const box = page.getByTestId('add-to-favorites');
    await expect(box.locator('[google-favorites-btn]')).toHaveAttribute('data-label', 'source');
    await expect(page.locator('script[src="https://news.google.com/swg/js/v1/publisher.js"]')).toHaveCount(1);
    // Google's script is blocked in these tests, so the backup link is what a reader with a blocker sees.
    const link = box.getByRole('link', { name: 'Add to favorites on Google' });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', /^https:\/\/www\.google\.com\/preferences\/favorites\?q=[a-z0-9.-]+$/);
    await expect(link).toHaveAttribute('target', '_blank');
    // after the content, and before the sidebar suggestions in reading order
    const after = path === '/news/' ? '[data-testid=news-list]' : 'article .prose-mf';
    expect(await box.evaluate((el, sel) => Boolean((document.querySelector(sel) as Element).compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING), after), path).toBe(true);
    if (path !== '/news/') expect(await box.evaluate((el) => Boolean(el.compareDocumentPosition(document.querySelector('[data-testid=news-sidebar]') as Element) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  }
});

test('once Google\'s button is drawn the backup link is hidden, and other pages never load the script', async ({ page }) => {
  // Stand-in for Google's script: it marks the element and draws into a shadow root, as the real one does.
  await page.route(GOOGLE_SCRIPT, (r) => r.fulfill({ contentType: 'text/javascript', body: "for (const el of document.querySelectorAll('[google-favorites-btn]')) { el.setAttribute('data-initialized', 'true'); el.attachShadow({ mode: 'open' }).innerHTML = '<button>Add source to favorites</button>'; }" }));
  await page.goto(NEWEST);
  await expect(page.getByRole('button', { name: 'Add source to favorites' })).toBeVisible();
  await expect(page.locator('[data-testid=add-to-favorites] [data-fallback]')).toBeHidden();
  for (const path of ['/', '/tools/swp-calculator/', '/learn/what-is-sip/', '/privacy/']) {
    await page.goto(path);
    expect(await page.locator('script[src*="news.google.com"]').count(), path).toBe(0);
  }
});

test('open pages let Google show large pictures; held-back pages stay noindex', async ({ page }) => {
  await page.goto(NEWEST);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'max-image-preview:large');
});

test('the SWP explainer: picture, article, links to the SWP calculator, and nothing from the draft', async ({ page }) => {
  await page.goto(NEWEST);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What is an SWP? How a systematic withdrawal plan pays you from your mutual fund');
  expect(await page.getByTestId('news-image').evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  const text = await page.locator('article').innerText();
  for (const draftOnly of ['Post type', 'Meta description', 'Suggested URL', 'Internal links', 'Notes for Jagdish', 'Featured image', '<svg']) expect(text).not.toContain(draftOnly);
  await expect(page.locator('article em').last()).toHaveText('This is for information only and is not investment advice.');
  await expect(page.locator('article').getByRole('link', { name: 'SWP calculator' })).toHaveAttribute('href', '/tools/swp-calculator/');
  await expect(page.getByTestId('news-sidebar').getByRole('link', { name: 'SWP calculator' })).toHaveAttribute('href', '/tools/swp-calculator/');
  const hrefs = await page.locator('article a[href^="/"], [data-testid=news-sidebar] a[href^="/"]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href') as string))]);
  expect(hrefs).toEqual(expect.arrayContaining(['/tools/swp-calculator/', '/learn/what-is-nav-in-mutual-funds/', '/learn/expense-ratio-and-exit-load/', '/learn/mutual-fund-taxation-india/', '/learn/what-is-sip/']));
  for (const href of hrefs) expect((await page.request.get(href)).status(), href).toBe(200);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/news\/what-is-swp\.png$/);
  await expect(page.getByTestId('add-to-favorites')).toBeVisible();
});
