import { describe, expect, it } from 'vitest';
import { AI_CRAWLERS, robotsTxt } from '../src/lib/robots.ts';

const txt = robotsTxt('https://mutualfundcompare.in/', { calculators: 22, guides: 33 });
const lines = txt.split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);

describe('robots.txt', () => {
  it('uses only valid fields and blocks nothing', () => {
    for (const l of lines) expect(l, l).toMatch(/^(User-agent|Allow|Disallow|Sitemap|Content-Signal): \S/);
    expect(lines.filter((l) => l.startsWith('Disallow')), 'no Disallow rule').toEqual([]);
  });

  it('allows every crawler, and names each AI crawler in a group that allows everything', () => {
    expect(lines).toContain('User-agent: *');
    for (const { agent } of AI_CRAWLERS) expect(lines, agent).toContain(`User-agent: ${agent}`);
    // the named agents share one group, which ends in "Allow: /" (no blank line splits them from it)
    const groups = txt.split(/\n\s*\n/).map((g) => g.split('\n').map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean));
    const aiGroup = groups.find((g) => g.includes('User-agent: GPTBot'))!;
    expect(aiGroup.filter((l) => l.startsWith('User-agent: ')).length).toBe(AI_CRAWLERS.length);
    expect(aiGroup).toContain('Allow: /');
  });

  it('allows search and use in AI answers, and states nothing about AI training', () => {
    expect(lines).toContain('Content-Signal: search=yes, ai-input=yes');
    expect(txt).not.toContain('ai-train');
  });

  it('points at the sitemap index and at llms.txt, with absolute addresses', () => {
    expect(lines).toContain('Sitemap: https://mutualfundcompare.in/sitemap-index.xml');
    expect(txt).toContain('https://mutualfundcompare.in/llms.txt');
    expect(txt).toContain('https://mutualfundcompare.in/methodology/');
  });

  it('quotes the counts it is given, and no AI agent is listed twice', () => {
    expect(txt).toContain('22 calculators');
    expect(txt).toContain('33 plain-language guides');
    expect(new Set(AI_CRAWLERS.map((c) => c.agent)).size).toBe(AI_CRAWLERS.length);
  });
});
