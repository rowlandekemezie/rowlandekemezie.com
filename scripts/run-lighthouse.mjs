// Lighthouse, two ways.
//
//   node scripts/run-lighthouse.mjs [url]       one run, four category scores (by hand)
//   node scripts/run-lighthouse.mjs --ci [--runs N] [--base URL]
//
// --ci is AT-74 (docs/portal/DESIGN-2.md F17): it serves dist/ gzipped on a local port (as
// Cloudflare serves it compressed), runs Lighthouse's default mobile config with simulated
// throttling N times (default 3) on /, /writing/, /projects/, /about/, the Percy post and the CDN
// post, and gates the medians: performance >= 0.98, LCP <= 2,000 ms (<= 1,200 ms on /, where the
// LCP element must be #gateway-heading or .gateway-lede), TBT <= 50 ms, CLS <= 0.01. It needs Chrome: CHROME_PATH,
// or Chrome in the usual places. Exit 1 on any miss.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { serveDist } from './lib/serve-dist.mjs';

const DEFAULT_URL = 'http://127.0.0.1:4326/';
const LIGHTHOUSE_BIN = resolve(process.cwd(), 'node_modules', '.bin', 'lighthouse');
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/google-chrome',
].filter(Boolean);
const CI_PATHS = [
  '/',
  '/writing/',
  '/projects/',
  '/about/',
  '/posts/improving-your-visual-review-with-percy/',
  '/posts/building-a-cdn-on-s3-compatible-object-storage/',
];
const CI_GATES = { performance: 0.98, lcp: 2000, homeLcp: 1200, tbt: 50, cls: 0.01 };

function resolveChromePath() {
  const chromePath = CHROME_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!chromePath) {
    throw new Error('Unable to locate Chrome. Set CHROME_PATH or install Google Chrome.');
  }

  return chromePath;
}

function formatScore(score) {
  return `${Math.round(score * 100)}`;
}

function normalizeUrl(input) {
  if (input.includes('://')) {
    const parsed = new URL(input);
    if (!parsed.pathname || parsed.pathname === '') {
      parsed.pathname = '/';
    }
    return parsed.toString();
  }

  return input;
}

/** Observed FCP and LCP, and the requests that started before the observed LCP (simulate counts them). */
function lcpEvidence(report) {
  const metrics = report.audits.metrics?.details?.items?.[0] ?? {};
  const observed = metrics.observedLargestContentfulPaint ?? 0;
  const requests = (report.audits['network-requests']?.details?.items ?? [])
    .filter((request) => request.networkRequestTime <= observed)
    .map((request) => `${request.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 48)}@${Math.round(request.networkRequestTime)}`);
  return `observed FCP ${Math.round(metrics.observedFirstContentfulPaint ?? 0)} ms, LCP ${Math.round(observed)} ms; simulated FCP ${Math.round(metrics.firstContentfulPaint ?? 0)} ms; before LCP: ${requests.join(' ')}`;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
}

// Async on purpose: in --ci mode the local server lives in this process, and a synchronous child
// would block it from answering Lighthouse's requests.
const running = new Set();

async function lighthouseJson(url, chromePath, extra = []) {
  const tempDir = mkdtempSync(join(tmpdir(), 'lighthouse-'));
  const outputPath = join(tempDir, 'report.json');
  try {
    const child = spawn(
      LIGHTHOUSE_BIN,
      [
        url,
        `--chrome-path=${chromePath}`,
        '--output=json',
        `--output-path=${outputPath}`,
        '--quiet',
        '--chrome-flags=--headless=new --no-sandbox --disable-gpu',
        ...extra,
      ],
      { stdio: ['ignore', 'ignore', 'inherit'] }
    );
    running.add(child);
    const status = await new Promise((done) => {
      child.on('error', () => done(1));
      child.on('close', (code) => done(code));
    });
    running.delete(child);
    if (status !== 0) throw new Error(`lighthouse exited ${status} on ${url}`);
    return JSON.parse(readFileSync(outputPath, 'utf8'));
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

async function ci(argv) {
  // Lighthouse closes the Chrome it launched on SIGINT, so pass interrupts on as SIGINT.
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.once(signal, () => {
      for (const child of running) child.kill('SIGINT');
      setTimeout(() => process.exit(signal === 'SIGINT' ? 130 : 143), 3000).unref();
    });
  }
  const runs = Number(argv[argv.indexOf('--runs') + 1]) || 3;
  const baseIndex = argv.indexOf('--base');
  const chromePath = resolveChromePath();
  const server = baseIndex >= 0 ? null : await serveDist();
  const origin = baseIndex >= 0 ? argv[baseIndex + 1].replace(/\/+$/, '') : server.origin;
  const failures = [];
  try {
    for (const path of CI_PATHS) {
      const samples = [];
      for (let run = 0; run < runs; run += 1) {
        const report = await lighthouseJson(`${origin}${path}`, chromePath, ['--only-categories=performance', '--throttling-method=simulate']);
        samples.push({
          performance: report.categories.performance.score,
          lcp: report.audits['largest-contentful-paint'].numericValue,
          tbt: report.audits['total-blocking-time'].numericValue,
          cls: report.audits['cumulative-layout-shift'].numericValue,
          // Lighthouse 13 reports the LCP node in lcp-breakdown-insight; older versions in largest-contentful-paint-element.
          // The H1 or the lede (2 Jan 2027, the owner's choice): the two-sentence lede of 22 Dec 2026 covers
          // more of a 412 px phone than the name (28,345 vs 20,644 px²), so Chrome can pick it. Both are
          // text in the server-rendered HTML with no image or script behind them, which is what the rule guards.
          heading: /gateway-(heading|lede)/.test(JSON.stringify((report.audits['lcp-breakdown-insight'] ?? report.audits['largest-contentful-paint-element'])?.details ?? {})),
          why: lcpEvidence(report),
        });
      }
      const result = {
        performance: median(samples.map((sample) => sample.performance)),
        lcp: median(samples.map((sample) => sample.lcp)),
        tbt: median(samples.map((sample) => sample.tbt)),
        cls: median(samples.map((sample) => sample.cls)),
      };
      const lcpGate = path === '/' ? CI_GATES.homeLcp : CI_GATES.lcp;
      const misses = [
        result.performance < CI_GATES.performance && `performance ${result.performance} < ${CI_GATES.performance}`,
        result.lcp > lcpGate && `LCP ${Math.round(result.lcp)} ms > ${lcpGate}`,
        result.tbt > CI_GATES.tbt && `TBT ${Math.round(result.tbt)} ms > ${CI_GATES.tbt}`,
        result.cls > CI_GATES.cls && `CLS ${result.cls.toFixed(3)} > ${CI_GATES.cls}`,
        path === '/' && !samples.every((sample) => sample.heading) && 'LCP element is not #gateway-heading or .gateway-lede in every run',
      ].filter(Boolean);
      console.log(
        `${misses.length ? 'FAIL' : 'PASS'} ${path}: median of ${runs}: performance ${result.performance}, ` +
          `LCP ${Math.round(result.lcp)} ms, TBT ${Math.round(result.tbt)} ms, CLS ${result.cls.toFixed(3)}` +
          (misses.length ? ` (${misses.join('; ')})` : '')
      );
      if (misses.length) {
        failures.push(path);
        // What the simulated LCP waited for, so a CI-only miss can be read from the log.
        for (const sample of samples) console.log(`  ${sample.why}`);
      }
    }
  } finally {
    await server?.close();
  }
  console.log(failures.length ? `\nLighthouse gate failed on ${failures.join(', ')}.` : '\nLighthouse gate passed.');
  if (failures.length) process.exitCode = 1;
}

function main() {
  if (process.argv.includes('--ci')) return ci(process.argv.slice(2));
  const url = normalizeUrl(process.argv[2] ?? DEFAULT_URL);
  const chromePath = resolveChromePath();
  const tempDir = mkdtempSync(join(tmpdir(), 'lighthouse-'));
  const outputPath = join(tempDir, 'report.json');

  try {
    const categoryArgs = CATEGORIES.flatMap((category) => [`--only-categories=${category}`]);

    execFileSync(
      LIGHTHOUSE_BIN,
      [
        url,
        `--chrome-path=${chromePath}`,
        ...categoryArgs,
        '--output=json',
        `--output-path=${outputPath}`,
        '--quiet',
        '--chrome-flags=--headless=new --no-sandbox --disable-gpu',
      ],
      { stdio: 'inherit' }
    );

    const report = JSON.parse(readFileSync(outputPath, 'utf8'));
    const finalUrl = report.finalDisplayedUrl || report.finalUrl || url;

    if (finalUrl.includes('cloudflareaccess.com')) {
      console.error('\nLighthouse audited a Cloudflare Access login page instead of the target site.');
      console.error(`Requested URL: ${url}`);
      console.error(`Final URL:     ${finalUrl}`);
      console.error(
        'Make the preview public, use an authenticated browser session, or audit a local preview URL instead.'
      );
      process.exitCode = 2;
      return;
    }

    const scores = {
      performance: report.categories.performance.score,
      accessibility: report.categories.accessibility.score,
      bestPractices: report.categories['best-practices'].score,
      seo: report.categories.seo.score,
    };

    console.log('\nLighthouse scores');
    console.log(`Performance:    ${formatScore(scores.performance)}`);
    console.log(`Accessibility:  ${formatScore(scores.accessibility)}`);
    console.log(`Best Practices: ${formatScore(scores.bestPractices)}`);
    console.log(`SEO:            ${formatScore(scores.seo)}`);
    console.log(`Final URL:      ${finalUrl}`);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

await main();
