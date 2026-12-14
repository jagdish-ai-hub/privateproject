import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { robotsTxt } from '../lib/robots.ts';
import { TOOLS } from '../lib/tools.ts';

/** robots.txt: allow everything, name the AI crawlers, describe the site, and point at the sitemap index and /llms.txt (needs `site` in astro.config). */
export const GET: APIRoute = async ({ site }) => {
  const base = site?.toString() ?? 'https://mf-screener.example.com/';
  const guides = (await getCollection('learn')).length;
  return new Response(robotsTxt(base, { calculators: TOOLS.length, guides }), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
};
