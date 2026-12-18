# Judgement: Margin, Derive and Charted

Three directions, each mocked as a set of static pages: A "Margin" (`direction-a-textbook/`),
B "Derive" (`direction-b-instrument/`) and C "Charted" (`direction-c-atlas/`). Every page was rendered at
1440, 1024 and 375 px wide, light and dark, at device scale 1, and measured in the browser. The
numbers below come from those renders, not from the READMEs. Where a README states a measurement, it
was checked; the results are in [README claims checked](#readme-claims-checked).

## Decision

**Ranking (out of 120):** A Margin 94, B Derive 91, C Charted 87.

**Base: A, Margin.** A learner spends most of their minutes inside a lesson, and A's lesson is the
only one that draws the Socratic step as `learning-system.md` §2.3 specifies it: a wrong answer, its
follow-up, then the original question asked again, with the first answer struck through and the
revised one dated (`lesson.html`, Q1 → Q1′ → "changed after Q1′", shot 01). Its pages are documents
first: real HTML text, a 106-link contents list under the map, 12.6 KB of its own CSS and 1.3 KB
of JS (gzipped). That maps onto Effect UI SSR with islands only where the spec puts them (`::Ask`,
`::Lab`). Its faults can be fixed where they sit: the font weight, small tap targets, copy that
contradicts the spec. B's and C's faults are in their structure. B's map and track graph are
images with no links, and its fixed status bar makes the lesson scroll sideways at 1024. C puts
32–36 KB gzipped of inline map SVG on most pages, sets map labels at 8 px, and makes the map the
identity.

**The criteria that decided it.** A leads on Socratic visibility (9 against 8 and 7),
accessibility (7 against 6 and 5) and typography (9 against 7 and 8). The gap to B is three
points. B's lab (`lesson.html`, lab `gradient-descent-3d`) is the best single component in the
set and is borrowed whole. C wins the daily loop, retention and distinctiveness, and its Today page
supplies the copy the base's Today lacks.

**Name: Derive.** Reasoning is in [Name](#name).

## Synthesis brief

This is the brief for the refinement designer. Build the final system on Margin's tokens, type and
page structure. Take the borrowed elements below, in Margin's visual language, unless a line says
otherwise.

### Keep from Margin

- The lesson as a typeset dialogue: hanging labels in the left margin (Q1, YOU, Q1′, SHOWN),
  learner answers in the pen blue, a struck first answer with "changed after Q1′" when the learner
  revises (`lesson.html`, shot 01).
- The commit button that names the choice: "Commit (b) trophy" (`lesson-start.html`, shot 03).
- The lab's prediction drawn on the result, and the next question opening with
  "YOU PREDICTED 0.5; THE LAB SAYS 1.00" (`lesson.html`, Q5, shot 02).
- The tutor and side notes in the right margin, each anchored to the paragraph it concerns
  (`lesson.html`).
- The phone lesson start: Q1, its options and a sticky Commit bar inside the first 812 px
  (`lesson-start.html` at 375, shot 03). Neither B nor C manages this.
- The map as an arc diagram with the full contents below it as HTML links (`map.html`).
- The Today headline form: "Fourteen reviews, then lesson 5.4. About 35 minutes. When both are
  done, so are you for today." and the "It opens with" preview of the next lesson's first question
  (`today.html`).
- The review in focus mode: answer typed before the reveal, grades labelled with their intervals
  and keys (`review.html`).
- The exam result that returns missed items as questions, not as answers (`exam.html`).
- The type: Source Serif 4 with real small caps, old-style figures and hyphenation, 19/30.4 at a
  measured 64 characters per line at 1440. Only A's font files carry `smcp`, `c2sc` and `onum`;
  B's and C's serif subsets carry none of them.

### Borrow

| # | Element | From | Why | How it lands in the base |
| --- | --- | --- | --- | --- |
| 1 | Lab frame: prediction placed on the plot or typed, a "prediction vs measurement" block that breaks the miss down ("1.37 of the miss is in θ₂"), a challenge that says why an attempt failed ("✕ 123 steps · Across-valley factor \|1 − 20 × 0.098\| = 0.96"), a learning-rate fader with the unstable range hatched, a transport with step counter | B `lesson.html`, lab `gradient-descent-3d` (shots 05, 06) | The only drawn challenge and the only 3D lab. Decisions L5 makes a passed challenge mastery evidence, so the challenge needs a designed home. | Draw it as one of A's plates: paper, ink hairlines, A's figure caption. Learner marks in the pen blue. Mono only for numbers and keycaps. A single-hue ramp for the surface, not B's orange. |
| 2 | Prediction commit on a 2D top view: "Place your mark on the map or type it", arrows nudge, Enter commits | B `lesson.html`, Q3 | It is the sketch commit of §2.6, it works by keyboard, and it gives every 3D lab a path that needs no WebGL. | Standard input for any lab prediction that is a point. |
| 3 | The sealed-content manifest: "Sealed until you commit Q4 · 2 paragraphs · 1 equation · 1 side note · about 2 min" | B `lesson.html`, Q4 (shot 06) | Tells the learner what the commit opens, in facts. | Replaces the ghost lines inside A's fold. Keep A's dashed tab. |
| 4 | The reason the reviews come first: "The reviews come first: six places you know are fading, and two of them sit on the road to Attention." and the close "That is the day." | C `today.html` (shot 10) | It answers the question a learner has at the top of Today. A's Today states the plan but not the reason. | One sentence under A's headline. Rewrite "places" as lessons. |
| 5 | Seven-day review load with a plain reading: "Cards per day. A new lesson adds about 4. Sunday is light: a good day for the Attention lab." | C `today.html` | Lets a learner plan without a dashboard. | A's right column, under "Where you are". |
| 6 | How a step went, drawn: filled marker for first try, a ring with a short detour loop labelled "1a" for a follow-up, dotted for shown; rail line "detour via 1a / shown / predicted l o" | C `lesson.html`, route gutter and rail (shot 09) | Shows the questioning record at a glance, and does it by shape, so it survives colour blindness. | Markers sit in A's label column next to Q1, Q2. No second vertical rule. |
| 7 | "If you stopped reviewing today" small multiples and the headline "31 places charted. Six are fading; none is lost." | C `progress.html` | Shows forgetting as a forecast the learner controls, without blame. | Drawn on A's arc map, four multiples. Headline in A's form: "32 of 69 spine lessons mastered. Six are fading; none is lost." |
| 8 | "This card refreshes": recall now 0.87, after Good 0.99 | C `review.html`, right column (shot 12) | Makes the value of one review visible. | One line of text and a bar under A's card, not a map inset. |
| 9 | Exam in progress: navigator grouped by objective, working pad, calculator, and "No Show me, no tutor and no marking until you finish. That is what lets a pass mean something." | C `exam.html` | A draws only the result. | A's exam page gets this state ahead of its result. Fix item count and cooldown (must-fix 6). |
| 10 | Tutor scope, stated in the panel: "Asks before it tells. Sees §1–§2 and your answers to Q1–Q3. Q4 is open, so it will not give Q4's answer." plus "Optional, off by default. Runs on your own API key from Settings" | B `lesson.html` tutor (shot 06) | Tells the learner what the tutor can see and will refuse before they ask. | Header of A's margin tutor. Merge with C's "Grounded in: Q1–Q3 · Lab 1 · §1". |
| 11 | Keyboard model: J and K for next and previous question, R and L on Today, 1–4 for grades, `?` for a key sheet | B `today.html`, `lesson.html`, `review.html` | One consistent set across pages. A prints keys but has no question navigation or key sheet. | Keycaps on primary buttons only, as A does now. Draw the `?` sheet (not drawn by anyone). |
| 12 | Storage status: "Local · saved 14:02 · sync off · target retention 0.90" | B status bar, every page | The spec is local-first; the learner should be able to see where their work is. | A line in the lesson foot and in Settings. In the running head only when something needs attention (sync error, unsaved work). Never a fixed bar (see must-fix 10). |
| 13 | "Your answers this week": one cell per question, first try / after follow-up / shown / open | B `today.html`, right column | A record of the questioning that grades nothing. | Progress, under A's "How you answer the lesson questions". |
| 14 | Lesson close: "Your chain in this lesson" table and the "From your mistake" card | B `lesson-end.html` | A has no lesson close page. | A's lesson foot. Show card fronts only (must-fix 9). |
| 15 | Map key state "Learned, check pending" | C `map.html` key | The nearest any direction comes to the spec's Learned → Retained → Mastered states. | One legend for all lesson states (see Screens nobody drew). |
| 16 | "Show as a table" under each progress chart | C `progress.html` | A data alternative for every chart. | Every chart in Progress and Today. |
| 17 | Fail state on the exam result | B `exam.html` | Only B draws a fail. | A's result page, with spec numbers and Repair tasks (must-fix 6). |

### Drop from Margin

- The 120 px date "17" on Today. It fills the left column with what the running head can say.
- The interleave strip on Today as drawn. Its labels wrap so "· 3" falls under the band
  (shot 04). Use a sentence ("Interleaved: 3 from chapter 1, 2 from chapter 3, 5 from chapter 4,
  4 from chapter 5") or a strip with labels above it.
- The ghost lines inside the fold, replaced by borrowing 3.
- The ✓ after follow-up answers ("10 ✓" under Q1′). Follow-ups are answered, never graded
  (§2.3, `type FollowUp … // answered, never graded`).
- Every line that says Show me changes the schedule (must-fix 2).
- "a lab in your hands within two minutes" on the landing page, until the lab question is step 2
  (must-fix 4).
- IBM Plex Mono italic and Plex Mono 500. With the serif fixes in must-fix 22 this leaves three font
  files.
- The landing heading "No streaks, no confetti, no account". It is a triad for rhythm; say what the
  school does instead.

### Conflicts and how to resolve them

1. **B's dark instrument lab inside A's paper book.** Keep B's structure and data, not its skin.
   The lab plate uses A's tokens in both themes. The 3D surface is a ramp of A's ink, the learner's
   mark and trace are pen blue, and red is kept for the unstable range only.
2. **Today is home; C puts a map on it.** Today stays the home page. Take C's sentence about why
   the reviews come first, not its map inset, whose labels render at 5.5–7 px. The map is one click
   away in the running head.
3. **A's arc map or C's topographic sheet.** Keep A's arc diagram and its HTML contents list. It is
   reachable by keyboard and screen reader, and the page weighs 244 KB in total against C's
   441 KB; C also repeats 32–36 KB gzipped of map on Today, Review, Track and the lesson start.
   Take C's retention encoding (fading ring, "learned, check pending", the stop-reviewing
   forecast), not its relief. C's sheet is the most memorable drawing
   in the set; it does not survive 375 px, where 201 of 204 labels are under 11 px.
4. **C's route gutter and A's margin labels both use the left margin.** One column: A's label,
   with C's state marker beside it. The detour loop is drawn inside that column.
5. **B's always-on status and A's quiet chrome.** Status lives in the lesson foot and Settings and
   rises to the running head only when it needs the learner (borrowing 12).
6. **Grade names.** C renames them "Missed it / Partly / Got it / Easily". The spec's ratings are
   Again, Hard, Good, Easy (`learning-system.md` §0). Keep the spec's names with intervals, as A
   does, and put B's one-line descriptions under each button.
7. **Keys printed everywhere (B) against a quiet margin (A).** Keycaps on primary buttons and in
   the `?` sheet. B's transport key hints appear only in the full-screen lab.
8. **Tutor placement.** All three put it in the margin on desktop. On phone it is a bottom sheet
   (B's README says so; nobody drew it). The floating tutor button in C covers Q1 at 375 and must
   not be copied.
9. **Numbers that differ between directions** (lessons: A 97, B 111, C 101; placement: 40, 40 and
   20 minutes; exam: 24, B's 75% pass mark, C's 18 items). These are not design choices. Use
   `learning-system.md` and the curriculum.

### Must-fix

Severity 1 means the mock teaches the wrong product. Severity 2 fails WCAG 2.2 AA or breaks
layout. Severity 3 is budget or copy. Fix all three severities in the base, and in anything
borrowed.

**Severity 1: contradicts the spec**

1. **Mastery is stated as three days, in all three.** A `landing.html` "Mastered means you still
   knew it at least three days later", A `lesson.html` "It is mastered after a successful review
   at least three days from now"; B `progress.html` "mastered = recalled ≥ 3 days after learning";
   C `landing.html` "A place counts as mastered only after you recall it three days later", C
   `lesson.html` "counts as mastered after a good review 3 or more days from today". The rule
   (decisions #6, `MASTER_GAP`) is an auto-graded, unhinted answer at least 7 days after learning.
   Three days is `Retained`.
2. **Show me changes the schedule, in all three.** A `lesson.html` margin "this one is due
   tomorrow" and card tag "due sooner", A `lesson-start.html` "The question comes back in review",
   A `landing.html` and `progress.html` "sooner"; B `progress.html` "Shown questions come back
   sooner"; C `lesson.html` "Recorded: this step comes back in review on Saturday", C
   `lesson-start.html` "the step returns in review". §2.3: Show me "changes no schedule and no
   mastery level". It is recorded for the lesson close and the tutor. Say that.
3. **The follow-up loop.** After a follow-up the original question is asked again (§2.3, transition
   from `FollowUp`). B goes from the follow-up to "Stated plainly" and grades the follow-up
   "✓ BOTH · Q2 recorded: A, then follow-up" (`lesson.html` Q2, shot 07). C goes from "1a" to
   "Stated plainly" (`lesson.html` Q1, shot 09). A gets the loop right but puts ✓ on the
   follow-up answer.
4. **The lab arrives late.** §1, stage 2: the lab's prediction step comes by step 2 at the latest.
   A puts it at Q4, B at Q3, C at Q4. Move the lab question to Q2 and redraw the lessons around it.
5. **Free-text answers have no self-match.** §2.2: after a free-text commit, "Which is closest to
   what you wrote?" with the paraphrases shuffled and "Something else". No direction draws it.
   C's "You wrote" box (`lesson.html` 1a) is the right start.
6. **Exam rules.** B `exam.html` and `track.html` "pass mark 75%" (spec 0.80, plus every lesson
   ≥ 0.50); B `exam.html` "9 cards added for the 4 items you missed"; A `exam.html` "below the 80%
   each objective needs to count as shown. Its cards are now in your review"; C `exam.html` "6 of
   18 answered" and C `track.html` "Retake after 3 days". The spec (§6.3): 24 items, about 40
   minutes, exam answers never touch FSRS, a failed objective below 0.5 gets a Repair task, retake
   after 48 hours.
7. **Nothing locks except exams.** C's map draws a "Needs earlier places" state with the class
   `locked`, and its README calls it Locked. Lessons warn and stay open. Draw it as a warning on a
   place that still opens.
8. **Calibration is not the spec's.** B shows grade calibration and C shows predicted against
   actual recall. §7's calibration is self-rated success on recall cards against graded success on
   item cards for the same objectives, with the line "Try typing your answer before revealing."
9. **B shows card backs at the lesson close.** `lesson-end.html` prints the answers of the cards
   about to enter review, which spoils their first retrieval. Show fronts only.

**Severity 2: accessibility and layout**

10. **B scrolls sideways at 1024.** `lesson.html` (page 1266 px wide), `lesson-end.html` (1156) and
    `map.html` (1191). The cause is the right half of the fixed status bar, "J K next / previous
    question ? keys v0.1.0 · MIT · CC BY-SA 4.0" (shot 08). Fails 1.4.10 at that width.
11. **Answer options cannot be reached by keyboard, in all three.** The options are `li` or `div`
    elements, most with `role="radio"` and none with `tabindex`. In C `lesson-start.html`, Tab goes
    from the summary straight to "Commit answer A". Build options as native radio inputs in a
    `fieldset` with a `legend` holding the question.
12. **Maps without links.** B `map.html` and `track.html` and C `map.html` put every lesson inside
    an SVG with `role="img"` and no links. C's "List" toggle is not drawn. A's contents list is the
    model.
13. **Text too small.** C `map.html`: 210 of 215 labels under 11 px at 1440 (most at 8–8.5 px) and
    201 of 204 at 375 (shot 11). C `today.html` inset labels 5.5–7 px. B `map.html`: 165 labels at
    10.5 px condensed mono, and 10 px mono labels across B. Floor: 12 px for any label a learner
    must read.
14. **Tap targets under 24 px at 375.** A `lesson.html` 13, `track.html` 11, `progress.html` 8:
    footer links 20 px tall, rail links 21 px, the side-note reference 13 × 26, the wordmark 17 px
    on `review.html`. Some may pass 2.5.8's spacing exception; make them 24 px and stop relying on
    it. B has 0–1 per page, C 1–2.
15. **Structure.** No skip link anywhere. No `aria-live` region anywhere, so commits, reveals and
    lab readings are silent; C `lab.html` claims "Screen readers hear each merge as it happens"
    with nothing behind it. No `<main>` on B `lesson.html` and `lesson-end.html`. No `h1` on A
    `review.html`; B `exam.html`, `review.html`, `lesson-end.html`; C `exam.html`, `review.html`,
    `lab.html`.
16. **Contrast failures in rendered text.** A breadcrumb "/" 3.32:1 (light) and 3.38:1 (dark); A
    struck option "(b) trophy" 4.25:1 at 19 px; B ruler minutes `.tl` 3.60:1 at 9.5 px; B "$"
    prompt 3.35:1; C `.muted` "objective 1 · 4 min" 3.94:1 at 12 px.
17. **Grades below the fold.** C `review.html` at 1440 × 900 (shot 12), and on phone in all three.
    The grades are the one action on the page. B and C also keep the tab bar on screen during a
    review.
18. **Phone lesson start in C.** Q1's options are below the first screen and the floating tutor
    button covers Q1's text (`lesson-start.html` at 375).
19. **Wrong current page.** B and C highlight "Map" in the top navigation and the phone tab bar
    while a lesson is open.
20. **A Today strip.** Labels wrap outside the band (shot 04); see Drop.
21. **Colour vision.** Under a deuteranopia simulation C's red spine and green "known" wash both
    turn olive, and the ochre fading ring on a green disc is hard to see. The spine survives by
    width and casing. Give "fading" a shape as well as a colour. A and B carry right and wrong with
    words ("YOUR ANSWER", "CORRECT", ✗), which holds.

**Severity 3: budget and copy**

22. **Fonts.** The architecture allows three WOFF2 files. A ships five (394 KB: serif roman
    189 KB, italic 159 KB, three Plex Mono files of about 15 KB each); B four (198 KB); C four
    (383 KB). A's roman subset carries the `opsz` axis and 553 glyphs. Instance the optical sizes you
    use or drop the axis, keep `smcp` and `onum`, cut the mono to one file, and aim at about 250 KB
    for three files. KaTeX adds 2–4 files on lesson pages in all three; count them in the budget or
    subset KaTeX's fonts to the glyphs the lessons use.
23. **C's map on every page.** `today.html`, `review.html`, `lesson-start.html`, `track.html` and
    `map.html` each weigh 32–36 KB of HTML gzipped, most of it inline map SVG with a
    `feGaussianBlur` filter; `landing.html` is 138 KB and `progress.html` 114 KB. This matters only
    for what is borrowed: keep any map drawing on the map page, as a cached asset.
24. **Copy against `02-voice.md`.** B `review.html` "The card does not simply repeat" ("simply" is
    banned). C `lab.html` "The controls unlock" ("unlock" is banned). C `landing.html` "just before
    you would forget it" and C `lesson.html` "What you just ran" (the lint will reject "just"). A
    `landing.html` "No streaks, no confetti, no account" (reflex triad). B `landing.html` "to the
    level of the people who train and ship frontier models" (a promise, not a fact on the page).
    B `lesson-end.html` button "Start ml.sgd" (an id where a title belongs).
25. **Claims that are false.** B `landing.html` datasheet "JavaScript per lesson < 60 KB gzip"
    (the architecture's framework baseline alone is 103 KB). C `landing.html` file tree
    "lesson.md, lab.ts, cards.yaml, sources.bib" (the architecture has `practice.ts`, flat
    frontmatter and no YAML). A `landing.html` "a lab in your hands within two minutes" (the lab is
    Q4).
26. **C's reduced-motion block** zeroes every duration token except `--d-press` (80 ms).

### Screens nobody drew

Draw these in the base before build. Each line says where it lives.

- **Settings** (running head, gear). Theme; target retention; daily review budget, new cards per
  day and placed cards per day; sync on or off and the sync words; tutor provider, key and endpoint;
  "keep my typed answers" with an erase button; export and import. No direction has a Settings page,
  yet B and C put a settings icon in the header and B's tutor sends the learner there.
- **First run.** Landing → "Where to start" probe (10 minutes, 2 items from each of `math`,
  `code`, `ml`, `dl`, `tf`) → its result with a recommendation to prove tracks → empty Today,
  Map and Progress. Empty Today says what to do first in one sentence.
- **Prove a track.** Start screen, a block in progress (no hints, no feedback), stopping at a block
  boundary, the result per lesson, the 24-hour retest notice, "Proved" on the map.
- **Exam start, submit and locked states.** The start screen with "The timer pauses when you leave.
  The exam measures you, not the clock." (§6.3), the submit confirmation with flagged items, the
  exam unavailable until every lesson is learned (say which lessons remain), the 48-hour cooldown,
  and an abandoned exam.
- **Exam fail** with Repair tasks per objective. Only B draws a fail, with the wrong rule.
- **Lesson states and their legend:** Opened, Completed (with §5.3's line "Completed. One objective
  still needs a correct answer: …"), Learned, Proved, Retained, Mastered, and the fading flag. One
  legend, used on Map, Track, Today and Progress.
- **Lesson edges.** The missing-prerequisite warning on open, the note that a prerequisite is
  fading, the lesson close when an objective is still below Practised, a Repair task, and the
  free-text self-match (must-fix 5).
- **Tutor states.** On phone as a bottom sheet; a refusal ("Q4 is open, so it will not give Q4's
  answer"); waiting for a reply; key missing or rejected; hosted budget spent (§9.3); a reply hidden
  by the leak filter ("The tutor's reply gave the answer away, so it is hidden.", §9.5).
- **Review edges.** A leech card and its repair, the session that reaches the daily budget ("Done
  for today's budget. 12 more are due. Keep going (12 cards, about 4 min)", §4), a mixed set, and
  Today after a long absence ("You were away 41 days. …", §4).
- **Calibration** as §7 defines it (must-fix 8).
- **Sync and storage.** A sync conflict and its merge, import with rejected lines ("… here, 0
  rejected"), export done, storage full.
- **Offline, error and 404.** A lesson opened offline that has not been cached; a lab that failed
  to load; a 3D lab on a device without WebGL (borrowing 2 is the fallback).
- **Capstone.** Submission, rubric, the receipts the learner attaches, and the portfolio export.
- **Search results** (all three draw the search field, none the results) and the **`?` key sheet**.
- **B's missing pages.** B has no `lab.html` (full-screen lab) and no lesson start. The borrowed
  lab needs a full-screen state drawn in the base.
- **The real 3D lab.** Every 3D drawing is a static SVG (B's has about 1,000 paths). Draw the
  loading state of the lazy three.js chunk (≤ 180 KB) and what shows before it arrives.

### Name

**Derive.** The name says what the school asks of the learner: work it out before you are told.
It reads as an instruction on the page ("Derive it, then read on") and fits the lesson's first
question as well as the exam. It does not depend on a visual metaphor, which matters because the
final design keeps Margin's book and drops Charted's map. "Margin" names the column where the tutor
sits, not what the school does, and the word is used in finance and in machine learning with other
meanings. "Charted" commits the school to a map that will not be the home page. "Zero to Frontier"
describes the scope, is long, and makes the kind of promise the voice avoids: the frontier moves,
and the title claims the learner will reach it. This judgement has not checked trademarks, domains
or package names for "Derive"; do that before the export format id (decisions #14) is renamed.

## Scores

1–10 per criterion. Evidence for every cell is in the next section.

| # | Criterion | A Margin | B Derive | C Charted |
| --- | --- | :-: | :-: | :-: |
| 1 | Socratic learning visible | **9** | 8 | 7 |
| 2 | Daily loop clarity | 8 | 7 | **9** |
| 3 | Depth signalling | **9** | **9** | 8 |
| 4 | Retention visible without guilt | 8 | 8 | **9** |
| 5 | Labs (predict, reveal, explore, challenge; 2D and 3D) | 6 | **9** | 7 |
| 6 | Typography and reading comfort | **9** | 7 | 8 |
| 7 | Colour as meaning, contrast, colour vision, both themes | **8** | **8** | 7 |
| 8 | Phone at 375 | **7** | **7** | 6 |
| 9 | Accessibility beyond contrast | **7** | 6 | 5 |
| 10 | Performance and buildability in Effect UI SSR | 7 | **8** | 5 |
| 11 | Copy against `02-voice.md` | **8** | 7 | 7 |
| 12 | Distinctiveness without slop | 8 | 7 | **9** |
| | **Total (of 120)** | **94** | **91** | **87** |

## Evidence

### 1. Socratic learning visible

- **A 9.** `lesson.html` Q1 shows the whole step in type: "(b) trophy" struck, the follow-up Q1′
  answered, then "(d) too … changed after Q1′" (shot 01); the landing headline is "A school for AI
  that asks before it tells." Loses a point for the ✓ on the follow-up and the lab at Q4.
- **B 8.** `lesson.html` Q4's sealed manifest and Q3's "prediction vs measurement" make the commit
  and its consequence visible, and the landing hero is a lab waiting for a prediction; but Q2 grades
  the follow-up "✓ BOTH" and never asks the original again (shot 07).
- **C 7.** `lesson.html`'s route gutter records every step by shape and the follow-up shows "You
  wrote" (shot 09), but the follow-up leads to "Stated plainly" without the re-ask, and the landing
  leads with "The field of AI as a map", not with questioning.

### 2. Daily loop clarity

- **A 8.** `today.html` "Fourteen reviews, then lesson 5.4. About 35 minutes. When both are done,
  so are you for today." passes a five-second read; the interleave strip breaks (shot 04) and the
  page never says why reviews come first.
- **B 7.** `today.html` has a numbered plan with keys and "Then you are done for today. Tomorrow:
  11 reviews, about 6 minutes.", but four counters, eighteen track chips, two charts and a weak-spot
  list compete with it.
- **C 9.** `today.html` "12 reviews, then Tokenization." with the reason, "That is the day.", and
  a seven-day load that reads "Sunday is light" (shot 10).

### 3. Depth signalling

- **A 9.** `lesson.html` objectives "Derive why the variance of q·k grows with d" and "Implement
  causal attention in PyTorch from memory", numbered equations, sources with arXiv ids.
- **B 9.** `lesson.html` objectives with verbs, the Hessian side note, code with its printed output
  "→ 48.0 # 3 → −6 → 12 → −24 → 48", and `today.html` "phase 2 of 10 … about 46 / 190 hours".
- **C 8.** `map.html` shows the whole field to the frontier regions, but the drawn lesson
  (Tokenization) is the lightest topic of the three and the track page is thinner on objectives.

### 4. Retention visible without guilt

- **A 8.** `today.html` "Recall on reviews 91%, target 90%. The scheduler is holding." and honest
  progress charts; the Show me lines ("due sooner") turn a free action into a cost.
- **B 8.** `today.html` recall over 30 days against the 0.90 target and due cards for 14 days,
  calm in tone; reads more like a dashboard than a reassurance.
- **C 9.** `progress.html` "31 places charted. Six are fading; none is lost." with the
  stop-reviewing multiples, and `review.html` "This card refreshes" recall 0.87 → 0.99 (shot 12).

### 5. Labs

- **A 6.** `lab.html` and `lesson.html` cover the unscaled panel until the prediction is committed
  and then draw "you predicted 0.5" on the result (shot 02); no challenge and no 3D lab anywhere.
- **B 9.** `lesson.html` lab `gradient-descent-3d`: prediction placed on a top view, a 3D surface
  with the learner's mark and the measured step, the miss broken down, three optimiser channels, a
  transport and a challenge with a computed failure reason (shots 05, 06); no full-screen page.
- **C 7.** `lab.html` BPE: a prediction panel with "Commit prediction: l o", a locked transport, and
  `lesson.html`'s record "You predicted l o / Then you counted e s"; no challenge, no 3D.

### 6. Typography and reading comfort

- **A 9.** `lesson.html` body 19/30.4 at 64 characters per line, hyphenated, real small caps and
  old-style figures from a font that carries them; at 375 the measure is 36 characters, on the
  short side.
- **B 7.** `lesson.html` serif body reads well, but most labels are uppercase tracked mono at
  10–10.5 px ("BEFORE READING ON · NOW") and the page mixes three families at once.
- **C 8.** `lesson.html` body comfortable, follow-up panels well set; map labels at 8 px
  (`map.html`) pull it down.

### 7. Colour as meaning, contrast, colour vision

- **A 8.** Near-monochrome with one pen blue for the learner and words on every grader state; the
  breadcrumb "/" (3.32:1) and the struck option (4.25:1) fail. The README's token table checks out.
- **B 8.** Monochrome plus a violet for retention and red for instability, words on every state;
  ruler minutes at 3.60:1 and the "$" prompt at 3.35:1 fail. The README's token table checks out.
- **C 7.** Colour carries the most meaning here (green known, ochre fading, red spine), and under a
  deuteranopia simulation red and green both become olive on `map.html`; `.muted` fails at 3.94:1.
  The README's token table checks out.

### 8. Phone at 375

- **A 7.** `lesson-start.html` fits Q1, options and a sticky "Commit (b) trophy" in the first
  screen (shot 03), and no page scrolls sideways; 13 targets under 24 px on `lesson.html` and a
  6,656 px tall map.
- **B 7.** `lesson.html` has 0–1 small targets per page and a tab bar, but Q1 starts at the bottom
  of the first screen, map pins are unlabelled squares, and the tab bar stays up in review.
- **C 6.** `lesson-start.html` puts Q1's options below the first screen and its floating tutor
  button covers Q1; `map.html` labels are under 11 px; `review.html` grades are below the fold.

### 9. Accessibility beyond contrast

- **A 7.** `map.html` has a full contents list of 106 links under the diagram; visible 2 px focus
  rings, reduced motion honoured; options not reachable by Tab, no skip link, no live region, no
  `h1` on `review.html`.
- **B 6.** The keyboard model and the one focusable fader are the best in the set; `map.html` and
  `track.html` are images with no links, `lesson.html` has no `<main>`, three pages have no `h1`,
  and the page scrolls sideways at 1024.
- **C 5.** `progress.html` has titled charts and two real tables; `map.html` is an image with no
  links and a List view that is not drawn, labels are at 8 px, `lab.html` promises screen-reader
  announcements it does not have, and three pages have no `h1`.

### 10. Performance and buildability in Effect UI SSR

- **A 7.** Text pages are light (`today.html` 224 KB in total, `lesson.html` 19.7 KB HTML
  gzipped, 1.3 KB of JS) and map to SSR plus `::Ask` and `::Lab` islands; five font files at 394 KB
  break the three-file rule.
- **B 8.** Fonts are the smallest at 198 KB over four files, `map.html` is 120 KB in total, and
  `components.css` is 7.3 KB gzipped; the static 3D drawing makes `lesson.html` 42 KB of HTML
  gzipped, which a lazy three.js island would replace.
- **C 5.** `landing.html` is 543 KB in total with 138 KB of HTML gzipped, every map-inset page
  carries 32–36 KB of SVG with blur filters, and `atlas.css` has fixed 960 px values.

### 11. Copy against `02-voice.md`

- **A 8.** Plain and specific throughout ("When both are done, so are you for today."); the triad
  heading on `landing.html` and the false "within two minutes".
- **B 7.** Mostly precise; "simply" on `review.html`, a promise on `landing.html`, a false JS figure
  in the landing datasheet, and an id on a button.
- **C 7.** "That is the day." is the best line in the set; "unlock" on `lab.html`, "just" twice,
  and a file tree on `landing.html` that contradicts the architecture.

### 12. Distinctiveness without slop

- **A 8.** A typeset book with a pen in it: struck answers, hanging labels, the tutor in the margin.
  The textbook look is familiar; the dialogue makes it this school's.
- **B 7.** The sealed plates, ruler and status bar are its own, but the dark mono interface with
  uppercase labels is the common developer-tool look.
- **C 9.** The topographic sheet with grid references, regions and a red spine road is the most
  memorable page in the set (shot 11). The metaphor leaks into every word ("places", "charted").

## Measurements

### Page weight

HTML gzipped, and total = gzipped HTML + gzipped CSS + the font files the page actually loaded
(KaTeX's included). 1440, light. 1 KB = 1,000 bytes, as the READMEs count.

| Page | A HTML | A total | B HTML | B total | C HTML | C total |
| --- | --: | --: | --: | --: | --: | --: |
| Lesson | 19.7 | 483 | 42.1 | 297 | 41.1 | 498 |
| Today | 4.5 | 224 | 5.7 | 209 | 33.9 | 309 |
| Map | 9.9 | 244 | 10.1 | 120 | 36.3 | 441 |
| Review | 2.9 | 381 | 4.9 | 208 | 35.0 | 358 |
| Progress | 10.3 | 230 | 5.7 | 115 | 114.3 | 519 |
| Landing | 15.1 | 451 | 27.6 | 231 | 138.3 | 543 |

Most of C's HTML is inline SVG: 88–112 KB of raw SVG on each page with a map inset, 599 KB on
`landing.html`, each with `feGaussianBlur`. B's lesson HTML is large because the 3D surface is
drawn as about 1,000 static paths. CSS gzipped: A `book.css` 10.0 KB + `tokens.css` 2.6 KB; B
`components.css` 7.3 KB + `tokens.css` 3.2 KB; C `atlas.css` 15.7 KB (89 KB raw) + `tokens.css` 3.0 KB. JavaScript: A 3.0 KB raw (1.3 KB
gzipped) on the lesson; B and C none. No page in any direction runs an animation on load.

### Fonts (own files, not KaTeX)

| | Files | Bytes | Notes |
| --- | --: | --: | --- |
| A | 5 | 394 KB | Serif roman 189 KB and italic 159 KB, both with `opsz`; Plex Mono 400, 400 italic, 500 |
| B | 4 | 198 KB | Serif roman 51 KB and italic 52 KB (no `opsz`, no small caps), Instrument Sans 57 KB, Martian Mono 38 KB |
| C | 4 | 383 KB | Serif 122 KB and italic 130 KB, Archivo 90 KB, JetBrains Mono 40 KB |

### Layout, targets, focus

| | Sideways scroll | Targets under 24 px at 375 | Options reachable by Tab | Skip link | `aria-live` | Map has links |
| --- | --- | --- | --- | --- | --- | --- |
| A | none at 375, 1024, 1440 | lesson 13, track 11, progress 8 | no | no | no | yes, 106 |
| B | lesson, lesson-end, map at 1024 | 0–1 per page | no | no | no | no |
| C | none | 1–2 per page | no | no | no | no |

All three draw a 2 px focus outline on links and buttons. All three zero their motion tokens under
`prefers-reduced-motion`; C misses `--d-press`.

### README claims checked

| Claim | Result |
| --- | --- |
| A: lesson HTML about 20 KB gzipped | 19.7 KB. Holds. |
| A: `book.css` 10 KB and `tokens.css` 2.6 KB gzipped | Holds. |
| A: serif subsets 189 KB and 159 KB, mono about 15 KB each | Holds. |
| A: no page scrolls sideways at 375 or 1440 | Holds, and at 1024. |
| A, B, C: token contrast tables (spot checks, e.g. A ink-3 on paper-sunk 4.89:1, B sig-correct on bg 4.99:1, C sepia on paper-2 4.57:1) | Hold. The failures above are in rendered elements the tables do not list. |
| B: font sizes 51, 52, 57, 38 KB | Holds. |
| B: 1024–1279 "the lesson rail is hidden" | Drawn, but the status bar overflows by 242 px. |
| C: landing HTML about 138 KB gzipped | 138.3 KB. Holds. |
| C: fonts about 380 KB | 383 KB. Holds. |
| C: "Screen readers hear each merge as it happens" (`lab.html`) | No live region in the page. |

## Shots

In `judgement-shots/`, viewport-sized, device scale 1.

| File | Shows |
| --- | --- |
| `01-a-lesson-followup-reask-1440-light.png` | A Q1: struck answer, follow-up Q1′, revised answer. The base's Socratic step. |
| `02-a-lesson-prediction-on-plot-1440-light.png` | A lab: "you predicted 0.5" on the result; Q5 opens with the prediction and the measurement. |
| `03-a-lesson-start-375-light.png` | A phone: Q1, options and a sticky Commit in the first screen; "The question comes back in review" (must-fix 2). |
| `04-a-today-strip-wraps-1440-light.png` | A Today: interleave strip labels wrap under the band; the "17" ornament. |
| `05-b-lab-predict-vs-measure-1440-dark.png` | B lab: surface, the learner's mark against step 3, miss breakdown, fader with the unstable range. |
| `06-b-challenge-seal-tutor-1440-dark.png` | B: challenge with its failure reason, sealed manifest, tutor scope. |
| `07-b-followup-graded-no-reask-1440-dark.png` | B Q2: follow-up graded "✓ BOTH", then "Stated plainly" without the re-ask (must-fix 3). |
| `08-b-lesson-1024-scrolls-sideways-dark.png` | B lesson at 1024 after scrolling 242 px right; the status bar is the cause (must-fix 10). |
| `09-c-lesson-detour-route-1440-light.png` | C: the "1a" detour loop, "You wrote", then "Stated plainly" (borrowing 6, must-fix 3). |
| `10-c-today-1440-light.png` | C Today: the reason reviews come first, "That is the day.", seven-day load. |
| `11-c-map-label-size-1440-light.png` | C map: the sheet, its key, labels at 8–8.5 px (must-fix 13). |
| `12-c-review-grades-below-fold-1440-light.png` | C review: "This card refreshes"; the grades are below the 900 px fold (must-fix 17). |
