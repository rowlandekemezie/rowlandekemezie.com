# Getting hired and getting great (`career`)
Phase: 9 · Lessons: 11 · Core hours: 40.0 · Spine hours: 34.8

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Competence that no one can see does not get hired, and the job titles in this field hire for different things with different interviews. A learner who aims at "AI jobs" in general builds the wrong portfolio, prepares for the wrong rounds and loses offers to people with less skill and better evidence. This track names what each role is hired for, turns the capstones into evidence a reviewer can check in minutes, rehearses every interview round with real questions and the rubric an interviewer applies, and ends with how the strongest people work once hired.

## What it leaves out, and why
- **Motivation, confidence and mindset content.** Not testable and not what decides a hiring loop.
- **Company-by-company interview folklore and compensation figures.** Changes every quarter and varies by team; the lessons teach how loops are scored and how to read an offer, and say plainly where practice varies.
- **Data-scientist (analytics) and cluster-infrastructure roles.** Adjacent roles with their own loops; infrastructure-heavy research-engineering roles are covered as a variant of the research engineer, and model serving as the inference engineer.
- **Generic data-structures-and-algorithms drilling.** `career.coding` says where it is still required and how much; the drilling itself is widely available elsewhere and is not ML-specific.
- **Management and leadership tracks.** Out of scope for a school that ends at senior individual contributor.
- **Immigration, visas and employment law.** Jurisdiction-specific; get professional advice.

## Entry and exit
- Requires: `start.map` (for `career.roles`, which can be read at any time). The interview lessons require the lessons they examine: `ml.generalization`, `ml.evaluation`, `dl.backprop`, `dl.optimizers`, `code.numpy`, `code.pytorch`, `tf.attention`, `tf.sampling`, `tf.kv-cache`, `llm.rlhf`, `llm.dpo`, `eng.rag`, `eng.agents`, `eng.security`, `evals.llm-judge`, `evals.statistics`, `sys.serving`, `sys.mlops`, `research.experiments`
- Exit competences:
  - Hold a portfolio of capstones, each presented as a checkable claim with a reproducible number, mapped to a target role (§1 *Career*).
  - Pass ML theory, coding, ML system design and LLM system design rounds, scored against the rubrics an interviewer uses (§1 *Career*).
  - Do the arithmetic of a system-design answer (traffic, latency, memory, cost) without notes (§1 *Language models*, *AI engineering*: budget cost and latency; *Beyond text, systems*).
  - Present a research project and defend it under questioning (§1 *Frontier*: say what would falsify it).

## Lessons

### `career.roles` — Seven titles, seven hiring bars
- Path: spine
- Volatile: `verified: 2026-12`, `volatile: true` (C14). The share of postings in each role, and the titles companies use, change year to year.
- Promise: Map any job posting to the role it really is, say what that role's interview loop tests, and name the evidence that gets you through it.
- Minutes: read 18 · practice 23
- Prerequisites: `start.map`
- Objectives:
  - O1: Classify a posting as ML engineer, AI engineer, research engineer, research scientist, applied scientist, AI security engineer or inference engineer from its responsibilities, not its title.
  - O2: State, for each role, what it ships, what it is hired for, the rounds of its typical loop, and the strongest portfolio evidence.
  - O3: Choose a target role from your current skills and write the gap list for it.
  - O4: State what separates senior from junior on most engineering ladders.
- Hook: Two postings are both titled "Machine Learning Engineer". One owns a ranking model's feature pipeline and on-call rotation; the other writes distributed training code for a pretraining run. The interviews share almost nothing.
- Socratic sequence:
  1. Q: Posting A: "own the feature pipeline and online serving of our ranking models; join the on-call rotation." Posting B: "write and optimise distributed training code for our largest pretraining runs." Same title. Would one portfolio get you both interviews? → No; A is an ML engineer role, B a research engineer role with an infrastructure lean. Wrong: "yes, the title is the same" → Follow-up: name one project you would show A that B's hiring manager would not care about.
  2. Q: Posting C: "build retrieval and agent features on top of hosted models; own the eval suite; work with product on latency and cost." Which role, and which capstone is the strongest evidence for it? → AI engineer; the Phase 5 capstone (a shipped LLM feature with an eval suite and a measured baseline).
     - Wrong: "ML engineer, it involves models" → Follow-up: does the posting mention training a model? What does it say you would own?
  3. Q: A lab's research-engineer interview asks you to implement causal multi-head attention with tests in 45 minutes. Which of your builds was practice for that? → The `tf.attention` build and the `career.coding` set.
     - Wrong: "general algorithm practice" → Follow-up: the task is attention with tests. Which build had you write exactly that and check it against a reference?
  4. Q: You are a strong backend engineer who has finished the spine through Phase 5. Which role is closest, and what is still missing? → AI engineer; the gap is usually evaluation depth and LLM system design arithmetic. The lesson then lays out the role table.
     - Wrong: "research engineer, the spine covered transformers" → Follow-up: what does a research-engineer loop test that backend work did not give you, and what evidence of it do you have yet?
- Outline:
  - The table (titles vary by company; read the responsibilities):

    | Role | Ships | Hired for | Typical loop | Strongest evidence |
    | --- | --- | --- | --- | --- |
    | ML engineer | Production models (ranking, fraud, forecasting, search) and their pipelines and services | End-to-end ownership, data and metric judgement, reliability | Coding (data structures, medium), ML fundamentals, ML system design, behavioural | A model defended with its error costs and evaluation (Phase 2 capstone) and a measured serving or training system (Phase 7 capstone) |
    | AI engineer | Products built on foundation models: RAG, agents, tool use | Shipping LLM features that measurably work, within cost and latency | Practical coding or take-home, LLM system design, eval design, behavioural | Phase 5 capstone: a feature with an eval suite and a measured baseline |
    | Research engineer | Training code, experiments and infrastructure for research | Implementing and scaling ideas correctly and fast | Implementation coding (often from scratch), ML depth, systems, research discussion | From-scratch GPT with tests, a measured distributed or serving project, a reproduction (Phase 4, 7, 8 capstones) |
    | Research scientist | New results and research direction | Choosing problems and producing original findings | Research talk, paper discussion, ML depth, coding (varies by lab) | Publications or equivalent public research with original results |
    | Applied scientist | Models and experiments for product problems | Modelling plus rigorous offline and online experimentation | ML breadth and depth, coding, statistics or experiment case, behavioural | An experiment design and analysis write-up with statistics |
    | AI security engineer | Controls, reviews and tests that keep AI products safe from attackers | Finding how a system can be made to do harm, and fixing it in code rather than in a prompt | Security design or threat-model review of an AI feature, coding, security fundamentals, behavioural | The `sec` track capstone: a vulnerable AI application exploited, fixed, and every exploit kept as a test |
    | Inference engineer | The serving stack: engines, scheduling, quantized models, autoscaling | Latency and cost per token under real load, with quality held | Serving-system design with numbers, systems coding, GPU and memory reasoning, behavioural | The `inf` track capstone: a model served to a fixed latency and cost on recorded traffic |
  - The same person can fit two rows; pick one target per application and present the evidence for that row first.
  - Levels: on most ladders, seniority is the size and ambiguity of the problems you own without direction, not years or tools.
  - The last two are specialisms: each has its own track (`sec`, `inf`) after the main path's lessons. Both are new enough as titles that loops vary more between companies than in the rows above.
  - What is uncertain: the share of roles in each row changes year to year; check current postings before choosing, and the gap analysis in the build does that.
- Lab: Worked prediction. Predict first: for five anonymised real postings, write the role before reading the responsibilities section, using only the title and company type. Then read the responsibilities and count how many you changed.
- Practice (hardest first):
  1. [short design answer] (O1) Classify three provided postings and justify each with two quoted phrases. Rubric: correct role for each; quotes are responsibilities, not titles or perks; for any posting that straddles two roles, says which evidence to lead with.
  2. [short design answer] (O3) From your own skills inventory, choose a target role and write its gap list. Rubric: the role follows from evidence (what you have built and want to do next), not from a title; at most five gaps; each gap tied to a round of that role's loop or to the portfolio evidence it expects; each gap mapped to a lesson, build or capstone with a date.
  3. [choice] (O1) "Design and run pretraining data ablations; implement new architectures in our training codebase; analyse scaling results." → **Research engineer.** Distractors: "Research scientist" — the posting asks to implement and run, not to set the agenda or publish. "AI engineer" — nothing is built on top of a model for users. "ML engineer" — no production serving or ownership of a product model.
  4. [choice] (O4) What most often separates senior from junior on an engineering ladder? → **The size and ambiguity of the problems owned without direction.** Distractors: "Years of experience" — a proxy, not the criterion. "Number of frameworks known" — tools are not scope. "Publications" — relevant to research scientists only.
  5. [free recall] (O2) For each of the seven roles, name the single strongest piece of portfolio evidence. → As in the table's last column.
- Review cards:
  - AI engineer is hired for → shipping LLM features that measurably work within cost and latency.
  - Research engineer is hired for → implementing and scaling ideas correctly and fast.
  - What would happen if you sent a research-engineer portfolio to an ML-engineer posting? → It would show depth but not the production ownership the posting screens for.
  - Seniority on most ladders → scope and ambiguity owned without direction.
- Build: A gap analysis. Choose a target role; collect three current postings for it; map every requirement to a lesson or capstone you have completed, or mark it as a gap with a plan and date. Self-graded against a rubric: every requirement mapped; gaps ranked by how often they appear across the three postings; plan names a specific build or capstone per gap. (~90 min)
- Sources: Huyen 2021, *Introduction to Machine Learning Interviews* (online book).

### `career.portfolio` — A portfolio that proves skill in two minutes
- Path: spine
- Promise: Choose the three capstones that match a target role and present each as a checkable claim with one number, one figure and one command to reproduce it.
- Minutes: read 18 · practice 28
- Prerequisites: `career.roles`
- Objectives:
  - O1: Select three capstones that map to a target role's interview loop, with the reason for each.
  - O2: Write a project page in the claim–evidence–limits format with a reproducible command and a measured result.
  - O3: Audit a repository for what a reviewer checks first: result in the first screen, tests, evaluation, licence, a command that runs.
  - O4: Present one project in five minutes, including one decision you changed with evidence.
- Hook: Assume a reviewer gives your repository two minutes. "Achieves strong results on sentiment analysis" uses them up and proves nothing; "macro-F1 0.91 ± 0.01 over 5 seeds vs 0.86 for a tuned logistic-regression baseline; `make reproduce` reruns it in 20 minutes" proves something in one line.
- Socratic sequence:
  1. Q: A reviewer opens your repository. What is on the first screen, and what must be there for them to keep reading? → The result: a number, the comparison it beats, and how to rerun it. Wrong: "a description of the architecture" → Follow-up: if the architecture is impressive and the result is missing, what does the reviewer know about whether it works?
  2. Q: Project 1: a polished chatbot demo calling a hosted model. Project 2: a from-scratch GPT whose loss matches a reference implementation within 1%, with tests and an MFU measurement. For a research-engineer role, which is stronger, and why? → Project 2; it proves implementation, testing and measurement, which the role is hired for.
     - Wrong: "Project 1, it looks finished and anyone can use it" → Follow-up: what in Project 1 shows that you can implement, test or measure a model?
  3. Q: A README says "achieves great results on sentiment analysis". List what is missing. → The metric and its value, the dataset and split, the baseline, the variance, the command to reproduce.
     - Wrong: "a link to a demo" → Follow-up: with a demo, can a reviewer tell whether "great" means 70% or 95%, and compared with what?
  4. Q: You have eight capstones, one per phase from 1 to 8. Which three lead for an AI-engineer application? → Phase 5 (LLM feature with evals), Phase 7 (serving with latency and cost numbers), and Phase 4 (from-scratch depth). The lesson then gives the page template and the role mapping.
     - Wrong: "the three most recent, Phases 6 to 8" → Follow-up: which capstones show building, evaluating and serving LLM features, the work an AI engineer is hired for?
- Outline:
  - Evidence a reviewer can check beats claims they must trust: from-scratch implementations with tests, measured results with baselines and variance, write-ups that state limits.
  - Role → capstones to lead with: ML engineer: Phase 2, Phase 7, Phase 5. AI engineer: Phase 5, Phase 7, Phase 4. Research engineer: Phase 4, Phase 7, Phase 8. Research scientist: Phase 8 plus an original extension, Phase 6, Phase 4. Applied scientist: Phase 2, Phase 8, Phase 5. AI security engineer: the `sec` track capstone, Phase 5, Phase 7, with `safety.red-teaming`. Inference engineer: the `inf` track capstone, Phase 7, Phase 4.
  - Project page template: one-line claim with the number; one figure; one command; what is inside; limitations; what you would do next.
  - Tutorials reproduced without change, certificates and badges carry little weight with technical reviewers.
  - A merged, non-trivial pull request to a widely used ML library is evidence anyone can verify.
  - Write-ups with numbers (a blog post that measures something) travel further than code alone.
- Lab: Worked prediction. Predict first: shown four anonymised README first screens for two seconds each, which would a reviewer open further? Then read the hiring-manager annotations on each.
- Practice (hardest first):
  1. [short design answer] (O2) Rewrite a provided weak README opening into the template. Rubric: claim with a number and its comparison in the first line; dataset, split and seeds stated; one command to reproduce with expected runtime; limitations section that names a specific condition.
  2. [short design answer] (O4) Outline a five-minute talk on one project. Rubric: the claim with its number in the first 30 seconds; one figure; one decision you changed because of evidence, with the evidence named; one limitation; minutes per section adding up to 5.
  3. [choice] (O1) Strongest evidence for a research-engineer application? → **A from-scratch GPT with tests matching a reference's loss within 1%, plus an MFU profile.** Distractors: "A fine-tuned chatbot demo" — shows API use, not implementation. "Three course certificates" — not checkable skill. "A Kaggle top-50% finish" — weak signal without a write-up of what you learned.
  4. [ordering] (O2) Order a project page: limitations; one figure; one-line claim with number; command to reproduce; what is inside; next steps. → Claim → figure → command → what is inside → limitations → next steps.
  5. [free recall] (O3) Three things a reviewer checks in the first two minutes. → A result with a comparison; a command that runs; tests or evaluation code.
- Review cards:
  - First line of a project page → the claim with its number and comparison.
  - Capstones to lead with for an AI engineer → Phase 5, Phase 7, Phase 4.
  - What would happen to a strong project with no reproduce command? → A reviewer cannot check it and discounts it.
  - Verifiable outside evidence → merged non-trivial PRs to widely used libraries.
- Build: Project pages for your three lead capstones. Auto-check: links resolve; the reproduce command runs in the CI container within its stated time; required headings present; the claim line contains a number. Content graded by self or peer against the rubric above. (~240 min)
- Sources: No paper sources; this lesson is practice, not findings. The rubric follows `01-outcomes.md` §1 *Career*.

### `career.search` — Getting the interview: résumé, referrals and a pipeline you measure
- Path: spine
- Promise: Write a one-page résumé whose every line carries a result, run a job search as a measured funnel, and get replies to cold outreach.
- Minutes: read 15 · practice 20
- Prerequisites: `career.portfolio`
- Objectives:
  - O1: Write résumé bullets in action–result form with a number or a checkable artefact.
  - O2: Compute a search funnel's expected offers and identify the stage that is cheapest to improve.
  - O3: Write a cold message that is short, specific and carries relevant work.
  - O4: Track applications, stages and outcomes, and adjust after each 10 applications.
- Hook: 40 applications, a 10% screen rate, half of screens reaching an onsite, 30% of onsites ending in an offer: 0.6 expected offers. Doubling the screen rate does more than any amount of interview polish at that stage.
- Socratic sequence:
  1. Q: 40 applications; 10% become screens; 50% of screens reach an onsite; 30% of onsites give an offer. Expected offers? → 0.6. Which rate is cheapest to raise? → Usually the screen rate, through referrals and better-targeted applications. Wrong: "the onsite rate, practise interviews more" → Follow-up: how many onsites does this funnel produce? How much can practice gain on 2 onsites?
  2. Q: Bullet: "Worked on a recommendation system using PyTorch." What does a reviewer need that is missing? → What you did, the result, the scale: e.g. "Rebuilt candidate retrieval with two-tower embeddings; recall@100 0.41 → 0.58 offline, +2.1% clicks in an A/B test over 3M users."
     - Wrong: "list more of the tools used" → Follow-up: adding tool names tells the reviewer what you touched. What did you change, and by how much?
  3. Q: You message an engineer at a lab you admire. Which version gets a reply: a request for a referral, or two sentences about a reproduction of their team's paper with a link and one specific question? → The second; it is specific, shows work, and asks for something small.
     - Wrong: "the referral request, it is direct" → Follow-up: what does the engineer know about you from that message, and what do they risk by referring you?
- Outline:
  - Résumé: one page; each bullet = action + result with a number or a link; projects listed as claims, with links to the project pages.
  - Channels: referrals and direct contact convert better than cold applications at most companies; apply cold anyway, in volume, to targeted roles.
  - Cold outreach: short, specific, work attached, a small ask.
  - The funnel is data: track stage rates and change the weakest stage after every 10 applications.
  - Public work (reproductions, write-ups, open-source PRs) creates inbound interest that applications do not.
- Lab: Worked prediction. Predict first: for your current funnel numbers, which single-stage improvement raises expected offers most per hour of effort? Then compute each option by hand and compare.
- Practice (hardest first):
  1. [short design answer] (O1) Rewrite three provided weak bullets. Rubric: each has an action and a measured result or link; no adjectives about yourself; under two lines; the most important result first.
  2. [numeric] (O2) 40 applications at 10% → screen, 50% → onsite, 30% → offer. Expected offers? With a 20% screen rate? → **0.6; 1.2.**
  3. [short design answer] (O3) Write a cold message to an engineer whose paper you reproduced. Rubric: under 100 words; names the specific work; links your result; one concrete question or small ask; no request for a job in the first message.
  4. [choice] (O2, O4) Your screen rate is 3% after 60 applications. First change? → **Retarget: tighten the role match, rewrite the top third of the résumé around the role's evidence, and add referrals.** Distractors: "Apply to 200 more" — scales a broken stage. "Practise system design" — screens are not the bottleneck there. "Add more skills to the skills list" — keyword lists do not show results.
- Review cards:
  - Résumé bullet form → action + measured result or link.
  - Expected offers → applications × stage rates.
  - What would happen if you improved only interview skills with a 3% screen rate? → Few interviews to use them in; offers barely move.
  - Cold message → short, specific, work attached, small ask.
- Build: A one-page résumé and a tracking sheet. Auto-check: résumé is one page; a lint flags bullets without a digit or link and any word from the voice guide's banned list; the tracking sheet has the required stage columns. (~120 min)
- Sources: No paper sources; practice-based.

### `career.interviews` — How AI interview loops are built and scored
- Path: spine
- Promise: Name the rounds of your target loop, explain how interviewers turn what you say into a score, and plan preparation by round weight and gap.
- Minutes: read 15 · practice 25
- Prerequisites: `career.roles`
- Objectives:
  - O1: List the rounds of the loop for each role and the competency each scores.
  - O2: Explain how interviewers record evidence against a rubric and how a hiring decision combines rounds.
  - O3: Allocate preparation time across rounds from their weight and your measured gap.
  - O4: Run a mock interview as interviewer and as candidate using the course rubrics.
- Hook: In many loops each interviewer scores one competency against a rubric, and the decision reads those scores together. A brilliant system-design round rarely rescues a clear miss in coding.
- Socratic sequence:
  1. Q: A five-round loop; each interviewer writes evidence and a score for one competency. You excel in system design and clearly miss in coding. What does the decision meeting see? → A strong score and a clear "no" on a required competency; at many companies the miss decides. Wrong: "the average looks fine" → Follow-up: if the role needs both, what is the committee's risk in hiring someone with no evidence of the one you missed?
  2. Q: While you talk, what is the interviewer writing? → Evidence for rubric items: what you did, said and missed, often verbatim.
     - Wrong: "a score as you go" → Follow-up: scores are set later, in the debrief. What does the interviewer need from the session to defend a score there?
  3. Q: You think silently for three minutes. What can they write? → Nothing. So what changes? → Think aloud: state assumptions, options and why you choose one.
     - Wrong: "that you are careful" → Follow-up: the notes can hold only what you say or write. What did they hear in those three minutes?
  4. Q: Six weeks to prepare. Mock scores out of 4: coding 2, ML depth 3, system design 2, behavioural 3, with equal round weights. How do you split the time? → Mostly coding and system design, in proportion to the gap; keep a smaller share for the others. The lesson then gives the loop map and planning method.
     - Wrong: "a quarter each, the rounds weigh the same" → Follow-up: the rounds weigh the same but your gaps do not. Where does a week of practice move a score most?
- Outline:
  - Loops by role (from `career.roles`); phone screen, then 4–6 rounds; take-homes for some AI-engineer roles; research talks for scientists.
  - Interviewers record evidence against rubrics; hiring committees or managers combine them; a required competency with no evidence usually blocks an offer.
  - Signal comes from reasoning you say aloud, from questions you ask to clarify, and from how you handle a hint.
  - Preparation: measure with mocks, allocate by weight × gap, re-measure weekly.
  - Mocks with a peer using the rubrics in `career.ml-theory` through `career.behavioural` are the closest practice to the real loop.
- Lab: Worked prediction. Predict first: for a recorded mock answer, which rubric items will the interviewer mark as met? Then read the interviewer's notes and compare.
- Practice (hardest first):
  1. [short design answer] (O3) Write a six-week preparation plan from given mock scores and round weights. Rubric: time allocated by weight × gap with the arithmetic shown; a weekly re-measurement; mocks with a peer in at least four of the six weeks; specific lesson builds or question sets per round.
  2. [short design answer] (O4) You have run a mock coding round as the interviewer. Write the feedback you hand back. Rubric: one line per rubric competency with a score and the evidence observed (what the candidate said or did, with times), not impressions; any competency with no evidence named as such; the single change that would raise the lowest score.
  3. [numeric] (O3) Rounds with weights (coding 0.3, ML depth 0.2, system design 0.3, behavioural 0.2) and gaps to a score of 4 (2, 1, 2, 1). 30 hours of preparation split in proportion to weight × gap. Hours for system design? → Weights × gaps: 0.6, 0.2, 0.6, 0.2; total 1.6; system design 0.6/1.6 × 30 = **11.25 hours.**
  4. [choice] (O2) An interviewer's notes say "no evidence for problem decomposition". The candidate solved the problem. Most likely reason? → **The candidate coded silently, so the interviewer could not see the decomposition.** Distractors: "The interviewer was biased" — possible but not the most likely from these notes. "The solution was wrong" — it was right. "The problem was too small" — a small problem still shows its steps when they are said aloud.
  5. [free recall] (O1) List the rounds of a research-engineer loop and what each scores. → A phone screen, then implementation coding, often a model component from scratch (correct, tested code under time); ML depth (mechanisms and derivations); systems (memory, parallelism and serving arithmetic); research discussion (judgement about experiments and papers); behavioural (ownership and collaboration).
- Review cards:
  - What an interviewer writes → evidence for rubric items, often your own words.
  - What would happen if you solved a problem silently? → Little evidence for reasoning gets recorded.
  - Preparation allocation → weight × gap, re-measured weekly.
  - A required competency with no evidence → usually blocks an offer.
- Build: Three mock interviews with a peer (one as interviewer), each scored with the course rubrics; submit the scored rubrics and a one-paragraph plan change after each. Auto-check: three rubric files with all fields filled; dates at least two days apart. (~180 min)
- Sources: No paper sources; practice-based. Huyen 2021, *Introduction to Machine Learning Interviews*, covers loop structures in more detail.

### `career.ml-theory` — Theory questions are derivations you say out loud
- Path: spine
- Promise: Answer the ML theory questions that recur in interviews with a claim, the mechanism, a derivation or number, and the case where it fails, and hold up two levels of follow-up.
- Minutes: read 20 · practice 35
- Prerequisites: `career.interviews`, `ml.generalization`, `dl.backprop`, `dl.optimizers`, `tf.attention`, `tf.kv-cache`, `llm.dpo`
- Objectives:
  - O1: Structure an answer as claim, mechanism, derivation or number, and failure case.
  - O2: Derive the softmax–cross-entropy gradient $p - y$ and compute it for given logits.
  - O3: Explain the $1/\sqrt{d_k}$ scaling in attention with the variance argument.
  - O4: Diagnose a training curve from its description, with clarifying questions and a check for each hypothesis.
  - O5: Compare DPO with PPO-based RLHF on objective, models in memory, data and failure modes.
- Hook: "Why divide by $\sqrt{d_k}$?" The weak answer is "to stabilise training". The strong one: with independent unit-variance components, $q \cdot k$ has variance $d_k$; at $d_k = 128$ its standard deviation is 11.3, softmax saturates and its gradient vanishes; dividing by $\sqrt{d_k}$ restores variance 1.
- Socratic sequence:
  1. Q: $q, k \in \mathbb{R}^{128}$ with independent components of mean 0 and variance 1. What is the variance of $q \cdot k$? → 128: a sum of 128 independent terms, each with variance $E[q_i^2]E[k_i^2] = 1$.
     - Wrong: "1" → Follow-up: what is the variance of a sum of 128 independent terms that each have variance 1?
     - Wrong: "$128^2$" → Follow-up: compute the variance of one term $q_i k_i$ first; how many such terms are there?
  2. Q: Logits with standard deviation 11.3 go into a softmax over 1,000 keys. What does the output look like, and what happens to its gradient? → Most of the weight lands on one or two keys; the softmax Jacobian $\mathrm{diag}(p) - pp^\top$ is near zero, so gradients to the scores vanish.
     - Wrong: "it is still a valid distribution, so nothing changes" → Follow-up: if one probability is 0.99, what are the entries of $\mathrm{diag}(p) - pp^\top$?
  3. Q: Which scale factor brings the variance back to 1? And what if the interviewer asks about scaling by $1/d_k$ instead? → $1/\sqrt{128}$. With $1/d_k$ the variance is $1/128$, the logits are nearly equal and attention starts nearly uniform.
     - Wrong: "$1/128$, to cancel the 128" → Follow-up: multiplying by c multiplies the variance by $c^2$. Which c gives $128c^2 = 1$?
  4. Q: Softmax followed by cross-entropy, logits $z$, one-hot target $y$. What is $\partial L / \partial z$? → $p - y$.
     - Wrong: "$-1/p_y$" → Follow-up: that is $\partial L/\partial p_y$; what does the chain rule through the softmax add, and what do you get for the logits of the wrong classes?
  5. Q: The interviewer says: "Training loss falls, validation loss rises from step 3,000. What's happening?" What do you ask before answering? → Dataset size and number of epochs, whether training and validation come from the same distribution, the learning-rate schedule, and whether it is a fine-tune on a small set. The lesson then gives the four-part answer structure and the question bank.
     - Wrong: "overfitting; add dropout" → Follow-up: the same curves appear when the validation set comes from another distribution or when the learning rate jumps at step 3,000. Would dropout fix either?
- Outline:
  - A strong answer has four parts: the claim, the mechanism, a derivation or a number, and the case where it fails. Interviewers score the reasoning, so say it aloud.
  - The recurring questions, each with a strong-answer rubric in the lesson: bias–variance and double descent; $1/\sqrt{d_k}$; the softmax–cross-entropy gradient; Adam, warmup and decoupled weight decay; pre-norm versus post-norm; reading loss curves; KV cache size; DPO versus PPO; why LoRA works; calibration; metrics under class imbalance.
  - Follow-ups go one level deeper each time; prepare each answer two levels down.
  - When you don't know, say so, then reason from what you do know. A guess presented as fact costs more than "I don't know, but here is how I'd find out."
  - Numbers beat adjectives: "standard deviation 11.3" scores, "too large" does not.
- Lab: `attention-lab` in dimension mode (`scale`). Predict first: at $d = 256$ with 8 random unit-variance keys and no $1/\sqrt{d}$ scale, is the largest of the 8 weights typically near 1/8, near 0.35, or above 0.9? Then switch the scale off and on and read the score histogram (about 0.94 unscaled, 0.36 scaled).
- Practice (hardest first):
  1. [short design answer] (O1, O4) Mock question: "Your fine-tune's training loss keeps falling and validation loss rises after step 3,000. Walk me through it." Rubric: asks at least two clarifying questions (data size, epochs, split construction); names memorisation from repeated data as the leading hypothesis with a check (gap against epoch count); names at least one alternative (validation set from a different distribution, leakage, schedule) with its check; proposes fixes in order (early stopping on validation loss, more or less-repeated data, lower learning rate or lower LoRA rank, regularisation); says which observation would separate the hypotheses.
  2. [derivation-to-number] (O3) Attention with $d_k = 64$, components independent with mean 0 and variance 1. Standard deviation of $q \cdot k$ before and after scaling? → **8 before, 1 after.**
  3. [derivation-to-number] (O2) Logits $z = [2, 1, 0]$, target class 0. Gradient of cross-entropy with respect to $z$, to 3 decimals? → $p = [7.389, 2.718, 1] / 11.107 = [0.665, 0.245, 0.090]$, so **$[-0.335, 0.245, 0.090]$** (±0.005 each).
  4. [cloze] (O2) For softmax followed by cross-entropy with one-hot target $y$, the gradient with respect to the logits is ___. → **$p - y$**
  5. [choice] (O1) Why do most large language models use pre-norm? → **The residual stream keeps an identity path from input to output, so gradients reach early layers without passing through a normalisation, and training is stable without a long warmup.** Distractors: "Pre-norm reaches better final quality in every setting" — not established; post-norm can match it with careful warmup. "Pre-norm uses fewer parameters" — the parameter count is the same. "Post-norm cannot be used with attention" — the original transformer used post-norm.
  6. [short design answer] (O5) "DPO or PPO-based RLHF for a new chat model?" Rubric: states that DPO optimises a closed-form loss on fixed preference pairs with no reward model or sampling in the loop; states that PPO-based RLHF trains a reward model and samples from the current policy; compares memory (policy, reference, reward model and value model for PPO against policy and reference for DPO); names reward hacking as PPO's main failure and the offline, fixed-data nature as DPO's limit; makes the choice conditional on data, compute and whether a verifiable reward exists.
- Review cards:
  - Variance of $q \cdot k$ for independent unit-variance components → $d_k$.
  - Gradient of softmax plus cross-entropy with respect to the logits → $p - y$.
  - What would happen if attention logits were scaled by $1/d_k$ instead of $1/\sqrt{d_k}$? → Variance $1/d_k$; attention starts near uniform and is slow to sharpen.
  - Four parts of a strong theory answer → claim, mechanism, derivation or number, failure case.
  - Why does pre-norm train more stably than post-norm? → An identity path through the residual stream carries gradients to early layers directly.
- Build: A question bank of 25 questions answered in writing, then aloud to a peer, each scored against the four-part structure. The course supplies 11 core questions with rubrics; you add 14 from postings for your target role. Auto-check: 25 entries, each with a written answer and a score for each rubric part. (~300 min)
- Sources: Vaswani et al. 2017, "Attention Is All You Need", arXiv:1706.03762. Xiong et al. 2020, "On Layer Normalization in the Transformer Architecture", arXiv:2002.04745. Loshchilov and Hutter 2019, "Decoupled Weight Decay Regularization", arXiv:1711.05101. Rafailov et al. 2023, "Direct Preference Optimization: Your Language Model is Secretly a Reward Model", arXiv:2305.18290. Huyen 2021, *Introduction to Machine Learning Interviews*.

### `career.coding` — ML coding rounds test whether you can write the maths correctly against a clock
- Path: spine
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Round formats and each company's rules on AI coding assistants in interviews change often.
- Promise: Implement stable softmax, causal multi-head attention, top-p sampling, beam search and a training loop from memory in interview time, with tests, and find the numerical bugs others leave in.
- Minutes: read 15 · practice 40
- Prerequisites: `career.interviews`, `code.numpy`, `code.pytorch`, `tf.attention`, `tf.sampling`
- Objectives:
  - O1: Implement the five standard components from memory within their time limits.
  - O2: Write a shape check and a reference test before the vectorised code.
  - O3: Find the numerical and masking bugs that recur in these components.
  - O4: State each implementation's time and memory complexity and its edge cases while writing.
- Hook: The task is "implement softmax in NumPy". `np.exp(x) / np.exp(x).sum()` passes the interviewer's first test and returns `nan` on `[1000, 1000]`.
- Socratic sequence:
  1. Q: `x = np.array([1000., 1000.])`. What does `np.exp(x) / np.exp(x).sum()` return in float64? → `[nan, nan]`: $e^{1000}$ overflows to `inf`, and `inf / inf` is `nan`.
     - Wrong: "`[0.5, 0.5]`" → Follow-up: the largest float64 is about $1.8 \times 10^{308}$; what is $e^{1000}$ in powers of 10?
  2. Q: $\mathrm{softmax}(x) = \mathrm{softmax}(x - c)$ for any constant $c$. Which $c$ guarantees that no exponent overflows? → $c = \max(x)$; the largest exponent becomes $e^0 = 1$.
     - Wrong: "$c = \mathrm{mean}(x)$" → Follow-up: `x = [2000., 0.]` has mean 1000. What is $e^{2000-1000}$ in float64?
  3. Q: With $c = \max(x)$, `x = [0., -1000.]` gives `exp([0, -1000]) = [1, 0]` after underflow. Is the softmax wrong? And what does `np.log` of it return? → The softmax `[1, 0]` is correct to float precision, but the log gives `[0, -inf]`, which poisons a loss. So log-softmax is computed as $x - \mathrm{logsumexp}(x)$, giving `[0, -1000]`.
     - Wrong: "underflow is as bad as overflow" → Follow-up: what is the true value of $e^{-1000}/(1 + e^{-1000})$, and how far is 0 from it?
  4. Q: You have 30 minutes to implement causal multi-head attention. What do you write first, the attention function or a test? → A shape test and a tiny reference: a loop over positions with explicit masking that the vectorised version must match. The lesson then gives the five components and the working order.
     - Wrong: "the function; tests are for later" → Follow-up: if your function returns the right shape and wrong values at minute 28, how will you know, and how long will it take to find the bug?
- Outline:
  - Coding rounds come in three kinds: implementing a model component from scratch (common for research engineers), practical data manipulation (common for ML and AI engineers), and general data structures and algorithms (many companies keep one such round, usually of medium difficulty).
  - Five implementations to know cold: stable softmax and log-softmax; causal multi-head attention with masking; top-k and top-p sampling with temperature; beam search; a training loop with gradient clipping, a learning-rate schedule and evaluation.
  - Working order: restate the task, write the shapes, write a test, implement, run, state the complexity.
  - The recurring bugs: mask applied after the softmax; heads split along the wrong axis; top-p dropping the token that crosses the threshold; evaluation without `model.eval()` and `torch.no_grad()`; `zero_grad` in the wrong place.
  - Say the shape of every tensor as you create it; the interviewer can then follow, and you catch axis errors early.
  - Rules on AI coding assistants differ by company and by round, and change often. Ask the recruiter what is allowed in each round, and practise the five implementations without one.
- Lab: `sampling-lab` in top-p mode. Predict first: with sorted probabilities $[0.5, 0.3, 0.15, 0.05]$ and $p = 0.9$, which tokens survive, and what is the renormalised probability of the third? Then set $p = 0.9$ and read the kept set.
- Practice (hardest first):
  1. [find-the-bug] (O3) Pick the line.
     ```python
     1  probs = softmax(logits / T)
     2  order = np.argsort(probs)[::-1]
     3  sorted_p = probs[order]
     4  cum = np.cumsum(sorted_p)
     5  keep = order[cum <= p]
     6  out = np.zeros_like(probs); out[keep] = probs[keep]
     7  return out / out.sum()
     ```
     → **Line 5.** `cum <= p` drops the token that crosses the threshold; when the top token's probability exceeds $p$ it keeps nothing and line 7 divides by zero. Fix: `keep = order[(cum - sorted_p) < p]`.
  2. [find-the-bug] (O3) Pick the line.
     ```python
     1  scores = q @ k.transpose(-2, -1) / math.sqrt(d_k)
     2  weights = torch.softmax(scores, dim=-1)
     3  weights = weights.masked_fill(mask == 0, 0.0)
     4  return weights @ v
     ```
     → **Line 3.** The mask is applied after the softmax, so future positions still took part in the normalisation and rows no longer sum to 1. Fix: `scores = scores.masked_fill(mask == 0, float("-inf"))` before line 2.
  3. [predict-output] (O3) `x = np.array([0., -1000.])`. Output of `np.log(np.exp(x) / np.exp(x).sum())`, and of `x - logsumexp(x)`? → **`[0., -inf]` with a divide-by-zero warning; `[0., -1000.]`.**
  4. [short design answer] (O1, O2, O4) Implement beam search of width $B$ for a model that returns next-token log-probabilities. Rubric: keeps $B$ hypotheses with summed log-probabilities; expands each over the vocabulary and keeps the top $B$ overall; moves finished hypotheses out at the end-of-sequence token; applies length normalisation or states the bias toward short outputs without it; states the cost per step ($B \cdot V$ scores, top-$B$ selection); tests with a toy model where greedy and beam search disagree, and checks that $B = 1$ equals greedy.
  5. [numeric] (O1) Top-p with $p = 0.9$ on $[0.5, 0.3, 0.15, 0.05]$. Renormalised probability of the third token? → **0.158** (±0.001); the kept mass is 0.95.
- Review cards:
  - Stable softmax → subtract $\max(x)$ before exponentiating.
  - Where the causal mask goes → on the scores, as $-\infty$, before the softmax.
  - What would happen if top-p kept only tokens with cumulative probability $\le p$? → It drops the threshold-crossing token, and keeps nothing when the top token alone exceeds $p$.
  - Why compute log-softmax as $x - \mathrm{logsumexp}(x)$? → Taking the log of an underflowed probability gives $-\infty$.
  - Working order in a coding round → restate, shapes, test, implement, run, complexity.
- Build: A timed set in the provided test runner: softmax and log-softmax (10 min), causal multi-head attention (30), top-k and top-p sampling (15), beam search (30), training loop (25). Auto-check: hidden tests compare against reference implementations on random inputs in float64 (tolerance $10^{-6}$), including logits of magnitude 1,000, $p$ below the top token's probability, $B = 1$ against greedy, and a loop whose loss must fall on a fixed toy task. (~150 min)
- Sources: No paper sources; practice-based. Huyen 2021, *Introduction to Machine Learning Interviews*.

### `career.ml-system-design` — ML system design is an argument from requirements to numbers
- Path: spine
- Promise: Run a 45-minute ML system design round from goal to monitoring, with traffic, latency and hardware estimated aloud and every model choice tied to a number or a failure mode.
- Minutes: read 22 · practice 40
- Prerequisites: `career.interviews`, `ml.evaluation`, `sys.mlops`
- Objectives:
  - O1: Run the design template in order and within time.
  - O2: Estimate request rates, latency budgets per stage and hardware counts from stated assumptions.
  - O3: Design a multi-stage ranking funnel with candidate counts and per-stage cost.
  - O4: Choose the training label, offline metric and online metric, and say what the label rewards that the business does not want.
  - O5: Handle delayed labels, feedback loops and position bias, and plan the rollout and monitoring.
- Hook: "Design the home feed for a social app with 50 million daily users." Candidates who draw a two-tower model in the second minute run out of time before they have said what a good feed is.
- Socratic sequence:
  1. Q: 50 million daily users each load the feed 20 times a day. Average requests per second? Peak, if peak is 3 times average? → $10^9 / 86{,}400 \approx 11{,}574$ per second on average; about 34,700 at peak.
     - Wrong: "$10^9 / 3{,}600 \approx 278{,}000$" → Follow-up: how many seconds are in a day, and does all the traffic arrive in one hour?
  2. Q: There are $10^9$ candidate posts. The best ranking model costs 50 µs of CPU per candidate. How long would scoring every post take for one request? → 50,000 seconds. So what must the system do? → Score in stages: a cheap retrieval step to about 1,000 candidates, a light ranker to about 100, the heavy ranker on those 100 (5 ms of CPU), then re-ranking for diversity and policy to the 10 shown.
     - Wrong: "add more machines" → Follow-up: at 11,574 requests per second, how many CPU-seconds per second does full scoring need?
  3. Q: Which label do you train on, clicks? → Clicks alone reward clickbait. Use a weighted combination of signals tied to the goal (long dwell, likes, shares, with hides and reports as negatives) and keep a separate online metric (for example sessions per user or 28-day retention) to check it.
     - Wrong: "clicks are what we want" → Follow-up: what feed maximises clicks this week, and what does it do to retention over a quarter?
  4. Q: Card fraud. Chargebacks, the labels, arrive 30–90 days after a transaction. You retrain every week on last week's transactions. What goes wrong? → Most of last week's fraud has no label yet, so it is trained as legitimate; the model learns that new fraud patterns are normal. Train on a window old enough for labels to mature, add early proxy labels from manual review, and keep a small holdout that is never blocked so blocked transactions still yield labels. The lesson then gives the template.
     - Wrong: "nothing; weekly retraining keeps the model fresh" → Follow-up: a fraudulent transaction from last Tuesday has no chargeback yet. Which label does it carry in this week's training set?
- Outline:
  - The template, with minutes for a 45-minute round: clarify the goal and constraints (5); define offline and online metrics (5); estimate scale (3); data and labels (7); architecture, usually a funnel (10); features and models (7); evaluation and rollout (5); monitoring and failure modes (3).
  - Numbers anchor every choice: requests per second, the latency budget per stage, candidate counts per stage, storage, and machines.
  - Ranking systems are funnels: cheap retrieval over a very large pool, then heavier models over fewer candidates, for example $10^9 \to 1{,}000 \to 100 \to 10$.
  - The training label is a proxy. Say what the proxy rewards that the business does not want, and which online metric and guardrail catch it.
  - The failure modes interviewers probe: delayed labels, feedback loops (the model decides what gets labelled), position bias, training–serving skew and leakage through features that are not point-in-time.
  - Offline gains must be confirmed online in an A/B test with guardrail metrics and a decision rule written before the test starts.
- Lab: Worked prediction. Predict first: the request has a 100 ms p99 budget, and network plus feature fetch take 20 ms. How much remains for retrieval and the two ranking stages, and which stage gets the largest share? Then fill the budget table in the lesson's design worksheet and compare with the reference design (80 ms; the heavy ranker gets the largest share, because quality per candidate matters most where the final order is set).
- Practice (hardest first):
  1. [short design answer] (O1, O4, O5) Design fraud detection for card payments: 2,000 transactions per second, a decision within 100 ms, chargebacks 30–90 days later. Rubric: clarifies the cost of a false block against a missed fraud and the possible actions (approve, step-up check, review, block); picks a metric that reflects those costs (expected cost, or recall at the precision the review team can handle), not accuracy; trains on matured labels and uses review outcomes as early labels; computes features point-in-time to avoid leakage; combines rules, a model and a review queue; keeps an unblocked random holdout to measure and label what the model blocks; monitors drift and adaptation by fraudsters; rolls out in shadow mode, then by A/B test.
  2. [numeric] (O2) 50 million daily users, 20 feed loads each per day. Average requests per second? → **11,574** (±2%).
  3. [numeric] (O2, O3) The heavy ranker costs 50 µs of CPU per candidate and scores 100 candidates per request. Peak is 35,000 requests per second, and cores should run at no more than 60% utilisation. Cores needed for this stage? → $35{,}000 \times 100 \times 50\,\mu s = 175$ busy cores; $175 / 0.6 \approx$ **292 cores** (±5%).
  4. [choice] (O4) A new model gains 0.02 offline AUC. The A/B test, powered to detect the expected effect, shows no change in the online metric. Most likely explanation? → **AUC rewards better ordering across all candidates, but users see only the top 10; the gains sit where no one looks.** Distractors: "The A/B test was too short" — the test was powered for the effect. "The AUC was computed wrongly" — no evidence for it. "The model overfits" — overfitting would show in held-out offline AUC.
  5. [ordering] (O1) Order the template: architecture; features and models; clarify the goal; monitoring; metrics; data and labels; scale estimate; evaluation and rollout. → **Clarify the goal → metrics → scale estimate → data and labels → architecture → features and models → evaluation and rollout → monitoring.**
- Review cards:
  - $10^9$ requests per day in requests per second → about 11,574.
  - A typical ranking funnel → $10^9 \to 1{,}000 \to 100 \to 10$, with a heavier model at each stage.
  - What would happen if a fraud model retrained weekly on last week's transactions? → Most new fraud is still unlabelled, so the model learns it is legitimate.
  - Why keep the online metric separate from the training label → The label is a proxy; the online metric checks that optimising it serves the goal.
  - What would happen without an unblocked holdout in fraud? → Blocked transactions never get labels, so the model's mistakes on them stay invisible.
- Build: Two written designs, a home feed and card fraud, at most two pages each, scored by a peer against the rubrics. Each includes a numbers table. Auto-check: the required sections are present, and each numbers table contains requests per second, latency per stage and a machine count, with the arithmetic recomputed from the stated inputs within 2%. (~180 min)
- Sources: Huyen 2022, *Designing Machine Learning Systems*, O'Reilly. Covington, Adams and Sargin 2016, "Deep Neural Networks for YouTube Recommendations", RecSys 2016. Sculley et al. 2015, "Hidden Technical Debt in Machine Learning Systems", NeurIPS 2015.

### `career.llm-system-design` — LLM system design adds tokens, memory and failures no unit test catches
- Path: spine
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Hardware figures (80 GB, 989 TFLOP/s and 3.35 TB/s are H100-class reference values, C10) and hosted-model prices date quickly; the sizing method does not.
- Promise: Design a RAG system, an agent and a self-served model deployment in interview time, sizing memory, GPUs, latency and cost from first principles and naming the failure modes with a control for each.
- Minutes: read 22 · practice 40
- Prerequisites: `career.ml-system-design`, `tf.kv-cache`, `eng.rag`, `eng.agents`, `eng.security`, `evals.llm-judge`, `sys.serving`
- Objectives:
  - O1: Design a RAG system with citations, access control, an evaluation plan and a latency and cost budget.
  - O2: Size a self-served deployment: weight memory, KV bytes per token, concurrent tokens, GPUs, prefill time and decode speed.
  - O3: Design an agent with per-tool permissions, budgets, human confirmation and an evaluation over repeated trials.
  - O4: Name the LLM-specific failure modes (retrieval misses, unsupported citations, prompt injection, runaway loops) and place a control outside the model for each.
- Hook: "Serve a 70B model to 1,000 concurrent users with 4,000-token contexts." The weights fit on one 80 GB GPU in fp8. The KV cache for those users would not fit on eight more.
- Socratic sequence:
  1. Q: 70B parameters in fp8. How much memory do the weights take, and what is left on an 80 GB GPU? → 70 GB, leaving about 10 GB before activations and runtime overhead.
     - Wrong: "it fits comfortably" → Follow-up: what else has to live in GPU memory for every user while they are generating?
  2. Q: The model has 80 layers, 8 KV heads of dimension 128, and an fp8 KV cache. KV bytes per token? For 1,000 users at 4,000 tokens? (Treat 1 GB as $10^9$ bytes.) → $2 \times 80 \times 8 \times 128 \times 1 = 163{,}840$ bytes per token; $4 \times 10^6$ tokens need about 655 GB.
     - Wrong: "multiply by the 64 query heads" → Follow-up: with grouped-query attention, how many K and V heads are stored per layer?
  3. Q: Use groups of 4 GPUs with tensor parallelism: 17.5 GB of weights per GPU, 74 GB usable per GPU after activations and runtime. How many users at 4,000 tokens fit per group, and how many groups serve 1,000? → $(74 - 17.5) \times 4 = 226$ GB of KV per group, $226 \times 10^9 / 163{,}840 \approx 1.38$M tokens, about 344 users; 3 groups, 12 GPUs.
     - Wrong: "$655 / 80 \approx 9$ GPUs" → Follow-up: where do the weights go in that count, and how much of each GPU do they take?
  4. Q: Prefill for a 4,000-token prompt costs about $2 \times 70 \times 10^9 \times 4{,}000$ FLOPs. On one group at 989 TFLOP/s per GPU and 50% utilisation, how long? If 50 users send 4,000-token prompts at the same moment across 3 groups, how long does the last one wait for its first token? → $5.6 \times 10^{14} / (4 \times 989 \times 10^{12} \times 0.5) \approx 0.28$ s; about 17 prompts per group, so the last waits about 4.8 s. Prefix caching of shared system prompts, chunked prefill and a cap on concurrent prefills address it.
     - Wrong: "0.28 s, every prompt takes 0.28 s" → Follow-up: a group runs prefills one after another at full speed. If 17 arrive together, when does the 17th finish?
  5. Q: A RAG assistant over 2 million documents cites a document that does not contain the claim it supports. Where can the system catch this before the user sees it? → After generation: check that each cited passage supports its claim (quoted-span match or an entailment check), drop or flag unsupported claims, and track citation precision in the evaluation suite. The lesson then gives the LLM design template.
     - Wrong: "improve the retriever" → Follow-up: the retriever found a real document; the claim is not in it. Which stage wrote the claim, and what can check it before the user sees it?
- Outline:
  - The LLM template adds five things to ML system design: model choice (hosted or self-served, and size), the context budget, token and cost arithmetic, an evaluation plan (a golden set, a judge calibrated against human labels, online signals), and a security plan (prompt injection, data exfiltration, tool permissions).
  - Sizing a self-served deployment takes four numbers: weight memory, KV bytes per token, concurrent tokens and usable memory per GPU. Then check prefill compute for time to first token and memory bandwidth for decode.
  - Decode check for the example: each step reads the weights and the whole KV cache, $(17.5 + 56.5)$ GB per GPU at 3.35 TB/s, about 22 ms, so about 45 tokens per second per user, ignoring communication.
  - RAG: chunking with metadata (including access control), hybrid lexical and embedding retrieval with the access filter applied at retrieval, re-ranking, generation with citations, and citation checking. Evaluate retrieval (recall@k on labelled queries) separately from generation (faithfulness, answer quality).
  - Agents: a loop with tools, a step and cost budget, per-tool permissions, human confirmation before irreversible actions, and logged traces. Evaluate on a fixed task suite with several trials per task, since runs are stochastic.
  - Prompt injection is not fixed by prompting. Text from untrusted sources must not be able to trigger privileged tools without a check outside the model.
  - Cost per request: input tokens times input price plus output tokens times output price when hosted; GPU-hours divided by requests served when self-served. State both and where they cross.
- Lab: Worked prediction. Predict first: with the model above (80 layers, 8 KV heads, head dimension 128), how many 4-GPU groups serve 1,000 users at 4,000 tokens with an fp8 KV cache, and how many with a bf16 KV cache? Then compute both with the four-number method and compare (3 and 6).
- Practice (hardest first):
  1. [short design answer] (O1) Design question answering with citations over 2 million internal documents for 500 employees, p95 latency under 5 s, with per-document access control. Rubric: clarifies document types, update rate and access rules; ingests with chunking and metadata that carries permissions; applies the permission filter at retrieval, not after generation; uses hybrid retrieval and a re-ranker; generates with citations and checks them; evaluates retrieval recall@k, faithfulness and citation precision with a judge calibrated against human labels; splits the latency budget across retrieval, re-ranking and generation; estimates cost per query; names prompt injection from document content and a control for it; monitors unanswered and low-confidence queries.
  2. [derivation-to-number] (O2) KV bytes per token for 80 layers, 8 KV heads, head dimension 128, fp8 cache. → **163,840 bytes.**
  3. [numeric] (O2) Same model, 1,000 users at 4,000 tokens each. Total KV cache in GB ($10^9$ bytes)? → **655 GB** (±1%).
  4. [numeric] (O2) Prefill of 4,000 tokens on a 70B dense model, on 4 GPUs at 989 TFLOP/s each and 50% utilisation. Time in seconds? → **0.28 s** (±0.02).
  5. [short design answer] (O3) Design a coding agent that edits a repository and opens pull requests. Rubric: lists its tools with permissions (read files, run tests in a sandbox, write to a branch; no push to the main branch, no access to secrets); sets step and cost budgets; requires human review before merge; evaluates on a fixed task suite with hidden tests and several trials per task, reporting the pass rate with an interval; logs full traces; names prompt injection through repository files and issue text, with a control outside the model.
  6. [choice] (O1, O4) Users report that the assistant answers confidently from a superseded policy. What do you check first? → **Whether retrieval returned the current document: index freshness and retrieval recall on that query.** Distractors: "Switch to a larger model" — the model answers from what retrieval gave it. "Lower the temperature" — does not change which document was retrieved. "Add 'use only current policies' to the prompt" — the model cannot tell which passage is current without metadata.
- Review cards:
  - KV bytes per token → $2 \times$ layers $\times$ KV heads $\times$ head dimension $\times$ bytes per value.
  - Prefill FLOPs → about $2 \times$ parameters $\times$ prompt tokens.
  - What would happen if access control were applied after generation? → The model may already have used restricted text in its answer.
  - Why can't a system prompt fix prompt injection? → The model cannot reliably separate instructions from data; the control has to sit outside it.
  - What does an agent evaluation need that a classifier evaluation does not? → Several trials per task, because runs are stochastic, on tasks with checkable outcomes.
- Build: Three written designs (RAG with citations, a coding agent, 70B serving), each with a numbers table, scored by a peer against the rubrics. Auto-check: a checker recomputes each numbers table (KV bytes per token, total KV, GPU count, prefill time, decode step time) from its stated inputs and flags any entry off by more than 2%. (~240 min)
- Sources: Lewis et al. 2020, "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", arXiv:2005.11401. Ainslie et al. 2023, "GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints", arXiv:2305.13245. Kwon et al. 2023, "Efficient Memory Management for Large Language Model Serving with PagedAttention", arXiv:2309.06180. Greshake et al. 2023, "Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection", arXiv:2302.12173.

### `career.behavioural` — Behavioural rounds score evidence, so bring stories with numbers
- Path: spine
- Promise: Answer behavioural questions with first-person stories that carry a measured result, drawn from a bank that covers every competency the loop scores.
- Minutes: read 15 · practice 25
- Prerequisites: `career.interviews`
- Objectives:
  - O1: Tell a story in situation–task–action–result form, with the action in the first person and a number in the result.
  - O2: Build a bank of 6–10 stories mapped to the competencies loops score.
  - O3: Answer failure and conflict questions with your own mistake, its cost and what you changed.
  - O4: Ask the interviewer questions that reveal how the team works.
- Hook: "Tell me about a time you disagreed with a teammate." The answer uses "we" eleven times and "I" twice, and the interviewer writes "individual contribution unclear."
- Socratic sequence:
  1. Q: Answer A: "We improved the model's latency a lot as a team." Answer B: "I profiled the service, found that tokenisation took 60% of p99, moved it to a batched tokenizer, and p99 fell from 420 ms to 180 ms." What can the interviewer write down for each? → For A, nothing specific. For B, ownership, a method, technical depth and a measured result.
     - Wrong: "A shows teamwork, which is what they want" → Follow-up: from A, what did this candidate do?
  2. Q: "Tell me about a failure." You describe a project that slipped because another team missed its deadline. What competency does that give evidence for? → Almost none; there is no mistake of yours and nothing you changed. What would? → A decision you made, what it cost, what you changed, and evidence that the change worked.
     - Wrong: "it shows I can handle setbacks" → Follow-up: what did you do differently afterwards, and how would the interviewer know?
  3. Q: The loop asks about conflict, failure, ambiguity, impact, influence without authority, a technical decision, a deadline and feedback you received. You have 8 stories. Can one story serve two questions? → Yes, but map them so every competency has at least one story and no story is told twice in the same loop. The lesson then gives the form and the bank.
     - Wrong: "no, each question needs its own story" → Follow-up: a story where you settled a disagreement about a technical decision under a deadline. How many of the eight questions does it answer?
- Outline:
  - Situation and task take two sentences. The action is most of the answer and is in the first person. The result has a number and what you learned.
  - Keep 6–10 stories, each tagged with the competencies it shows and the numbers in it.
  - A failure story contains your mistake. A conflict story shows that you understood the other position and how the disagreement was settled.
  - Research scientists also give a research talk: one result, how you know it holds, what would falsify it, what you would do next. Prepare for "why didn't you try X?"
  - Your questions are scored too, and they are how you learn about the team: how success in the role is measured, what shipped last quarter and how it was evaluated, who makes decisions.
- Lab: Worked prediction. Predict first: in a provided transcript of a three-minute answer, what share of the sentences describe the candidate's own actions? Then highlight those sentences and count (fewer than one in five in the provided weak answer).
- Practice (hardest first):
  1. [short design answer] (O1, O3) Write a STAR answer to "Tell me about a technical decision you would make differently now." Rubric: first person throughout the action; the decision named; what you knew when you made it; its cost with a number; what you now do differently; under 300 words.
  2. [short design answer] (O2) Fill the story bank table: 8 stories against the 8 competencies in step 3. Rubric: every competency covered; every story carries a number; no story is tagged with a competency it does not show.
  3. [choice] (O1) Best answer to "Why are you leaving your current job?" → **One or two sentences on what you want next that this role offers, specific to this team.** Distractors: "A detailed account of problems with your manager" — raises doubt about you and gives no evidence for the role. "The pay" — may be true, but shows nothing the loop scores. "I'm not sure yet" — signals that you have no target.
  4. [free recall] (O4) Four questions to ask an interviewer that reveal how the team works. → For example: how success in this role is measured at six months; what the team shipped last quarter and how it was evaluated; how roadmap or research decisions are made and by whom; what happened on the last project that did not work.
- Review cards:
  - Longest part of a STAR answer → the action, in the first person.
  - What would happen if your failure story blamed another team? → No evidence of ownership or learning gets recorded.
  - Size of a story bank → 6–10 stories, each tagged by competency.
  - A research talk must state → one result, how you know it holds, and what would falsify it.
- Build: A story bank of 8 written stories; rehearse two aloud with a peer who scores them against the rubric. Auto-check: 8 stories; each contains a number; each is tagged with at least one competency; all 8 competencies covered. (~150 min)
- Sources: No paper sources; practice-based.

### `career.offers` — An offer is a cash flow with risk attached; compare it as one
- Path: elective
- Promise: Put two offers on the same footing, with vesting, cliffs and private-company equity discounted under assumptions you state, and negotiate with facts.
- Minutes: read 15 · practice 17
- Prerequisites: `career.search`
- Objectives:
  - O1: Compute an offer's yearly value from base salary, expected bonus and equity vesting with a cliff.
  - O2: Value private-company equity with a stated probability of liquidity, and find the break-even probability between two offers.
  - O3: Tell options from restricted stock units by where their value comes from.
  - O4: Write a negotiation request that names a component, an amount and the facts behind it.
- Hook: Offer A pays a 200k base. Offer B pays 170k plus 400k of equity over four years. B looks like 270k a year until you ask what the equity is worth if the company is never sold.
- Socratic sequence:
  1. Q: B's equity vests over 4 years with a one-year cliff, then monthly. You leave after 11 months. How much has vested? After 13 months? → Nothing at 11 months; at 13 months, $13/48 \approx 27.1\%$, about 108k.
     - Wrong: "$11/48$ at month 11" → Follow-up: what does the cliff say happens before month 12?
  2. Q: B is private. Assume a 50% chance the equity is ever worth the latest valuation and a 50% chance it is worth nothing. Expected yearly value of B? And at 25%? → $170 + 100 \times 0.5 = 220$k, above A; at 25%, $195$k, below A. The ranking turns on an assumption, so state it.
     - Wrong: "use the face value; that is what the company says it is worth" → Follow-up: what is a share worth if there is never a sale, listing or buyback?
  3. Q: B's 400k is in options with a strike price equal to today's value per share. If the company's value never rises, what are the options worth? → About zero: an option's value is the gap between the share price and the strike. So ask whether "400k" means shares times today's price or the gap above the strike. The lesson then gives the method.
     - Wrong: "400k, the number on the offer" → Follow-up: an option lets you buy a share at the strike price. If the share price equals the strike, what do you gain by buying?
- Outline:
  - Annualise: base, expected bonus, and equity vesting in the first year and in later years; the first year differs when there is a cliff or a signing bonus.
  - Public-company stock units are close to cash at today's price, with volatility. Private-company equity needs a stated probability of liquidity and a discount.
  - An option is worth the share price minus the strike, so a grant quoted at the share price overstates it. Exercise windows after leaving and tax treatment change the value; they depend on jurisdiction, so get professional advice.
  - Negotiate with facts: competing offers, the level for the role, and what you bring. Ask for a specific component and amount; signing bonus and equity often move more than base.
  - Terms beyond pay change what the job is worth to you: the team, compute access for research roles, publication policy, location.
- Lab: Worked prediction. Predict first: at what probability of liquidity do offers A and B from the hook have equal expected yearly value? Then solve $200 = 170 + 100p$ and compare ($p = 0.3$).
- Practice (hardest first):
  1. [derivation-to-number] (O2) Offer A: 200k base. Offer B: 170k base and 400k of equity vesting evenly over 4 years, worth face value with probability $p$ and nothing otherwise. Break-even $p$? → **0.30.**
  2. [numeric] (O1) Four-year vesting, one-year cliff, monthly after the cliff. Fraction vested at month 18? → **0.375** ($18/48$).
  3. [short design answer] (O4) Write a request to raise an offer, using a competing offer. Rubric: states continued interest; gives the competing figure as a fact; names the component to change and the amount; no ultimatum you do not mean; under 150 words.
  4. [choice] (O2) The largest risk in comparing a private-company equity grant at face value? → **It assumes a sale or listing at the latest valuation, which may never happen.** Distractors: "Tax always takes half" — depends on jurisdiction and is not the main risk. "Vesting is too slow" — the schedule is known in advance. "It can never be sold before a listing" — tender offers and acquisitions also create liquidity.
  5. [choice] (O3) Where does a stock option's value come from, compared with a restricted stock unit's? → **An option is worth only the share price above its strike, and you pay the strike to exercise; an RSU is worth the full share price when it vests.** Distractors: "Both are worth the full share price" — the option holder pays the strike. "Options never expire" — they lapse after a fixed term, often within months of leaving. "RSUs must be bought" — they are granted, and taxed as income at vesting in most countries.
- Review cards:
  - What vests before a one-year cliff → nothing; at the cliff, the first year's share vests at once.
  - Break-even probability between a higher base and private equity → solve $\text{base}_A = \text{base}_B + \text{yearly equity} \times p$.
  - What would happen to a comparison if the private company never had a liquidity event? → Its equity would count as zero.
  - Where an option's value comes from → the share price minus the strike, not the share price.
- Build: none.
- Sources: No paper sources. Not financial or legal advice; the lesson says where professional advice is needed.

### `career.operating` — The strongest people run short loops, read with a system, write decisions down and score their predictions
- Path: elite
- Promise: Measure and shorten your iteration loop, run a reading system, write a one-page decision document, and keep a scored record of your predictions.
- Minutes: read 18 · practice 22
- Prerequisites: `career.roles`, `research.experiments`
- Objectives:
  - O1: Measure time to first signal and shorten it with a proxy you have checked against full runs.
  - O2: Triage a week of papers, read a few deeply, and reproduce one a month.
  - O3: Write a one-page decision document with the recommendation first.
  - O4: Record predictions with probabilities before results and score them with the Brier score.
- Hook: Two engineers start with the same skill. One runs 3 experiments a week with a two-hour loop to a first signal; the other runs 30 with a ten-minute loop on a checked proxy. A quarter later their skill is no longer the same.
- Socratic sequence:
  1. Q: Loop A takes 2 hours from idea to first signal; loop B takes 10 minutes. In 6 focused hours, how many tries does each get? If 1 idea in 10 works, how many working ideas per day? → 3 against 36; 0.3 against 3.6.
     - Wrong: "B's runs are smaller, so they do not count" → Follow-up: what would a 10-minute run have to predict about the full run to count, and how would you check that it does?
  2. Q: 40 new papers a week appear in your area, and you can read 3 in depth. How do you choose? → Triage by abstract, main figure and claims; read in depth the ones that would change what you do; reproduce one a month.
     - Wrong: "read the most-cited" → Follow-up: how many citations does a paper released this week have?
  3. Q: You predicted "this change helps" with probabilities 0.9, 0.6 and 0.2. It helped the first time and not the other two. Brier score? What does always saying 0.5 score? → $((0.9-1)^2 + 0.6^2 + 0.2^2)/3 = 0.41/3 \approx 0.137$; always 0.5 scores 0.25. Lower is better.
     - Wrong: "0.57, the mean of 0.9, 0.6 and 0.2" → Follow-up: the Brier score averages the squared gap between each forecast and what happened, 1 or 0. What is the gap for the first prediction?
  4. Q: Your team must choose between two approaches. Option one: a 30-minute meeting. Option two: a one-page document with the decision, options, evidence and recommendation, circulated before a 15-minute meeting. Which leaves a decision someone can review in six months? → The document. The lesson then sets out the four practices.
     - Wrong: "the meeting, it is faster" → Follow-up: in six months someone asks why you chose. What do they read?
- Outline:
  - Iteration speed: measure time to first signal; shorten it with smaller proxies checked against full runs, cached data and automated evaluation.
  - Taste is a trained prediction of which problems and results matter. Train it by writing predictions before results and scoring them.
  - Reading: triage widely, read a few papers in depth, reproduce one a month, and keep notes as claims with their evidence.
  - Writing: decision documents lead with the recommendation; experiment logs are written the same day. A decision that cannot be written on a page is not yet made.
  - Calibration: score your forecasts. A calibrated person's 70% comes true about 70% of the time.
  - Choose problems that matter if they work and where you can make progress. Hamming asked: what are the important problems in your field, and why aren't you working on them?
- Lab: Worked prediction. Predict first: your own Brier score on 10 forecasts about experiments you will run this week. Record the forecasts, run the experiments, then compute the score and compare it with 0.25.
- Practice (hardest first):
  1. [short design answer] (O3) Write a one-page decision document choosing between two evaluation approaches for a RAG system, from the data provided. Rubric: decision in the first sentence; each option with its evidence and cost; what result would change the decision; under 400 words.
  2. [numeric] (O4) Brier score for predictions $[0.9, 0.6, 0.2]$ with outcomes $[1, 0, 0]$? → **0.137** (±0.001).
  3. [numeric] (O2) 40 new papers a week appear in your area. You triage each in 3 minutes, read 3 in depth at 2 hours each, and reproduce one paper a month at 16 hours. Hours per week? → 2 + 6 + 16 × 12 / 52 = **11.7 h** (tolerance ±0.2).
  4. [numeric] (O4) Brier score of always predicting 0.5, whatever the outcomes? → **0.25.**
  5. [choice] (O1) Your 10-minute proxy disagrees with the full run on 4 of 10 past comparisons. What next? → **Stop deciding on this proxy and find one that agrees on past comparisons (larger model, more tokens, a different metric) before running more.** Distractors: "Run more proxy experiments" — more of a signal already shown to mislead. "Use only full runs from now on" — gives up the speed without trying a better proxy. "Average the proxy and full results" — mixes a biased signal into the decision.
  6. [free recall] (O1–O4) The four practices of this lesson. → **Short checked iteration loops; a reading system; written decisions; scored predictions.**
- Review cards:
  - Brier score → mean squared difference between predicted probability and outcome; lower is better; always 0.5 scores 0.25.
  - What would happen if you shortened your loop with a proxy you had not checked? → Fast decisions on a signal that may point the wrong way.
  - Hamming's question → what are the important problems in your field, and why aren't you working on them?
  - Reading system → triage widely, read a few in depth, reproduce one a month.
- Build: A four-week operating log: a probability for each experiment's outcome written before it runs, the outcome, and a weekly Brier score; one decision document; one reproduction note. Auto-check: at least 20 forecasts, each timestamped before its outcome; Brier scores recomputed and matched. (~240 min)
- Sources: Hamming 1986, "You and Your Research", talk at Bell Communications Research. Brier 1950, "Verification of Forecasts Expressed in Terms of Probability", *Monthly Weather Review* 78(1). Schulman 2020, "An Opinionated Guide to ML Research", blog post.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `career` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `career` lessons, so there is one exam. Prerequisite tracks: `ml`, `dl`, `tf`, `llm`, `code`, `sys`, `eng`, `evals`, and `research` on the elite path.
  - Spine: 9 lessons; 6 items from prerequisite tracks, 18 from `career`.
  - Elite path: 10 lessons; 4 items from prerequisite tracks, 20 from `career`.
  - With `career.offers` started too: 11 lessons; 2 items from prerequisite tracks, 22 from `career`.
- Objectives covered: spine objectives of `career` (`career.roles` through `career.behavioural`); earlier tracks: `tf.attention` and `tf.kv-cache` (implementation and sizing), `ml.evaluation` and `evals.statistics` (metrics and multiple comparisons), `sys.serving` (prefill and decode arithmetic), `eng.rag` and `eng.security` (retrieval design and prompt injection).
- Not in this exam: the mock interview loop. It is the Phase 9 capstone, deliverable 5, scored on the lesson rubrics by two peers (decision U1).
- Sample items:
  1. [numeric] A model has 32 layers, 8 KV heads of dimension 128 and a bf16 KV cache. KV bytes per token, and total KV for 64 users at 8,000 tokens each in GB ($10^9$ bytes)? → **131,072 bytes (128 KiB); 67.1 GB.** ($2 \times 32 \times 8 \times 128 \times 2 = 131{,}072$; $512{,}000 \times 131{,}072 = 6.71 \times 10^{10}$.)
  2. [short design answer] "Your A/B test shows +0.4% on the primary metric at $p = 0.03$. One of 12 secondary metrics is significant at $p = 0.04$. What do you report, and what do you decide?" Rubric: reports the primary effect with its confidence interval; notes that with 12 secondary tests at $\alpha = 0.05$ about 0.6 false positives are expected and the chance of at least one is $1 - 0.95^{12} \approx 0.46$, so the secondary result is exploratory; decides on the primary metric and guardrails named before the test; proposes a follow-up test if the secondary result matters.
  3. [find-the-bug] `def log_softmax(x): return np.log(np.exp(x) / np.exp(x).sum())`. What fails, and the fix? → **Overflow to `nan` for large logits and `-inf` for very negative ones. Fix: `m = x.max(); return x - m - np.log(np.exp(x - m).sum())`.**

## Capstone (Phase 9)
**Brief.** Pick one target role and assemble the packet you would send for it, then pass a full mock loop run by two peers who did not see your preparation. The capstone checks two things: that a reviewer can verify your skill in minutes, and that you can show it under interview conditions.

**Deliverables.**
1. A gap analysis for the target role from three current postings (the `career.roles` build), with every gap closed by a named build or capstone, or explicitly accepted with a reason.
2. A portfolio site with three project pages for the capstones mapped to the role (the `career.portfolio` template): a claim with a number on the first line, one figure, one command that reproduces the result, limitations.
3. A one-page résumé that passes the `career.search` lint.
4. The story bank from `career.behavioural`.
5. A full mock loop of four rounds with two peer interviewers, scored on the lesson rubrics, with the interviewers' written evidence.
6. A one-page retrospective: the weakest round, why, and the specific preparation you will do before a real loop.

**Auto-checks.** Site links resolve; each reproduce command runs in the school's container within its stated time; the résumé is one page and passes the lint; all rubric files are complete and signed by two distinct peers.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Role fit | No target role, or projects unrelated to it | Target named; projects only loosely mapped | Every requirement in the postings mapped to evidence or a named gap | Gaps closed with new work completed during the capstone |
| Evidence quality | Claims without numbers or reproduce commands | Numbers present, but no baseline or variance | Each page has a number with its baseline, variance and a working reproduce command | A reviewer outside the school reproduces one result from the page alone |
| Technical rounds (theory and coding; round scores run from 1 to 4) | Below 2 on either round | 2 on both | 3 on both | 4 on one and at least 3 on the other |
| System design | No numbers, or numbers wrong by an order of magnitude | Numbers present with errors that change the design | Numbers right; design follows from them; failure modes named | Also names the controls and the evaluation that would show the design works |
| Communication (behavioural and writing) | Stories without first-person actions or results | Stories have actions but few numbers | Every story has a first-person action and a measured result; documents lead with the claim | Peers' evidence notes quote specific results from every round |

**Time.** About 12 hours of learner working time on top of the career builds it reuses, counted apart from the lesson hours.
