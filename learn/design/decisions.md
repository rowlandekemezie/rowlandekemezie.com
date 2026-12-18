# Decision log

Decisions made by the lead during design, with the reason. Items marked **for the author** wait
for Rowland.

## From `learning-system.md` §11

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| 1 | FSRS-6 or FSRS-5 | FSRS-6, pinned to one reference release, and differentially tested against `ts-fsrs` (open-spaced-repetition's TypeScript implementation, npm 6.0.1) | Our scheduler is an Effect-native pure module; the reference implementation is the test oracle, which also covers the formulas the designer wrote from memory. |
| 2 | Personal FSRS parameters | Not in v1 | Needs months of a learner's data; the settings schema already leaves room. |
| 3 | localStorage or IndexedDB | IndexedDB, with checkpoints and compression | ~9 MB of events a year for a daily learner exceeds localStorage's ~5 MB. `architecture.md` updated. |
| 4 | End-to-end encrypted sync | Yes | The server never needs to read progress; the sync key derives the encryption key. |
| 5 | How the AI tutor is offered | **For the author.** Default: bring-your-own-key and local models at launch; hosted endpoint off. | Hosting costs about $60–200 a day per 1,000 active learners. Whether to fund that on rowlandekemezie.com is the author's call. |
| 6 | Mastery needs an auto-graded, unhinted answer ≥ 7 days after learning | Keep. Outcome reworded: 3 days is necessary, not sufficient. | Stronger evidence of durable learning; the outcome was a floor. |
| 7 | Lessons warn, exams lock | Yes | Locking lessons punishes people who know more than the graph assumes; exams are where the claim of mastery is made. |
| 8 | Response time out of ratings | Yes | Too noisy across devices and reading speeds. |
| 9 | 4–6 core cards per lesson, 8 new cards a day | Hold; a load simulation in CI sets the final defaults | The 15-minute daily budget is the constraint; the numbers follow it. |
| 10 | Exam timer pauses when the tab is hidden | Yes, stated on the start screen | Honest and unexploitable enough for self-assessment. |
| 11 | Keep typed answers by default | Yes, encrypted in sync, with a toggle and an erase flow | They are the learner's own notes; erasure must be real. |
| 12 | Placement needs 3 of 3 per lesson | Keep | Skipping material wrongly is expensive later. |
| 13 | Leech threshold 6 | Keep | |
| 14 | Export format id contains the working title | Rename when the name is chosen | |
| 15 | Human review of capstones | Out of scope; the rubric ships in the portfolio export | |

## From `labs.md` §10

| # | Question | Decision | Why |
| --- | --- | --- | --- |
| L1 | Train a small school GPT for the attention and sampling labs | Not for launch. v1 labs run on models computed in the browser from fixed, seeded weights. A ~10M-parameter school model is a post-launch item; its corpus must carry a licence that allows redistributing derived weights, checked before training. | It costs training runs and a data licence review, and no launch lesson depends on it. |
| L2 | three.js or raw WebGL2 | three.js, imported only by the 3D lab chunk. Re-decide if a measured 3D lab chunk exceeds 180 KB gz. | Two labs (and the map's optional 3D view) use 3D; three.js fits the budget and saves us maintaining a renderer. |
| L3 | Third-party data under other licences | Accept permissive and attribution licences (PDDL, CC BY, Apache 2.0, public domain); list each on an attribution page generated from a manifest; files over 1 MB live in R2, not git. No share-alike or non-commercial data inside labs. | Keeps the repository clonable and the licences compatible with reuse. |
| L4 | Who checks external constants | Each constant lives in one module with its source, table or page number, and the date checked. CI fails if a constant lacks a citation. A human checks the cited value before each release that changes it. | CI can catch drift, not a wrong first reading. |
| L5 | Lab challenges as mastery evidence | A passed challenge, done without hints, counts as one auto-graded answer for the objectives it names, the same weight as a practice item. Every lab's predict question becomes a review card. | Mastery stays "auto-graded, unhinted, delayed" across the whole system; no second evidence scale. |

## Open for the author

- **Name.** Working title "Zero to Frontier". The directions propose **Margin** (A), **Derive** (B)
  and **Charted** (C). The UI judge will recommend one.
- **Tutor hosting** (above).
- **Content license.** Proposal: CC BY-SA 4.0 for lessons, MIT for code.
- **Repository.** Recommendation: a new repository, served at `rowlandekemezie.com/learn` by a
  Worker route.
