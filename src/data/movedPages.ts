/**
 * Calculators that moved from this site to their own subdomain.
 *
 * A moved page is not built here any more (so it is in no sitemap here), every link on this site goes straight
 * to the new address, and old or outside links to the old address are redirected with a 301 by `public/_redirects`
 * (tests/movedPages.test.ts checks that the two agree). The subdomain has its own sitemap.
 */
export const KVP_SITE = 'https://kvp.mutualfundcompare.in';

/** Scheme page slug → where that page lives now, in English and in Hindi. */
export const MOVED_SCHEMES: Readonly<Record<string, { en: string; hi: string }>> = {
  'kvp-calculator': { en: `${KVP_SITE}/`, hi: `${KVP_SITE}/hi/` },
};

/** Has this scheme page moved to another address? */
export function isMovedScheme(slug: string): boolean {
  return slug in MOVED_SCHEMES;
}

/**
 * Link to a scheme calculator: its page on this site, or the new address when it has moved.
 *
 * @param slug - Scheme page slug, e.g. `kvp-calculator`.
 * @param lang - Page language.
 * @returns A site path (`/schemes/ppf-calculator/`) or an absolute address.
 */
export function schemeHref(slug: string, lang: 'en' | 'hi'): string {
  return MOVED_SCHEMES[slug]?.[lang] ?? `${lang === 'hi' ? '/hi' : ''}/schemes/${slug}/`;
}
