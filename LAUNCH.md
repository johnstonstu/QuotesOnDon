# Launching quotesondon.com

Status as of this commit: the site is built, tested, and deployed by GitHub Actions to
GitHub Pages. The only thing standing between it and the public internet is four DNS
records at Squarespace, which needs a human login.

Cost after launch: $0/month hosting (GitHub Pages, public repo). The only recurring charge
is the existing Squarespace domain renewal. Do not transfer the domain.

## What is already done

- GitHub Pages is enabled on `johnstonstu/QuotesOnDon` with source = GitHub Actions and
  custom domain = `quotesondon.com`; `public/CNAME` carries the domain marker.
- `.github/workflows/deploy.yml` builds with `SITE_URL=https://quotesondon.com` and
  publishes `dist/` on every push to `main`. Recent runs: success.
- `quotesondon.com` currently has **no** A/AAAA/CNAME answer, and because the Pages site
  is configured with a custom domain, `johnstonstu.github.io/QuotesOnDon/` 301-redirects
  to `http://quotesondon.com/` — so there is no working URL anywhere until step 3 below.

## The one remaining step (Squarespace DNS)

Squarespace → Domains → `quotesondon.com` → DNS Settings. First screenshot/export the
current records. **Preserve every MX and TXT record** (mail and domain verification), and
delete only parking / old-web-host A, AAAA, or CNAME records that conflict.

| Type  | Host | Value               |
| ----- | ---- | ------------------- |
| A     | @    | 185.199.108.153     |
| A     | @    | 185.199.109.153     |
| A     | @    | 185.199.110.153     |
| A     | @    | 185.199.111.153     |
| CNAME | www  | johnstonstu.github.io |

Do not point `www` at a repo path (`.../QuotesOnDon`). Do not change nameservers. Do not
transfer the domain. Leave any email records alone.

## Then verify (5–30 minutes after the records are saved)

```bash
dig +short quotesondon.com A          # expect the four 185.199.x addresses
dig +short www.quotesondon.com CNAME   # expect johnstonstu.github.io
curl -sSI https://quotesondon.com/ | head -3
curl -sSI https://www.quotesondon.com/ | head -3
```

In GitHub → Settings → Pages: wait until the domain check goes green, then tick
**Enforce HTTPS**. Re-run `curl -sSI http://quotesondon.com/` and confirm a 301 to HTTPS.

Spot-check over HTTPS: `/`, `/quotes/`, one deep link such as `/quotes/fifth-avenue/`,
`/random/`, `/about/`, `/status/`, `/rss.xml`, `/sitemap-index.xml`, `/robots.txt`, a 404
URL, and quote rotation + archive search in the browser.

## Rollback

Restore the previous Squarespace web records (that export you took), or clear the custom
domain in GitHub Pages settings. Keep the Squarespace website plan active until the new
endpoint has passed verification — only then decide whether the website subscription is
still needed. Domain registration/renewal must stay regardless.

## Known non-blockers

- 8 widely-reported quotes have no located primary source; the site labels them
  "WIDELY REPORTED — NO LOCATED PRIMARY SOURCE" on purpose. Editorial follow-up, not a
  launch blocker.
- One unused-variable hint in `tools/dashboard.mjs` (dev-only tooling).