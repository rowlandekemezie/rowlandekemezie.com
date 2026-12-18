# Review: Phases 4–5 (`tf`, `llm`, `eng`, `evals`)

Scope: `tf.md`, `llm.md`, `eng.md`, `evals.md` and `phases-4-5-summary.md`. Every number, equation
and expected answer was recomputed in Python (numpy only). A script checked the structure of all 46
lessons. Citations from 2023 on, and any that looked doubtful, were checked by web search.

## Verdict

Phases 4–5 were in good shape before this pass. About 150 answers were recomputed; 10 answers or
claims were wrong or loose, and each is fixed. Coverage was close to CS336 (minus systems, which live in `sys`),
Karpathy's GPT and tokenizer builds, Chip Huyen's *AI Engineering* and the Hamel Husain and Shreya
Shankar approach to evals. Three things held the phases back. First, `llm.pretraining`
re-taught warmup, which `dl.schedules` already teaches. Second, the learner never touched a real
open-weight checkpoint before Phase 5. Third, 14 lessons had no "why" review card, and every Build
used "Est. N h" where the other tracks use "(~N min)". All three are fixed. What remains is in
"Not fixed" at the end. Most of it is for a maintainer: a model to pin for the new GPU step, and
volatile flags to add when these become lesson files.

## Changes, by lesson

### Errors fixed
- `tf.kv-cache`, Socratic step 4: the math time for one decode step of an 8B model was given as
  0.03 ms. It is $2\times8\times10^9/10^{15}=0.016$ ms. The question now says "8B parameters in
  bf16 (16 GB)", so the learner can compute both times.
- `tf.kv-cache`, Lab: said "roughly 16 GB" per token next to "about 220" tokens/s, but 16 GB gives
  209. The `roofline` lab uses about 15 GB, since the input embedding table is indexed, not read.
  The text now says 15 GB and gives that reason.
- `llm.data`, worked prediction: claimed the flag probability crosses one half at
  $(1/20)^{1/5}=0.55$. The exact crossing is 0.509, and at 0.55 the probability is already 0.64.
  The answer now gives 0.51 and calls 0.55 the rule of thumb. Practice item 1 already said
  "approximate" and stays.
- `llm.pretraining`, find-the-bug: said the buggy cosine schedule "ends early". It doesn't: it still
  reaches zero at the last step. The item was replaced (see below), so the false claim is gone.
- `tf.attention`, Socratic step 1: the expected answer said "trophy" is overwritten the most
  times, but "The" is overwritten more, and the follow-up asked a different question. The step now
  asks which word the RNN vector holds more precisely, "trophy" (7 steps back) or "suitcase"
  (1 step back), as in the example in `02-voice.md`. The wrong answer "both equally" gets a
  follow-up about 512 numbers carrying a 2,000-word document.
- `tf.tokenization`, Socratic step 2: the expected answer "There is none" was wrong for a word-level
  vocabulary. It is the shared `<unk>` ID. The follow-up now asks what the model can tell apart
  about two different words that both read the `<unk>` row.
- `eng.adapt`, Socratic step 5: compared a 3-point gap between two systems with the standard error
  of one accuracy, the wrong yardstick for a difference. It is now a paired question: same 100
  items, 9 disagreements, the fine-tune wins 6 and prompting wins 3, exact McNemar $p=0.51$.
  Practice item 2 (standard error of 0.86 on 100 items) still tests O3 and stays.
- `evals.contamination`, Hook: "81% against 69%" was a 12-point drop attributed to Zhang et al.
  2024. The published (NeurIPS) version reports drops of up to 8 points; 13 was the preprint's
  figure. The hook now says 81% and 73%, "drops of up to 8 points".
- `eng.security`, review card: "with probability 0.98" now reads "about 0.98
  ($1-0.98^{200}=0.982$)".
- `llm.inference`, review card: "4× larger batch, still memory-bound → 4× cheaper" holds only
  while weight reads dominate each step, since every added sequence brings its own KV-cache reads.
  The card now states that condition.

### Socratic sequences rewritten
- `llm.pretraining`, step 4 (and O4, practice 3, a review card, the Build): the step asked whether
  full learning rate is safe when Adam's $v$ has seen one gradient. `dl.schedules` (Phase 3 spine)
  asks the same thing. The step now asks what happens when a cosine run planned for 100k steps is
  stretched to 200k at step 60k: the LR jumps from 0.35 to 0.79 of peak. That motivates
  warmup–stable–decay (WSD). O4 now reads "Compute the learning rate under cosine and WSD
  schedules, and explain why cosine ties a run to its planned length while WSD lets it be
  extended". Practice 3 is a WSD find-the-bug (the decay divides by `total - warmup`, so the LR
  drops 10× at step 90,000). The Build now implements WSD with cosine as an option. `dl.schedules`
  was added as a prerequisite, and to the track's Requires line.
- `llm.test-time-compute`, step 4: the expected answer was "It depends". It now gives a concrete
  case each way: unit tests → ten samples, then keep one that passes; an essay with no checker →
  longer reasoning, or a vote if answers are canonical.
- `eng.prompting`, step 3: the follow-up asked where context is used least reliably, which doesn't
  lead to "put the question last". It now asks which positions are used most reliably and which of
  them sits where the answer begins.
- `evals.why`, step 2: the answer implied that "gap smaller than one standard error" settles the
  question. It now says the two numbers alone don't show B is better, and that `evals.statistics`
  computes the interval on the paired difference.

### Structure
- Builds: all 39 "Est. N h" lines became "(~N min)", as in `dl.md`. `llm.reasoning-rl` reads
  "(~180 min on CPU)". The summary's conventions line was updated.
- "Why" review cards were missing in 14 lessons (`learning-system.md` §4.1 asks for one "why" and
  one "what would happen if" card). Added or rephrased in `tf.embeddings`, `tf.encoders`, `llm.sft`,
  `llm.lora`, `llm.distillation`, `llm.quantization`, `llm.inference`, `eng.tool-use`,
  `eng.retrieval`, `eng.production`, `eng.adapt`, `eng.multi-agent`, `evals.agentic`,
  `evals.benchmarks`. `llm.distillation`'s what-if card was reworded to say "what would happen".
- `llm.distillation`: 3 of 5 practice items were recognition items. A free-recall item was replaced
  by a derivation (O2): student [0.5, 0.25, 0.25] over cat, lynx, truck; the gradient $p-y$ is
  $[-0.5, 0.25, 0.25]$ for a one-hot "cat" and $[-0.2, 0, 0.2]$ for the teacher's soft target.
  Recognition is now 2 of 5.
- `evals.benchmarks`, Outline: "Construct validity: does the task measure the claimed ability?"
  was a rhetorical question and is now a statement.
- `llm.pretraining`, Q4: "just" removed (banned word).
- Script results after all edits: every lesson has every field, 3–7 Socratic steps each with a
  wrong answer and a follow-up, at least 3 practice items with at least half non-recognition, every
  objective tested by an item, at least 4 cards including a "why" and a "what would happen if"
  card, and a Build with minutes or "none". No banned words outside Sources.

## Gaps added
Each was checked against CS224n, CS336, Karpathy's nanoGPT and "Let's build GPT", the Hugging Face
LLM course, Chip Huyen's *AI Engineering*, and Hamel Husain and Shreya Shankar's eval material.
- One real checkpoint (`llm.lora`, Build, +60 min). Until now every model the learner touched was
  one they built. The Build now ends by applying their LoRA wrapper to a pinned open-weight chat
  model of about 0.5B parameters, loaded with Hugging Face `transformers` and fed through its own
  chat template, on their GPU or a free hosted notebook (C3). It is checked against a pinned
  reference loss (C13). This is the Hugging Face course's main skill, met once, without a
  library tutorial.
- Self-hosting break-even (`eng.cost-latency`, outline bullet, practice item 2, O4 widened, practice
  +3 min). A $2.50/h GPU at 2,500 tokens/s costs $0.28 per million at full load and $1.39 at 20%
  utilisation, so a $1 API wins below about 28%. This is Chip Huyen's build-or-buy question with
  numbers.
- WSD schedules (`llm.pretraining`, above). Hägele et al. 2024; Hu et al. 2024.
- Multi-head latent attention (`tf.kv-cache`, outline). DeepSeek-V2 reports a 93.3% smaller cache.
- Mixed layer types for long context (`tf.long-context`, outline, a new practice item, practice +2
  min): Gemma 2's alternating 4,096-token sliding-window and global layers, Jamba's 1 attention
  layer per 7 Mamba layers. The new item asks what fraction of the cache is left with half the
  layers windowed at 128k (0.516).
- GRPO's normalisation biases (`llm.reasoning-rl`, outline and a what-if card): per-response length
  averaging lets wrong answers grow; std normalisation overweights nearly all-right or all-wrong
  prompts (Liu et al. 2025, Dr. GRPO; Yu et al. 2025, DAPO).
- FP8 and microscaling formats (`llm.quantization`, outline): E4M3/E5M2, and MXFP4 at 4.25 bits
  per weight, tied to the lesson's existing per-group scale formula.
- Min-p sampling (`tf.sampling`, outline), with the 2025 re-analysis that found its claimed gains
  don't hold, so the lesson's point stays "measure any sampler on your own task".
- Prompt optimisers (`eng.prompting`, outline): DSPy, and the held-out split it needs.
- Server-side tools (`eng.tool-use`, outline): some providers run web search or code execution on
  their side; every tool you define still runs in your code.
- First-failure transition counts for agents (`evals.agentic`, outline): label each failed run's
  first failing stage and count transitions from the last good stage. This is the Husain and
  Shankar technique for multi-step traces.

Already covered before this pass, so nothing added: long context, MoE, test-time compute,
structured output, agent evals with pass^k, cost and latency budgets, LLM judges validated against
human labels, criteria drift, contamination, arenas.

## Left out on purpose
Added to the tracks' "What it leaves out" lists:
- Model merging (`llm.md`): an afternoon's reading once LoRA's $\Delta W$ is understood, and when
  it works is still found mostly by trial.
- Computer-use and browser agents (`eng.md`): the loop, budgets, end-state grading and injection
  defences carry over; screen reading belongs with `mm.vlm`; the products change too fast.
- Semantic response caching (`eng.md`): trades correctness for cost in ways only an eval can price.
  Prompt caching is taught instead.

Left out without a note in the tracks:
- Muon, Lion and Shampoo: `dl.optimizers` names them. A pretraining lesson doesn't need a second
  optimizer survey.
- Library tutorials (TRL, PEFT, LangChain): one real checkpoint is enough to show the mapping; the
  tracks already explain why framework tutorials are out.

## Noise and hours
- Cut: the warmup content repeated from `dl.schedules` (above). Nothing else in these tracks
  repeats an earlier lesson. `sys.training-memory` overlaps `llm.pretraining` O2 and O5, but it
  comes later and goes deeper, so `llm.pretraining` keeps the 16-bytes-per-parameter estimate it
  needs for budgets.
- Spine hours: Phases 4–5 now come to 100.7 spine hours, 74 of them builds. That share fits exit
  competences that are things a learner implements. The capstones reuse most spine builds: the
  tokenizer, GPT, sampler, KV cache, budget sheet, scaling fit, SFT collator, LoRA, GRPO and
  quantizer in Phase 4, and the eval kit in Phase 5.
- Judgement call, not changed: `evals.contamination` is spine though only the elite
  `evals.benchmarks` requires it. It stays, because leakage into few-shot pools and fine-tuning
  data is a product-eval failure an engineer meets, and the lesson teaches that check.
- New totals: `tf` 24.0 / 24.8 / 25.3 (spine / elite path / core); `llm` 27.5 / 31.8 / 32.4; `eng`
  28.2 / 31.0 / 31.6; `evals` unchanged at 21.0 / 23.8 / 23.8. All four: 100.7 / 111.5 / 113.1. The
  elite total is computed from minutes, so it is 0.1 above the sum of the rounded rows. Track headers
  and the summary tables were updated. Spine with exams and capstones stays about 150 hours.

## Content that will date (C14)
Added to the summary's conventions list. When these become lesson files they need `verified` and
`volatile: true`: `eng.cost-latency` (prices, cache discounts, batch APIs, thinking budgets),
`eng.structured-output` (provider JSON and schema modes), `eng.tool-use` (MCP, hosted tools),
`eng.production` (snapshots and aliases), `evals.benchmarks` (arenas, leaderboards). Named models
in `llm.moe`, `llm.reasoning-rl` and `tf.long-context` are examples of mechanisms and can stay
until they read as old. The new break-even item labels its prices as examples, as C14 asks.

## Citations checked
Method: web search in standard mode. arxiv.org itself was not reachable from this session (direct
fetches failed with a DNS error, and export.arxiv.org returned 403), so each check rests on search
results that quote the arXiv listing, the venue page or the paper's HTML.

Confirmed as cited (title, authors, identifier, and the claim the lesson makes): Ainslie et al.
2023 (GQA); Liu et al. 2023 (Lost in the Middle, TACL); Chen et al. 2023 (position interpolation);
Peng et al. 2023 (YaRN); Xiao et al. 2023 (attention sinks); Hsieh et al. 2024 (RULER); Penedo et
al. 2024 (FineWeb); Muennighoff et al. 2023 (about 4 epochs); Shumailov et al. 2024 (Nature);
Schaeffer, Miranda, Koyejo 2023; Zhou et al. 2023 (LIMA, 65B, 1,000 examples); Dettmers et al. 2023
(QLoRA, 65B on 48 GB); Biderman et al. 2024; Sharma et al. 2023; Azar et al. 2023; DeepSeek-AI 2025
(R1; R1-Zero AIME pass@1 15.6% → 71.0%); Shao et al. 2024; Lightman et al. 2023; Snell et al. 2024;
Lin et al. 2023 (AWQ); Jiang et al. 2024 (Mixtral; little topic specialisation in routing);
DeepSeek-AI 2024 (V3; bias-based balancing without an auxiliary loss); Kwon et al. 2023
(PagedAttention, SOSP); Rafailov et al. 2023 (DPO); Willard, Louf 2023; Schick et al. 2023
(Toolformer); MCP (announced by Anthropic, November 2024); Jimenez et al. 2023 (SWE-bench); Anthropic
2024, "Building effective agents"; Packer et al. 2023 (MemGPT); Greshake et al. 2023; Wallace et
al. 2024; Willison 2025 (lethal trifecta, 16 June 2025); Chen, Zaharia, Zou 2023 (FrugalGPT, and
behaviour drift); Qi et al. 2023 (benign fine-tuning erodes safety); Du et al. 2023; Miller 2024;
Yao et al. 2024 (τ-bench, pass^k); Zheng et al. 2023; Dubois et al. 2024; Shankar et al. 2024
(criteria drift); Zhang et al. 2024 (GSM1k); Chiang et al. 2024 (Bradley–Terry with bootstrap
intervals).

Corrected:
- Sardana, Frankle 2023 → Sardana, Portes, Doubov, Frankle 2023, ICML 2024 (in-text: "Sardana et
  al. 2023").
- Snell et al. 2024: venue added (ICLR 2025, published under a slightly different title).
- Zhang et al. 2024: the hook's number, above.

Added, each confirmed the same way: Hu et al. 2024 (MiniCPM, which named WSD), arXiv 2404.06395;
Hägele et al. 2024, NeurIPS 2024, arXiv 2405.18392; DeepSeek-AI 2024 (V2), arXiv 2405.04434; Gemma
Team 2024, arXiv 2408.00118; Lieber et al. 2024 (Jamba), arXiv 2403.19887; Liu et al. 2025, arXiv
2503.20783; Yu et al. 2025 (DAPO), arXiv 2503.14476; Micikevicius et al. 2022 (FP8), arXiv
2209.05433; Rouhani et al. 2023 (microscaling), arXiv 2310.10537; Nguyen et al. 2024 (min-p), ICLR
2025, arXiv 2407.01082; Schaeffer, Kazdan, Denisov-Blanch 2025, arXiv 2506.13681 (now titled
"Min-p, Max Exaggeration"; first posted as "Turning Down the Heat"); Khattab et al. 2023 (DSPy),
ICLR 2024, arXiv 2310.03714.

Removed: none. Every citation could be confirmed.

Pre-2023 citations (Vaswani, Kaplan, Hoffmann, Ouyang, Holtzman, Hinton, Frantar, Gao et al.,
Rogan and Gladen, Armitage et al., and the rest) are standard and none looked doubtful, so they
were not searched one by one.

## Ids
No lesson id was renamed or removed. One new prerequisite edge: `dl.schedules` → `llm.pretraining`
(spine to spine, so the spine order still holds).

## Not fixed
- The `llm.lora` GPU step needs a maintainer to choose the open-weight model (its licence must
  allow redistribution, per C9) and to produce and pin the reference run (C13). The lesson text
  doesn't name a model, so it won't go stale.
- The C14 flags can't be added yet: the track files have no frontmatter. The list is in the
  summary.
- `labs.md` was out of scope. Its `roofline` text already says about 15 GB, so it now agrees with
  `tf.kv-cache`.
- The summary's elite-path total (111.5) is 0.1 above the sum of its rounded rows, as before this
  pass.
