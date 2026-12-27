# Cloudflare Deployment Plan

Phase 1 targets a static Astro deploy on Cloudflare Pages.

## Platform decisions

- Hosting: Cloudflare Pages
- Build command: `pnpm install --frozen-lockfile && pnpm build`
- Output directory: `dist`
- Production domain: `rowlandekemezie.com`
- Production analytics: Cloudflare Web Analytics
- Preview model: Git-connected preview deployments for the migration branch, `feat/*`, `concept/*`, and PRs

## Current production state

As verified on `2026-10-09`, the apex domain is served by Cloudflare Pages (`server: cloudflare`).

Outstanding DNS work:

- `www.rowlandekemezie.com` still resolves to `rowlandbits.netlify.com.`, so HTTPS on `www` fails with a certificate mismatch.
- Fix: in the Cloudflare dashboard, point `www` at the Pages project (add it as a custom domain, or use a proxied CNAME to `rowlandekemezie.com`). `public/_worker.js` already 301-redirects any `www` request it receives to the apex domain.

## Repository wiring

- Until the Astro migration is complete, keep the long-lived migration work on `feat/astro-migration-foundation`.
- Keep `develop` untouched as the current integration branch.
- Attach the Pages project to this repository.
- Use preview deployments from `feat/astro-migration-foundation`, task branches under `feat/*`, and exploratory branches under `concept/*` while parity work continues.
- When the migration is complete, merge the migration branch into `develop` and switch the Pages production branch to `develop`.

## Cloudflare Pages settings

- Framework preset: `Astro`
- Build command: `pnpm install --frozen-lockfile && pnpm build`
- Build output directory: `dist`
- Root directory: `/`
- Node.js version: `22`

The repo now includes `wrangler.jsonc` so direct `wrangler pages deploy` commands use the same build output contract.
The repo also includes `.nvmrc` pinned to `22.23`. Astro requires Node `>=22.23.4`, so a bare `22` lets `nvm use` pick an older installed 22.x that cannot build the site. CI reads the same file through `node-version-file`, so local and CI builds stay on one version.

## Headers and caching

The static response policy is defined in `public/_headers`.

- Security headers:
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - restrictive `Permissions-Policy`
- Cache policy:
  - HTML routes use `Cache-Control: public, max-age=0, must-revalidate`
  - immutable caching for `/logos/*`
  - short-lived caching for XML feeds and `robots.txt`

If a future phase adds a strict CSP, it must account for:

- Cloudflare Web Analytics beacon domains
- remote post cover images

If Cloudflare Web Analytics auto-injection is enabled, do not add `Cache-Control: no-transform` to HTML responses. Cloudflare's automatic script injection will not run through `no-transform`.

## Analytics

Phase 1 replaces Universal Analytics with Cloudflare Web Analytics.

- If the site is proxied through Cloudflare, enable Web Analytics auto-injection in the dashboard.
- If auto-injection is unavailable, set `PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN` to enable the manual beacon snippet already supported by the Astro layout.
- Set `KIT_API_KEY` and `KIT_FORM_ID` to enable the subscribe form against Kit's API.
- `KIT_API_KEY` should be configured as a secret environment variable in Cloudflare Pages.
- `KIT_FORM_ID` should be the numeric Kit form id the footer card should add subscribers to.
- UI-only validation works in `astro dev`, but actual subscribe submissions to `/api/subscribe` require the Cloudflare Pages runtime because the route is handled by `public/_worker.js` in advanced mode.
- If the token is unset, the rebuilt site ships without analytics rather than carrying forward Universal Analytics.
- Do not reintroduce GA Universal Analytics.

## Cutover checklist

1. Keep the existing site live while the migration branch is in preview.
2. Verify route parity for `/`, `/writing/`, `/projects/`, `/posts/:slug/`, `/about/`, `/tags/*`, and `/categories/*`, including the `/pages/about/` redirect and the `/page/:number/` redirect to `/writing/`.
3. Confirm RSS, sitemap, `robots.txt`, image assets, article email links, and analytics behavior in preview.
4. Confirm the Cloudflare Pages project is configured for the custom domain and TLS is active.
5. Change DNS only after parity sign-off:
   - move the apex from the current Netlify IPs to the Cloudflare-managed target
   - move `www` away from `rowlandbits.netlify.com.` to the Cloudflare-managed target
6. Validate the production domain after DNS propagation:
   - home, post, page, tag, and category routes
   - feed and sitemap endpoints
   - article email links
   - expected response-header policy from `_headers`
7. Enable Cloudflare Web Analytics after the domain is proxied, or confirm the manual beacon token is set.

## Rollback

If cutover fails:

1. Revert the apex DNS back to the Netlify IPs:
   - `52.52.192.191`
   - `13.52.188.95`
2. Revert the `www` record back to `rowlandbits.netlify.com.`
3. If the failure is branch-specific rather than DNS-specific, move the Pages production branch away from the migration target.
4. Leave the migration branch deployed only as preview.
5. Fix the regression on `feat/astro-migration-foundation` and re-run verification before another cutover.
