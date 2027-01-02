# Boundary II: build spec for the second version

Status: build spec. It builds on `docs/portal/DESIGN.md`, which stays authoritative except where §2.3 below
amends it. Inputs: three prototyped proposals (world, speed, voice), the code at commit `fade80e`, and the
open findings from the preview verification. Where a proposal's measurement and the code disagree, the code
wins. Where they agree, the proposal's measurement is trusted and cited, not repeated.

Words used throughout:

- **C, W, F**: Chromium (SwiftShader), WebKit, Firefox (llvmpipe under Xvfb). **P**: phone emulation,
  390x844 at deviceScaleFactor 3, plus `isMobile` and `hasTouch` in C and W (Firefox has neither, so it gets
  the viewport and the scale factor only). **N**: Node only, no browser.
- **Live**: `data-portal-state="live"`. **Settle**: the engine fires `portal:converged`, then makes 0
  `requestAnimationFrame` callbacks in the next 2,000 ms.
- **Tracked / flow**: `data-portal-labels="tracked"` (plaques ride the scene) or `"flow"` (plaques are a list).
- **Ledger line**: a whole sentence copied verbatim from a non-archived essay, stored in `src/lib/lines.ts`
  and verified against the built article text (F8).

## 0. Ground rules for every builder

1. **Words.** Visible copy comes from exactly two sources: (a) strings already in `src/lib/site.ts`,
   `src/lib/about.ts`, `src/lib/projects.ts` or on a built page today; (b) ledger lines, each shown with a link to
   its essay. Interface control words (a button name, a select label) are not positioning; the defaults in
   §1.4 are plain functional nouns, never about the owner, and all of them are on the owner list (§13). No role,
   employer, number, outcome, testimonial or project claim is ever written new.
2. **Never edit `content/**`.** No built file may contain `workers.dev`, `InstaXiv`, `Marginalia`,
   `isomorphism.xyz` or `TODO(owner)` (AT-12).
3. **Privacy.** Nothing sends the owner's name, email or other personal details to an outside service. Reading
   state stays in `localStorage`; the crossing handoff stays in `sessionStorage`. The harness blocks every
   non-local host and stubs `static.cloudflareinsights.com`.
4. **Motion.** Nothing moves without user intent, and every motion a user starts ends in under 5 s. After
   every interaction the engine settles. No sound, no auto-rotation, no idle drift, no single-key shortcuts
   (WCAG 2.1.4; DESIGN.md 4.5).
5. **Rest positions (commit `fade80e`).** The home page rests only at the gateway or the hub. Nothing in this
   spec changes `scroll-snap-type`, the snap areas, `easeApproach` or `easeEmerge`. `check:portal` check 11 and
   AT-2 stay green. Any test that needs a mid-crossing scroll position first injects
   `html{scroll-snap-type:none!important}`.
6. **VT-RACE stays fixed.** The `@view-transition` opt-in stays inline in `<head>` (check 10, AT-17).
7. **Speed.** Posts stay zero-WebGL and get faster (F13). Nothing new runs on `/` before idle except what
   §11 budgets. All new engine code loads after idle, and only on `/`, `/writing/` and `/projects/`.
8. **Tests are the contract.** Every feature lists its acceptance tests (§10). Timing numbers are logged as
   INFO and never decide pass or fail, except where an AT names a structural bound (a count of frames or
   events, or a fallback deadline).

## 1. Vision and journeys

### 1.1 Vision

The first build made a door: a rendered ring you scroll through into a hub of four objects. Behind the door
the site went flat again. Boundary II makes the place continuous. Pick Writing and the camera flies to the
plate stack and lands it in the column where `/writing/` keeps it, so the object you chose is still there
when the page arrives. On `/writing/` that stack is the archive: one plate per essay, newest on top, each plate
linked to its row. The owner's own sentences, copied verbatim and linked to the paragraph they came from, take
the place of anything a summary would say about the owner. The renderer behaves like Blender's viewport: a cheap
image while you move, refined to the screen's real pixels once you stop, and then it sleeps. Every one of
those claims has a test that runs in Chromium, WebKit and Firefox.

### 1.2 Journeys

**First visit, phone (390x844, Safari).**

1. The gateway poster paints from HTML and CSS: ring, name, lede, motto, Enter.
2. After idle the engine boots (WebKit reports "Apple GPU", so it runs). It draws the motion image, then
   refines it at rest to device pixels: the ring sharpens in place in at most 4 steps (F5) and the loop stops.
3. A swipe snaps to the hub. The plaques are a list (flow). The Writing plaque carries one ledger line and the
   title of its essay (F9). The About plaque shows "You cannot protect a center you have not named." with its
   essay link (F10).
4. A tap on Writing flies the camera to the stack (F1). `/writing/` opens with the stack in a band under the
   header, painted from the flight's last frame, then taken over live at the same pose.
5. Back: the hub's first frame is the stack's pose, and the camera flies out.

**Return visit, laptop (1440x900, Chrome, two essays read).**

1. At the hub, two plates are dimmer: this device read them (F2, local reading state).
2. The Writing plaque's line belongs to the newest essay, whose plate is drawn out of the stack (F9).
3. Hovering About reveals its inscription. Dragging the bob swings it; it rests within 5 s (F4).
4. Ctrl+K opens Search: "aligntax" then Enter opens "The Alignment Tax" (F7).
5. The "Render pass" select shows the hub as Normal, Mist, AO or Emission, Blender's own pass names (F6).
6. Clicking Writing flies to the column (F1). Hovering an essay row slides its plate out; pointing at a plate
   lights its row; scrolling walks the camera down the stack (F2). Back flies out.

**Keyboard only.** Skip link, then Tab to Enter, Enter scrolls to the hub and focuses "Inside". Tab reaches
the Writing link (the camera re-aims), then the hub line's essay link, then each plaque. Tab into About
reveals its inscription (`:focus-within`). Enter on Writing while live flies; Esc during the 420 ms flight
cancels it. Ctrl/Cmd+K works on every page. The render-pass select is a native `<select>`. Nothing needs a
pointer.

**Reduced motion.** The engine draws still frames (amended 19 Dec 2026, DESIGN.md 4.7). Realm links navigate natively, with no flight. View transitions
are a crossfade of at most 150 ms and nothing travels. `/writing/` shows the poster column. Search opens
without animation. Every word and link above is present.

**No JS.** Server-rendered HTML: poster, every realm link, the hub line and its link, the About inscription
in flow, `/writing/` with its poster column and all 21 essay links, `/projects/` with its proof line. The
Search button and the render-pass control never show.

### 1.3 What each visitor actually gets, per engine

| Capability | Chromium 158 | WebKit 26.6 / Safari | Firefox 155 |
|---|---|---|---|
| Engine on `/` by default | real GPU: yes; SwiftShader: static (`software-renderer`) | yes | real GPU: yes; llvmpipe: static |
| Crossing flight + frame handoff (F1) | yes | yes | yes |
| Cross-document view transitions (`flight`, `iris-at`, ring travel) | yes | yes | no: plain navigation; the handoff frame still gives continuity |
| `requestIdleCallback` | yes | no: boot uses its existing `setTimeout(go, 1)` path | yes |
| Text fragments (`#:~:text=`) and `::target-text` | yes | yes | yes |
| Speculation rules (existing realm prefetch on `/`) | yes | yes | no |
| Ctrl/Cmd+K | yes | yes (Cmd on Mac) | yes; the page's `preventDefault` wins while focus is in the page (measured, speed P1) |
| bfcache under Playwright | disabled by Playwright | disabled | disabled; all three get the synthetic `pageshow` proxy (AT-19, AT-38) |

### 1.4 Interface words (defaults; all on the owner list, §13 Q10)

`Search` (header button and dialog name, from the site's existing "Search writing" and "Search all essays");
`On this page`, `Writing`, `Projects`, `Series`, `Tags` (existing labels) as palette groups; `Pages` and
`Actions` (new); the live count `{n} results` (new); `Render pass` and Blender's pass names `Combined`, `Solid`,
`Normal`, `Mist`, `AO`, `Emission`; the caption suffix ` · {W}×{H}`. `Still image` and the theme control keep
their existing labels.

## 2. Decisions

### 2.1 Critique of the proposals, feature by feature

| Proposal feature | Decision | Exactly how, and why |
|---|---|---|
| World 1: The Crossing | **Build, modified** → F1 | (a) Flight and handoff code goes in a lazy `hub.ts` and the realm view in a lazy `view.ts`, so `/` does not download the view and realm pages do not download departure or drag code. (b) Tests assert structure (frames, events, the 900 ms fallback), not milliseconds. (c) A handoff string over 160,000 characters is not stored. (d) Merged with World 3 (Projects). Firefox gets the flight and the handoff but no crossfade (verified: no cross-document VT in Firefox 155). |
| World 2: The stack is the archive | **Build, modified** → F2 | One plate-selection uniform `uPlate` serves this and Voice 2's plate pull. 21 plates (every essay; the 3 archived are frosted) so rows and plates are the same list (owner Q3). Read flags decoded with float maths only (the WebKit integer bug the prototype found). The hub fetches `/post-search.json` only for readers with history. |
| World 3: Projects keeps the monolith | **Merge** into F1 | Same `RealmWorld.astro`, `data-world-view="projects"`. One facet per project is not built (not prototyped; owner Q). |
| World 4: The ring travels with you | **Build, modified** → F3 | Uses the UA's default group morph, no custom keyframes, so `/` carries only the name scoping (≤ 120 B gz). Chromium and WebKit only; Firefox shows the glyph as today. |
| World 5: Hands on the hub | **Build, modified** → F4 | Pendulum drag only. **Orbit cut**: an 18° orbit breaks the ±3° camera envelope that the plaque edge clamp and the hub-line fit gate (F9) are verified against, and it duplicates parallax. A hard rest deadline at release + 4.5 s replaces "within 5 s" hopes. Cursor `grabbing` while dragging; the bob is still a link. |
| World 6: The 404 void | **Build** → F14 | CSS only, `/404.html` only, with a pixel test (the prototype's presence-only test passed a ring nobody could see). |
| Speed 1: Pixel size automatic | **Build, modified** → F5 | Refinement in a new `refine.ts`. Pacing numbers (rAF median, tile p95) become INFO: they come from software renderers on a shared machine and would flake in CI. Counts (presents at 1, 2, 4 … N), convergence, zero rAF, memory release and edge sharpness gate. Includes the Firefox `WEBGL_debug_renderer_info` fix. |
| Speed 2: Reading pages at full speed | **Merge** with Voice 5 → F13 | Mermaid renders on approach **and** never before `load` + 300 ms of scroll quiet, with anchor compensation, so text fragments land (Voice) and diagram posts stop paying 1.2 s of TBT (Speed). One render per diagram. Lead image eager + `fetchpriority=high`; `srcset` through Astro's `image.layout: 'constrained'`, which the proposal did not verify: AT-72 decides on the real build. |
| Speed 3: The speed gate | **Build, modified** → F17 | `verify-speed.mjs` is **cut**: it re-implements Lighthouse's scoring and its throttled timings are not deterministic. Replaced by deterministic byte, request and markup gates, plus real Lighthouse (stable Chrome, simulated throttling, median of 3) as a CI job, plus the three-engine Playwright job. |
| Speed 4: Jump palette | **Build, modified** → F7 | Named **Search** (an existing site word). No prerender on hold. Index in a new `/search.json` (the `/post-search.json` budget has no room for projects, series and tags). Button only at 48rem and up. |
| Speed 5: Prerender `/` on intent | **Cut** | Unknown whether the Cloudflare beacon fires in a prerendered document; Playwright cannot observe prerender; `verify:dist` forbids prerender rules today. Owner Q16. |
| Speed 6: Render passes | **Build, modified** → F6 | Pass program and control code in a lazy `passes.ts`, loaded on the first change. Control only when live and at 48rem and up. |
| Speed 7: Subscribe script on intent | **Build** → F15 | Frees 665 B gz before idle on every page. |
| Speed: edge-aware denoiser | **Cut** (proposal's own measurement) | 8 spp: RMSE 0.558 raw vs 0.597 denoised. |
| Voice 1: Verified Lines | **Build, modified** → F8 | No `/lines.json` (its only consumer, the rotation, is cut). Hub lines capped at 72 characters (the compact variant that fits at 8 of 11 tracked sizes). |
| Voice 2: The archive speaks | **Build, modified** → F9 | One server-chosen line, no "Next" button, no rotation, no fetch, no live region. The line's plate is pulled with the shared `uPlate`, only in tracked mode. The in-engine fit gate stays (it is the only version that is never optimistic). |
| Voice 3: One voice for machines | **Build, modified** → F11 | Person `description` becomes `site.positioning` everywhere (owner Q8 can veto). The worker `lines` property and the OpenAPI change are cut. The email in the home JSON-LD is unchanged until the owner answers (Q9). |
| Voice 4: Engine-rendered share cards | **Build** → F12 | Rendered once in Chromium at dev time and committed; CI checks files and the sidecar, so CI never needs WebGL for cards. |
| Voice 5: Deep links that land | **Merge** → F13 | `::target-text` goes in the post template's CSS, not the shared sheet. The `/lines/` page is **cut** (it needs a new title and intro; owner Q22). |
| Voice 6: Ring inscription | **Cut** | The visible sentence has no visible source link (the link exists only for screen readers), which breaks the quoting rule in spirit; it adds a fourth text element to the gateway's first paint; it needs per-frame geometry writes to follow parallax. Owner Q17. |
| Voice 7: Object inscriptions | **Build** → F10 | As proposed. |
| Voice 8: The Record | **Cut** (owner-gated) | Owner Q18. |
| Voice 9: Hub intro audit | **Cut** (owner-gated) | Owner Q19. |

### 2.2 Findings folded in (F16)

| Finding | Decision |
|---|---|
| CSP-NOOP: `Content-Security-Policy-Report-Only` with no reporting endpoint does nothing | **Enforce.** Rename the header to `Content-Security-Policy` with the same directives. A report-only policy with nowhere to report is theatre; the directives already allow everything the site loads, and AT-77 proves it in three engines over every page type. |
| PARALLAX: hub plaques move away from the pointer | Invert the aim so the scene and the plaques move toward the pointer (AT-78). |
| LIGHT-RING: the ring is faint in the light theme on phones | Rest refinement (F5) removes the softness; the light lip must also reach 3:1 against the cyc, live and poster (AT-79). |
| PLATE-STRIP: essay hairlines read as a smudge on phones | Solid mode when a plate's projected pitch is under 3 device px (AT-80). |
| Firefox `WEBGL_debug_renderer_info` deprecation warning | Read `gl.RENDERER` first; ask the extension only when `RENDERER` starts with `WebKit` (Chromium's masked value). AT-81. |
| Chromium "GPU stall due to ReadPixels" under `?gl=force` | `preserveDrawingBuffer` is `true` today whenever `force` is set (`gl.ts`). It becomes opt-in through a separate `read` token used only by tests that read the default framebuffer (AT-82). The message stays on the allowlist for Chromium on SwiftShader only, counted in the report. |
| Residual: 320x568 name overlaps the ring by 23 px | Fix in `world.css` (AT-83). |
| Residual: 320 px with a text-spacing override wraps the header | Fix in the header CSS (AT-84). |
| Residual: T0 plate edges dashed | Covered by solid mode (T0 already draws the stack as one solid; AT-80 asserts the pattern). |
| Residual: ~300 ms first draw after a tier drop on SwiftShader | Not fixed: a driver cost (DESIGN.md implementation note 5.7). Logged as INFO. |

### 2.3 Amendments to DESIGN.md (GATES writes them; owner Q1, Q2 confirm)

1. **4.5, "Click on a realm link".** Was: native navigation, never `preventDefault`. Now: a plain primary click
   or Enter while live in the hub phase, with motion allowed, is held for the 420 ms flight (F1), with a 900 ms
   fallback; every other case is native.
2. **6, realm pages.** Was: no WebGL, no new client JS. Now: `/writing/` and `/projects/` carry the world in a
   column (wide) or band (narrow) beside or above the list, never beside essay text; it converges and sleeps.
   Posts, About, Contact, taxonomies and the 404 stay WebGL-free.
3. **6.5, view transitions.** New types `flight`, `iris-at` and `ring`; the head script grows from ≤ 200 B to
   ≤ 700 B.
4. **5.2, types.** `FallbackReason` unchanged; `MountOptions` gains `view?: 'writing' | 'projects'`,
   `fixedAim?: boolean`, `read?: boolean`; `PortalHandle.depart` stays for the native path.
5. **5.8, budgets.** §11 of this spec.
6. **5.11, events.** Adds `portal:refine` (F5) and `portal:shading` (F6, dispatched by GATEWAY, consumed by the
   engine).
7. **10, out of scope.** Prerender stays out of scope (owner Q16).
8. **Caption format.** Amended 19 Dec 2026: `{W}×{H}` only (the tier name and sample count read as jargon); was `{Tier} · {k}/{N} samples · {W}×{H}`, plus ` · {Pass}` when a pass other than Combined
   is shown.

## 3. Shared contracts (every builder codes against these)

### 3.1 `?gl=` tokens

Comma-separated. Existing: `force`, `off`, `t0`, `t1`, `t2`. New ones are honoured **only together with
`force`** (boot ignores them otherwise), so production visitors can never reach them:

| Token | Effect | Used by |
|---|---|---|
| `hold` | F1: run the departure to its last frame, store the handoff, set `data-portal-held` on `[data-world]`, and do not navigate | AT-15, AT-22 |
| `fixed` | camera aim pinned at 0 whatever the pointer does | pixel tests, cards (F12) |
| `aim=X:Y` | aim pinned at fractions X, Y ∈ [−1, 1] of the ±3° envelope (implies `fixed`) | AT-56 |
| `read` | `preserveDrawingBuffer: true` (otherwise always `false`) | tests that read the default framebuffer |
| `spp=N` | rest samples N (1 to 64) instead of the tier's | AT-41 |
| `nopull` | F9 plate pull disabled | AT-57 |

### 3.2 The test probe

Only when the URL carries `gl=…force…`, WORLD defines a read-only `portalProbe` property on the
`[data-world]` element. Every field is a live getter; nothing reads it in production.

```ts
interface PortalProbe {
  state: PortalState; phase: PortalPhase; tier: Tier; view: 'hub' | 'writing' | 'projects';
  samples: number; target: number;            // rest samples k / N once refining (F5)
  source: 'motion' | 'rest'; width: number; height: number; restBytes: number; tilesPerFrame: number;
  refine: 'idle' | 'tiling' | 'done';         // the refiner; 'idle' right after a motion frame (check:portal 8)
  drawCalls: number;                          // drawArrays calls since mount
  departId: RealmId | null; departP: number;  // F1
  flightMs: number | null; maxFrameMs: number | null; fallback: boolean;
  trace: number[];                            // departP per frame of the last flight or return (≤ 64)
  handoff: { stored: boolean; chars: number; mode: 'column' | 'band'; rect: [number, number, number, number] } | null;
  plateSel: number; plateAmt: number;         // F2/F9: uPlate (−1 when none)
  plateMode: 'plates' | 'solid';              // F16 PLATE-STRIP
  read: number[];                             // plate indices flagged read
  descent: number;                            // metres (F2)
  swing: number; dragging: boolean;           // F4
  pass: PassName;                             // F6
  lineFits: boolean;                          // F9
  plateScreen(i: number): { x: number; y: number } | null; // viewport CSS px, centre of plate i's top face
  bobScreen(): { x: number; y: number } | null;
}
```

### 3.3 Events on `[data-world]` (adds to DESIGN.md 5.11)

| Event | Detail | Dispatched by |
|---|---|---|
| `portal:refine` | `{ state: 'start' \| 'sample' \| 'done', samples, width, height, tiles }` | engine (F5) |
| `portal:shading` | `{ pass: PassName }` | `gateway-controls.ts` (F6) |
| `portal:converged` | unchanged shape; now fires when the **rest** image reaches N/N | engine |

### 3.4 Storage keys (all local to the browser; never sent anywhere)

| Key | Where | Shape |
|---|---|---|
| `sessionStorage['portal:handoff']` | written by `hub.ts` on `/`, read and deleted by the realm inline script | `{ v: 1, path, t, rect: {x, y, w, h}, dpr, src }` (`src` is a JPEG data URL, q 0.86, ≤ 160,000 characters or not stored) |
| `sessionStorage['portal:vt']` | written in `pageswap`, read and deleted in `pagereveal` (SHELL head script) | `{ k: 'flight' \| 'ring', id?, x?, y?, t }`; ignored when older than 10 s |
| `localStorage['rowland.reading.v1:article:<path>']` | existing reading state (`src/lib/reading-state.ts`) | read only |

### 3.5 Uniforms and GLSL (RENDER declares, WORLD sets; `math.ts` mirrors the geometry exactly)

| Uniform / define | Type | Meaning |
|---|---|---|
| `uPlate` | `vec2` | x: plate index (−1 none), y: amount 0 to 1. Plate i gets `k = uPlate.y * (1. - step(.5, abs(i - uPlate.x)))`; its centre moves by `(+.34k, 0, +.10k)` in stack space, its twist eases to `.12` rad (`mix(tw_i, .12, k)`), its edge emission gains `PLATE_TOP * 1.2 * k`. The stack bounds grow by `(.17 * uPlate.y, 0, .05 * uPlate.y)`. In solid mode the pulled plate is drawn as an extra plate in the union. |
| `uRead` | `vec3` | 24 read flags per component, decoded with float maths only: `mod(floor(c / exp2(mod(i, 24.))), 2.)`. **No integer or bit operations anywhere in GLSL** (WebKit returned 0 for a `uvec2` bitmask that `getUniform` reported correctly). |
| `PLATE_DATA` | `#define` float array | per plate `(series ? 1 : 0) + (archived ? 4 : 0)`; archived: gloss .35, F0 .03; series: edge × `SERIES_GAIN` 1.35; read: edge × (1 − .6) |
| `uSwing` | `float` | pendulum angle in rad about the pivot's z axis; the bob and thread are evaluated in the swung frame `q = R(−θ)(p − pivot) + pivot` |
| `uFrag0` | `vec2` | fragment offset in target pixels: `fc = gl_FragCoord.xy + uFrag0`, so a realm view renders a sub-rect of the full virtual frame |
| `uVf` | `vec4` | the full virtual frame `(0, 0, W, H)` in target pixels for the present pass, so the vignette is computed in frame space |
| `uSolid` | `float` | 0 or 1 at T1/T2: draw the stack as one twisted solid (no per-plate edges), set by WORLD when the projected plate pitch is under 3 device px; T0 keeps `#define PLATE_SOLID 1` as today (F16d) |
| `uPass`, `uData` | `int`, `bool` | only in the lazily compiled `PASSES` variant (F6) |

`math.ts`: `pick()` takes the pull amount and grows the writing collider by `(.17a, 0, .05a)`; new
`pickPlate(px, py, w, h, cam, layout, plate: { sel, amt }, plates): number` (−1 for none) mirrors the plate
transform; `pick()` takes `swing` so the bob's collider follows it.

### 3.6 Module boundaries and chunk graph

```text
boot.ts  (page chunk on /, /writing/, /projects/; marker 'rowland-portal-boot')
  └─ import('./engine')        core: engine, scene, math, shader, gl, quality, palette, refine
        ├─ import('./hub')     only on '/': departure flight, handoff readback, return flight, pendulum drag, hub read-state fetch
        ├─ import('./view')    only with options.view: realm column/band, rows<->plates, descent
        └─ import('./passes')  only after the first 'portal:shading' with a pass other than combined
```

`bootPortal(world: HTMLElement, options?: { view?: 'writing' | 'projects' }): PortalBoot`. The realm pages run
exactly the same gates as `/` (reduced motion, forced colours, Save-Data, 2g, `deviceMemory ≤ 2`, software
renderer, `still`). The internal interface between `engine.ts`, `hub.ts` and `view.ts` belongs to WORLD.

## 4. Features

### F1. The Crossing (World 1 + World 3)

**Experience.** At the hub, click Writing (or press Enter on it, or click the stack). The four plaques vanish
at once; for 420 ms the camera flies until the stack sits centred in the 352 px column where `/writing/` keeps
it (or in the top band on narrow screens). The new page's first paint already shows that frame; after idle the
live engine takes over at the same pose. Back flies out. About and Contact have no world on their page: the
flight ends on the object and the page irises open from the object's screen point.

**Behaviour (hub.ts on `/`).**

1. A `click` on `a[data-realm-link]` qualifies when: `button === 0`, no Ctrl, Meta, Shift or Alt,
   `!defaultPrevented`, state `live`, phase `hub`, reduced motion off, no flight running. Enter on a focused
   link and the engine's own pick `link.click()` both qualify. Anything else stays native (today's `depart()`
   push included).
2. Same task: `preventDefault()`; `data-portal-departing="<id>"` on `[data-world]`; start a 900 ms fallback
   timer that calls `location.assign(href)` and sets `probe.fallback = true`.
3. The flight: `departP` 0 → 1 over 420 ms of wall clock, ease `cubic-bezier(0.65, 0, 0.35, 1)`, from the
   current camera to `heroAt(id, layout, W, H, rect)`.
4. On the frame where `departP` reaches 1, in one task: present; set
   `data-portal-flight="<id>@<x>,<y>"` (hero spot, CSS px, rounded); `location.assign(href)` (skipped under
   `hold`; under `force` the assigned URL carries the same `gl` parameter, so tests reach a live realm engine); then, for writing and projects only, copy the view rect from the WebGL canvas into a 2D canvas,
   `toDataURL('image/jpeg', 0.86)`, and store `portal:handoff` if it is ≤ 160,000 characters. Any exception is
   caught; the realm then shows its poster until live (today's behaviour).
5. Esc while flying: clear the timer, remove `data-portal-departing`, fly back frame-paced (as in 7), plaques
   return, stay on `/`.
6. View rects (`scene.ts`): `REALM_COLUMN = '(min-width: 88rem) and (min-aspect-ratio: 6/5)'`,
   `COLUMN_W = 352`. Column: `(W − 352, 0, 352, H)`. Band: `(0, headerH, W, min(0.52·H, 480))`, where `headerH`
   is `.site-header`'s block size on `/` (SHELL guarantees the realm header has the same block size; AT-22). About
   and Contact: the object centred in the viewport.
7. Return: at mount on `/`, if `navigation.activation.navigationType === 'traverse'`, the `from` pathname is a
   realm href and progress p ≥ 0.65, start at that realm's hero pose (`departP = 1`) and fly out frame-paced:
   `t += min(dt, 50 ms) / 420 ms` per frame (at least 9 frames, whatever the first frame costs). The same on
   `pageshow` with `persisted` when `departP === 1`.

**Realm side (PAGES, `RealmWorld.astro`).**

```html
<aside class="realm-world" data-world data-world-view="writing" data-portal-state="poster"
       data-realm-plates="21" data-plate-data="0,1,…" aria-hidden="true">
  <div class="realm-world-stage" data-world-stage>
    <div class="realm-world-poster" data-world-poster></div>
    <img class="realm-world-handoff" data-world-handoff alt="" hidden decoding="sync">
  </div>
  <p class="realm-world-caption" data-world-caption></p>
</aside>
<script is:inline>/* handoff, ≤ 400 B raw minified */</script>
<script>/* bootPortal(world, { view }) */</script>
```

- The inline handoff script runs right after the markup: parse `portal:handoff`, **always** delete it, and if
  `v === 1 && path === location.pathname && Date.now() − t < 10000`, set the image's `src` and unhide it.
- Column layout at `REALM_COLUMN`: `position: fixed; inset: 0 0 0 auto; inline-size: 352px; z-index: 0`, the
  header above it, `main` with `margin-inline-end: 352px`. Band otherwise: in flow under the header, not fixed,
  `block-size: min(52svh, 30rem)`, full width. `/projects/` uses the same component with
  `data-world-view="projects"` and a poster of one slab on the void (CSS only).
- `view.ts` mounts at the hero pose with `uFrag0` set from the rect, hides the handoff image on
  `portal:firstframe`, then settles.

**View transitions (SHELL head script, replaces the ≤ 200 B one, ≤ 700 B raw minified).**

| Old page → new page | `pageswap` (old) | `pagereveal` (new) |
|---|---|---|
| `/` with `data-portal-flight` → realm | store `{k:'flight', id, x, y}` | type `flight` for writing/projects; `iris-at` for about/contact, with `--iris-x/--iris-y` set on `<html>` in % of the viewport |
| `/` at phase `outside` or `crossing` → realm | store `{k:'ring'}`, add `html.ring-on` | type `ring`, `html.ring-on`, removed on `viewTransition.finished` (F3) |
| realm → `/` with `navigationType === 'push'` | store `{k:'ring'}`, add `html.ring-on` | type `ring` as above |
| any other navigation from `/` | none | type `portal` (today's iris) |

SHELL CSS: `flight` crossfades the root in 260 ms (the existing `realm-<id>` label → H1 morph runs as today);
`iris-at` animates the new root with `clip-path: circle(0% at var(--iris-x) var(--iris-y))` →
`circle(150% at …)` over `--dur-iris`; reduced motion keeps the existing ≤ 150 ms crossfade and no group
animation. `world.css` (PAGES): `[data-portal-departing] .realm { opacity: 0; transition: none }`.

**Per engine.** C and W: flight, handoff, VT crossfade and morph. F: flight, handoff, plain navigation. Any engine
where the engine is not live: native navigation, unchanged.

**Accessibility.** No new accessible content: the links are the same links; the stage and the handoff image are
`aria-hidden`/`alt=""`. Reduced motion: no engine, no flight. Forced colours: the realm world is
`display: none`. Modified clicks and touch long-press stay native. Esc always cancels. 400% zoom: band layout,
no horizontal scroll.

**Budget.** `/writing/` HTML stays ≤ 31,000 B (28,827 today; estimate about 30,100). `/projects/` HTML stays
≤ 16,000 B (13,962 today). Engine bytes in §11.

**Tests.** AT-14 to AT-22, AT-4, AT-5, AT-6, AT-8, AT-9.
**Capture.** Hub with Writing hovered; three frames of the flight (start, middle, end) at 1440x900; `/writing/`
first paint with the handoff image (engine blocked) beside the live frame; phone band on `/writing/`; About
iris from the bob (C, W); Firefox arrival (no crossfade). Video: hub → Writing → Back → Projects → Back → About.

### F2. The stack is the archive (World 2)

**Experience.** On `/writing/` the column holds one plate per essay: 21 plates, oldest at the bottom, the newest
on top. Series plates carry a warmer edge; the three archived essays are frosted; essays read on this device are
dimmer. Hover or Tab onto an essay row and its plate slides out; point at a plate and its row lights and the
caption shows its title; click the plate to open the essay. Scroll the archive and the camera walks down the
stack. On the hub the same stack shows the same tint, frost and read state.

**Contracts.**

- `src/lib/plates.ts` (PAGES, pure):
  `platePosts(posts)` every published post, oldest first, ties by route path;
  `plateIndex(posts, path): number` (−1 if absent); `plateData(posts): number[]`.
- Hub writing link and the `/writing/` `[data-world]`: `data-realm-plates="21"`, `data-plate-data`.
- `/writing/`: each row of the year-grouped archive carries `a[data-plate="<i>"]`, one per essay, i from
  `plateIndex`. The newest essay is `N − 1`.
- `view.ts`: `pointerenter`/`focusin` on a row → plate out in 180 ms (a plate already out retracts first in
  90 ms); `pointerleave`/`focusout` → back in 180 ms. Fine-pointer picking in the column: the row gets
  `data-lit` (removed elsewhere), the caption's `textContent` becomes the row's trimmed text, a click calls
  `row.click()` (native navigation to the essay). Column mode only: the camera descends `f · 0.022 · (N − 1)` m,
  with `f = scrollY / max(1, scrollHeight − innerHeight)`.
- Read flags: on `/writing/` from the rows' hrefs; on `/` only when `html[data-reading-history="true"]`: one
  `fetch('/post-search.json')`, newest first, so plate = N − 1 − k; ignored unless `posts.length === N`.

**Copy.** None new: titles, series and the caption come from existing strings.
**Per engine.** Identical in C, W, F (float-only decode). **A11y.** The rows are the accessible list; plates are
`aria-hidden`; the lit row uses the accent colour plus the existing hover and focus styles. Keyboard focus
selects plates exactly like hover.
**Tests.** AT-23 to AT-28. **Capture.** `/writing/` column at rest; row hovered with its plate out; a plate
pointed at with its row lit; the archive scrolled to the bottom (camera at the stack's base); hub with two read
plates dimmed (light and dark).

### F3. The ring travels with you (World 4)

**Experience.** Leave `/` from the gateway, for example through the header's Writing link: the gateway ring
shrinks into the header's ring glyph. Click the brand from a realm page and the glyph grows back into the ring.
After a flight from the hub the object moves, not the ring.

**Contracts.** SHELL adds `<span class="brand-ring" aria-hidden="true"></span>` inside `.site-brand` (the
`::before` glyph cannot carry a name) and `html.ring-on .brand-ring { view-transition-name: portal-ring }`, with
`html.ring-on .site-header[data-over-world] .brand-ring { view-transition-name: none }` so `/` never has two.
PAGES adds `<span class="ring-anchor" aria-hidden="true">` inside `[data-world-poster]`, a bordered circle at
`--rx/--ry/--rr`, `visibility: hidden` except under `html.ring-on`, where it also gets
`view-transition-name: portal-ring`. The morph is the UA's default group animation. CSS on `/` for this:
≤ 120 B gz.
**Per engine.** C, W: the morph. F: nothing; the glyph is simply there. **A11y.** Decorative spans; reduced motion
stops every group animation (existing rule).
**Tests.** AT-29. **Capture.** Mid-morph frame gateway → `/writing/` and back (C).

### F4. The pendulum (World 5, orbit cut)

**Experience.** With a mouse or trackpad, press on the bob and drag sideways: it follows your hand. Let go and it
swings on damped pendulum physics and is still within 5 s. A press and release without movement is still a
click on About.

**Behaviour (hub.ts).** `pointerdown` on the bob (pick hit `about`, bob part) with `pointerType !== 'touch'` and a
fine pointer: capture the pointer. Movement over 4 px starts a drag (cursor `grabbing`, the following click is
suppressed); the angle follows the pointer, clamped to ±0.2 rad. Release: energy cap so the swing never exceeds
0.3 rad; integrate `θ'' = −(9.81 / 3.48) sin θ − 2.2 θ'` in 4 ms substeps; after release + 4.0 s bleed the
remainder; at release + 4.5 s, or when |θ| < 1e-3 and |θ'| < 1e-3, snap to exactly 0 and settle. The old
"click nudges the bob" is removed. Touch and coarse pointers never drag (the page scrolls). Pointer capture
failures are caught; the drag ends on the next `pointerup` on `[data-world]`.
**Tests.** AT-30 to AT-32. **Capture.** Video: drag, release, swing, rest (C, 1440x900).

### F5. Pixel size automatic: rest refinement (Speed 1)

**Experience.** The first frame arrives exactly as today, at the tier's motion resolution. As soon as nothing
changes, the engine refines at full device resolution off screen and swaps in sharper images at samples
1, 2, 4 … N; then the loop stops. Any scroll, pointer move, theme change or resize goes back to the motion image on
the next frame and refinement restarts. On a 390x844 @3 phone the ring edge goes from about 6.3 to about 3.4
device px.

**Contracts (RENDER, `refine.ts` + `gl.ts`).**

```ts
export interface Refiner {
  step(frame: { now: number; lastFrameMs: number }): boolean; // once per rAF while at rest; true if it presented
  reset(): void;          // any change: next frame is a motion frame, refinement restarts from 1
  release(): void;        // drop the rest target (10 s after 'done', and on pagehide)
  readonly state: 'idle' | 'tiling' | 'done';
  readonly samples: number; readonly target: number; readonly tilesPerFrame: number;
  readonly rest: { width: number; height: number; bytes: number } | null;
}
export function createRefiner(gl: GLState, tier: Tier, emit: (d: RefineDetail) => void): Refiner;
```

- Rest samples: Workbench 4, Eevee 8, Cycles 16 (`spp=N` overrides). Canvas backing scale
  `min(devicePixelRatio, 2, sqrt(2560·1600 / (cssW·cssH)))`. RGBA16F rest target padded to 128 px, grown lazily;
  RGBA8 with a single full-resolution sample when float targets are missing.
- 128 px tiles via scissor; tiles per frame by AIMD: start from the fastest motion frame's ms per pixel (≤ 64),
  halve on a frame over 25 ms or with 3 unsignalled fences queued, grow by max(1, n/8) when fences drain. No
  stalling reads (fences only).
- Presents only at samples 1, 2, 4 … N, each in a frame of its own after the tiles' fences drain. A converged
  wake with nothing changed draws nothing.
- Caption (engine): `{Tier} · {k}/{N} samples · {W}×{H}`, written at most 4 times a second, `aria-hidden`, shown
  at 48rem and up while live.
- `gl.ts`: `isSoftware()` reads `gl.RENDERER` first and asks `WEBGL_debug_renderer_info` only when `RENDERER`
  starts with `WebKit`; `preserveDrawingBuffer` only with the `read` token.

**Per engine.** Same behaviour; real-GPU timings cannot be measured here (proxy: AT-39 logs, and owner Q21, a run
on the owner's phone with `?gl=t1`). **A11y.** Nothing moves; at most log2(N) + 1 visible updates; every
fallback path (reduced motion, forced colours, Save-Data, 2g, low memory, `?gl=off`) keeps the poster.
**Budget.** About 1.4 KB gz in the engine core; GPU memory 12.8 MB (phone) to 34 MB (1280x800 @2), released.
**Tests.** AT-33 to AT-39, AT-81, AT-82. **Capture.** Phone gateway before and after refinement (crops of the ring
edge at 3x), light and dark; desktop caption at N/N.

### F6. Render passes (Speed 6)

**Experience.** While the gateway is live at 48rem and up, a native "Render pass" select sits beside "Still
image": Combined, Solid, Normal, Mist, AO, Emission. Choosing one re-renders the world in that pass and the
caption ends ` · Normal`. Data passes are shown raw, as Blender shows them.

**Contracts.** GATEWAY: `<label class="gateway-pass" hidden>Render pass <select data-portal-pass>` with options
`combined|solid|normal|mist|ao|emission` labelled as above, after Still image in `.gateway-actions`.
`gateway-controls.ts` dispatches `portal:shading` on change, and a `MutationObserver` on `data-portal-state`
shows the label only when live and `(min-width: 48rem)` matches; if it hides while focused, focus moves to
Enter; leaving live resets it to combined. WORLD: on `portal:shading`, `import('./passes')` then
`usePass(gl, pass)` and `refiner.reset()`. RENDER (`passes.ts`): `usePass(gl: GLState, pass: PassName): void`
compiles the `PASSES` variant once; Normal `n·.5+.5` (floor (128, 255, 128)), backdrop 0; Mist depth/25, backdrop
255; AO grey occlusion; Emission emitted radiance only; Solid flat studio shading; data passes skip exposure,
tone map, vignette and dither. Combined restores the base program exactly. Not persisted; `/` only.
**Copy.** Blender's pass names (owner Q10). **A11y.** Native select: keyboard, screen readers, forced colours,
zoom. Absent from the accessibility tree whenever not live.
**Tests.** AT-40 to AT-43. **Capture.** The gateway in each of the six passes at 1440x900, dark.

### F7. Search everywhere (Speed 4, modified)

**Experience.** On any page, Ctrl+K (Cmd+K on a Mac) opens Search; at 48rem and up a "Search" button sits next to
the theme toggle. The first rows are "On this page" (the page's headings), then pages, essays, series, projects
and tags, then actions (theme, Still image, render passes when live). Typing filters by subsequence
("aligntax" finds The Alignment Tax); arrows move, Enter goes, Ctrl/Cmd+Enter opens a new tab, Esc closes and
returns focus.

**Contracts (SHELL).**

- Header: `<button class="site-search" type="button" data-search-open hidden aria-haspopup="dialog">Search</button>`;
  the BaseLayout script unhides it while `(min-width: 48rem)` matches.
- Shortcut: `(e.key === 'k' || e.key === 'K' || e.code === 'KeyK')`, Meta without Ctrl on Mac
  (`/^Mac/.test(navigator.userAgentData?.platform ?? navigator.platform)`), Ctrl without Meta elsewhere, no Alt or
  Shift; `preventDefault()`. On Mac, Ctrl+K is left alone (text fields' kill-line). A lone Control or Meta
  keydown, or hover/focus on the button, only warms the module.
- `src/scripts/search-palette.ts` exports `openSearch(opener: Element | null): void`: one `<dialog
  aria-label="Search">` opened with `showModal()`; input `role=combobox`, `aria-expanded`, `aria-controls`,
  `aria-activedescendant`, `aria-autocomplete="list"`; `role=listbox` of `div role=option` in
  `div role=group aria-labelledby`; exactly one `aria-selected="true"`; a `<p aria-live="polite">` count inside
  the dialog. Styles via `adoptedStyleSheets` with site tokens; the active row inherits the text colour on the
  accent background (≥ 4.5:1 both themes); forced colours: `outline: 2px solid Highlight`.
- Index `src/pages/search.json.ts` → `/search.json`:
  `{ pages: [{t, h}], posts: [{t, h, d, g: tags}], series: [{t, h}], projects: [{t, h}], tags: [{t, h}] }`, built
  from the collection and `projects.ts` (project hrefs `/projects/#<kebab name>`; PAGES gives each project
  article that id). Fetched once, on first open.
- Ranking: contiguous match, then word-start, then subsequence; ties by group order, then date descending; at
  most 50 options rendered. "On this page" targets set `location.hash`, focus the heading (adding
  `tabindex="-1"` if needed) and scroll (instant under reduced motion).
- No prerender, no prefetch. If the index fetch fails, pages, actions and "On this page" still work.

**Per engine.** Firefox: the page's `preventDefault` wins over Ctrl+K while focus is in the page (measured); in
the address bar the browser's own shortcut applies, as it should. **A11y.** Modal dialog (page inert), APG
combobox; no single-key shortcut; no-JS never shows the button; at 320x256 the dialog fits and its list scrolls.
**Tests.** AT-44 to AT-51. **Capture.** Dialog open on `/` (light, dark), filtered "aligntax"; on a post with "On
this page" rows; phone has no button (shortcut only on hardware keyboards).

### F8. Verified Lines (Voice 1)

**Experience.** Readers never see the ledger, only its effect: every quote on the site is a sentence the owner
wrote, linked to the place it was written, and the build fails if an essay edit changes it.

**Contracts (VOICE, `src/lib/lines.ts`).**

```ts
export type LineUse = 'hub' | 'about' | 'projects' | 'positioning';
export interface Line { id: string; post: string /* route slug */; text: string /* rendered typography */; uses: readonly LineUse[] }
export const lines: readonly Line[];
export function lineById(id: string): Line;           // throws on an unknown id
export function lineHref(line: Line): string;         // '/posts/<post>/#:~:text=…'
export function hubLine(posts: readonly PostEntry[]): { line: Line; title: string; href: string; plate: number };
```

- Seed: Appendix A (55 lines, pre-verified by the voice prototype on the built text). Default uses: `about` on
  `center`; `projects` on `twelve-one-read`; `hub` on every other seed line of at most 72 characters;
  `positioning` on none (owner Q8).
- The data lives in `src/lib/lines.data.json` (an array of `{ id, post, text, uses }`), imported by `lines.ts` and
  read directly by `verify-lines.mjs`.
- `hubLine`: the newest non-archived post that has a `hub` line; among that post's `hub` lines, the shortest
  (ties: ledger order); `plate = plateIndex(posts, path)`. With
  today's content that is "Five days of engineering work can take a month to reach a customer." from
  `the-alignment-tax` (67 characters), on the top plate (owner Q5).
- Fragment rule: at most 8 words → the whole text; otherwise the first 4 and the last 4 words as `start,end`;
  `encodeURIComponent` each part and also encode `-`, `,` and `&`; resolution splits on `,` **before** decoding.
- `scripts/verify-lines.mjs` (in `verify:all`) extracts `<article>` text from `dist/posts/<slug>/index.html`
  (strip script, style, svg, pre, figcaption, nav; drop `<a>\d{1,2}</a>` citation links; a ¶ boundary at block
  ends; decode entities; collapse whitespace) and requires for every line: an exact and unique match, a
  non-archived post, a sentence start (block start, or after `.?!:` or `”`), an end matching `/[.?!]”?$/`, a
  `hub` line ≤ 72 characters, and a fragment whose first `start…end` match over the page's visible text is
  exactly the sentence. Reason codes: `not-found`, `archived`, `not-sentence-start`, `not-sentence-end`,
  `not-unique`, `wrong-post`, `typography` (prints the canonical rendered form), `ambiguous-fragment`,
  `hub-too-long`. It also checks that every rendered quote (`.realm-line p`, `.realm-inscription p`,
  `.project-proof p`) equals `“` + its ledger text + `”` with the sibling link equal to `lineHref`.
- `scripts/fixtures/lines-negative.json`: one fixture per reason code.

**Tests.** AT-52 to AT-54, AT-12.

### F9. The archive speaks: the hub line (Voice 2, modified)

**Experience.** Under the Writing plaque's intro and count, one sentence in italic serif from an essay, then that
essay's title as a link. In tracked mode, that essay's plate is drawn out of the stack and its edge lit, so the
sentence visibly comes from the object. Following the link opens the essay at that sentence (F13).

**Contracts.** PAGES, inside the Writing plaque after `.realm-state`:

```html
<figure class="realm-line" data-realms-line data-plate="{plate}">
  <blockquote><p>“{text}”</p></blockquote>
  <figcaption><a href="{lineHref}" title="{essay title}">{essay title}</a></figcaption>
</figure>
```

CSS (`world.css`): `.realm-line p { font: italic var(--text-sm)/1.45 var(--font-serif); min-height: calc(2 * 1.45em) }`;
the link is one line with an ellipsis, `position: relative; z-index: 1` above the plaque's stretched realm link,
`min-height: 24px` tracked and `var(--tap)` (44 px) in flow;
`.world[data-portal-labels=tracked]:not([data-line-fits]) .realm-line { display: none }`. WORLD: in tracked mode
when phase first reaches `hub`, `uPlate = (plate, 0 → 1)` eased over 450 ms, then held (no idle motion); in flow
mode no pull. The fit gate projects the anchors at the four ±3° corner aims on resize and on entering tracked
mode (≤ 5 `getBoundingClientRect` reads, never per frame) and sets `data-line-fits` only if the figure stays 12 px
inside the stage top and 8 px clear of `#realms-heading` and every other plaque (leaders included) at all four.
**Per engine.** Same; font metrics differ, so two lines are reserved and the gate measures real boxes.
**A11y.** A real `figure`/`blockquote`/`figcaption`; tab order Writing link → essay link → next plaque; hidden
lines are `display: none`. Contrast ≥ 4.5:1 on the plaque background.
**Tests.** AT-55 to AT-60. **Capture.** Hub at 1440x900 and 1920x1080 with the line and the pulled plate (light,
dark); phone flow list showing the line; a size where the gate hides it (1024x640).

### F10. Object inscriptions (Voice 7)

**Experience.** Hover the bob or focus the About plaque and under its copy appears "You cannot protect a center
you have not named." with a link to *Leading Without Losing Yourself* (`leading-without-losing-yourself`). On
`/projects/`, under object-edge: "An integration test sends 12 simultaneous requests to an empty cache. All 12
receive the object, while the fake origin records one read." linked to
`building-a-cdn-on-s3-compatible-object-storage`.

**Contracts.** `RealmPlaque.astro` gains `inscription?: { text: string; href: string; title: string }`, rendered
as `<blockquote class="realm-inscription"><p>“…”</p><a href>…</a></blockquote>`. Tracked and not hot and not
`:focus-within`: visually hidden (`clip-path: inset(50%)`, 1x1), never `display: none`. Shown when
`[data-portal-hover=about]` or the plaque has focus within; link `z-index: 1`, `min-height` 24 px tracked and
44 px in flow. `/projects/`: `<blockquote class="project-proof">` from `lineById('twelve-one-read')`.
**Tests.** AT-61 to AT-64. **Capture.** About hot at 1440x900; About in the phone list; `/projects/` proof line.

### F11. One voice for machines (Voice 3, modified)

**Behaviour.** Person JSON-LD `description` is `site.positioning` on every page (SHELL, `BaseLayout.astro`). The
home JSON-LD becomes `ProfilePage` with `mainEntity` Person (name, url, description `site.positioning`,
`sameAs` = the `site.author.links` URLs except mailto and RSS); the existing email field is kept as it is until
owner Q9 (PAGES, `index.astro`). The variant phrasings in `public/llms.txt`, `public/agents.md` and
`public/_worker.js` (`PROFILE.description`) become `site.positioning` verbatim (VOICE). `_agent/home.md`'s
"Latest" list is generated at build by `src/integrations/agent-docs.mjs` (`astro:build:done`, writes
`dist/_agent/home.md` from `public/_agent/home.md` with the list replaced: the 5 newest non-archived posts).
`site.author.summary` stays visible on `/about/` (owner Q8).
**Tests.** AT-65.

### F12. Engine-rendered share cards (Voice 4)

**Behaviour.** `scripts/render-cards.mjs` (dev-time, Chromium, `?gl=force,t2,fixed`, dark theme) renders
`public/social/home.jpg`, `writing.jpg`, `projects.jpg`, `about.jpg` and `post-<slug>.jpg` for every post with no
`image` (today 4, including *Leading Without Losing Yourself*, whose front matter says `images:`; owner Q13),
1200x630 JPEG q84, and `public/social/cards.json` listing every drawn string with its source (`site.ts` key,
realm label, post title, or ledger id), the pick map of the crop, the caption box and each caption layer's worst
contrast. Caption placement follows voice §10.2 v5 (pick-map clearance, subject whole, contrast floors, every
child box inside the chosen box). `src/lib/cards.ts`: `cardFor(path: string): string | undefined`. Posts use it
only when they have no `image`; `/`, `/writing/`, `/projects/` and `/about/` pass it to BaseLayout's image prop.
Cards are committed, so CI needs no WebGL for them.
**Tests.** AT-66, AT-67 (dev). **Capture.** The card set; a LinkedIn-style unfurl mock is not captured (no
third-party fetch).

### F13. Reading pages at full speed, and deep links that land (Speed 2 + Voice 5)

**Mermaid (`MermaidRenderer.astro`, VOICE).**

1. Nothing renders before `load` plus a quiet period: no `scroll` event for 300 ms, polled every 50 ms. A text
   fragment's scroll therefore finishes first.
2. Then an `IntersectionObserver` (`rootMargin: '25% 0px'`) on `pre[data-language="mermaid"], [data-mermaid-source]`
   renders each diagram as it comes within a quarter screen; `mermaid.core` is imported on the first such
   render.
3. Every swap keeps the source block's height until its SVG is in place. Before inserting, take the first
   element in `article` among `p, li, h2, h3, h4, blockquote, pre, table` whose top is ≥ 0, record its top; after
   inserting, `scrollBy({ top: Δ, behavior: 'instant' })` so that element stays put (WebKit has no native scroll
   anchoring, and no engine anchors during a smooth scroll).
4. `rowland:theme-change` re-renders only diagrams already rendered (`theme-toggle.js` dispatches it at init,
   which today renders every diagram twice).

**Lead image.** `src/lib/rehype-lead-image.mjs` (VOICE), registered in `astro.config.mjs`: the first `img` in a
post's prose gets `loading="eager" fetchpriority="high"`; later ones stay lazy. `astro.config.mjs` sets
`image: { layout: 'constrained' }` so Markdown images get `srcset` and `sizes` (today the Percy hero ships at
3062 px wide). If Astro 7.5 does not emit `srcset` for Markdown images, VOICE adds it in the same rehype plugin
from Astro's image service; AT-72 decides.

**Highlight.** The post template's CSS: `::target-text { background: color-mix(in oklab, var(--world-emissive) 30%, transparent); color: inherit }`.

**Per engine.** Text fragments and `::target-text` work in all three; an engine without them opens the essay at
the top. **A11y.** Diagrams keep their labels; no-JS keeps the source block.
**Tests.** AT-68 to AT-74, AT-4. **Capture.** CDN post first paint (no diagrams yet) and a diagram rendered on
approach; a ledger link landing with the tinted sentence, light and dark.

### F14. Lost in the void: the 404 (World 6)

**Experience.** The 404 keeps its copy and links; behind them the ring stands edge-on in an empty void with a
faint floor reflection. CSS only (`rotateY(68deg)` on a bordered circle).
**Contracts (PAGES).** `<div class="void" aria-hidden="true">` in `404.astro`; the void takes the root background
and `<body>` is transparent on the 404 only (otherwise the ring paints under `<body>`'s background, as the
prototype found); `display: none` in forced colours; no motion.
**Tests.** AT-75. **Capture.** 404 at 1440x900 and 390x844, light and dark.

### F15. The subscribe script loads on intent (Speed 7)

**Behaviour (SHELL, `SubscribeModal.astro`).** Replace `<script src="/scripts/subscribe-form.js" defer>` with an
inline loader (≤ 500 B raw) that loads the script on the first `focusin` or `pointerdown` inside the form. A submit
before the script arrives is held (`preventDefault`) and replayed once it is ready, so the email never reaches the
URL. **Tests.** AT-76.

### F16. Fixes from the preview verification

| ID | Fix | Owner builder | Test |
|---|---|---|---|
| F16a CSP | `public/_headers`: `Content-Security-Policy-Report-Only` → `Content-Security-Policy`, same directives | SHELL | AT-77 |
| F16b PARALLAX | negate the aim so scene and plaques move toward the pointer | WORLD (`engine.ts`) | AT-78 |
| F16c LIGHT-RING | light lip ≥ 3:1 against the cyc, live (`palette.ts`/`shader.ts`) and poster (`world.css`) | RENDER + PAGES | AT-79 |
| F16d PLATE-STRIP | solid mode when the projected plate pitch is under 3 device px, and always at T0; `probe.plateMode` | RENDER (`shader.ts`, `#define` from WORLD's `glslDefines`) | AT-80 |
| F16e Firefox warning | `isSoftware()` as in F5 | RENDER | AT-81 |
| F16f ReadPixels | `preserveDrawingBuffer` only with `read` | RENDER (`gl.ts`) + WORLD (`boot.ts` parses the token) | AT-82 |
| F16g 320x568 | the H1 clears the ring's outer circle | PAGES (`world.css`) | AT-83 |
| F16h 320 text spacing | the header survives WCAG 1.4.12 spacing at 320 px | SHELL | AT-84 |

### F17. Gates, harness and CI

**`scripts/check-world.mjs`** (GATES): `node scripts/check-world.mjs --browser chromium|webkit|firefox
[--only AT-14,AT-15] [--base URL] [--json out.json]`. It runs every browser AT in §10 for that engine, including
the P variants, and prints one line per test: `PASS|FAIL|SKIP|INFO AT-n <name> <evidence>`. Exit 1 on any FAIL.
SKIP is allowed only where the AT names a missing capability and the script has checked that the capability is
missing. **AT-0** runs first: with `?gl=force`, WebGL2 must be creatable; if not, every engine AT is FAIL, never
SKIP (a CI image without GL must turn red).

**Harness rules (H1 to H9)**, implemented once in `scripts/lib/harness.mjs`:

- **H1 server.** `scripts/lib/serve-dist.mjs` serves `dist/` on 127.0.0.1, port 0; applies `public/_headers`
  (Cloudflare format: path patterns with `*`, indented `Name: value` lines); gzip −9 for text types when
  `Accept-Encoding` allows; unknown paths → `404.html` with status 404; `POST /api/subscribe` → `200
  {"ok":true}`. With `--base URL` (or `BASE=`), no local server.
- **H2 network.** Every request to another host is aborted, except `static.cloudflareinsights.com`, fulfilled
  with an empty 200 `application/javascript`.
- **H3 console.** FAIL on any `console.error`, `pageerror`, `securitypolicyviolation`, or console message matching
  `/deprecat/i`, except exactly: WebKit "Prefetch request denied: URL must be secure" when the origin is
  `http://127.0.0.1`; Chromium "GPU stall due to ReadPixels" when `UNMASKED_RENDERER` contains SwiftShader. Every
  allowlisted hit is counted in the report.
- **H4 settle.** An init script wraps `requestAnimationFrame` (counter) and `WebGL2RenderingContext.prototype.drawArrays`
  (counter). SETTLE = wait for `portal:converged` (harness timeout 90 s C, 30 s W/F; a timeout is a FAIL of
  SETTLE, never a pass criterion by itself), then require 0 rAF callbacks in the next 2,000 ms. Every AT that
  touches a live engine ends with SETTLE.
- **H5 snapping.** Mid-crossing positions only after injecting `html{scroll-snap-type:none!important}`.
- **H6 input.** Layout tests click with `element.click()` after asserting `elementFromPoint` at the target's
  centre; focus traversal uses Tab (Alt+Tab in WebKit).
- **H7 pixels.** Pixel comparisons use `page.screenshot` with a clip (compositor output), mean absolute RGB
  difference over the clip, p95 of per-pixel max-channel difference. `read` only where an AT says so.
- **H8 Firefox.** Launched headed (`headless: false`) under
  `xvfb-run -a -s "-screen 0 1920x1080x24"`, `env: { LIBGL_ALWAYS_SOFTWARE: '1' }`,
  `firefoxUserPrefs: { 'webgl.force-enabled': true }`.
- **H9 timing.** Durations are printed as INFO. Only the structural bounds an AT names can fail.

**`scripts/check-portal.mjs`** keeps its 20 checks, uses the shared server, and changes exactly two
expectations: `SCRIPT_BASELINE['/writing/']` 12 → 14 (the realm boot module and the inline handoff script), and
check 7's zero-WebGL list drops `/writing/` (posts stay; AT-4 covers them all).

**CI (`.github/workflows/astro-ci.yml`).** The existing `validate` job gains `verify:lines`,
`verify:positioning`, `verify:cards` and `verify:reading-speed` (through `verify:all`'s steps) and uploads
`dist/` as an artifact. New job `browsers` (`needs: validate`, matrix `browser: [chromium, webkit, firefox]`,
`timeout-minutes: 45`): checkout, pnpm, Node, download `dist`, `npm i -g playwright@1.63.0`,
`npx playwright install --with-deps ${{ matrix.browser }}`, then `pnpm check:world --browser chromium` (plus
`pnpm check:portal`), `pnpm check:world --browser webkit`, or
`xvfb-run -a -s "-screen 0 1920x1080x24" pnpm check:world --browser firefox`. New job `lighthouse`
(`needs: validate`): stable Chrome via `browser-actions/setup-chrome@v1`, then
`node scripts/run-lighthouse.mjs --ci` (AT-74). Both run on `pull_request`, so on every push to this branch.

**`package.json`** scripts: `check:world`, `check:world:all` (C, then W, then F under `xvfb-run`),
`verify:lines`, `verify:positioning`, `verify:cards`, `verify:reading-speed`, `cards:render`
(`node scripts/render-cards.mjs`, dev only); `verify:all` appends the four new verify scripts after
`verify:launch-gates`.

## 5. Builder split: six builders, disjoint files

Every file in the repo that this release touches has exactly one owner. A builder may read anything and edit
only its own files. "New" marks files that do not exist yet.

### 5.1 RENDER (pixels: GL, shader, refinement, passes)

Files: `src/scripts/portal/gl.ts`, `src/scripts/portal/shader.ts`, `src/scripts/portal/quality.ts`,
`src/scripts/portal/palette.ts`, `src/scripts/portal/refine.ts` (new), `src/scripts/portal/passes.ts` (new).

Delivers: F5 refinement (`refine.ts`, rest target, fences, tiles, presents), F6 pass program (`passes.ts`), the
GLSL side of F1 (`uFrag0`, `uVf`), F2 and F9 (`uPlate`, `uRead`, `PLATE_DATA`, frost, series edge, read
dimming, solid mode with `uSolid`), F4 (`uSwing`), F16c (live light lip), F16d, F16e, F16f (`gl.ts`).

### 5.2 WORLD (behaviour: engine loop, camera, picking, test hooks)

Files: `src/scripts/portal/engine.ts`, `src/scripts/portal/scene.ts`, `src/scripts/portal/math.ts`,
`src/scripts/portal/boot.ts`, `src/scripts/portal/types.ts`, `src/scripts/portal/hub.ts` (new),
`src/scripts/portal/view.ts` (new).

Delivers: `?gl=` tokens and `portalProbe` (§3.1, §3.2), the chunk graph (§3.6), F1 engine side (flight,
handoff readback, fallback, Esc, return, `gl` carried to the realm URL under `force`), F2 engine side (row and
plate linking, descent, read flags, `pickPlate`), F4, the F5 driver (calls the refiner, caption, `portal:refine`,
`portal:converged`), the F6 listener, the F9 pull and fit gate, F16b, the `read` token in `boot.ts`, `heroAt`,
the view rects and `glslDefines(layout, tier, plates, accumulate, plateData)`.

### 5.3 PAGES (the gateway, the hub and the realm pages: markup and world CSS)

Files: `src/components/portal/PortalWorld.astro`, `src/components/portal/RealmPlaque.astro`,
`src/components/portal/LatestWriting.astro`, `src/components/portal/world.css`,
`src/components/portal/gateway-controls.ts`, `src/components/portal/RealmWorld.astro` (new),
`src/components/portal/realm-world.css` (new), `src/pages/index.astro`, `src/pages/writing/index.astro`,
`src/pages/projects/index.astro`, `src/pages/about.astro`, `src/pages/404.astro`, `src/lib/plates.ts` (new).

Delivers: F1 realm markup, layout and the inline handoff script; F2 rows and plate attributes; F3 `.ring-anchor`;
F6 select and `gateway-controls.ts`; F9 figure and CSS; F10 plaque inscription and `/projects/` proof line;
F11 home JSON-LD; F12 card props on `/`, `/writing/`, `/projects/`, `/about/`; F7 project article ids; F14;
F16c poster lip; F16g.

### 5.4 SHELL (every page's frame: layout, header, transitions, headers, search, subscribe)

Files: `src/layouts/BaseLayout.astro`, `src/styles/tokens.css`, `src/components/SubscribeModal.astro`,
`public/_headers`, `src/scripts/search-palette.ts` (new), `src/pages/search.json.ts` (new).

Delivers: the head VT script and VT CSS (F1, F3), `.brand-ring`, the header block-size contract (the realm
header's block size equals the gateway header's, AT-22), F7, F11 Person `description`, F15, F16a, F16h.

### 5.5 VOICE (words, machines and reading pages)

Files: `src/lib/lines.ts` (new), `src/lib/lines.data.json` (new; the ledger data, read by `lines.ts` and by
`verify-lines.mjs`), `src/lib/cards.ts` (new), `src/lib/rehype-lead-image.mjs` (new),
`src/integrations/agent-docs.mjs` (new), `astro.config.mjs`, `src/components/MermaidRenderer.astro`,
`src/pages/posts/[...slug].astro`, `public/llms.txt`, `public/agents.md`, `public/_agent/home.md`,
`public/_worker.js`, `public/social/home.jpg`, `public/social/writing.jpg`, `public/social/projects.jpg`,
`public/social/about.jpg`, `public/social/post-<slug>.jpg` (new, one per post without `image`),
`public/social/cards.json` (new), `scripts/render-cards.mjs` (new), `scripts/verify-lines.mjs` (new),
`scripts/verify-positioning.mjs` (new), `scripts/verify-cards.mjs` (new), `scripts/verify-reading-speed.mjs`
(new), `scripts/fixtures/lines-negative.json` (new).

Delivers: F8, F11 (agent docs, worker, the integration), F12, F13.

### 5.6 GATES (harness, budgets, CI, docs)

Files: `scripts/check-world.mjs` (new), `scripts/lib/harness.mjs` (new), `scripts/lib/serve-dist.mjs` (new),
`scripts/check-portal.mjs`, `scripts/verify-launch-gates.mjs`, `scripts/verify-static-output.mjs`,
`scripts/verify-agent-readiness.mjs`, `scripts/run-lighthouse.mjs`, `docs/launch-gates.md`,
`docs/portal/DESIGN.md`, `package.json`, `.github/workflows/astro-ci.yml`.

Delivers: F17, every AT in §10 that runs in a browser, §11's gate changes, DESIGN.md amendments (§2.3) and its
implementation notes, and the final budget ratchet.

### 5.7 Interfaces between builders

| From → to | Interface | Defined in |
|---|---|---|
| RENDER → WORLD | `gl.ts` (context with `{ read }`, scene pass with optional tile, present pass with `vf`, `isSoftware`), `createRefiner`, `usePass`, uniform names | §3.5, F5, F6 |
| WORLD → RENDER | `glslDefines(…)` emits `PLATES`, `PLATE_DATA`, `PLATE_SOLID` (1 at T0); WORLD sets `uSolid` from the projected pitch | §3.5, F16d |
| WORLD → PAGES, SHELL | DOM attributes it reads (`data-world-view`, `data-realm-plates`, `data-plate-data`, `data-plate`, `[data-world-handoff]`, `.realm-line`) and writes (`data-portal-departing`, `data-portal-flight`, `data-portal-held`, `data-lit`, `data-line-fits`), events, probe | §3.2, §3.3, F1, F2, F9 |
| PAGES → WORLD | `bootPortal(world, { view })` called from `RealmWorld.astro` | §3.6 |
| PAGES ↔ VOICE | VOICE's `lines.ts` imports PAGES' `plateIndex`; PAGES imports `hubLine`, `lineById`, `lineHref`, `cardFor` | F2, F8, F12 |
| SHELL ↔ PAGES | `.brand-ring` and `.ring-anchor`; BaseLayout's existing image prop for cards; header block size | F1, F3 |
| GATES ↔ all | the ATs, `?gl=` tokens, `portalProbe`, `/api/subscribe` stub | §3, §10 |

### 5.8 Build order

1. **First hour, unblocking stubs.** PAGES lands `plates.ts`. VOICE lands `lines.data.json`, `lines.ts` and a
   `cards.ts` that returns `undefined` for every path. RENDER lands the new uniforms with neutral values
   (`uPlate = (−1, 0)`, `uRead = 0`, `uSwing = 0`, `uFrag0 = 0`, `uVf` the full frame, `uSolid` as today) so the
   image is unchanged. WORLD lands token parsing and the probe skeleton. GATES lands the server, the harness and
   every AT, red where the feature is missing.
2. **Parallel work.** All six, each against the contracts. Each builder runs `pnpm verify:all` and
   `pnpm check:world --browser chromium --only <its ATs>` before handing over.
3. **Integration, in this merge order:** RENDER, WORLD, PAGES, SHELL, VOICE (cards are rendered last, from the
   final engine), GATES (budget ratchet, DESIGN.md amendments, CI).
4. **Release check:** `pnpm verify:all`, `pnpm check:portal`, `pnpm check:world:all`, the CI jobs green on the
   PR head, then AT-86 against the preview.

## 6. Copy register (every visible string this release adds)

| Where | String | Source |
|---|---|---|
| Hub line (default) | "Five days of engineering work can take a month to reach a customer." | ledger `five-days-month`, essay `the-alignment-tax` |
| Hub line caption | the essay's title | collection |
| About inscription | "You cannot protect a center you have not named." | ledger `center`, essay `leading-without-losing-yourself` |
| `/projects/` proof line | "An integration test sends 12 simultaneous requests to an empty cache. All 12 receive the object, while the fake origin records one read." | ledger `twelve-one-read`, essay `building-a-cdn-on-s3-compatible-object-storage` |
| Person JSON-LD, agent docs, worker profile, home card | `site.positioning` | `src/lib/site.ts` |
| Search, palette groups, `{n} results`, Render pass and pass names, caption suffix | §1.4 | interface words, owner Q10 |
| Realm caption on `/writing/` | essay titles; the engine's tier caption | collection; existing caption |
| 404 | today's copy | `src/pages/404.astro` |
| Cards | `site.title`, `site.positioning`, realm labels, post titles, ledger lines | `cards.json` sidecar |

No other visible string changes. In particular the kicker, lede, motto and the four plaque intros stay
byte-identical until the owner answers Q19 (AT-12).

## 7. Capture plan (after the build, from the preview)

Devices: 390x844 @3 (P) in C, W and F; 768x1024; 1440x900; 1920x1080. Themes: light and dark.

| Feature | Stills | Video |
|---|---|---|
| F1 | hub with Writing hovered; flight start, middle, end; `/writing/` first paint (handoff) beside live; phone band; About iris (C, W); Firefox arrival | hub → Writing → Back → Projects → Back → About, 1440x900, C and W; the same on a phone in W |
| F2 | column at rest; a row hovered with its plate out; a plate pointed with its row lit; archive scrolled to the bottom; hub with read plates | scrolling the archive |
| F3 | mid-morph gateway → `/writing/` and back | ring to glyph and back (C) |
| F4 | bob mid-swing | drag, release, rest |
| F5 | phone ring edge before and after (3x crops), light and dark; desktop caption N/N | refinement steps on a phone (W) |
| F6 | each pass at 1440x900 | switching passes with the keyboard |
| F7 | dialog on `/` and on a post (light, dark); filtered "aligntax" | Ctrl+K → type → Enter |
| F9, F10 | hub line with pulled plate (1440x900, 1920x1080); phone list; a size where the gate hides it; About hot; `/projects/` proof line | — |
| F12 | every card | — |
| F13 | CDN post first paint and a diagram on approach; a ledger link landing with the tint | following a hub line link into its essay |
| F14 | 404 desktop and phone, both themes | — |
| F16 | light ring on a phone; phone hub stack in solid mode; 320x568 gateway; 320 px header with text spacing | pointer parallax at the hub |

## 8. What cannot be tested here, and the nearest honest proxy

| Not testable in this container | Proxy used by the spec |
|---|---|
| Real GPU timing (phones, discrete GPUs), so frame pacing, refinement time and readback cost | software renderers (SwiftShader, llvmpipe) for structure; timings logged as INFO (AT-39); owner runs `/?gl=t1` on a real phone (Q21) |
| A real bfcache restore (Playwright disables bfcache in all three browsers) | synthetic `pageshow`/`pagehide` with `persisted: true` (AT-19, AT-38); a manual Safari and Firefox back-button check on the preview |
| Real mouse wheels and trackpads against the mandatory snap | emulated wheel deltas of 60, 300 and 900 px and PageDown (AT-2); a manual check on hardware |
| Prerender | not shipped (cut) |
| Screen readers | ARIA snapshots and axe (AT-11, AT-47, AT-61); one VoiceOver pass on the preview by hand before release |
| Real fonts on real devices | the figure reserves two lines and the fit gate measures real boxes in each engine (AT-56); WebKit and Firefox already render a taller fallback serif than Chromium here |
| LinkedIn's unfurler | card size, format, sidecar and `og:image` wiring (AT-66) |
| Cloudflare's own header handling | the local server applies `public/_headers`; AT-77 and AT-86 re-check the headers on the preview |

## 9. Determinism rules for every test

- Pixel tests pin the camera with `fixed` or `aim=` unless the pointer is the thing under test, hide DOM
  overlays when only the scene is compared, and compare screenshots taken after SETTLE, so the converged image
  is the same frame every time.
- Animations are asserted by their structure: event sequences (`portal:refine` samples), counts (at least 8
  return frames because the return is frame-paced), monotonic traces, and deadlines that the code enforces
  (the 900 ms fallback, the 4.5 s pendulum snap). Never by "finished within N ms" on a software renderer.
- Waits are for events or attributes with generous harness timeouts; a timeout is reported as the failure of
  that wait, with the last probe snapshot as evidence.
- Every network request outside the origin is aborted or stubbed (H2), so no test depends on the internet.
- Tests that scroll through the crossing disable snapping first (H5); tests of rest positions never do.
- Each AT opens a fresh browser context, so storage (reading state, handoff, `portal:vt`) never leaks between
  tests, except where an AT seeds it with an init script.

## 10. Acceptance tests

Run by `pnpm check:world --browser <b>` (browser rows), `pnpm verify:all` (N rows) or CI (AT-74, AT-85).
Every AT obeys H1 to H9 (F17). "SETTLE" means converged then 0 rAF for 2 s. "L/D" means it runs in both themes.

| AT | Feature | Matrix | Steps | Pass criteria |
|---|---|---|---|---|
| AT-0 | F17 | C W F | `/?gl=force` | `getContext('webgl2')` on a fresh canvas is non-null; otherwise every engine AT is FAIL |
| AT-1 | regression | C | `pnpm check:portal` | 20/20 PASS, with only the two expectation changes in F17 |
| AT-2 | rest positions | C W F; 1440x900 and P | fresh load of `/` and of `/?gl=force,t0`; wheel 60, 300 and 900 px, and PageDown, each from scrollY 0; wheel −300 from the hub; wheel 300 and End from the hub | 1,500 ms after the last input: scrollY is 0 or within ±1 of `#realms` top for gestures that end above the hub; `data-portal-phase` is never `crossing` at rest; below the hub, scrolling is free and End reaches the footer |
| AT-3 | console | C W F, L/D | sweep: `/`; `/?gl=force,t1` (SETTLE); `/writing/`; `/writing/?gl=force,t1` (SETTLE); `/projects/?gl=force,t1` (SETTLE); `/about/`; `/contact/`; `/no-such-page/`; the 3 Mermaid posts scrolled to the end in 600 px steps; Percy; Top 30; Search opened and closed on `/writing/` | 0 failures under H3; allowlist hits counted |
| AT-4 | F13, engine scope | C (all 21 posts), W and F (Percy, Top 30, CDN, The Alignment Tax, one series post) | init script counts `getContext('webgl'/'webgl2')`; each post plain and with `?gl=force`, scrolled to the end; then `/about/`, `/contact/`, `/tags/`, `/series/`, `/categories/`, 404 | 0 WebGL contexts and 0 requests for the boot or engine chunks (names read from `dist`) on every one of those pages |
| AT-5 | no JS | C W F | `javaScriptEnabled: false`: `/`, `/writing/`, `/projects/`, `/about/`, `/no-such-page/` | `/`: poster visible, H1, 4 realm links, `.realm-line a` href matches `^/posts/[a-z0-9-]+/#:~:text=`, `.realm-inscription` ≥ 100x30, Still image, `.gateway-pass` and `[data-search-open]` not visible; `/writing/`: poster visible, 21 `a[data-plate]`, handoff image hidden; `/projects/`: 3 projects and `.project-proof`; no horizontal scroll anywhere |
| AT-6 | reduced motion | C W F | `reducedMotion: 'reduce'`: `/?gl=force`, scroll to 0, 40% and 80% of the crossing, Enter, `writingLink.click()`; `/writing/?gl=force` scrolled to the end; Search | (amended 19 Dec 2026, DESIGN.md 4.7) `/` live with `still`, the probe's camera equal at 0 and 40% (phase `outside`) and different at 80% (phase `hub`); `/writing/` live, `still`, descent 0; the click has `defaultPrevented === false`, `data-portal-departing` never appears, it navigates; during navigations (C, W) no animation longer than 150 ms; Search opens with no animations; no plate pull |
| AT-7 | keyboard | C W F, 1440x900, `/?gl=force,t0` | skip link, Enter, Tab to Enter, Enter, SETTLE, then Tab through the hub; Enter on Writing; Ctrl/Cmd+K on `/writing/` | focus order: Writing link, `.realm-line a`, Projects, About, `.realm-inscription a` (box > 100 wide while focused), Contact; no focused element has a zero-size box; Enter on Writing sets `data-portal-departing` then reaches `/writing/`; Ctrl/Cmd+K focuses the Search input |
| AT-8 | forced colours | C, `forcedColors: 'active'` | `/?gl=force`, `/writing/?gl=force`, `/no-such-page/`, Search open | `/` static, reason `forced-colors`, 0 contexts; `.realm-world` `display: none` and 21 row links with non-zero boxes; `.void` `display: none`; active option outline solid ≥ 2 px |
| AT-9 | 400% zoom | C W F, 320x256 | `/`, `/writing/`, `/projects/`, `/about/`, Percy; Search open on `/writing/` | `scrollWidth ≤ innerWidth` on each; `/writing/` band not fixed, height 133 ± 1, every `a[data-plate]` within x ∈ [0, 320]; dialog inside the viewport, its listbox scrolls |
| AT-10 | 320 px | C W F, 320x568 and 320x640, L/D | as AT-9 | no horizontal scroll; AT-83 and AT-84 hold |
| AT-11 | both themes | C W F | every L/D test in both; `/?gl=force,t1`: toggle the theme twice, SETTLE each time; axe on `/`, `/writing/`, `/projects/`, `/about/`, Percy, 404 in both themes | the lip's hue within 12° of `--world-emissive` in both themes; axe 0 serious or critical (where axe resolves) |
| AT-12 | copy honesty | N | scan `dist/**/*.{html,txt,md,xml,json,js}` and `public/social/cards.json`; `verify:lines` | no `TODO(owner)`, `workers.dev`, `instaxiv`, `marginalia`, `isomorphism.xyz` (case-insensitive); every rendered quote equals `“` + ledger text + `”` with its `lineHref`; every card string has a source; kicker, lede, motto and plaque intros byte-identical to commit `fade80e` |
| AT-13 | budgets | N | `pnpm verify:launch-gates` | exit 0 against §11; prints each actual/budget |
| AT-14 | F1 departure | C W F; 1440x900 and P; L | A: `/?gl=force,t0,hold#realms`, SETTLE, `writingLink.click()` with a last-registered bubbling listener on `window` recording `defaultPrevented`. B: without `hold`, a binding exposed to an init-script `MutationObserver` records when `data-portal-flight` is set | A: `defaultPrevented === true` and `data-portal-departing === 'writing'` in the click's task; next frame all four `.realm` have opacity 0; `trace` has ≥ 2 strictly increasing values < 1; `flightMs ≥ 420` and `≤ 420 + maxFrameMs + 1`; `data-portal-held` set; pathname `/`. B: `data-portal-flight` is set before the request for `/writing/`; the URL carries the same `gl` value |
| AT-15 | F1 handoff | C W F; 1440x900 (column), L/D | 1: A's hold run; screenshot of `handoff.rect` as the reference. 2: new context, the engine chunk aborted on `/writing/` only (WebKit serves it from its memory cache with no request, so there WebGL2 is also refused on `/writing/`); depart from `/?gl=force,t0` | 1: `handoff.stored`, `mode === 'column'`. 2: the realm engine not live, the handoff image visible, its rect equal to the reference rect ± 1 px, screenshot vs reference mean ≤ 4, p95 ≤ 16; after a reload the image is hidden and `portal:handoff` is null |
| AT-16 | F1 live takeover | C W F, 1440x900, L | as AT-15 (2) without blocking | after `portal:firstframe` the image is hidden; after SETTLE, the view rect vs the reference: mean ≤ 3, p95 ≤ 16 |
| AT-17 | F1 transitions | C W (F: SKIP when `'CSSViewTransitionRule' in window` is false, i.e. no cross-document transitions) | init script awaits `e.viewTransition.ready` in `pagereveal` and records the types; departures to `/writing/` and `/about/`; header Writing from the gateway; "Latest" link from the gateway | `/writing/`: types ⊇ {`flight`}, not `portal`, an animation on `::view-transition-group(realm-writing)`; `/about/`: `iris-at`, `--iris-x/--iris-y` equal the hero spot ± 2 px, `::view-transition-new(root)` animation `portal-iris-at`; header link: `ring`; "Latest": `portal` |
| AT-18 | F1 Esc | C W F, 1440x900 | SETTLE at the hub; click Writing; Escape within the first 3 rAF callbacks | after 2 s pathname `/`, `departP === 0`, phase `hub`, no `data-portal-departing`, plaques opacity 1; SETTLE |
| AT-19 | F1 return | C W F, 1440x900 | flight to `/writing/` (gl carried), SETTLE, `history.back()`; separately on a `hold` page dispatch `new PageTransitionEvent('pageshow', { persisted: true })` | on `/`: `trace[0] === 1`, non-increasing to 0, ≥ 8 values strictly between 0 and 1; SETTLE; the same for the synthetic `pageshow` |
| AT-20 | F1 fallback | C | init script turns `requestAnimationFrame` into a no-op once `data-portal-departing` appears | the page still reaches `/writing/` (harness timeout 5 s) and `data-portal-flight` was never set |
| AT-21 | F1 native cases | C W F; P (C, W) | hub live: synthetic clicks with Ctrl, Meta, Shift; `auxclick` button 1; C without `force` (static); P: `page.tap()` on the Writing link while live | modified and auxiliary clicks: no `data-portal-departing`, `defaultPrevented === false` (the recording listener then cancels to stay put); static: native navigation; tap: flight starts |
| AT-22 | F1 band | P (C W F) | `/?gl=force,t0,hold#realms`, click Writing, then the engine-blocked arrival (blocked as in AT-15); compared once the image is decoded and painted (WebKit decodes the data URL off the main thread, so its first frame after load is the bare void, the band's own colour) | `handoff.mode === 'band'`; the realm engine not live; on `/writing/` the band is not fixed, its top equals `handoff.rect[1]` ± 1, height `min(0.52·innerHeight, 480)` ± 1; band vs reference mean ≤ 4, p95 ≤ 16 |
| AT-23 | F2 rows | N + C | `dist/writing/index.html`, `dist/index.html` | 21 `a[data-plate]`, unique integers 0 to 20; the newest post (`post-search.json` first) is 20; `data-realm-plates="21"`; `data-plate-data` has 21 codes, exactly 3 ≥ 4 |
| AT-24 | F2 select | C W F, 1440x900, `/writing/?gl=force,t0`, SETTLE | hover row 20, SETTLE; focus row 18, SETTLE | `plateSel === 20`, `plateAmt === 1`; column screenshot mean diff > 0.5 with ≥ 97% of changed pixels (Δ > 24) inside the column; then `plateSel === 18` |
| AT-25 | F2 plate → row | C W F | move to `plateScreen(17)`; click | the row `data-plate="17"` alone has `data-lit`; caption text equals its trimmed text; the click navigates to its href |
| AT-26 | F2 descent | C W F, 1440x900 | scroll `/writing/` to the end in 5 steps, SETTLE each | `descent` rises monotonically to 0.440 ± 0.002 m |
| AT-27 | F2 read | C W F, 1440x900, L/D | A: fresh context, `/?gl=force,t1#realms`; B: init script stores the reading-state entry for `/posts/the-alignment-tax/` in the format `reading-state.ts` writes | A: 0 requests to `/post-search.json`, `read` empty; B: exactly 1 request, `read` contains 20, > 20 px with Δ > 8 in the stack region vs A; `/writing/` in B: 0 requests, `read` contains 20 |
| AT-28 | F2 GLSL | N | GLSL strings in the built engine graph | no `uvec`, `uint`, `>>`, `<<`, `^`, single `&` or single `\|` |
| AT-29 | F3 | C W (F: glyph present, no error) | gateway (scrollY 0): header Writing; then brand from `/writing/`; reduced motion; a flight from the hub | a `::view-transition-group(portal-ring)` animation from width 2 × `--rr` ± 2 px to < 20 px, and the reverse; reduced motion: no group animation; after a flight: no `portal-ring` group |
| AT-30 | F4 drag | C W F, `/?gl=force,t0,fixed#realms`, SETTLE | press at `bobScreen()`, 6 moves of +10 px, release | while dragging: `dragging`, 0.02 < \|swing\| ≤ 0.2, cursor `grabbing`; after release max \|swing\| ≤ 0.3; at release + 5,000 ms `swing === 0`; SETTLE; pathname `/` |
| AT-31 | F4 click | C W F | press and release on the bob with < 4 px movement | `data-portal-departing === 'about'` |
| AT-32 | F4 touch | P (C, W) | touch drag across the bob | `swing === 0`, `dragging === false`, pathname `/` |
| AT-33 | F5 sharpness | P (C W F), `/?gl=force,t1`, L/D | SETTLE; screenshot at DPR 3; 12 rays across the ring's outer silhouette, each measured at its sharpest edge outside the lit lip (the steel band and the dark glow are geometry, not blur) | median 10%–90% edge width ≤ 3.0 device px (a frame at the motion scale measures 3.7 or more) |
| AT-34 | F5 canvas | C W F | `/?gl=force,t1` at 390x844 @3 and 1280x800 @2, SETTLE | canvas backing 780×1688 and 2560×1600 |
| AT-35 | F5 presents | C W F, 1440x900, `t1` and `t2` | record `portal:refine` | `sample` samples exactly [1, 2, 4, 8] and [1, 2, 4, 8, 16], then one `done`; caption matches `^(Workbench\|Eevee\|Cycles) · (\d+)/\2 samples · \d+×\d+$` |
| AT-36 | F5 interrupt | C W F, 1440x900 hub, no `fixed` | after the first `sample`, move the mouse 40 px | the next frame has `source === 'motion'`; a new `start`, then `done`; SETTLE |
| AT-37 | F5 converged wake | C W F | after `done`, dispatch 5 `scroll` events without moving | `drawCalls` and the caption unchanged |
| AT-38 | F5 memory | C W F | after `done`; then synthetic `pagehide`/`pageshow` (persisted) | `restBytes > 0` at `done`, `=== 0` at `done` + 10,500 ms (Firefox: 11,500 ms, as it fires an idle page's 10 s timer up to 0.85 s late); after `pageshow` it refines to `done` again; SETTLE |
| AT-39 | F5 pacing | C W F, P | during refinement | INFO only: rAF median, tile-frame p95 and max, present frame times, time to `done` |
| AT-40 | F6 control | C W F | `/?gl=force,t1` at 1440x900 and 390x844; reduced motion; `?gl=off`; no JS | 1440: label visible, 6 options in order; elsewhere hidden and absent from the ARIA snapshot |
| AT-41 | F6 pixels | C W F, 1440x900, `/?gl=force,t1,spp=2,fixed`, dark | each pass, SETTLE, screenshot; back to Combined | Normal: floor (128, 255, 128) ± 3, backdrop ≤ 3; Mist: backdrop ≥ 252, near floor darker than far floor, grey (channels within 2); AO: grey, open floor ≥ 230, ≥ 0.2% of pixels < 200; Emission: floor and backdrop ≤ 12, brightest lip hue within 15° of `--world-emissive`; caption suffix matches the pass; Combined after the round trip identical to before (max channel difference ≤ 1) |
| AT-42 | F6 keyboard | C W F | focus the select, ArrowDown | value `solid`, caption ends ` · Solid`; SETTLE |
| AT-43 | F6 lazy | C W F | record requests | the passes chunk is requested 0 times before the first change and exactly once after |
| AT-44 | F7 open | C W F | `/writing/`: Ctrl+K; new context with `navigator.platform` = `MacIntel`: Ctrl+K, then Meta+K | dialog open and `:modal`; focus on `role=combobox` with `aria-expanded="true"` and `aria-controls` naming a `role=listbox`; exactly one `aria-selected="true"`; Mac: Ctrl+K does nothing, Meta+K opens |
| AT-45 | F7 go | C W F | type `aligntax`; Enter; again with Ctrl+Enter (Meta on Mac) | first option "The Alignment Tax"; Enter → `/posts/the-alignment-tax/`; Ctrl+Enter opens a new page with that URL, the first stays on `/writing/` |
| AT-46 | F7 keys | C W F | ArrowDown and ArrowUp past both ends; change the filter; Esc | one active option, wrapping; the count is in an `aria-live="polite"` element inside the dialog and changes; Esc closes and focus returns to the opener |
| AT-47 | F7 axe | C W F (where axe resolves), L/D | dialog open | 0 serious or critical violations |
| AT-48 | F7 on this page | C W F | Percy post: open, `run percy`, Enter | hash `#run-percy-locally`, that heading focused, after 2 s of quiet its top ∈ [0, 120) |
| AT-49 | F7 no-JS, RM | C W F | no JS; reduced motion | button not visible; with reduced motion the open dialog has 0 animations |
| AT-50 | F7 lazy | C | `/`, wait 3 s; Control keydown; open twice | 0 palette-chunk and `/search.json` requests before input; Control: chunk only; first open: `/search.json` once; second open: no new request |
| AT-51 | F7 forced colours | C forced colours | open, ArrowDown | active option `outline-style: solid`, width ≥ 2 px |
| AT-52 | F8 ledger | N | read `src/lib/lines.data.json` | ids unique; exactly one `about` and one `projects` line; every `hub` line ≤ 72 characters; no `turning-ambiguity-fragment`; every `post` is a built route |
| AT-53 | F8 gate | N | `node scripts/verify-lines.mjs`; with the negative fixtures | exit 0, prints `N/N verified` with N the ledger length; each fixture fails with its code; the typography fixture prints the canonical form |
| AT-54 | F8 fragments | N | part of `verify-lines` | for every href the first `start…end` match over the page's visible text is exactly the sentence |
| AT-55 | F9 content | C W F, and no JS | `/` | quote = `“` + `hubLine().line.text` + `”`; link text = the essay title, href = `lineHref`; at 390x844 the figure height with and without JS equal ± 0.5 px |
| AT-56 | F9 fit gate | C W F; 960x800, 1024x768, 1024x640, 1152x648, 1280x600, 1280x720, 1280x800, 1366x768, 1440x900, 1920x1080, 2560x1440 | `/?gl=force,t0,aim=X:Y#realms` for (0,0) and the four (±1,±1); SETTLE; plaques unmoved 3 frames | where `data-line-fits` is set, at every aim: the figure meets no other plaque box (extended 21 px for leader and pin) and not `#realms-heading`, sits ≥ 11 px inside the stage, and `elementFromPoint` at the link's centre is the link; where it is not set, `display: none`. INFO: sizes showing the line |
| AT-57 | F9 pull | C W F, 1440x900, `?gl=force,t2,fixed`, plaques hidden, L/D | screenshot with the pull and with `nopull` | ≥ 1,500 px with Δ > 24; ≥ 97% within ±340 px in x of the Writing pin and below pin y − 60; SETTLE both |
| AT-58 | F9 picking | C W F, `fixed`, light | pick map on a 10 px grid over x 100–640, y 470–770 before and after the pull | ≥ 300 "tip" pixels (changed by > 24, not `writing` before); ≥ 95% pick `writing` after |
| AT-59 | F9 flow | P (C W F), 768x1024, 320x256 | `/` hub | no horizontal scroll; link ≥ 44 px tall and topmost at its centre; figure inside the Writing plaque's box |
| AT-60 | F9 contrast | C W F, 1440x900, L/D; `?gl=force,t1` (SETTLE) and `?gl=off` | quote colour made transparent, screenshot of the blockquote box | every pixel ≥ 4.5:1 against the computed quote colour |
| AT-61 | F10 About | C W F; 1440x900 and 1024x768, `?gl=force,t0` | idle; `pointerover` (mouse) on the About link; Tab from the About link | idle box ≤ 1x1 and its ARIA snapshot contains the line's first 30 characters; hot box > 100x30 with the link topmost; Tab focuses the inscription link, box > 100 wide |
| AT-62 | F10 pin | C W F; 1024x768, 1280x800, 1440x900, 1920x1080 | About hot | About's bottom-centre moves ≤ 2 px; no plaques intersect; all ≥ 11 px inside the stage |
| AT-63 | F10 flow | P (C W F) and 320x256; `?gl=off` and `?gl=force,t0` | `focus()` the link, wait 1.2 s | not tracked; inscription ≥ 100x30; link ≥ 44 px tall, fully in the viewport, topmost at its centre; no horizontal scroll |
| AT-64 | F10 projects | N + C | `/projects/` | `.project-proof p` = `“` + `twelve-one-read` text + `”`, inside the object-edge article, link = its `lineHref` |
| AT-65 | F11 | N | `node scripts/verify-positioning.mjs` | Person `description === site.positioning` on every non-stub page; no variant phrasing in `dist` (today's worker description, the llms.txt clause, the old card's phrase); `site.author.summary` only on `/about/` and `about.md`, never in JSON-LD; home JSON-LD is `ProfilePage` with a `Person` `mainEntity`; `dist/_agent/home.md` "Latest" = the 5 newest non-archived posts in order; `dist/_worker.js` imported in Node answers `/api/v1/profile` with JSON valid against `openapi.json` `PublicProfile` (ajv 8 strict) whose `description === site.positioning`; `verify:agent-readiness` passes |
| AT-66 | F12 | N | `node scripts/verify-cards.mjs` | each card JPEG 1200x630, ≤ 61,440 B; every drawn string has a resolvable source; posts without `image` point `og:image` and `twitter:image` at an existing `/social/post-<slug>.jpg`, others unchanged; the four realm cards wired; sidecar: no non-empty pick cell within one 32 px cell of the caption box, the subject in the map and never on its outer ring, worst contrast ≥ 3 (≥ 24 px text) or ≥ 4.5, `escapes === 0` |
| AT-67 | F12 (dev only) | C | `node scripts/render-cards.mjs --check` | home re-render mean diff ≤ 3 |
| AT-68 | F13 Mermaid | C W F, 1280x800 | CDN post, top visit; then each diagram scrolled into view, one at a time | at load + 2 s no SVG and no `mermaid.core` request while every diagram is more than 1.25 × innerHeight below the top; each diagram gets its SVG once in view (timeout 10 s) with today's accessible label; scrollY unchanged by renders on the top visit |
| AT-69 | F13 one render | C W F | the 3 diagram posts scrolled through; then the theme toggled | distinct render ids (`/^d?mermaid-\d{10,}-\d+$/`, `d` stripped) = diagram count; after the toggle exactly one more render per rendered diagram |
| AT-70 | F13 landing | C W F, 1280x800, L | every ledger line: inject `<a href="{lineHref}">` on `/writing/` and `element.click()`; then scroll up in 400 px steps | after 500 ms without scroll events: the sentence's first character's top ∈ [240, 480], bottom ≤ 800; on the way up, after each render the element that was first visible before it is within ± 2 px of its earlier top |
| AT-71 | F13 tint | C W F | `correction-impossible` landed vs the same post at the same scrollY without a fragment | mean RGB of the sentence's first line box differs by ≥ 8 in some channel |
| AT-72 | F13 images | N | `node scripts/verify-reading-speed.mjs` | first prose image `loading="eager"` and `fetchpriority="high"`, later ones `lazy`; every prose image has `srcset` and `sizes`, smallest candidate ≤ 840w and fewer bytes than the largest; the sum over posts of the candidate a 412 px, DPR 1.75 screen picks (smallest with w ≥ 721, else the largest) ≤ 500,000 B |

**AT-72 budget (2026-12-18).** Later prose images now carry the same `srcset` as the lead image (`laterImages: true`). On the Percy post the markup costs 2.2 KB, so its HTML budget moves from 34,000 B to 36,000 B (`verify-launch-gates.mjs`); in exchange a phone loads 728 px files instead of 1,289 to 2,400 px originals. The two animated GIFs in the dark-theme post had been shipped unresized (over sharp's pixel limit); with the limit at 10⁹ and quality 55 for GIF sources, their 728 and 1456 px WebP files are 72 to 1,075 KB, all smaller than the 1.2 and 1.3 MB GIFs.
| AT-73 | F13 transfer | C | CDN and Percy posts via the gzip server, 412x823 on emulated 4G (headless Chromium otherwise loads lazy images ~3,000 px below the fold; on 4G 1,250 px), top visit, load + 2 s | encoded bytes: CDN ≤ 40,960, Percy ≤ 61,440; no `mermaid.core` request on CDN |
| AT-74 | F13, F17 Lighthouse | stable Chrome, CI | `run-lighthouse.mjs --ci`: gzip, mobile preset, simulated throttling, 3 runs each: `/`, `/writing/`, `/projects/`, `/about/`, Percy, CDN | median performance ≥ 0.98, LCP ≤ 2,000 ms (≤ 1,200 ms on `/`, element `#gateway-heading`, or since 2 Jan 2027 `.gateway-lede`), TBT ≤ 50 ms, CLS ≤ 0.01 |
| AT-75 | F14 | C W F; 1440x900 and 390x844; L/D | `/no-such-page/` | status 404; H1 "Page not found"; today's 4 links; 0 contexts, no canvas; hiding `.void` changes > 2,000 px by > 8 inside the ring's box; forced colours (C): `.void` `display: none` |
| AT-76 | F15 | C W F | `/` and Percy; focus the email field, type, Enter; second context with the script delayed 1.5 s, focus then click Subscribe at once | 0 script requests by load + 1.5 s; one after focus; one `POST /api/subscribe`, status text non-empty, `location.search === ''`; delayed: no POST before the script, then exactly one |
| AT-77 | F16a CSP | C W F | AT-3's sweep with a `securitypolicyviolation` listener, plus a flight with handoff | `/` sends `content-security-policy` and no `content-security-policy-report-only`; 0 violations. With `--base`, the same header checks on the preview |
| AT-78 | F16b | C W F, 1440x900, `/?gl=force,t0#realms` | mouse at (0.85W, 0.5H) then (0.15W, 0.5H), SETTLE each; then (0.5W, 0.85H) and (0.5W, 0.15H) | every plaque: x(right) − x(left) ≥ +8 px and y(low) − y(high) ≥ +4 px |
| AT-79 | F16c | P (C W F), light; `?gl=force,t1` (SETTLE) and `?gl=off` | 72 rays: the most saturated lip pixel and the cyc pixel 12 device px outside the outer radius | median contrast ratio ≥ 3.0, live and poster |
| AT-80 | F16d | P (C W F), L/D | `/?gl=force,t1#realms` SETTLE; `/writing/?gl=force,t1` band | hub: `plateMode === 'solid'` and along the vertical through `plateScreen(10)` the luminance reverses ≤ 6 times over the stack, a reversal being a move of ≥ 8 levels back from the last extreme (plates make 24; WebKit's 2–4-level row jitter on the solid made 9 under a per-row sign test); `/writing/` band: `plateMode === 'plates'`. INFO: the mode at 1440x900 |
| AT-81 | F16e | F | `/` without `force` | 0 messages matching `/debug_renderer_info/i`; static, reason `software-renderer` |
| AT-82 | F16f | C W F | `/?gl=force` and `/?gl=force,read` | `getContextAttributes().preserveDrawingBuffer` is `false` and `true` |
| AT-83 | F16g | C W F, 320x568, L/D, `?gl=off` and `?gl=force,t0` | `/` | the H1's rect does not meet the ring's outer circle (poster `--rx`, `--ry`, `--rr`; live from the projection at p = 0); H1, lede and motto rects pairwise disjoint |
| AT-84 | F16h | C W F, 320x640, L/D | inject `*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}` on `/`, `/writing/`, Percy | no horizontal scroll; header links pairwise disjoint and inside the viewport; header height ≤ 1.6 × without the override |
| AT-85 | F17 CI | N | read `.github/workflows/astro-ci.yml` | `pull_request` trigger; job `browsers` with a matrix of chromium, webkit and firefox; a `playwright install --with-deps` step; `check:world` runs; Firefox under `xvfb-run`; job `lighthouse` |
| AT-86 | F17 BASE | C | `BASE=<preview> node scripts/check-world.mjs --browser chromium --only AT-3,AT-77` (after deploy; not on every PR) | no local server; other hosts still aborted except the stubbed analytics host; both ATs report |

Total: 87 acceptance tests (AT-0 to AT-86).

## 11. Budgets (final)

### 11.1 `scripts/verify-launch-gates.mjs`

Every change carries a one-line reason in a comment next to its key. Gzip is level 9.

| Key | Today (measured) | New | Reason |
|---|---|---|---|
| `sizeBudgetBytes.home` | 12,013 / 18,000 | unchanged | hub line, About inscription, pass control, plate data add about 1.3 KB |
| `sizeBudgetBytes.writing` | 28,827 / 31,000 | unchanged | realm world markup, the handoff script and `data-plate` add about 1.3 KB |
| `sizeBudgetBytes.projects` | 13,962 / 16,000 | 19,000 since 19 Dec 2026; 20,000 since 2 Jan 2027 | realm world and the proof line add about 1.4 KB; preview cards, a fourth project and the inlined poster rules about 2.9 KB more; a fifth project, Derive, about 0.9 KB |
| `sizeBudgetBytes.about`, `percy`, `topThirty`, `searchCatalog` | as today | unchanged | `srcset` adds about 300 B to a post |
| `gzipBudgetBytes.homeJsBeforeIdle` | 7,236 / 7,500 | unchanged | subscribe on intent frees about 665; the Search trigger (+232) and the pass control (+103) use it |
| `gzipBudgetBytes.portalPageChunk` | 1,460 / 1,800 | unchanged | the pass control and the `view` option fit |
| `gzipBudgetBytes.portalEngineGraph` | 13,680 / 14,336 | **21,504** | everything reachable through `import('./engine')`, lazy chunks included: refinement (about +1.4 KB), the crossing and the realm view (about +3.7 KB), plates, pull and fit gate (about +0.9 KB), pendulum, passes. It loads after idle, only where the gates pass, never on posts |
| `gzipBudgetBytes.portalEngineCore` | new | **17,472** (17,408 until 19 Dec 2026; +64 B for the phone motion pixel budget) | the engine chunk and its static imports, the part every capable visitor on `/` downloads; keeps the lazy split honest |
| `gzipBudgetBytes.homeCss` | 9,960 / 10,240 | **10,752** | hub line, About inscription, pass control and the ring-travel name scoping (≤ 120 B of it) |
| `gzipBudgetBytes.sharedCss` | 5,904 / 6,200 | unchanged | the Search button, `.brand-ring` and the header fix must fit; `::target-text` lives in the post CSS |
| `gzipBudgetBytes.realmJsBeforeIdle` | new (`/writing/` today 5,041) | **7,500** each for `/writing/` and `/projects/` | the realm boot chunk joins the page; the same ceiling as `/` |
| `gzipBudgetBytes.writingCss`, `projectsCss` | new (`/writing/` today 7,714) | **8,832** and **7,488** (8,704 and 7,424 until 19 Dec 2026; +128 B and +64 B for the rendered posters) | the realm column and band CSS |
| `gzipBudgetBytes.notFoundCss` | new | **6,912** | the void CSS (about 750 B) on the 404 only |
| `gzipBudgetBytes.searchPaletteChunk` | new | **3,584** | lazy; measured 3,327 in the prototype |
| `searchIndex` (`/search.json`) | new | **12,288 raw, 4,096 gz** | loaded on first open |
| `gzipBudgetBytes.mermaidRendererChunk` | 2,181 | **2,816** | quiet-period start, observer and anchor compensation; on the 3 diagram posts only |
| `rawBudgetBytes.headVtScript` | ≤ 200 (DESIGN 6.5) | **700** | flight, iris-at and ring types |
| `rawBudgetBytes.realmHandoffScript` | new | **400** | measured 360 in the prototype |
| `rawBudgetBytes.subscribeLoader` | new | **500** | measured 447 in the prototype |

**Ratchet.** After integration, GATES sets each new or raised budget to
`min(ceiling above, roundUp256(measured + 512))` and records the measured value beside it in
`docs/launch-gates.md`. No budget is raised beyond the table without a new owner-visible line in this spec.

### 11.2 Other gates

| Gate | Where | Rule |
|---|---|---|
| Engine scope | `verify-static-output.mjs` | boot and engine chunks are referenced by `/`, `/writing/` and `/projects/` only, and those three must reference the boot chunk |
| Speculation rules | `verify-static-output.mjs` | unchanged: only `/`, prefetch only, no prerender |
| Banned strings | `verify-static-output.mjs` | no built file contains `TODO(owner)`, `workers.dev`, `instaxiv`, `marginalia`, `isomorphism.xyz` |
| Lazy Search | `verify-static-output.mjs` | no HTML references the palette chunk statically |
| Posts zero-WebGL | `check:world` AT-4 | 0 contexts and 0 engine requests on every post |
| Reading images | `verify-reading-speed.mjs` AT-72 | as stated |
| Reading transfer | `check:world` AT-73 | CDN ≤ 40,960 B, Percy ≤ 61,440 B before scroll |
| Share cards | `verify-cards.mjs` AT-66 | ≤ 61,440 B each |
| Lighthouse | CI AT-74 | as stated |
| Rest memory | `check:world` AT-38 | rest target released 10 s after `done` |

`docs/launch-gates.md` mirrors 11.1 and 11.2 line for line, and its Portal section changes "never ship on any
page but `/`" to "ship only on `/`, `/writing/` and `/projects/`".

## 12. Cut, and why

| Cut | Why |
|---|---|
| Prerender `/` on intent; hold-to-prerender in Search | the analytics beacon's behaviour in a prerendered document is unknown; Playwright cannot observe prerender; `verify:dist` forbids prerender rules (owner Q16) |
| `verify-speed.mjs` lab estimator | a second model of Lighthouse's scoring; non-deterministic timings; real Lighthouse runs in CI instead |
| Edge-aware denoiser | measured worse at 8 spp (RMSE 0.597 vs 0.558) |
| Hub orbit drag | breaks the ±3° envelope that the plaque clamp and the line fit gate are verified against |
| Hub line rotation ("Next"), `/lines.json` | motion-free single line carries the idea; no new UI word, fetch, chunk or live region |
| `/lines/` page | needs a new page title and intro (owner Q22) |
| Ring inscription | visible quote without a visible source link; crowds the gateway's first paint; per-frame geometry writes (owner Q17) |
| The Record (career sentences) | owner-gated (Q18) |
| Hub intro rewrites | owner-gated (Q19) |
| Worker profile `lines` and the OpenAPI change | no consumer |
| A facet per project on the monolith | not prototyped (owner Q7 of the world proposal) |
| Single-key shortcuts, hover-to-preview flights, idle drift, auto-orbit | WCAG 2.1.4 and the motion rule |
| Build-time Mermaid SVG | needs a headless browser in the build (owner Q15) |

**Lean finish.** The owner cut scope to save time. These features are deferred, not built: F4 (pendulum drag), F6 (render-pass picker UI and its listener), F9 (hub line and plate pull), F10 (object inscriptions), F12 (share cards and the `fixed` token) and F14 (the 404 void). Their acceptance tests stay in `scripts/check-world.mjs` and report SKIP with the reason "deferred: lean finish (DESIGN-2 section 12)": AT-30, AT-31, AT-32, AT-40, AT-41, AT-42, AT-43, AT-55 to AT-60, AT-61 to AT-64, AT-66, AT-67 and AT-75. Inside kept tests, the sub-checks that belong to these features (the `.realm-line` and `.realm-inscription` stops in AT-7, the 404 `.void` in AT-8, `public/social/cards.json` in AT-12) report the same reason as a note. Removing an id from the list in the script re-enables its test.

## 13. Owner questions

Only the owner can answer these. Each default is what the builders build; a "no" is a one-line revert listed in
brackets.

1. **The Crossing holds a realm click for 420 ms** while the camera flies (DESIGN.md 4.5 amendment). Modified
   clicks, reduced motion and clicks before the engine is live stay native. Approve? [no: `hub.ts` never
   intercepts]
2. **WebGL on `/writing/` and `/projects/`** (DESIGN.md 6 amendment), after idle, converging then sleeping;
   posts, About, Contact, taxonomies and the 404 stay WebGL-free. Approve? [no: `RealmWorld` renders the poster
   only]
3. **Plates:** all 21 essays with the 3 archived frosted (default), or the 18 current ones as today?
4. **Read plates:** dim plates of essays read on this device, using the existing local reading state; the hub
   fetches `/post-search.json` once, only for returning readers. Keep, `/writing/` only, or drop?
5. **The hub line.** Default rule: the newest essay's ledger line of at most 72 characters, today "Five days of
   engineering work can take a month to reach a customer." (*The Alignment Tax*). Approve the rule, or name the
   line.
6. **About inscription:** "You cannot protect a center you have not named." Approve?
7. **Projects proof line:** "An integration test sends 12 simultaneous requests to an empty cache. All 12
   receive the object, while the fake origin records one read." under object-edge. Approve?
8. **Canonical positioning** for JSON-LD, agent docs, the worker profile and cards: `site.positioning`
   (default). Keep `site.author.summary` visible on `/about/`? Should any ledger line carry `positioning`
   (for example *Leading Without Losing Yourself*'s "I want teams that make reality visible early, …")?
9. **Email in the home JSON-LD:** keep (default, unchanged) or remove to match the obfuscation on `/about/` and
   `/contact/`?
10. **Interface words (§1.4):** "Search", the group names, "{n} results", "Render pass" and Blender's pass names,
    the caption's ` · W×H`. Yours, or other words? Should the Search button show at 48rem and up (default) or
    not at all?
11. **Engine budgets:** core 17 KiB, whole graph 21 KiB (from 14 KiB), loaded after idle only where the scene
    runs. Approve, or name features to drop (the largest are the crossing and realm view, about 3.7 KB, and
    refinement, about 1.4 KB)?
12. **Share cards:** dark theme (default) or light? Cards only for posts with no hero image (default)?
13. ***Leading Without Losing Yourself*** front matter uses `images:` where the template reads `image:`, so its
    link previews use the generic card. Fix it yourself (content is yours), or let it get an engine card
    (default)?
14. **Lead images:** is any post's first image deliberately not a lead image (it would become eager)?
15. **Mermaid:** render on approach (default), or fund build-time SVG rendering, which removes about 139 KB gz
    of `mermaid.core` from the three diagram posts but needs a headless browser in the build?
16. **Prerender and analytics:** is Cloudflare Web Analytics injected by the dashboard or by
    `PUBLIC_CLOUDFLARE_WEB_ANALYTICS_TOKEN`? Prerendering `/` on intent waits on this answer.
17. **Ring inscription** ("API calls start an integration. Boundaries keep it alive.", *Integrations Start Where
    API Documentation Ends*) around the gateway ring with a visible source link: want it in a later release?
18. **The Record:** may the four verbatim career sentences (Circus, GitStart; Appendix A ids `circus-four-years`,
    `circus-scope`, `hack-week`, `gitstart-teams`) appear on `/about/` and in agent docs?
19. **Hub intros:** "Turning ambiguity into reliable systems." (Projects) is not a sentence in any essay;
    "…behind that work…" (Writing) has no antecedent on the hub; "Lead distributed teams with ownership, clarity,
    and leverage over busyness." (About) is an imperative fragment. Keep, or give replacement words?
20. **Role, employer, outcomes:** nothing is stated or inferred. If you want any, give the exact words (and for a
    number: what changed, how it was measured, when, and a public source).
21. **Real device check:** run `/?gl=t1` on your phone once after the build (the nearest honest proxy for
    real-GPU refinement timing, which cannot be measured here).
22. **A `/lines/` page** listing every verified sentence by essay: want it? It needs a title and a one-line intro
    in your words.
23. **The 404 void** and **the draggable pendulum:** keep both (default)?

## Appendix A. Seed ledger (`src/lib/lines.data.json`)

Copied verbatim from the voice prototype's candidates, which its gate verified against the built article text
(55 of 56; the 56th, `turning-ambiguity-fragment`, is the current Projects intro and is not a sentence in any
essay, so it is excluded). `post` is the route slug, which can differ from the content folder name (for example
`integration-systems-trusting-data`). "Hub" marks lines of at most 72 characters, which get `uses: ['hub']` by
default unless they carry `about` or `projects`. VOICE copies this table into JSON; `verify-lines.mjs` is the
judge, not this table.

| id | post | chars | default uses | text |
|---|---|---|---|---|
| `boundaries-keep-it-alive` | `integrations-start-where-api-documentation-ends` | 57 | hub | API calls start an integration. Boundaries keep it alive. |
| `own-the-boundary` | `integrations-start-where-api-documentation-ends` | 127 |  | SDK documentation tells you how to call a provider. It rarely tells you how to own the boundary between your system and theirs. |
| `wrapper-adapter` | `integrations-start-where-api-documentation-ends` | 56 | hub | A wrapper forwards calls. An adapter translates meaning. |
| `provider-acceptance` | `integrations-start-where-api-documentation-ends` | 70 | hub | Provider acceptance should not automatically mean product correctness. |
| `museum` | `integrations-start-where-api-documentation-ends` | 101 |  | Without that separation, your internal code slowly becomes a museum of provider-specific assumptions. |
| `correction-impossible` | `external-systems-lie` | 88 |  | The provider considered this “correction” harmless; our system considered it impossible. |
| `documentation-reality` | `external-systems-lie` | 43 | hub | Documentation had not changed. Reality had. |
| `junior-mature` | `external-systems-lie` | 59 | hub | Junior systems trust responses. Mature systems verify them. |
| `arrival-order` | `integration-systems-trusting-data` | 107 |  | If your rule says the newest timestamp wins, your system is quietly letting arrival order define authority. |
| `direction-authority` | `integration-systems-trusting-data` | 64 | hub | Direction belongs to transport. Authority belongs to the domain. |
| `event-store` | `integration-systems-trusting-data` | 55 | hub | Without this history, engineers become the event store. |
| `hope-does-not-scale` | `integration-systems-trusting-data` | 47 | hub | Hope does not scale as an integration strategy. |
| `provider-capture` | `building-integration-systems-that-survive-reality` | 103 |  | Premature abstraction is expensive, but provider capture is worse because it hides inside working code. |
| `idempotency` | `building-integration-systems-that-survive-reality` | 106 |  | Idempotency is the difference between retry as a recovery strategy and retry as a source of new incidents. |
| `archaeology` | `building-integration-systems-that-survive-reality` | 46 | hub | Otherwise, every incident becomes archaeology. |
| `ahead-of-evidence` | `building-integration-systems-that-survive-reality` | 48 | hub | Invest ahead of pain, but not ahead of evidence. |
| `twelve-one-read` | `building-a-cdn-on-s3-compatible-object-storage` | 136 | projects | An integration test sends 12 simultaneous requests to an empty cache. All 12 receive the object, while the fake origin records one read. |
| `edge-owns-no-state` | `building-a-cdn-on-s3-compatible-object-storage` | 31 | hub | The edge owns no durable state. |
| `lose-trust` | `you-will-be-fired` | 93 |  | I have seen teams miss dates for technical reasons, but lose trust for communication reasons. |
| `lazy-answer` | `you-will-be-fired` | 53 | hub | Lead in a way that makes replacing you a lazy answer. |
| `knowable` | `you-will-be-fired` | 24 | hub | Did we make it knowable? |
| `weather-vane` | `you-will-be-fired` | 54 | hub | A manager without a philosophy becomes a weather vane. |
| `manually-operated` | `you-will-be-fired` | 128 |  | If delivery depends on your constant intervention, you do not have a high-performing team. You have a manually operated machine. |
| `standards-care` | `you-will-be-fired` | 64 | hub | Standards are one of the forms care takes when the work matters. |
| `philosophy-reflex` | `you-will-be-fired` | 56 | hub | If your philosophy is unclear, your reflex will be fear. |
| `i-build-teams` | `you-will-be-fired` | 199 |  | “I build teams that make reality visible early, convert pressure into explicit tradeoffs, protect technical standards where they affect future speed, and grow people through ownership with feedback.” |
| `center` | `leading-without-losing-yourself` | 47 | about | You cannot protect a center you have not named. |
| `i-want-teams` | `leading-without-losing-yourself` | 208 |  | I want teams that make reality visible early, convert pressure into explicit tradeoffs, protect technical standards where they affect future speed, and grow people through real ownership with honest feedback. |
| `range-center` | `leading-without-losing-yourself` | 60 | hub | Range matters, but range without center becomes performance. |
| `altitude-integrity` | `leading-without-losing-yourself` | 61 | hub | While they can adjust altitude, they do not adjust integrity. |
| `empowerment-neglect` | `leading-without-losing-yourself` | 45 | hub | But empowerment without standards is neglect. |
| `principles-stable` | `leading-without-losing-yourself` | 52 | hub | Your principles stay stable. Your execution evolves. |
| `wide-input` | `the-alignment-tax` | 71 | hub | Whatever label you use, the rule is the same: wide input, single owner. |
| `elapsed-time` | `the-alignment-tax` | 79 |  | Engineering teams are good at tracking effort and bad at tracking elapsed time. |
| `inherited-veto` | `the-alignment-tax` | 129 |  | An approver should exist because they own a specific risk, not because they got added to a doc early and slowly inherited a veto. |
| `five-days-month` | `the-alignment-tax` | 67 | hub | Five days of engineering work can take a month to reach a customer. |
| `veto-thin` | `the-alignment-tax` | 131 |  | If every next decision still needs another round of alignment, the organization has spread veto power so thin that nobody can move. |
| `faster-consequences` | `engineering-management-is-being-rewritten-by-ai` | 116 |  | A team with poor judgment does not become excellent because it gets AI. It becomes faster at producing consequences. |
| `global-correctness` | `engineering-management-is-being-rewritten-by-ai` | 78 |  | AI makes local output easier, but global correctness still has to be designed. |
| `weak-judgment` | `ai-in-the-hands-of-professionals` | 54 | hub | Weak judgment amplified by AI creates larger mistakes. |
| `learning-safest-bet` | `my-ai-thesis` | 99 |  | History has rewarded neither skeptics nor evangelists consistently. Learning remains my safest bet. |
| `speculative-layer` | `my-ai-thesis` | 68 | hub | The speculative layer collapsed. The underlying capability remained. |
| `three-days-three-teams` | `tech-debt-is-usually-a-consequence-of-success` | 70 | hub | A feature that once required three days suddenly requires three teams. |
| `forget-they-borrowed` | `tech-debt-is-usually-a-consequence-of-success` | 65 | hub | The problem appears when organizations forget that they borrowed. |
| `borrowed-strategically` | `tech-debt-is-usually-a-consequence-of-success` | 70 | hub | The first borrowed strategically. The second stopped paying attention. |
| `harder-decision` | `a-different-way-to-hire-founding-engineers` | 76 |  | Sometimes the hiring process is making an already difficult decision harder. |
| `circus-four-years` | `a-different-way-to-hire-founding-engineers` | 147 |  | At Circus, I came in from Hong Kong expecting to work on notification infrastructure for about a month, and ended up staying for almost four years. |
| `circus-scope` | `a-different-way-to-hire-founding-engineers` | 167 |  | I worked across payroll, payments, timesheets and other systems used by film and television productions in Canada, and over time I took on more engineering leadership. |
| `hack-week` | `a-different-way-to-hire-founding-engineers` | 81 |  | At GitStart, we used a different approach for some hires. We called it Hack Week. |
| `gitstart-teams` | `top-30-things-i-learnt-at-gitstart` | 77 |  | I’ve bootstrapped distributed Engineering teams and managed developer growth. |
| `underdogs` | `top-30-things-i-learnt-at-gitstart` | 82 |  | Underdogs are not cheap labor. They’re talents without opportunities and exposure. |
| `style-waste` | `code-review-is-great-but` | 63 | hub | The argument about style during code review is a waste of time. |
| `traded-learning` | `how-classroom-education-almost-ruined-my-learning` | 57 | hub | The truth is that I traded my learning for certification. |
| `education-life` | `ive-got-no-problem-with-education` | 77 |  | Education is life; learning is a skill; school is meant to serve the process. |
| `attention-why` | `the-effective-learner-an-introductory-approach` | 125 |  | People don’t learn just because they did something. People learn because they gave attention to why it worked or didn’t work. |

55 lines.
