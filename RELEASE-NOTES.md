Quotes on Don — release notes for the public launch

Implemented in this release
- Added @astrojs/check as a pinned dev dependency; `npm run check` now runs in CI.
- Gave every page an h1 (the home and quote pages had none) plus a shared
  `.visually-hidden` utility.
- Social preview: a real 1200x630 PNG (`public/og-card.png`) generated from the 2018
  logo lockup, with og:image dimensions/type/alt and twitter:card switched back to
  `summary_large_image`. The previous og:image was an SVG, which most social scrapers
  ignore.
- Fonts are now self-hosted. The site still sets quotes and headings in Exo 2 and body
  copy in Inter, but both are served from our own origin out of `public/fonts/`
  (latin subsets, woff2, OFL 1.1 in `public/fonts/OFL.txt`) with preloads for the
  faces that paint above the fold. Previously the page pulled them from
  fonts.googleapis.com / fonts.gstatic.com — a third-party request on every visit.
  Dropping the families entirely was the alternative; self-hosting keeps the type
  identity the site's look depends on.
- Quote-index fetches now check HTTP status and, on failure, tell the visitor instead
  of silently doing nothing (home rotation, /random/, and the archive).
- Escaped source URLs before they are interpolated into archive cards.
- `scripts/release-verify.mjs` (new) covers what the smoke suite cannot see: fonts
  resolved from our own origin, zero third-party requests, the social image being a
  served PNG, absolute og:image, h1 presence, and canonical host.

External release prerequisite
- Squarespace DNS. See LAUNCH.md. Until the four apex A records and the www CNAME are
  added, quotesondon.com does not resolve and the Pages preview URL redirects to it, so
  the site has no reachable address at all. This needs a human login at Squarespace.

Verification (this commit)
- npm run check: PASS (0 errors, 0 warnings; 1 existing hint in tools/dashboard.mjs).
- npm test: PASS (15 tests; packet freshness check passed).
- npm run build: PASS (19 static pages; the existing eight caution warnings for
  widely-reported quotes still print and do not fail the build).
- scripts/browser-check.mjs: PASS (15/15) against the built site on 127.0.0.1:4399.
- scripts/release-verify.mjs: PASS (13/13).
- Manual look at desktop and 390px-phone screenshots: no overflow, no overlap, display
  face confirmed rendering as Exo 2.

Playing it again locally
    npm run build
    python3 -m http.server 4399 --bind 127.0.0.1 --directory dist   # or scripts/local.sh start
    BASE=http://127.0.0.1:4399 \
      PLAYWRIGHT_PATH=~/Coding/Construction-Calc/node_modules/playwright \
      node scripts/browser-check.mjs
    BASE=http://127.0.0.1:4399 \
      PLAYWRIGHT_PATH=~/Coding/Construction-Calc/node_modules/playwright \
      node scripts/release-verify.mjs