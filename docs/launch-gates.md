# Launch Gates

The migration branch is ready to merge into `develop` only when all of these are true.

## Automated gates

- `pnpm install --frozen-lockfile` succeeds without `--ignore-scripts`
- `pnpm verify:all` passes
- `pnpm check:portal` and `pnpm check:world:all` pass
- GitHub Actions `Astro CI` passes on the latest branch head: `validate`, `browsers` (Chromium, WebKit, Firefox) and `lighthouse`

## Build-artifact thresholds

These thresholds are enforced by `pnpm verify:launch-gates` against representative built routes. Raw
HTML sizes are bytes on disk; JS and CSS sizes are gzip level 9. They mirror
`docs/portal/DESIGN-2.md` §11.1 line for line; each key in the script carries its reason. "Measured"
is the build at `fade80e` plus the gate changes; a subject marked "not built" is measured as soon as
its feature ships.

| Key | Budget | Measured | Reason |
|---|---|---|---|
| `sizeBudgetBytes.home` (`/` raw HTML) | 18,000 | 12,013 | hub line, About inscription, pass control, plate data add about 1.3 KB |
| `sizeBudgetBytes.writing` (`/writing/`) | 31,000 | 28,827 | realm world markup, the handoff script and `data-plate` add about 1.3 KB |
| `sizeBudgetBytes.projects` (`/projects/`) | 20,000 (16,000 until 19 Dec 2026; 19,000 until 2 Jan 2027) | 13,962 | realm world and the proof line add about 1.4 KB; preview cards, a fourth project and the inlined poster rules add about 2.9 KB more; a fifth project, Derive, about 0.9 KB |
| `sizeBudgetBytes.about`, `percy`, `topThirty`, `searchCatalog` | 17,000; 34,000; 47,000; 10,000 | 14,373; 33,138; 44,877; 8,571 | `srcset` adds about 300 B to a post |
| `gzipBudgetBytes.homeJsBeforeIdle` (every first-party script `/` references plus static imports) | 7,500 | 7,235 | subscribe on intent frees about 665; the Search trigger (+232) and the pass control (+103) use it |
| `gzipBudgetBytes.portalPageChunk` (the module containing `rowland-portal-boot`) | 1,800 | 1,392 (+928 preload helper, counted in JS before idle) | the pass control and the `view` option fit |
| `gzipBudgetBytes.portalEngineGraph` (everything reachable through `import('./engine')`, lazy chunks included) | **21,504** (was 14,336) | 13,705 | refinement, the crossing and the realm view, plates, pull and fit gate, pendulum, passes; loads after idle, only where the gates pass, never on posts (owner Q11) |
| `gzipBudgetBytes.portalEngineCore` (the engine chunk and its static imports) | **17,472** (17,408 until 19 Dec 2026; +64 B for the phone motion pixel budget) | 13,705 | the part every capable visitor on `/` downloads; keeps the lazy split honest |
| `gzipBudgetBytes.homeCss` (render-blocking CSS on `/`: linked stylesheets plus inline `<style>`, each gzipped on its own) | **10,752** (was 10,240) | 10,053 | hub line, About inscription, pass control and the ring-travel name scoping (≤ 120 B of it) |
| `gzipBudgetBytes.sharedCss` (the BaseLayout stylesheet every page links) | 6,200 | 5,886 | the Search button, `.brand-ring` and the header fix must fit; `::target-text` lives in the post CSS |
| `gzipBudgetBytes.realmJsBeforeIdle` (`/writing/` and `/projects/`, each) | **7,500** (new) | 5,875 and 4,915 | the realm boot chunk joins the page; the same ceiling as `/` |
| `gzipBudgetBytes.writingCss`, `projectsCss` | **8,832** and **7,488** (8,704 and 7,424 until 19 Dec 2026; +128 B and +64 B for the rendered posters' rules) | 8,434 and 6,879 | the realm column and band CSS |
| `gzipBudgetBytes.notFoundCss` | **6,912** (new) | 5,936 | the void CSS (about 750 B) on the 404 only |
| `gzipBudgetBytes.searchPaletteChunk` | **3,584** (new) | not built | lazy; measured 3,327 in the prototype |
| `searchIndex` (`/search.json`) | **12,288 raw, 4,096 gz** (new) | not built | loaded on first open |
| `gzipBudgetBytes.mermaidRendererChunk` | **2,816** (was 2,181 measured, ungated) | 2,181 | quiet-period start, observer and anchor compensation; on the 3 diagram posts only |
| `rawBudgetBytes.headVtScript` | **700** (was ≤ 200, DESIGN.md 6.5) | 173 | flight, iris-at and ring types |
| `rawBudgetBytes.realmHandoffScript` | **400** (new) | not built | measured 360 in the prototype |
| `rawBudgetBytes.subscribeLoader` | **500** (new) | not built | measured 447 in the prototype |

The `/writing/` CSS figure here (8,434) counts every linked stylesheet and inline `<style>` block on
the page, each gzipped on its own, as `homeCss` does; DESIGN-2.md quoted 7,714 measured another way.
The realm column and band CSS therefore has about 270 B of headroom under 8,704.

Representative post pages must also emit canonical, Open Graph, Twitter image, and `BlogPosting`
metadata.

**Ratchet.** After integration, GATES sets each new or raised budget to
`min(ceiling above, roundUp256(measured + 512))` and records the measured value in this table. No
budget is raised beyond the table without a new owner-visible line in DESIGN-2.md.

### Other gates (DESIGN-2.md §11.2)

| Gate | Where | Rule |
|---|---|---|
| Engine scope | `verify-static-output.mjs` | boot and engine chunks are referenced by `/`, `/writing/` and `/projects/` only, and those three must reference the boot chunk (a realm page is held to it once it carries the world markup) |
| Speculation rules | `verify-static-output.mjs` | unchanged: only `/`, prefetch only, no prerender |
| Banned strings | `verify-static-output.mjs` | no built file contains `TODO(owner)`, `workers.dev`, `instaxiv`, `marginalia`, `isomorphism.xyz` |
| Lazy Search | `verify-static-output.mjs` | no HTML references the palette chunk statically |
| Posts zero-WebGL | `check:world` AT-4 | 0 contexts and 0 engine requests on every post |
| Reading images | `verify-reading-speed.mjs` AT-72 | as stated in DESIGN-2.md AT-72 |
| Reading transfer | `check:world` AT-73 | CDN ≤ 40,960 B, Percy ≤ 61,440 B before scroll |
| Share cards | `verify-cards.mjs` AT-66 | ≤ 61,440 B each |
| Lighthouse | CI AT-74 (`node scripts/run-lighthouse.mjs --ci`) | median of 3, mobile, simulated throttling: performance ≥ 0.98, LCP ≤ 2,000 ms (≤ 1,200 ms on `/`, element `#gateway-heading` or `.gateway-lede`), TBT ≤ 50 ms, CLS ≤ 0.01 |
| Rest memory | `check:world` AT-38 | rest target released 10 s after `done` |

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

- the engine chunks (`rowland-portal-boot`, `rowland-portal-engine`) ship only on `/`, `/writing/` and `/projects/`
- the Mermaid renderer is referenced only by posts that contain a Mermaid diagram
- `/` keeps the world contract from `docs/portal/DESIGN.md` 4.1, prefetches the realm pages with speculation rules, and is the only page that does
- no built file contains `TODO(owner)`, `workers.dev`, `instaxiv`, `marginalia` or `isomorphism.xyz`, and no page references the Search palette chunk statically

`pnpm check:portal` is a dev-only headless check (not in `verify:all`). Run it after `pnpm build`. It
uses Playwright from the repo (a devDependency pinned to `1.63.0`) or a global install, and prints
`SKIP` without either. It covers the no-JS, reduced-motion and software-renderer fallbacks, the
forced engine (`?gl=force,read`: first frame, convergence, zero frames at rest, the lip hue in both
themes, hub labels against the projection oracle, no layout shift when the page reloads inside the
hub, and the Still image button hidden when the scene cannot run), keyboard order, script counts on
reading pages, a T0 timing tripwire, view transitions on every navigation, rest positions, and
axe-core when it can be resolved.

`pnpm check:world --browser chromium|webkit|firefox` runs the browser acceptance tests of
`docs/portal/DESIGN-2.md` §10 for one engine, phone variants included, and prints a table (AT,
feature, engine, PASS/FAIL/SKIP/INFO, reason). Options: `--only AT-14,AT-15`, `--skip AT-1`, `--phone`
(only the phone variants), `--desktop`, `--json out.json`, `--allow-red` (exit 0 on failures), and
`BASE=<url>` or `--base <url>` to test a deployed preview instead of `dist/`. Node-only tests run in
the chromium pass. Firefox runs headed on software GL under `xvfb-run` (the script wraps itself when
there is no display; its own update check is switched off). `pnpm check:world:all` runs Chromium, WebKit and Firefox in turn. CI runs the
same three in the `browsers` job on every pull request, plus `check:portal`.

Lighthouse: `pnpm lighthouse:ci` (`node scripts/run-lighthouse.mjs --ci`) serves `dist/` gzipped and
gates the median of three mobile runs on `/`, `/writing/`, `/projects/`, `/about/`, Percy and the CDN
post (see the table above), and requires `#gateway-heading` or `.gateway-lede` as the LCP element on `/` (Lighthouse 13
reports it in `lcp-breakdown-insight`). The lede joined on 2 Jan 2027, at the owner's choice: the two-sentence
lede of 22 Dec 2026 covers more of a 412 px phone than the name (28,345 vs 20,644 px²), and both are text in the
server-rendered HTML with no image or script behind them. CI runs it in the `lighthouse` job on stable Chrome. `pnpm
lighthouse:local` still runs a single by-hand audit of a URL.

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
