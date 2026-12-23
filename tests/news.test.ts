import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { longDate, newestFirst, newsArticleLd, newsImagePng, newsImageSvg, newsPath, rssXml, xmlEscape, type NewsPost } from '../src/lib/news.ts';

const SITE = 'https://mutualfundcompare.in/';
const post = (id: string, datePublished: string, title = `Post ${id}`): NewsPost => ({
  id,
  data: { title, description: `Summary of ${id} & more <b>`, datePublished, dateModified: datePublished, author: 'Jagdish', image: `img-${id}`, imageAlt: `Picture for ${id}` },
});

describe('news helpers', () => {
  it('puts the newest post first, and orders posts of the same day by title', () => {
    const list = [post('a', '2026-12-01'), post('b', '2026-12-23'), post('c', '2026-12-23', 'A first title'), post('d', '2026-11-30')];
    expect(newestFirst(list).map((p) => p.id)).toEqual(['c', 'b', 'a', 'd']);
    expect(list.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd']); // the input is not changed
  });

  it('builds addresses with a trailing slash and the image paths', () => {
    expect(newsPath('x-y')).toBe('/news/x-y/');
    expect(newsImageSvg({ image: 'pic' })).toBe('/news/pic.svg');
    expect(newsImagePng({ image: 'pic' })).toBe('/news/pic.png');
  });

  it('writes dates in English whatever the machine language is', () => {
    expect(longDate('2026-12-23')).toBe('23 December 2026');
    expect(longDate('2026-01-05')).toBe('5 January 2026');
  });

  it('NewsArticle markup carries headline, description, both dates, author, the PNG image and the publisher', () => {
    const ld = newsArticleLd(post('p', '2026-12-23'), SITE) as { [k: string]: unknown; mainEntityOfPage: { '@id': string }; publisher: { name: string; logo: { url: string } } };
    expect(ld['@type']).toBe('NewsArticle');
    expect(ld.headline).toBe('Post p');
    expect(ld.datePublished).toBe('2026-12-23');
    expect(ld.dateModified).toBe('2026-12-23');
    expect(ld.author).toEqual({ '@type': 'Person', name: 'Jagdish' });
    expect(ld.image).toEqual(['https://mutualfundcompare.in/news/img-p.png']);
    expect(ld.mainEntityOfPage['@id']).toBe('https://mutualfundcompare.in/news/p/');
    expect(ld.publisher.name).toBe('Mutual Fund Compare');
    expect(ld.publisher.logo.url).toBe('https://mutualfundcompare.in/icon-512.png');
  });

  it('escapes XML special characters', () => {
    expect(xmlEscape(`a & b < c > "d" 'e'`)).toBe('a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;');
  });

  it('the RSS feed lists posts newest first with absolute links, RFC 822 dates, and escaped text', () => {
    const xml = rssXml([post('old', '2026-11-01'), post('new', '2026-12-23')], SITE);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('<atom:link href="https://mutualfundcompare.in/news/feed.xml" rel="self" type="application/rss+xml" />');
    const links = [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((m) => m[1]);
    expect(links).toEqual(['https://mutualfundcompare.in/news/new/', 'https://mutualfundcompare.in/news/old/']);
    expect(xml).toContain('<pubDate>Wed, 23 Dec 2026 00:00:00 GMT</pubDate>');
    expect(xml).toContain('Summary of new &amp; more &lt;b&gt;'); // escaped, so the XML stays valid
    expect(xml).not.toContain('<b>');
    expect(xml).toContain('<dc:creator>Jagdish</dc:creator>');
  });

  it('an empty feed is still a valid feed', () => {
    const xml = rssXml([], SITE);
    expect(xml).toContain('<channel>');
    expect(xml).not.toContain('<item>');
  });
});

/** Every post in src/content/news, read as the build reads it. */
const dir = new URL('../src/content/news/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.md'));

function front(text: string): { data: Record<string, string>; body: string } {
  const [, fm, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) as RegExpExecArray;
  const data: Record<string, string> = {};
  for (const line of fm.split('\n')) { const m = /^([a-zA-Z]+): "(.*)"$/.exec(line); if (m) data[m[1]] = m[2]; }
  return { data, body };
}

describe('news posts in the repository', () => {
  it('there is at least one post', () => expect(files.length).toBeGreaterThan(0));
  for (const f of files) {
    const slug = f.replace(/\.md$/, '');
    const { data, body } = front(readFileSync(new URL(f, dir), 'utf8'));
    it(`${slug}: complete front matter, sensible dates and lengths`, () => {
      expect(slug).toMatch(/^[a-z0-9-]+$/);
      for (const k of ['title', 'description', 'datePublished', 'dateModified', 'author', 'image', 'imageAlt']) expect(data[k], k).toBeTruthy();
      expect(data.title.length).toBeLessThanOrEqual(110);
      expect(data.description.length).toBeGreaterThanOrEqual(50);
      expect(data.description.length).toBeLessThanOrEqual(160);
      expect(data.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(data.dateModified >= data.datePublished).toBe(true);
    });
    it(`${slug}: the featured image exists as an SVG and as a 1200x630 PNG`, () => {
      const svg = new URL(`../../../public/news/${data.image}.svg`, dir);
      const png = new URL(`../../../public/news/${data.image}.png`, dir);
      expect(existsSync(svg), 'svg').toBe(true);
      expect(readFileSync(svg, 'utf8')).toContain('viewBox="0 0 1200 630"');
      expect(existsSync(png), 'png').toBe(true);
      const b = readFileSync(png);
      expect(b.subarray(1, 4).toString()).toBe('PNG');
      expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([1200, 630]);
    });
    it(`${slug}: ends with the information-only disclaimer, and does not start with its own headline`, () => {
      expect(body.trim().split('\n').pop()).toMatch(/not investment advice/i);
      expect(body.trimStart().startsWith('# ')).toBe(false);
    });
  }
  it('slugs and headlines are unique', () => {
    const titles = files.map((f) => front(readFileSync(new URL(f, dir), 'utf8')).data.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
});
