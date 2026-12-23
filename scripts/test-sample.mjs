// Run the build, link check, stage check and browser tests on a small sample of funds, as CI does.
// CI builds its data with `--limit=400` (every Nth active fund), so a test that expects a particular fund can pass on
// the full data and fail there. This takes the same every-Nth sample from the local data, runs the checks, and puts the
// full data back. It is close to CI's sample, not identical (CI samples that day's AMFI list).
// Usage: npm run test:sample            (400 funds)
//        npm run test:sample -- 200     (another size)
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const DATA = 'public/data/screener.json';
const EXTRA = 'data/generated/extra.json'; // optional; its arrays line up with the rows of screener.json
const size = Number(process.argv[2] ?? 400);
if (!Number.isInteger(size) || size < 1) throw new Error('The sample size must be a whole number above 0');
if (!existsSync(DATA)) throw new Error(`${DATA} not found. Run \`npm run data:build\` first.`);
const files = [DATA, EXTRA].filter((f) => existsSync(f));
for (const f of files) {
  if (existsSync(`${f}.full`)) throw new Error(`${f}.full exists: an earlier run was stopped. Move it back over ${f} first.`);
}

const data = JSON.parse(readFileSync(DATA, 'utf8'));
const count = data.count;
const keep = size < count ? Array.from({ length: size }, (_, k) => Math.floor((k * count) / size)) : Array.from({ length: count }, (_, i) => i);
/** Keep only the sampled rows of every per-fund array, at any depth (metrics and ranks are nested objects). */
const sample = (value) => {
  if (Array.isArray(value)) return value.length === count ? keep.map((i) => value[i]) : value;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === 'dict' ? v : sample(v)]));
  return value;
};

const restore = () => { for (const f of files) if (existsSync(`${f}.full`)) renameSync(`${f}.full`, f); };
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { restore(); process.exit(1); });

const run = (command, env = {}) => {
  console.log(`\n> ${command}`);
  const r = spawnSync(command, { shell: true, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`failed: ${command}`);
};

let failed = false;
try {
  for (const f of files) {
    const rows = f === DATA ? { ...sample(data), count: keep.length } : sample(JSON.parse(readFileSync(f, 'utf8')));
    copyFileSync(f, `${f}.full`);
    writeFileSync(f, JSON.stringify(rows));
  }
  console.log(`Testing with ${keep.length} of ${count} funds.`);
  const missing = keep.filter((i) => !existsSync(`public/data/nav/${data.code[i]}.json`)).length;
  if (missing) console.warn(`WARNING: ${missing} sampled funds have no price history in public/data/nav/; chart tests may fail for that reason alone. Run \`npm run data:build\`.`);
  run('npx astro build', { INDEX_STAGE: 'all', MAX_FUND_PAGES: '30' });
  run('node scripts/check-site.mjs --sample');
  run('node scripts/check-stages.mjs');
  run('npx playwright test --trace off');
} catch (e) {
  console.error(`\n${e.message}`);
  failed = true;
} finally {
  restore();
  console.log('Full data restored. Rebuild before using dist/.');
}
process.exit(failed ? 1 : 0);
