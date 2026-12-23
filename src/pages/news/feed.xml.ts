import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { rssXml } from '../../lib/news.ts';

/** RSS feed of the news at /news/feed.xml (newest first). Needs `site` in astro.config. */
export const GET: APIRoute = async ({ site }) => {
  const posts = await getCollection('news');
  return new Response(rssXml(posts, site?.toString() ?? 'https://mf-screener.example.com/'), {
    headers: { 'content-type': 'application/rss+xml; charset=utf-8' },
  });
};
