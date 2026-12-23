// Makes the 1200x630 PNG copy of each news featured image (public/news/<name>.svg -> public/news/<name>.png).
// The PNG is what link previews use (og:image, twitter:image). Needs Playwright's Chromium.
// Usage: node scripts/news-image.mjs            (every SVG that has no PNG yet)
//        node scripts/news-image.mjs <name>     (one image, replacing its PNG; <name> without extension)
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const dir = 'public/news';
const only = process.argv[2];
const names = readdirSync(dir).filter((f) => f.endsWith('.svg')).map((f) => f.replace(/\.svg$/, '')).filter((n) => (only ? n === only : !existsSync(`${dir}/${n}.png`)));
if (only && names.length === 0) throw new Error(`No ${dir}/${only}.svg`);
if (names.length === 0) { console.log('Every SVG already has a PNG.'); process.exit(0); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
for (const n of names) {
  const svg = readFileSync(`${dir}/${n}.svg`, 'utf8');
  await page.setContent(`<html><body style="margin:0;background:#fff">${svg}</body></html>`);
  writeFileSync(`${dir}/${n}.png`, await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } }));
  console.log(`${dir}/${n}.png`);
}
await browser.close();
