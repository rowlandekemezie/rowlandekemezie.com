# Rowland I. Ekemezie

Personal site and writing archive built with Astro and deployed to Cloudflare Pages.

## Stack

- Astro
- TypeScript
- Markdown/MDX content collections
- Cloudflare Pages

## Local development

```sh
pnpm install
pnpm dev
```

Primary scripts:

```sh
pnpm build
pnpm preview
pnpm astro:check
pnpm verify:all
pnpm check:portal
pnpm lighthouse:preview
```

## Project structure

- `src/pages/`: routes
- `src/layouts/`: site layout
- `src/components/`: Astro components
- `src/lib/`: content and site helpers
- `src/scripts/portal/`: the WebGL2 engine behind the home page world (no dependencies)
- `content/`: authored pages and posts
- `public/`: static assets shipped as-is
- `scripts/`: verification and audit scripts
- `docs/`: migration and deployment notes; `docs/portal/DESIGN.md` is the home page redesign spec

## Local secrets

The newsletter endpoint in `public/_worker.js` needs `KIT_API_KEY` and `KIT_FORM_ID`. Put them in
`.dev.vars` for local Wrangler runs and in the Cloudflare Pages dashboard for deployments. Never commit
them; `.env*` and `.dev.vars` are git-ignored.

## Deployment

Cloudflare Pages builds the site from `dist` using:

```sh
pnpm install --frozen-lockfile && pnpm build
```

Preview deployments are enabled for `feat/*`, `concept/*`, and pull requests.

## Verification

Before merging branch work, run:

```sh
pnpm verify:all
```

`verify:all` lints, type-checks, builds, and checks the built output against the budgets in
`docs/launch-gates.md`. After a build, `pnpm check:portal` drives headless Chromium through the home
page's fallbacks and the forced WebGL engine. It is not part of `verify:all`, and it skips itself when
Playwright is not installed globally.

For preview performance checks:

```sh
pnpm lighthouse:preview
```
