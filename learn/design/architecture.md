# Architecture

Status: design, validated by a spike (`spike/`). Every claim marked **verified** was run, not assumed.

## The shape of the system

```
 content/<track>/<lesson>/lesson.md ─┐  MarkdownVite (islands, frontmatter Schema)
 content/<track>/<lesson>/practice.ts┤  + math plugin (KaTeX at build time → element tree)
 content/<track>/track.ts           ─┘  + curriculum plugin (graph, validation, virtual modules)
                │
                ▼
        Vite build (client + server environments)
                │
     ┌──────────┴──────────────────────────────┐
     ▼                                          ▼
 dist/client: prerendered HTML for every      dist/server: Effect HttpRouter
 page + hashed JS/CSS chunks                  = Effect UI page handler (fallback)
                                              + Sync HttpApi (/api/sync)
     └──────────────┬──────────────────────────┘
                    ▼
     Cloudflare Worker with static assets  ←  Alchemy v2 stack (alchemy.run.ts)
                    │                            D1 database "Progress"
                    ▼
     Browser: HtmlHydrate adopts the prerendered DOM; progress lives in
     IndexedDB as an event log; optional sync merges with D1 by set union.
```

## Stack decisions

| Concern | Choice | Why |
| --- | --- | --- |
| Language | TypeScript 7 (native compiler) | **Verified**: typechecks Effect 4.2 + Effect UI with `strict` and `exactOptionalPropertyTypes`. |
| Core | `effect@4.2.1`, pinned exactly | Effect UI is marked experimental; pin and upgrade deliberately. |
| UI | Effect UI (`effect/ui`, `effect/ui/html`, `effect/ui/kit`) | Asked for. Elm architecture with Schemas: every Model, message and island attribute is a Schema, which is what makes `Story.explore` and model-based tests possible. |
| Rendering | `HtmlServerVite` prerenders every content page; `HtmlHydrate` adopts it | **Verified**: lesson page prerendered with lab and math, hydrated with zero console errors, lab interactive after hydration, client navigation and Back work. |
| Content | Markdown via `MarkdownVite`, islands for labs and checks | **Verified**: island attributes are decoded by Schema; an unknown island fails the build. |
| Math | KaTeX at build time, emitted as an element tree, rendered with `h` | **Verified**: inline `` `$…$` `` and ```` ```math ```` blocks typeset into the prerendered HTML; no KaTeX JavaScript ships. Only KaTeX's CSS and fonts load. |
| Code highlighting | Shiki at build time, same technique as math | No highlighter ships to the browser. |
| 3D | three.js, loaded only by the labs that need it | Keeps it off every other page. |
| Infra | Alchemy v2 (`alchemy@2.0.0-beta.88`, `@alchemy.run/cloudflare`) | Asked for; Effect-native. `Cloudflare.Website.EffectUI` builds the Vite app and deploys client assets plus the server handler as one Worker. |
| Data | Cloudflare D1 for sync only | Progress is local-first; the server stores merged event logs by hashed key. |
| Tests | Vitest 5 + `@effect/vitest`, `effect/Arbitrary` property tests (fast-check 5 only as a fallback), Effect UI `Story`/`Scene`/`Play`, Playwright, TLC | See `verification.md`: the TLA+ models have run and every committed configuration passes; its findings are applied in `learning-system.md`. |

## Repository layout

The product will live in its own repository (recommended; see "Where it lives"). Layout follows
the Effect UI project-structure guide: slices for services, `domain/` for pure code, imports point
one way (`domain ← services ← queries ← components ← pages ← App ← entries`).

```
content/                       authored curriculum, one folder per lesson
  <track>/track.ts             track metadata: title, phase, order, boss exam, capstone
  <track>/<lesson>/lesson.md   prose; flat frontmatter; islands for labs and checks
  <track>/<lesson>/practice.ts practice items and review cards, typed
src/
  domain/                      pure: curriculum graph, events, fold, FSRS, mastery, grading
  progress/                    ProgressStore service (event log in IndexedDB), sync client
  curriculum/                  generated curriculum index and queries over it
  labs/<lab-id>/               one folder per lab: math.ts (pure), Lab.ts (component), island.ts (attribute Schema)
  components/                  app components used across slices (Practice, ReviewCard, MathView…)
  kit/                         styled wrappers over effect/ui/kit; imports no app code
  pages/                       one file per route
  server/                      SyncApi (HttpApi) and its D1 implementation
  App.ts routes.ts entry.client.ts entry.server.ts
spec/                          TLA+ models and TLC configs
test/                          model-based and cross-module property tests (unit tests sit next to code)
scripts/                       content lint, voice lint, budget check
alchemy.run.ts                 infrastructure
```

## Content model

A lesson is a folder, so adding one never touches a shared file.

- `lesson.md`: flat frontmatter (`id`, `title`, `promise`, `minutes`, `prerequisites` as a
  comma-separated list decoded by Schema, `path`), then Markdown. Frontmatter is flat `key: value`
  only (MarkdownVite does not parse YAML), so structured data lives in `practice.ts`.
- `practice.ts`: exports items and cards built with typed constructors from `domain/`. Prompts use
  a small inline syntax (`` `code` ``, `$math$`, `**strong**`, `*em*`, fenced blocks) rendered by a
  pure renderer that is property-tested.
- Islands available in lessons: every lab (`::AttentionLab{…}`), `::Check{item="…"}` (an inline
  practice item from `practice.ts`), `:::Aside` and `:::Note` (margin notes), `:Term[…]{…}`
  (inline definition). The vocabulary is generated from `src/labs/*/island.ts`, so adding a lab
  adds its island.

### Socratic structure

A lesson's Socratic sequence is data in `practice.ts` (steps, expected answers, wrong answers mapped
to follow-up questions) and is placed in the prose with `::Ask{step="s2"}` islands. The lesson view
splits the compiled document at each `::Ask` into segments. With JavaScript, a segment after an
unanswered question stays folded behind it ("Answer to continue", or "Show me", which is
recorded). Committing an answer appends an event; revealing the step unfolds the next segment. A
wrong answer shows its follow-up and the segment stays folded. Without
JavaScript, and for search engines, every segment is in the prerendered HTML. The step state
machine is part of the formal model (`verification.md`).

The optional AI tutor is a separate island and a separate endpoint (`/api/tutor` on the same
Worker, or bring-your-own-key from the browser). How it is offered is for the author (decision 5
in `decisions.md`); until then the default is bring-your-own-key and local models at launch, with
the hosted endpoint built behind a flag and off. It receives the lesson text, the current step and
the learner's committed answers, never the expected answer or the reveal (`learning-system.md` §9).
The tutor's pure functions and the deterministic eval cases against a mock model block CI; live
evals need a paid key, measure leak rates and do not block a merge (`verification.md` §7.1, §7.4).

### Build-time validation (fails the build, with file and line)

- Frontmatter and island attributes decode (MarkdownVite does this).
- Every `prerequisites` id exists; the graph is acyclic; every lesson is reachable from `start.method`.
- Every objective in `practice.ts` is covered by at least one item; every `::Check` names an item.
- Every lesson has a Socratic sequence of 3–7 steps; every `::Ask` names a step; every step is placed exactly once; every anticipated wrong answer has a follow-up.
- Answer keys are well-formed (choice keys exist, numeric tolerances positive, orderings are permutations).
- Every math expression typesets under KaTeX `strict: "error"`.
- The voice lint (`02-voice.md` banned list) passes.

## Rendering and routing

Routes (`Route.union`, base from `import.meta.env.BASE_URL`):

| Route | Path | Rendering |
| --- | --- | --- |
| Landing | `/` | prerendered |
| Today | `/today` | prerendered shell; content from local progress after hydration |
| Map | `/map` | prerendered graph; progress overlay after hydration |
| Track | `/:track` | prerendered |
| Lesson | `/:track/:lesson` | prerendered; body in its own chunk via `Component.lazy` |
| Lab | `/:track/:lesson/lab/:lab` | prerendered, full screen |
| Review | `/review` | client state |
| Exam | `/:track/exam` | client state |
| Progress | `/progress` | client state |
| Settings | `/settings` | client state |
| Not found | `/*` | prerendered 404 |

**Verified**: a lazily imported lesson component is awaited during prerender, so the HTML is
complete; links and client routing work under the `/learn/` base.

Each lesson's compiled document and math table live in that lesson's chunk. The Map and Track
pages read a small generated index (ids, titles, edges, minutes), not lesson bodies.

## Progress, state and sync

- **Event log.** All progress is an append-only set of immutable events (spec in
  `learning-system.md` §8). Events carry hybrid logical clock stamps; derived state (schedules,
  mastery) is a pure, staged fold over events in clock order, with time passed in.
- **Storage.** IndexedDB, with verifiable checkpoints and compression; events are never deleted.
  (localStorage holds ~5 MB; a daily learner writes ~9 MB of events a year.)
- **ProgressStore** is an Effect service hosted on the root with `Component.provide`. It loads the
  log from IndexedDB, appends events, persists, and exposes derived state to components
  through Effect UI shared state (`shares`/`reads`). The same store is used by Today, Review,
  Lesson, Map and Progress.
- **Sync** is optional and end-to-end encrypted. The browser generates a 128-bit key, shown once as
  words. HKDF-SHA-256 derives an auth token (the server stores only its SHA-256) and the AES-256-GCM
encryption key from it (`learning-system.md` §8.10). Sync is incremental:
  the client sends encrypted event batches the server lacks and fetches the ones it lacks. The
  server stores ciphertext it cannot read; the union happens on the client. Merge is a state-based CRDT: commutative, associative, idempotent. Requests
  are size-limited and rate-limited (Cloudflare rate-limit binding). The server's responses carry a
generation number that changes when it deletes a key's rows; a client that sees a new one
re-sends everything it holds (`learning-system.md` §8.10).
- **Export/import** writes and reads the event set as one JSON file; import is the same merge.

## Server

One Worker. `entry.server.ts` exports an `HttpRouter` Layer that merges:

1. `SyncApi`, an Effect `HttpApi` with one endpoint group, implemented over D1. Bindings are read
   from `cloudflare:workers` when a request arrives (the build imports the server entry in Node to
   prerender, where that module does not exist).
2. `layerHttp(App, …)` as the fallback for any page not prerendered.

Prerendered pages and hashed assets are served by Workers static assets before the Worker runs.

## Infrastructure (Alchemy v2)

`alchemy.run.ts` declares one stack:

- `Cloudflare.D1.Database("Progress")` with migrations from `migrations/`.
- `Cloudflare.Website.EffectUI("School", { env: { DB }, assets: { runWorkerFirst: ["/api/*"] } })`.
- Stage names: `dev` (local, no account needed), `prod`, `pr-<n>` previews.

Serving under `rowlandekemezie.com/learn`: build with `BASE=/learn/` and attach a Worker route
`rowlandekemezie.com/learn*` to the deployed Worker. Routes on a zone take precedence over the
blog's Pages site for matching paths, so the blog stays as it is.

Risk: Alchemy v2 is in beta. Mitigation: pin the version; the build output is a standard Vite
`dist/` plus a Worker entry, so a `wrangler deploy` fallback stays possible.

## Performance budget (revised by the spike)

The spike measured Effect UI's baseline: **103 KB gzipped** of JavaScript for effect, Schema, the
runtime, router and hydration. That is above the 60 KB target in `01-outcomes.md` §9, and no
amount of app discipline removes it. Revised budget:

| What | Budget (gzipped) |
| --- | --- |
| Framework + app shell, cached immutably across pages | ≤ 120 KB |
| One lesson's chunk (document, math table, practice) excluding labs | ≤ 30 KB |
| A 2D lab | ≤ 25 KB |
| A 3D lab including three.js | ≤ 180 KB, fetched when the island is within one viewport of being visible |
| Fonts | ≤ 3 WOFF2 files, subset, preloaded |
| KaTeX CSS | ≈ 6 KB; its fonts load only for glyphs used |

The page is readable before any JavaScript runs because all content is prerendered HTML, so
LCP is governed by HTML, CSS and fonts, not by the bundle. The JavaScript loads as a deferred
module. The Lighthouse ≥ 95 target stands and is enforced in CI.

## Spike findings

| Question | Result |
| --- | --- |
| Effect UI prerender + hydrate with islands | Works. No console errors. State embedded per instance. |
| Lazy lesson chunk during prerender | Server waits for it; HTML complete. |
| Lab interactivity after hydration | Works (slider updates SVG and its accessible label). |
| Build-time KaTeX into `h` elements | Works for inline and display math; spans with inline styles and SVG. |
| Base path `/learn/` | Works for assets, prerendered links and client routing. |
| TypeScript 7 | Typechecks the spike. |
| Frontmatter | Flat `key: value` only; nested data goes in `practice.ts`. |
| Gotcha | `vite preview` keeps a lock; a killed preview needs `--bypass-lock`. |

## Where it lives

Recommendation: **a new repository**, served at `rowlandekemezie.com/learn` by a Worker route.

- It is a separate product with its own stack (Effect UI, Alchemy, D1), its own CI gates (TLC,
  property tests, Lighthouse) and its own contributors. The blog is an Astro site deployed by
  Cloudflare Pages; mixing them couples two release cycles and two toolchains.
- "Anyone can clone it" is cleaner when the clone contains the school and not the author's essays.
- The URL the author wants is unaffected: the route lives on the zone, not in the repo.

The design work sits in `learn/design/` on this branch for now and moves with the code.
