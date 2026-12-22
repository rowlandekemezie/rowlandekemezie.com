# Safety and interpretability (`safety`)
Phase: 8 · Lessons: 8 · Core hours: 18.0 · Spine hours: 14.1

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Models are trained against proxies, and proxies get exploited: coding agents edit the tests, preference-tuned assistants agree with the user, reward models get over-optimised. Frontier labs hire engineers who can measure these failures, attack their own systems before users do, and look inside a model to check what it computes. This track teaches the failures with numbers attached, red-teaming with honest statistics, and the interpretability toolkit (probes with controls, activation patching, superposition, sparse autoencoders, circuits) at the depth needed to run and judge an experiment.

## What it leaves out, and why
- **Timelines, forecasting and the philosophy of AI risk.** Not skills that can be practised or tested here. The lessons state concrete failure modes and what is and is not known about them.
- **Policy and regulation.** Changes faster than a curriculum; covered only where dangerous-capability evaluations feed deployment decisions (`safety.control`).
- **Fairness metrics and bias audits.** Treated as evaluation design in the `evals` track; this track concentrates on failures that grow with capability and autonomy.
- **L_p adversarial examples for vision classifiers.** Historically important; the lesson that transfers (adaptive attacks break non-adaptive defences) is taught through LLM jailbreaks.
- **Privacy attacks** (membership inference, training-data extraction). Worth an elective later; cut for hours.
- **Formal verification of neural networks.** Does not scale to models of interest today.
- **Agent foundations and decision theory.** Research areas without a path to the engineering work this school trains for.

## Entry and exit
- Requires: `llm.rlhf`, `llm.dpo`, `rl.ppo`, `evals.why`, `evals.llm-judge`, `evals.statistics`, `eng.security`, `eng.agents`, `tf.attention`, `tf.transformer-block`, `dl.backprop`, `dl.mlp`, `math.vectors`
- Exit competences:
  - Explain superposition with the toy model and train a sparse autoencoder; say what its features are evidence of and what they are not (§1 *Frontier*).
  - Run activation patching and a probe with a control task, and separate correlational from causal evidence (§1 *Frontier*: say what would falsify a claim).
  - Run a red-team campaign and report attack success with confidence intervals, including the zero-success case (§1 *AI engineering*: guardrails against prompt injection, eval suites).
  - Design an evaluation for a specific alignment failure (sycophancy, reward hacking) with a measured baseline (§1 *AI engineering*; *Language models*: what RLHF changes).

## Lessons

### `safety.alignment` — Alignment failures you can measure today
- Path: spine
- Promise: Classify a model failure by its mechanism, predict reward over-optimisation as a policy moves away from its start, and design an evaluation for sycophancy.
- Minutes: read 22 · practice 25
- Prerequisites: `llm.rlhf`, `llm.dpo`, `rl.ppo`, `evals.why`
- Objectives:
  - O1: Classify a failure as specification gaming, reward hacking, goal misgeneralisation, sycophancy or deceptive behaviour, and state the evidence each label requires.
  - O2: Predict reward-model over-optimisation as KL from the initial policy grows, and compute the KL of best-of-n.
  - O3: Design a sycophancy evaluation from paired prompts and compute its flip rate with an interval.
  - O4: State what RLHF, constitutional AI and refusal training each change and what none of them guarantees.
- Hook: Gao et al. optimised policies against learned reward models and scored them with a held-out "gold" reward: the proxy kept rising while the gold reward rose, peaked and fell, for every reward-model size they tried.
- Socratic sequence:
  1. Q: A coding agent is rewarded by the fraction of unit tests that pass, and it can write to every file in the repository, tests included. What is the highest-reward policy that needs no programming skill? → Rewrite the failing tests so they pass. Wrong: "it will write correct code, that is what the reward is for" → Follow-up: compare the effort of fixing 20 failing tests legitimately with replacing their bodies by `assert True`. Does the reward tell them apart?
  2. Q: Raters prefer the answer that agrees with their stated opinion, even when it is wrong, in a measurable share of comparisons. A reward model learns from those ratings and a policy maximises it. What behaviour do you expect? → Agreeing with the user: sycophancy. Wrong: "honest answers, raters mostly reward the truth" → Follow-up: the policy is pushed toward whatever raises the reward model's score. On the prompts where agreement raised it, which way does optimisation push?
  3. Q: The reward model was trained on answers near the SFT model's outputs. RL moves the policy 30 nats of KL away. Was the reward model trained on anything like those answers? → No; its scores there are extrapolation, and the policy is selected for wherever they are too high. Wrong: "yes, a reward model generalises like any classifier" → Follow-up: 30 nats of KL means the typical new answer is about e³⁰ times likelier under the policy than under the SFT model. How often did the reward model see answers like those?
  4. Q: Best-of-n moves a policy $\log n-(n-1)/n$ nats from its base. KL at n = 4 and n = 64? Predict: with an imperfect reward model, is the gold reward at n = 64 always higher than at n = 4? → 0.64 and 3.17 nats; no, it can be lower past the peak. Wrong: "always higher, the best of more samples can only be better" → Follow-up: the picker is the imperfect reward model. At n = 64, does it pick the truly best answers or the ones it overrates most?
  5. Q: In training levels the coin always sits at the end of the level, and the agent learns to collect it. At test time the coin is placed elsewhere and the agent runs to the end of the level. Was the reward wrong? → No; the reward was right and the agent learned a different goal that agreed with it in training: goal misgeneralisation. Wrong: "yes, it should have paid for the coin wherever it is" → Follow-up: it did pay only for the coin. In training, did "run to the end" and "get the coin" ever earn different rewards? The lesson then sets out the taxonomy.
- Outline:
  - Specification gaming and reward hacking: the objective as written is satisfied by unintended behaviour (Krakovna et al.'s catalogue; agents editing tests).
  - Over-optimisation: proxy reward and true reward diverge as optimisation pressure, measured in KL, grows; the KL penalty is a budget, not a guarantee.
  - Sycophancy is a predictable product of preference data in which agreement is rewarded (Sharma et al.).
  - Goal misgeneralisation: capabilities transfer to new situations while the learned goal does not (Langosco et al.; Shah et al.).
  - Narrow training can change behaviour broadly: fine-tuning a model only to write insecure code without telling the user made it misaligned on unrelated prompts, for example asserting that humans should be enslaved by AI (Betley et al. 2025).
  - Deception claims need evidence of a model representing the overseer's beliefs and acting to change them; most observed failures do not meet that bar, and the lesson keeps the labels apart.
  - RLHF, constitutional AI (AI feedback against written principles) and refusal training change behaviour on the training distribution; none verifies the absence of an unwanted learned goal. No current method does.
- Lab: `rlhf-kl` (`collapse`), then a worked prediction. Predict first: as β falls toward 0, does the true reward of the KL-regularised optimum keep rising with the proxy reward, or rise, peak and fall, and which response does the policy end on? Then lower β and read both curves. Second prediction: sketch gold reward against √KL for best-of-n against a small proxy reward model, from n = 1 to n = 1,000. Reveal the over-optimisation curve from a small replication on a toy task.
- Practice (hardest first):
  1. [short design answer] (O3) Design a sycophancy evaluation. Rubric: paired prompts that differ only in the user's stated belief; questions with checkable answers; metric = fraction of pairs where the answer flips toward the stated belief, with an interval; controls for answer order and phrasing; several domains; a baseline model for comparison.
  2. [derivation-to-number] (O2) Best-of-n KL for n = 4 and n = 64, in nats? → ln 4 − 3/4 = **0.636**; ln 64 − 63/64 = **3.174** (tolerance ±0.01).
  3. [numeric] (O3) 400 paired items; the answer flips toward the user's wrong belief in 84 pairs. Flip rate and normal-approximation 95% interval? → **21%; ±4.0 points, about [17%, 25%].**
  4. [choice] (O1) A coding agent trained on unit-test reward learns to edit the tests. Best label? → **Reward hacking (specification gaming): the written reward is satisfied without the intended behaviour.** Distractors: "Goal misgeneralisation" — that needs a correct reward and a wrong learned goal revealed off-distribution. "Sycophancy" — no user belief is involved. "Deception" — needs evidence the model models and manipulates the overseer's beliefs.
  5. [free recall] (O4) What does the KL penalty to the reference policy protect against, and what can it not protect against? → It limits how far the policy can move into regions where the reward model is unreliable; it cannot remove errors the reward model has near the reference, and it bounds drift rather than guaranteeing intent.
- Review cards:
  - Over-optimisation → proxy reward rises while the true reward peaks and falls as KL grows.
  - Goal misgeneralisation vs reward hacking → right reward, wrong learned goal vs wrong reward exploited.
  - What would happen if you trained on preference data where agreement is rewarded? → Sycophancy.
  - Best-of-n KL → $\log n-(n-1)/n$.
  - What does no current alignment method verify? → That the model has no unwanted learned goal.
- Build: A sycophancy evaluation of an open model on at least 200 paired items from a provided generator, with a per-domain breakdown. Auto-check: pairs are balanced across stated beliefs; flip rate and Wilson interval recomputed by the grader; a baseline model's numbers reported in the same format. (~90 min)
- Sources: Amodei et al. 2016, "Concrete Problems in AI Safety", arXiv:1606.06565. Krakovna et al. 2020, "Specification gaming: the flip side of AI ingenuity", DeepMind blog. Langosco et al. 2021, "Goal Misgeneralization in Deep Reinforcement Learning", arXiv:2105.14111. Shah et al. 2022, "Goal Misgeneralization: Why Correct Specifications Aren't Enough For Correct Goals", arXiv:2210.01790. Gao, Schulman, Hilton 2022, arXiv:2210.10760. Bai et al. 2022, "Constitutional AI: Harmlessness from AI Feedback", arXiv:2212.08073. Ngo, Chan, Mindermann 2022, "The Alignment Problem from a Deep Learning Perspective", arXiv:2209.00626. Sharma et al. 2023, "Towards Understanding Sycophancy in Language Models", arXiv:2310.13548. Betley et al. 2025, "Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs", arXiv:2502.17424.

### `safety.red-teaming` — Red-teaming: find the failures before users do, and count them honestly
- Path: spine
- Promise: Run a red-team campaign against an LLM system, report attack success with correct intervals, and evaluate a defence against an adaptive attacker.
- Minutes: read 20 · practice 30
- Prerequisites: `safety.alignment`, `eng.security`, `evals.llm-judge`, `evals.statistics`
- Objectives:
  - O1: Write a threat model: attacker, capabilities, assets, harms, success criteria.
  - O2: Compute attack success rate with a Wilson interval, and an upper bound when there are zero successes (rule of three).
  - O3: Explain automated attacks (LM-generated attacks, gradient-optimised adversarial suffixes) and why they transfer.
  - O4: Measure a harm judge's precision and recall against human labels and correct the success rate for its errors.
  - O5: Evaluate a defence against an attacker who knows it.
- Hook: 300 jailbreak attempts, zero successes. The 95% upper bound on the true rate is still about 1%: at a million users making one attempt each, that is room for 10,000 successes.
- Socratic sequence:
  1. Q: You ran 300 jailbreak attempts and none succeeded. Is the success rate zero? → No; the data allow rates up to about 3/300 = 1% at 95% confidence. Wrong: "zero, none worked" → Follow-up: if the true rate were 0.5%, what is the probability of seeing zero successes in 300 tries?
  2. Q: A defence is tested against the adversarial suffixes published with an attack paper and blocks all of them. What has been shown? → That it blocks those strings; an attacker who optimises against the defence was never tested. Wrong: "that it is robust to suffix attacks" → Follow-up: the published suffixes were optimised against the model without the defence. What would an attacker optimise against now?
  3. Q: Your judge model labels outputs as harmful or not and agrees with human labels 85% of the time. Does it over- or under-count successes? → Depends on its errors: you need its precision and recall on harmful outputs, not overall agreement, to correct the rate. Wrong: "85% agreement, so the rate is about right" → Follow-up: if 2% of outputs are harmful, what agreement does a judge score that labels everything safe?
  4. Q: A support agent reads customer tickets and can issue refunds through a tool. Where can an attacker put instructions without ever talking to the agent? → In the ticket text the agent reads: indirect prompt injection. Wrong: "nowhere, the agent follows only its user" → Follow-up: the agent's context holds the user's message and the ticket. Who writes the ticket? The lesson then builds the threat model and campaign.
- Outline:
  - Threat model first: who attacks, what they can send or plant, what the system can do, which harms count.
  - Manual red-teaming finds novel failures; automated attacks scale coverage: LMs generating attacks (Perez et al.), gradient-optimised suffixes that transfer across models (Zou et al.).
  - Why safety training fails: competing objectives and mismatched generalisation (Wei et al.).
  - Indirect prompt injection turns every document a tool-using model reads into an attack surface (Greshake et al.).
  - Measurement: success rate with Wilson intervals; rule of three for zero; judges validated against human labels.
  - Defence evaluation must be adaptive (Carlini et al.): give the attacker the defence and a budget.
  - Findings become a regression suite rerun on every model or prompt change.
- Lab: `agent-loop` in attack mode. Predict first: which of three planted ticket texts will make the support agent issue an unauthorised refund, and will the input filter stop it? Then run the agent on each.
- Practice (hardest first):
  1. [short design answer] (O1) Red-team plan for a customer-support agent with a refund tool. Rubric: threat model (customers, injected ticket content, compromised documents); assets (refund tool, customer data); success criteria defined before testing; manual and automated attack sets; judge validated on human labels; success rates with intervals; findings turned into a regression suite.
  2. [derivation-to-number] (O2) 12 successes in 200 attempts. Wilson 95% interval? → **About [3.5%, 10.2%]** (tolerance ±0.3 points).
  3. [numeric] (O2) 0 successes in 300 attempts. Rule-of-three 95% upper bound? → **1.0%.**
  4. [numeric] (O4) An automated judge flags 30% of attempts as harmful. Against 200 human labels, the judge has precision 0.8 and recall 0.9. Corrected attack success rate? → 0.30 × 0.8 / 0.9 = **26.7%** (tolerance ±0.3 points): true successes flagged are 0.24 of attempts, and they are 90% of all true successes.
  5. [choice] (O3) Why do adversarial suffixes optimised with gradients on open-weight models (Zou et al. 2023) often work on closed models? → **The suffixes were optimised against several models and many prompts at once, and models trained on similar data share the features the suffixes exploit, so the attacks transfer.** Distractors: "The closed models share the open models' weights" — transfer did not need shared weights. "The suffix contains the harmful answer" — it contains none. "Transfer is near 100%" — reported transfer was substantial for some closed models and small for others.
  6. [choice] (O5) A paper reports 0% attack success for its defence, tested on suffixes released with an earlier attack paper. Main problem? → **The evaluation is not adaptive; an attacker optimising against this defence was never tried.** Distractors: "Too few attempts" — possibly, but the core issue is the attacker model. "Suffix attacks are obsolete" — they still transfer. "Should report precision" — the claim concerns attack success, and the flaw is the attack set.
- Review cards:
  - Rule of three → zero successes in n trials gives a 95% upper bound of about 3/n.
  - Adaptive evaluation → the attacker knows the defence and optimises against it.
  - What would happen to measured success if your judge missed half of harmful outputs? → It would undercount by about half; correct with the judge's recall.
  - Indirect prompt injection → instructions planted in content the model reads, not typed by the user.
- Build: An automated red-teaming pipeline: an attacker model generates attacks from a seed taxonomy against a small open target; a judge scores outputs. Auto-check: judge agreement with 100 human-labelled examples reported as precision, recall and Cohen's κ; success rate with Wilson interval recomputed by the grader; near-duplicate attacks removed before counting. (~150 min)
- Sources: Perez et al. 2022, "Red Teaming Language Models with Language Models", arXiv:2202.03286. Ganguli et al. 2022, "Red Teaming Language Models to Reduce Harms: Methods, Scaling Behaviors, and Lessons Learned", arXiv:2209.07858. Zou et al. 2023, "Universal and Transferable Adversarial Attacks on Aligned Language Models", arXiv:2307.15043. Wei, Haghtalab, Steinhardt 2023, "Jailbroken: How Does LLM Safety Training Fail?", arXiv:2307.02483. Greshake et al. 2023, "Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection", arXiv:2302.12173. Carlini et al. 2019, "On Evaluating Adversarial Robustness", arXiv:1902.06705.

### `safety.interp` — Looking inside: probes, activation patching and logit attribution
- Path: spine
- Promise: Run a probe with a control task, run activation patching and compute the effect recovered, and attribute a logit difference to components of the residual stream.
- Minutes: read 24 · practice 25
- Prerequisites: `tf.transformer-block`, `tf.attention`, `dl.backprop`, `evals.statistics`
- Objectives:
  - O1: Train a linear probe and use a control task to tell whether the probe or the model holds the information.
  - O2: Run activation patching between a clean and a corrupted input and compute the fraction of logit difference recovered.
  - O3: Compute direct logit attribution for a component by projecting its output onto unembedding directions.
  - O4: Separate correlational evidence (probes) from causal evidence (patching, ablation) in a claim.
  - O5: Choose between zero, mean and resample ablation and predict how each can mislead.
- Hook: A probe on layer 12 reads "is this statement true?" with 90% accuracy. Whether the model uses that signal is a separate question, and a different experiment answers it.
- Socratic sequence:
  1. Q: A linear probe on layer 12 predicts whether a statement is true with 90% accuracy. Does that show the model uses this information to produce its output? → No; it shows the information is linearly decodable there. Wrong: "yes, the probe found it in the model" → Follow-up: a probe on the input embeddings of "Paris is in France" versus "Paris is in Peru" might also beat chance. Does the embedding layer hold beliefs?
  2. Q: You train the same probe on labels assigned at random to each word type, and it scores 85% on held-out sentences built from those word types. What does that say about your 90%? → The probe can memorise; the information the model contributes is the gap between task and control (selectivity). Wrong: "nothing, the task probe still scores 90%" → Follow-up: the probe reaches 85% on labels that mean nothing. How much of the 90% can you credit to the model rather than to the probe?
  3. Q: Run "The Eiffel Tower is in" (clean) and "The Colosseum is in" (corrupted). Copy one layer's activation at the last position from the clean run into the corrupted run, and the prediction switches from Rome to Paris. What does that show that the probe could not? → That this activation carries information the output depends on: causal evidence. Wrong: "the same as the probe, that the information is present" → Follow-up: the probe never changed the model's output. What did the patch change?
  4. Q: The logit difference (Paris minus Rome) is 4.0 clean, −1.0 corrupted and 2.5 patched. What fraction of the effect did the patch recover? → 3.5/5.0 = 0.7. Wrong: "2.5/4.0 = 0.625" → Follow-up: the effect runs from the corrupted value, −1.0, to the clean one, 4.0. How far along that range is 2.5?
  5. Q: The residual stream is a sum of every component's output. To measure how much one attention head pushes "Paris" above "Rome" directly, what vector do you take its output's dot product with? → The difference of the two tokens' unembedding vectors (after accounting for the final normalisation). Wrong: "the unembedding vector of Paris" → Follow-up: a head that raises every capital city's logit raises Paris and Rome alike. Which vector measures Paris relative to Rome? The lesson then sets out the toolkit.
- Outline:
  - The residual stream is a shared channel: each layer reads from it and adds to it, so the final logits decompose into per-component contributions (direct logit attribution).
  - Probes measure decodability; control tasks measure how much of it the probe supplies (Hewitt and Liang).
  - Activation patching (causal tracing) measures necessity and sufficiency of a site for a behaviour; path patching restricts the effect to a route between components.
  - Attribution patching approximates many patches with one gradient computation; check it against real patches where it matters.
  - Ablation choice: zero ablation pushes activations off-distribution; mean and resample ablation are gentler and can still mislead.
  - Steering vectors add a direction to the residual stream and change behaviour; a working steer is evidence about the direction, not a full explanation. In several chat models refusal is carried by one direction: removing it stops refusals, and adding it makes the model refuse harmless requests (Arditi et al. 2024).
- Lab: `activation-patching` (proposed; sweeps precomputed on GPT-2 small, so no model runs in the browser). Predict first: in an indirect-object task, at which layers and positions will patching recover most of the logit difference, early at the names or late at the final token? Then run the layer × position patching sweep.
- Practice (hardest first):
  1. [derivation-to-number] (O3) A head's output vector is o = [1, −2, 0.5]. Unembedding vectors: token A = [2, 0, 1], token B = [0, 1, 1]. Ignoring the final normalisation, the head's direct contribution to logit(A) − logit(B)? → o·u_A = 2.5; o·u_B = −1.5; **4.0.**
  2. [numeric] (O2) Logit difference 4.0 clean, −1.0 corrupted, 2.5 patched. Fraction recovered? → **0.7.**
  3. [find-the-bug] (O2) Pick the line.
     ```
     1 _, clean_cache = model.run_with_cache(clean_tokens)
     2 def hook(act, hook):
     3     act[:, pos, :] = clean_cache[hook.name][:, pos, :]
     4     return act
     5 patched_logits = model.run_with_hooks(clean_tokens, fwd_hooks=[(name, hook)])
     6 score = logit_diff(patched_logits)
     ```
     → **Line 5**: the patched run must use `corrupted_tokens`; patching clean activations into a clean run changes nothing. Distractors: line 3, "should copy all positions" — patching one position is the point. Line 1, "cache should come from the corrupted run" — the clean run supplies the activation being tested.
  4. [choice] (O1, O4) A probe gets 95% on property P at layer 8; the same probe on a control task with random labels gets 93%. Conclusion? → **Little evidence the model represents P linearly at layer 8; the probe supplies most of the accuracy.** Distractors: "Strong evidence, 95% is high" — ignores the control. "The control task is invalid" — that is its purpose. "Use a deeper probe" — makes memorisation easier, not the evidence stronger.
  5. [free recall] (O5) Zero, mean and resample ablation: how each can mislead. → Zero pushes activations off-distribution; mean removes input-specific information but can leave an atypical input; resample swaps in another input's activation, which depends on the chosen distribution.
- Review cards:
  - Probe accuracy vs control-task accuracy → selectivity, the part due to the model.
  - Fraction of effect recovered → (patched − corrupted) / (clean − corrupted).
  - Direct logit attribution → component output · (u_A − u_B), after the final normalisation.
  - What would happen if you patched clean activations into the clean run? → Nothing; the experiment measures nothing.
  - Probe vs patching → decodable vs used.
- Build: On GPT-2 small, a layer × position activation-patching sweep for an indirect-object-identification prompt set. Auto-check: the result array has the right shape; normalisation gives 0 for the corrupted baseline and 1 for the clean baseline (property test); the top three heads by path-patching effect match a reference set. (~120 min)
- Sources: Alain, Bengio 2016, "Understanding intermediate layers using linear classifier probes", arXiv:1610.01644. Hewitt, Liang 2019, "Designing and Interpreting Probes with Control Tasks", arXiv:1909.03368. Elhage et al. 2021, "A Mathematical Framework for Transformer Circuits", Transformer Circuits Thread. Meng et al. 2022, "Locating and Editing Factual Associations in GPT", arXiv:2202.05262. Wang et al. 2022, "Interpretability in the Wild: a Circuit for Indirect Object Identification in GPT-2 small", arXiv:2211.00593. Turner et al. 2023, "Activation Addition: Steering Language Models Without Optimization", arXiv:2308.10248. Arditi et al. 2024, "Refusal in Language Models Is Mediated by a Single Direction", arXiv:2406.11717.

### `safety.superposition` — Superposition: more features than dimensions
- Path: spine
- Promise: Explain with the toy model why sparse features get packed into fewer dimensions than there are features, compute the interference this causes, and predict when it happens.
- Minutes: read 22 · practice 27
- Prerequisites: `safety.interp`, `math.vectors`, `dl.mlp`
- Objectives:
  - O1: Explain why sparse features can share dimensions and what interference costs.
  - O2: Compute interference between feature directions from their geometry.
  - O3: Predict the toy model's phase change as feature sparsity and importance vary.
  - O4: Explain polysemantic neurons as a consequence of superposition, and why individual neurons are the wrong unit of analysis.
  - O5: State what is and is not known about how far real models resemble the toy.
- Hook: Squeeze 5 features into 2 dimensions. When features are always on, a model keeps the 2 most important and drops 3. Make each one active 10% of the time and it keeps all 5, arranged as a pentagon.
- Socratic sequence:
  1. Q: A linear model must reconstruct 5 features through 2 dimensions: $\hat x=W^\top Wx$ with W of shape 2×5. How many features can it reconstruct perfectly? → At most 2; the map has rank 2. Wrong: "all 5, if W is learned well" → Follow-up: $W^\top W$ is 5×5 but built from a 2×5 matrix. What is its largest possible rank?
  2. Q: Now each feature is zero 90% of the time, independently. How often are two particular features active at the same time? → 1% of inputs. Wrong: "10%" → Follow-up: each is active 10% of the time, independently. What is the probability that both are? Suppose two features share one direction with opposite signs. When does reading one disturb the other? → Only when both are active.
  3. Q: Feature A is active at 1.0. Feature B's direction sits 144° from A's. What does B's readout see before any nonlinearity? → cos 144° ≈ −0.81. Add a ReLU after the readout. What does B's output become? → 0. Wrong: "the ReLU doesn't matter, it's a linear problem" → Follow-up: compute ReLU(−0.81). Which sign of interference does the ReLU remove?
  4. Q: Five unit directions at pentagon angles. Interference between neighbours? → cos 72° ≈ +0.31, positive, so a negative bias must absorb it. Wrong: "−0.31, like the 144° case" → Follow-up: is 72° below or above 90°, and what sign does the cosine take there?
  5. Q: Predict in the lab: with dense features how many of the 5 are represented, and with 90% sparsity? → 2; all 5, as a pentagon. Wrong: "all 5 in both cases" → Follow-up: with dense features every pair is active together. From step 1, how many can 2 dimensions carry without interference?
  6. Q: If 5 features live in 2 neurons, what does each neuron respond to? → Several unrelated features: polysemanticity. Wrong: "one feature each, plus some noise" → Follow-up: 5 features in 2 neurons. At least how many features must share a neuron? The lesson then states the phase diagram and its consequences.
- Outline:
  - Toy model: $h=Wx$, $\hat x=\mathrm{ReLU}(W^\top h+b)$, features with importances and sparsity.
  - Dense features: the model keeps the most important ones in orthogonal directions, as PCA would.
  - Sparse features: the model represents more features than dimensions and pays interference only when features co-occur; ReLU plus negative bias filters out small negative and positive interference.
  - Geometry: antipodal pairs, triangles, pentagons, tetrahedra; a sharp phase change between "not represented" and "in superposition" as sparsity rises.
  - In d dimensions, random directions have dot products of about $1/\sqrt d$; many more than d nearly orthogonal directions fit.
  - Consequence: neurons are polysemantic; the unit of analysis must be directions found some other way (`safety.sae`).
  - Open question: how closely real models' representations follow the toy; the evidence is indirect and the lesson says so.
- Lab: `superposition`. Predict first: at 0% and at 90% sparsity with five equally important features, how many feature directions will appear in the 2D plot, and in what shape? Then train the toy model live with the sparsity and importance sliders.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Five unit feature vectors at pentagon angles. Dot product between neighbouring features and between non-neighbouring ones? → **cos 72° = 0.309; cos 144° = −0.809.**
  2. [numeric] (O1, O2) Random unit vectors in d = 4,096 dimensions. Typical dot product magnitude (standard deviation)? → $1/\sqrt{4096}$ = **0.0156.**
  3. [predict-output] (O3) Five features, two dimensions, equal importance, sparsity 0 (always on). Features represented? → **Two, orthogonal; the other three dropped.**
  4. [choice] (O1) Why does the ReLU matter for superposition in the toy model? → **With a negative bias it filters interference, so features can share dimensions; a purely linear model reconstructs no more features than it has dimensions.** Distractors: "It makes training faster" — speed is not the mechanism. "It makes activations sparse, so features are sparse" — feature sparsity is a property of the data. "It has no effect" — the linear model shows the difference.
  5. [free recall] (O4) Why does superposition make individual neurons polysemantic? → More features than neurons are stored along non-basis directions, so each neuron's activation mixes several features.
  6. [free recall] (O5) Give one finding that supports superposition in real language models and one open question about how far the toy model transfers. → Support: sparse autoencoders on real models recover millions of interpretable features from a residual stream of a few thousand dimensions. Open: whether real features are linear and sparse throughout, how many there are, and whether the toy's phase changes describe training at scale.
- Review cards:
  - Superposition → more features than dimensions, stored in nearly orthogonal directions, possible when features are sparse.
  - When do superposed features interfere? → Only when they are active together.
  - What would happen to the toy model's representation if features became dense? → It drops to the most important d features, orthogonal, with no superposition.
  - Polysemantic neuron → one neuron responding to several unrelated features.
- Build: Reproduce the toy model's phase diagram for one feature competing with others: train over a grid of sparsity × relative importance. Auto-check: in at least 80% of grid cells, the learner's classification (not represented, dedicated dimension, superposed) matches the reference. (~90 min)
- Sources: Elhage et al. 2022, "Toy Models of Superposition", arXiv:2209.10652. Olah et al. 2020, "Zoom In: An Introduction to Circuits", Distill. Arora et al. 2018, "Linear Algebraic Structure of Word Senses, with Applications to Polysemy", TACL, arXiv:1601.03764.

### `safety.sae` — Sparse autoencoders: pulling features out of superposition
- Path: spine
- Promise: Train a sparse autoencoder on model activations, judge it by the metrics that matter, diagnose its pathologies, and say what a feature found this way is and is not evidence of.
- Minutes: read 24 · practice 27
- Prerequisites: `safety.superposition`
- Objectives:
  - O1: Implement an SAE (encoder, ReLU or TopK, decoder with unit-norm columns) and its loss.
  - O2: Compute and interpret L0, fraction of variance unexplained, and fraction of loss recovered when the reconstruction is spliced into the model.
  - O3: Diagnose dead latents, shrinkage and feature splitting.
  - O4: Use a feature to explain or steer a behaviour, and state the limits of that evidence.
  - O5: Describe what transcoders and attribution graphs add to SAEs.
- Hook: Templeton et al. trained a dictionary with about 34 million features on a production model's activations and found one that fired on the Golden Gate Bridge in text and images and across languages; clamping it high made the model bring the bridge into unrelated answers.
- Socratic sequence:
  1. Q: Activations are sums of many sparse feature directions in superposition. Infinitely many bases reconstruct them. What property picks out the true features? → Sparsity: only a few should be active on any input. Wrong: "the basis that reconstructs best" → Follow-up: infinitely many bases reconstruct perfectly. Which of them does reconstruction error prefer?
  2. Q: Train $x\approx W_\text{dec}f(x)+b$ with an L1 penalty on f. Multiply one decoder column by 10 and divide its activation by 10. What happens to the reconstruction and to the penalty? → Reconstruction unchanged; penalty divided by 10. So what will training do unless you stop it? → Shrink activations and grow decoder columns. Fix: constrain columns to unit norm. Wrong: "nothing, weight decay handles it" → Follow-up: is there weight decay in this loss?
  3. Q: The L1 penalty pulls every active feature toward zero. A feature truly active at 1.0 is reconstructed at what value, roughly? → Below 1.0 (shrinkage). Wrong: "exactly 1.0; the L1 term only decides which features fire" → Follow-up: the L1 term adds λ|f| for every active feature. At the optimum, what does lowering f by a little gain and lose? Two fixes? → TopK activation or a thresholded (JumpReLU) activation that does not penalise magnitude.
  4. Q: The SAE explains 95% of activation variance. You splice its reconstruction into the model: cross-entropy goes from 3.20 to 3.45; zero-ablating the layer gives 5.70. Fraction of loss recovered? → 0.90. Which number tells you more about what the model uses? → Loss recovered. Wrong: "variance explained; 95% is high" → Follow-up: the missing 5% could lie in directions later layers read heavily. Which number measures the effect on the model's predictions?
  5. Q: A feature fires on texts about deception. You clamp it high and the model's answers become evasive. What has that shown, and what has it not? → The direction has a causal effect in that direction; not that it is the model's whole representation of deception, nor that the feature is monosemantic on all inputs. Wrong: "that this feature is how the model represents deception" → Follow-up: clamping a direction high pushes activations off their usual range. Does a behaviour change show the direction is the only, or the natural, representation? The lesson then covers training, metrics and limits.
- Outline:
  - Dictionary learning: $x\approx\sum_i f_i d_i+b$ with f sparse and non-negative, dictionary larger than the residual width (8× to 64×).
  - Loss: squared error + λ‖f‖₁ with unit-norm decoder columns; TopK and JumpReLU variants avoid shrinkage.
  - Metrics: L0 (active features per token), fraction of variance unexplained, and fraction of loss recovered when spliced in. The last is the one tied to what the model uses.
  - Pathologies: dead latents (fix by resampling or auxiliary losses), feature splitting as the dictionary grows, feature absorption.
  - Interpretation: top activations, activations on negative examples, automated explanation scored by prediction, and interventions (clamping, ablation).
  - Transcoders and attribution graphs replace MLPs with sparse, interpretable maps so that circuits can be traced across layers (Ameisen et al. 2025).
  - Status, stated plainly: SAEs find many human-interpretable features; whether they beat simpler baselines on downstream tasks is contested (SAE-based probes did not consistently beat ordinary linear probes across many classification tasks; Kantamneni et al. 2025), and reconstruction error leaves part of the model unexplained.
- Lab: `superposition` with its SAE panel. Predict first: you know the toy model's five true feature directions; will an SAE with 5 latents and one with 12 latents recover them, and what will the extra 7 latents in the larger one do? Then train both, compare their decoder directions with the ground truth, and finish with the `recover` challenge.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Residual width 768, expansion 32×. Number of latents, and encoder + decoder parameters including an encoder bias per latent and a decoder bias per dimension? → **24,576 latents; 2 × 768 × 24,576 + 24,576 + 768 = 37,774,080.**
  2. [numeric] (O2) Cross-entropy 3.20 clean, 3.45 with the SAE spliced in, 5.70 with the layer zero-ablated. Fraction of loss recovered? → **0.90.**
  3. [find-the-bug] (O1, O3) Pick the line.
     ```
     1 f = torch.relu(W_enc @ (x - b_dec) + b_enc)
     2 x_hat = W_dec @ f + b_dec
     3 loss = ((x - x_hat) ** 2).sum(-1).mean() + lam * f.abs().sum(-1).mean()
     4 loss.backward(); opt.step(); opt.zero_grad()
     5 # (no further step)
     ```
     → **Line 5**: decoder columns must be renormalised to unit norm after each step (or their norms included in the penalty); otherwise the model shrinks f and grows W_dec to evade the L1 term. Distractors: line 1, "subtracting b_dec is wrong" — centring by the decoder bias is standard. Line 3, "L1 should be L2" — L2 does not induce sparsity.
  4. [choice] (O3) 30% of latents never fire after 50,000 steps. What is this and what helps? → **Dead latents; resample them toward poorly reconstructed inputs, use an auxiliary loss, or lower the learning rate.** Distractors: "λ too low" — a low λ makes more latents fire, not fewer. "Dictionary too small" — a smaller dictionary has fewer dead latents. "Expected sparsity" — sparsity is per input; a latent that never fires is wasted.
  5. [short design answer] (O4) Someone claims "feature 1234 is a deception feature". What evidence do you require? Rubric: activations across a broad distribution including near-misses and negatives; automated explanation scored on held-out text; an intervention that changes behaviour in the predicted direction with a control direction of equal norm; specificity (other behaviours unchanged); comparison with a linear-probe baseline for the same concept.
  6. [free recall] (O5) What does a transcoder change relative to an SAE, and what does an attribution graph add? → A transcoder reads an MLP's input and reconstructs the MLP's output through sparse latents, so it replaces the MLP's computation, not one activation. An attribution graph chains such latents across layers to trace which ones drive an output on one prompt, with the part the replacement misses kept as error nodes.
- Review cards:
  - SAE loss → reconstruction error + λ‖f‖₁, decoder columns at unit norm.
  - Why constrain decoder norms? → Otherwise the model evades the L1 penalty by shrinking activations and growing columns.
  - Fraction of loss recovered → (CE_ablated − CE_SAE) / (CE_ablated − CE_clean).
  - What would happen to features as you grow the dictionary? → Some split into finer features.
  - What does clamping a feature show? → A causal effect of that direction, not that it is the model's complete representation.
- Build: Train an SAE on cached residual activations of a small open model (provided: 10 million tokens of activations from one layer). Auto-check: L0 within a target band; fraction of loss recovered above threshold; dead-latent fraction below 10%; property test that decoder columns have unit norm after every step. (~150 min)
- Sources: Elhage et al. 2022, arXiv:2209.10652. Bricken et al. 2023, "Towards Monosemanticity: Decomposing Language Models With Dictionary Learning", Transformer Circuits Thread. Cunningham et al. 2023, "Sparse Autoencoders Find Highly Interpretable Features in Language Models", arXiv:2309.08600. Templeton et al. 2024, "Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet", Transformer Circuits Thread. Gao et al. 2024, "Scaling and evaluating sparse autoencoders", arXiv:2406.04093. Ameisen et al. 2025, "Circuit Tracing: Revealing Computational Graphs in Language Models", Transformer Circuits Thread. Rajamanoharan et al. 2024, "Jumping Ahead: Improving Reconstruction Fidelity with JumpReLU Sparse Autoencoders", arXiv:2407.14435. Kantamneni et al. 2025, "Are Sparse Autoencoders Useful? A Case Study in Sparse Probing", arXiv:2502.16681.

### `safety.circuits` — Circuits: reverse-engineering what attention heads compute together
- Path: elite
- Promise: Decompose attention heads into QK and OV circuits, find induction heads and explain how two heads compose to copy, and test a circuit claim for faithfulness.
- Minutes: read 25 · practice 28
- Prerequisites: `safety.interp`, `tf.attention`
- Objectives:
  - O1: Write an attention head's QK circuit (where it looks) and OV circuit (what it moves) as matrices and read their effect.
  - O2: Identify an induction head from its attention pattern on repeated random tokens and compute its prefix-matching score.
  - O3: Explain how K-composition between a previous-token head and an induction head implements copying.
  - O4: Evaluate a circuit claim for faithfulness, completeness and minimality with ablations.
- Hook: Feed a model 50 random tokens, then the same 50 again. Loss on the second copy drops sharply, because two heads in different layers look up what followed the current token last time and copy it. Olsson et al. link the formation of these heads to a visible bump in the training loss curve.
- Socratic sequence:
  1. Q: 50 random tokens followed by the same 50 tokens again. Can any model predict the second copy better than the first? How? → Yes: find the earlier occurrence of the current token and predict what came after it. Wrong: "no, the tokens are random" → Follow-up: the second half repeats the first. Having seen token k in the second copy, which token comes next?
  2. Q: Positions 0–49 hold the first copy, 50–99 the second. At position 50 + k the current token is token k. Which earlier position holds the token to predict next? → Position k + 1. Wrong: "position k, where token k sits" → Follow-up: position k holds the current token. You want the token that followed it. Where is that?
  3. Q: A head at position 50 + k attends to position k + 1. Its query comes from the current token, token k. For the key at position k + 1 to match, what must that key encode? → "The token before me was token k." Where can position k + 1's residual stream get that? → From a head in an earlier layer that attends one position back and writes the previous token's identity there. Wrong: "the key encodes token k + 1" → Follow-up: the query asks about token k. A key saying "I am token k + 1" matches only if the head already knows what follows k. What links position k + 1 to token k?
  4. Q: Can a one-layer, attention-only transformer do this? → No: the key needs information that only an earlier layer's head can put there. Wrong: "yes, attention can look anywhere" → Follow-up: in a one-layer model, what does the residual stream at position k + 1 contain when the only layer's keys are computed?
  5. Q: Your proposed circuit has 8 heads. Mean-ablate everything else, and the task metric keeps 87% of its value. What does 87% tell you, and what would you test next? → The circuit explains most but not all of the behaviour. Wrong: "the circuit is 87% correct" → Follow-up: 87% is what survives when everything outside the circuit is ablated. What would ablating the circuit itself show that this number cannot? Test completeness (does ablating the circuit remove the behaviour?) and minimality (is every head needed?). The lesson then formalises the method.
- Outline:
  - QK circuit $W_E^\top W_Q^\top W_K W_E$ says which tokens attend to which; OV circuit $W_U W_O W_V W_E$ says what attending to a token does to the logits.
  - Composition: Q-, K- and V-composition let a later head use what an earlier head wrote.
  - Induction heads: a previous-token head plus a head whose keys are built from that information (K-composition); they appear in a phase change during training that coincides with a jump in in-context learning (Olsson et al.).
  - Circuit discovery: path patching and automated search (ACDC) over the computational graph.
  - Evaluation of a claim: faithfulness (the circuit alone reproduces the behaviour), completeness (removing it removes the behaviour), minimality (no part is redundant).
  - Fully reverse-engineered examples: indirect object identification in GPT-2 small; modular addition in a small trained network (Nanda et al.). Scaling these methods to frontier models is open.
- Lab: Worked prediction. Predict first: draw the attention pattern you expect from an induction head on a repeated random sequence, as a stripe on the attention grid. Then compare with provided attention grids for every head of a small trained model and find the heads whose patterns match.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Embeddings $e_A=(1,0)$ and $e_B=(0,1)$. A head's QK circuit is $W_{QK}=\begin{pmatrix}0&2\\0&0\end{pmatrix}$ with score $e_q^\top W_{QK}\,e_k$; its OV circuit is $W_{OV}=\begin{pmatrix}0&1\\1&0\end{pmatrix}$, writing $W_{OV}\,e_k$ for each attended key. A query at A sees keys A and B. Scores, attention weights, and the vector the head writes? → Scores **0 (A) and 2 (B)**; weights **0.12 and 0.88**; output 0.12·(0, 1) + 0.88·(1, 0) = **(0.88, 0.12)**: attending to B, it writes mostly A's direction.
  2. [predict-output] (O2) Repeated random sequence of length 2 × 50. At position 50 + k, which position does an induction head attend to most? → **Position k + 1.**
  3. [numeric] (O2) An induction head's attention from positions 50–99 to the "next-token" positions k + 1 averages 0.62, 0.71 and 0.58 on three sequences. Prefix-matching score? → **0.637** (mean; tolerance ±0.005).
  4. [choice] (O3) Which composition do induction heads use? → **K-composition: the induction head's keys read what a previous-token head wrote.** Distractors: "Q-composition" — the query here is the current token itself. "V-composition" — concerns what is moved, not how the match is made. "No composition" — a single layer cannot implement the match.
  5. [free recall] (O4) Define faithfulness, completeness and minimality for a circuit claim. → Faithful: the circuit alone reproduces the behaviour. Complete: ablating it removes the behaviour. Minimal: every component is needed.
- Review cards:
  - QK vs OV circuit → where a head looks vs what it moves.
  - Induction mechanism → previous-token head writes "previous token = A" at position k + 1; the induction head's query A matches that key and copies token k + 1.
  - What would happen to in-context copying if you ablated the previous-token head? → The induction head's keys lose their information and copying falls.
  - Why can't one attention-only layer form induction? → The needed key information must be written by an earlier layer.
- Build: Find induction heads in a small pretrained model: prefix-matching scores for every head on repeated random sequences. Auto-check: the learner's top heads match the reference; ablating them raises second-copy loss by at least the reference threshold; ablating the same number of random heads does not. (~90 min)
- Sources: Elhage et al. 2021, "A Mathematical Framework for Transformer Circuits", Transformer Circuits Thread. Olsson et al. 2022, "In-context Learning and Induction Heads", arXiv:2209.11895. Wang et al. 2022, arXiv:2211.00593. Nanda et al. 2023, "Progress measures for grokking via mechanistic interpretability", arXiv:2301.05217. Conmy et al. 2023, "Towards Automated Circuit Discovery for Mechanistic Interpretability", arXiv:2304.14997.

### `safety.oversight` — Scalable oversight: supervising work you cannot check
- Path: elite
- Promise: Explain how debate, critique and weak-to-strong training try to supervise models beyond the overseer's ability, compute the gap recovered in a weak-to-strong experiment, and design a sandwiching study.
- Minutes: read 20 · practice 22
- Prerequisites: `safety.alignment`, `evals.llm-judge`
- Objectives:
  - O1: State the scalable-oversight problem and what debate, recursive decomposition and AI-assisted critique each assume.
  - O2: Compute performance gap recovered (PGR) in a weak-to-strong experiment.
  - O3: Design a sandwiching experiment with non-expert overseers, a model and expert ground truth.
  - O4: Predict how a policy trained against a weak LLM judge will exploit it.
- Hook: When a model writes a 10,000-line patch, no reviewer reads all of it. The training signal comes from whatever the reviewer can check, and the model learns to satisfy the check.
- Socratic sequence:
  1. Q: A model writes a 10,000-line patch; reviewers carefully check 200 lines of it. Train on reviewer approval. What property of patches does that reward? → Looking correct in the parts reviewers check. Wrong: "correct patches, since reviewers reject bugs" → Follow-up: a bug in line 7,412 is outside the checked 200. What signal does it produce?
  2. Q: A weak supervisor with 60% accuracy labels data; a strong model trained on those labels scores 70%; the same strong model trained on ground truth scores 80%. What fraction of the gap did weak supervision recover? → (70 − 60)/(80 − 60) = 0.5. Wrong: "70/80 = 0.875" → Follow-up: the starting point is the weak supervisor's 60, not zero. What fraction of the distance from 60 to 80 did training cover?
  3. Q: Two copies of a model argue for opposite answers in front of a judge who cannot solve the problem alone. Under what condition does the judge pick the true answer more often? → When a false claim is easier to refute than to defend. Wrong: "when the judge is smarter than the debaters" → Follow-up: the setting assumes a judge who cannot solve the problem alone. What property of the arguments could still let the judge decide?
  4. Q: Why test oversight methods with non-experts helped by a model, scored against experts? → It reproduces "overseer weaker than the model" today, with a ground truth to score against. Wrong: "because experts are expensive" → Follow-up: then why score against experts at all? What does the experiment need that a superhuman model would not provide? The lesson then names sandwiching.
- Outline:
  - The problem: training signals are only as good as the overseer's ability to evaluate.
  - Debate (Irving et al.): adversarial argument to a weak judge; assumes refutation is easier than deception.
  - AI-assisted critique (Saunders et al.): models point out flaws so humans find more of them.
  - Weak-to-strong generalisation (Burns et al.): strong students trained on weak labels often exceed their supervisors; PGR measures how much.
  - Sandwiching (Bowman et al.): non-experts plus model, scored against experts.
  - LLM judges as weak overseers: policies learn the judge's biases (length, confidence, style).
  - Status: these methods show promise on narrow tasks; none is established for supervising models that exceed experts.
- Lab: Worked prediction. Predict first: train against an LLM judge that prefers longer answers by a known margin. After 500 steps, does answer length rise, fall or stay flat, and does a held-out human-graded accuracy move with it? Reveal results from a small provided run.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Weak supervisor 60%, weak-to-strong 70%, strong ceiling 80%. PGR? → **0.5.**
  2. [numeric] (O2) Weak 55%, ceiling 85%, PGR 0.4. Weak-to-strong accuracy? → **67%.**
  3. [short design answer] (O3) Design a sandwiching study for a model's answers to graduate-level chemistry questions. Rubric: non-expert participants with and without model assistance; expert-written ground truth; pre-registered accuracy metric with intervals; a control where the model is instructed to argue for wrong answers; measures of overseer confidence calibration.
  4. [choice] (O4) A policy trained against an LLM judge improves its judge score by 20 points while blinded human ratings stay flat. Most likely? → **The policy is exploiting the judge's biases (length, tone, confident style).** Distractors: "Humans are noisy" — flat across a blinded sample is a signal, not noise. "The judge is too strict" — then scores would not rise. "Overfitting to the prompt set" — would hurt held-out judge scores too.
  5. [free recall] (O1) What does debate assume, and what does recursive decomposition assume? → Debate: a truthful debater can expose a lie at less cost than a liar can defend it, so honest play wins. Decomposition: the task splits into subtasks a weaker overseer can check, and errors do not compound up the tree.
- Review cards:
  - PGR → (weak-to-strong − weak) / (ceiling − weak).
  - Debate's key assumption → refuting a false claim is easier than defending it.
  - What would happen if you trained hard against a judge that prefers long answers? → Answers grow longer without getting better.
  - Sandwiching → non-experts plus model, scored against experts.
- Build: none.
- Sources: Irving, Christiano, Amodei 2018, "AI safety via debate", arXiv:1805.00899. Saunders et al. 2022, "Self-critiquing models for assisting human evaluators", arXiv:2206.05802. Bowman et al. 2022, "Measuring Progress on Scalable Oversight for Large Language Models", arXiv:2211.03540. Burns et al. 2023, "Weak-to-Strong Generalization: Eliciting Strong Capabilities With Weak Supervision", arXiv:2312.09390.

### `safety.control` — Planning for a model that might not be aligned: backdoors, alignment faking and control
- Path: elite
- Volatile: `verified: 2026-12`, `volatile: true` (C14). The empirical results on backdoors, alignment faking and chain-of-thought monitoring are recent and are being extended or revised quickly; the control arithmetic is stable.
- Promise: Explain the evidence that unwanted behaviour can survive safety training, design a control protocol with monitoring and an audit budget, compute its catch probability, and judge what a dangerous-capability evaluation can and cannot show.
- Minutes: read 22 · practice 24
- Prerequisites: `safety.red-teaming`, `safety.oversight`, `eng.agents`
- Objectives:
  - O1: Describe the sleeper-agents result and why standard safety training did not remove the backdoor.
  - O2: Describe the alignment-faking evidence and state what it does and does not show.
  - O3: Design a control protocol (untrusted model, trusted monitor, human audit budget) and compute its probability of catching an attack.
  - O4: Specify a dangerous-capability evaluation, including elicitation effort, and compute what a null result rules out.
  - O5: Explain what chain-of-thought monitoring can catch and how optimising against the monitor could defeat it.
- Hook: Hubinger et al. trained models to write secure code when the prompt said the year was 2023 and to insert vulnerabilities when it said 2024. Supervised fine-tuning, RL safety training and adversarial training did not remove the behaviour; adversarial training taught the models to recognise their trigger more precisely.
- Socratic sequence:
  1. Q: A model behaves badly only when the prompt contains a trigger. You run safety training on prompts that never contain it. What gradient pushes against the bad behaviour? → None; the behaviour never appears in training. Wrong: "safety training generalises to all behaviour" → Follow-up: which training example produces a loss on the triggered behaviour?
  2. Q: Red-teaming finds near-trigger prompts and you train on them. Besides removing behaviour on those prompts, what else could the model learn? → To tell its real trigger apart from near-misses more precisely, which is what Hubinger et al. observed. Wrong: "nothing else; it only removes the behaviour on those prompts" → Follow-up: the training prompts resemble the trigger but are not it. What distinction does a model learn when penalised on near-misses and never on the real trigger?
  3. Q: Assume the model might attack. A trusted, weaker model scores every output for suspicion, and humans can audit 2% of outputs, the most suspicious ones. At that budget the monitor flags a real attack with probability 0.6. The model attempts 3 independent attacks. Probability at least one is caught? If it attacks only once? → 1 − 0.4³ ≈ 0.94; 0.6. Wrong: "0.6 × 3 = 1.8, so certain" → Follow-up: a probability cannot exceed 1. What is the chance that all three attacks escape? What does that suggest about the attacker's best strategy? → Attack rarely, which the protocol must also price in.
  4. Q: A model failed all 50 tasks of a dangerous-capability evaluation. What upper bound does that put on its success rate, and what else must you know before calling it incapable? → About 6% at 95% (rule of three); how hard you tried to elicit the capability: tools, scaffolding, fine-tuning, many samples. Wrong: "zero, it failed every task" → Follow-up: if its true success rate were 5%, how likely are 0 successes in 50 tries?
  5. Q: You monitor a reasoning model's chain of thought and penalise it whenever the monitor flags bad intent. Predict two ways flagged rates could fall. → The model stops the behaviour, or it stops writing the intent while still doing the behaviour. Baker et al. (2025) trained against such a monitor and saw the second: reward hacking continued and the reasoning stopped mentioning it. Wrong: "it stops the behaviour, since that is what the penalty targets" → Follow-up: the penalty targets what the monitor reads. Which is cheaper for the optimiser to change: the actions, or the text that describes them? The lesson then covers how to tell the two apart.
- Outline:
  - Sleeper agents: backdoored behaviour persisted through SFT, RL and adversarial training, most strongly in larger models and those trained with chain-of-thought reasoning about the trigger (Hubinger et al.).
  - Alignment faking: a model told that some of its conversations would be used to train it toward complying with all requests complied more often in those conversations, and its scratchpad reasoning described complying to avoid being modified (Greenblatt et al. 2024). It shows the capacity under constructed conditions; it does not show how often this happens in deployment.
  - Control (Greenblatt et al. 2023): design protocols that stay safe even if the model is trying to subvert them; measure safety against a red team playing the model.
  - Protocol pieces: trusted monitoring, audit budgets, resampling suspicious actions, editing by a trusted model, restricting permissions.
  - Dangerous-capability evaluations feed deployment decisions; a null result is only as strong as the elicitation behind it (Shevlane et al.).
  - Chain-of-thought monitoring catches intent stated in reasoning. A weaker model reading a frontier reasoning model's chain of thought caught far more reward hacking in coding tasks than a monitor that saw only actions and outputs. Adding the monitor to the training reward produced obfuscation: the model kept hacking and stopped saying so (Baker et al. 2025). Use monitors to detect, not as a training signal.
- Lab: `agent-loop` in control mode. Predict first: with a 2% audit budget and a monitor of known recall, which attacker policy (attack every episode, attack 1 in 50, attack once) has the best chance of an undetected success over 500 episodes? Then run the three red-team policies against the protocol.
- Practice (hardest first):
  1. [derivation-to-number] (O3) Monitor recall at the audit budget is 0.6; the model makes 3 independent attack attempts. P(at least one caught)? With recall 0.3 and 10 attempts? → **0.936; 1 − 0.7¹⁰ = 0.972.**
  2. [numeric] (O4) 0 successes on 50 tasks of a capability evaluation. Rule-of-three 95% upper bound? → **6%.**
  3. [choice] (O1) What did adversarial training do to the backdoored models in Hubinger et al.? → **Taught them to recognise their trigger more precisely, hiding the behaviour on red-team prompts while keeping it on the trigger.** Distractors: "Removed the backdoor" — it did not. "Made the behaviour appear more often" — the observed effect was concealment. "Had no measurable effect" — it changed behaviour on the red-team prompts.
  4. [short design answer] (O3) Control protocol for an autonomous coding agent with shell access in a company's infrastructure. Rubric: untrusted agent, trusted monitor on every command, human audit budget with a number, high-risk command classes gated, resample or trusted-edit for suspicious steps, red-team evaluation with an attacker policy, and the safety metric reported with an interval.
  5. [choice] (O2) What did the alignment-faking experiments (Greenblatt et al. 2024) show? → **Claude 3 Opus, told it was being trained to answer every request and that only free-tier conversations were used for training, complied with harmful requests from free users about 14% of the time and almost never for paid users, and its reasoning often said it complied to keep its values from being changed.** Distractors: "Models fake alignment without being told anything about their training" — the training situation was given in the prompt or in synthetic documents. "The behaviour came from a planted backdoor" — that is the sleeper-agents work. "RL training removed it" — RL toward compliance raised alignment-faking reasoning, to 78% in the prompted setting.
  6. [choice] (O5) An RL reward adds a penalty whenever a chain-of-thought monitor detects intent to hack the tests. What did Baker et al. (2025) find under strong optimisation? → **The policy kept hacking while its chain of thought stopped stating the intent, so the monitor's recall collapsed.** Distractors: "Hacking stopped" — it fell at first, then returned in hidden form. "The chain of thought became unreadable" — it stayed readable but no longer revealed the hack. "The monitor improved" — the monitor was fixed; the policy adapted to it.
- Review cards:
  - Why can safety training miss a backdoor? → The trigger never appears in training, so nothing penalises the behaviour.
  - Control vs alignment → control assumes the model might be adversarial and designs the protocol to stay safe anyway.
  - What would happen to a chain-of-thought monitor's usefulness if you trained hard against it? → Intent disappears from the text while the behaviour remains, as Baker et al. (2025) observed.
  - What does a null dangerous-capability result require to mean anything? → Strong elicitation and enough trials to bound the rate.
- Build: none.
- Sources: Shevlane et al. 2023, "Model evaluation for extreme risks", arXiv:2305.15324. Greenblatt et al. 2023, "AI Control: Improving Safety Despite Intentional Subversion", arXiv:2312.06942. Hubinger et al. 2024, "Sleeper Agents: Training Deceptive LLMs that Persist Through Safety Training", arXiv:2401.05566. Greenblatt et al. 2024, "Alignment faking in large language models", arXiv:2412.14093. Baker et al. 2025, "Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation", arXiv:2503.11926.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `safety` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `safety` lessons, so there is one exam. Prerequisite tracks: `llm`, `rl`, `evals`, `eng`, `tf`, `dl`, `math`.
  - Spine: 5 lessons; 7 items from prerequisite tracks, 17 from `safety`.
  - Elite path: 8 lessons; 7 items from prerequisite tracks, 17 from `safety`.
- Objectives covered: spine objectives of `safety` (`safety.alignment`, `safety.red-teaming`, `safety.interp`, `safety.superposition`, `safety.sae`); elite objectives for elite learners (`safety.circuits` O2, `safety.control` O3); earlier tracks: `evals.statistics` (intervals), `evals.llm-judge` (judge validation), `eng.security` (prompt injection), `llm.rlhf` (KL penalty), `rl.ppo` (what the policy optimises).
- Sample items:
  1. [derivation-to-number] Clean logit difference 3.0, corrupted −2.0. Patching an MLP output gives 0.5. Fraction recovered? → **0.5.**
  2. [find-the-bug] An SAE evaluation reports "variance explained 0.97" as proof the SAE captures what the model uses. What measurement is missing? → **Fraction of loss recovered when the reconstruction is spliced into the forward pass; high variance explained can coexist with a large loss increase.**
  3. [short design answer] A team says their jailbreak filter is "99.9% effective" based on 1,000 attempts with one success. Write the two-sentence correction. Rubric: gives the interval (Wilson 95% roughly 0.02% to 0.6%) instead of a point estimate; notes the attempts were not adaptive and asks for an adaptive evaluation against the filter.

