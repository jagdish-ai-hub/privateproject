/**
 * News posts: ordering, links, the RSS feed and NewsArticle markup. Pure functions (no file access), so they are unit
 * tested; the pages in src/pages/news/ and the home page block call them with the `news` content collection.
 */
import { SITE_NAME } from './seo.ts';

/** Front matter of a post (see `news` in src/content.config.ts). */
export interface NewsData {
  title: string;
  description: string;
  datePublished: string;
  dateModified: string;
  author: string;
  image: string;
  imageAlt: string;
}

/** A post as the content collection returns it: `id` is the file name without `.md`, which is the slug. */
export interface NewsPost {
  id: string;
  data: NewsData;
}

/** Path of a post, with the trailing slash every page of the site has. */
export const newsPath = (id: string): string => `/news/${id}/`;
/** Path of the featured image shown on the page (SVG). */
export const newsImageSvg = (data: Pick<NewsData, 'image'>): string => `/news/${data.image}.svg`;
/** Path of the 1200x630 PNG copy used for link previews (og:image, twitter:image) and in structured data. */
export const newsImagePng = (data: Pick<NewsData, 'image'>): string => `/news/${data.image}.png`;

/**
 * Newest first by publication date; posts of the same day by title, so the order never changes between builds.
 *
 * @param posts - Posts in any order.
 * @returns A new array.
 */
export function newestFirst<T extends NewsPost>(posts: readonly T[]): T[] {
  return [...posts].sort((a, b) => b.data.datePublished.localeCompare(a.data.datePublished) || a.data.title.localeCompare(b.data.title));
}

/** `2026-12-23` as `23 December 2026` (always English, whatever the machine's language). */
export function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

const abs = (siteUrl: string, path: string): string => new URL(path, siteUrl).toString();

/**
 * schema.org NewsArticle for one post.
 *
 * @param post - The post.
 * @param siteUrl - Absolute site root (with a trailing slash).
 */
export function newsArticleLd(post: NewsPost, siteUrl: string): Record<string, unknown> {
  const url = abs(siteUrl, newsPath(post.id));
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.data.title,
    description: post.data.description,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    datePublished: post.data.datePublished,
    dateModified: post.data.dateModified,
    inLanguage: 'en-IN',
    image: [abs(siteUrl, newsImagePng(post.data))],
    author: { '@type': 'Person', name: post.data.author },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: siteUrl, logo: { '@type': 'ImageObject', url: abs(siteUrl, '/icon-512.png') } },
  };
}

/** Escape text for an XML element or attribute. */
export function xmlEscape(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/**
 * RSS 2.0 feed of the news, newest first.
 *
 * @param posts - All posts.
 * @param siteUrl - Absolute site root (with a trailing slash).
 * @returns The XML text.
 */
export function rssXml(posts: readonly NewsPost[], siteUrl: string): string {
  const sorted = newestFirst(posts);
  const feedUrl = abs(siteUrl, '/news/feed.xml');
  const items = sorted.map((p) => {
    const link = abs(siteUrl, newsPath(p.id));
    return `    <item>
      <title>${xmlEscape(p.data.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(`${p.data.datePublished}T00:00:00Z`).toUTCString()}</pubDate>
      <dc:creator>${xmlEscape(p.data.author)}</dc:creator>
      <description>${xmlEscape(p.data.description)}</description>
    </item>`;
  });
  const lastBuild = sorted.length ? new Date(`${sorted[0].data.dateModified}T00:00:00Z`).toUTCString() : new Date(0).toUTCString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${xmlEscape(`${SITE_NAME}: news`)}</title>
    <link>${abs(siteUrl, '/news/')}</link>
    <description>News about Indian mutual funds, SIPs and savings schemes, explained in plain language. General information, not investment advice.</description>
    <language>en-IN</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />
${items.join('\n')}
  </channel>
</rss>
`;
}
