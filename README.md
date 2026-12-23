# Mutual Fund Compare

A free, no-sign-up screener for Indian mutual funds, built with [Astro](https://astro.build) on
official AMFI NAV data (via [MFapi.in](https://www.mfapi.in)), plus expense ratio (TER) and AUM from AMFI's own site.

- **Screener**: every active scheme (~8,450), filter by category, plan, option, returns, SIP returns,
  volatility, drawdown, expense ratio, AUM; sort, paginate, share a link, export CSV.
- **Fund pages** (one per scheme): NAV chart, returns with peer rank, SIP returns, risk, rolling returns, costs and size (Direct vs Regular TER, AUM), FAQ.
- **Compare** up to four funds on a rebased chart.
- **Calculators** (English and Hindi): SIP, step-up SIP, lumpsum, goal SIP, SWP, CAGR, rent vs buy, car running cost, EV vs petrol, gold and silver (jewellery price, return), home, car and personal loan EMI with prepayment, fixed deposit after tax and inflation, inflation, home loan eligibility, general EMI, XIRR, fuel cost, mileage and gold SIP. Each has a table of worked answers for common amounts (`src/lib/reckoners.ts`).
- **Guides** (33, English `/learn/` and Hindi `/hi/learn/`).
- **Home page**: highest returns (1M to 5Y tabs), top funds by category, popular comparisons, calculators, guides and an FAQ (`src/lib/home.ts`, `src/data/home.ts`).
- **Government schemes** (English and Hindi, `/schemes/`, `/hi/schemes/`): PPF, Sukanya Samriddhi, SCSS, NSC, KVP and Post Office MIS, RD and FD calculators with the notified rates. Rates are updated by hand each quarter; see `docs/DATA.md`.
- **Guides**: 16 plain-language articles with FAQs and JSON-LD.
- Category and fund-house pages, methodology page, sitemap, light and dark themes.

Everything is static: a nightly job builds the data and the site and deploys it. There is no server
and no database.

## Quick start

Requires Node 22.18 or newer.

```bash
npm install
npm run data:build -- --limit=150   # small real dataset (full run: see below)
npm run dev                          # http://localhost:4321
```

A full data build downloads ~8,450 histories once (about 10 minutes, cached afterwards):

```bash
npm run data:build
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Build all pages into `dist/` (about 25 s for ~8,600 pages) |
| `npm run test:sample` | Run the link, stage and browser checks on 400 funds, as CI does (CI has only a sample, so a test that expects a particular fund can fail there). Needs the NAV files from `data:build`; your full data is put back afterwards. Run it before pushing |
| `npm run news:image` | Make the 1200x630 PNG copy of each news featured image that has none. See [docs/NEWS.md](docs/NEWS.md) |
| `npm run data:build` | Download AMFI and MFapi data, compute everything. Flags in [docs/DATA.md](docs/DATA.md) |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Build a 30-page sample and run the browser tests (Playwright) |
| `npm run typecheck` | Generates Astro's types, then runs `tsc` |
| `npm run lint` | ESLint, including the rule that every exported function has TSDoc |
| `npm run check:site` | After a build: broken links, duplicate titles, missing descriptions, invalid JSON-LD |

## How it is organised

```
scripts/
  build-data.ts            pipeline entry point
  pipeline/                AMFI parser, classifier, cached MFapi client, metrics, chart thinning
  check-site.mjs           post-build link / SEO checker
  serve-dist.mjs           tiny foreground static server used by the e2e tests
src/
  lib/calc/                the maths: dates, series, returns, XIRR, SIP, risk, rolling, splits, downsample
  lib/screener/            pure filter / sort / paginate / URL state / CSV (no UI code)
  lib/                     calculators, compare, format, seo (JSON-LD), faq, data (build-time loader)
  components/              Preact islands (screener, compare, charts, calculators) and Astro components
  pages/                   index, fund/[slug], category/[slug], amc/[slug], compare, tools/*, learn/*, ...
  content/learn/           the guides (Markdown)
  content/pages/           methodology, about, privacy, disclaimer (Markdown)
tests/                     unit tests; e2e/ has the browser tests
docs/                      DATA, CACHING, DESIGN, DEPLOY, NEWS
```

## The rules this project follows

- **Numbers must be right.** All maths is in `src/lib/calc/`, pure and tested with hand-calculated
  cases, plus a cross-check against an independent Python implementation on real NAV data
  (`scripts/crosscheck_reference.py`). Chart percentages come from the same function as the tables.
  See the [methodology](src/content/pages/methodology.md).
- **Bad data is handled, not hidden.** Unit splits are adjusted, one-day glitches removed, unexplained
  jumps cut off, and the fund page says so.
- **A missing value is a dash, never zero.** That includes expense ratio and AUM, which come from AMFI's own APIs and are optional in the build.
- **The browser makes one data request** (`screener.json`, about 316 KB compressed) and never calls MFapi.
- **Every data view has loading, error and empty states.**
- **Every exported function has TSDoc**, enforced by lint.

## Documentation

[DATA](docs/DATA.md) · [CACHING](docs/CACHING.md) · [DESIGN](docs/DESIGN.md) · [DEPLOY and ads](docs/DEPLOY.md) · [NEWS](docs/NEWS.md) ·
[Methodology](src/content/pages/methodology.md)

## Before you monetise

AMFI's terms limit use of its data to personal, non-commercial use unless agreed in writing. Read
[docs/DEPLOY.md](docs/DEPLOY.md#data-licensing-read-this-before-you-monetise) before enabling ads.

## Disclaimer

Educational information only, not investment advice. Mutual fund investments are subject to market risks.
