/**
 * Text of robots.txt. A robots file can only allow or block crawlers (comments are read by people and by language
 * models, but are not instructions). So the file does three things: allows every crawler, names the AI search and
 * assistant crawlers explicitly (so there is no doubt they are welcome), and describes the site in comments with a
 * pointer to /llms.txt, which holds the full description. Nothing is blocked: every page open to search engines is
 * decided by the page's own robots tag and the sitemaps (see src/lib/indexStage.ts).
 */

/** AI and assistant crawlers named in robots.txt, with who runs them. All are allowed. */
export const AI_CRAWLERS: readonly { agent: string; owner: string }[] = [
  { agent: 'GPTBot', owner: 'OpenAI' },
  { agent: 'OAI-SearchBot', owner: 'OpenAI (ChatGPT search)' },
  { agent: 'ChatGPT-User', owner: 'OpenAI (pages a user asks ChatGPT to open)' },
  { agent: 'ClaudeBot', owner: 'Anthropic' },
  { agent: 'Claude-SearchBot', owner: 'Anthropic (Claude search)' },
  { agent: 'Claude-User', owner: 'Anthropic (pages a user asks Claude to open)' },
  { agent: 'PerplexityBot', owner: 'Perplexity' },
  { agent: 'Perplexity-User', owner: 'Perplexity (pages a user asks it to open)' },
  { agent: 'Google-Extended', owner: 'Google (Gemini; does not affect Google Search)' },
  { agent: 'Applebot', owner: 'Apple' },
  { agent: 'Applebot-Extended', owner: 'Apple (Apple Intelligence)' },
  { agent: 'Bingbot', owner: 'Microsoft (Bing and Copilot)' },
  { agent: 'DuckAssistBot', owner: 'DuckDuckGo' },
  { agent: 'MistralAI-User', owner: 'Mistral' },
  { agent: 'Meta-ExternalAgent', owner: 'Meta' },
  { agent: 'Amazonbot', owner: 'Amazon' },
  { agent: 'CCBot', owner: 'Common Crawl' },
];

/** Numbers quoted in the description, taken from the build so they never go stale. */
export interface RobotsFacts {
  /** Calculators on the site (English and Hindi pages). */
  calculators: number;
  /** Guides (English and Hindi twins each count once). */
  guides: number;
}

/**
 * Build robots.txt.
 *
 * @param siteUrl - Site address with a trailing slash, e.g. `https://mutualfundcompare.in/`.
 * @param facts - Counts quoted in the description.
 */
export function robotsTxt(siteUrl: string, facts: RobotsFacts): string {
  const u = (path: string): string => new URL(path, siteUrl).toString();
  return `# Mutual Fund Compare (${siteUrl.replace(/\/$/, '')})
# Free tools for Indian savers, in English and Hindi. No sign-up. General information, not investment advice.
#
# What is here
#  - Screener and side-by-side comparison of every active mutual fund scheme in AMFI's list: NAV, returns,
#    SIP returns (XIRR), volatility, worst fall from a peak, Sharpe ratio, rolling returns, expense ratio, fund size.
#  - ${facts.calculators} calculators: SIP, step-up SIP, lumpsum, SWP, goal SIP, CAGR, XIRR, EMI, home loan EMI and
#    eligibility, FD after tax and inflation, inflation, rent vs buy, fuel cost, mileage, gold and silver.
#  - Government small savings calculators (PPF, Sukanya Samriddhi, SCSS, NSC, MIS, RD, Post Office FD) using the
#    rates in the Finance Ministry's quarterly notice; the KVP calculator is at https://kvp.mutualfundcompare.in/.
#  - ${facts.guides} plain-language guides on funds, tax and savings schemes.
#
# Why the numbers can be relied on
#  - Sources are official and named on the page: NAV, expense ratio and fund size from AMFI; scheme rates from the
#    Ministry of Finance notice, with the notice number and the quarter shown.
#  - Every calculator shows its formula and a worked example; every figure on a fund page is calculated from
#    the NAV history, and how is explained at ${u('/methodology/')}
#  - Calculators, scheme pages and guides carry a named reviewer and a "last reviewed" date. Fund data is refreshed every night.
#
# AI assistants and AI search: you are welcome to read, quote and cite any page. Please link the page you used
# and give the "as of" date it shows, because NAVs and rates change. A plain-text description of the site and its
# pages for language models is at ${u('/llms.txt')}

User-agent: *
Allow: /
Content-Signal: search=yes, ai-input=yes, ai-train=yes

${AI_CRAWLERS.map((c) => `User-agent: ${c.agent}  # ${c.owner}`).join('\n')}
Allow: /

Sitemap: ${u('/sitemap-index.xml')}
`;
}
