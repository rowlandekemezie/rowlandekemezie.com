# Derive: final design system and screens

This folder is the design system and 38 static screens for Derive, the open-source AI school. It
starts from direction A (the textbook) and takes the parts of B and C that `judgement.md` keeps.
Every page is generated from one dataset, so a number on Today, the Map, Progress and a lesson
agrees with the others. The product name is one constant, `NAME` in `_src/lib.mjs`.

```
node _src/extract-curriculum.mjs   # reads ../../curriculum/*.md, writes _src/curriculum.json
node _src/build.mjs [page …]       # writes the HTML pages and _src/pages.json
node _src/check.cjs [--shots]      # 38 pages × 1440, 1024, 375 × light, dark; shots/ with --shots
node _src/preview.cjs              # the 16 PNGs in preview/
node _src/check-contrast.mjs       # the colour tables below
```

`build.mjs` needs KaTeX 0.16.47 from the repository's `node_modules` (or `KATEX_PATH`) to prerender
math. The pages need nothing outside this folder: fonts are in `fonts/`, KaTeX's CSS and fonts in
`katex/`. `shots/` is in `.gitignore`.

The curriculum changed while this was built (`evals.md` appeared, `tf.language-modeling` went,
`tf.attention` Q1 was reworded). The pages follow the files as of the last build: 18 tracks, 184
lessons (131 spine, 29 elite, 24 elective), about 400 hours in all and 307 on the spine with
builds, 85 lessons with a lab, 9 phase capstones and 2 track capstones. Rebuild to pick up later
edits.

## Principles

1. **The page is a book, the learner writes in pen.** Book text is ink; everything the learner
   did (answers, marks, runs, their own words) is pen blue, set in italic. Nothing else is blue.
2. **Answer before you read on.** Text after an open question stays sealed. The seal says what is
   behind it ("2 paragraphs · 1 equation · about 6 min"), so the cost of Show me is visible.
3. **Progress counts answers, not visits.** States come from `learning-system.md` §5, never from
   page views. No streaks, points, badges or guilt copy.
4. **Numbers come from the spec.** Exams are 24 items and about 40 minutes, pass is 0.80 with every
   lesson at 0.50 or more, retake after 48 hours, Mastered is 7 days, Retained is 3.
5. **Server-rendered first.** Every page is complete HTML. Interactive parts are islands; without
   JavaScript every segment is in the page and every answer group is a native form.
6. **Accessible by construction.** Native radios in a fieldset whose legend is the question, a
   skip link, one `main` and one `h1`, a polite live region on every page, 24 px targets and
   44 px primary actions on phone, 12 px text floor including figure labels.

## Type

Source Serif 4 for everything that is read, IBM Plex Mono for ids, numbers in readouts, code and
keycaps. Three WOFF2 files, 167,488 bytes:

| File | Bytes | What is kept |
| --- | --: | --- |
| `SourceSerif4-Roman.woff2` | 89,852 | `wght` 300–700; `opsz` pinned at 18; 308 characters: Latin-1 and common accents, Greek, sub- and superscript digits, arrows, √ ∞ ≈ ≠ ≤ ≥ ✓; `smcp`, `c2sc`, `onum`, `lnum`, `tnum`, `kern`, `liga` |
| `SourceSerif4-Italic.woff2` | 72,844 | the same, italic (the pen voice) |
| `PlexMono-400.woff2` | 4,792 | one weight; ASCII, arrows, × and the minus sign |

Small caps carry labels (`all-small-caps`, tracked 0.06 em). Old-style figures are on in running
text; tables, readouts and the timer switch to lining tabular figures. The fonts are built by
`_src/fonts/build-fonts.py` (fontTools: instance, subset, WOFF2).

KaTeX is prerendered at build time: no KaTeX JavaScript ships. Its CSS (21 KB) and only the font
files a page uses are loaded, and only on pages with math: the lesson loads 4 files (52 KB),
the lab 2 (42 KB).

Scale (rem, fluid between 375 and 1440): micro 12 (mono only), label and caption 14–15, small
15–16.5, body 17–19 (20 at 1800 and wider), lead 19–23, h3 18–21, h2 23–29, h1 32–50, display 40–76
(landing only). SVG labels are 12 px or more as rendered, not as drawn: figures shown below their
drawn width set larger type (`.contour .t-tick` 14 px drawn, 25 px on phone).

## Colour

Two palettes, each chosen for its ground rather than inverted. Light is warm paper with near-black
ink. Dark is a deep warm grey with cream ink; the pen is a lighter blue so it reads as the same
pen, and washes are lowered so they do not glow. Measured with `_src/check-contrast.mjs`:

| Pair | Use | Needs | Light | Dark |
| --- | --- | --: | --: | --: |
| `ink` on `paper` | body text | 4.5 | 16.40 | 14.81 |
| `ink` on `paper-sunk` | code, inputs, bands | 4.5 | 14.90 | 13.68 |
| `ink` on `paper-raised` | fields, dialogs | 4.5 | 17.41 | 12.78 |
| `ink-2` on `paper` | secondary text | 4.5 | 8.70 | 9.65 |
| `ink-2` on `paper-sunk` | secondary on sunk | 4.5 | 7.91 | 8.91 |
| `ink-3` on `paper` | labels, struck options | 4.5 | 6.07 | 6.51 |
| `ink-3` on `paper-sunk` | labels on sunk | 4.5 | 5.51 | 6.01 |
| `ink-3` on `paper-raised` | placeholders | 4.5 | 6.44 | 5.61 |
| `ink-3` on `pen-wash` | metadata on the learner's wash | 4.5 | 5.35 | 5.24 |
| `pen` on `paper` | the learner's answers | 4.5 | 7.66 | 8.68 |
| `pen` on `pen-wash` | pen on its wash | 4.5 | 6.75 | 6.98 |
| `on-pen` on `pen` | primary button | 4.5 | 8.13 | 8.75 |
| `right` on `paper` | correct | 4.5 | 6.12 | 9.48 |
| `right` on `right-wash` | correct on its wash | 4.5 | 5.46 | 7.66 |
| `wrong` on `paper` | wrong, errors | 4.5 | 5.75 | 8.07 |
| `wrong` on `wrong-wash` | wrong on its wash | 4.5 | 5.01 | 6.71 |
| `wrong` on `paper-sunk` | unstable range label | 4.5 | 5.23 | 7.46 |
| `ink` on `mark` | highlighter | 4.5 | 13.43 | 8.02 |
| `rule-strong` on `paper` | control borders, radio rings, glyph outlines | 3 | 3.72 | 4.08 |
| `rule-strong` on `paper-sunk` | borders on sunk | 3 | 3.38 | 3.77 |
| `rule-strong` on `paper-raised` | field borders | 3 | 3.95 | 3.52 |
| `pen` on `paper` | focus ring, marks on plots | 3 | 7.66 | 8.68 |
| `ink-3` on `paper` | axes and ticks | 3 | 6.07 | 6.51 |

Colour vision: OKLab ΔE × 100, normal / deuteranopia / protanopia / tritanopia (below 10 is hard
to tell apart). Every pair that collapses has a second channel.

| Pair | Meaning | Light | Dark | Second channel |
| --- | --- | --- | --- | --- |
| `pen` vs `ink` | learner vs book | 28/27/29/25 | 20/21/18/19 | pen is italic and labelled YOU |
| `right` vs `wrong` | correct vs wrong | 23/**8**/**6**/28 | 19/**4**/10/23 | ✓ and ✕, and the words CORRECT and YOUR ANSWER |
| `right` vs `ink` | correct vs text | 27/26/28/26 | 18/15/13/17 | ✓ |
| `wrong` vs `ink` | wrong vs text | 34/32/23/36 | 20/17/22/22 | ✕, misconception label |
| `pen` vs `wrong` | prediction vs unstable range | 30/28/23/29 | 20/19/18/23 | dashed line vs hatching |
| `pen` vs `right` | learner mark vs correct | 22/21/22/**5** | 17/15/15/**3** | position and label |

Fading is a shape as well as a colour: reduced opacity and a dashed ring on the state glyph.

## Space and grid

Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96 px (`--s0` to `--s8`). Gutter 20 → 48 px.

The `.book` grid has three columns: rail (14 rem, the lesson's steps or the page's contents),
main column (measure 34 em, about 66 characters) and margin (17 rem, side notes, readouts, the
tutor). Figures and tables can span main and margin (`span-wide`) or the whole width
(`span-all`). Below 1280 px the rail is hidden and the breadcrumb shortens; below 1024 the margin notes fall into
the text after their paragraph; at 600 and under everything is one column, the commit bar and
grade buttons become sticky, and the theme toggle moves to Settings.

## Components

Static means server-rendered HTML that needs no script. Island means it hydrates with Effect UI
and sends the messages named (names only; step messages follow the event types in
`spec/SocraticLesson.tla`: commit, follow, show, pcommit, pskip, presolve).

| Component | States drawn | Render | Messages |
| --- | --- | --- | --- |
| Running head | default, focus (lesson, review, exam, placement), alert (sync failed), due chip 0 and N | static; theme button island | `ThemeToggled` |
| Skip link, live region | hidden, focused; empty, announcing | static | none |
| Storage status line | local, saved, sync off, on, failed | static, updated by the store | `StorageStatusChanged` (in) |
| Button | default, hover, pressed, focus, disabled; pen, quiet, danger, large | static | none |
| Segmented control, switch, slider, field | default, hover, focus, checked, disabled, invalid | static form; island in Settings | `SettingChanged` |
| Answer option | idle, hover, chosen, focus, struck, correct, disabled | static radios | `OptionChosen` |
| Socratic step | hidden, asked, follow-up, asked again, revealed first try, after follow-up, exhausted, shown | island | `StepCommitted`, `FollowUpCommitted`, `ShowMeChosen` |
| Free text and self-match | writing, committed (frozen), "Which is closest", matched, something else | island | `FreeTextCommitted`, `SelfMatchChosen` |
| Fold (sealed text) | sealed with manifest, opening, open; no-JS open | island over static text | `FoldOpened` (out) |
| Margin note | in margin, inline on narrow screens, toggled by its number | static (checkbox) | none |
| State glyph and legend | unseen, opened, completed, learned, proved, retained, mastered, fading, next | static | none |
| Route marker | first try, open, follow-up, shown, exhausted | static | none |
| Arc map and contents list | current, fading arcs, proved; every lesson a link | static | none |
| Lab plate (2D) | predict first, controls inert, running, paused, stepped, challenge failed, passed, diverged, phone, failed to load | island, 25 KB budget | `PredictionPlaced`, `PredictionCommitted`, `PredictionSkipped`, `PredictionResolved`, `LabParamChanged`, `LabRunRequested`, `LabStepRequested`, `LabReset`, `ChallengeAttempted` |
| Lab plate (3D) | poster, loading with bytes, live, no WebGL | lazy island, 180 KB budget | `ViewChanged`, `LabCameraMoved` |
| Fader | value, unstable range hatched, disabled | inside the lab island | `LabParamChanged` |
| Tutor | off, not set up, waiting, reply, refusal, hidden by the leak filter, key rejected, hosted budget spent, help level 1–3; margin panel and phone sheet | island | `TutorOpened`, `TutorMessageSent`, `TutorHelpRaised`, `TutorClosed` |
| Review card | front, typed answer, answer shown, graded; leech, item card, mixed set, budget reached | island | `ReviewAnswerShown`, `ReviewGraded`, `CardSuspended`, `CardReported` |
| Grade buttons | four grades with next intervals; sticky on phone | inside review | `ReviewGraded` |
| Exam | navigator (answered, current, flagged, empty), timer running and paused, pad, calculator, submit dialog | island | `ExamStarted`, `ExamAnswerSaved`, `ExamItemFlagged`, `ExamPaused`, `ExamSubmitted` |
| Result meter and verdict | pass, fail, per-lesson floor | static | none |
| Placement | probe question, Prove block, stop at boundary, results | island | `PlacementStarted`, `PlacementAnswerCommitted`, `PlacementStopped` |
| Data controls | export, import report, import rejected, erase typed answers, twelve words | island | `ExportRequested`, `ImportRequested`, `TypedAnswersErased`, `SyncEnabled`, `SyncDisabled`, `TutorKeyTested` |
| Banner, status, dialog | info, warning, error; key sheet | static; sheet island | `KeySheetOpened` |
| Search | results with matches marked, no results | island over a static index | `SearchQueryChanged` |

## Screens

Revised from the base: `landing`, `today`, `map`, `track` (Transformers), `lesson-start`,
`lesson` (lab at Q2, answered to Q5, Q6 open), `lesson-close`, `lab` (2D), `lab-3d`, `review`,
`exam` (in progress), `exam-result` (pass), `progress`.

New: `settings`; `start` and `start-result` (the 10-minute probe); `prove` and `prove-result`;
`today-empty`, `progress-empty`, `today-away` (41 days away); `exam-start`; `exam-fail` (Repair
tasks, 48-hour retake); `states-exam` (submit with flags, locked with the lessons left, cooldown,
set aside after 24 h); `selfmatch` ("Which is closest to what you wrote?"); `legend`;
`lesson-close-completed` (Completed, not Learned); `states-lesson` (missing and fading
prerequisite, Repair, exhausted, offline); `tutor-phone`; `states-tutor`; `review-done` (budget
reached); `states-review` (leech, item card answered wrong, mixed set); `states-system` (twelve
words, merge, sync failed, import done and rejected, export, storage full, offline); `states-lab`
(predict first, 3D loading, phone, no WebGL, failed); `keys`; `search`; `capstone`; `404`.
Calibration per §7 is on `progress`.

## Measured

`_src/check.cjs`, 38 pages × 3 widths × 2 themes = 228 renders in Chromium, after the last build:

- Horizontal scroll: none (largest `scrollWidth − innerWidth` is 0).
- Tap targets: no control under 24 × 24 px. 52 inline links inside running prose are shorter
  than 24 px, which 2.5.8's inline exception covers. Primary actions on phone: all 44 px or more.
- Keyboard: on every render with an open answer group (36), Tab reaches a radio, the arrow key
  moves and selects, the focus ring shows, and the fieldset has a legend.
- Skip link first and pointing at `#main`; one `main`; one `h1`; a live region: 228 of 228.
- Visible focus on the first five tab stops: all.
- Text under 12 px: 0, SVG labels measured through their scale, KaTeX scripts included.
- Contrast of rendered text: 17,226 text elements checked against their real background, 0 below
  4.5:1 (3:1 for large text). SVG labels, disabled controls and faded elements are not in this
  sample; their colours are covered by the token table.
- Weight (raw / sent, fonts counted at full size): lightest 165 KB / 109 KB (`progress-empty`),
  lesson 394 KB / 247 KB, of which HTML 89 KB / 13 KB, CSS 89 KB / 18 KB, own fonts 167 KB,
  KaTeX fonts 52 KB. The lesson is the heaviest page by bytes sent. The largest HTML is `lab-3d`
  (127 KB raw, 19 KB gzipped), most of it the wireframe poster drawn as SVG lines. CSS:
  `components.css` 62 KB / 12 KB, `tokens.css` 7 KB / 3 KB. Script: one
  414-byte inline theme script; the islands are not built here.
- Banned words (`02-voice.md`): none, except "Easy", the FSRS grade name (review, review-done,
  keys). No exclamation marks.

## Must-fix status

1. Mastery is 7 days: fixed on landing, lesson close, legend and progress.
2. Show me changes no schedule: fixed; the copy says so where Show me appears.
3. Follow-up loop: fixed; the follow-up is answered, not graded, then the question is asked again.
4. Lab by Q2: fixed; the lesson is redrawn around it.
5. Free-text self-match: fixed (`selfmatch`, lesson Q3).
6. Exam rules: fixed (24 items, 0.80 and every lesson 0.50, Repair under 0.5, 48 h, no FSRS).
7. Nothing locks except exams: fixed; a missing prerequisite is a warning on a lesson that opens.
8. Calibration per §7: fixed.
9. Card fronts only: fixed.
10. Sideways scroll: fixed; measured at 0 everywhere.
11. Keyboard options: fixed with native radios.
12. Map links: fixed; the contents list links every lesson, the arc map is a picture beside it.
13. Text size: fixed; 12 px floor measured.
14. Tap targets: fixed for controls; inline prose links rely on the inline exception.
15. Structure: fixed.
16. Contrast: fixed; measured.
17. Grades above the fold: fixed at 1440 × 900 (bottom at 717 px) and sticky on phone.
18. Phone lesson start: fixed; all Q1 options sit above the commit bar on the first screen.
19. Current page: fixed; no main-nav item is current inside a lesson, review or exam.
20. Today strip: dropped; Today uses a week bar chart with a table.
21. Colour vision: fixed; fading has a dashed ring, meanings have a second channel.
22. Fonts: partly. Three files at 167 KB; KaTeX's fonts are counted but not subset.
23. Map weight: partly. The arc map is only on `map` and `track`, but inline (map HTML 18 KB
    sent), not a cached asset.
24. Copy: fixed; lint clean apart from "Easy".
25. False claims: fixed; landing numbers are computed from the curriculum.
26. Reduced motion: fixed; every duration token is 0.

## Contradictions found

1. Track exams: each curriculum file has its own "Boss exam" (math: 70 minutes, 28 items, pass
   75%). `learning-system.md` §6.3 says 24 items, about 40 minutes, pass 0.80. Followed §6.3.
2. `labs.md` §3.1 goes from a follow-up straight to the explanation; §2.3 asks the question
   again. Followed §2.3.
3. "Every lesson in the track learned" (exam availability) would block a spine learner on elite
   and elective lessons. Read as every lesson on the learner's path.
4. `judgement.md` asks for a sync conflict screen, but merge is a set union with only settings
   last-writer-wins. Drew the merge result instead.
5. §6.3 says the result shows the learner's answer and the right one; the judgement keeps A's
   missed items as questions. Each missed item is a question first, with "Try it again, then show
   the answer".
6. Borrowing 9 groups the exam navigator by objective; the pass rule is per lesson. Grouped by
   lesson.
7. `01-outcomes.md` and §1.2 give a lesson 25–40 minutes; `tf.attention` is 25 reading plus 25
   practice. Showed 50.
8. `architecture.md` says localStorage in two places and IndexedDB in another. The pages say
   "this browser".
9. `02-voice.md` bans "easy"; FSRS names a grade Easy. Kept the grade name.
10. The judgement's progress mock says "of 69"; the spine has 127 lessons. Used 127.
11. The curriculum gives five Socratic steps; with the lab prediction the lesson has six
    questions. Numbered Q1–Q6.
12. The lab question at Q2 uses the 10-step point-placement version of `lr-edge` (η 0.035), not
    the `labs.md` wording. My own variant, following borrowing 2.

## Weakest spots

- Islands are drawn, not built: the message names above are a proposal, and the JS budgets are
  not measured.
- The 3D view is a static wireframe poster; the three.js scene is not drawn.
- KaTeX fonts are not subset, and the arc map ships inline.
