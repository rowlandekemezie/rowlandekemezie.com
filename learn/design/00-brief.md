# Design brief

Working title: **Zero to Frontier** (a name is still open; see `ui/`).

## What we are making

An open-source school for AI. It takes someone who can program from no ML knowledge to job-ready,
then to the level of the top people in the field. It covers the math, classical ML, deep learning,
transformers, how LLMs are trained, AI engineering, evals, generative models, RL, ML systems, safety
and interpretability, research skills, and getting hired.

It is not a pile of articles. It teaches by questioning: every lesson is a chain of questions the
learner answers before the text states the idea. It is a sequenced curriculum with a prerequisite graph, interactive labs
built around one insight each, graded practice that tests understanding rather than recall of phrases,
spaced repetition so nothing learned is lost, and build projects that prove skill.

Five promises, in priority order:

1. **Questioned.** The school teaches by the Socratic method. You meet every idea as a question you
   answer before you are told. A wrong answer leads to the next question, the one that lets you find
   the flaw yourself, not to a correction. Explanations confirm what you have already reasoned out.
2. **Deep.** A graduate can derive it, implement it from scratch, and debug it when it breaks.
3. **Fast.** No filler. The shortest path to competence, with a placement test so people skip what
   they already know.
4. **Retained.** Retrieval practice in every lesson and spaced review afterwards. Mastery means you
   still knew it a week later.
5. **Demanding but engaging.** Hard problems, honest feedback, labs that are a pleasure to use.

## Who it is for

- Primary: a capable programmer with little or no ML, aiming at an ML engineer, AI engineer or
  research engineer job.
- Secondary: working engineers moving into AI engineering; ML practitioners filling gaps (LLM
  training, systems, interpretability).
- Not for: "AI for everyone" literacy, prompt tips, hype.

## Hard constraints

- **Stack:** Effect 4.2 end to end. UI with Effect UI (`effect/ui`, `effect/ui/html`, `effect/ui/kit`):
  an Elm-style framework where components are Schemas plus pure `init`/`update`/`view`, side effects
  are `Command`s, DOM work happens in `Mount`s. Server rendering and prerendering via
  `effect/ui/html/HtmlServerVite`. Lessons are Markdown compiled at build time by
  `effect/ui/html/MarkdownVite`, with **islands** (`::LabName{key="value"}` blocks,
  `:Name[label]{...}` inline) that render components. Infrastructure with Alchemy v2 (Effect-native
  IaC) on Cloudflare: Workers + static assets, D1 for optional progress sync.
- **Docs for the stack** (read the relevant ones before designing anything that depends on them):
  - Effect UI guides for agents: `/tmp/claude-0/s/307470267605/scratchpad/pkgs/effect/package/ai-docs/src/90_ui/*/LLMS.md`
    and the example `.ts` files next to each.
  - Effect source: `/tmp/claude-0/s/307470267605/scratchpad/pkgs/effect/package/src/` (`ui/`, `ui/html/`, `ui/kit/`, `testing/`).
  - Alchemy: `/tmp/claude-0/s/307470267605/scratchpad/pkgs/alchemy-2.0.0-beta.88/package/` and
    `/tmp/claude-0/s/307470267605/scratchpad/pkgs/cf/package/src/` (Cloudflare resources, `Website/EffectUI.ts`).
- **Open source.** Anyone can clone, run `pnpm i && pnpm dev`, and deploy their own copy.
- **Deployable under a base path.** The author's copy is served at `rowlandekemezie.com/learn`.
- **Local-first.** No accounts. Progress lives in the browser. Optional sync uses a random key.
  No tracking by default.
- **Verified.** A formal model of the learner state machine and sync, checked by a model checker in
  CI. Model-based tests run the real implementation against that model. Property-based tests cover
  every pure module. Content is validated at build time.

## Information architecture (screens every design must cover)

| Screen | Purpose |
| --- | --- |
| Landing | First visit: what this is, the path, proof it is serious, start or take the placement test |
| Today | Returning learner: reviews due, next lesson, where they are on the path |
| Map | The whole curriculum: phases, tracks, lessons, prerequisite graph, progress overlay |
| Track | Lessons in order, boss exam, capstone project |
| Lesson | A Socratic sequence: questions the learner commits answers to before each reveal, prose, math, code, margin notes, lab islands, end-of-lesson practice, sources, next |
| Review | Spaced-repetition session: free recall, numeric answers, self-grading (Again/Hard/Good/Easy) |
| Exam | Timed boss exam for a track; result breakdown by objective |
| Progress | Mastery across the graph, retention forecast, weak spots |
| Lab (full screen) | A lab expanded to the whole viewport |
| Settings | Theme, review target retention, sync key, data export/import |

## Curriculum skeleton

Track ids are fixed so designers working in parallel can cross-reference. Anchor lesson ids are
fixed; designers add the rest using `track.slug` ids.

| Phase | Track id | Track | Anchor lessons (must exist) |
| --- | --- | --- | --- |
| 0 Start | `start` | How this school works | `start.method`, `start.map` |
| 1 Foundations | `math` | Math for ML | `math.vectors`, `math.matrices`, `math.derivatives`, `math.chain-rule`, `math.gradients`, `math.probability`, `math.bayes`, `math.expectation`, `math.mle`, `math.entropy`, `math.kl` |
| 1 Foundations | `code` | Numerical programming | `code.numpy`, `code.broadcasting`, `code.pytorch` |
| 2 Machine learning | `ml` | Learning from data | `ml.linear-regression`, `ml.gradient-descent`, `ml.logistic-regression`, `ml.generalization`, `ml.evaluation`, `ml.pca` |
| 3 Deep learning | `dl` | Neural networks | `dl.mlp`, `dl.backprop`, `dl.optimizers`, `dl.normalization`, `dl.residuals`, `dl.cnn`, `dl.training-diagnostics` |
| 4 Language models | `tf` | Transformers | `tf.tokenization`, `tf.embeddings`, `tf.attention`, `tf.transformer-block`, `tf.positional`, `tf.sampling`, `tf.kv-cache` |
| 4 Language models | `llm` | Training LLMs | `llm.pretraining`, `llm.scaling-laws`, `llm.sft`, `llm.lora`, `llm.rlhf`, `llm.dpo`, `llm.reasoning-rl`, `llm.quantization`, `llm.moe`, `llm.inference` |
| 5 AI engineering | `eng` | Building with models | `eng.prompting`, `eng.structured-output`, `eng.tool-use`, `eng.rag`, `eng.agents`, `eng.security` |
| 5 AI engineering | `evals` | Evaluation | `evals.why`, `evals.metrics`, `evals.llm-judge`, `evals.statistics` |
| 5 AI engineering | `sec` | AI application security (specialism, decision S1) | `sec.identity`, `sec.sandbox` |
| 6 Beyond text | `gen` | Generative models | `gen.vae`, `gen.diffusion` |
| 6 Beyond text | `mm` | Vision and multimodal | `mm.vit`, `mm.clip`, `mm.vlm` |
| 6 Beyond text | `rl` | Reinforcement learning | `rl.mdp`, `rl.policy-gradient`, `rl.ppo` |
| 7 Systems | `sys` | ML systems | `sys.gpu`, `sys.distributed`, `sys.serving`, `sys.mlops` |
| 7 Systems | `inf` | Inference engineering (specialism, decision S1) | `inf.engine`, `inf.load-testing` |
| 8 Frontier | `safety` | Safety and interpretability | `safety.alignment`, `safety.interp`, `safety.superposition`, `safety.red-teaming` |
| 8 Frontier | `research` | Research skills | `research.reading`, `research.reproducing`, `research.experiments` |
| 9 Career | `career` | Getting hired and getting great | `career.roles`, `career.portfolio`, `career.interviews` |

## Lab seed list

Ids designers may reference. The lab designer may add, merge or cut, and assigns tiers.

`linear-transform`, `gradient-descent-3d`, `backprop-stepper`, `bayes-update`, `entropy-kl`,
`regression-fit`, `decision-boundary`, `conv-kernel`, `bpe-tokenizer`, `embedding-space-3d`,
`attention-lab`, `rope`, `sampling-lab`, `kv-cache-calculator`, `scaling-laws`, `lora-rank`,
`quantization`, `rag-retrieval`, `agent-loop`, `eval-significance`, `diffusion-2d`, `rl-gridworld`,
`superposition`, `roofline`, `parallelism-planner`.

## Where design work goes

Everything lives under `learn/design/`. Markdown for specs. Mockups as self-contained HTML/CSS
under `learn/design/ui/<direction>/`, with PNG screenshots next to them. Read `01-outcomes.md` and
`02-voice.md` before writing anything; they are the bar.
