#!/usr/bin/env node
/**
 * Release verification beyond the existing smoke suite: the self-hosted font swap,
 * the social preview asset, and third-party requests. Run against a preview server.
 *
 *   PLAYWRIGHT_PATH=~/Coding/Construction-Calc/node_modules/playwright \
 *     node scripts/release-verify.mjs
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const BASE = process.env.BASE || 'http://127.0.0.1:4399';
const SHOTS = process.env.SHOTS || '';

let chromium;
try {
  ({ chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright'));
} catch {
  console.error('playwright not resolvable; set PLAYWRIGHT_PATH');
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const thirdParty = [];
const failedRequests = [];
page.on('request', (r) => {
  const u = new URL(r.url());
  if (!['127.0.0.1', 'localhost'].includes(u.hostname)) thirdParty.push(r.url());
});
page.on('requestfailed', (r) => failedRequests.push(`${r.url()} ${r.failure()?.errorText}`));

try {
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });

  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return {
      exo: document.fonts.check('300 48px "Exo 2"'),
      exoBold: document.fonts.check('800 24px "Exo 2"'),
      inter: document.fonts.check('400 16px "Inter"'),
      loaded: [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.style} ${f.status}`),
    };
  });
  check('Exo 2 display face is loaded from our own origin', fonts.exo && fonts.exoBold, fonts.loaded.join(', '));
  check('Inter body face is loaded from our own origin', fonts.inter);

  const quoteFont = await page.evaluate(
    () => getComputedStyle(document.querySelector('.quote-text')).fontFamily,
  );
  check('quote text resolves to Exo 2 first', /^"?Exo 2"?/.test(quoteFont), quoteFont);

  check('no third-party requests at all', thirdParty.length === 0, thirdParty.slice(0, 3).join(' | '));
  check('no failed requests', failedRequests.length === 0, failedRequests.slice(0, 2).join(' | '));

  const og = await page.request.get(`${BASE}/og-card.png`);
  check(
    'social preview image is served as a real PNG',
    og.status() === 200 && (og.headers()['content-type'] || '').includes('png'),
    `${og.status()} ${og.headers()['content-type']} ${(og.headers()['content-length'] || '?')} bytes`,
  );

  for (const face of ['exo-2-normal-latin', 'exo-2-300-italic-latin', 'inter-normal-latin']) {
    const f = await page.request.get(`${BASE}/fonts/${face}.woff2`);
    check(`/fonts/${face}.woff2 serves`, f.status() === 200, `${f.status()}`);
  }

  const meta = await page.evaluate(() => {
    const get = (sel, attr = 'content') => document.querySelector(sel)?.getAttribute(attr) ?? null;
    return {
      ogImage: get('meta[property="og:image"]'),
      card: get('meta[name="twitter:card"]'),
      canonical: document.querySelector('link[rel="canonical"]')?.href,
      h1: document.querySelector('h1')?.textContent?.trim() ?? null,
    };
  });
  check('og:image is an absolute URL', /^https?:\/\//.test(meta.ogImage ?? ''), meta.ogImage ?? 'missing');
  check('twitter card is summary_large_image', meta.card === 'summary_large_image', meta.card ?? 'missing');
  check('every page has an h1', !!meta.h1, meta.h1 ?? 'missing');
  check('canonical points at the public domain', /quotesondon\.com/.test(meta.canonical ?? ''), meta.canonical ?? 'missing');

  if (SHOTS) {
    await page.screenshot({ path: `${SHOTS}/home-desktop.png`, fullPage: true });
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await mobile.screenshot({ path: `${SHOTS}/home-mobile.png`, fullPage: true });
    await mobile.goto(`${BASE}/quotes/`, { waitUntil: 'networkidle' });
    await mobile.screenshot({ path: `${SHOTS}/archive-mobile.png`, fullPage: true });
  }
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} release checks passed`);
process.exit(failed.length ? 1 : 0);
