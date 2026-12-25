import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Educational guides (`/learn/*`). Each is a Markdown file in `src/content/learn/`.
 * Frontmatter drives the page title, meta description, Article JSON-LD and the FAQ block.
 */
const guideSchema = z.object({
  title: z.string().max(70),
  description: z.string().max(170),
  /** Section on the index page. */
  group: z.enum(['Basics', 'Returns and risk', 'Fund types', 'Tax', 'Government schemes', 'Planning']),
  /** Sort order within the index. */
  order: z.number(),
  /** ISO dates; `dateModified` is when the facts were last checked. */
  datePublished: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dateModified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).min(2),
  /** Slugs of related guides. */
  related: z.array(z.string()).default([]),
});

const learn = defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/learn' }), schema: guideSchema });
/** Hindi guides (`/hi/learn/*`): one file per English guide with the same file name, so slugs match. */
const learnHi = defineCollection({ loader: glob({ pattern: '**/*.md', base: './src/content/learn-hi' }), schema: guideSchema });

/** Site pages written in Markdown: methodology, about, privacy, disclaimer. */
const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string().max(70),
    description: z.string().max(170),
    /** ISO date the content was last reviewed. */
    dateModified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
});

/**
 * News posts (`/news/<slug>/`). Each is a Markdown file in `src/content/news/`, with its featured image in
 * `public/news/<image>.svg` and a 1200x630 PNG copy `public/news/<image>.png` (`npm run news:image` makes the PNG).
 * See docs/NEWS.md for how to add a post.
 */
const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    /** The headline: also the page <h1> and the NewsArticle headline (Google reads up to 110 characters). */
    title: z.string().max(110),
    /** Meta description and the summary on the index, the home page and in the feed. */
    description: z.string().min(50).max(170),
    datePublished: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    dateModified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    author: z.string().default('Jagdish'),
    /** File name (no extension) of the featured image in public/news/: <image>.svg on the page, <image>.png for link previews. */
    image: z.string().regex(/^[a-z0-9-]+$/),
    imageAlt: z.string().min(10),
    /** Links in the post's sidebar box "Check it yourself": the site's own tools and guides on the topic. */
    links: z.array(z.object({ label: z.string(), href: z.string().regex(/^\//) })).default([]),
  }),
});

export const collections = { learn, learnHi, pages, news };
