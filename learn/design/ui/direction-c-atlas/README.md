# Direction C: The Atlas

## Concept

The field of AI is a territory, and the school is its survey. Every lesson is a **place** with
a fixed position. Every track is a **region** with a border. The spine is the **main road**, red
with a dark casing, as on a Swiss topographic sheet. Contour lines are prerequisite depth:
the further a place is from `start.method`, the higher it stands.

What you have learned is **charted territory**: a green wash laid over the region. The wash
fades where you stop reviewing, and one review brings it back.

The home screen is the map. Lessons are reading rooms you enter from it. The questions in a
lesson are the route through that room: you walk them in order, a wrong answer takes you on a
short detour, and the idea is stated only when you arrive. The pleasure is the one you get
from a well-drawn map and from watching your own map fill in. It needs no points, streaks or
confetti.

Lineage:
- Eduard Imhof's relief and contour work, and Swiss national map sheets;
- Beck's and Vignelli's transit diagrams, for roads that read as a system;
- John Ogilby's 1675 road strips, for the spine drawn as one road;
- Observable and Bret Victor, for labs that answer a question you have just asked.

## Name

| Option | Why |
| --- | --- |
| **Charted** (recommended) | One word, a verb you can use about yourself: "I have charted Transformers". It names the main mechanic, the map filling in, and implies the honest opposite, uncharted. It has no hype in it and no version number. It works as a wordmark, a URL and a sentence. |
| Fieldwork | Learning by going out and measuring. It is warm and modest, and "the field of AI" makes a pun that works without being cute. It is weaker as a product noun ("open Fieldwork") and says less about the map. |
| Survey | The act of mapping, and a survey course. It is clear, but it is generic, it collides with questionnaire tools, and "survey course" suggests shallow. |

**On "Zero to Frontier".** It is accurate and it states the promise, so keep it as the
descriptor: *Charted: AI from zero to the frontier*. As the name it has two problems:
- "Zero to X" is a stock construction that many bootcamps and courses already use;
- "frontier" dates quickly, because the frontier of 2026 is a chapter by 2028.

A map handles that change naturally: the Uncharted corner simply shrinks.

## Principles

1. **The map is the interface, not an illustration.** Positions are stable, so the learner
   builds a spatial memory of the field. Every screen states where you are on the map:
   - the locator strip on lessons;
   - the inset on Today;
   - "This card refreshes" in Review;
   - the region inset on Track.
2. **Colour means one thing each.** The terrain is ink and sepia. Viridian is what you know.
   Ochre is what needs you. Vermilion is the spine. Cobalt is focus and routes. Nothing is
   coloured for decoration.
3. **Questions are roads.** Each Socratic question is a waypoint on a line down the lesson's
   gutter.
   - A right answer keeps the line solid green.
   - A wrong answer bends it into a dashed ochre detour that rejoins the road.
   - "Show me" leaves the line dotted.
   - The rail and the map record all three.
4. **Commit, then see.** No answer, explanation or lab result is visible before you commit or
   press "Show me". The fold is literal: the rest of the lesson is not rendered yet.
5. **Earned motion only.** The map moves when you ask it to. The wash refilling after a review
   is the one celebratory motion in the product.
6. **Reading comes first.** The lesson column is 42rem of Source Serif at 19px with a
   1.6 line height. The map never intrudes on the measure.
7. **Proof, not adjectives.** The landing page shows the map, a real question with its
   follow-up, and a lab.
8. **Honest decay.** Fading is drawn plainly, and nothing is ever taken away. A faded place
   keeps its symbol.

## Type

| Role | Face | Size / line height | Notes |
| --- | --- | --- | --- |
| Reading | Source Serif 4 variable (opsz 8–60, wght 200–900) | 19 / 1.6 (17 on phones) | `font-optical-sizing: auto`, so headings get the display cut. |
| Question text | Source Serif 4, weight 560 | 20 / 1.5 | Heavier than prose, so the route through the page is visible when you skim it. |
| Headings | Source Serif 4, weight 600 | h1 44–56, h2 28, display 44→72 (`clamp`) | Tracking −0.015em on large sizes. |
| Interface | Archivo variable (wdth 62–125, wght 100–900) | 15 / 1.4; small 14, extra small 12, micro 11 | Caps at 104% width with +0.12em tracking; region names at 110% width with +0.16em. |
| Code, numbers | JetBrains Mono variable | 14 / 1.55 in blocks; 0.92em inline | Tabular numbers everywhere a number changes. |
| Math | KaTeX 0.19 at 1.08em | Display equations numbered at the right margin; on phones the number drops below. | Rendered to HTML at build, with MathML for screen readers. |

Two scales:
- The **UI scale** is a minor third on 16px: 11, 12, 14, 15, 17, 22, 28, 44.
- The **reading scale** steps off 19px.

Only the latin subsets ship (380 KB for four variable files). Arrows and similar glyphs are
drawn as SVG icons, because the subsets omit U+2190–21FF.

**Math in text.** Inline math sits at body size with no box. Display math gets its own line
with 6px above and 20px below, and wide equations scroll inside their own box rather than
widening the page. Every display equation is preceded by a sentence that says what it
computes.

**Code in text.** Code fragments are inline mono on `paper-2` with no border. Code blocks carry
a header (file name, language, Copy) and a `code-bg` well. Syntax colour is restrained:
- keywords are bold, not coloured;
- strings are ochre;
- numbers are viridian;
- comments are ink-3 italic.

**Map labelling.**
- Place labels: Archivo at 11px and 84% width, weight 520, with a 3px paper-coloured halo
  drawn with `paint-order: stroke`.
- Locked places use ink-3 at weight 420.
- Region names: spaced caps in sepia beside a route shield.
- Contour index labels: italic serif in sepia, set along the line every 5 levels.
- The grid frame: A–N by 1–10, so a place has a reference such as "grid H3".
- A collision check runs at build and must report zero overlaps.

## Colour

Light is "Paper". Dark is "Night chart": not an inversion, but its own warm near-black, with
the know, due and spine hues raised in lightness until they hold the same contrast.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `paper` | #F4F0E6 | #161512 | page, map paper |
| `paper-2` | #EBE5D6 | #1F1D19 | wells, code, inactive |
| `paper-3` | #E1D9C6 | #2A2722 | pressed, bars |
| `card` | #FAF8F2 | #1C1A17 | sheets laid on the paper |
| `ink` | #1C1A16 | #ECE6D8 | text, primary buttons, open places |
| `ink-2` | #48433A | #C2BAA8 | secondary text |
| `ink-3` | #686152 | #9C9483 | meta, captions |
| `rule` | #D8CFBC | #34302A | decorative hairlines |
| `rule-strong` | #8C826E | #716A5C | input and control borders |
| `sepia` | #7A6244 | #B49B76 | terrain text: region names, contour labels, caps headings |
| `spine` | #B43A26 | #EE7458 | the spine as text |
| `know` | #1E6B50 | #5FC49C | mastered, correct, charted |
| `due` | #8F4E0A | #E3A651 | fading, wrong, needs you |
| `focus` | #1F4FC2 | #8DB0FF | focus ring, routes, selection |
| `know-tint` / `due-tint` | #DCE9DF / #F3E2C6 | #1C2E26 / #33271A | feedback backgrounds |
| `chart-know` / `chart-due` | #1A7D59 / #A0560C | #3FA57F / #C4842F | chart series (two-series palette) |

WCAG 2.2 contrast ratios, computed from the token values (`tools/contrast2.mjs` in scratch). Text pairs must reach 4.5:1 and non-text marks 3:1.

| Pair | Light | Dark |
| --- | --- | --- |
| `ink` on `paper` · `card` · `paper-2` | 15.27 · 16.36 · 13.83 | 14.67 · 13.95 · 13.52 |
| `ink-2` on `paper` · `card` · `paper-2` | 8.63 · 9.24 · 7.81 | 9.46 · 9.00 · 8.72 |
| `ink-3` on `paper` · `card` · `paper-2` | 5.40 · 5.78 · 4.89 | 6.07 · 5.77 · 5.59 |
| `sepia` on `paper` · `card` · `paper-2` | 5.04 · 5.41 · 4.57 | 6.86 · 6.52 · 6.32 |
| `spine` on `paper` · `card` · `paper-2` | 5.16 · 5.53 · 4.68 | 6.33 · 6.01 · 5.83 |
| `know` on `paper` · `card` · `paper-2` | 5.64 · 6.04 · 5.10 | 8.58 · 8.15 · 7.90 |
| `due` on `paper` · `card` · `paper-2` | 5.66 · 6.06 · 5.12 | 8.56 · 8.14 · 7.88 |
| `focus` on `paper` · `card` · `paper-2` | 6.24 · 6.69 · 5.65 | 8.51 · 8.09 · 7.84 |
| `know` on `know-tint` | 5.12 | 6.72 |
| `due` on `due-tint` | 5.06 | 6.81 |
| `ink` on `due-tint` · `know-tint` | 13.65 · 13.87 | 11.67 · 11.50 |
| `paper` on `ink` (primary button) | 15.27 | 14.67 |
| `paper` on `know` (green button) | 5.64 | 8.58 |
| `code-str` · `code-num` · `code-com` · `code-fn` on `code-bg` | 5.12 · 5.10 · 4.89 · 8.82 | 7.88 · 7.90 · 5.59 · 8.77 |
| `rule-strong` on `paper` (control borders, non-text) | 3.33 | 3.41 |
| `map-spine` on `paper` (non-text) | 4.30 | 5.44 |
| `map-due-ring` on `paper` (non-text) | 3.43 | 8.56 |
| `map-node-locked` on `paper` (non-text, also dashed) | 3.45 | 3.31 |
| `map-route` on `paper` (non-text) | 6.24 | 8.51 |
| `chart-know` · `chart-due` on `paper` (non-text) | 4.48 · 4.82 | 6.00 · 5.82 |

Contour lines (`map-contour`, `map-contour-index`) are decorative terrain at about 2:1 and
carry no information that is not also in text: depth appears in the place card and in the
profile. The chart pair was run through the dataviz validator in both modes:
- normal-vision ΔE 18;
- colour-blind ΔE 8.7 in light and 9.7 in dark;
- the "without reviews" series is always dashed as well.

## Map palette

**Regions.**
- Regions are not coloured. A region is a dotted border in `map-region`, a spaced caps name
  and a route shield (ST, M, C, ML, DL, TF, LLM, ENG, EV, GEN, MM, RL, SYS, SAF, RES, CAR).
- Sixteen hues would be unreadable, and colour is reserved for state.
- A region's border turns solid when its boss exam is passed.

**Places (mastery states).** The same symbol is used on the map, in lists and in glyphs.

| State | Symbol |
| --- | --- |
| Locked (needs earlier places) | small dashed ring, `map-node-locked`, label in ink-3 |
| Open to you | ink ring on paper |
| In progress | ring, half filled viridian |
| Learned, check pending | viridian ring with a dot; wash drawn as a hatch until the 3-day check |
| Mastered or placed out | filled viridian disc |
| Fading (review due) | filled disc with an ochre ring outside it |
| Boss exam | trig-point triangle with a dot; filled once passed |
| Build (capstone) | square; filled once accepted |
| You are here | reticle: an ink ring with four ticks |
| Selected | cobalt ring |

**The wash and decay.**
- What you know is a blurred viridian band behind each charted place, clipped to its region.
- Its opacity follows recall *R*, using R(t) = (1 + t / 9S)^−1:

| Recall *R* | Light opacity | Dark opacity |
| --- | --- | --- |
| ≥ 0.90 | 0.44 | 0.40 |
| 0.84–0.90 | 0.30 | 0.27 |
| 0.70–0.84 | 0.18 | 0.16 |
| < 0.70 | 0.08 | 0.07 |

- Below 0.90 the place also gets the ochre ring.
- Decay is never shown as loss: the symbol stays filled, and only the wash thins.
- Progress shows the same map today, in 7, in 30 and in 90 days without reviews.

**Roads.**
- **The spine:** vermilion 2.6px on a 4.6px dark casing.
- **The elite path:** 1.1px `map-road`.
- **Electives:** dashed 1px.
- **Prerequisites** are not drawn as roads, because that is spaghetti. They appear only for
  the selected place: dashed cobalt for what it needs, ink for what it opens.
- **A route to a chosen place:** a 15px cobalt halo at 22% opacity under the roads.
- **Milestone shields** mark the spine at 25, 50, 75 and 100 hours, and "Job-ready · 127 h"
  at its end.
- **Uncharted:** the south-east corner is hatched, with the note "Places are surveyed as the
  research settles".

## Space and grid

- **4px base:** 2, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (`--s-1` to `--s9`).
- **Lesson grid at 1440:**
  - a 232px rail;
  - a 40px gap;
  - a lane of `56px gutter + 42rem` text;
  - a 48px gap;
  - a 264px margin column for notes and the tutor.
  - The 56px gutter carries the route line and the waypoints.
- **App pages:** a 1344px maximum, with 64px page padding.
  - Today, Review and Track: main column plus a 340–456px side column.
  - Progress: 1.6 : 1.
- **Map page:** a 352px side panel plus the canvas, at full viewport height (at least 908px).
  The map sheet is 1120 × 850 world units with a 26-unit collar for the grid ruler.
- **Radii:** 2, 4 and 8. Paper has square corners; only pills and the phone sheet round off.

## Motion

| Token | Duration | Used for |
| --- | --- | --- |
| `d-press` | 80ms | button press (1px drop) |
| `d-quick` | 140ms | hover, toggles |
| `d-base` | 220ms | panels, tooltips, sheet snap |
| `d-reveal` | 320ms | the reveal after commit: it unfolds downward, opacity 0→1 with a 12px rise; the next waypoint draws its line segment |
| `d-wash` | 640ms | a place regaining its wash after a review: the only celebratory motion |
| `d-camera` | 480ms (base) | map fly-to |

Easing:
- **Out** `cubic-bezier(.2,0,0,1)` for things arriving.
- **In** `(.4,0,1,1)` for things leaving.
- **In-out** `(.45,0,.2,1)` for the camera.

**Map zoom and pan.**
- Fly-to follows van Wijk and Nuij's smooth zoom: zoom out, pan, zoom in.
- Duration is 480ms plus 120ms per doubling of distance, capped at 1100ms.
- Wheel and pinch zoom are direct, with no inertia past the gesture.
- Labels fade in and out by zoom band rather than scaling.
- The selected place never moves under the pointer.

**What never moves:**
- the reading text;
- the positions of places (authored, so spatial memory holds);
- numbers changing in place, which swap instead of counting up;
- anything on its own schedule: there are no ambient or idle animations.

**Reduced motion.** `prefers-reduced-motion` sets every duration to 0. Fly-to becomes a cut
with a 1-frame outline flash on the destination, and the wash change is instant.

## Iconography and map symbols

- **Interface icons:** a 20px grid with a 1.5px square-capped stroke and mitred joins, in the
  same weight as the map's roads.
- **The set:** today, map, review, progress, search, settings, theme, play, pause, step, back,
  reset, expand, check, cross, flag, clock, arrows, tutor, layers, plus, minus, locate, list,
  route, copy, key, book, eye, send, close and github. All live in one inline sprite.
- **No pictorial icons.** The map symbols (disc, ring, reticle, trig point, square, shield) are
  the product's iconography, and they appear wherever a state appears:
  - in glyphs before list items;
  - in the rail;
  - in the session route;
  - in the exam navigator.
- **Route shields:** 1.5px ink outline, Archivo bold at 92% width. They are how a track is
  named in compact space.

## The Socratic route (the signature)

The lesson's questions are drawn as a route down the left gutter of the reading column, the
same line the rail and the map use. You walk it:

| State | Drawing |
| --- | --- |
| Open question (ahead) | ink waypoint ring; the line above is solid ink and stops at the fold |
| Committed, right | filled viridian waypoint; the line continues solid green |
| Committed, wrong | ochre ring waypoint; a dashed ochre loop leaves the road, carrying a small filled waypoint "1a" (the follow-up question), and rejoins it |
| Follow-up question | ochre-tinted panel; you answer it too (a sentence or a choice) |
| Shown ("Show me") | dotted waypoint; the line below it is dotted; the note "Recorded: this step comes back in review on Saturday" |
| The reveal | "Stated plainly" sheet with a viridian left rule; appears only after the commit |
| The fold | below the open question, nothing is rendered: a dashed rule, "The rest of this lesson opens as you answer", and the remaining waypoints listed by title only |
| Lab prediction | the lab opens with its controls disabled under a question panel ("Which pair merges first in this text?"); after the commit, the record reads "You predicted l o · Then you counted e s" |

**The commit control.**
- It is one primary button that names the choice ("Commit answer A").
- "Show me" is a quiet button next to it, with "recorded, costs nothing" in small type.
- The keyboard path is A–D, then Enter.
- A commit is timestamped ("Committed at 09:41") so the learner can see the order of their
  own reasoning.

**The tutor** is optional and off until the learner adds a key.
- **On desktop**, it sits in the margin column beside the step it was opened from, sticky while
  the step is in view. A closed state shows a dashed card: "Turn on the tutor".
- **On phones**, it is a floating "Ask the tutor" button that opens a bottom sheet over the
  lesson.
- **Grounding:** every exchange is headed "Grounded in: Q1–Q3 · Lab 1 · §1".
- **Questions back:** the tutor answers questions with questions. In the mockup it is asked
  "Why not use a bigger word list?" and replies "How many parameters is a million rows?…".
- **The guard:** a refusal line holds back help on anything ahead ("Q5 is still ahead of you.
  I will discuss it after you commit an answer.").
- **Its own key:** a footer states that it uses the learner's own API key.

## Component inventory

| Component | States |
| --- | --- |
| App bar | default; current section (`aria-current`, ink underline); review count badge; on phones, collapsed to wordmark and icons |
| Tab bar (phones) | 4 items; current; review count dot |
| Button | primary (ink), secondary (outline), quiet, green (know); sm, md, lg; hover, pressed (1px drop), focus ring, disabled (42%) |
| Route shield | sm, lg, xl |
| State glyph | mastered, placed, learned, in progress, open, locked, fading |
| Map: field | plan; relief (2.5D); list; with focus (others dimmed to 30%); with route halo; with prerequisites of the selection; wash by day offset |
| Map: place card | selected place; route from you; fading note on the route; neighbourhood schematic |
| Map: legend / cartouche | open, collapsed |
| Zoom crumb | Field › Region › Place |
| Locator strip (lesson) | stops of the region with "here"; status ("Read · 6 of 6 questions · practice 3 of 5"); Tutor toggle |
| Lesson rail | per-question route state (right, detour, shown, ahead, open) plus the cropped map inset |
| Waypoint | open, right, detour, follow-up, shown, ahead, here |
| Choice | idle, hover, picked, wrong pick (ochre ring), answer (viridian), dimmed after commit, tag ("your answer", "the answer, after 1a") |
| Numeric field | empty (dashed), typed (2px ink, caret), right (viridian tint), committed |
| Short-text answer | empty with placeholder, "You wrote" (committed), right |
| Commit bar | commit (names the choice), Show me, key hint, committed timestamp |
| Detour (follow-up) | open, answered |
| Reveal ("Stated plainly") | hidden before commit, shown |
| Fold | the lesson unopened beyond the current question |
| Margin note | heading in caps, serif body; inline after its step on narrow screens |
| Tutor | closed (dashed card), open with grounding, guard, input, own-key footer; sheet on phones |
| Lab | predict lock (controls disabled under the question); running; revealed (prediction against count); full screen with side panel and keyboard map |
| Practice item | todo, right, wrong with a misconception panel naming the error, returning in review |
| Review card (in lesson) | kind (why, what if, predict), first due date |
| Review card (session) | question; answer field; committed; revealed; grading (4 buttons with intervals, suggested grade outlined); next card shown in its pre-commit state |
| Session route | done (green), missed (ochre with dot), current (ink), ahead, re-queued (dashed) |
| Plan (Today) | waypoint steps with a reticle for the lesson in progress; the natural end bar |
| Strip map | stages with hours, charted band, exams, builds, milestones, you |
| Track profile | stations by study time and depth, here, boss exam summit, build |
| Exam navigator | answered, flagged, current, not yet; grouped by objective |
| Charts | forecast (two series, end-labelled, table view), calibration (dot size = n, diagonal) |

## Labs, checks, practice, review and progress

- **Labs** are framed in 1.5px ink, so they read as instruments on the paper. A lab has four
  parts:
  - a bar: id, name, Full screen and Reset;
  - a record: what you predicted, and then what you counted;
  - a body: the live view on the left and the table and chart on the right;
  - a control strip: step back, step, play, a scrubber with the count, and the keyboard keys.
  - Under the frame, a "What to notice" caption states the insight.
  - Before the first commit, the body is visible but the controls are disabled. The prediction
    panel overlays the right half, and the merge table reads "Merges appear once you commit a
    prediction."
- **Inline checks** are the Socratic steps above. There is no separate quiz widget, so the
  question is the paragraph.
- **Practice** comes at the end of the lesson as numbered items with a kind label: Predict the
  output, Numeric, Choose and explain, Find the bug, Estimate. Each item gets:
  - its objective number;
  - a verdict in text and glyph;
  - for wrong answers, an ochre "Misconception: the vocabulary is a dictionary" panel that
    explains the error and says when it returns.
- **Review cards** join the queue in a two-column grid with a kind label (Why, What if,
  Predict) and their first due date.
  - In a session the card is a sheet. You answer and commit, then the "Stated plainly" reveal
    appears.
  - Why cards are self-graded. Each of the four grade buttons shows its next interval
    (10 min, 4 days, 23 days, 51 days).
  - Numeric cards grade themselves.
  - A side panel shows the place on the map, with recall now against recall after the grade.
- **Progress** is the map, not points. It shows:
  - four small multiples ("if you stopped reviewing today");
  - a 90-day forecast with and without reviews;
  - a calibration plot ("is the scheduler right about you?");
  - the regions table;
  - where you miss most, with practice links;
  - the spine strip.

## The map at three zooms, and in 3D

1. **Field (zoom 1):** the whole sheet, 101 places in 16 regions, at 1:1 on a 1440 screen.
2. **Region (zoom 2):** the track page.
   - A cropped region inset, with only that region labelled.
   - A **route profile** (after cycling stage profiles): x is study time, y is depth, and the
     line climbs to the boss exam's trig point and the build.
   - An itinerary in which each place shows the question it opens with.
3. **Neighbourhood (zoom 3):** a schematic of what the place needs on the left, the place in
   the centre and what it opens on the right, with the spine in vermilion. It appears in the
   map's side panel and at the end of each lesson.

**Relief (2.5D)** is the "Relief" view of the map and the landing hero.
- Oblique ridgelines are drawn back to front and filled with paper for occlusion.
- Knowledge is drawn as viridian runs along the ridgelines.
- The spine and places are pinned to the surface.
- It is pure SVG and the same heightfield as the contours.

**3D** is the "Drag to turn the relief" control.
- It loads three.js only on request, through a dynamic `import()` behind the button. It is
  never on the critical path and never on phones by default.
- It builds a mesh from the same heightfield, with places as pins.
- Keyboard: arrows orbit, +/− zoom, Escape returns to the plan.
- It respects reduced motion: no auto-rotation, and it opens straight in its final pose.

**The 2D plan is the default and the fallback.**

**Keyboard and screen readers.**
- The map is one focusable region.
- Tab moves to the selected place; arrow keys walk along roads to the neighbouring place in
  that direction.
- `Enter` opens the place card and `/` searches.
- `L` toggles the **List** view, an accessible table of every place with region, state,
  recall, time and needs. Screen readers get it first.
- Each SVG has a `title`/`desc` stating what it shows.

**How the map is made.** All of these are pure functions and run at build.
- Positions are authored per lesson (`map: { x, y }`).
- Depth is the longest prerequisite chain from `start.method`.
- Height is 0.45 × depth plus 0.55 × the track's median depth.
- The heightfield uses Shepard-Gaussian interpolation, and contours come from marching
  squares with Chaikin smoothing and Douglas–Peucker simplification.
- Regions are a Voronoi-like field from each track's places and labels.
- The checks at build: no label collisions, every region contiguous, every lesson reachable.

## Responsive: 375 to 2560

| Width | Behaviour |
| --- | --- |
| ≥ 1680 | The reading lane does not widen; the margin column grows to 320px, the map side panel to 400px. The map gains detail rather than size: at 2560 the field shows every place label and contour label at 1.4×. |
| 1280–1679 | As designed at 1440. |
| 1024–1279 | The lesson rail folds into the locator strip; margin notes stay; the exam hides the working pad behind a button. |
| 720–1023 | One column. Margin notes drop inline after their step, indented to the reading line. The tutor becomes the floating button and sheet. The map side panel becomes a bottom sheet. |
| 375–719 | Phone. A tab bar at the bottom (Today, Map, Review, Progress) with the review count. The reading gutter narrows to 40px with 26px waypoints; detours still loop left of the line. Labs stack, the corpus scrolls sideways, the scrubber takes a full row, and keyboard hints are hidden. Grade buttons go 2 × 2. Strip maps and the session route scroll sideways rather than shrink. |

**The map on a phone** is a sheet you pan, not a shrunken field.
- It opens zoomed to where you are, at about 0.95 of the world scale, with the selected place
  in a bottom sheet (title, distance, "Route", "Preview").
- Pinch zooms, and the locate button returns to you.
- The legend and cartouche move into a "Key" sheet.
- The List view is one tap away and is the better tool for finding a place by name.

## Files

| File | What it is |
| --- | --- |
| `tokens.css` | every token, light and dark (`prefers-color-scheme` plus a `[data-theme]` override), with reduced motion |
| `atlas.css` | component styles; every value comes from tokens |
| `landing.html` | relief hero, the spine, the Socratic sequence and lab, competence table, retention, placement, open source |
| `today.html` | the day as a route: 12 reviews, then Tokenization, then a natural end; fading places, week load, the spine |
| `map.html` | the field (zoom 1) with Attention selected, the route from you, the neighbourhood, legend and cartouche |
| `track.html` | Transformers (zoom 2): region inset, route profile, itinerary of opening questions, boss exam, build, what it leaves out |
| `lesson.html` | the full BPE lesson after reading: Q1 wrong, then the follow-up 1a, then the reveal; Q2 right; Q3 shown; lab predict then reveal; Q5 to Q6; practice; cards; sources; where it sits |
| `lesson-start.html` | the same lesson as it opens: Q1 answered but not committed, Show me, the tutor closed, the fold |
| `lab.html` | Lab 1 full screen in its predict-first state |
| `review.html` | a why card revealed and graded, the next what-if card in its pre-commit state, session route, map refresh |
| `exam.html` | the Neural networks boss exam in progress: numeric item, navigator by objective, working pad |
| `progress.html` | decay small multiples, forecast, calibration, regions, weak spots, spine |
| `shots/` | Playwright screenshots at deviceScaleFactor 2: all ten pages at 1440 and at 375, each in light and dark (40 files, named `page-width-scheme.png`) |
| `gen/` | the generator: `data.mjs` (curriculum and one learner), `map.mjs` (terrain, regions, roads, relief, profile), `lesson-parts.mjs`, `app-parts.mjs`, `pages/*.mjs`. Rebuild with `node gen/build.mjs`, then shoot with `node gen/shoot.mjs` (needs Playwright and KaTeX from scratch). |
| `fonts/`, `katex/` | woff2 subsets only |

All numbers agree across screens because they are computed from one dataset:
- 101 places;
- 70 on the spine, which takes 57.4 h of lessons plus 70 h of builds, about 127 h;
- 31 places charted, 6 fading;
- 38 of 127 hours done.

## Weak spots, known

- **Page weight.** The landing page is about 600 KB of inline SVG (138 KB gzipped), because the
  relief is thousands of path segments. Progress is 350 KB, from four full field maps. In
  production:
  - the relief ships as one simplified, pre-rendered SVG, or a raster with an SVG overlay;
  - the small multiples reuse one terrain with `<use>` and swap only the wash layer.
- **Uneven wash at high zoom.** The wash is built from horizontal bands, which read as
  brushwork at 1:1 but turn blocky at 2×, as in the Review inset. A distance-field wash
  rendered at build would be smoother.
- **The tutor on phones** is specified but not drawn as its own screenshot, and the map's
  Relief and List views are described rather than mocked.
- **Map density on a phone.** At 375 the field map is a cropped window onto a 1100 px chart,
  with a bottom sheet. It needs pinch-zoom and the List view to be usable, and neither is
  mocked. Labels inside the smaller insets (Today, Review, Track) are near the 11 px floor.
- **The metaphor costs something.** A learner who does not think spatially gets nothing from
  contours and has to learn a legend first. The List view and the plain "Today" plan carry
  that learner, but the first screen still asks them to read a map before it shows them a
  task.
- **Not mocked:**
  - the exam result;
  - the three.js view (only its lazy-load entry point and the 2.5D relief are drawn);
  - placement;
  - the empty map of a new learner (described in the states table, not drawn).
