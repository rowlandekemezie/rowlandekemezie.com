# Launch Gates

The migration branch is ready to merge into `develop` only when all of these are true.

## Automated gates

- `pnpm install --frozen-lockfile` succeeds without `--ignore-scripts`
- `pnpm verify:all` passes
- GitHub Actions `Astro CI` passes on the latest branch head

## Build-artifact thresholds

These thresholds are enforced by `pnpm verify:launch-gates` against representative built routes. Raw
HTML sizes are bytes on disk; JS and CSS sizes are gzip level 9.

- `/` raw HTML must stay at or below `18,000` bytes
- `/writing/` raw HTML must stay at or below `31,000` bytes
- `/projects/` raw HTML must stay at or below `16,000` bytes
- `/about/` raw HTML must stay at or below `17,000` bytes
- the Percy post must stay at or below `34,000` bytes and Top 30 at or below `47,000` bytes raw HTML
- `/post-search.json` must stay at or below `10,000` bytes
- JS that `/` loads before idle (every first-party script it references plus their static imports) must stay at or below `7,500` bytes
- the portal page chunk (the module containing `rowland-portal-boot`) must stay at or below `1,800` bytes. Vite 8 puts its preload helper (about `880` bytes) in a separate shared chunk that the page chunk imports; that helper is counted once, in the JS-before-idle budget above
- the portal engine graph (everything reachable only through the engine's dynamic import) must stay at or below `14,336` bytes
- render-blocking CSS on `/` (every stylesheet it links plus inline `<style>` blocks, each gzipped on its own) must stay at or below `10,240` bytes
- the BaseLayout stylesheet, the one stylesheet every representative page links, must stay at or below `6,200` bytes
- representative post pages must emit canonical, Open Graph, Twitter image, and `BlogPosting` metadata

## Route and content parity

- The gateway renders at `/`: server-rendered links to every realm and the three newest essays, with no canvas in the HTML
- The writing index renders at `/writing/`: search, the five newest essays and the year-grouped archive
- Projects render at `/projects/`
- `/page/:number/` redirects permanently to `/writing/` (the worker handles it; no paginated pages are built)
- Posts render at `/posts/:slug/`
- About page renders at `/about/`, with `/pages/about/` redirecting permanently
- Tag, category, and series indexes and detail pages render
- RSS, sitemap, and `robots.txt` are present and correct

## SEO and metadata

- Post pages emit canonical URLs under `/posts/:slug/`
- Post pages emit `og:type=article`
- Post pages emit `BlogPosting` JSON-LD
- Post pages emit social image metadata that resolves to generated site assets
- Sitemap includes home, `/writing/`, `/projects/`, posts, taxonomies, series, and `/about/`
- The build output contains no Universal Analytics identifiers or Google Analytics embed assets

## Portal

These run in `pnpm verify:dist`:

- the engine chunks (`rowland-portal-boot`, `rowland-portal-engine`) never ship on any page but `/`
- the Mermaid renderer is referenced only by posts that contain a Mermaid diagram
- `/` keeps the world contract from `docs/portal/DESIGN.md` 4.1, prefetches the realm pages with speculation rules, and is the only page that does
- no built HTML, Markdown, text, XML or JSON file contains `TODO(owner)`

`pnpm check:portal` is a dev-only headless check (not in `verify:all`). Run it after `pnpm build`. It
needs a global Playwright install and prints `SKIP` without one. It covers the no-JS, reduced-motion
and software-renderer fallbacks, the forced engine (`?gl=force`: first frame, convergence, zero
frames at rest, the lip hue in both themes, hub labels against the projection oracle, no layout
shift when the page reloads inside the hub, and the Still image button hidden when the scene
cannot run), keyboard order, script counts on reading pages, a T0 timing tripwire, and axe-core
when it can be resolved.

Lighthouse on mobile `/` is run by hand with `pnpm lighthouse:local`: the LCP element is
`#gateway-heading` with LCP at or below 1.2 s, TBT at or below 150 ms and CLS at or below 0.02.
Measure it with the build served compressed (gzip or Brotli, as Cloudflare serves it): the same
build served uncompressed misses the LCP gate, so an uncompressed run is not a valid result.

## Article replies

- Generated post pages include the email reply link
- Generated post pages do not load Disqus scripts or render its thread container

## Cloudflare readiness

- `wrangler whoami` succeeds for the target account
- Cloudflare Pages project is configured with the settings in `docs/cloudflare-deploy.md`
- Preview deployment from `feat/astro-migration-foundation` renders correctly
- Cloudflare Web Analytics is enabled through dashboard auto-injection or `PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN`, or is explicitly deferred pending domain proxy cutover

## Cutover approval

- The migration branch has been reviewed
- Remaining open issues are either resolved or explicitly deferred
- Rollback steps in `docs/cloudflare-deploy.md` are still valid
