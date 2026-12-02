import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOVED_SCHEMES, isMovedScheme, schemeHref } from '../src/data/movedPages.ts';
import { SCHEMES_EN } from '../src/lib/schemeContent.ts';
import { SCHEMES_HI } from '../src/lib/schemeContent.hi.ts';

/** Rules in public/_redirects: [from, to, status]. */
const rules = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8')
  .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));

describe('moved calculators', () => {
  it('the KVP calculator is recorded as moved, with an English and a Hindi address', () => {
    expect(isMovedScheme('kvp-calculator')).toBe(true);
    expect(isMovedScheme('ppf-calculator')).toBe(false);
    expect(schemeHref('kvp-calculator', 'en')).toBe('https://kvp.mutualfundcompare.in/');
    expect(schemeHref('kvp-calculator', 'hi')).toBe('https://kvp.mutualfundcompare.in/hi/');
  });

  it('other schemes still link to their own page', () => {
    expect(schemeHref('ppf-calculator', 'en')).toBe('/schemes/ppf-calculator/');
    expect(schemeHref('ppf-calculator', 'hi')).toBe('/hi/schemes/ppf-calculator/');
  });

  it('every moved scheme exists in the content lists, in both languages (the hub still lists it)', () => {
    for (const slug of Object.keys(MOVED_SCHEMES)) {
      expect(SCHEMES_EN.some((p) => p.slug === slug), `${slug} (en)`).toBe(true);
      expect(SCHEMES_HI.some((p) => p.slug === slug), `${slug} (hi)`).toBe(true);
    }
  });

  it('public/_redirects sends the old addresses (with and without a trailing slash) to the new ones with a 301', () => {
    for (const [slug, to] of Object.entries(MOVED_SCHEMES)) {
      for (const [lang, base] of [['en', '/schemes/'], ['hi', '/hi/schemes/']] as const) {
        for (const from of [`${base}${slug}`, `${base}${slug}/`]) {
          const rule = rules.find((r) => r[0] === from);
          expect(rule, `${from} has a rule`).toBeDefined();
          expect(rule![1], from).toBe(to[lang]);
          expect(rule![2], from).toBe('301');
        }
      }
    }
  });

  it('public/_redirects holds only rules for moved pages', () => {
    for (const [from] of rules) {
      const slug = from.replace(/^\/(hi\/)?schemes\//, '').replace(/\/$/, '');
      expect(isMovedScheme(slug), from).toBe(true);
    }
  });
});
