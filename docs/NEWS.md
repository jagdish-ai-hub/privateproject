# News posts

News lives under `/news/`. Each post is one Markdown file; everything else (index, page, feed, sitemap, home page block) follows from it.

## Add a post

1. **Write the file** `src/content/news/<slug>.md`. The file name is the slug and the address (`/news/<slug>/`). Front matter (all required):

   ```yaml
   ---
   title: "Headline (also the page H1 and the NewsArticle headline; 110 characters at most)"
   description: "Meta description and the summary on the index, home page and feed (50 to 170 characters; keep it under about 155)"
   datePublished: "2026-12-23"
   dateModified: "2026-12-23"      # change it when the facts are re-checked; it also sets the sitemap lastmod
   author: "Jagdish"               # optional, default Jagdish
   image: "direct-plan-default"    # file name (no extension) of the featured image in public/news/
   imageAlt: "What the picture shows"
   links:                          # optional: the sidebar box "Check it yourself"; the site's own pages only
     - { label: "SIP calculator", href: "/tools/sip-calculator/" }
   ---
   ```

   The body starts after the front matter. Do not repeat the headline as `# Title`; the page prints it. Use `##` for sections. End the body with the information-only line in italics (`*This is for information only and is not investment advice.*`). A unit test checks that line is last.

2. **Featured image**: put the 1200x630 SVG at `public/news/<image>.svg`, then run `npm run news:image` to make `public/news/<image>.png` (the PNG is what link previews, og:image and twitter:image, and the structured data use). Commit both. To redraw one, change the SVG and run `node scripts/news-image.mjs <image>`.

3. **Check**: `npm test` (front matter, both image files and their size, disclaimer last), `npm run build`, `npm run check:site`, `npm run test:e2e`.

4. **Deploy** the usual way (`docs/DEPLOY.md`), then in Search Console use URL Inspection → Request indexing on the new post and on `/news/`. `npm run indexnow` also tells Bing and others.

Nothing else needs editing: the index page, the home page "Latest news" block (newest three), the RSS feed and the sitemap are built from the posts.

## What each page has

- **`/news/`**: every post, newest first (same-day posts by title), each with picture, date and summary. Plain HTML apart from Google's button script (below).
- **`/news/<slug>/`**: picture, headline, "By <author> · Published <date>" (plus "Updated" when `dateModified` differs), the article, a link back to all news. JSON-LD `NewsArticle` (headline, description, datePublished, dateModified, author, image as the PNG, publisher) and `BreadcrumbList`. `og:type` is `article` with published and modified times.
- **Google's "Add source to favorites" button** (the feature formerly called "preferred sources"; in a tinted box after the article, above the other suggestions, and below the cards on `/news/`): drawn by Google's script `https://news.google.com/swg/js/v1/publisher.js`, loaded only on news pages. If the script is blocked, a plain link to `https://www.google.com/preferences/favorites?q=mutualfundcompare.in` shows instead. A reader who adds the site sees it more often in their own Top Stories, AI features in Search and Discover. No registration. The privacy policy describes the script; keep the two in step. Component: `src/components/AddToFavorites.astro`.
- **Large pictures:** every page open to search engines carries `<meta name="robots" content="max-image-preview:large">`, so Google may show a post's picture large (held-back pages keep `noindex, follow`).
- **`/news/feed.xml`**: RSS 2.0, newest first, absolute links. Every page links to it with `<link rel="alternate" type="application/rss+xml">`.
- **Sitemap**: `/news/` and each post are in `sitemap-en-0.xml` with `lastmod` (the post's `dateModified`; for the index the newest of them). They count toward the `en` stage like the other English pages.

## Rules that carry over

- Link tools by name in the text to the site's own pages (for example `[fund comparison tool](/compare/)`), so readers can check the numbers themselves.
- Put the sources at the end of the post. Say where a figure comes from, and when it was published.
- Do not call something official unless you have read the regulator's own text; say "press reports" otherwise.
