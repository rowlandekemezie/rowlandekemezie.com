# Direction A — The Textbook

## Concept

The best technical textbook ever typeset, made interactive. One serif for everything, a 34 em
measure, numbered equations, sidenotes in a real margin, figures that are labs. Colour is a
reading aid, not decoration, and it has exactly one rule: **black is the book, blue is you, red and
green are the grader.** Everything the school printed (text, rules, figures, lab data) is in ink.
Everything the learner did (answers, predictions, selections, notes, mastery, the route on the map)
is in pen blue. The grader writes only small marks in red or green, the way a teacher marks a
script: a rule, a tick, a word, never a coloured slab.

The Socratic method is drawn as a **printed dialogue**, the form of Lakatos' *Proofs and
Refutations*, *The Little Schemer* and Hofstadter's dialogues. A lesson is a conversation between
the book and the reader, typeset like a play: hanging speaker marks in the left gutter (`Q1`,
`You`, `Q1′`, `Shown`), the book's lines in ink, the learner's lines in pen italic, a hairline down
the gutter holding each exchange together. Before the learner answers, the rest of the lesson
sits under a **fold**: a dashed line with a lock tab and the grey rhythm of lines not yet printed.
After the questions comes **The idea**, a ruled box that says the thing plainly, once. The
questions are the spine of the reading, not a quiz bolted onto it: every section of the lesson is
the answer to the question before it.

## Name

**Recommendation: Margin.** Descriptor: *an open-source school for AI*.

1. **Margin** — the margin is where a reader works problems, argues back and writes answers.
   In this school the reader's side of the dialogue lives there, literally: sidenotes, your notes,
   the tutor thread. It also carries Fermat's margin ("too narrow to contain it": the proof you
   must work out yourself) and the margin of a classifier, which the course teaches. One word,
   easy to say, a good wordmark (the glyph is a page with a ruled margin and a pen dot).
2. **Derive** — a verb that says the method: you work it out. Weaker as a noun, and it suggests
   maths more than engineering.
3. **Keep "Zero to Frontier"** only as a descriptor, not as the name. As a name it reads like a
   sibling of the existing "Zero To Mastery" course brand, and "frontier" is lab jargon that will
   date. "Margin — from zero to the frontier of AI" keeps its promise without the confusion.

## Principles

1. **Ask, then tell.** No explanation appears before the question it answers. The fold is the
   visible form of that rule.
2. **Black is the book, blue is you.** Pen blue never decorates. If something is blue, the learner
   made it or it is about the learner.
3. **The grader marks, it does not shout.** Red and green are 2 px rules, a ✓ or ✗ and a named
   misconception. A wrong first answer gets a follow-up question, never a red slab.
4. **One serif, real typography.** True small caps for labels, oldstyle figures in prose, lining
   tabular figures in data, a measure of 66–70 characters, hyphenation in running text.
5. **Figures are experiments.** A lab is drawn as a plate: a rule, a title, panels, readouts, a
   caption. It asks for a prediction before it lets you touch it, and draws your prediction on the
   plot when it does.
6. **The margin is the learner's.** Notes, your annotations, the tutor and the "why" of each
   control live in the margin beside the line they belong to.
7. **Quiet chrome.** No cards with shadows, no gradients, no glass, no confetti, no streaks.
   Rules and whitespace do the grouping.

## Type system

**Faces** (both SIL Open Font License, copied to `fonts/` with licences):

| Role | Face | Files |
|---|---|---|
| Everything: reading, headings, interface | **Source Serif 4** variable (Adobe build, full OpenType: `smcp`, `c2sc`, `onum`, `lnum`, `tnum`, `case`, `sups`, `frac`; wght 300–700, optical size 8–60) | `SourceSerif4-Roman.subset.woff2` 189 KB, `SourceSerif4-Italic.subset.woff2` 159 KB (Latin subset) |
| Code, identifiers, readouts, timestamps | **IBM Plex Mono** 400, 500, 400 italic | 15 KB each |
| Mathematics | **KaTeX** fonts (MIT), rendered to HTML at build time, no KaTeX JavaScript in the page | `katex/` |

There is deliberately **no sans**. Interface text is the serif at 520 weight and small caps;
it reads as part of the book. Optical sizing gives display weight to the 54 px titles and sturdier
shapes to 12 px labels from the one file.

**Scale** (fluid between 375 and 1440 px; fixed steps above 1800 px):

| Token | Size | Line height | Use |
|---|---|---|---|
| `--fs-folio` | 72–136 px, weight 300 | 0.82 | chapter numerals, the date on Today |
| `--fs-display` | 44–86 px | 1.06 | landing title |
| `--fs-h1` | 34–54 px, weight 440, −0.018 em | 1.06 | page titles |
| `--fs-h2` | 23–29 px | 1.28 | section heads (with hanging `§n`) |
| `--fs-h3` | 18–21 px | 1.28 | exercise titles, sub-heads |
| `--fs-lead` | 19–23 px | 1.45 | standfirst |
| `--fs-body` | **17–19 px** (20 px ≥ 1800) | **1.6** | reading text |
| `--fs-small` | 15–16.5 px | 1.5 | interface text, tables |
| `--fs-caption` | 14–15 px | 1.45 | sidenotes, captions, margin |
| `--fs-label` | 14–15 px, all small caps, +0.055 em | 1.3 | labels (`AFTER THIS LESSON YOU CAN`, `Q1`, `YOU`) |
| `--fs-micro` | 12 px mono | 1.4 | ids (`tf.attention`), timestamps, axis ticks |

**Measure**: `--measure: 34em` = 66–70 characters of Source Serif 4 at body size.

**Figures**: oldstyle proportional in prose ("predicted recall 93%"), lining tabular in tables,
readouts, chart ticks and scores (`.num`, `font-variant-numeric: lining-nums tabular-nums`).

**Math in text**: KaTeX at 1.08 em so its x-height matches the serif. Short inline math is tied to
its trailing punctuation at build time (`.m.nw`), so a line never starts with a comma or a
question mark. Display equations sit on the measure, centred, numbered `(1)` flush right in
`--ink-3`; an equation can carry a second, broken typesetting for phones (`.eq--two`: one line on
wide screens, aligned two-line form on 375 px). Equations are referred to as "(2)" in text, never
"the equation below".

**Code in text**: Plex Mono at 0.86 em on `--paper-sunk`. Listings are numbered (CSS counter),
captioned `LISTING 1 attention.py`, widened into the margin on wide screens, syntax-coloured
without colour: keywords in weight, comments in italic `--ink-3`, strings in `--ink-2`; the line
under discussion (`data-hot`) gets a sunk band and a 2 px ink rule.

## Colour

Four jobs, nothing else. `tokens.css` defines both themes; dark is a separate, chosen palette
(warm near-black paper, warm off-white ink, a lighter pen), not an inversion.

| Token | Job | Light | Dark |
|---|---|---|---|
| `--paper` | page | `#FAF8F2` | `#151411` |
| `--paper-sunk` | code, inputs, bands | `#F1EDE3` | `#1D1B17` |
| `--paper-raised` | rare: tutor input | `#FFFFFF` | `#22201B` |
| `--ink` | text, rules, lab data at full weight | `#1B1A16` | `#ECE6D9` |
| `--ink-2` | secondary text | `#4B473F` | `#BEB7A8` |
| `--ink-3` | labels, metadata, captions' furniture | `#6B665B` | `#958E7F` |
| `--rule` | hairlines | `#DDD8CC` | `#36332C` |
| `--rule-strong` | gutter lines, outlines (non-text) | `#8E887B` | `#6F695D` |
| `--pen` | **the learner** | `#2149A8` | `#8EAEF0` |
| `--pen-wash` | learner highlight | `#E5EAF6` | `#1D2740` |
| `--on-pen` | text on pen buttons | `#FFFFFF` | `#11131A` |
| `--right` / `--right-wash` | grader: correct | `#2C6A3A` / `#E4EEE2` | `#82C592` / `#1B2B1F` |
| `--wrong` / `--wrong-wash` | grader: incorrect | `#B2361C` / `#F7E5DE` | `#F08D70` / `#35201A` |
| `--mark` | cross-highlight (hover a symbol, it lights in the figure) | `#F2E2A4` | `#4D4216` |
| `--data-zero` → `--data-one` | lab ramp, paper to ink | `--paper-sunk` → `#1B1A16` | `#1F1D19` → `#ECE6D9` |
| `--mask-hatch` | masked cells, covered panels | `#CFC9BB` | `#3A372F` |

**Contrast** (WCAG 2.x, computed from the token values; AA text needs 4.5, non-text 3.0):

| Pair | Light | Dark |
|---|---|---|
| ink on paper | **16.40** | **14.81** |
| ink on paper-sunk | 14.90 | 13.83 |
| ink on paper-raised | 17.41 | 13.09 |
| ink-2 on paper | 8.70 | 9.23 |
| ink-2 on paper-sunk | 7.91 | 8.62 |
| ink-2 on paper-raised | 9.24 | 8.16 |
| ink-3 on paper | 5.38 | 5.66 |
| ink-3 on paper-sunk | 4.89 | 5.28 |
| pen on paper | 7.66 | 8.30 |
| pen on paper-sunk | 6.95 | 7.75 |
| pen on pen-wash | 6.75 | 6.68 |
| on-pen on pen (primary button) | 8.13 | 8.36 |
| right on paper | 6.12 | 9.08 |
| right on right-wash | 5.46 | 7.33 |
| wrong on paper | 5.75 | 7.67 |
| wrong on wrong-wash | 5.01 | 6.37 |
| ink on mark | 13.43 | 8.02 |
| ink on pen-wash | 14.45 | 11.92 |
| rule-strong on paper (non-text) | 3.32 | 3.38 |

Every text pair passes AA (4.5:1). The ink, ink-2 and on-pen pairs also pass AAA (7:1);
pen, the grader colours and ink-3 fall between 4.89 and 9.08.
Colour is never the only signal: right/wrong always carry ✓/✗ and a word, status glyphs differ in
shape, the route on the map is numbered.

**Ink fades as recall fades.** A mastered lesson's glyph is drawn in `color-mix(pen r%, paper)`
where *r* is predicted recall, so the map literally fades where you are forgetting; the number is
always printed beside it in tables.

## Space and grid

4 px base: `--s-1` 2 · `--s0` 4 · `--s1` 8 · `--s2` 12 · `--s3` 16 · `--s4` 24 · `--s5` 32 ·
`--s6` 48 · `--s7` 64 · `--s8` 96 · `--s9` 128. Vertical rhythm in reading text is the line
(1.6 × body); paragraphs are separated by a line, not indented, because questions and figures
break them constantly.

The page is one CSS grid with named lines (`.book`):

```
gutter | rail 14rem | 3.5rem | main 34em (the measure) | 3rem | margin 17rem | gutter
```

- **Rail** (left): lesson contents with Socratic progress dots, chapter list, chapter numeral, the
  date on Today, hanging section numbers.
- **Main**: the measure. Questions hang their speaker marks into the rail gap.
- **Margin** (right): sidenotes (Tufte float method: the note sits in the paragraph source and
  floats out beside its line), your notes, the tutor, figure readouts, "why" asides.
- `.span-wide` = main + margin (labs, listings, tables); `.span-all` = rail to margin (the map).

## Motion

| Token | Duration | Easing | Moves |
|---|---|---|---|
| `--dur-instant` | 80 ms | standard | press feedback |
| `--dur-quick` | 140 ms | standard | hover, focus, toggles, seg control |
| `--dur-base` | 220 ms | `cubic-bezier(.2,0,0,1)` | the pen circle drawn round a chosen option (scale .6→1, −12°), the fold opening after commit (height + 1 line of fade), a sidenote unfolding on phones |
| `--dur-slow` | 360 ms | `--ease-data` `(.33,0,.15,1)` | lab data between states (cells re-shade, bars grow from the baseline), the route drawing along the map |
| exit | ×0.7 | `(.4,0,1,1)` | anything leaving |

**Never moves**: body text, layout (nothing shifts when math or labs load: SVGs carry
`viewBox`, width and height), the page on load, scores counting up, confetti, parallax, autoplay.
`prefers-reduced-motion: reduce` zeroes every duration (tokens and a global override); state changes
then happen as cuts.

## Iconography

Few icons, because the book has typographic marks for most things: `§` sections, `(n)`
equations, `*` elite path, `†` elective, `✓ ✗` grading, `↵` commit, `′` follow-up (`Q1′`).
The icons that exist are 24 px grid, 1.5 px round-cap strokes, `currentColor`, no fills except the
theme half-disc: check, cross, arrow, back, theme, search, expand, reset, clock, gear, ask (speech
mark), eye (Show me), lock (fold), copy, close, book, download, flag. Status is not an icon but a
glyph (below). The wordmark is a page with a ruled margin and a pen dot in it.

## The Socratic dialogue: components and states

This is the signature element. All of it is plain HTML with class and `data-state` attributes.

**`section.qa`** — one exchange. `data-state`:

| State | What you see |
|---|---|
| `open` | The question in ink with its asking clause in semibold; answer field; gutter rule is a 2 px **pen** line (it is your turn); commit bar; everything after is under the fold. |
| `committed` | Your answer printed as a `You` turn in pen italic with a mono timestamp (`committed 09:02`). The answer field is replaced by the printed answer: what you said is now part of the book. |
| `followup` | A wrong or partial answer gets a **follow-up question**, not a correction: `Q1′` with a small-caps tag naming what it follows (`FOLLOW-UP TO (B)`, `YOU PREDICTED 0.5; THE LAB SAYS 1.00`). It asks the smaller question whose answer contradicts the first. |
| `revised` | The learner changed their own answer after the follow-up: the first answer is struck through **in pen** (`~~(b) trophy~~ (d) too`), because the learner did it, not the grader. Meta reads `changed after Q1′`. |
| `shown` | The learner chose Show me: a `Shown` turn in `--ink-2` with a dashed mono tag `show me · 09:06`; a margin note says it costs nothing, is recorded, and comes back in review sooner. |
| `resolved` | The book's reply, in ink, without a speaker mark, then the next question or **The idea**. |

**Answer fields** (inside the `You` turn): choice (`.opts` / `.opts--row`, options lettered in
italic; `data-pending` draws a dashed pen circle, `data-checked` a solid hand-drawn pen circle,
`data-struck` the learner's own strike), numeric (`input.blank`, an underline in Plex Mono, right
aligned; `data-state=right|wrong` in practice), short text (`textarea.short-answer`, pen italic).

**Commit bar** (`.qa__commit`): primary pen button that echoes the choice (`Commit (b) trophy ↵`;
disabled with "Choose an answer to commit it" until something is chosen), the quiet **Show me**
button with an eye icon, and one line of hint. On phones it is sticky to the bottom of the screen
while its question is on screen.

**Fold** (`.fold`): a dashed rule with a lock tab `OPENS WHEN YOU COMMIT AN ANSWER`, grey
ghost lines with the rhythm of the hidden page (paragraphs, a heading, a figure block), and a
plain note of what is under it ("four more questions, four sections, a lab and five practice
items"). The real text is not blurred: there is nothing to peek at. In the product, without
JavaScript, the fold becomes a `<details>` element so reading is never blocked; with JavaScript,
opening it early is recorded as Show me. (The mockup draws the JavaScript state.)

**The idea** (`.idea`): 2 px ink rule above, hairline below, small-caps label, one paragraph in
body text. The phrase that carries the idea is underlined in pen-wash (`.hl`): the learner's
highlight, pre-applied to the one line worth keeping.

**Lab prediction** (`.lab[data-state=predict]` → `revealed`): before commit, the panel that holds
the answer is covered by a hatched plate with a lock ("Commit a prediction to see this panel and
use the controls"), controls are `data-disabled`, and the prediction question sits beside the lab
(in the margin in a lesson, in a left column in the full-screen lab). After commit, the cover
lifts (`--dur-slow`), the controls unlock, your prediction is drawn **on the plot** as a dashed pen
line labelled `you predicted 0.5`, a prediction record sits in the lab margin (`about 0.5 ·
result 1.00 · scaled 0.32`), and the next question opens with the gap: "You predicted 0.5; the lab
says 1.00."

**Tutor** (`.tutor`): optional, **off by default**, runs on the learner's own API key, grounded in
the lesson. It lives **in the margin, as a thread anchored to a paragraph**: an `Ask about this
paragraph` link (speech-mark icon) at the end of each paragraph opens it beside that paragraph,
like a conversation written in the margin of the page. States: `off` (the link is hidden; a line in
settings), `pre-commit` (the tutor can restate the open question or define a term, but not answer
it: "Ask about the setup of Q1…"), `dialogue` (turns labelled `You` in pen italic and `Tutor` in
ink), and `thinking` (a three-dot ink line, no spinner; specified, not drawn). The shown exchange:

> **You** Why divide by √d and not by d? Dividing by d seems cleaner.
> **Tutor** At d = 64, what is the standard deviation of q·k? Now divide by 64 instead of 8.
> What spread do the scores have, and what does a softmax do with eight scores that close together?

Its foot states the contract in mono: "Grounded in §2 and (2). Off by default; runs on your own API
key. It asks before it tells."

**Rail progress**: the lesson contents in the rail shows one pen dot per question in each part
(`Opening questions ●●◐`): filled when you worked it out, half-filled when you were shown. "About 6 minutes left" below.

## Component inventory

| Component | Markup | States |
|---|---|---|
| Running head | `.head` sticky, wordmark, crumbs, nav, due chip, search, theme | nav item `aria-current` (pen underline); crumbs shorten < 1280 px and hide < 1024; nav reduces < 600 |
| Due chip | `.due-chip` | count in pen; zero → "nothing due" in ink-3 (specified) |
| Button | `.btn`, `.btn--pen` (the learner's action), `.btn--quiet`, `.btn--lg`, `.k` key hint | hover (sunk), focus-visible (2 px pen outline, 2 px offset), active (80 ms), disabled (45%, not-allowed); key hints hidden on phones |
| Segmented control | `.seg > button[data-active]` | active = ink fill, `on-pen` text; disabled inside a locked lab |
| Switch | `.switch[data-checked]` | off/on (on = pen) |
| Slider | `.slider` using Effect UI's `--slider-thumb-position`, `--slider-indicator-start/size` | idle, hover, dragging, disabled |
| Status glyph | `.st[data-s]` | `new` (hollow ink ring), `started` (half-filled pen ring), `learned` (pen ring with pen centre), `mastered` (pen disc, faded by `--r`), `due` (faded disc inside a dashed ring), `current` (double pen ring), `exam` (diamond; filled when passed), `capstone` (square) |
| Sidenote | `.note` (floats into margin), `.note.mine` (your note, pen italic), `label.ref` + `.note-toggle` | wide: always visible; < 1024: numbered notes fold behind their superscript and open on tap |
| Equation | `.eq` + `.eq__n`, `.eq--two` | `data-hot` (mark wash when a symbol is hovered) |
| Listing | `.listing` | line `data-hot`; Copy → "Copied" (specified) |
| Figure / lab plate | `.fig`, `.lab`, `.lab__bar`, `.lab__panels`, `.lab__controls`, `.readout`, `.fig__cap` | `predict` (cover + `data-disabled` controls), `revealed` (prediction line on the plot); live controls re-shade cells in `--dur-slow`, as cuts under reduced motion |
| Socratic exchange | `.qa`, `.qa__turn`, `.qa__mark`, `.qa__ask`, `.qa__meta`, `.qa__follow-tag`, `.qa__shown-tag`, `.idea`, `.fold` | see above |
| Exercise | `.ex`, `.ex__head` (number, type tag, objective), `.attempt`, `.fb` | not attempted, attempting, right first try, right on second try, wrong (named misconception), shown |
| Feedback | `.fb[data-tone=right|wrong]` | 2 px rule + ✓/✗ + bold verdict + explanation; no fill |
| Option | `.opt` | default, hover, pending, checked, struck, `data-verdict=right|wrong` (2 px rule + `YOUR ANSWER` / `CORRECT`) |
| Review card (in lesson) | `.card` | kind (`why`, `what if`, `compute`, `implement`), source, `due sooner` when it came from Show me; Edit · Skip |
| Review session | `.rhead` tick progress, card, your answer, reference, `.grades` | before reveal (answer box open), revealed (reference under a dashed rule with time), graded (`.grade[data-active]`) |
| Grade | `.grade` with interval and `kbd` 1–4 | default, hover, active (pen outline) |
| Table | `.tbl` | secondary columns `.hide-sm` drop on phones |
| Contents row | `.toc li` with leader dots | state glyph, route number badge, target underlined |
| Pager | `.pager` | previous / next with lesson number and minutes |
| Disclosure | `details.more` | closed / open |

## How each thing is drawn

**Labs** are plates in the book: a 2 px ink rule, `LAB attention-lab` and the one insight in
italic on one line, panels side by side, mono readouts under each (`score s.d. 14.6 · row
entropy 0.10 bits`), a controls row under a hairline, then `FIGURE 1` and a caption that says what
to notice. Data is a single grey ramp from paper to ink (`color-mix(in oklab, ink w%, paper)`), so
the figure looks printed; the learner's selection (the "it" row) is outlined in pen, masked cells
are hatched, the cell values are printed in the selected row. Layout and the numbers are computed
by the same kernel at build time (static SVG, readable without JavaScript) and in the page (live).
Full-screen (`lab.html`) puts the prediction in a left column and the plate on the right.

**Inline checks** are the Socratic questions. There is no separate quiz widget in the reading.

**Practice items** look like the exercises at the end of a textbook section: numbered, a mono type
tag (`numeric`, `predict`, `find the bug`, `derivation`, `code`), the objective in italic on the
right, then the problem. Numeric answers allow two tries and keep both (`try 1 ~~128~~ variance,
not standard deviation`). Wrong choices are marked with a red rule, the pen circle turns red, and the
explanation names the misconception in small caps (`MISCONCEPTION: A SOFTMAX IS SCALE-INVARIANT`)
and points back to the lab to check it. The margin explains the grading rule and why each other
option is wrong.

**Review cards entering the queue** close the lesson: "Four cards join your review queue, first
review Friday 18 December", each with its kind, its source section, and a `due sooner` tag if it
came from a question you were shown. **Review sessions** are one card per screen: the prompt, a box
for your answer written before the reveal, the reference under a dashed rule stamped with the time,
then four grades that show the interval each would set (Again < 10 min, Hard 2 days, Good 11 days,
Easy 26 days). Again brings the card back in the same session after a question that leads to it.

**The curriculum map** is an **arc diagram**: the 16 chapters on a baseline in study order, arcs
above for the 21 prerequisite edges, a column of lesson dots under each chapter (large = spine,
small = elite path, dashed = elective), part bands behind and part names along the bottom. Mastery
fills the dots in pen and fades with recall. Pick a target and the route is drawn **in pen through
the dots**, numbered, and listed in a sticky panel with its total time ("7 lessons, 2 h 35 min").
Phones get a vertical version of the same diagram. Under it, the full contents in columns with
leader dots, like a book's table of contents.

**Progress** is a set of small, honest charts, each with a margin note on how to read it: predicted
recall of everything mastered (keep reviewing vs stop today, direct labels, FSRS), reviews due per
day with the 15-minute cap drawn as a dotted line, weak spots as a dot plot on a 50–100% scale with
the 90% target tick, and how the learner answers the lesson's questions (first answer / after a
follow-up / Show me / wrong after the follow-up). The headline is a sentence, not a dashboard:
"32 of 69 spine lessons mastered".

**Exam results** read like a marked script: the score and pass line in the margin, a result per
objective with a dot per item (missed items as red rings), minutes per item, and the missed items
returned **as questions**: your exam answer, then a follow-up question with an answer field; the
explanation opens after you commit.

## Responsive, 375 → 2560

| Width | Layout |
|---|---|
| ≥ 1800 | Body 20 px; rail 16 rem, margin 19 rem; the measure stays 34 em, so wider screens get more air, not longer lines. |
| 1280–1799 | Three columns: rail, measure, margin. |
| 1024–1279 | Rail hidden (lesson contents moves into the running head; not mocked); crumbs stop at the parent; margin stays. |
| 601–1023 | One column. Sidenotes print under their line with a left hairline; numbered notes fold behind their number and open on tap; your notes and the tutor stay open. Lab panels stay side by side down to 761 px with the lab's margin moving under them, then stack. |
| ≤ 600 | Phone. Lesson-start puts Q1 straight after the title; the commit bar is sticky; options go two-up; equations switch to their broken form; key hints disappear; tables drop secondary columns; Today puts the plan before the margin; the map becomes vertical; review keeps its tick progress and grades go 2 × 2. |

No page scrolls sideways at 375, 1100, 1440 or 2560 px (checked with a script over every page).

## Effect UI and performance

- Every component is plain HTML and SVG with classes and `data-*` state attributes, matching Effect
  UI conventions (`data-checked`, `data-active`, `data-disabled`, `data-state`, the Slider's CSS
  variables). No React libraries.
- Everything renders and reads without JavaScript: math is prerendered KaTeX HTML, figures are
  static SVG computed at build. JavaScript islands are the labs (the attention lab's live code is
  3.0 KB, 1.3 KB gzipped), the commit flow and the tutor.
- Weights: `book.css` 10 KB + `tokens.css` 2.6 KB + `katex.min.css` 3.4 KB gzipped; the lesson
  HTML is 20 KB gzipped with all its SVG. The serif is the heavy part (189 KB roman, 159 KB
  italic); see weak spots.
- `font-display: swap`, roman preloaded; every SVG has a `viewBox` and explicit size, so neither
  math nor labs shift the layout.
- Print stylesheet hides chrome and controls; the page prints as the book it imitates.

## Files

| File | What |
|---|---|
| `tokens.css` | All tokens, light and dark (`prefers-color-scheme`, overridable with `[data-theme]`) |
| `book.css` | Components |
| `landing.html` | Landing: "A school for AI that asks before it tells." A real question, a real lab, the whole course, the method, what it will not do |
| `today.html` | Today: fourteen reviews, then lesson 5.4 and the question it opens with |
| `map.html` | The arc-diagram map, route to 6.6 RLHF, full contents |
| `track.html` | Chapter 5 opener: the question the chapter answers, each lesson's opening question, chapter exam, Part IV capstone rubric |
| `lesson.html` | **5.3 Scaled dot-product attention**, completed state: the full Socratic sequence (Q1 wrong → Q1′ → revised; Q2 short text; Q3 Show me; The idea), §1–§4, eq. (1)–(3), Listing 1, the lab with prediction revealed, Q5 follow-up from the prediction, the tutor thread, practice with numeric and choice items and a wrong-answer explanation, four review cards, sources |
| `lesson-start.html` | The same lesson at minute one: Q1 open, nothing committed, the fold, Show me, the tutor's pre-commit state |
| `lab.html` | Full-screen lab in its predict-before-you-touch state |
| `review.html` | A review session, card 7 of 14, revealed and graded |
| `exam.html` | Chapter 4 exam result with missed items returned as questions |
| `progress.html` | Progress |
| `shots/` | Screenshots at device scale 2: every page at 1440 px light and dark; lesson, lesson-start, review, today and map at 375 px (lesson also dark); `lesson-start-375-light-viewport.png` (the sticky commit bar as a phone shows it); lesson at 1100 and 2560 px (viewport) |
| `fonts/`, `katex/` | Font files used, with licences |
| `_src/` | The generator: `node _src/build.mjs [page…]` rebuilds the HTML. Needs the `katex` npm package (set `KATEX_PATH` to its directory). Content and learner state are in `data.mjs`; figures in `figs.mjs`. |
