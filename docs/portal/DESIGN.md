# Boundary: build spec for the portal redesign

Status: final spec for the five parallel builders. This is the only document you need. If this spec and your instinct disagree, follow the spec. If the spec and the codebase disagree, stop and report it rather than guessing.

**Amended by Boundary II.** `docs/portal/DESIGN-2.md` builds on this document and stays subordinate to it except where its §2.3 amends it. The eight amendments are written into the sections they change below, each marked "Amended (DESIGN-2.md §2.3 n)": 4.5 realm clicks, 6 realm pages, 6.5 view transitions, 5.2 types, 5.8 budgets, 5.11 events, 10 out of scope and the caption format (5.7). Owner questions Q1 and Q2 in DESIGN-2.md §13 confirm amendments 1 and 2.

Branch: `claude/keen-lovelace-lc32r9`. Stack: Astro 7.4, pnpm 10, Node 22, Cloudflare Pages. Do not run `pnpm install`, do not add dependencies, do not commit or push.

## 0. Ground rules for every builder

1. **The DOM is the site. The 3D world is a lens on it.** Every heading, link, label and essay title exists as server-rendered HTML before any script runs. The canvas is `aria-hidden`, never focusable, and can disappear without a reader losing anything.
2. **Copy comes from the owner.** Use only the exact strings in section 1. Do not write new prose, taglines, filler or "balanced lists of three". The owner rejects generic, tidy, AI-sounding copy.
3. **`TODO(owner)` lives in source comments and in this file, never in rendered HTML.** When a slot has no approved copy, render the fallback given in section 1, or render nothing. GATES asserts that no built HTML contains `TODO(owner)`.
4. **Never invent facts:** no metrics, employers, clients, titles, dates, users or outcomes.
5. **Privacy.** Never put the owner's name or email in a web search or in any request to an outside service. Do not name or link the private deployment listed in section 7.3.
6. **Do not weaken a check to make it pass.** Section 9 lists every assertion that changes, and to what. Anything not listed there stays exactly as strict as it is.
7. **Edit only the files you own** (section 8). Anything not listed is owned by nobody and must not be edited. That includes `content/**` and `src/content.config.ts`.
8. **No dependencies.** The engine is raw WebGL2 and TypeScript. Lint is `oxlint --deny-warnings` over `src` and `scripts`; `astro check` is strict.
9. **Throwaway files go in `/tmp/claude-0/s/066195932424/scratchpad`**, never in the repo.

### 0.1 Decision record

Three concepts were judged on six criteria, each scored 1 to 10.

| Concept | Fit | Memorable | Elegance and UX | Speed and feasibility | Accessibility | Build risk (10 = low) | Total /60 |
|---|---|---|---|---|---|---|---|
| CINEMATIC "Boundary": a studio render, brushed-steel ring, three objects, converge-then-sleep | 8 | 9 | 9 | 7 | 8 | 7 | **48** |
| VELOCITY "Render Region": Blender Ctrl+B region, scroll-driven camera, aggressive byte budget | 7 | 7 | 8 | 9 | 8 | 7 | 46 |
| SYSTEMS "Boundary System": router, edges and origin, request pulses mirrored in a DOM log | 9 | 7 | 6 | 7 | 7 | 6 | 42 |

**The winner is CINEMATIC**, kept under the name **Boundary**. Ideas grafted in from the other two:

- **From VELOCITY**
  - The scroll position drives the camera, 1:1, with no scroll hijacking. This replaces the timed entry animation, the "replay" button and the stored "entered" flag.
  - The byte plan that frees headroom on every page: bundle the inline ScrollProgress/ScrollTop scripts, and load Mermaid only on the posts that use it.
  - The home HTML budget is ≤ 18 KB. A measured home JS budget is added.
  - The portrait `spread` factor.
  - One max-size framebuffer, and `100lvh`.
  - Prefetch when a realm is hovered.
- **From SYSTEMS**
  - Counts are real. The plate count and state lines come from build data in `data-*` attributes.
  - `--font-mono` for state lines, and a Blender-style statistics caption.
  - The "Writing ·" eyebrow on essays, added in CSS so it costs 0 HTML bytes.
  - The camera stays idle unless the visitor does something.
- **From the briefs**
  - The analytic portal: hub objects are visible only through the ring.
  - Camera lens shift on portrait screens.
  - A cross-document View Transition, using the `portal` type, for exits from the gateway.

The umber/amber accent lineage is kept on every surface: `#9a5b24` in light, `#d29a52` in dark.

## 1. Concept, story, positioning and copy deck

### 1.1 Story (one paragraph)

The home page is one studio render. A brushed dark-steel ring stands in haze, lit from inside by the owner's umber. Through its smoked membrane you can see another lit set that is visible nowhere else in the frame. Scroll, or press Enter, and the camera moves through the ring. That set becomes the room: a leaning stack of smoked-glass plates (Writing, one plate per current essay), a plain brushed-aluminium block that cuts away to show a lit lattice (Projects), and a bronze plumb bob on a hairline thread (About) hanging over a small glowing floor ring (Contact).

When nothing moves, the frame converges the way a Cycles viewport does: noise resolves, the glossy floor settles, and the renderer stops drawing. Each object carries a plain HTML link placed beside it. Every page behind those links is a fast, quiet reading surface.

Why this owner, in their own words:

- "own the boundary between your system and theirs" (integrations-start-where-api-documentation-ends)
- "Boring in production, elegant under the hood" (about.ts)
- "make reality visible early" (you-will-be-fired)
- "Your principles stay stable. / Your execution evolves." (leading-without-losing-yourself)

### 1.2 Positioning line

> **Building software and teams for real-world complexity.**

This is `site.positioning` with its opening cut, under the kicker "Engineering leader · systems builder". The motto beside the ring is "Boring in production, elegant under the hood."

**Superseded on 22 Dec 2026.** The owner said the copy did not reflect who they are, did not set up a move into agentic AI work, and that fragments like "Boring in production" should not be headlines. They chose this from three ranked options; the facts are from their CV and `src/lib/about.ts`, and the copy tables and markup below still show the old words.

| Slot | Words now |
| --- | --- |
| Kicker | `Engineering leader · harness engineering` |
| Lede | `I ran engineering for a payments, payroll and accounting platform. Now I build the harnesses that let AI agents ship software you can prove works.` |
| Motto | `Prove it works, then ship it.` (first written as "Ship it, then prove it works."; the owner pointed out the order was backwards) |
| Writing intro | `Essays on agents, engineering tradeoffs and how teams learn.` |
| Projects intro | `What I am building now, agent work first.` (the projects list now runs Derive, swfactory, Proofworks, Gate Change, object-edge; Derive added on 2 Jan 2027) |
| About intro | `VP of Engineering for four years. Before that, helped scale a YC company to 50+ developers across five continents.` |
| `site.positioning` | `Engineering leader building the harnesses that let AI agents ship software you can prove works.` |

`site.author.summary` and `site.description` were rewritten to say the same thing; the "How I work" bullets stay on the About page as a list.

TODO(owner): approve dropping "product-minded technologist" from the home page. The full string stays on /about/ because a verify check asserts it there. Alternatives, all in the owner's words:

- (a) the full `site.positioning`
- (b) "I build systems that are boring in production, elegant under the hood, and easy for teams to operate." (about.ts, with "I" added)
- (c) "Generation gets cheaper while judgment remains scarce." (ai-in-the-hands-of-professionals)

### 1.3 Copy deck (exact strings)

In the tables below, `{...}` marks a value computed at build time from content. The source column says where each string comes from.

**Gateway (`/`)**

| Slot | Exact string | Source |
|---|---|---|
| Kicker | `Engineering leader · systems builder` | site.ts `positioning`, cut |
| H1 (`#gateway-heading`) | `Rowland I. Ekemezie` | `site.author.name` |
| Lede | `Building software and teams for real-world complexity.` | site.ts `positioning`, cut. TODO(owner) |
| Motto (beside the ring) | `Boring in production, elegant under the hood.` | about.ts `howIWork[1]`, cut |
| Enter link | `Enter` | UI label |
| Latest line | `Latest: ` + `<a>{newest title}</a>` → `Latest: The Alignment Tax` | content |
| Still button | a play/pause icon, accessible name `Pause the 3D scene` (`aria-pressed`; amended 19 Dec 2026, was `Still image`) | UI label |
| Caption (aria-hidden, written by the engine) | `{Tier} · {k}/{N} samples`, e.g. `Cycles · 16/16 samples` | engine |

**Hub (`#realms`, on `/`)**

| Slot | Exact string | Source |
|---|---|---|
| H2 (`#realms-heading`) | `Inside` | UI label. TODO(owner): confirm |
| Writing label | `Writing` | nav |
| Writing intro | `I write to make the tradeoffs behind that work explicit and useful.` | about.ts `aboutIntro`, second sentence |
| Writing state | `{total} essays · {series} series · latest {formatPostDate(newest)}`, which today renders `21 essays · 2 series · latest December 7, 2026` | content |
| Projects label | `Projects` | nav |
| Projects intro | `Turning ambiguity into reliable systems.` | engineering-management-is-being-rewritten-by-ai ("the work of turning ambiguity into reliable systems"). TODO(owner): confirm |
| Projects state | `{n} projects · {names joined by ", "}` → `3 projects · object-edge, swfactory, Proofworks` | projects.ts |
| About label | `About` | nav |
| About intro | `Lead distributed teams with ownership, clarity, and leverage over busyness.` | about.ts `howIWork[2]` |
| About state | `Vancouver, BC, Canada` | `site.author.location` |
| Contact label | `Contact` | footer nav |
| Contact intro | `The best way to reach me is by email.` | contact.astro |
| Contact state | `I read professional enquiries directly and reply when there is a clear reason for us to talk.` | contact.astro |

**Latest writing (on `/`, below the world)**

| Slot | Exact string | Source |
|---|---|---|
| H2 (`#latest-heading`) | `Latest writing` | today's `aria-label` on the home feed |
| Items | the 3 newest posts: title link, `<time>` via `formatPostDate`, frontmatter `description` | content |
| All link | `All {total} essays` → `All 21 essays` | content |

**Page titles and meta descriptions.** Titles use the site's existing format, `{Page} — Rowland I. Ekemezie`.

| Route | `<title>` | Meta description |
|---|---|---|
| `/` | `Rowland I. Ekemezie` | `site.description`, unchanged |
| `/writing/` | `Writing — Rowland I. Ekemezie` | `Essays on software systems, engineering leadership, technical debt, and the feedback loops that help teams learn.` (existing WritingIntro copy) |
| `/projects/` | `Projects — Rowland I. Ekemezie` | `object-edge, swfactory and Proofworks, and the essay series where the systems behind them are written down.` (factual list). TODO(owner): approve |
| `/about/` | unchanged: `About — Rowland I. Ekemezie` | unchanged: `About Rowland I. Ekemezie: {site.positioning}` |
| everything else | unchanged | unchanged |

**/projects/ page copy**

| Slot | Exact string | Source |
|---|---|---|
| H1 (`#projects-heading`) | `Projects` | nav |
| Lede | `Turn ambiguous business problems into maintainable software with clear architecture and explicit tradeoffs.` | about.ts `howIWork[0]`. TODO(owner): replace if wanted |
| State line | `{n} projects · {m} systems written down` → `3 projects · 3 systems written down` | data |
| H2 (`#built-heading`) | `Built` | UI label |
| H2 (`#written-heading`) | `Systems I've written down` | UI label. TODO(owner): confirm |
| Link labels | `Source`, `Site`, `Essay` | UI labels |

The project lines are in section 7.

**/about/ additions**

| Slot | Exact string | Source |
|---|---|---|
| Principle block | `Your principles stay stable.` and, on its own line, `Your execution evolves.` | leading-without-losing-yourself. TODO(owner): approve |
| Attribution | `From ` + `<a href="/posts/leading-without-losing-yourself/">Leading Without Losing Yourself</a>` | content |

**/writing/ additions**

| Slot | Exact string |
|---|---|
| State line | `{total} essays · {archived} archived · latest {formatPostDate(newest)}` → `21 essays · 3 archived · latest December 7, 2026` |
| Sub-nav (`aria-label="Writing sections"`) | `Series` → `/series/`, `Tags` → `/tags/`, `Categories` → `/categories/`, `RSS` → `/rss.xml` |

Everything else on /writing/ is today's home page copy, unchanged.

### 1.4 TODO(owner) list (do not render)

1. Approve the home lede cut (1.2) and the hub heading `Inside`.
2. Confirm the Projects intro, the /projects/ lede, the /projects/ meta description and the `Systems I've written down` heading.
3. Current role and employer (or "independent"): nothing is shown until supplied.
4. How to credit swfactory (sole builder? with others?), and whether the three GitHub repositories are public.
5. Approve the principle quote on /about/.
6. Outcome numbers, Circus and GitStart titles, advisory engagements: none are shown until supplied.
7. Who built InstaXiv, and what Marginalia is (section 7.3).
8. Consent to use the avatar in any 3D treatment. **Default: the avatar is not used in 3D.**

## 2. Design tokens

**Theme decision.** Both themes stay, everywhere. The reading surfaces keep today's light and dark tokens unchanged. The world follows the same theme:

- Dark theme: a black studio.
- Light theme: a white studio backdrop ("cyc"). It is the same shader with different uniforms.

The theme toggle (`button[data-theme-toggle]`, `role="switch"`, localStorage key `rowland.theme`, event `rowland:theme-change`) keeps its exact contract, and `public/scripts/theme-toggle.js` is not renamed or changed.

All tokens live in a new `src/styles/tokens.css`, owned by SHELL and imported from BaseLayout's frontmatter, so they are bundled into the hashed external stylesheet and add 0 HTML bytes. The light values sit under `:root`; the dark values under `:root[data-theme='dark']`.

### 2.1 Reading-surface tokens: keep exactly (names and values)

| Token | Light | Dark |
|---|---|---|
| `--bg` | `#f7f5ef` | `#1b1e16` |
| `--surface` | `#eeebe3` | `#25291e` |
| `--card` | `#fcfaf5` | `#202319` |
| `--text` | `#25261d` | `#f0eddd` |
| `--heading` | `#171810` | `#fff9e8` |
| `--muted` | `#626456` | `#b8baa6` |
| `--line` | `#c9c5b7` | `#4b5040` |
| `--accent` | `#9a5b24` | `#d29a52` |
| `--accent-contrast` | `#f8f5ed` | `#25261d` |
| `--focus` | `#81501a` | `#e7b66f` |
| `--footer-bg` / `--footer-text` / `--footer-muted` / `--footer-line` | `#2b2f23` / `#f8f5ed` / `#d7d6c4` / `#767968` | `#12150e` / `#f0eddd` / `#c7c8b6` / `#666b58` |
| `--theme-toggle-bg` / `-ink` | `#30342a` / `#d7d6c4` | `#12150e` / `#c7c8b6` |
| `--theme-knob-bg` / `-ink` | `#f8f5ed` / `#25261d` | `#f0eddd` / `#25261d` |
| `--code-bg` / `--code-ink` | `#26291f` / `#f4f0e5` | `#14170f` / `#f0eddd` |
| `--font-sans` | `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | same |
| `--font-serif` | `"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif` | same |
| `--page-width` | `min(76rem, calc(100vw - 2rem))` | same |

Measured contrast ratios (WCAG):

| Pair | Light | Dark |
|---|---|---|
| text on `--bg` | 14.02 | 14.36 |
| muted on `--bg` | 5.54 | 8.53 |
| muted on `--surface` | 5.07 | 7.50 |
| accent on `--bg` | 4.94 | 6.82 |
| accent on `--surface` | 4.52 | 6.00 |
| `--focus` on `--bg` | 6.22 | 9.10 |
| footer muted | 9.33 | 10.85 |

### 2.2 New shared tokens (both themes)

```css
--font-mono: ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace;

--text-xs: 0.8125rem;                                 /* mono state lines, caption */
--text-sm: 0.9375rem;                                 /* UI, plaque intros */
--text-md: 1.0625rem;                                 /* UI body */
--text-lg: clamp(1.125rem, 1rem + 0.6vw, 1.375rem);   /* ledes */
--text-h2: clamp(1.55rem, 3vw, 2.35rem);              /* = today's h2 */
--text-h1: clamp(2.15rem, 5.2vw, 4.2rem);             /* = today's h1 */
--text-display: clamp(2.75rem, 1.6rem + 5.6vw, 6.25rem); /* gateway name only */
--leading-display: 1.02; --leading-heading: 1.12; --leading-ui: 1.45; --leading-prose: 1.78;
--tracking-display: -0.035em; --tracking-label: 0.14em;

--space-1: 0.25rem; --space-2: 0.5rem; --space-3: 0.75rem; --space-4: 1rem;
--space-5: 1.5rem;  --space-6: 2rem;   --space-7: 3rem;    --space-8: 4.5rem; --space-9: 7rem;

--radius-hair: 2px;      /* plaques, chips: crisp, like a title card */
--radius-1: 0.375rem;    /* inputs, small buttons */
--radius-2: 0.75rem;     /* cards */
--radius-pill: 999px;

--ease-settle: cubic-bezier(0.2, 0, 0, 1);
--ease-cross:  cubic-bezier(0.65, 0, 0.35, 1);
--ease-depart: cubic-bezier(0.4, 0, 1, 1);
--ease-light:  cubic-bezier(0.16, 1, 0.3, 1);   /* light comes on fast, never overshoots */
--ease-focus:  cubic-bezier(0.22, 1, 0.36, 1);
--dur-instant: 80ms;  --dur-fast: 150ms;  --dur-fade: 200ms;  --dur-reveal: 320ms;
--dur-depart: 350ms;  --dur-theme: 400ms; --dur-iris: 420ms;  --dur-focus: 600ms;

--focus-width: 2px; --focus-offset: 3px;
--tap: 2.75rem;          /* minimum touch target */
```

**Type roles**

| Role | Font and size | Details |
|---|---|---|
| Gateway name | `--font-serif` at `--text-display` | weight 500, `--tracking-display`, `--leading-display` |
| H1/H2 elsewhere | as today | |
| Realm labels and kicker | `--font-sans` 650 at `--text-sm` | uppercase, `--tracking-label` |
| Intros | `--font-serif` at `--text-md` | |
| State lines, dates, caption | `--font-mono` at `--text-xs` | `font-variant-numeric: tabular-nums` |
| Prose | unchanged | 68ch measure, 1.78 line-height |

No webfonts.

### 2.3 World tokens

| Token | Dark (black studio) | Light (white cyc) | Used for |
|---|---|---|---|
| `--world-void` | `#0b0c0a` | `#efede6` | background, poster ground |
| `--world-haze` | `#191b15` | `#e6e3da` | fog colour |
| `--world-floor` | `#11130f` | `#e2dfd5` | floor albedo |
| `--world-steel` | `#34372f` | `#5b5e55` | ring torus |
| `--world-metal` | `#8a8d82` | `#b9bbb1` | Projects block |
| `--world-bronze` | `#8c5a2b` | `#8c5a2b` | plumb bob, About weight glyph |
| `--world-glass` | `#262922` | `#cfcbc0` | plates, membrane tint |
| `--world-emissive` | `#d29a52` | `#9a5b24` | ring lip, lit edges, floor mark |
| `--world-emissive-core` | `#f2c88e` | `#c88845` | hottest emissive |
| `--world-field` | `#2b2116` | `#e9dccb` | the even field when crossing the membrane |
| `--world-key` | `#fff1dc` | `#fff8ee` | key light colour |
| `--world-exposure` | `1` | `1` | number; the engine parses it |
| `--world-text` | `#f0eddd` | `#25261d` | body text over the world |
| `--world-heading` | `#fff9e8` | `#171810` | name, labels |
| `--world-muted` | `#b8baa6` | `#545649` | state lines |
| `--world-line` | `#646c57` | `#8a8677` | decorative plaque borders (not required for identification) |
| `--world-plaque` | `rgb(11 12 10 / 0.8)` | `rgb(247 245 239 / 0.86)` | plaque and scrim fill |
| `--world-focus` | `#e7b66f` | `#81501a` | focus outline |
| `--world-focus-halo` | `#0b0c0a` | `#f7f5ef` | ring around the outline |

**Contrast, measured.** "Worst" means the plaque or scrim composited over the hottest pixel in dark (`#f2c88e` gives `#393224`) or the darkest pixel in light (`#25261d` gives `#dad8d2`).

| Pair | Dark on void | Dark worst | Light on cyc | Light worst |
|---|---|---|---|---|
| heading | 18.64 | 12.06 | 15.26 | 12.54 |
| text | 16.68 | 10.79 | 13.05 | 10.73 |
| muted | 9.91 | 6.41 | 6.39 | 5.25 |
| emissive or accent as text | 7.92 | 5.12 | 4.60 | **3.78: not allowed as text over the scene** |
| focus vs halo | 10.57 | n/a | 6.22 | n/a |
| focus vs worst, no halo | 1.19 (fails) | 6.84 | 2.25 (fails) | 4.76 |

**Rules that follow from the table**

- Text over the live scene always sits on `--world-plaque`, or on the gateway's left scrim (2.4).
- Links over the scene use the `--world-heading` colour with a 1px `--world-emissive` underline. They never use accent-coloured text.
- The world focus style is `outline: var(--focus-width) solid var(--world-focus); outline-offset: 2px; box-shadow: 0 0 0 6px var(--world-focus-halo);`. The halo is what makes the outline pass against the emissive core.
- Reading pages keep today's focus: `outline: 2px solid var(--focus); outline-offset: 3px`.

## 3. Information architecture and routes

| Route | What it is | Builder |
|---|---|---|
| `/` | Gateway and hub: HTML-first world, real links, Organization JSON-LD | GATEWAY |
| `/writing/` | today's home, moved intact: WritingIntro (H1 "Writing"), ReadingSummary, PostSearch, 5 featured PostCards, year-grouped PostArchive; plus a state line and sub-nav | REALMS |
| `/projects/` | new | REALMS |
| `/about/` | redesigned within today's hooks | REALMS |
| `/contact/`, `/privacy/`, `/developers/`, `/404.html` | unchanged pages (copy fixes only, below) | REALMS / GATES |
| `/posts/:slug/` and `.md`; `/series/…`, `/tags/…`, `/categories/…` | unchanged URLs | REALMS |
| `/about.md`, `/_agent/home.md`, `/llms.txt`, `/agents.md`, `/rss.xml`, `/sitemap.xml`, `/robots.txt`, `/post-search.json`, `/api/*` | unchanged URLs | GATES |

**Header nav** (SHELL). Brand: `Rowland I. Ekemezie` → `/`, with `aria-current="page"` on `/` only. Nav items, in order:

| Item | Link | `aria-current="page"` when the path… |
|---|---|---|
| `Writing` | `/writing/` | starts with `/writing/`, `/posts/`, `/series/`, `/tags/` or `/categories/` |
| `Projects` | `/projects/` | starts with `/projects/` |
| `About` | `/about/` | starts with `/about/` |

The theme toggle follows the nav. Series and Tags leave the header; they are reached from the /writing/ sub-nav.

**Footer.** Unchanged markup and links: About, Developer resources, Contact, Privacy, socials, subscribe card. It stays on every page, including `/`, because the home verify checks need `/developers/`, `/contact/` and `/privacy/` links.

**Redirects and copy that point at the old home (exact edits)**

| File | Change | Builder |
|---|---|---|
| `public/_worker.js` | `/page/N` redirects to `/writing/` (301). The comment becomes "The archive now lives at /writing/, so old paginated URLs go there." | GATES |
| `public/_worker.js` | `PROFILE.resources.writing` = `'https://rowlandekemezie.com/writing/'`; add `projects: 'https://rowlandekemezie.com/projects/'`; add a `/writing/` and `/projects/` line to the not-found Markdown | GATES |
| `public/openapi.json` | the resources schema gains `projects` (additive) | GATES |
| `src/pages/sitemap.xml.ts` | add `{ path: '/writing/', lastmod: latestPostDate }` and `{ path: '/projects/' }` | GATES |
| `src/pages/404.astro` | `<a href="/">Writing index</a>` becomes `<a href="/writing/">Writing index</a>` | REALMS |
| `src/lib/about.ts` | `For writing, start at ${site.url}/ or ${site.url}/llms.txt.` becomes `For writing, start at ${site.url}/writing/ or ${site.url}/llms.txt.` | REALMS |
| `src/pages/privacy.astro` | `Reset button on the homepage` becomes `Reset button on the Writing page` | REALMS |
| `public/llms.txt`, `public/agents.md`, `public/_agent/home.md` | section 9.4 | GATES |

**Markdown negotiation:** unchanged. `/` still serves `_agent/home.md` for `Accept: text/markdown`. `/writing/` and `/projects/` get no `.md` alternates in this release (section 10).

## 4. The gateway page (`/`)

### 4.1 DOM outline (exact ids, classes and data attributes)

GATEWAY renders this inside `BaseLayout` with `layout="gateway"`, `title={site.title}`, `description={site.description}` and `structuredData={organizationStructuredData}`. The structured data is today's object, moved verbatim.

```html
<!-- BaseLayout (SHELL) renders: skip link, <header class="site-header" data-over-world> … </header> -->
<main class="site-main" id="main" tabindex="-1" data-layout="gateway">
  <div class="world" data-world data-portal-state="poster" data-portal-labels="flow">
    <div class="world-stage" data-world-stage aria-hidden="true">
      <div class="world-poster" data-world-poster></div>
      <!-- ENGINE inserts <canvas class="world-canvas" data-engine="rowland-portal-engine"> here -->
      <p class="world-caption" data-world-caption></p>
    </div>

    <section class="gateway" id="gateway" aria-labelledby="gateway-heading">
      <div class="gateway-copy">
        <p class="gateway-kicker">Engineering leader · systems builder</p>
        <h1 id="gateway-heading">Rowland I. Ekemezie</h1>
        <p class="gateway-lede">Building software and teams for real-world complexity.</p>
      </div>
      <p class="gateway-motto">Boring in production, elegant under the hood.</p>
      <div class="gateway-actions">
        <a class="gateway-enter" href="#realms" data-portal-enter>Enter</a>
        <p class="gateway-latest">Latest: <a href="/posts/the-alignment-tax/">The Alignment Tax</a></p>
        <button class="gateway-still" type="button" aria-pressed="false" data-portal-still hidden>Still image</button>
      </div>
    </section>

    <section class="realms" id="realms" aria-labelledby="realms-heading">
      <h2 id="realms-heading" tabindex="-1">Inside</h2>
      <ul class="realm-list">
        <li class="realm" data-realm-plaque="writing">
          <a class="realm-link" href="/writing/" data-realm-link="writing" data-realm-plates="18">Writing</a>
          <p class="realm-intro">I write to make the tradeoffs behind that work explicit and useful.</p>
          <p class="realm-state">21 essays · 2 series · latest December 7, 2026</p>
        </li>
        <li class="realm" data-realm-plaque="projects"> … href="/projects/" data-realm-link="projects" … </li>
        <li class="realm" data-realm-plaque="about">    … href="/about/"    data-realm-link="about"    … </li>
        <li class="realm" data-realm-plaque="contact">  … href="/contact/"  data-realm-link="contact"  … </li>
      </ul>
    </section>
  </div>

  <section class="hub-latest" aria-labelledby="latest-heading">
    <h2 id="latest-heading">Latest writing</h2>
    <ol class="latest-list">
      <li class="latest-item">
        <a href="/posts/the-alignment-tax/">The Alignment Tax</a>
        <time datetime="{parsePostDate(date).toISOString()}">December 7, 2026</time>
        <p>{frontmatter description}</p>
      </li>
      <!-- 3 items total, newest first -->
    </ol>
    <a class="latest-all" href="/writing/">All 21 essays</a>
  </section>

  <!-- rendered as <script is:inline type="speculationrules" set:html={JSON.stringify(rules)}></script> so Astro does not process it -->
  <script type="speculationrules">{"prefetch":[{"source":"list","urls":["/writing/","/projects/","/about/"],"eagerness":"moderate"}]}</script>
</main>
<!-- BaseLayout renders SiteFooter, analytics, theme-toggle.js, the shared module -->
```

**Rules**

- **Exactly one `<h1>`** on the page.
- **Visible text.** The ≥ 500 visible characters come from `<main>` alone. The kicker, H1, lede and motto give about 160; the latest line about 25; the hub heading, labels, intros and states about 420; the latest list (3 titles, dates and descriptions) about 500 more. Do not count the footer.
- **No canvas in the server HTML.** The engine creates it.
- **Build-time values.** Compute with `getPublishedPosts()`, `formatPostDate`, `getPostPath` and `groupPostsBySeries` from `src/lib/content.ts`.
  - `data-realm-plates` = the number of posts with `archived !== true` (18 today).
  - The total count includes archived posts (21 today).
  - The project count and names come from `projects` in `src/lib/projects.ts`.
- **Static VT names**, applied by GATEWAY CSS:
  - `#gateway-heading { view-transition-name: owner-name }`
  - `[data-realm-link="writing"] { view-transition-name: realm-writing }`
  - `[data-realm-link="projects"] { view-transition-name: realm-projects }`
- **Components** live in `src/components/portal/`:
  - `PortalWorld.astro`: the world wrapper, stage, gateway and hub, plus the `<script>`
  - `RealmPlaque.astro`
  - `LatestWriting.astro`
  - `world.css`, imported by `PortalWorld.astro`
  - `gateway-controls.ts`
- **The hoisted script** in `PortalWorld.astro` must be exactly this. It is an external hashed module, because `boot.ts` contains a dynamic `import()`:

  ```astro
  <script>
    import { bootPortal } from '../../scripts/portal/boot';
    import { bindGatewayControls } from './gateway-controls';
    const world = document.querySelector<HTMLElement>('[data-world]');
    if (world) bindGatewayControls(world, bootPortal(world));
  </script>
  ```

### 4.2 Layout

**Stacking**

| Element | Rule |
|---|---|
| `.world` | `position: relative; isolation: isolate; width: 100%` (full-bleed: SHELL makes `main[data-layout=gateway]` full width with no padding) |
| `.world-stage` | `position: sticky; top: 0; height: 100lvh; margin-bottom: -100lvh; overflow: hidden; z-index: 0; background: var(--world-void)` |
| `.gateway`, `.realms` | `position: relative; z-index: 1` |
| canvas | `position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity var(--dur-fade) linear` |
| `[data-portal-state="live"] .world-canvas` | `opacity: 1` |
| `.world-caption` | `position: absolute; right: var(--space-4); bottom: var(--space-4); font: var(--text-xs)/1 var(--font-mono); color: var(--world-muted)`; hidden unless `[data-portal-state="live"]` and `(min-width: 48rem)` |

**Landscape** (`min-aspect-ratio: 1/1`; it was 6/5 until 19 Dec 2026, which gave square-ish desktop windows the phone layout)

- `.gateway`: `min-height: 100lvh`, padding-top equal to the header height (`5rem`).
- `.gateway-copy`, `.gateway-actions`: in the left column, `max-width: min(40rem, 46vw)`, starting at `var(--space-8)` from the left edge.
- Behind them, a left scrim: `linear-gradient(90deg, var(--world-plaque) 0 38%, transparent 62%)` on `.gateway::before`.
- `.gateway-motto` sits under the ring: `position: absolute; left: calc(50% + 28.39lvh); top: calc(50% + 21lvh); transform: translateX(-50%)`. It is set in `--font-mono` `--text-xs` with `--world-muted`.
- `.realms`: `min-height: 100lvh`. `#realms-heading` sits at top-left, at the same inset as the gateway copy.

**The white cyc reads through the ring (19 Dec 2026).** In the light theme the membrane is thinned to a fifth (`MEMBRANE*(1.-.8*lit)`) and the distance fog to 40% (`fog=FOG*(1.-.6*lit)`), and `--world-floor` is `#d2cec2` (was `#e2dfd5`). Mixing a pale scene 62% toward pale glass and then into pale haze left about a quarter of its contrast: from the gateway the room inside the ring was close to invisible. The dark studio is unchanged (`lit` is 0 there).

**Pause freezes the scene (19 Dec 2026).** The pause control switches the running engine to `still` (the reduced-motion still frames) in place, with no remount, instead of stopping at the poster; the stored value is still `rowland.motion = 'still'`. Stopping at the poster left an empty ring on the gateway and, in landscape, a blank 100lvh hub with four cards in a corner. Where the scene cannot run at all (`data-portal-state="static"`), the landscape hub now takes its content's height and the plaques run across the page.

**No flash between realm pages (21 Dec 2026).** Two flashes showed in the realm band when moving between /writing/ and /projects/. Arriving: the canvas mounts opaque and black over the poster, so `realm-world.css` keeps it out of sight while the state is `loading`. Leaving: Chromium dropped the WebGL layer from the view transition's old-page picture in about one navigation in three, so `view.ts` hides the canvas on `pageswap` (the poster is captured instead) and shows it again on `pageshow`. Drawing a frame on `pageswap` was tried and did not help. The twelve posters were re-rendered after the 19 Dec lighting change.

**Portrait** (`max-aspect-ratio: 1/1`)

- `.gateway`: `min-height: 100svh`, `display: grid; align-content: space-between`. The name block is at the top and the actions at the bottom, leaving the band from 34% to 58% of the height clear for the ring.
- `.gateway-motto` is centred under the ring.
- `.realms`: `padding-top: 46svh` (the hub objects project into the top band, 4.6). The plaques stack full-width.

**Plaques** (`.realm`)

- Fill and box: `background: var(--world-plaque); border: 1px solid var(--world-line); border-radius: var(--radius-hair); padding: var(--space-3) var(--space-4); max-width: 17rem; position: relative`.
- The link is a stretched link (`.realm-link::after { content: ""; position: absolute; inset: 0 }`), so the whole plaque is the click and touch target, at least `--tap` tall.
- Hover, focus, or engine hover (`.world[data-portal-hover="writing"] [data-realm-plaque="writing"]`) brightens the border to `--world-emissive` over `--dur-fast` `--ease-light`.

**Tracked mode** (`.world[data-portal-labels="tracked"]`, set by the engine on landscape screens of at least 52rem with a fine pointer)

- `.realm-list` becomes `position: absolute; inset: 0; list-style: none; margin: 0; padding: 0`, inside `.realms`, which becomes `position: relative`.
- Each `.realm` becomes `position: absolute; left: 0; top: 0; will-change: transform`. The engine writes `style.transform = translate3d(Xpx, Ypx, 0)`.
- CSS supplies the alignment with the individual `translate` property:

  | Plaque | `translate` |
  |---|---|
  | writing | `-50% calc(-100% - 14px)` |
  | projects | `-50% calc(-100% - 14px)` |
  | about | `18px -50%` |
  | contact | `18px 0` |

- While `data-portal-phase` is not `hub`, plaques are `opacity: 0; pointer-events: none`. `.realm:focus-within` overrides that to `opacity: 1`.

**Flow mode** (the default, and everything that is not tracked) is also the no-JS, static and poster layout:

- On landscape, `.realm-list` is a 2×2 grid (`max-width: 52rem`, gap `var(--space-4)`) below `#realms-heading`.
- On portrait, it is an ordinary stacked list.

**`.hub-latest`** sits after `.world` on `--bg` (a reading surface), inside the standard `--page-width` column.

### 4.3 The CSS poster (GATEWAY, `world.css`)

The poster is pure CSS, with no image request, so it can never become the LCP element. It must match the engine's first frame closely enough for a 200 ms crossfade (frame-matching acceptance is in 5.12).

The geometry comes from the camera keys in 5.4:

| Variable | Landscape (`min-aspect-ratio: 1/1`), S = 100lvh | Portrait, S = 100vw |
|---|---|---|
| ring centre x `--rx` | `calc(50% + 28.39lvh)` | `50%` |
| ring centre y `--ry` | `calc(50% - 3.54lvh)` | `calc(50% - 9.38vw)` |
| outer radius `--rr` | `23.24lvh` | `21.2vw` |
| horizon y | `50%` | `calc(50% - 14.15vw)` |
| mirrored ring centre y | `calc(50% + 49.68lvh)` | `calc(50% + 35.56vw)` |

Layers on `.world-poster`, from top to bottom:

1. **Lip:** `radial-gradient(circle var(--rr) at var(--rx) var(--ry), transparent 93%, var(--world-emissive) 95.5%, var(--world-emissive-core) 96.5%, var(--world-steel) 98%, transparent 100%)`
2. **Membrane:** `radial-gradient(circle var(--rr) at var(--rx) var(--ry), color-mix(in oklab, var(--world-emissive) 14%, var(--world-glass)) 0%, var(--world-glass) 92%, transparent 93%)`
3. **Haze glow:** `radial-gradient(circle calc(var(--rr) * 2.2) at var(--rx) var(--ry), color-mix(in oklab, var(--world-emissive) 20%, transparent), transparent 70%)`
4. **Reflection:** the lip gradient again, centred at the mirrored centre, with colours mixed 25% into `--world-floor`.
5. **Ground:** `linear-gradient(to bottom, var(--world-void) 0 {horizon}, var(--world-floor) {horizon} 100%)`

The poster has no animation. On load, the lip's opacity may rise from 0.6 to 1 over 600 ms `--ease-light`, but only inside `@media (prefers-reduced-motion: no-preference)`.

### 4.4 Landing state machine

The `.world` element carries these attributes:

| Attribute | Values | Written by |
|---|---|---|
| `data-portal-state` | `poster`, `loading`, `live`, `static` | `boot.ts` (from engine callbacks) |
| `data-portal-reason` | one of the `FallbackReason` values (5.2) when `static` | boot |
| `data-portal-phase` | `outside`, `crossing`, `hub` (only while `live`) | engine |
| `data-portal-labels` | `flow`, `tracked` | engine |
| `data-portal-hover` | `writing`, `projects`, `about`, `contact`, `portal`, or empty | engine |
| `data-portal-tier` | `0`, `1`, `2` | engine |

| State | Enters when | Leaves to | Budget |
|---|---|---|---|
| `poster` | HTML parsed (server default) | `loading` when the gates pass; otherwise `static` | LCP (the H1) ≤ 1.2 s on throttled 4G mobile; CLS 0 |
| `static` | any gate fails or any fallback fires (5.9); or `Still image` pressed | `loading`, only via `Still image` un-pressed (and the gates pass) | 0 bytes of engine JS requested |
| `loading` | gates pass; the import starts after `load` and idle (5.10) | `live` on the first frame; `static` on failure | first frame ≤ 300 ms after the chunk arrives; no task > 50 ms |
| `live` | first frame drawn; the canvas crossfades in over 200 ms | `static` on a fallback | per-tier frame budgets (5.8) |

**Sub-states inside `live`** (engine-internal; only the phase is reflected to the DOM):

- **Phase**, from the camera progress `p` (4.6):
  - `outside`: `p < 0.45`
  - `crossing`: `0.45 ≤ p < 0.65`
  - `hub`: `p ≥ 0.65`
- **Activity**:
  - `rendering`: the camera, a hover or the palette is moving, so a fresh sample is drawn each frame.
  - `converging`: accumulating samples `k = 1..N-1`.
  - `converged`: no rAF is scheduled until the next wake event. `portal:converged` is emitted.
- **Preview:** a realm is hovered or focused (`focus(id)`).
- **Departing:** a realm link was clicked. The camera pushes for 350 ms while the browser navigates.
- **Suspended:** the tab is hidden, the stage is off-screen, or `pagehide` fired. No frames render.

There is no timed entry animation, no stored "entered" flag and no replay.

**Rest positions.** The crossing is a move, not a place. The page comes to rest only at the gateway (`p = 0`) or the hub (`p = 1`): the root has `scroll-snap-type: y mandatory`, `#gateway` and `#realms` snap to their start, and `#realms` has `scroll-snap-stop: always`. Below the hub the reading surface scrolls freely: `#realms` has `scroll-margin-bottom: 1000lvh`, so its snap area runs past the end of the page, and a snap area taller than the viewport makes every position inside it valid (CSS Scroll Snap 1, 6.3). A gateway taller than the viewport scrolls freely inside itself the same way. Before this, a scroll that stopped part-way left the camera in the membrane with the gateway half gone and "Inside" alone over the even field. `check:portal` 11 drives wheel gestures of every size and PageDown through the crossing and requires each to rest at 0 or at the hub.

- **Returning visitors** start at the top like anyone else.
- **Back from an essay:** bfcache restores the scroll position, so the camera is already in the hub.
- **Reload with `#realms`:** native scroll lands in the hub.

### 4.5 Input mappings

| Input | `poster` / `static` | `live` |
|---|---|---|
| Click, or Enter key, on `Enter` (`[data-portal-enter]`) | `gateway-controls.ts` handles it (a native jump if JS is off): the steps listed below this table | the same; the camera follows the scroll |
| Space, wheel, touch swipe, PgDn, arrow keys | native scroll | native scroll. The camera follows `p` with a critically damped spring (τ = 80 ms): it lags slightly and never overshoots or leads |
| Esc | if a programmatic smooth scroll from Enter is in flight, finish it instantly (`scrollTo({top, behavior: 'instant'})`) | the same; also `engine.focus(null)` to end a preview |
| Tab / Shift+Tab | DOM order | DOM order. Focusing a realm link calls `engine.focus(id)`: the camera re-aims and the object is highlighted |
| Mouse or trackpad move over the world (`pointer: fine` only) | none | parallax ≤ 3° yaw/pitch (spring), and analytic picking (5.6). A hit sets `data-portal-hover` and `cursor: pointer` |
| Plain primary click on empty world area | none | if picking hits a realm, `link.click()`. If it hits the ring while `outside`, `enterLink.click()`. Ignore clicks whose target is inside `a, button, input, summary, [tabindex]` |
| Cmd/Ctrl/Shift/middle-click, long-press | native on the real links | native on the real links. Canvas picking ignores modified clicks |
| Click on a realm link (unmodified, primary) | native navigation | native navigation (never `preventDefault`) plus `engine.depart(id)`. **Amended (DESIGN-2.md §2.3 1):** a plain primary click or Enter while live in the hub phase, with motion allowed, is held for the 420 ms flight (DESIGN-2.md F1), with a 900 ms fallback that navigates anyway; every other case (modified or auxiliary clicks, touch long-press, reduced motion, any phase but `hub`, any state but `live`) stays native |
| Touch on the scene | none | none: no picking and no parallax on coarse pointers. Tap the plaques |
| Tilt, pinch, audio, single-key shortcuts | none | none |
| `Still image` button | toggles; see below this table | toggles; see below this table |
| Theme toggle | the poster restyles from tokens | the engine re-reads tokens and eases the palette over `--dur-theme` |

When Enter is activated, `gateway-controls.ts`:

1. Calls `preventDefault()`, but only for an unmodified primary click or the Enter key.
2. Runs `realms.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })`.
3. Runs `history.replaceState(null, '', '#realms')`, so no history entry is added.
4. Runs `#realms-heading.focus({ preventScroll: true })`.

The `Still image` button is visible only when the scene could run, or when a stored `still` preference exists:

- Pressing it sets `aria-pressed="true"`, stores `localStorage['rowland.motion'] = 'still'` and calls `boot.still()`.
- Un-pressing it removes the key and calls `boot.resume()`.

**Keyboard reach** after activating the skip link: Tab 1 reaches `Enter` and Tab 2 reaches `Latest: The Alignment Tax`. That meets the requirement of at most 6 Tabs to the newest essay.

### 4.6 Camera progress `p` and label sync

- **Progress.** `p = clamp((scrollY - worldTop) / (realmsTop - worldTop), 0, 1)`, where `worldTop` and `realmsTop` are document offsets cached by a `ResizeObserver` on `.world` (and refreshed on `load` and on `pageshow`). There are no layout reads per frame; reading `scrollY` is allowed.
- **Label sync** (tracked mode only), in the same rAF as the render:
  - For each realm, `P = project(anchor, camera, stageW, stageH)` (5.6).
  - The plaque's positioning box is `.realms`, so convert stage coordinates into `.realms` coordinates using the stage's sticky behaviour, with no layout reads:

    ```text
    stageTop  = scrollY < worldTop ? worldTop - scrollY : Math.min(0, realmsTop - scrollY)   // stage top, viewport px
    realmsVpT = realmsTop - scrollY                                                         // .realms top, viewport px
    plaque.style.transform = translate3d(${P.x}px, ${P.y + stageTop - realmsVpT}px, 0)
    ```

    At `p = 1`, and beyond it once the stage unsticks, the offset is 0, so labels move with the section.
  - If `P` is null (behind the camera), set `visibility: hidden`.
  - Quantize to 0.5 px and skip writes when nothing changed.
- **When the engine is not live**, nothing is transformed and the plaques stay in flow.

### 4.7 Reduced motion, no WebGL, no JS

| Condition | Result |
|---|---|
| JS disabled | poster, flow layout, every link works, `Enter` is a native `#realms` jump, the `Still image` button stays `hidden` |
| `prefers-reduced-motion: reduce` | **Amended 19 Dec 2026:** the engine loads and draws still frames (`MountOptions.still`): the camera holds the gateway pose until the crossing's midpoint, then cuts to the hub pose; no scroll-driven camera, parallax, push, focus aim, eased highlights, plate pull or column descent; realm links navigate natively (no flight). The play/pause button shows pressed (paused); play opts into the moving scene, flights included, stored as `rowland.motion = 'motion'`, and pause returns to still frames. Reason: Reduce Motion asks for less movement, not for no image, and iPhones with it on saw an empty band where the world is. No CSS animates `transform`; scroll jumps are instant; View Transitions are a ≤ 150 ms opacity crossfade only (6.5) |
| no WebGL2, software renderer, Save-Data, 2g/slow-2g, `deviceMemory ≤ 2`, compile failure, too slow, context lost twice | `static` with the matching reason; the poster stays; every link works |
| the OS preference changes to reduce while `live` | `boot.still()` runs immediately: the engine is destroyed and the canvas removed |

## 5. 3D engine contract (ENGINE: `src/scripts/portal/**`)

### 5.1 Files

| File | Purpose |
|---|---|
| `boot.ts` | gates, idle scheduling, `import('./engine')`, state attributes, the still preference. Its share is **≤ 1,200 B gzip**, including the Vite preload helper. It may import only types from `types.ts` (`import type`), so that `scene.ts` and `math.ts` stay out of the page chunk. Must contain the literal string `'rowland-portal-boot'` (for example `world.dataset.portalBoot = 'rowland-portal-boot'`) so GATES can find the chunk |
| `engine.ts` | `mount()`, the render loop, the input wiring, the label sync, the quality controller glue. Contains the literal `'rowland-portal-engine'` (it is written to `canvas.dataset.engine`) |
| `scene.ts` | **The single source of truth.** All numeric constants (5.4), `layoutFor()`, `cameraAt()`, `glslDefines()`. Pure; no DOM |
| `math.ts` | `project()`, `pick()`, vector helpers, easing functions, the spring. Pure; no DOM |
| `gl.ts` | `initGL()` (idempotent), program build with `KHR_parallel_shader_compile`, target allocation, accumulation and present passes, context loss handling |
| `shader.ts` | GLSL ES 3.00 source as TS template strings. **No comments inside the GLSL strings**; put the comments in TS around them. Tier variants come from `#define`s |
| `quality.ts` | initial tier selection and `QualityController` |
| `palette.ts` | reads `--world-*` from `getComputedStyle(world)`, converts sRGB to linear, eases palette changes |
| `types.ts` | shared types |

### 5.2 Exported API (exact signatures)

```ts
// src/scripts/portal/types.ts
export type RealmId = 'writing' | 'projects' | 'about' | 'contact';
export type HitId = RealmId | 'portal';
export type PortalState = 'poster' | 'loading' | 'live' | 'static';
export type PortalPhase = 'outside' | 'crossing' | 'hub';
export type Tier = 0 | 1 | 2; // 0 Workbench, 1 Eevee, 2 Cycles
export type FallbackReason =
  | 'no-webgl2' | 'reduced-motion' | 'save-data' | 'slow-network' | 'low-memory'
  | 'still' | 'software-renderer' | 'compile-failed' | 'too-slow' | 'context-lost';
export type Vec3 = readonly [number, number, number];
export interface Camera { pos: Vec3; target: Vec3; shift: readonly [number, number] }
export interface SceneLayout { mode: 'landscape' | 'portrait'; spread: number; aspect: number }
export interface PortalStats { tier: Tier; scale: number; samples: number; targetSamples: number }

// src/scripts/portal/boot.ts
export interface PortalBoot {
  readonly state: PortalState;
  /** Stop now: destroy the engine if mounted, remove the canvas, set static/still. */
  still(): void;
  /** Clear 'still', re-run the gates and load if they pass. */
  resume(): void;
}
export function bootPortal(world: HTMLElement): PortalBoot;

// src/scripts/portal/engine.ts (imported only by boot.ts, dynamically)
export interface MountOptions {
  tier: Tier | 'auto';            // from ?gl=t0|t1|t2, else 'auto'
  force: boolean;                 // ?gl=force: allow a software renderer, skip the deviceMemory gate
  onFirstFrame(): void;           // boot sets data-portal-state="live"
  onFallback(reason: FallbackReason): void; // boot sets static + reason, removes the canvas
  // Amended (DESIGN-2.md §2.3 4): FallbackReason is unchanged; MountOptions gains
  view?: 'writing' | 'projects';  // realm column or band (DESIGN-2.md F1, F2)
  fixedAim?: boolean;             // ?gl=force,fixed or aim=X:Y: the camera aim is pinned
  read?: boolean;                 // ?gl=force,read: preserveDrawingBuffer (DESIGN-2.md F16f)
}
export interface PortalHandle {
  focus(id: RealmId | null): void;  // re-aim the camera and highlight; null clears
  depart(id: RealmId): void;        // 350 ms push toward the object; never blocks navigation (kept for the native path, DESIGN-2.md §2.3 4)
  pause(): void;
  resume(): void;
  destroy(): void;                  // releases GL, removes listeners and the canvas
  readonly stats: PortalStats;
}
export function mount(world: HTMLElement, options: MountOptions): PortalHandle | null;

// src/scripts/portal/scene.ts
export function layoutFor(width: number, height: number): SceneLayout;
export function cameraAt(p: number, layout: SceneLayout): Camera; // the path in 5.4
export function glslDefines(layout: SceneLayout, tier: Tier, plates: number, accumulate: boolean): string;

// src/scripts/portal/math.ts
export function project(point: Vec3, cam: Camera, width: number, height: number): { x: number; y: number } | null;
export function pick(px: number, py: number, width: number, height: number, cam: Camera, layout: SceneLayout): HitId | null;
```

`gateway-controls.ts` (owned by GATEWAY) exports `bindGatewayControls(world: HTMLElement, boot: PortalBoot): void`. It consumes only `PortalBoot`.

### 5.3 DOM contract the engine consumes (provided by GATEWAY)

| Selector | Use |
|---|---|
| `[data-world]` | root. Listeners attach here: pointer events, delegated `focusin`/`focusout`/`click`. Attributes are written here |
| `[data-world-stage]` | the canvas parent; its size is observed with `ResizeObserver` |
| `[data-world-poster]` | left alone; the canvas covers it once live |
| `[data-world-caption]` | the engine writes `textContent` at most 4 times a second |
| `#gateway`, `#realms` | document offsets for `p` |
| `[data-portal-enter]` | the target of ring picking (`.click()`) |
| `[data-realm-link="<id>"]` | the real anchors: hover/focus become `focus(id)`, click becomes `depart(id)`, picking becomes `.click()` |
| `[data-realm-plaque="<id>"]` | the elements transformed in tracked mode |
| `[data-realm-plates]` on the writing link | integer N (1–64); compiled in as `#define PLATES N` |

Global inputs:

- `html[data-theme]`
- the `rowland:theme-change` event, a `CustomEvent` dispatched on `window` with `detail.theme` set to `'light'` or `'dark'` by `public/scripts/theme-toggle.js`
- `matchMedia('(prefers-reduced-motion: reduce)')`, including its `change` event
- `localStorage['rowland.motion']`
- the URL search param `gl`: `force`, `off`, `t0`, `t1` or `t2`

### 5.4 Scene (all numbers live in `scene.ts`; GLSL receives them as `#define`s or uniforms)

**Units and conventions.** Metres, y up, the floor is the plane `y = 0`. The camera moves from +z toward −z.

**Lens.** Use a fixed focal constant `F = 2.2`, with `uv = (2·frag − res) / min(res.x, res.y)` and `rd = normalize((uv.x − shift.x)·uu + (uv.y − shift.y)·vv + F·ww)`. Build the basis with `ww = normalize(target − pos)`, `uu = normalize(cross(ww, (0,1,0)))` and `vv = cross(uu, ww)`. This gives a 48.9° field of view on the short axis. The field of view is never animated. Lens shift is Blender's Shift X/Y; it is used only on portrait.

**Layout.**

- `aspect = w / h`
- `mode = aspect ≥ 1.2 ? 'landscape' : 'portrait'`
- `spread = mode === 'landscape' ? clamp(aspect / 1.6, 0.62, 1) : 0.62`
- Every hub x coordinate below is multiplied by `spread` (the uniform `uSpread`).

**Objects (SDFs and analytic surfaces)**

| # | Object | Geometry | Material |
|---|---|---|---|
| 1 | Floor | plane `y = 0` | `FLOOR`: albedo `--world-floor`, roughness 0.15, F0 0.04 |
| 2 | Ring (portal) | torus, centre (0, 1.5, 0), major R 1.25, minor r 0.06, axis z | `STEEL`: `--world-steel`, metallic, radial brushed highlight (anisotropic fake: modulate spec by `abs(sin(atan(q.y,q.x)·180))`). The inner lip (points whose normal faces the ring centre, `dot(n, normalize(c − p)) > 0.55`) emits `--world-emissive` × 3.0 × `uRingGain`, with `--world-emissive-core` where `> 0.9` |
| 3 | Membrane | analytic disc in the plane `z = 0`, radius 1.25 around (0, 1.5) | smoked glass: `col = mix(behind, glassTint, 0.62) + rim glow`, where `rim glow = emissive × 0.35 × smoothstep(0.8R, R, r)`. No swirl, no particles, no time animation |
| 4 | Writing: the plate stack | N plates (`PLATES`). Each is a rounded box with half extents (0.30, 0.006, 0.42) and rounding 0.004. Pitch 0.022 m, the first plate centred at y 0.006. Stack origin (−2.0·s, 0, −5.2). Plate `i` is rotated about y by `−0.20 + 0.045·i` rad and shifted by x `+0.004·i`. Use limited domain repetition: `i = clamp(round((p.y − 0.006)/0.022), 0, N−1)`, one box evaluation | `GLASS`: `--world-glass`, F0 0.06, strong Fresnel. Edge highlight where within 0.006 of a box edge. The top plate's (`i = N−1`) edges emit `--world-emissive` × 2.0; all edges × `0.4·uHover.x` |
| 5 | Projects: the block | rounded box, centre (0, 0.9, −6.4), half (0.5, 0.9, 0.5), rounding 0.02 | `ALU`: `--world-metal`, metallic, roughness 0.35, vertical brushed streaks |
| 5a | Cutaway (only when `uCut > 0.001`) | subtract a box covering the front-right quadrant (`x > 0`, `z > −6.4`) from the top down to the depth `1.8·uCut`. Inside it, a lattice of 0.012 m bars on a 0.18 m grid in all three axes, intersected with the block | lattice: `--world-emissive` × 1.6 |
| 6 | About: the plumb bob | a sphere of radius 0.13 at (2.0·s, 1.02, −5.0), smooth-unioned (k 0.03) with a cone from y 1.0 down to its tip at y 0.62 (base radius 0.13) | `BRONZE`: `--world-bronze`, metallic, roughness 0.25; × (1 + 0.6·`uHover.z`) |
| 6a | Thread | analytic segment from (2.0·s, 1.15, −5.0) to (2.0·s, 4.5, −5.0), drawn as an anti-aliased line (closest ray-to-segment distance against the pixel footprint), not marched | `--world-key` × 0.5 |
| 7 | Contact: floor mark | an analytic annulus on the floor hit, centre (2.0·s, 0, −5.0), radius 0.42, width 0.03 | `--world-emissive` × (1.2 + 1.0·`uHover.w`) |

**Portal rule** (the signature effect). Each primary ray computes `t0`, where it crosses the plane `z = 0`.

- **Camera at `z > 0`:** hub objects (4–7) are enabled only for rays whose crossing point satisfies `|xy − (0, 1.5)| < 1.25` and `t0 > 0`. Every other ray sees only the outside studio: floor, ring, haze.
- **Camera at `z ≤ 0`:** hub objects are always enabled.
- **Reflected rays** apply the same rule from their own origin.
- **`pick()` mirrors this rule** for hub colliders.

**Lights**

- **Key light ("softbox").**
  - Direction toward the light: `normalize(−0.55, 0.75, 0.35)`. Colour: `--world-key`. Intensity 2.2 in dark, 3.0 in light.
  - Shadows depend on the tier:
    - T2: soft shadows, 24 steps, k = 10.
    - T1: none, but a 5-tap analytic AO.
    - T0: AO only.
- **Ring practical.** For a shaded point p, take the closest point on the ring circle, `q = c + R·normalize(vec3(p.xy − c.xy, 0))`. The irradiance is emissive × `1 / (1 + 0.35·|p − q|²)` × max(N·L, 0).
- **Ambient.** A hemisphere: sky `--world-haze`, ground `--world-floor` × 0.5, intensity 0.35.
- **Haze.**
  - Fog: `1 − exp(−0.035·t)` toward `--world-haze`.
  - Glow accumulated during the march: `glow += exp(−14·dTorus) · 0.035 · h` (from the prototype).
  - The glow is added as emissive × glow × 1.8.

**The crossing field.** Let `f = (1 − smoothstep(0.05, 0.40, |cam.z|)) · step(|cam.xy − (0, 1.5)|, 1.25)`. The final colour is `mix(col, field, f)`, where `field` is `--world-field`, which sits near the frame's mean luminance. There are no streaks, flashes or FOV punch.

**Camera keys** (`pos` → `target`, plus `shift`):

| Key | Landscape | Portrait |
|---|---|---|
| K0 gateway (p = 0) | (−1.6, 1.3, 6.2) → (−1.6, 1.3, 0), shift (0, 0) | (0, 1.8, 7.0) → (0, 0.9, 0), shift (0, 0) |
| K1 crossing (p = 0.55) | (0, 1.5, 0) → (0, 1.35, −5.6), shift (0, 0) | (0, 1.5, 0) → (0, 1.3, −5.6), shift (0, 0) |
| K2 hub (p = 1) | (0, 1.65, −0.8) → (0, 0.95, −5.6), shift (0, 0) | (0, 2.4, −0.4) → (0, 0.0, −5.6), shift (0, 0.6) |

**Path**

- For `p ∈ [0, 0.55]`: `a = easeApproach(p / 0.55)`, `cubic-bezier(0.55, 0, 0.8, 0.7)`, and lerp K0 to K1.
- For `p ∈ (0.55, 1]`: `b = easeEmerge((p − 0.55) / 0.45)`, `cubic-bezier(0.05, 0.475, 0.1, 1)`, and lerp K1 to K2.
- The camera is moving when it meets the membrane: approach speeds up into K1 and emerge leaves it at nearly the same speed along z. The first build used `--ease-cross` into K1 and `--ease-settle` out of it, both with zero speed at K1, so the camera stopped in the plane z = 0 and the even crossing field filled the frame for 16% of the scroll in landscape (20% in portrait). Now it is 3% (6%).
- Lerp `pos`, `target` and `shift` component-wise.

**Modifiers**, applied in this order after the path:

1. **Parallax** (fine pointer only). A yaw/pitch offset of at most ±3°, as a spring with stiffness 120 and critical damping, applied to `target` around `pos`.
2. **Focus re-aim.** `target` moves 25% of the way toward the focused realm's anchor, capped at 10° of rotation, over `--dur-focus` with `--ease-focus`.
3. **Departure.** `pos` moves 35% of the way toward the realm anchor over `--dur-depart` with `--ease-depart`.

The rotation rate never exceeds 30°/s for camera motion the engine animates itself. Scroll-driven motion follows the user's own input.

**Label anchors and pick colliders** (`s` = spread)

| Id | Anchor | Collider |
|---|---|---|
| `portal` | none (the Enter link is in the DOM) | disc in the plane z = 0, centre (0, 1.5), r 1.25; only when `cam.z > 0` |
| `writing` | (−2.0·s, 0.62, −5.2) | AABB, centre (−2.0·s, 0.22, −5.2), half (0.46, 0.24, 0.52) |
| `projects` | (0, 2.05, −6.4) | AABB, centre (0, 0.9, −6.4), half (0.52, 0.92, 0.52) |
| `about` | (2.0·s, 1.30, −5.0) | sphere, centre (2.0·s, 0.9, −5.0), r 0.28 |
| `contact` | (2.0·s, 0.0, −4.55) | disc in the plane y = 0, centre (2.0·s, 0, −5.0), r 0.48 |

**Projection oracle** (GATES and ENGINE unit checks; tolerance ±1 px; CSS px from the stage's top-left):

| Viewport | Mode / spread | Gateway ring centre | Ring outer radius | Hub: writing | Hub: projects | Hub: about | Hub: contact |
|---|---|---|---|---|---|---|---|
| 1440×900 | landscape, 1.000 | (975.5, 418.1) | 209.2 | (280.3, 534.5) | (720.0, 232.6) | (1190.7, 388.9) | (1221.4, 723.7) |
| 1280×800 | landscape, 1.000 | (867.1, 371.6) | 185.9 | (249.1, 475.1) | (640.0, 206.8) | (1058.4, 345.7) | (1085.7, 643.3) |
| 1024×768 | landscape, 0.833 | (730.0, 356.7) | 178.4 | (199.3, 456.1) | (512.0, 198.5) | (846.7, 331.8) | (868.6, 617.5) |
| 390×844 | portrait, 0.620 | (195.0, 385.4) | 82.7 | (90.8, 271.8) | (195.0, 136.6) | (309.7, 219.1) | (306.4, 344.5) |

In the table, the gateway columns use K0 and the hub columns use K2, with no parallax, no focus and no departure. The portrait hub values include the 0.6 lens shift. The script that produced them is at `/tmp/claude-0/s/066195932424/scratchpad/lead/oracle.mjs`; it is not shipped.

**Uniforms**

| Uniform | Meaning |
|---|---|
| `uRes` vec2 | size of the render sub-rect in pixels |
| `uCamPos`, `uCamTgt` vec3 | camera |
| `uShift` vec2 | lens shift |
| `uSpread` float | layout spread |
| `uFrame` int | sample index k |
| `uJitter` vec2 | subpixel offset (R2 sequence; 0 when k = 0) |
| `uHover` vec4 | writing, projects, about, contact; each 0..1, eased over 150 ms |
| `uRingGain` float | 1.0; 1.6 while Enter or the ring is hovered |
| `uCut` float | 0..1 over 450 ms with `--ease-light` on Projects hover/focus; reversed on leave |
| `uExposure` float | exposure |
| `uVoid`, `uHaze`, `uFloor`, `uSteel`, `uMetal`, `uBronze`, `uGlass`, `uEmit`, `uEmitCore`, `uField`, `uKey` vec3 | palette, linear RGB |
| `uKeyGain` float | key light intensity |

**`#define`s** from `glslDefines()`: `TIER`, `STEPS`, `REFL_STEPS`, `SHADOW_STEPS`, `PLATES`, `ACCUM`, plus every geometry constant above.

### 5.5 Render pipeline

1. **Targets.** One RGBA16F accumulation texture, allocated once at the canvas's maximum size. Use `EXT_color_buffer_float`, or else `EXT_color_buffer_half_float`. If neither is available, set `ACCUM 0` and use a single RGBA8 target.
2. **Scene pass.** Draw a full-screen triangle into a viewport sub-rect of size `canvas × scale`. For sample k:
   - k = 0 is deterministic: no jitter, mirror-sharp reflection, analytic soft shadow. This gives clean, stable motion frames.
   - k ≥ 1 adds:
     - a subpixel jitter from the R2 sequence
     - a glossy reflection lobe, roughness 0.15
     - a rotated penumbra offset for the area light
     - a haze step offset using interleaved gradient noise
   - Accumulate with blending: `gl.blendColor(0,0,0, 1/(k+1))` and `blendFunc(CONSTANT_ALPHA, ONE_MINUS_CONSTANT_ALPHA)`.
3. **Present pass.**
   - Read the sub-rect (`uv · scale`).
   - Tone map **luminance only** with ACES (Narkowicz), `col *= aces(L)/max(L, 1e-4)`, so the umber hue survives.
   - Apply the sRGB gamma, a vignette `0.35 + 0.65·(16·x·y·(1−x)·(1−y))^0.18`, and an interleaved-gradient-noise dither of ±0.5/255.
   - Write to the default framebuffer at canvas size.
4. **Converge, then sleep.** Any change to the camera, hover, cut, palette, size or scale resets k to 0. When k + 1 reaches the tier's target N, emit `portal:converged`, set the caption to `{Tier} · N/N samples`, and stop scheduling rAF. A wake event schedules a single rAF. **Amended (DESIGN-2.md §2.3 8):** the caption format becomes `{Tier} · {k}/{N} samples · {W}×{H}`, plus ` · {Pass}` when a render pass other than Combined is shown (DESIGN-2.md F5, F6).

   **Wake events:** scroll, `pointermove` (fine pointer), `focusin`, `focusout`, `pointerover`, `pointerout` on a realm link, resize, theme change, `visibilitychange` to visible, `pageshow`.

5. **Canvas size** is the stage's CSS size × `min(devicePixelRatio, dprCap)`. Create the context with `{ alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }`. For `?gl=force`, `preserveDrawingBuffer: true` is allowed so tests can read pixels.

### 5.6 Projection and picking math (JS mirrors the shader exactly)

```text
S = min(W, H)
basis(cam): ww = normalize(target − pos); uu = normalize(cross(ww, [0,1,0])); vv = cross(uu, ww)

project(P):
  d = P − pos
  z = d·ww; if z ≤ 0.05 return null
  u = F·(d·uu)/z + shift.x
  v = F·(d·vv)/z + shift.y
  return { x: W/2 + u·S/2, y: H/2 − v·S/2 }

pick(px, py):
  u = (2·px − W)/S − shift.x
  v = (H − 2·py)/S − shift.y
  rd = normalize(u·uu + v·vv + F·ww); ro = pos
  hubOn = pos.z ≤ 0 || (t0 = −pos.z/rd.z, t0 > 0 && |(ro + rd·t0).xy − (0, 1.5)| < 1.25)
  tests: ring disc (only if pos.z > 0) → 'portal'; if hubOn: slab AABB (writing, projects),
         ray–sphere (about), plane y = 0 disc (contact)
  return the nearest hit id, or null
```

- `pointermove` is coalesced to one rAF.
- The stage rect is cached by `ResizeObserver` plus `scroll`. The stage is sticky, so its rect is the viewport while the world is in view.
- Four ray tests take well under 1 ms.
- The hover from picking and the hover from DOM focus/pointer feed the same `uHover` targets. The most recent source wins.
- **Idempotent hover:** re-hovering an already hovered id starts no new animation.

### 5.7 Quality tiers (Blender engine names)

| Tier | Name | Steps | Reflection | Shadows | Samples N (if ACCUM) | Scale range | DPR cap | FPS cap | Budget per frame (real GPU) |
|---|---|---|---|---|---|---|---|---|---|
| T2 | Cycles | 96 | 48 steps, glossy | soft, 24 steps | 16 | 0.75–1.0 | 1.5 | 60 | ≤ 8 ms |
| T1 | Eevee | 56 | 28 steps | AO only | 8 | 0.5–0.75 | 1.0 | 60 | ≤ 12 ms |
| T0 | Workbench | 32 | none: a Fresnel gradient floor | AO only | 1 | 0.4–0.5 | 1.0 | 30 | ≤ 20 ms |

Without `ACCUM`, N = 1 on every tier, and dithering hides banding.

**Initial tier** (`'auto'`):

- **T2:** `!matchMedia('(pointer: coarse)').matches && hardwareConcurrency ≥ 8 && (deviceMemory ?? 8) ≥ 8 && screen.width·screen.height·dpr² ≤ 3840·2160`
- **else T1:** `hardwareConcurrency ≥ 4 && (deviceMemory ?? 4) ≥ 4`
- **else T0**

**Software renderer.** Read `WEBGL_debug_renderer_info`. If `UNMASKED_RENDERER_WEBGL` matches `/SwiftShader|llvmpipe|Software|Microsoft Basic Render/i`, fall back with `software-renderer`, unless `force` is set.

**`QualityController`** (in `quality.ts`):

```ts
export class QualityController {
  constructor(start: Tier);
  /** Feed one rAF delta in ms while rendering. Returns the decision for the next frame. */
  sample(dtMs: number): { tier: Tier; scale: number; fallback?: 'too-slow' };
}
```

- Use an EMA of rAF deltas with α = 0.1. The disjoint timer query is unavailable in Safari and headless, so it is not used.
- If the EMA stays above 1.15 × budget for 10 consecutive frames, `scale *= 0.85`, quantized to 0.05 and clamped to the tier minimum. Once at the minimum, drop one tier.
- If the EMA stays below 0.75 × budget for 60 frames, `scale *= 1.07`, up to the tier maximum. Never raise the tier.
- If T0 at minimum scale still has an EMA above 40 ms after 2 s, return `fallback: 'too-slow'`.
- On a 120 Hz display, cap at the tier's FPS cap by skipping rAF ticks.
- On portrait with a coarse pointer: a median frame above 33 ms for 1 s means `too-slow`.

**Shader compile**

- First compile the T0 program. If `KHR_parallel_shader_compile` is present, compile the target tier in parallel too, poll `COMPLETION_STATUS_KHR` once per rAF, and swap the program when it is ready.
- Without the extension, compile **only** the initial tier, so there is never a second synchronous compile after the first frame. Tier drops compile the lower program on demand.
- A compile or link failure means `compile-failed`, which triggers the fallback.
- The first frame renders at scale 0.5 of the tier and then ramps up.

### 5.8 Budgets

**Amended (DESIGN-2.md §2.3 5).** The budgets for Boundary II are DESIGN-2.md §11, enforced by `verify:launch-gates` and mirrored in `docs/launch-gates.md`: among them the engine graph rises to 21,504 B and a new engine-core gate of 17,408 B keeps the lazy split honest. The table below is the first release's.

| Item | Budget |
|---|---|
| The page-level portal chunk: the module containing `'rowland-portal-boot'`. Vite bundles `boot.ts`, `gateway-controls.ts` and the preload helper into it (gzip −9) | **≤ 1,800 B hard gate**. Shares: boot ≤ 1,200, gateway-controls ≤ 500 |
| Engine graph, everything reachable only through `import('./engine')` (gzip −9) | **≤ 14,336 B hard gate**; target ≤ 10,240 B |
| Main-thread work from engine import to first frame | no task > 50 ms; added TBT < 50 ms |
| `pointermove` / `focus` / `click` handlers | < 2 ms each |
| GPU at rest | 0 frames after convergence |
| Third-party code, textures, models, HDRIs, fonts, WASM, workers, `eval` | none |
| Extra network requests | 1 (the engine chunk; the boot chunk is part of the page's module graph) |

These budgets need no CSP change. WebGL is not governed by CSP, and the chunks are same-origin under `/_astro/` (immutable cache).

### 5.9 Fallbacks and lifecycle

| Trigger | Where it is checked | Reason |
|---|---|---|
| `!('WebGL2RenderingContext' in window)` | boot | `no-webgl2` |
| `prefers-reduced-motion: reduce` | boot | none since 19 Dec 2026: still frames (4.7); the reason stays in the type |
| `navigator.connection?.saveData` | boot | `save-data` |
| `effectiveType` is `2g` or `slow-2g` | boot | `slow-network` |
| `navigator.deviceMemory ≤ 2` (unless `force`) | boot | `low-memory` |
| `localStorage['rowland.motion'] === 'still'`, or `?gl=off` | boot | `still` |
| `getContext('webgl2')` returns null | engine | `no-webgl2` |
| renderer string is a software renderer (unless `force`) | engine | `software-renderer` |
| compile or link fails | engine | `compile-failed` |
| the controller returns `too-slow` | engine | `too-slow` |
| `webglcontextlost` twice within 60 s | engine | `context-lost` |

**Context loss:**

- On `webglcontextlost`: call `preventDefault()`, stop the loop, and set `data-portal-state="poster"`, which shows the poster.
- On `webglcontextrestored`: re-run the idempotent `initGL()`, recompile T0 and resume.
- A second loss within 60 s means `static` permanently for this page view.

**Pausing:**

- An `IntersectionObserver` on `[data-world-stage]` pauses rendering when the stage is out of view.
- `visibilitychange` to hidden pauses.
- `pagehide` pauses.
- `pageshow` with `persisted` re-reads the offsets, snaps the camera to `p` without easing, and renders.

**bfcache:** no `unload` or `beforeunload` listeners. If DevTools reports WebGL as a bfcache blocker on `/`, call `WEBGL_lose_context.loseContext()` on `pagehide` and `restoreContext()` on `pageshow`.

### 5.10 Lazy loading (nothing blocks first paint)

`bootPortal(world)` does the following, in order:

1. **Synchronous gates.** If one fails, set `static` and its reason, and show or hide the Still button (4.5). Done.
2. **Schedule.** If `document.readyState === 'complete'`, run `requestIdleCallback(go, { timeout: 2000 })`; fall back to `setTimeout(go, 1)`. Otherwise run that same scheduling on `load`.
3. **`go()`:**
   - `performance.mark('portal:import')`
   - set `data-portal-state="loading"`
   - `const { mount } = await import('./engine')`
   - `handle = mount(world, { tier, force, onFirstFrame, onFallback })`
   - if `handle` is null, the state is `static`
4. **`onFirstFrame`:** `performance.mark('portal:first-frame')` and `data-portal-state="live"`. The canvas fades in by CSS.

Boot never imports the engine statically, so post pages never reference the engine chunk. The boot module is only included by `PortalWorld.astro`.

### 5.11 Events emitted on `[data-world]`

| Event | Detail |
|---|---|
| `portal:state` | `{ state: PortalState, reason?: FallbackReason }` |
| `portal:phase` | `{ phase: PortalPhase }` |
| `portal:firstframe` | none |
| `portal:converged` | `{ samples: number, tier: Tier }` |

**Amended (DESIGN-2.md §2.3 6).** Two events join the table:

| Event | Detail |
|---|---|
| `portal:refine` | `{ state: 'start' \| 'sample' \| 'done', samples, width, height, tiles }`, dispatched by the engine during rest refinement (DESIGN-2.md F5) |
| `portal:shading` | `{ pass: PassName }`, dispatched by `gateway-controls.ts` and consumed by the engine (DESIGN-2.md F6) |

`portal:converged` keeps its shape and now fires when the rest image reaches N/N samples.

Performance marks: `portal:import`, `portal:first-frame`, `portal:converged` (first time only). These events are for tests and for GATEWAY's optional CSS hooks. There are no other cross-module channels.

### 5.12 Headless verification (dev only, not part of `verify:all`)

- **Environment.** Playwright 1.63 is installed globally at `/opt/node22/lib/node_modules/playwright`, with Chromium 158 at `/opt/pw-browsers/chromium-1243`.
  - `chromium.launch()` with **no args** gives WebGL2 on SwiftShader (ANGLE/Vulkan).
  - **Do not pass `--enable-gpu`.**
  - `KHR_parallel_shader_compile` and the timer query are absent there; `EXT_color_buffer_half_float` is present.
- **Opting in.** Pages must use `?gl=force`, because the renderer is software.
- **Reference timings.** These are SwiftShader on 4 vCPU and only relative:
  - prototype T0 at 640×360, scale 0.5: 10.8 ms
  - prototype T2 at 1280×720, scale 0.5: 81.8 ms
  - the regression tripwire for the real scene: T0 at 640×360 and scale 0.5 must stay ≤ 25 ms.
  - **Calibrated (2026-12-18).** A fixed SDF-loop shader at 320×180 takes 6.7 ms here (6.3 on 2 cores, 7.9 on 1), and the real scene about the same (frame/calibration 0.96–1.24). CI runners measured 25.6–43.7 ms for the scene, so the tripwire times the calibration shader in the same run and scales 25 ms by calibration / 6.7 when that is above 1: on any machine the scene may take at most 3.7× the calibration shader.
- **The script.** GATES writes `scripts/check-portal.mjs`. It resolves Playwright with `createRequire(import.meta.url)` and `paths: [execSync('npm root -g').toString().trim()]`. If Playwright is missing, it prints `SKIP check-portal: playwright not found` and exits 0. It serves `dist/` with a tiny `node:http` static server. The checks are in section 9.3.

## 6. Realm pages

All realm pages are reading surfaces:

**Amended (DESIGN-2.md §2.3 2).** `/writing/` and `/projects/` carry the world in a column (wide) or a band (narrow) beside or above the list, never beside essay text; after idle it converges and sleeps, under the same gates as `/`. Posts, About, Contact, the taxonomies and the 404 stay WebGL-free. The two bullets below now apply to every realm page except that world.

- no WebGL
- no new client JS beyond what each page loads today
- normal document scroll on `window`
- no scroll containers, no transform-based smooth scrolling, no `overflow: hidden` ancestors around articles

### 6.1 `/writing/` (REALMS: `src/pages/writing/index.astro`)

Move today's `src/pages/index.astro` body here, except the Organization JSON-LD, which stays on `/`. Use `layout="home"` and the title and description from 1.3. Canonical: `https://rowlandekemezie.com/writing/`.

DOM order (preserve every existing hook and class):

```html
<div class="home-layout">
  <div class="home-intro-wrap reveal">
    <WritingIntro posts={allPosts} />   <!-- h1#writing-heading "Writing", ReadingSummary, PostSearch -->
  </div>
  <p class="realm-state writing-state">21 essays · 3 archived · latest December 7, 2026</p>
  <nav class="writing-sections" aria-label="Writing sections">Series · Tags · Categories · RSS</nav>
  <section class="home-feed reveal reveal-delay" aria-label="Latest writing"> 5 × PostCard </section>
  <PostArchive posts={earlierPosts} />
</div>
```

- **The plate strip.** `.writing-state::before` draws a 3 px tall strip of N hairlines, one per current essay, with the newest in `--accent`. Use `repeating-linear-gradient` in external CSS, with N passed as `style="--plates:18"`.
- **Rows.** A PostCard's top rule lights from left to right on hover or focus (`background-size` transition, `--dur-reveal` `--ease-settle`). This is disabled under reduced motion.
- **VT name:** `#writing-heading { view-transition-name: realm-writing }`.
- **Budget:** ≤ 31,000 B HTML. That is today's home budget, inherited.

### 6.2 `/projects/` (REALMS: `src/pages/projects/index.astro`)

`layout="default"`, canonical `https://rowlandekemezie.com/projects/`.

```html
<div class="page-flow realm-page" data-realm-page="projects">
  <header class="realm-head">
    <h1 id="projects-heading">Projects</h1>
    <p class="lede">Turn ambiguous business problems into maintainable software with clear architecture and explicit tradeoffs.</p>
    <p class="realm-state">3 projects · 3 systems written down</p>
  </header>
  <section aria-labelledby="built-heading">
    <h2 id="built-heading">Built</h2>
    <ol class="project-list">
      <li class="project" id="object-edge">
        <svg class="project-glyph" aria-hidden="true" width="40" height="40"><use href="#cutaway"></use></svg>
        <h3>object-edge</h3>
        <blockquote class="project-line"><p>{line}</p></blockquote>
        <p class="project-source">From <a href="{lineSource.href}">{lineSource.label}</a></p>
        <!-- relation, if set: <p class="project-relation">Part of swfactory</p> -->
        <ul class="project-links"><li><a href="…">Source</a></li><li><a href="…">Essay</a></li></ul>
      </li>
    </ol>
  </section>
  <section aria-labelledby="written-heading">
    <h2 id="written-heading">Systems I've written down</h2>
    <ol class="casebook">
      <li><a href="/series/building-integration-systems/">Building Integration Systems</a>
          <span class="realm-state">Series · 4 parts</span> <p>{first part's description}</p></li>
      <li> … AI and Professional Practice · Series · 3 parts … </li>
      <li> … How Far Can You Get Building a CDN on Top of S3-Compatible Object Storage? · Essay … </li>
    </ol>
  </section>
</div>
<svg width="0" height="0" hidden><symbol id="cutaway" viewBox="0 0 40 40">…</symbol></svg>
```

- **The cutaway glyph** is one SVG symbol of at most 400 B: a block drawn in `currentColor` 1.5 px strokes, with the front-right quadrant removed and three lattice lines in `--accent`.
- **Layout.** Projects are a 1-column list at a 46rem measure. From 60rem, use 2 columns with the glyph in the gutter. The casebook follows the same grid. With 3 projects and 3 casebook entries the page reads as deliberate.
- **Rendering rules.**
  - Fields that are undefined render nothing.
  - External links are plain `<a href>` (same tab).
  - Titles and descriptions in the casebook are resolved at build time from the content collection. **The build throws** if a `writtenDown` ref does not resolve.
- **VT name:** `#projects-heading { view-transition-name: realm-projects }`.
- **Budget:** ≤ 16,000 B HTML.

### 6.3 `/about/` (REALMS: `src/pages/about.astro`)

Keep everything the checks rely on:

- `class="about-avatar"`, `class="about-socials"`
- the full `site.positioning` string
- `data-email-link`, with no raw email
- `href="/about/" aria-current="page"` (from the header)
- no `contactPoint`

Additions:

1. **The plumb line.** `.about-shell` gets a 1 px `--accent` vertical rule in the left gutter, from the H1 baseline down to the "How I work" heading, ending in a 10 px `--world-bronze` diamond (`::after`, `rotate(45deg)`). It is pure CSS, hidden below 48rem, and has no motion.
2. **The principle block**, after "How I work": a `<blockquote class="about-principle">` containing the two lines from 1.3 in `--font-serif` at `--text-lg`, and the attribution from 1.3.
3. **VT name:** the about H1 gets `view-transition-name: owner-name`.
4. **Budget:** ≤ 17,000 B HTML (today 15,348).

### 6.4 Post pages (minimal chrome changes; reading quality first)

| Change | Owner | Bytes added to the post HTML |
|---|---|---|
| Header nav becomes Writing / Projects / About; `Writing` is `aria-current` on posts | SHELL | about −30 |
| Brand mark: a 0.9 em umber ring before the site title, from `.site-brand::before` (border plus inner glow) | SHELL | 0 |
| Eyebrow prefix: `.article-head .eyebrow::before { content: "Writing · " }` | SHELL | 0 |
| `MermaidRenderer` rendered only when `loadMermaid` is true | SHELL (prop) + REALMS (passes `loadMermaid={/```mermaid/.test(post.body ?? '')}`) | about −100 on 18 of 21 posts |
| Inline ScrollProgress/ScrollTop scripts move into the bundled module `src/scripts/chrome.ts`, imported in BaseLayout's existing `<script>` next to `reading-experience` | SHELL | about −1,900 |
| `pagereveal` inline head script (6.5) | SHELL | about +190 |

**Unchanged:**

- `data-reading-article`, `data-article-path`, `.prose[data-reading-prose]`, `data-reading-status`, `data-reading-completion` ("Reading complete", "Saved on this device."), `data-reading-toggle` after the prose, only "Mark unread"
- the TOC DOM chain and breakpoints (`70rem` / `70.001rem`), `top: 1.25rem` sticky, `scroll-margin-top: 4rem`
- `[data-scroll-progress]` (fixed, z 40) and `button[data-scroll-top]`. The markup stays; only their scripts move.
- subscribe form hooks (`.subscribe-status` stays a class)
- Mermaid selectors
- email links
- `.page-flow`, `.article-shell`, `.article-head`, `.article-meta`, `.eyebrow`, `.prose`, `.reveal`, `.reveal-delay-2`, `.tag-list`
- the 68ch measure and 1.78 line-height

There is no WebGL, no cursor effect and no ambient motion next to text.

### 6.5 Cross-document View Transitions (SHELL, global CSS plus one inline script)

```css
@view-transition { navigation: auto; }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: var(--dur-fade); }
.site-brand { view-transition-name: brand; }
html:active-view-transition-type(portal)::view-transition-old(root) { animation: none; }
html:active-view-transition-type(portal)::view-transition-new(root) {
  animation: portal-iris var(--dur-iris) var(--ease-settle) both;
}
@keyframes portal-iris {
  from { clip-path: circle(0% at 50% 50%); }
  to   { clip-path: circle(150% at 50% 50%); }
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*) { animation: none; }
  ::view-transition-old(root), ::view-transition-new(root) { animation-duration: 150ms; }
  html:active-view-transition-type(portal)::view-transition-new(root) { animation: none; }
}
```

**Amended (DESIGN-2.md §2.3 3).** New view-transition types `flight`, `iris-at` and `ring` (DESIGN-2.md F1, F3); the head script grows from ≤ 200 B to ≤ 700 B raw minified, gated by `verify:launch-gates` (`rawBudgetBytes.headVtScript`).

The inline head script, ≤ 200 B minified and placed right after the theme init script (first release):

```js
addEventListener('pagereveal',e=>{try{const f=navigation.activation.from;if(e.viewTransition&&f&&new URL(f.url).pathname==='/')e.viewTransition.types.add('portal')}catch{}})
```

The named morphs need no JS:

- `owner-name`: gateway H1 → about H1
- `realm-writing`: hub label → /writing/ H1
- `realm-projects`: hub label → /projects/ H1
- `brand`: every page

Never use Astro `ClientRouter`. It breaks every `DOMContentLoaded` initialiser on the site and costs 5.4 KB gzip. Browsers without View Transitions get normal navigations.

### 6.6 Shared header on the gateway (SHELL)

When `layout === 'gateway'`:

- The header renders `data-over-world`. CSS sets `position: absolute; inset-inline: 0; top: 0; z-index: 5`, with a transparent background, the brand and links in `--world-heading`, and the toggle unchanged.
- `main` is full-bleed (`width: 100%; max-width: none; padding: 0`).
- `ScrollProgress` and `ScrollTopButton` are **not rendered**.
- The footer renders as usual.

## 7. Projects data (`src/lib/projects.ts`, REALMS)

### 7.1 Types

```ts
export type ProjectLinkLabel = 'Source' | 'Site' | 'Essay';
export interface ProjectLink { label: ProjectLinkLabel; href: string }
export interface Project {
  id: string;                                   // kebab-case; used as the #anchor
  name: string;
  line: string;                                 // the project's own words, verbatim
  lineSource: { label: string; href: string };  // where the line is quoted from
  links: readonly ProjectLink[];
  relation?: string;                            // verbatim from the project's own page
  role?: string;                                // TODO(owner): not rendered while undefined
}
export type WrittenDownRef =
  | { kind: 'series'; slug: string }
  | { kind: 'post'; slug: string };
export const projects: readonly Project[];
export const writtenDown: readonly WrittenDownRef[];
```

### 7.2 Entries: only confirmed ownership

```ts
export const projects = [
  {
    id: 'object-edge',
    name: 'object-edge',
    line: 'A small TypeScript implementation with S3-compatible object storage as the durable origin, a disk cache at each logical point of presence, and a router that moves the same request through different edge nodes.',
    lineSource: { label: 'How Far Can You Get Building a CDN on Top of S3-Compatible Object Storage?', href: '/posts/building-a-cdn-on-s3-compatible-object-storage/' },
    links: [
      { label: 'Source', href: 'https://github.com/rowlandekemezie/object-edge' },
      { label: 'Essay', href: '/posts/building-a-cdn-on-s3-compatible-object-storage/' },
    ],
  },
  {
    id: 'swfactory',
    name: 'swfactory',
    line: 'The software factory, daily — news, papers and hands-on lessons on harness engineering.',
    lineSource: { label: 'swfactory.org', href: 'https://swfactory.org/' },
    links: [
      { label: 'Site', href: 'https://swfactory.org/' },
      { label: 'Source', href: 'https://github.com/rowlandekemezie/swfactory' },
    ],
    // TODO(owner): how to credit swfactory (role); confirm the repo is public.
  },
  {
    id: 'proofworks',
    name: 'Proofworks',
    line: 'A factory game about shipping software and proving it works.',
    lineSource: { label: 'play.swfactory.org', href: 'https://play.swfactory.org/' },
    relation: 'Part of swfactory',
    links: [
      { label: 'Site', href: 'https://play.swfactory.org/' },
      { label: 'Source', href: 'https://github.com/rowlandekemezie/proofworks' },
    ],
  },
] as const satisfies readonly Project[];

export const writtenDown = [
  { kind: 'series', slug: 'building-integration-systems' },
  { kind: 'series', slug: 'ai-and-professional-practice' },   // TODO(owner): confirm it belongs here
  { kind: 'post', slug: 'building-a-cdn-on-s3-compatible-object-storage' },
] as const satisfies readonly WrittenDownRef[];
```

The evidence for each, all gathered in the research phase:

- **object-edge:** the owner's essay says "I built `object-edge`" and links the repo under their GitHub handle.
- **swfactory:** runs on the owner's Cloudflare account; its JSON-LD `sameAs` points to their GitHub repo.
- **Proofworks:** links its source on their GitHub and says "Part of swfactory".

The repositories themselves could not be fetched, so whether they are public is TODO(owner).

### 7.3 Needs owner confirmation (never on the page, never linked)

| Candidate | Status |
|---|---|
| InstaXiv (instaxiv.com) | no ownership evidence: no byline, footer or GitHub link; only circumstantial similarities |
| Marginalia (a subdomain of the owner's domain) | returns only `{"error":"Not found."}`; looks like an API with no public face; purpose unknown |
| A family-name deployment on the owner's workers.dev account | sends `noindex, nofollow, noarchive`, so it is treated as private. **Do not name, link or describe it anywhere in the site or repo.** |
| isomorphism.xyz | belongs to someone else. Never list it |

## 8. File ownership: five builders, disjoint files

Every builder must:

- touch only the files listed for them
- run `pnpm lint`, `pnpm astro:check` and `pnpm build` locally before handing off
- leave `pnpm verify:all` to the final integration run (the GATES checks expect all five parts)

### 8.1 ENGINE

**Owns:** `src/scripts/portal/**` (new). That is all.

**Provides:**

- `bootPortal(world): PortalBoot` and the types in 5.2
- `mount()` (internal to boot)
- the pure `scene.ts` and `math.ts` exports (`layoutFor`, `cameraAt`, `glslDefines`, `project`, `pick`)
- the DOM attributes and events in 4.4 and 5.11
- the chunk markers `'rowland-portal-boot'` and `'rowland-portal-engine'`
- `canvas.world-canvas[data-engine="rowland-portal-engine"]`

**Consumes:**

- the DOM contract in 5.3 (GATEWAY)
- the `--world-*` tokens (SHELL)
- the `rowland:theme-change` event and `html[data-theme]` (existing)
- `localStorage['rowland.motion']`

**Acceptance:**

1. `pnpm lint` and `astro check` are clean.
2. The page-level portal chunk is ≤ 1,800 B gzip, with the boot share ≤ 1,200; the engine graph is ≤ 14,336 B gzip.
3. `project()` matches the oracle in 5.4 within ±1 px for all 4 viewports. Write a node-runnable check in the scratchpad that imports `scene.ts` and `math.ts` via `node --experimental-strip-types`. Do not add test files to the repo.
4. With `?gl=force` in headless Chromium:
   - the first frame renders
   - the ring-lip pixel's hue is within ±12° (HSL) of `--world-emissive` in both themes
   - the ring-centre pixel is not black
   - `portal:converged` fires
   - no frames render for 2 s after convergence (count rAF callbacks)
5. Without `force`, SwiftShader gives `static` with reason `software-renderer`.
6. `WEBGL_lose_context` round trip: the poster shows, then rendering resumes. A second loss within 60 s gives `static`.
7. No `eval`, `new Function`, workers, WASM, `blob:` or network fetches besides the chunk.

### 8.2 SHELL

**Owns:**

- `src/layouts/BaseLayout.astro`
- new `src/components/SiteHeader.astro` (optional extraction)
- `src/components/SiteFooter.astro`
- `src/components/ScrollProgress.astro`, `src/components/ScrollTopButton.astro`
- `src/components/MermaidRenderer.astro` (logic unchanged; inclusion becomes conditional)
- `src/components/SubscribeModal.astro`, `EmailLink.astro`, `CloudflareAnalytics.astro`: leave these unchanged
- new `src/styles/tokens.css`, new `src/styles/global.css` (optional move of BaseLayout's global CSS)
- new `src/scripts/chrome.ts`
- `src/lib/site.ts`: additive changes only; `positioning`, `title`, `description` and `author.*` values stay unchanged
- `public/scripts/theme-toggle.js`, `public/scripts/subscribe-form.js`, `public/scripts/pwa-cache-reset.js`: these stay unchanged. If a DOM contract ever has to change, rename the file to `*.v2.js`
- `public/icons/*`
- `public/sw.js`, `public/service-worker.js`: never touch these

**Provides:**

- **`BaseLayout` props.** All existing props are unchanged. Add:
  - `layout: 'default' | 'home' | 'article' | 'gateway'`. `'home'` keeps its meaning, because /writing/ and /series/ use it.
  - `loadMermaid?: boolean`, default `false`.
- The `gateway` behaviour in 6.6, and the header nav in section 3, including `aria-current` and the brand `aria-current="page"` on `/`.
- Every token in section 2, with exact names and values.
- The View Transition CSS and the `pagereveal` script in 6.5.
- The brand ring and the eyebrow prefix (6.4).
- `src/scripts/chrome.ts`, which runs the ScrollProgress and ScrollTop behaviour from the bundled module, with identical behaviour.
- A `.visually-hidden` utility class, if one does not already exist.

**Head rules.** Every head script, meta format and JSON-LD stays byte-for-byte, except the added `pagereveal` script. The theme init script keeps `rowland.theme`, and the reading-history init keeps its key.

**Consumes:** `loadMermaid` from the posts page (REALMS).

**Acceptance:**

1. The Percy post is ≤ 34,000 B and Top 30 is ≤ 47,000 B. These are the new budgets; the savings must land.
2. Every existing reading, TOC, subscribe, theme, Mermaid (on the 3 Mermaid posts) and email check still passes.
3. With `layout="gateway"` there is no ScrollProgress or ScrollTop markup, and the footer is present.
4. Light and dark themes are visually unchanged on posts, apart from the nav, brand ring and eyebrow.
5. No net bytes are added per page other than the `pagereveal` script.

### 8.3 GATEWAY

**Owns:**

- `src/pages/index.astro`
- `src/components/portal/**` (new): `PortalWorld.astro`, `RealmPlaque.astro`, `LatestWriting.astro`, `world.css`, `gateway-controls.ts`

**Provides:**

- the DOM in 4.1 with exact ids, classes and attributes
- the layout and poster CSS in 4.2 and 4.3
- `bindGatewayControls(world, boot)`: Enter, Esc and the Still button (4.5)
- the speculation rules
- the Organization JSON-LD, unchanged and on `/` only
- the VT names on the gateway

**Consumes:**

- `bootPortal`, `PortalBoot` (ENGINE)
- `BaseLayout` with `layout="gateway"` (SHELL)
- tokens (SHELL)
- `getPublishedPosts`, `formatPostDate`, `getPostPath`, `groupPostsBySeries` from `src/lib/content.ts`, read-only. If you need a new helper, write it locally in your component.
- `projects` from `src/lib/projects.ts` (REALMS)

**Acceptance:**

1. Home HTML is ≤ 18,000 B, with one H1, `#gateway-heading`.
2. `<main>` has ≥ 500 visible characters.
3. There is no `<canvas` in the server HTML.
4. Every realm link and ≥ 3 `/posts/` links are in `<main>`.
5. The page works with JS off.
6. Tab order is as in 4.5.
7. At 320 px width and 200% zoom there is no horizontal scroll.
8. axe-core finds 0 serious or critical issues in poster, static and live, in both themes. Run it from the dev script; it is not a repo dependency.
9. The poster matches the first engine frame within the oracle tolerance for the ring centre and radius.

### 8.4 REALMS

**Owns:**

- new pages: `src/pages/writing/**`, `src/pages/projects/**`
- existing pages: `src/pages/about.astro`, `src/pages/posts/[...slug].astro` (only the `loadMermaid` prop and nothing else), `src/pages/404.astro`, `src/pages/privacy.astro`, `src/pages/contact.astro` (no change expected), `src/pages/series/**`, `src/pages/tags/**`, `src/pages/categories/**` (no change expected)
- library files: `src/lib/projects.ts` (new), `src/lib/about.ts`, `src/lib/content.ts`, `src/lib/reading-state.ts`, `src/lib/post-search.ts`
- scripts and styles: `src/scripts/reading-experience.ts`, `src/styles/reading-summary.css`
- `src/pages/post-search.json.ts`
- components: `src/components/WritingIntro.astro`, `PostArchive.astro`, `PostCard.astro`, `PostSearch.astro`, `ReadingSummary.astro`, `ArticleTableOfContents.astro`, `PostTags.astro`, and new `src/components/realm/**`

**Provides:**

- `/writing/`, `/projects/` and `/about/` as in 6.1–6.3
- `projects` and `writtenDown` (7.1)
- the copy fixes in section 3
- `#writing-heading` and `#projects-heading` with VT names
- the `loadMermaid` value on posts

**Consumes:** `BaseLayout` and its props (SHELL); tokens (SHELL).

**Acceptance:**

1. `/writing/` passes every check that used to target home (9.1).
2. `/writing/` HTML is ≤ 31,000 B, `/projects/` ≤ 16,000 B and `/about/` ≤ 17,000 B.
3. No `TODO(owner)` appears in any built HTML.
4. The build fails if a `writtenDown` ref doesn't resolve.
5. Reading-experience checks pass unchanged on posts.

### 8.5 GATES

**Owns:**

- `scripts/*.mjs`, including the new `scripts/check-portal.mjs`
- `package.json` (only a `check:portal` script entry)
- `astro.config.mjs` (no change expected), `.github/**`
- `public/llms.txt`, `public/agents.md`, `public/_agent/home.md`, `public/_worker.js`, `public/_headers` (no change expected), `public/openapi.json`
- `src/pages/sitemap.xml.ts`, `src/pages/robots.txt.ts`, `src/pages/rss.xml.ts`, `src/pages/developers.astro`, `src/pages/about.md.ts`, `src/pages/posts/[slug].md.ts`, `src/lib/post-markdown.ts`
- `README.md`, and `docs/**` except `docs/portal/DESIGN.md`. Update `docs/launch-gates.md`: it still says home ≤ 18 KB and lists `/page/:n/`.

**Provides:** sections 9.1 to 9.4.

**Consumes:**

- the marker strings
- the ids and attributes in 4.1, 6.1 and 6.2
- the budgets in 5.8 and 9.2

**Acceptance:** `pnpm verify:all` passes on the integrated tree with every change in 9.1 and 9.2, and no assertion is loosened beyond what 9.1 lists.

## 9. Verification plan

### 9.1 Existing assertions that change (exact)

Throughout this table, `writing` = `dist/writing/index.html` and `projects` = `dist/projects/index.html`.

| Script | Current assertion | New assertion |
|---|---|---|
| agent-readiness | `homepage H1 identifies the writing index`: `<h1 id="writing-heading"` and `>Writing</h1>` on home | **two checks:** `homepage H1 is the gateway name`: home includes `<h1 id="gateway-heading">Rowland I. Ekemezie</h1>`. And `writing index H1`: writing includes `<h1 id="writing-heading"` and `>Writing</h1>`, and writing has exactly one `<h1` |
| agent-readiness | `homepage contains at least 500 visible characters` (whole document) | `visibleText(<main>…</main> of home) ≥ 500`. Stricter: the footer no longer counts |
| agent-readiness | worker redirect `/page/2/` → `/` | `/page/2/` → `https://rowlandekemezie.com/writing/` (301) |
| static-output | `Home page includes generated Astro asset paths for cards` | `Home page loads hashed Astro assets`: home includes `/_astro/`, **and** a home module script resolves to the chunk containing `rowland-portal-boot` |
| static-output | `Home page leads with the writing index` (home) | the same check on `writing` (`<h1 id="writing-heading"`, `>Writing</h1>`, no `class="about-avatar"`); **plus** home has `href="/writing/"`, `href="/projects/"`, `href="/about/"`, `href="/contact/"` on `<a` elements carrying `data-realm-link` |
| static-output | `Home page includes client-side post search` | the same strings on `writing`; **plus** home does not contain `data-post-search` |
| static-output | `Home page does not repeat a read call to action for every post` | run on `writing` **and** on home |
| static-output | `Home page lists earlier writing in a year-grouped archive` | run on `writing` |
| static-output | `Primary navigation marks the current page`: `href="/" aria-current="page"` on home, and about | writing includes `href="/writing/" aria-current="page"`; projects includes `href="/projects/" aria-current="page"`; about includes `href="/about/" aria-current="page"`; home includes `class="site-brand" href="/" aria-current="page"` |
| static-output | `builtOutput` (home, about, series…) | add `writing` and `projects` to `builtOutput` |
| reading-experience | home has `data-reading-summary` before `class="home-feed`, the count/progress/catalog hooks, and no toggle or read CTA | identical assertions on `writing`; **plus** home does not include `data-reading-summary` |
| launch-gates | home ≤ 31,000 | home ≤ **18,000**; add writing ≤ 31,000, projects ≤ 16,000 |
| launch-gates | Percy ≤ 35,000; Top 30 ≤ 48,000 | Percy ≤ **34,000**; Top 30 ≤ **47,000** (tightened; the SHELL savings fund this) |
| launch-gates | `Home emits a canonical URL` | unchanged, plus writing emits `<link rel="canonical" href="https://rowlandekemezie.com/writing/">` and projects the `/projects/` equivalent |

Everything else is unchanged and as strict as today, including:

- favicon
- skip link
- no `./images/` leaks
- no GTM, UA or Disqus
- `lang="en"`
- canonical and OG on home
- Organization, `contactPoint` and `PostalAddress` on home only
- home links to `/developers/`, `/about/`, `/contact/` and `/privacy/`
- the 404 links
- trust pages ≥ 500 characters
- `_agent/home.md` ≥ 500 characters and starting with `# Rowland I. Ekemezie`
- every worker, robots, OpenAPI, Content-Signal and subscribe check
- the about checks, with no `contactPoint` on about
- `<h1>Series</h1>`
- 10 tags
- the sitemap, RSS, BlogPosting, TOC and heading-anchor checks
- the analytics beacon and token on home and posts

### 9.2 New assertions (add to `verify:all` scripts)

**verify-static-output**

1. `Home has no canvas in server HTML`: `!home.includes('<canvas')`.
2. `Home main has at least 3 essay links`: there are ≥ 3 `href="/posts/` inside `<main>`.
3. `Home exposes the world contract`:
   - `data-world` and `data-portal-state="poster"`
   - `id="gateway"`, `id="realms"`, `id="realms-heading"`
   - four `data-realm-link=` values: writing, projects, about and contact
   - `data-portal-enter` with `href="#realms"`
4. `Home prefetches realm pages`: home includes `type="speculationrules"`, and no other page does (check writing, about, Percy).
5. `Engine never ships on reading pages`. Find the `/_astro/*.js` files containing `rowland-portal-boot` and `rowland-portal-engine`. Neither file name may appear in, or be statically imported by, the module graph of `writing`, `projects`, `about`, Percy, Top 30 or the CDN post.
6. `Mermaid loads only where needed`: the MermaidRenderer chunk is referenced by `building-a-cdn-on-s3-compatible-object-storage`, `building-integration-systems-that-survive-reality` and `integrations-start-where-api-documentation-ends`, and is **not** referenced by home or Percy.
7. `Post chrome kept`: Percy still includes `data-scroll-progress`, `data-scroll-top`, `class="skip-link"`, `data-theme-toggle` and `data-subscribe-form`.
8. `No owner TODOs shipped`: no `dist/**/*.html` contains `TODO(owner)`.
9. `Sitemap lists the realm pages`: sitemap includes `<loc>https://rowlandekemezie.com/writing/</loc>` and `<loc>https://rowlandekemezie.com/projects/</loc>`, exactly once each.
10. `404 links the writing index`: `404.html` includes `href="/writing/"`.
11. `Projects page lists confirmed projects only`:
    - projects includes `id="object-edge"`, `id="swfactory"`, `id="proofworks"`
    - it does not include `instaxiv`, `marginalia` or `isomorphism`
    - it includes `id="written-heading"`
12. `Reduced-motion paths exist`:
    - the built boot chunk contains `prefers-reduced-motion`, `saveData` and `deviceMemory`
    - the global CSS contains `@view-transition` and a `prefers-reduced-motion: reduce` block that sets `::view-transition-group(*)` to `animation:none`

**verify-launch-gates**

13. `Home JS before idle ≤ 7,500 B gzip`:
    - Sum gzip −9 of every first-party script the home HTML references (`<script src>` and `type="module"`), plus their **static** `import` graph.
    - Exclude the Cloudflare beacon.
    - Exclude anything reachable only through a dynamic `import()`.
    - Today's figure is 8,025 B, measured from `dist/`. Removing Mermaid (3,239 B) funds the portal chunk.
14. `Portal page chunk ≤ 1,800 B gzip` (the chunk containing `rowland-portal-boot`) and `Portal engine graph ≤ 14,336 B gzip`.
15. `Projects HTML ≤ 16,000` and `Writing HTML ≤ 31,000` (as in 9.1).

**verify-agent-readiness**

16. `_agent/home.md` includes `https://rowlandekemezie.com/writing/` and `https://rowlandekemezie.com/projects/`.
17. `llms.txt` includes both URLs.
18. The worker profile `resources.writing` is `https://rowlandekemezie.com/writing/`.

Implementation notes for GATES: parse the module graph with regexes over the built JS (`import"./x.js"`, `from"./x.js"`, and `import("./x.js")` for the dynamic edges). Use `zlib.gzipSync(buf, { level: 9 })` for every gzip measurement.

### 9.3 Dev-only headless check (`pnpm check:portal` → `node scripts/check-portal.mjs`; not in `verify:all`)

It runs against `dist/` over a local static server, with `chromium.launch()` and no args.

1. **JS disabled:** one H1; every realm link and `Enter` present; the realm links navigate.
2. **`emulateMedia({ reducedMotion: 'reduce' })`:** no request whose body contains `rowland-portal-engine`; `data-portal-state="static"`; zero WebGL contexts (wrap `HTMLCanvasElement.prototype.getContext` in an init script to count them).
3. **Default load (no `force`):** `static` with `data-portal-reason="software-renderer"`; the page is fully usable.
4. **`?gl=force` at 1440×900:**
   - state reaches `live`
   - the ring-centre pixel (975, 418) is non-black
   - after scrolling to `#realms`, the `[data-realm-plaque]` transforms match the oracle within ±2 px
   - `portal:converged` fires
   - zero rAF renders in the following 2 s
5. **`?gl=force` plus a theme toggle click:** the lip hue follows the light tokens; it re-converges.
6. **Keyboard:** Tab from the skip link reaches `Enter`, then `Latest: The Alignment Tax`. Enter on `Enter` keeps `history.length` unchanged, sets the hash to `#realms` and focuses `#realms-heading`.
7. **Post page (Percy) and `/writing/`:** zero WebGL contexts; the number of `<script>` elements is ≤ today's.
8. **`?gl=force` timing tripwire:** the T0 frame at 640×360 and scale 0.5 takes ≤ 25 ms on the reference machine (SwiftShader, relative only; scaled by the same-run calibration in 5.12 on slower machines).
9. **axe-core**, if `axe-core` is resolvable globally (else SKIP): 0 serious or critical issues on `/` (poster and live), `/writing/`, `/projects/` and `/about/`, in both themes.

Lighthouse (the existing `pnpm lighthouse:local`, run manually) on mobile `/`:

- LCP element is `#gateway-heading`, LCP ≤ 1.2 s (since 2 Jan 2027 `#gateway-heading` or `.gateway-lede`: the two-sentence lede covers more of a phone than the name; both are server-rendered text)
- TBT ≤ 150 ms
- CLS ≤ 0.02

### 9.4 Agent docs (GATES)

- **`public/_agent/home.md`:**
  - It still starts with `# Rowland I. Ekemezie` and stays ≥ 500 characters.
  - Next comes a blockquote with `site.positioning` verbatim.
  - Then the sections `## Writing` (a link to `/writing/` and the 5 newest essays with absolute URLs), `## Projects` (the 3 entries from 7.2, with their own lines and links), `## About` and `## Contact` (links), and `## For agents` (the existing API, negotiation and Content-Signal paragraph, unchanged).
- **`public/llms.txt`:**
  - Replace `[Homepage and writing](https://rowlandekemezie.com/): Latest essays and technical writing.` with three lines:
    - `[Homepage](https://rowlandekemezie.com/): Gateway to writing, projects and about.`
    - `[Writing](https://rowlandekemezie.com/writing/): All essays, search and year archive.`
    - `[Projects](https://rowlandekemezie.com/projects/): object-edge, swfactory and Proofworks.`
- **`public/agents.md`:** add `/writing/` as the writing index. The negotiation guidance is unchanged.
- **`developers.astro`:** add one sentence noting `/writing/` is the writing index. The negotiation copy is unchanged.

### 9.5 Integration order

1. SHELL lands its savings first: chrome.ts, conditional Mermaid, nav, tokens, VT.
2. ENGINE, GATEWAY and REALMS build in parallel against the contracts above.
3. GATES lands its checks last on the integrated tree.

Done means:

- `pnpm verify:all` is green
- `pnpm check:portal` is green (or SKIP where tooling is absent)
- `git status` shows changes only in owned files

## 10. Out of scope (this release)

- Markdown alternates for `/writing/` and `/projects/`, and any change to `NEGOTIATED_PATH` or the `Vary` rules.
- Prerendering through Speculation Rules (prefetch only). Cloudflare beacon double counting on prerendered pages and the worker's `Sec-Purpose` handling are untested. **Amended (DESIGN-2.md §2.3 7):** prerender stays out of scope in Boundary II too (owner Q16).
- A reduced-motion opt-in "render a still frame" button (the engine is never requested under reduced motion).
- Any audio, gyroscope or tilt input, multiplayer, or avatar-in-3D (pending owner consent).
- WebGPU, three.js, Blender asset exports, GLB/HDRI/texture files, webfonts.
- A service worker or Cache Storage for engine assets. `pwa-cache-reset.js` wipes all caches and workers on every page.
- Enforcing the CSP (it stays report-only), and any `_headers` change. (Boundary II enforces it: DESIGN-2.md F16a, AT-77.)
- New copy beyond section 1: role, outcomes, numbers, testimonials, client names.
- Changing `content/**`, essay prose, the reading-state storage format, the subscribe flow or the theme toggle contract.
- Moving the post scroll model to a custom container, or adding smooth-scroll libraries.

## Implementation notes

Deviations from the sections above that were made during verification, with the reason for each. The code is the reference where they differ.

- **4.2 stage margin.** `.world-stage` has no `margin-bottom: -100lvh`. Sticky positioning is bounded by the margin box, so with a zero-height margin box the stage stayed stuck until the world's bottom passed the viewport top and covered "Latest writing" and the footer. The `-100lvh` moved to `.gateway` as `margin-top`, so the stage unsticks when `.world` ends and the engine's `stageTop()` (`worldBottom - cssH`) holds. `check:portal` asserts it.
- **4.2 and 6.6 phone header.** Below 40rem, the header over the world is one row: the brand keeps its ring glyph as the home link and its wordmark is visually hidden (the H1 below repeats the name), and `.gateway` uses `--head: 4rem`. This keeps the name clear of the ring at 375×667 and 390×844.
- **4.2 motto.** The motto is a small plaque chip (`--world-plaque`) rather than text on a radial scrim. In the phone grid it is in the flow under the ring (`position: static`, rows 1 to 3, top margin to the ring's bottom), so it pushes the lede down instead of overprinting it when text spacing grows (WCAG 1.4.12). On phones and short screens its two clauses break onto two lines. The copy is unchanged.
- **4.2 scrims.** The landscape `.gateway::before` and `#realms-heading::before` scrims fade out while `data-portal-phase` is `crossing`, where the field is even and they read as smudges. The light `#realms-heading::before` is weaker.
- **4.5 Still image button.** When the button hides while it has focus, focus moves to Enter.
- **4.6 tracked plaques.** Each plaque's box is kept 12px inside the stage edges. A focus re-aim (5.4, 25% capped at 10°) could push an unfocused plaque past an edge at 1024×768 to 1440×900. When a plaque is held in, its pin leaves the object by the overshoot until the camera comes back. Boxes are measured from the DOM on resize (ResizeObserver), not per frame.
- **4.6 keyboard.** Focusing a tracked plaque from outside the hub scrolls `#realms` into view, as Enter does.
- **5.2 and 5.9 `forced-colors`.** A new `FallbackReason`, `'forced-colors'`. Under `forced-colors: active` the scene cannot follow the user's palette, so the poster (which the browser recolours) stays, and the Still image button is hidden.
- **5.4 camera.** The portrait hub lens shift eases from 0.6 at aspect 0.5 to 0.3 at aspect 0.8, so portrait tablets (768×1024) keep the block in frame. Phones (aspect about 0.46) keep 0.6, so the oracle table is unchanged. The bob blend `BOB_K` is 0.08 (was 0.03), which removes the lip between the sphere and the cone.
- **5.4 interaction.** The picking guard ignores interactive ancestors outside `[data-world]`: `main#main[tabindex=-1]` matched `[tabindex]` and disabled every hover, pick and click.
- **5.4 look-dev, light theme.** Emissive tokens are scaled by 0.45 on the white cyc (`LIGHT_EMIT`), and the ring lip's albedo is matted there, so the umber does not roll off to pastel. Metals reflect lit-weighted dark flags (side cards, a horizon band and a floor card) so the block and the bob show form against the cyc. Bronze uses `mix(sqrt(token), token × 1.3, lit)` for F0. The light poster lip stop moved to a 50% mix to match.
- **5.4 look-dev, dark theme.** Metals that face away from the camera reflect a warm rim strip, so the bob and the block's edges do not read as holes.
- **5.4 plates.** Plate thickness and the top-edge width grow with the pixel footprint (the edge is energy-preserving), which removes the dotted edge and most of the moiré at hub distance. T0 draws the stack as one continuous twisted solid instead of 18 thin plates, which 32 steps cannot resolve.
- **5.5 floor reflection.** Traced reflection hits are clamped to 0.3 in the dark theme (hue-preserving), which removes the fireflies under the stack and the block's edge.
- **5.5 context.** `powerPreference` is `'default'`, not `'high-performance'`: the scene converges and sleeps, and a high-performance context keeps a dual-GPU laptop's discrete GPU powered for as long as the page is open.
- **5.5 target size.** The accumulation target is sized from the stage's CSS size × the tier's DPR cap, rounded up to 128px buckets, not from the screen. It still only grows.
- **5.7 compile.** Without `KHR_parallel_shader_compile`, the next lower tier is compiled and linked once in `requestIdleCallback` after the scene first settles at rest. A tier drop under load then swaps to a linked program instead of linking synchronously mid-scroll. Drivers that build the pipeline at its first draw still pay that at the drop: on SwiftShader the link is about 11 ms and the first T0 frame about 300 ms. A one-pixel warm-up draw at rest was tried and dropped, because SwiftShader defers it to the next frame, which moved the hitch to the first scroll of every page view.
- **6.2 `/projects/`.** The meta description no longer claims an essay series about the projects; it lists the three projects only.
- **6.3 `/about/`.** The avatar goes through `astro:assets` as a 264px WebP (2× its 132px display size).
- **9.2 CSS budgets.** `verify:launch-gates` also gates render-blocking CSS on `/` (10,240 bytes gzip -9) and the shared BaseLayout stylesheet (6,200 bytes); see `docs/launch-gates.md`.
- **5.12 and 9.3 harness (Boundary II, DESIGN-2.md F17).** `check:portal` now uses the shared harness: `scripts/lib/serve-dist.mjs` serves `dist/` (port 0, `public/_headers` applied, gzip -9, 404.html with status 404, a stubbed `POST /api/subscribe`) and `scripts/lib/harness.mjs` resolves Playwright from the repo first. Playwright is a devDependency pinned to exactly `1.63.0`, the version of the global install, so the browsers in `/opt/pw-browsers` and CI's `playwright install` match. Its two expectation changes are the ones DESIGN-2.md F17 names: the `/writing/` script baseline is 14 (the realm boot module and the inline handoff script), and `/writing/` left check 7's zero-WebGL list (posts stay zero-WebGL; `check:world` AT-4 covers every post). The forced-engine check opens `/?gl=force,read`, because without the `read` token the default framebuffer is no longer preserved (F16f) and the check reads canvas pixels.
- **9.3 `check:world`.** `scripts/check-world.mjs` runs every browser acceptance test of DESIGN-2.md §10 for one engine (`--browser chromium|webkit|firefox`), phone variants included (`--phone` runs only those, `--desktop` only the others), with `--only`, `--skip`, `--json`, `--allow-red` and `BASE=<url>` (or `--base`) for a deployed preview. Firefox re-executes itself under `xvfb-run` when there is no display. The H3 console rule also counts one allowlisted message that DESIGN-2.md does not list: Chromium logs the 404 status of a deliberately missing document (`/no-such-page/`) as a console error; it is counted as `document-404`, only for that path and only when the message is about the document itself. Mobile WebKit has no wheel events, so in WebKit's phone variants a scripted `scrollBy` stands in for the wheel and scroll snap still decides where the page rests. Child scripts (the verify scripts, `check:portal`, Lighthouse) run in their own process group; a timeout or an interrupt stops the group, SIGINT first so Lighthouse can close the Chrome it launched.
