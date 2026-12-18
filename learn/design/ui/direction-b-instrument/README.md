# Direction B: The Instrument

A lab bench for learning AI. Every screen is drawn like an instrument panel. Readouts show their
units, controls show their range, and colour appears only when it carries a measurement. Lessons are
set as long-form serif text. A wire of questions runs down the margin of every lesson. You commit a
reading before the instrument measures it. The explanation stays under a sealed cover plate until
you have answered, and your prediction stays on the plot next to the measured result, as a residual.
The interface itself stays quiet: graphite or paper, ink and hairlines. The only colour is loss,
gradient, probability, right and wrong.

Its lineage: oscilloscopes and logic analysers; Teenage Engineering's labelled hardware; Linear and
Raycast for keyboard speed; Bloomberg for density, without the noise; Swiss grids; and technical
drawings, for line types, hatching and registration marks.

## Files

| File | What it is |
| --- | --- |
| `tokens.css` | Every token, in dark (default) and light. The theme follows `prefers-color-scheme`, and `[data-theme]` overrides it. |
| `components.css` | Components, written as plain classes and data attributes so Effect UI can render them as HTML/SVG. |
| `landing.html` | Landing page. The hero is the lab's predict state. |
| `today.html` | The day's session plan. |
| `map.html` | The 111-lesson curriculum as a schematic, with prerequisite wires. |
| `track.html` | The `ml` track: lessons listed with the question each one opens with, the boss exam and the capstone rubric. |
| `lesson.html` | `ml.gradient-descent`, mid-lesson. Q1–Q3 committed, the lab measured, Q4 open, tutor open. |
| `lesson-end.html` | The same lesson after Q4: Q5, the idea stated plainly, §3–§5, practice with a wrong answer, review cards and sources. |
| `review.html` | A review card of the "what would happen if" type. |
| `exam.html` | The `ml` boss exam in two states: during the exam and the result. |
| `progress.html` | Mastery, retention forecast, the record of your answers before reading, and grade calibration. |
| `shots/` | Screenshots at deviceScaleFactor 2. Every page at 1440 px in dark and light; lesson, review, today and map also at 375 px in dark and light. |
| `fonts/`, `katex/` | Self-hosted woff2 files and licences. No CDN. |
| `_build/` | The node scripts that generate the pages (`build.mjs`) and the screenshots (`shots.mjs`). |

Rebuild with `node _build/build.mjs`, then `node _build/shots.mjs`. The build needs KaTeX 0.19.1;
set `KATEX=/path/to/katex.js`. The screenshots need Playwright.

Every number on the lesson and lab pages is computed by `_build/optim.mjs`. It runs plain gradient
descent, heavy-ball momentum and Adam on L = θ₁² + 10θ₂² from θ₀ = (−5.2, 1.5). The trajectories,
readouts, step counts and challenge results are that code's output, not invented figures. The
learner's history (dates, recall 0.914, 118 cards) is invented, but it is internally consistent.

---

## Name

**Recommendation: Derive.** Keep "zero to frontier" as the descriptor line: *Derive — AI, from zero
to the frontier.*

The school's first promise is that a graduate can derive what they use, and the method is
deriving: you work each idea out before the text states it. As a name, "Derive" is a verb that
describes the method; it is short, works as a command (`derive start`), and does not date. One
weakness: the name says nothing about AI on its own, so the descriptor line has to carry that.

Two alternatives:

- **Held Out.** Mastery is measured on items you have not seen, which is the discipline the school
  teaches. It is memorable for practitioners, but it is an in-joke to beginners, who are the people
  the name has to reach.
- **Bench.** As in lab bench and benchmark. It fits this direction's thesis exactly. It is also
  generic: hard to search for, and close to many existing products.

**The case against "Zero to Frontier".** It describes the promise accurately. It is still a weak
name, for three reasons:

1. It echoes Karpathy's "Zero to Hero", so it reads as a derivative of that course.
2. It has the shape of a bootcamp headline, which the voice guide warns against.
3. It names a distance to cover, not a thing you can point at.

It works well as the line under the name. The mark is a bowl with a tangent line and a small square
at the tangent point: one gradient step, drawn in 20 px.

---

## Principles

1. **Colour is signal.** The interface is achromatic. Five hues exist, and each has one meaning on
   every screen. A coloured pixel means a measured value or a verdict.
2. **Every number has a unit and a source.** Values are set in tabular monospace with the unit
   attached, as in `24 min`, `1.80 / 2.00` or `≈ 190 h`. An estimate is marked with ≈, and a
   threshold is drawn as a line.
3. **Answer before you read.** Questions are the structure of each lesson, not a quiz added at the
   end. Each question sits on the lesson's spine, and the text after it stays sealed until you
   commit.
4. **A wrong answer gets a question.** A wrong commit is not marked in red. It is answered with a
   follow-up, drawn as a branch off the spine. Red is reserved for graded practice, exams and
   destructive actions.
5. **Instruments show their range.** Faders show their scale, and their unsafe zone is hatched. A
   meter shows its threshold. A plot shows the target line.
6. **The keyboard is the primary input.** Every action has a key, and every key is printed next to
   its action.
7. **Long reading comes first.** The reading column holds 64–70 characters per line in an 18/30
   serif. Side notes go in the margin, not in pop-ups. Nothing moves while you read.
8. **Draw, don't decorate.** Registration ticks, hatching, line types and leader lines are
   technical-drawing conventions with jobs. There is no texture, gradient fill or illustration.

---

## Type

| Role | Face | Size / line height | Notes |
| --- | --- | --- | --- |
| Lesson prose | Source Serif 4 (wght 200–900) | 18/30 (phone 17/28) | `--measure` 66ch; lining numerals in prose |
| Lead paragraph | Source Serif 4 | 21/32 | First paragraph after a heading |
| Question (probe) | Source Serif 4, 500 | 19/29 | The question is the heaviest text in the column |
| Side note | Source Serif 4 | 14/21 | Floats into the 256 px margin column, numbered in mono |
| Interface | Instrument Sans (wght 400–700, wdth 75–100) | 13/20, 14/20, 16/24 | Buttons, lists, captions |
| Headings | Instrument Sans 600 | h3 19/28 · h2 26/32 · h1 40/44 · display 64/64 | Tracking tightens with size: −0.005 to −0.035em |
| Labels | Martian Mono, wdth 100 | 11/16, caps, +0.07em | Section labels, column heads |
| Readouts | Martian Mono, wdth 87.5 | 22/28 · 36/40 · inline 15/20 | Tabular by construction; unit at 60% size in ink-3 |
| Code | Martian Mono, wdth 87.5 | 13/22 (phone 12/20) | Line numbers from a CSS counter |
| Ids | Martian Mono, wdth 87.5 | 12/16 | `ml.gradient-descent`, `Q4`, `§2` |
| Math | KaTeX (Main, Math) | 1.1 em of its context | Display equations are numbered at the right in mono |

The scale steps are 11, 12, 13, 14, 16, 19, 22, 26, 36, 40 and 64. Every line height is a multiple of
4 px.

**Numbers.** Readouts, tables and the ruler use Martian Mono, so the figures are tabular without
`font-feature-settings`. Mono is condensed to 87.5% so that a readout cluster fits a narrow side
column. Labels stay at full width, because 11 px caps need the width to stay legible.

**Math in text.** Inline KaTeX is set at 1.1 em so its x-height matches Source Serif. Display
equations sit on a grid row with their equation number, `(1)`, in mono at the right edge. Greek
letters in interface text (the η on a fader label, the θ₂ on a readout) use the `.sym` class, which
sets them in KaTeX_Math. They are the same glyphs the equations use, so η looks identical in a
sentence, on a control and in a formula. Symbols are never placed inside `text-transform: uppercase`,
because that would turn η into Η. The label component exempts `sub`/`sup` from uppercase for this
reason.

**Code in text.** Inline code is set in 0.78 em Martian Mono on `surface-2`. Code blocks have a
header with the file name, the runtime and a Copy button, plus an output row (`→ 48.0  # 3 → −6 →
12 → −24 → 48`) so the reader can see what the code produced without running it. Syntax is shown
with weight and tone, never hue: keywords are set at weight 650 and comments in ink-3. Hue is
reserved for signal, so code highlighting does not get any.

**Files.** Each face ships as one woff2 file, Latin subset, from `@fontsource-variable` 5.3.x:

| File | Size |
| --- | --- |
| Source Serif 4, roman | 51 KB |
| Source Serif 4, italic | 52 KB |
| Instrument Sans | 57 KB |
| Martian Mono | 38 KB |

The `opsz` build of Source Serif (122 KB) is not shipped, because the serif is never set above 22 px.
KaTeX is pruned to the 10 faces these lessons use: Main, Math, Size1–4 and AMS.

---

## Colour

### Rules

- The interface uses ink on graphite (dark) or ink on paper (light). The primary button is `ink-1`
  with `ink-inverse` text. The focus ring is a 2 px `ink-1` outline at a 2 px offset.
- There are five signal hues, and each has exactly one meaning:

| Token | Meaning | Dark | Light | Used for |
| --- | --- | --- | --- | --- |
| `--sig-loss` | The thing being minimised | `#F2A541` | `#9A5000` | Loss surface fill, contours, loss traces, the L colour bar |
| `--sig-grad` | Gradients and update directions | `#45C7DC` | `#006E80` | −∇L arrows, derivative plots |
| `--sig-prob` | A probability | `#AC95FF` | `#5E42CB` | P(recall) curves, "recall below 0.90" dots, attention and softmax |
| `--sig-correct` | Verdict: right | `#4FCB8C` | `#127843` | Ticks, correct answers, the pass line |
| `--sig-wrong` | Verdict: wrong; destructive actions; errors | `#FF6E62` | `#BD2E28` | Practice and exam errors, the unstable zone on the η fader, Again |

- Series of the same quantity are told apart by line type and marker, as in a technical drawing,
  not by hue:
  - CH1 is solid with a circle;
  - CH2 is dashed `7 4` with a square;
  - CH3 is dash-dot `10 3 2 3` with a triangle.

  Three optimiser losses are all losses, so all three are drawn in loss amber.
- States of the learner are shown in ink:

| State | Drawn as |
| --- | --- |
| Mastered | Full ink |
| Learned | Grey |
| Proved by placement | Hatched |
| In progress | Half filled |
| Elective | Dashed outline |

- No purple gradient, no neon glow and no glass. Surfaces are flat. Elevation exists only for
  overlays, as `--shadow-overlay`.

### Neutral tokens

| Token | Dark | Light | Job |
| --- | --- | --- | --- |
| `--bg` | `#0C0D0F` | `#F4F3EF` | Page |
| `--bg-sunken` | `#08090A` | `#ECEBE6` | Plots, inputs |
| `--surface` | `#131417` | `#FBFAF7` | Panels, cards |
| `--surface-2` | `#1A1C20` | `#EEEDE8` | Focused channel, inline code |
| `--surface-3` | `#22252B` | `#E4E2DC` | Empty bars, meter tracks |
| `--line` | `#272A30` | `#DDDAD3` | Hairlines (decorative) |
| `--line-2` | `#3A3E46` | `#C9C6BD` | Panel borders, table rules (decorative) |
| `--line-control` | `#666C77` | `#7E7F84` | Edges of inputs, checkboxes, choice boxes (≥ 3:1, WCAG 1.4.11) |
| `--ink-1` | `#EEF0F3` | `#121315` | Values, headings |
| `--ink-2` | `#C4C8CF` | `#2F3135` | Body text |
| `--ink-3` | `#8D939E` | `#5D5F66` | Secondary text, labels |
| `--ink-4` | `#666C77` | `#7E7F84` | Ticks and disabled items only; never the only carrier of meaning |

### Contrast (WCAG 2.x ratio, computed)

The ratios below were computed from the hex values with the WCAG relative-luminance formula. Tints
use `color-mix` in OKLab and were mixed the same way before measuring.

**Dark**

| Foreground | on `bg` | on `surface` | on `surface-2` |
| --- | --- | --- | --- |
| ink-1 | 17.03 | 16.13 | 14.94 |
| ink-2 | 11.58 | 10.97 | 10.16 |
| ink-3 | 6.30 | 5.96 | 5.52 |
| ink-4 (non-text) | 3.68 | 3.49 | 3.23 |
| sig-loss | 9.47 | 8.98 | 8.31 |
| sig-grad | 9.68 | 9.17 | 8.49 |
| sig-prob | 7.87 | 7.45 | 6.90 |
| sig-correct | 9.49 | 8.99 | 8.33 |
| sig-wrong | 7.09 | 6.72 | 6.22 |

**Light**

| Foreground | on `bg` | on `surface` | on `surface-2` |
| --- | --- | --- | --- |
| ink-1 | 16.74 | 17.81 | 15.86 |
| ink-2 | 11.74 | 12.48 | 11.12 |
| ink-3 | 5.74 | 6.11 | 5.44 |
| ink-4 (non-text) | 3.60 | 3.83 | 3.41 |
| sig-loss | 5.37 | 5.71 | 5.09 |
| sig-grad | 5.34 | 5.68 | 5.06 |
| sig-prob | 6.07 | 6.45 | 5.75 |
| sig-correct | 4.99 | 5.30 | 4.72 |
| sig-wrong | 5.28 | 5.61 | 5.00 |

**Other pairs**

| Pair | Dark | Light |
| --- | --- | --- |
| `ink-inverse` on `ink-1` (primary button) | 17.03 | 17.81 |
| `ink-inverse` on `ink-3` (answered exam cell) | 6.30 | 6.11 |
| `ink-3` on `surface-3` | 4.97 | 4.92 |
| `sig-correct` on `tint-correct` | 7.69 | 4.69 |
| `sig-wrong` on `tint-wrong` | 5.89 | 5.02 |
| `ink-2` on either tint | ≥ 9.38 | ≥ 11.03 |
| Plot background: ink-1, ink-3, loss, grad | 17.45, 6.45, 9.71, 9.92 | 17.34, 5.95, 5.56, 5.53 |

Every text pair passes AA at 4.5:1. `ink-4` and `line-control` pass the 3:1 non-text minimum. Text
is set in `ink-4` in only two places:

- the ruler's minute numbers, which repeat what the tick spacing already shows;
- the names of locked sections in the rail. These are inactive navigation items, which WCAG 1.4.3
  exempts. In light mode the signal hues are darkened, not just reused, so that an amber loss line still
reaches 4.5:1 on paper.

---

## Space and grid

- The base unit is 4 px. The scale is 2, 4, 8, 12, 16, 24, 32, 48, 64, 96 and 128.
- App pages have a maximum width of 1376 px (1600 px from 1920 up), 32 px outer padding, and a 24 px
  gutter.
- The lesson grid has five columns:

| Rail | Gap | Prose | Gap | Margin |
| --- | --- | --- | --- | --- |
| 224 | 56 | 680 | 48 | 256 (300 from 1920) |

  - The rail holds the question chain and the section list. It is sticky.
  - Hanging labels (`Q3`, `§2`) sit 34 px left of the prose, in the gap.
  - The spine wire runs 24 px left of the prose.
  - Labs and the tutor use the `.wide` span, which runs from the prose column across the margin.
- A sticky ruler sits under the 48 px app bar. It is a 0–24 minute scale with the question markers
  and the reading position.
- A 28 px status bar runs along the bottom, like an IDE's. It shows the save state, the sync state,
  the target retention and a key hint for the current context.
- Radii are 2 px (chips, keycaps, cells) and 4 px (buttons, inputs, panels). Nothing is rounded
  further; a pill shape is used only for switch tracks.

---

## Motion

| Token | Duration | What uses it |
| --- | --- | --- |
| `--dur-1` | 90 ms, ease-out | Hover and press |
| `--dur-2` | 160 ms, ease-out | Unsealing a cover plate, expanding a row, showing a follow-up branch |
| `--dur-3` | 240 ms, ease-out | Opening a sheet, the command palette, the full-screen lab |
| Lab time | linear, `--lab-step-rate` 30 steps/s | The ball and the traces advance one optimiser step per frame tick |

The easings are `cubic-bezier(0.16, 1, 0.3, 1)` (ease-out) and `cubic-bezier(0.65, 0, 0.35, 1)`
(ease-in-out, used only for camera orbit).

**What never moves**

- Readouts. A number changes; it does not count up or tween.
- The reading column while you read. Unsealing pushes content down once, at the moment you commit,
  because you caused it. Nothing reflows later.
- Verdicts. There is no shake on a wrong answer and no confetti on a right one.
- Page transitions.

**Reduced motion.** Every duration becomes 0. Lab playback becomes step-only: Space steps 10, and
`,` and `.` step 1. The surface does not auto-orbit, and an unsealed plate appears in place.

---

## Iconography

Icons are drawn on a 16 px grid with a 1.5 px stroke, square caps, mitred joins and no fills, except
where a fill carries a state, such as the filled square for a correct node. They look like the
markings printed on a front panel. There are 28 icons, defined in `_build/lib.mjs`:

- search, theme, settings
- today, map, review, progress
- lock, check, cross
- play, pause, step, back, reset, expand
- tutor, flag, arrow, branch, eye, timer, close, external, copy, plus, dots

Every icon button has a text label or an `aria-label` with its key. There are no emoji and no
illustrations. The landing page's hero is the working lab in its predict state, not a picture.

---

## Components and states

Every component renders as HTML or SVG with a class and `data-state` / `data-s` attributes, so Effect
UI can produce it without a component library.

### The Socratic system

A lesson is a sequence of **probes**: questions answered with a committed reading. The probes hang on
a vertical **spine** wire in the prose gutter, and the text between them is what each probe opens.

| Component | States | How it is drawn |
| --- | --- | --- |
| **Probe** (`.probe`) | open · committed · branched · shown · sealed-ahead | Mono caps kicker ("Before reading on", "Predict before you touch the lab"). Question in serif 500 19/29. Answer field. Controls. |
| **Spine node** (`.node[data-s]`) | `correct` filled square · `branch` half-diagonal · `open` ring with halo · `shown` hatched · `sealed` grey outline | 10 px square on the wire at the probe's first line. The `Q` number hangs in the margin. The same glyphs appear on the ruler and in the rail chain. |
| **Answer field** (`.field`) | empty (placeholder, caret before it) · focus (2 px ink ring) · typed · locked (lock icon, value kept, `.is-locked`) · correct (`.is-correct`, practice only) · wrong (`.is-wrong`, practice and exam only) | Prefix in mono (`at η =`), value in 22 px mono, unit suffix. Numeric, short-text and coordinate (θ₁, θ₂) variants. |
| **Choice** (`.choice[data-state]`) | idle · hover · `selected` (filled key, ink border) · `committed` ("your answer" + lock) · `correct` · `wrong` · `dim` | Key cap `A`–`D` or `1`–`4`, then label. In a lesson, a committed wrong choice stays neutral and the probe branches. In practice, it turns red and shows its named misconception. |
| **Commit** | idle · disabled (no answer) · busy (grading, which is local and instant) | Primary button, "Commit answer ↵". It is the only primary button in the column. |
| **Show me** (`.showme`) | idle · focus · used | Ghost button with eye icon and `⇧S`. Next to it: "Show me costs nothing. It is recorded in your chain." Using it unseals the plate and marks the node `shown`. |
| **Sealed plate** (`.sealed`) | sealed · unsealing (160 ms height) · gone | A dashed border over 135° hatching, a lock icon, and a manifest of what it hides ("Sealed until you commit Q4 · 2 paragraphs · 1 equation · 1 side note · about 2 min"). The explanation is not in the DOM's reading order until you commit. The reveal is never on screen before the answer. |
| **Reading** (`.reading`) | locked · locked + verdict | A committed value with a lock, followed by a mono note: "✓ first try · committed 10:31", or "Q2 recorded: A, then follow-up". |
| **Follow-up branch** (`.branch`) | open · committed | An L-shaped connector off the spine, a `↳ Follow-up` kicker, and a narrower question built from the learner's own wrong answer: for Q2, "Work out the step… Where do you land, and is that closer to 0 than 3 was?". There is no red and no "incorrect" at this point. |
| **Stated plainly** (`.plain`) | — | A block with a 2 px ink left rule and the kicker "Stated plainly". It states the idea in one or two sentences, with the numbered equation. The lesson's central version is labelled "the idea of this lesson". |
| **Chain** (`.chain`, rail) | per question: value or `now` or `shown` or `—` | Q1–Q5 with node glyphs, short titles and the committed value (`Δ1.43` for a prediction miss). |
| **Record** (`.record`, end of lesson) | — | A table of the five questions and what you answered. The record is kept with your progress and feeds review: follow-ups become "why" cards. |
| **Tutor** (`.tutor`) | off (button `T` only) · open · learner turn · tutor turn · declines-to-answer | Opens in the margin column next to the open probe. The first lines state its scope: "Asks before it tells. Sees §1–§2 and your answers to Q1–Q3. Q4 is open, so it will not give Q4's answer." Turns are labelled YOU and TUTOR. Each tutor turn ends with a citation (`↳ uses eq. (1), §1`). The footer says it is off by default and runs on your own API key. Asked directly for an open probe's answer, it replies with a smaller question. |

The mockup shows a full sequence:

1. Q1 is committed: correct, first try.
2. Q2 is committed wrong (A, "it reaches 0 sooner"). It branches to a follow-up, which is answered
   (θ = −6, "farther"), and the text is then stated plainly.
3. Q3 is a prediction made on a top-view map, then measured by the lab.
4. Q4 is open: a choice is selected, `0.1` is typed, the field is focused, and the plate is sealed.
5. The tutor answers the learner's question ("Why does −1 matter?") with a question ("Try one. Start
   at θ₂ = 1 with a factor of −0.5…").

`lesson-end.html` shows Q4 recorded as `shown` and Q5 committed.

### Instruments

| Component | States |
| --- | --- |
| **Readout** (`.ro`) | normal · secondary (`.ro-sub`) · signal (`.c-prob` and the other signal classes). A readout never animates. |
| **Fader** (`.fader`) | idle · focus · dragging · in the unsafe zone (thumb and value turn `sig-wrong`). A log scale, with labels at the decades. |
| **Meter** (`.meter`) | below threshold · over threshold. The threshold is a 1.5 px tick, and the zone past it is hatched red. |
| **Channel strip** (`.strip`) | on · off · focused (2 px top rule, `surface-2`). Shows the line-type swatch, parameters, and L and ‖∇L‖ readouts. |
| **Transport** | playing · paused · at start · at end. Reset, back, play/pause and step; a `Step 037 / 080` readout; the rate. |
| **Scope trace** | past (solid) · future (faded, `.lt-future`) · cursor at the current step. On a log scale with a "target 10⁻³" threshold. |
| **Challenge** | idle · fail (✕, the step count, and the reason computed from the physics: "Across-valley factor \|1 − 20 × 0.098\| = 0.96") · pass. Every attempt is logged ("attempt 2 · best 0.092 → 30 steps"). |
| **Segmented control** (`.seg`), **switch**, **checkbox** (`.chk`) | idle · hover · on · focus · disabled. |

### General

| Component | States |
| --- | --- |
| **Button** (`.btn`: primary, secondary, ghost; sm and lg sizes) | idle · hover · active · focus-visible · disabled · with key cap |
| **Key cap** (`.kbd`) | default · on primary (inverted) |
| **Chip** (`.chip`) | default · signal. Used for ids and "opened by Q3". |
| **Status glyph** (`.st-*`) | mastered · learned · proved · in progress · not started · elective · recall due (violet dot) |
| **Panel** (`.panel`, `.reg`) | default · registration corners (labs only) |
| **App bar** | the current page is shown by a 2 px inset underline; the Review tab carries a count |
| **Status bar** | Shows "saved", "sync off", the target retention, and context keys. |
| **Tab bar** (phone) | 4 tabs, the current one marked by a top rule |
| **Feedback** (`.fb.ok`, `.fb.no`) | Practice only. A tinted block with a 2 px left rule in the verdict colour. |

---

## How each thing is drawn

**Labs.** A lab is a `.panel.reg`, with registration ticks at its corners, the way a technical
drawing marks the edge of a plate. Inside, in this order:

1. The header strip: `LAB`, the lab id, the question that opened it, and `F` for full screen.
2. **Insight** and **Notice**, so the lab always says what it is for.
3. The viewport.
4. A side column with the prediction against the measurement, the η fader and the stability meter.
5. Channel strips.
6. The scope trace.
7. The transport.
8. The challenge.

The 3D surface is an axonometric projection with no perspective, as an engineering drawing would
use. It is shaded with Lambert banding in √L, and it carries its own colour bar as the L axis.
Contours on the floor are drawn in loss amber. The −∇L arrow, in gradient cyan, sits on the floor
with a drop line. Trajectories are drawn over a knockout halo so they read against the mesh.

A lab starts sealed. Its controls stay locked until you commit a prediction ("Where is the ball after
3 steps at η = 0.09?"). The prediction can be made by clicking the floor or by typing θ₁ and θ₂.
After the run, your mark stays on the plot as a dashed ring with a × and a "your mark · Q3" label, a
dashed residual line runs to the measured step 3, and the side column breaks the miss down: 1.43
total, of which 1.37 is in θ₂.

**Inline checks** are the probes described above. They sit in the reading column at full measure,
never boxed like an advertisement. They are separated from the prose by the spine node and the mono
kicker, not by a card.

**Practice items** come at the end of the lesson. Each is numbered `n / 6`, with its type (numeric,
diagnose, find the bug, derive, predict) and the objective it tests. A numeric answer is checked
against a stated tolerance. A wrong choice turns red and is labelled with the misconception it
represents, in quotes ("NaN means overfitting"). The other wrong choices show theirs, dimmed. Items
already done collapse into rows with their result.

**Review cards.** Each card has a type label: What is · Why · What would happen if · Implement · Derive
· From your mistake. The front is the question. Before the reveal you type what you recall. After it,
"What you wrote before revealing" sits above the answer, which ends with a **Why** clause and a link
to the source equation. The grades show their next interval (`< 10 min`, `2 d`, `6 d`, `15 d`).
Grading Again on a "why" card does not repeat the card: its follow-up question comes first. Cards
created from a mistake have a red border, the only red in the queue.

**The curriculum map** is a schematic, like a rack of modules.

- Ten phase columns. Each column header shows its core hours.
- Tracks are modules. Each module has an id, done/total, its name, a segment bar, and one pin per
  lesson; the lesson ids are set in condensed mono.
- The boss exam is a diamond.
- Each phase ends with a dashed capstone box.
- Prerequisites are cables behind the rack. Unrelated cables are at 50% opacity. For the selected
  lesson, the cables it needs are drawn solid at 2 px and the cables it opens are drawn dashed.
- The "you are here" row is inverted, with a ▶ pointer.
- An inspector below lists Needs, Opens and Objectives, and the action "Continue at Q4 ↵".
- Segmented controls switch between Spine, Elite and All, and between Progress and Recall.

**Progress**

- Mastery is a grid of cells for all 16 tracks, using the same status glyphs as the map.
- Retention forecast: P(recall) in violet. A solid line shows recall if you keep reviewing; a dashed
  line shows it if you stop today. The dashed line uses the FSRS forgetting curve R = (1 + 19/81 ·
  t/S)^−0.5. Reviews due are drawn as ink bars beneath.
- A record of your answers before reading: first try 29, follow-up 9, shown 3, predictions 7 / 12
  close.
- Grade calibration: next-review recall for each grade, against the 0.90 target.

---

## Keyboard model

The keyboard model has three rules:

- Every key is printed on screen next to its action.
- Keys are scoped to the focused region: a lab captures its keys only while it has focus.
- Nothing irreversible is on a single key.

| Scope | Key | Action |
| --- | --- | --- |
| Global | `/` | Search lessons and ids |
| | `?` | Key sheet for the current screen |
| | `G` then `T` `M` `R` `P` | Go to Today, Map, Review, Progress |
| | `Esc` | Close sheet, palette or tutor; leave full-screen lab |
| Today | `R` · `L` | Start review · continue the lesson at its open question |
| Lesson | `J` / `K` | Next / previous question on the spine (scrolls to its node) |
| | `1`–`4` or `A`–`D` | Choose an option in the open probe |
| | `Tab` | Move between answer fields (θ₁ → θ₂ → Commit) |
| | `↵` | Commit the open probe (when it has an answer) |
| | `⇧S` | Show me (free, recorded; two keys so it cannot be pressed by accident) |
| | `T` | Open or close the tutor beside the open probe |
| | `F` | Full-screen lab |
| | `N` | Next lesson (end of lesson only) |
| Lab, predict state | Click the floor, or type | Place the mark |
| | Arrow keys | Nudge the mark by 0.1 |
| | `↵` | Commit the prediction; this unseals the controls |
| Lab, running | `Space` | Play / pause (with reduced motion: step 10) |
| | `,` / `.` | Step back / forward one optimiser step |
| | `[` / `]` | η × 0.9 / η × 1.1 |
| | `←` `→` (`↑` `↓`) | Orbit azimuth (elevation) |
| | `0` | Reset to step 0 |
| Review | `Space` | Reveal (after typing a recall, or with an empty one) |
| | `1`–`4` | Again, Hard, Good, Easy |
| | `E` · `Z` | Edit the card · undo the last grade |
| Exam | `←` / `→` | Previous / next question |
| | `F` | Flag |
| | `G` then a number | Jump to a question |
| | (none) | Submitting opens a confirmation listing unanswered and flagged questions; Show me and the tutor are off |
| Map | Arrow keys | Move between lessons, following the column order |
| | `↵` | Open the selected lesson |
| | `Space` | Select, and show its prerequisite cables |

Focus is always visible: a 2 px ink outline with a 2 px offset, the same in both themes.

---

## Responsive behaviour, 375 to 2560 px

| Width | Behaviour |
| --- | --- |
| **375–640** (phone) | Single column with 16 px padding. The app bar keeps the brand and settings; navigation moves to a bottom tab bar (Today, Map, Review 18, Progress). The lesson's rail disappears: the spine wire moves into the 26 px left gutter, and Q and § labels sit inline above their blocks. The ruler shows the question markers without labels, except for the open question. Side notes become inline blocks indented under a hairline. The tutor opens as a bottom sheet with `T` or from the open probe; the mockup draws it inline at the position it occupies. Labs go full bleed: the legend becomes a 2 × 2 grid, the channel strips stack, the scope trace scrolls sideways at its full 640 px width, and the transport hides its key hints. Prose is 17/28. Display equations shrink to 0.9 em and scroll sideways if they still overflow. The map becomes a list of modules grouped by phase, with pin rows and due dots; prerequisites appear in the lesson inspector. Review stacks the card and grades (2 × 2) above the session history. |
| **641–1023** (tablet) | 24 px padding. Pages use one column with side panels below. The lesson keeps the prose column at its full measure, with margin notes beneath it. |
| **1024–1279** | The lesson rail is hidden; the chain is still on the sticky ruler. The margin column remains. The map scrolls sideways if needed. |
| **1280–1919** | The full layout, as in the 1440 shots. |
| **1920–2560** | Page maximum rises to 1600 px, and the margin column to 300 px. The prose measure does **not** widen: extra width goes to the margin column, the lab (which spans prose and margin), and the outer margins. At 2560 the page is centred, with the same proportions. Map modules widen, so long ids need less compression. |

No layout shifts after load. Math is server-rendered HTML, and every lab reserves its box before it
hydrates.

---

## Known gaps in these mockups

- The 3D surface is a static SVG drawn with the painter's algorithm. The product needs a canvas or
  WebGL renderer with real depth for orbiting.
- On a phone the map drops its prerequisite cables. Dependencies are visible only in the inspector.
- On the desktop map, ids longer than 15 characters are set at 9.5 px and compressed to fit their
  column.
- The tutor's refusal state ("I will ask instead…") and the exam's submit confirmation are
  described here but not drawn.
