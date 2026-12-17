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

## Open for the author

- **Name.** Working title "Zero to Frontier". Direction A proposes **Margin**. Other directions'
  proposals pending.
- **Tutor hosting** (above).
- **Content license.** Proposal: CC BY-SA 4.0 for lessons, MIT for code.
- **Repository.** Recommendation: a new repository, served at `rowlandekemezie.com/learn` by a
  Worker route.
