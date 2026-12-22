# Outcomes

Each category states what success means and how we will know. A design that cannot say which
outcome it serves does not ship. "Acceptance" items are checks we can run or inspect, not hopes.

## 1. Learner competence

This is the point of everything else.

| After | A graduate can |
| --- | --- |
| Foundations | Compute a matrix-vector product by hand and say what it does geometrically. Differentiate a composite function with the chain rule. Derive cross-entropy from maximum likelihood. Explain KL divergence as extra bits. Write vectorised NumPy without loops. |
| Machine learning | Fit linear and logistic regression from scratch with gradient descent. Pick a metric for a problem and defend it. Spot leakage and overfitting from a validation curve. |
| Deep learning | Implement reverse-mode autodiff and train an MLP with it. Diagnose a broken run from its loss curve (learning rate too high, dead units, bad init). Explain why residual connections and normalisation make depth trainable. |
| Language models | Implement BPE, scaled dot-product attention and a small GPT from scratch. Estimate training compute (≈6ND) and KV-cache memory for a given model. Explain what SFT, RLHF, DPO and RL with verifiable rewards each change, and when to use which. |
| AI engineering | Ship an LLM feature with an eval suite and a measured baseline. Build RAG and measure retrieval quality separately from generation. Build a tool-using agent with guardrails against prompt injection. Budget cost and latency. |
| AI application security | Give an agent its user's authority and no more, and check it in code. Run tools and model-written code where a compromise stays contained. On the security route: threat-model a whole AI application, exploit a vulnerable one, fix it, and keep every exploit as a test. |
| Generative and multimodal | Explain diffusion as learned denoising and implement a toy one. Explain how a ViT turns an image into tokens, what CLIP's contrastive loss aligns, and how a vision-language model feeds image features to an LLM. |
| Reinforcement learning | Derive the policy-gradient estimator and say why a baseline lowers its variance without biasing it. Explain what PPO's clipping and an RLHF KL penalty each prevent. |
| Systems | Reason about data, tensor and pipeline parallelism and their memory costs. Read a roofline plot. Size a serving setup (KV cache, batch size, GPU count) for a target latency and throughput. Run a real serving engine, load-test it and explain the gap between prediction and measurement. On the inference route: serve a model to a fixed latency and cost under real traffic, and prove quality held. |
| Frontier | Explain superposition and what sparse autoencoders find. Red-team a model and report each finding with how to reproduce it. Read a paper, reproduce its main result at small scale, and say what would falsify it. |
| Career | Hold a portfolio of capstones that each prove a competence above. Pass ML and AI engineering interviews: theory, coding, and ML system design. |

**Acceptance**
- Every competence above maps to at least one graded assessment item and one build exercise.
- No competence is claimed without an assessment that would catch its absence.

## 2. Curriculum

**Outcome:** complete coverage from zero to frontier, ordered by prerequisites, with nothing in it
that a strong practitioner would call filler.

**Acceptance**
- Every lesson lists testable objectives (verbs like derive, implement, compute, predict, diagnose;
  never "understand" or "learn about"), prerequisites by id, core minutes, and primary sources.
- The prerequisite graph is acyclic and every lesson is reachable from `start.method`.
- Every objective is assessed by at least one practice item.
- Core reading for one lesson takes 25 minutes or less. Longer topics split.
- The **spine** (minimum path to job-ready) and the **elite path** are both documented with hour
  estimates. Everything else is an elective.
- Each track says what it deliberately leaves out and why.

## 3. Socratic learning

**Outcome:** learners build each idea by answering questions, not by reading conclusions. The text
confirms what they have already reasoned out.

**Acceptance**
- Every lesson is built on a Socratic sequence: 3–7 questions, each of which makes the next step
  necessary, leading to the lesson's central idea before the text states it.
- The lesson opens with a question the learner must answer before any explanation.
- The learner commits an answer before the reveal. "Show me" exists, costs nothing but is recorded,
  and the answer is never shown on the same screen as the question by default.
- Every Socratic step lists the anticipated wrong answers, and each wrong answer leads to a follow-up
  question that exposes the flaw (a counterexample, an extreme case, a consequence), not to a
  correction. Only after the follow-up does the learner see the explanation.
- Every lab poses a prediction question before the learner touches its controls, and the lab's
  result answers it.
- Review includes "why" and "what would happen if" questions, not only "what is".
- An optional AI tutor holds a Socratic dialogue grounded in the current lesson: it asks before it
  tells, never gives the answer to a question the learner has not attempted, and its behaviour is
  checked by an eval suite.

## 4. Retention

**Outcome:** what a learner masters stays mastered.

**Acceptance**
- Every lesson has retrieval practice before it ends and contributes at least four review cards.
- Spaced review uses FSRS with a configurable target retention (default 0.9).
- A lesson reaches *mastered* only with delayed evidence: a successful review at least 3 days after it was learned is necessary, and `learning-system.md` sets the full rule (an auto-graded, unhinted correct answer at least 7 days after).
- Daily review fits in 15 minutes for a learner doing one lesson a day; the scheduler caps new cards
  to keep it there.
- Review interleaves tracks rather than drilling one topic at a time.

## 5. Rigour

**Outcome:** the practice is hard in the way the job is hard.

**Acceptance**
- At least half of all practice items are not recognition: numeric answers, derivations, predict
  the output, find the bug, order the steps, choose and justify a design.
- Every wrong option names the misconception it represents and explains it.
- Every track ends in a boss exam, or one per half when more than 12 of its lessons are on the
  learner's path. A specialism with fewer than 3 lessons on the path is examined with its host track. Each exam covers every lesson in its scope and mixes in objectives from earlier
  tracks wherever the track builds on them (`learning-system.md` §6.3).
- Every phase from 1 to 9 ends in a capstone with a rubric a reviewer could apply. Phase 0 teaches
  the method, not a skill a project could show, so it has none (decision C1).
- A placement test lets an experienced learner prove a track and skip it.

## 6. Engagement

**Outcome:** people come back because the work is satisfying, not because they are nagged.

**Acceptance**
- Every lesson has an interactive lab or a worked prediction within its first two minutes of reading.
- Progress is visible as the map filling in, not as points.
- No streak shaming, no confetti, no badges for showing up, no notifications by default.
- A session has a natural end: the review queue empties, the lesson completes.

## 7. Labs and visualisation

**Outcome:** each lab produces one insight that is hard to get from text.

**Acceptance**
- Every lab states the insight it exists for and what the learner should notice.
- 3D only where the third dimension carries meaning (loss surfaces, embedding spaces).
- 60 fps on a mid-range laptop; 3D and heavy labs load lazily and never block reading.
- Keyboard operable, screen-reader described, `prefers-reduced-motion` respected.
- The math behind every lab is a pure function with property tests.

## 8. Interface

**Outcome:** a distinctive, beautiful interface that makes long technical reading comfortable and
makes practice feel fast.

**Acceptance**
- A design system with tokens (color, type, space, radius, motion) used everywhere; no one-off values.
- Every screen in the brief designed for desktop and a 375 px phone, light and dark.
- WCAG 2.2 AA contrast; visible focus; full keyboard use.
- Math typeset properly (display and inline), code highlighted, both legible at phone width.

## 9. Copy

**Outcome:** every sentence carries information. Nothing reads as machine-written.

**Acceptance**
- `02-voice.md` is followed; a lint script rejects the banned patterns in content.
- Each track gets an editorial pass by someone other than its author before it ships.

## 10. Performance

**Acceptance**
- Every content page is prerendered HTML.
- A lesson page without labs ships at most 150 KB of JavaScript, gzipped: at most 120 KB of framework
  (Effect UI's measured floor is about 103 KB) and at most 30 KB for the lesson. A 2D lab adds at
  most 25 KB; a 3D lab at most 180 KB, fetched only when it comes within one viewport of being visible. The page is readable before any of
  it loads. (Revised from 60 KB after the spike; see `architecture.md`.)
- Largest Contentful Paint under 1.5 s on a throttled 4G profile; no layout shift from math or labs.
- Lighthouse 95 or better on performance, accessibility, best practices and SEO for Landing, Map
  and a lesson.

## 11. Correctness and verification

**Acceptance**
- A TLA+ (or Quint) model of learner progress, scheduling and sync, model-checked in CI.
- Model-based tests (generated command sequences, with shrinking) drive the real implementation and compare it with the
  model after every step.
- Property-based tests for every pure module: scheduler, sync merge, prerequisite graph, grading,
  and the math kernels behind labs.
- Interactive components checked with Effect UI `Story.explore` for invariants across message orders.
- Content validated at build: an unknown island, a missing prerequisite, an objective with no
  practice item or a malformed answer key fails the build.
- CI gates: typecheck, lint, tests, model check, content validation, build, performance budget.

## 12. Engineering

**Acceptance**
- Effect 4 throughout: domain, UI, Worker API, infrastructure.
- `pnpm i && pnpm dev` works with no Cloudflare account. `alchemy deploy` works with one.
- The base path is configuration, not code.

## 13. Open source

**Acceptance**
- A contributor adds a lesson by adding one folder; the build tells them exactly what is wrong.
- Code under MIT. Content license decided by the author (proposal: CC BY-SA 4.0).

## 14. Privacy

**Acceptance**
- No account, no cookies, no third-party trackers by default.
- Sync stores only a hash of the key and the progress state; nothing that identifies a person.
- Export and import of all progress as one JSON file.
