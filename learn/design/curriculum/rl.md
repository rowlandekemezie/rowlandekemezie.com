# Reinforcement learning (`rl`)
Phase: 6 · Lessons: 7 · Core hours: 15.8 · Spine hours: 11.2

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Post-training of language models is reinforcement learning: PPO with a reward model, GRPO with a verifier, best-of-n against a learned reward. Phase 4 taught what RLHF and RL with verifiable rewards change, and derived REINFORCE for a single action, the contextual bandit (`llm.rlhf`). This track starts where that stops: many steps, so MDPs, credit assignment and value functions; then GAE, PPO, and the details of LLM RL at scale. A graduate can read a PPO implementation line by line, say why the advantage is detached, compute what GRPO's normalisations do to each answer's weight, and recognise reward hacking in a training log. Without it, RL code is a pile of hyperparameters copied from a blog post.

## What it leaves out, and why
- **Tabular RL beyond what PPO and RLHF need.** One lesson covers TD learning and Q-learning because critics and GAE are built from them. SARSA variants, eligibility traces in depth, Dyna, and convergence proofs are cut.
- **Continuous-control algorithms** (DDPG, TD3, SAC). Important for robotics, a specialisation of its own; the policy-gradient and actor-critic ideas they share are taught here.
- **Exploration research** (count-based bonuses, curiosity, Go-Explore). Rarely the bottleneck in LLM post-training, where the pretrained policy already explores reasonable outputs.
- **Offline RL** (CQL, IQL, decision transformers). Named in `rl.llm`, where DPO and rejection sampling are the offline methods practitioners actually use; the specialised algorithms are cut.
- **Multi-agent RL and game theory.** Specialist.
- **Inverse RL.** Reward modelling from preferences (Phase 4, `llm.rlhf`) is the form of it that matters now.
- **Imitation learning beyond behaviour cloning** (DAgger and its successors). SFT is behaviour cloning; `rl.mdp` names the compounding-error argument for following it with on-policy RL, and the algorithms are cut.
- **The bandit derivation of REINFORCE.** Taught in `llm.rlhf` (C15); `rl.policy-gradient` recaps it in two lines and extends it to trajectories.

## Entry and exit
- Requires: `math.expectation`, `math.probability`, `math.gradients`, `code.numpy`, `code.pytorch`, `ml.gradient-descent`, `dl.backprop`, `llm.rlhf`, `llm.dpo`, `llm.reasoning-rl`, `llm.test-time-compute` (`rl.search` only)
- Exit competences:
  - Extend the one-action policy gradient from Phase 4 to trajectories and implement REINFORCE with reward-to-go, GAE and PPO from scratch (§1 *Language models*: what RLHF and RL with verifiable rewards change, now at the level of the algorithm).
  - Compute PPO's clipped objective and GRPO's group advantages by hand and diagnose a run from KL, clip fraction and explained variance (§1 *Language models*; *Deep learning*: diagnose a broken run).
  - Choose between PPO, GRPO, DPO, rejection sampling and best-of-n for a reward source and budget (§1 *Language models*: when to use which).
  - Implement and train a small diffusion model, VLM or RL-tuned LM end to end in the Phase 6 capstone (§1 *Beyond text, systems*; *Career*: a capstone that proves a competence).

## Lessons

### `rl.mdp` — What an agent maximises: returns, values and the Bellman equation
- Path: spine
- Promise: Write a problem as an MDP, compute returns and values by hand, and solve a small MDP with value iteration.
- Minutes: read 20 · practice 25
- Prerequisites: `llm.rlhf`, `math.expectation`, `math.probability`, `code.numpy`
- Objectives:
  - O1: Compute the discounted return of a trajectory.
  - O2: Write the Bellman expectation and optimality equations for V and Q.
  - O3: Run value iteration on a gridworld and extract the greedy policy.
  - O4: Compute the effective horizon 1/(1 − γ) and predict how γ changes the optimal policy.
  - O5: Map LLM fine-tuning onto MDP terms: state, action, transition, reward.
- Hook: In RLHF the policy picks among about 100,000 tokens at each of hundreds of steps and receives one number at the end. Every algorithm in this track exists to send that number back to the right choices.
- Socratic sequence:
  1. Q: In `llm.rlhf` the whole answer was one action: one reward, one log-probability to push. Now treat each of the 400 tokens as an action. The reward model scores the answer 0.8 at the end. Which of the 400 choices earned the 0.8? → One sample cannot say; you need the expected reward from each point onward, under the policy. Wrong: "all equally" → Follow-up: token 3 was a typo the model later corrected. Should it be reinforced as much as the token that fixed the bug?
  2. Q: A robot receives reward 1 on its third step and 0 on the first two. With γ = 0.9, what is the return from the start? → 0.9² × 1 = 0.81. Why discount at all? Wrong: "no need" → Follow-up: a task that never ends pays 1 every step. What is its undiscounted return, and can you compare two such policies?
  3. Q: A chain s1 → s2 → end pays 0, then 10; γ = 0.9. V(s2)? V(s1)? Write V(s1) using V(s2). → 10; 9; V(s1) = r + γV(s2). That relation is the Bellman equation. Wrong: "V(s1) = 10, the same reward is waiting at the end" → Follow-up: from s1 the 10 arrives one step later. What does γ do to a reward one step away?
  4. Q: Add an action at s1: "stay", which pays 1 and returns to s1. With γ = 0.9, is staying forever better than going right? With γ = 0.5? → γ = 0.9: staying is worth 1/(1 − 0.9) = 10 > 9. γ = 0.5: staying is worth 2, going right 0.5 × 10 = 5. The discount changed the optimal policy. Wrong: "γ only scales values, the best action stays the same" → Follow-up: compute both values at both discounts.
  5. Q: Start with V = 0 everywhere and apply V(s) ← max over actions of [r + γV(s′)] to every state, again and again. Why should this settle? → If every value is off by at most e, the backed-up values are off by at most γe, so each sweep shrinks the largest error by a factor γ. Wrong: "values only go up under a max, and they are bounded, so they stop" → Follow-up: start from V = 100 everywhere instead. Do the values go up? Do they still settle, and on the same numbers? The lesson then names value iteration and the contraction argument.
- Outline:
  - An MDP is (S, A, P, R, γ); the Markov property means the state holds everything relevant to the future.
  - Return $G_t=\sum_k\gamma^k r_{t+k+1}$; γ sets an effective horizon of about 1/(1 − γ) steps.
  - $V^\pi(s)$ and $Q^\pi(s,a)$ are expected returns; Bellman expectation: immediate reward plus discounted value of what follows.
  - Bellman optimality takes a max over actions; value iteration converges because the backup is a γ-contraction in the max norm.
  - For an LLM: state = prompt plus tokens so far; action = next token; transitions are deterministic; reward usually arrives only at the end; γ = 1 on a finite horizon.
  - SFT is behaviour cloning: a policy trained only on an expert's states drifts into states the expert never visited, and a per-step error rate ε can compound to $O(\epsilon T^2)$ lost reward over T steps, against $O(\epsilon T)$ when the learner is corrected on its own states (Ross, Gordon, Bagnell 2011). That is one argument for on-policy RL after SFT.
  - With P unknown, as in almost every real problem, values must be learned from samples: the next lesson.
- Lab: `rl-gridworld`. Predict first: with γ = 0.9 and a cliff next to the shortest path, will value iteration's policy walk along the cliff edge when moves slip sideways 20% of the time? Then set the slip probability, step value iteration, and watch values spread from the goal.
- Practice (hardest first):
  1. [derivation-to-number] (O3, O4) From s1, "right" pays 0 and leads to s2; from s2, "right" pays 10 and ends. From s1, "stay" pays 1 and returns to s1. With γ = 0.8, give V*(s1) and the optimal action. → Stay: 1/(1 − 0.8) = 5. Right: 0 + 0.8 × 10 = 8. **V*(s1) = 8, go right.**
  2. [numeric] (O1) Rewards [0, 0, 1] then termination, γ = 0.9. $G_0$? → **0.81.**
  3. [numeric] (O4) Effective horizon for γ = 0.99? → **100 steps.**
  4. [choice] (O5) An LLM produces a 400-token answer with reward only at the end, γ = 1. What is $Q(s_t,a_t)$ for a token in the middle? → **The expected final reward given the prefix and that token, with the policy writing the rest.** Distractors: "0, because intermediate rewards are 0" — confuses reward with value. "The final reward divided by 400" — value is not reward spread evenly. "Undefined without γ < 1" — finite episodes are fine with γ = 1.
  5. [cloze] (O2) $Q^*(s,a)=\mathbb E[\,r+\gamma\,\_\_\_\,]$ → $\max_{a'}Q^*(s',a')$.
- Review cards:
  - Bellman expectation equation for V → $V^\pi(s)=\mathbb E_\pi[r+\gamma V^\pi(s')]$.
  - Why does value iteration converge? → The optimality backup is a γ-contraction in the max norm; it has one fixed point.
  - What would happen to a "stay and collect 1 per step" policy's value if γ went from 0.9 to 0.99? → From 10 to 100.
  - LLM as an MDP → state = prompt + prefix; action = token; deterministic transitions; reward at the end.
- Build: Value iteration and greedy policy extraction on a gridworld with slip. Auto-check: values match a reference to 1e-6; property tests: with γ = 0, V equals the best immediate expected reward; adding a constant c to every reward in a continuing task adds c/(1 − γ) to every value; the greedy policy is unchanged by that shift. (~60 min)
- Sources: Sutton, Barto 2018, *Reinforcement Learning: An Introduction*, 2nd ed., MIT Press, chapters 3–4. Bellman 1957, *Dynamic Programming*, Princeton University Press. Ross, Gordon, Bagnell 2011, "A Reduction of Imitation Learning and Structured Prediction to No-Regret Online Learning", AISTATS 2011.

### `rl.td` — Learning values from experience: TD, Q-learning and the deadly triad
- Path: spine
- Promise: Compute TD updates, implement Q-learning, and predict when bootstrapping with function approximation diverges.
- Minutes: read 20 · practice 27
- Prerequisites: `rl.mdp`, `ml.gradient-descent`
- Objectives:
  - O1: Compute a TD(0) error and update.
  - O2: Compare Monte Carlo and TD targets on bias and variance.
  - O3: Implement tabular Q-learning with ε-greedy exploration and correct terminal handling.
  - O4: Explain DQN's replay buffer and target network as fixes for correlated samples and a moving target.
  - O5: Explain why the max in Q-learning overestimates, and name the deadly triad.
- Hook: Monte Carlo learns nothing about a 10,000-step episode until it ends; TD learns from every step by trusting its own estimate of what comes next.
- Socratic sequence:
  1. Q: You estimate V(s₀) by averaging full returns. Episodes last 10,000 steps. When can you make the first update to V(s₀)? → After 10,000 steps. Wrong: "after the first step, using the first reward" → Follow-up: the target is the full return from s₀. How many of its 10,000 terms do you know after one step?
  2. Q: You are in s with V(s) = 2.5, receive r = 1, and land in s′ with V(s′) = 2; γ = 0.9. What does this single transition suggest V(s) should be? Update with α = 0.1. → Target 1 + 1.8 = 2.8; error 0.3; V(s) = 2.53. Wrong: "2.8: replace V(s) with the target" → Follow-up: the next visit to s lands somewhere worth 0 and gives a target of 1. Should V(s) then jump to 1?
  3. Q: If V(s′) is wrong, is that target biased? Which has higher variance: a sum of 10,000 random rewards, or one reward plus an estimate? → Yes, biased; the long sum has the higher variance. That trade is TD versus Monte Carlo. Wrong: "TD has the higher variance, because it relies on an estimate" → Follow-up: at update time V(s′) is a fixed number. Which target contains 10,000 random terms?
  4. Q: Two actions both have true value 0. Your estimates of each are 0 ± 1 with equal probability, independently. What is the expected value of the max of the two estimates? → 0.5. Wrong: "0, the noise averages out" → Follow-up: list the four equally likely outcomes and the max in each.
  5. Q: Predict: a linear Q-function trained off-policy with bootstrapped targets on a two-state example: features $x = 1$ and $x = 2$, so the estimates are $w$ and $2w$; reward 0; $\gamma = 0.99$; updates are only ever made on the transition from the first state to the second, each moving $w$ toward $\gamma \cdot 2w$. Do the weights converge or grow without bound? → They grow: each update multiplies $w$ by $1 + \alpha(2\gamma - 1) > 1$. Wrong: "they converge if α is small enough" → Follow-up: write the update as $w \leftarrow w + \alpha(\gamma\cdot 2w - w)$ and factor out $w$. Is the factor above 1 for every α > 0? The lesson then names the deadly triad.
- Outline:
  - TD error $\delta=r+\gamma V(s')-V(s)$; TD(0) moves V(s) a step toward the bootstrapped target.
  - Monte Carlo: unbiased, high variance, waits for the end. TD: biased by its own estimates, low variance, learns online. n-step returns sit in between and lead directly to GAE.
  - Q-learning bootstraps from $\max_{a'}Q(s',a')$, so it learns the greedy policy's values from any behaviour: off-policy.
  - DQN: a replay buffer breaks correlation between consecutive samples; a target network holds the regression target still for many steps.
  - The max over noisy estimates is biased upward; Double DQN separates selecting the action from evaluating it.
  - Deadly triad: function approximation + bootstrapping + off-policy data can diverge. PPO's critic is a TD-trained value head, so the triad's symptoms show up in LLM RL too.
- Lab: `rl-gridworld` in Q-learning mode. Predict first: with ε = 0 (pure greedy) from all-zero Q-values, will the agent find a goal that is 10 steps away? Then run with ε = 0 and ε = 0.1 and compare visit counts.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Q(s, a) = 4, r = −1, $\max_{a'}Q(s',a')$ = 6, γ = 0.5, α = 0.5. New Q(s, a)? → Target −1 + 3 = 2; 4 + 0.5 × (2 − 4) = **3.**
  2. [numeric] (O1) V(s) = 2.5, r = 1, V(s′) = 2, γ = 0.9, α = 0.1. TD error and new V(s)? → **0.3; 2.53.**
  3. [find-the-bug] (O3) Pick the line.
     ```
     1 a = epsilon_greedy(Q[s], eps)
     2 s2, r, done = env.step(a)
     3 target = r + gamma * Q[s2].max()
     4 Q[s, a] += alpha * (target - Q[s, a])
     5 s = s2
     ```
     → **Line 3**: at a terminal transition there is no next state to bootstrap from; use `r + gamma * (1 - done) * Q[s2].max()`. Distractors: line 1, "should be greedy" — then the agent never explores. Line 4, "should update Q[s2, a]" — the visited pair is (s, a).
  4. [multi-select] (O5) Which configurations make up the deadly triad? → **Function approximation ✓, bootstrapping ✓, off-policy data ✓.** Distractors: "Exploration with ε-greedy" — exploration is not part of it. "Discounting" — every method discounts. "Large learning rate" — can destabilise anything, but is not the triad.
  5. [choice] (O2) Episodes are long and rewards noisy. Compared with the Monte Carlo target, the TD(0) target $r+\gamma V(s')$ has: → **Lower variance, and bias from the current estimate $V(s')$.** Distractors: "Lower bias and higher variance" — that describes Monte Carlo. "No bias once α is small" — the bias comes from V, whatever α is. "The same variance" — the TD target depends on one reward and one estimate, not the sum of every remaining reward.
  6. [free recall] (O4) Two stabilisers in DQN and what each fixes. → Replay buffer: correlated consecutive samples. Target network: a regression target that moves with every update.
- Review cards:
  - TD error → $r+\gamma V(s')-V(s)$.
  - MC vs TD → unbiased and high variance vs biased and low variance.
  - Why does Q-learning overestimate? → The max of noisy estimates is biased upward.
  - What would happen if you bootstrapped through terminal states? → Values leak across episode boundaries and are wrong near the goal.
- Build: Tabular Q-learning on a gridworld with slip. Auto-check: over 5 seeds, the greedy policy matches value iteration's optimal policy on at least 95% of states after N episodes; a unit test feeds a terminal transition and checks no bootstrapping occurs. (~60 min)
- Sources: Sutton 1988, "Learning to Predict by the Methods of Temporal Differences", Machine Learning 3. Watkins, Dayan 1992, "Q-learning", Machine Learning 8. Mnih et al. 2015, "Human-level control through deep reinforcement learning", Nature 518. van Hasselt, Guez, Silver 2015, "Deep Reinforcement Learning with Double Q-learning", arXiv:1509.06461. Sutton, Barto 2018, chapters 6 and 11.

### `rl.policy-gradient` — The policy gradient over trajectories: reward-to-go and state baselines
- Path: spine
- Promise: Extend the one-action REINFORCE estimator from `llm.rlhf` to multi-step trajectories, compute reward-to-go and advantage weights by hand, and implement REINFORCE with a learned state-value baseline.
- Minutes: read 22 · practice 25
- Prerequisites: `rl.mdp`, `llm.rlhf`, `math.gradients`, `math.expectation`, `dl.backprop`
- Objectives:
  - O1: Show that $\nabla_\theta\log p_\theta(\tau)=\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)$, so the trajectory policy gradient needs samples from the environment but no model of it.
  - O2: Compute the discounted reward-to-go at every step of a trajectory and explain why dropping earlier rewards lowers variance without adding bias.
  - O3: Show that a baseline may depend on the state but not on the action, and compute advantage weights $G_t-V(s_t)$ and the resulting logit gradient.
  - O4: Implement REINFORCE with reward-to-go and a learned value baseline, including the token-level loss used in LLM RL code with correct position shifting and masking.
  - O5: Predict the reward-to-go of every token when the only reward arrives after the last token, and say what then has to supply per-token credit.
- Hook: A robot arm slips on a wet floor one time in ten. Improving its policy by gradient needs no model of the floor: write out the probability of a whole trajectory and the floor's physics drops out of the gradient.
- Socratic sequence:
  1. Q: In `llm.rlhf` you derived $\nabla J=\mathbb E[(r-b)\,\nabla\log\pi_\theta(y\mid x)]$ for a single action. A trajectory has probability $p_\theta(\tau)=\rho(s_0)\prod_t\pi_\theta(a_t\mid s_t)\,P(s_{t+1}\mid s_t,a_t)$. Take the log, then the gradient with respect to θ. Which terms survive? → Only $\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)$; ρ and P do not depend on θ. So $\nabla J=\mathbb E\big[R(\tau)\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\big]$. Wrong: "you need a differentiable model of P to account for the slips" → Follow-up: P is the floor's physics and θ is the policy's weights. What is $\nabla_\theta\log P(s_{t+1}\mid s_t,a_t)$?
  2. Q: That estimator multiplies the log-probability of the action at step 5 by the whole return, including the rewards at steps 0 to 4. Can the action at step 5 change the reward at step 2? → No. Those earlier rewards add noise to step 5's weight and nothing to its expected value, so replace $R(\tau)$ with the reward-to-go $G_t=\sum_{k\ge t}\gamma^{k-t}r_k$. Wrong: "the full return is better because it uses more information" → Follow-up: run the same policy twice and the step-2 reward differs by chance. Does that difference say anything about whether the step-5 action was good?
  3. Q: Rewards [1, 0, 2] at steps 0, 1, 2 and γ = 0.9. Reward-to-go at each step? → $G_2=2$; $G_1=0+0.9\times2=1.8$; $G_0=1+0.9\times1.8=2.62$. Wrong: "$G_0=3$, add the rewards" → Follow-up: the 2 arrives two steps after step 0. What factor does γ apply to a reward two steps away?
  4. Q: `llm.rlhf` showed that a baseline depending only on the prompt adds no bias. At step t, may the baseline depend on $s_t$? On $a_t$? → On $s_t$, yes: $\sum_a\pi(a\mid s)\nabla\log\pi(a\mid s)\,b(s)=b(s)\nabla\sum_a\pi(a\mid s)=0$. On $a_t$, no: b no longer comes out of the sum. With $b=V(s_t)$ the weight $G_t-V(s_t)$ estimates the advantage. Wrong: "use $Q(s_t,a_t)$, it predicts $G_t$ best" → Follow-up: write $\sum_a\pi(a\mid s)\nabla\log\pi(a\mid s)\,Q(s,a)$. Can Q come out of the sum, and what is that sum if it cannot?
  5. Q: An LLM receives one reward, 0.8, after token 400, with γ = 1. Reward-to-go at token 3? At token 399? → Both 0.8. When every reward arrives at the end, reward-to-go removes nothing, so per-token credit has to come from a baseline that changes along the sequence: a learned V(prefix), the critic of the next lesson. GRPO gives that up and uses one group-mean baseline per answer (`llm.reasoning-rl`). Wrong: "token 3 gets less credit because it is far from the reward" → Follow-up: with γ = 1, what factor multiplies a reward 397 steps later?
- Outline:
  - Recap from `llm.rlhf`, not re-derived: the log-derivative trick, $\nabla_\text{logits}\log\pi(a)=\mathrm{onehot}(a)-\pi$ for a softmax policy, and why a prompt-only baseline adds no bias.
  - Trajectory form: $\nabla J=\mathbb E\big[\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,R(\tau)\big]$. The dynamics drop out, so the estimator works with any simulator or real system you can sample from.
  - Causality: replacing $R(\tau)$ with the reward-to-go $G_t$ keeps the expectation and lowers the variance.
  - State-dependent baseline $b(s_t)$; with $b=V^\pi(s_t)$ the weight $G_t-V(s_t)$ is a Monte Carlo advantage estimate. V is fitted by regression on $G_t$, the Monte Carlo target from `rl.td`.
  - In code the surrogate loss is $-\sum_t\log\pi(a_t\mid s_t)\,\hat A_t$ with $\hat A$ detached: weighted maximum likelihood on your own samples. For a language model, the logits at position t predict token t + 1; prompt and padding positions are masked out.
  - Terminal-only rewards make reward-to-go constant along a sequence; per-token credit then comes from a critic (`rl.actor-critic`) or is given up (GRPO).
  - The samples must come from the current policy; reusing a batch needs importance ratios, which is where PPO starts.
- Lab: Worked prediction. Predict first: an episode has 20 steps, each reward is independent noise with variance 1, and no action affects any reward. For the action at step 15 (counting from 0), what is the variance of its weight under the full return, and under reward-to-go with γ = 1? Reveal: 20 and 5. The 15 earlier rewards contributed only noise; on real tasks the saving is smaller but has the same source.
- Practice (hardest first):
  1. [derivation-to-number] (O2, O3) Rewards [1, 0, 2] at steps 0–2, γ = 0.9, critic values $V(s_0),V(s_1),V(s_2)$ = 2.0, 1.5, 1.0. Advantage weights $G_t-V(s_t)$? → G = [2.62, 1.8, 2.0]; **weights [0.62, 0.30, 1.00].**
  2. [derivation-to-number] (O3) At one state the softmax policy is (0.5, 0.3, 0.2); the sampled action is 0 and its weight $G_t-V(s_t)$ is 0.5. Gradient of $\log\pi(a_t\mid s_t)\,(G_t-V(s_t))$ with respect to the logits? → 0.5 × (1 − 0.5, −0.3, −0.2) = **(0.25, −0.15, −0.10).**
  3. [find-the-bug] (O4) Pick the line. `ids` holds prompt + answer tokens, shape (B, T).
     ```
     1 logits = model(ids)
     2 logp = logits.log_softmax(-1)
     3 tok_logp = logp.gather(-1, ids[..., None]).squeeze(-1)
     4 tok_logp = tok_logp * answer_mask          # zero out prompt positions
     5 adv = (reward - baseline).detach()
     6 loss = -(tok_logp.sum(-1) * adv).mean()
     ```
     → **Line 3**: the logits at position t predict token t + 1; gather `logp[:, :-1]` with `ids[:, 1:]` and shift the mask to match. Distractors: line 5, "detach is wrong" — advantages are constants in the surrogate. Line 4, "prompt tokens should be trained too" — the prompt is not the policy's action. Line 6, "the sign is wrong" — minimising the negative objective is gradient ascent.
  4. [derivation] (O1) Write $\nabla_\theta\log p_\theta(\tau)$ for $p_\theta(\tau)=\rho(s_0)\prod_t\pi_\theta(a_t\mid s_t)P(s_{t+1}\mid s_t,a_t)$ and say in one sentence why the estimator needs no model of P. → $\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)$. ρ and P do not depend on θ, so their terms vanish; sampled trajectories are enough.
  5. [multi-select] (O3) Which baselines at step t keep the policy gradient unbiased? → **A constant ✓; $V^\pi(s_t)$ ✓; any learned function of $s_t$ alone ✓.** Distractors: "$Q(s_t,a_t)$" — it depends on the action, so the zero-mean argument fails. "The return of the same trajectory" — it depends on the action taken and cancels the signal.
  6. [choice] (O5) An LLM's only reward arrives after its last token and γ = 1. Compared with weighting every token by the full return, what does reward-to-go change? → **Nothing: every token's reward-to-go equals the final reward.** Distractors: "Early tokens get less weight" — with γ = 1 nothing decays. "Late tokens get more weight because they are nearer the reward" — reward-to-go sums later rewards; distance does not enter. "Prompt tokens drop out" — the answer mask does that.
- Review cards:
  - Trajectory policy gradient → $\mathbb E\big[\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,\hat A_t\big]$; the dynamics drop out of $\nabla_\theta\log p_\theta(\tau)$.
  - Why weight by reward-to-go instead of the full return? → An action cannot change rewards that came before it; those terms add variance and no signal.
  - Why may a baseline depend on $s_t$ but not on $a_t$? → $b(s)$ factors out of $\sum_a\pi\nabla\log\pi$, which equals $\nabla 1=0$; $b(s,a)$ does not factor out.
  - What would happen to reward-to-go if the only reward came after the last token? → Every token gets the same weight; per-token credit has to come from a baseline that varies along the sequence.
  - Why must the advantage be detached in the surrogate loss? → It is a weight, not a function of θ; gradients through it would train the baseline in the policy's direction.
- Build: REINFORCE with reward-to-go and a learned state-value baseline on a short-horizon control task. Auto-check: reward-to-go matches a reference on random reward sequences and discounts; on a two-step MDP with random transitions, the learner's estimator matches the exact gradient within 5% after 10⁵ samples; measured gradient variance falls from full return to reward-to-go to reward-to-go with the baseline; return above threshold over 5 seeds. (~90 min)
- Sources: Williams 1992, "Simple statistical gradient-following algorithms for connectionist reinforcement learning", Machine Learning 8. Sutton, McAllester, Singh, Mansour 2000, "Policy Gradient Methods for Reinforcement Learning with Function Approximation", NeurIPS 12. Achiam 2018, *Spinning Up in Deep RL*, OpenAI (online documentation; "Intro to Policy Optimization" derives reward-to-go). Sutton, Barto 2018, chapter 13.

### `rl.actor-critic` — Advantage estimation: GAE as a dial between the critic and the samples
- Path: spine
- Promise: Compute GAE advantages by hand, implement the backward recursion with episode masks, and choose λ from symptoms.
- Minutes: read 20 · practice 25
- Prerequisites: `rl.td`, `rl.policy-gradient`
- Objectives:
  - O1: Compute GAE advantages from a sequence of TD errors.
  - O2: Predict the bias and variance of λ = 0 versus λ = 1.
  - O3: Implement GAE's backward recursion with termination masks and compute value targets.
  - O4: Diagnose a critic that is not learning from its explained variance.
- Hook: With Monte Carlo returns, every token in a 400-token answer gets the same advantage. A learned critic can say which tokens moved the expected reward, if you trust it.
- Socratic sequence:
  1. Q: With the only reward at the end, reward-to-go gave all 400 tokens of one answer the same weight, final reward minus baseline. What information is missing? → Which tokens changed the expected outcome. Wrong: "weight later tokens more, they are nearer the reward" → Follow-up: the decisive token was the first line of the proof. Does position tell you which tokens changed the outcome?
  2. Q: A critic estimates the expected final reward from each prefix. It reads 0.3 before token 120 and 0.7 after it; r = 0 and γ = 1 at that step. One-step advantage estimate for token 120? → δ = 0 + 0.7 − 0.3 = 0.4. Wrong: "0.7, the value after the token" → Follow-up: the critic already expected 0.3 before the token. How much of the 0.7 did token 120 add?
  3. Q: If the critic is exact, is δ an unbiased advantage estimate? If the critic outputs noise? → Yes; no, biased by the critic's error. Wrong: "unbiased either way, the errors average out" → Follow-up: suppose the critic overstates every prefix after token 120 by 0.2 and is exact elsewhere. What does δ at token 120 average to?
  4. Q: Compromise: sum future TD errors with weights $(\gamma\lambda)^l$. With δ = [1.0, 0.5, −0.2], episode ending after the third, and γλ = 0.9, what is Â₀? → 1 + 0.9 × 0.32 = 1.288 (Â₂ = −0.2, Â₁ = 0.32). What does λ = 1, γ = 1 give? → The sum of δs, which telescopes to return-to-go minus V(s₀). Wrong: "λ = 1 means trusting the critic fully" → Follow-up: write δ₀ + δ₁ + δ₂ out in terms of r and V. Which V terms survive?
  5. Q: Predict: a critic that outputs the same constant for every state has what explained variance, $1-\mathrm{Var}(G-V)/\mathrm{Var}(G)$? → 0. Wrong: "1, a constant at the mean return is right on average" → Follow-up: with V constant, how does Var(G − V) compare with Var(G)? The lesson then defines the diagnostic.
- Outline:
  - Advantage $A=Q-V$; $\delta_t$ is a one-step estimate of it.
  - n-step estimates trade bias for variance; GAE averages all of them: $\hat A_t=\sum_l(\gamma\lambda)^l\delta_{t+l}$.
  - Recursion: $\hat A_t=\delta_t+\gamma\lambda(1-d_t)\hat A_{t+1}$; value targets $\hat A_t+V(s_t)$.
  - Explained variance $1-\mathrm{Var}(G-V)/\mathrm{Var}(G)$: ≤ 0 means the critic is no better than a constant.
  - Normalising advantages per batch keeps step sizes stable.
  - In LLM PPO the critic is a value head, often initialised from the reward model; critic-free methods (GRPO) replace it with a group baseline (`llm.reasoning-rl`; its normalisations in `rl.llm`).
- Lab: `rl-gridworld` with a GAE λ slider. Predict first: as λ moves from 0 to 1, does the advantage heat-map along one trajectory get smoother or noisier, and does the spread of policy-gradient estimates across seeds grow or shrink? Then drag the slider.
- Practice (hardest first):
  1. [derivation-to-number] (O1) δ = [1.0, 0.5, −0.2], episode ends after t = 2, γλ = 0.9. Â₀, Â₁, Â₂? → **Â₂ = −0.2; Â₁ = 0.32; Â₀ = 1.288.**
  2. [find-the-bug] (O3) Pick the line.
     ```
     1 adv = 0
     2 for t in reversed(range(T)):
     3     next_v = values[t + 1] if t + 1 < T else last_value
     4     delta = rewards[t] + gamma * next_v * (1 - dones[t]) - values[t]
     5     adv = delta + gamma * lam * adv
     6     advantages[t] = adv
     ```
     → **Line 5**: missing `(1 - dones[t])`, so advantages leak across episode boundaries. Distractors: line 2, "should iterate forward" — the recursion needs future values. Line 4, "the done mask is wrong here" — it stops bootstrapping past a terminal state.
  3. [numeric] (O4) Var(returns) = 4, Var(returns − V) = 3. Explained variance? → **0.25.**
  4. [choice] (O2) What does λ = 1 give? → **Monte Carlo return minus V: unbiased, high variance.** Distractors: "Pure TD(0)" — that is λ = 0. "Zero variance" — Monte Carlo has the highest. "Unbiased only if V is exact" — at λ = 1 the V terms telescope away except the baseline, which adds no bias.
  5. [free recall] (O4) What does explained variance ≤ 0 tell you? → The critic predicts returns no better than a constant; its advantages are noise.
- Review cards:
  - GAE recursion → $\hat A_t=\delta_t+\gamma\lambda(1-d_t)\hat A_{t+1}$.
  - λ = 0 vs λ = 1 → one-step TD (low variance, biased) vs Monte Carlo (unbiased, high variance).
  - What would happen if you forgot the done mask in GAE? → Advantages of one episode absorb TD errors from the next.
  - Explained variance formula → $1-\mathrm{Var}(G-V)/\mathrm{Var}(G)$.
- Build: GAE in NumPy and PyTorch. Auto-check: property tests over random trajectories: λ = 0 equals δ; λ = 1, γ = 1 equals return-to-go minus V; with random episode boundaries, the batched result equals computing each episode separately. (~45 min)
- Sources: Schulman et al. 2015, "High-Dimensional Continuous Control Using Generalized Advantage Estimation", arXiv:1506.02438. Mnih et al. 2016, "Asynchronous Methods for Deep Reinforcement Learning", arXiv:1602.01783. Sutton, Barto 2018, chapters 12–13.

### `rl.ppo` — PPO: the largest policy step the data can justify
- Path: spine
- Promise: Compute PPO's clipped objective for any ratio and advantage, implement the update loop, and read its diagnostics: approximate KL, clip fraction, entropy, explained variance.
- Minutes: read 24 · practice 30
- Prerequisites: `rl.actor-critic`
- Objectives:
  - O1: Compute the PPO-clip objective and say whether its gradient is zero for a given ratio and advantage sign.
  - O2: Explain importance ratios and why reusing a batch for several epochs needs a trust region.
  - O3: Implement the PPO update: minibatches, epochs, clipped policy loss, value loss, entropy bonus.
  - O4: Diagnose instability from approximate KL, clip fraction and entropy curves.
  - O5: Distinguish PPO's per-update trust region from the KL-to-reference penalty in RLHF.
- Hook: A policy-gradient step is valid only near the policy that collected the data. Take too large a step and the next batch is collected by the damaged policy, so the run does not recover.
- Socratic sequence:
  1. Q: You collect a batch with $\pi_\text{old}$, take one gradient step, and want a second step on the same batch. The gradient formula assumed samples from the current policy. Whose samples are these now? → $\pi_\text{old}$'s. What corrects for that? → Weight each term by $r=\pi_\theta(a\mid s)/\pi_\text{old}(a\mid s)$. Wrong: "they are still the current policy's, the batch is one step old" → Follow-up: after that step an action has probability 0.35 instead of 0.25. Sampling from the current policy, would it appear as often as in the batch?
  2. Q: An action had probability 0.25 under $\pi_\text{old}$ and 0.35 now. Ratio? → 1.4. Wrong: "0.10, the difference" → Follow-up: the weight corrects how often the action appears under one policy relative to the other. Is that a difference or a ratio of frequencies?
  3. Q: The surrogate $r\hat A$ keeps rising as r grows for $\hat A>0$. Running 10 epochs on one batch, what stops r reaching 10? → Nothing in the surrogate. Wrong: "the learning rate" → Follow-up: a small step per epoch, many epochs, many minibatches. Does anything in the objective push back?
  4. Q: PPO uses $\min(r\hat A,\ \mathrm{clip}(r,0.8,1.2)\hat A)$. For ($\hat A$ = +2, r = 1.5): value and gradient? (+2, 0.5)? (−1, 1.5)? → 2.4, zero gradient; 1.0, gradient pushes r up; −1.5, gradient pushes r down. Why take the min? → It removes the incentive to move further in the advantageous direction and never hides a loss. Wrong: "(+2, 1.5) gives 3.0 and keeps pushing r up" → Follow-up: compute clip(1.5, 0.8, 1.2) × 2 and take the min with 1.5 × 2. Which term is active, and does it depend on θ?
  5. Q: RLHF also subtracts β·KL(π ‖ π_ref) from the reward. Is that the same constraint as the clip? → No. The clip bounds each update's step from $\pi_\text{old}$; the KL penalty bounds total drift from the SFT model across the whole run. Wrong: "yes, both keep the policy close" → Follow-up: a run makes 1,000 updates, each inside the clip. What stops their sum carrying the policy far from the SFT model?
- Outline:
  - Ratio $r=\pi_\theta/\pi_\text{old}$; at θ = θ_old the surrogate $\mathbb E[r\hat A]$ has the policy gradient as its gradient.
  - Reusing data for K epochs makes the surrogate trustworthy only near $\pi_\text{old}$: TRPO enforces a KL constraint with second-order steps; PPO clips the ratio.
  - Four cases (sign of $\hat A$ × r inside or outside [1 − ε, 1 + ε]): the gradient is zero only when r has already moved past the boundary in the direction the advantage favours.
  - Practice: advantage normalisation, value loss (clipping it is contested), entropy bonus, gradient clipping, early stopping on approximate KL. Engstrom et al. and Andrychowicz et al. show these details move results as much as the headline algorithm.
  - In RLHF: per-update trust region (clip) and run-level leash (KL to reference) are separate knobs.
- Lab: `policy-gradient` with its PPO clip controls. Predict first: for $\hat A>0$, sketch the clipped objective as a function of r from 0 to 2 and mark where its gradient is zero; then do the same for $\hat A<0$. Check the sketch against the lesson's figure, then set ε = 0.2, run several epochs per batch with clipping on and off, and compare how far one batch moves the policy.
- Practice (hardest first):
  1. [derivation-to-number] (O1) ε = 0.2. For each (r, Â), give the objective and whether its gradient with respect to θ is zero: (1.5, +2), (0.5, +2), (0.5, −1), (1.5, −1). → **(2.4, zero); (1.0, non-zero); (−0.8, zero); (−1.5, non-zero).**
  2. [find-the-bug] (O3) Pick the line.
     ```
     1 ratio = torch.exp(new_logp - old_logp)
     2 s1 = ratio * adv
     3 s2 = torch.clamp(ratio, 1 - eps, 1 + eps) * adv
     4 policy_loss = -torch.max(s1, s2).mean()
     5 value_loss = ((values - returns) ** 2).mean()
     6 loss = policy_loss + 0.5 * value_loss - 0.01 * entropy
     ```
     → **Line 4**: must be `torch.min`; the max is optimistic and removes the trust region. Distractors: line 1, "use a ratio of probabilities" — exp of the log difference is that ratio. Line 6, "entropy sign" — subtracting entropy from the loss maximises it, as intended. Line 3, "clamp the advantage" — PPO clips the ratio.
  3. [numeric] (O1, O2) Old probability 0.25, new 0.35. Ratio, and is the term clipped for Â > 0 with ε = 0.2? → **1.4; yes.**
  4. [choice] (O4) From the first epoch, clip fraction is 0.45 and approximate KL is 0.08 per update. Most likely cause and fix? → **Steps are too large: lower the learning rate or the number of epochs, or stop early on KL.** Distractors: "Raise ε" — hides the symptom by widening the region. "The critic underfits" — affects advantage quality, not how far the ratio moves. "Entropy bonus too high" — raises entropy; it does not by itself drive large per-update KL.
  5. [free recall] (O5) Name the two KL-type constraints in RLHF with PPO and what each bounds. → Clip (or a per-update KL): step size from $\pi_\text{old}$. KL penalty to $\pi_\text{ref}$: total drift from the SFT model.
- Review cards:
  - PPO-clip objective → $\min(r\hat A,\ \mathrm{clip}(r,1-\epsilon,1+\epsilon)\hat A)$.
  - When is the clipped term's gradient zero? → When r is already past the boundary in the direction the advantage favours.
  - What would happen if you used max instead of min? → The objective becomes optimistic and the ratio can run away within a batch.
  - High clip fraction and approximate KL from epoch one → steps too large.
  - Clip vs KL-to-reference → per-update step vs total drift.
- Build: PPO on a classic control task in under 300 lines. Auto-check: unit tests on the four (r, Â) cases; return above threshold across 5 seeds within a CPU budget; logged approximate KL, clip fraction and explained variance match the grader's computation on a fixed batch. (~180 min)
- Sources: Schulman et al. 2015, "Trust Region Policy Optimization", arXiv:1502.05477. Schulman et al. 2017, "Proximal Policy Optimization Algorithms", arXiv:1707.06347. Engstrom et al. 2020, "Implementation Matters in Deep Policy Gradients: A Case Study on PPO and TRPO", arXiv:2005.12729. Andrychowicz et al. 2020, "What Matters In On-Policy Reinforcement Learning? A Large-Scale Empirical Study", arXiv:2006.05990.

### `rl.llm` — RL on language models at scale: KL estimators, loss normalisation and stale rollouts
- Path: elite
- Volatile: `verified: 2026-12`, `volatile: true` (C14). The recipes named here (where the KL goes, which normaliser, clip values, rollout engines) change within a year; the derivations do not.
- Promise: Estimate the KL penalty from sampled tokens, compute the weights that length and standard-deviation normalisation give each answer in a GRPO-style loss, size an asymmetric clip, and correct for rollouts sampled by an older policy.
- Minutes: read 25 · practice 30
- Prerequisites: `rl.ppo`, `llm.reasoning-rl`, `llm.dpo`
- Objectives:
  - O1: Compute the k1 and k3 per-token KL estimators from sampled tokens and say which is unbiased, which can be negative, and where each implementation puts the KL term.
  - O2: Compute the per-token gradient weight under per-answer length normalisation and under a constant normaliser, and predict which way each pushes the length of correct and wrong answers.
  - O3: Compute how dividing advantages by the group standard deviation reweights prompts by pass rate.
  - O4: Compute the largest one-update probability gain under a symmetric clip and under DAPO's asymmetric clip for low- and high-probability tokens, and connect the difference to entropy collapse.
  - O5: Correct rollouts from an older sampling policy with a truncated importance weight, and choose among PPO, GRPO, DPO, rejection-sampling fine-tuning and best-of-n for a reward source and budget.
- Hook: Under GRPO's per-answer length normalisation, a wrong 1,000-token answer pays a tenth of the per-token penalty that a wrong 100-token answer pays, and training makes wrong answers longer (Liu et al. 2025).
- Socratic sequence:
  1. Q: `llm.rlhf` put the KL penalty in the reward. Many GRPO implementations instead add β·KL to the loss, estimated at each sampled token. At one token π = 0.2 and $\pi_\text{ref}$ = 0.4. The k1 estimate is $\log(\pi/\pi_\text{ref})$. Its value, and can a KL estimate be negative? → −0.693. One sample's estimate can be negative even though the KL it estimates cannot; k1 is unbiased and noisy. Wrong: "a negative KL means a bug" → Follow-up: the KL is an average over tokens sampled from π. Is $\log(\pi/\pi_\text{ref})$ at one token that average, or one term of it?
  2. Q: The k3 estimator is $(\rho-1)-\log\rho$ with $\rho=\pi_\text{ref}/\pi$. Compute it at that token, and at a token with π = 0.5, $\pi_\text{ref}$ = 0.25. → ρ = 2: 1 − 0.693 = 0.307. ρ = 0.5: −0.5 + 0.693 = 0.193. Never negative, because $x-1\ge\log x$. Wrong: "adding ρ − 1 must bias it" → Follow-up: compute $\mathbb E_{a\sim\pi}[\pi_\text{ref}(a)/\pi(a)]$. What is it, and so what is $\mathbb E[\rho-1]$?
  3. Q: GRPO as published averages each answer's token losses over that answer's length, then averages over answers. Two wrong answers have advantage −1; one is 100 tokens, the other 1,000. Gradient weight per token in each? → −1/100 = −0.01 and −1/1,000 = −0.001. Per token, the long wrong answer is penalised ten times less, so the policy learns that rambling softens the penalty; for correct answers the same rule favours short ones. Wrong: "the same, both have advantage −1" → Follow-up: one answer's loss is $\frac{1}{|o|}\sum_t A\cdot\ell_t$. What multiplies each token's term?
  4. Q: GRPO also divides advantages by the group's standard deviation. A group of 8 scores [1, 1, 1, 1, 1, 1, 1, 0]. Mean and standard deviation? Advantages with and without the division? → Mean 0.875, standard deviation 0.331. With: +0.378 and −2.646. Without: +0.125 and −0.875. Wrong: "dividing by the standard deviation rescales every prompt by the same factor" → Follow-up: compute 1/std for a group with 4 of 8 correct and for this one. Equal?
  5. Q: PPO's clip with ε = 0.2 caps the ratio at 1.2. A token with $\pi_\text{old}$ = 0.01 and a positive advantage: highest probability after one update? A token with $\pi_\text{old}$ = 0.5? → 0.012 and 0.6: absolute gains of 0.002 and 0.1. Rare tokens, which carry exploration, can barely rise while likely tokens absorb the probability mass, and entropy falls. DAPO raises only the upper bound, to 1.28 (Yu et al. 2025). Wrong: "the clip treats every token alike, 20% each" → Follow-up: 20% of what? Compute the absolute gain for each token.
  6. Q: To keep GPUs busy, rollouts are generated by a copy of the weights two updates old, policy μ. One sampled token has μ = 0.001 and $\pi_\text{old}$ = 0.01 in the trainer. PPO's ratio $\pi_\theta/\pi_\text{old}$ assumes samples from $\pi_\text{old}$. What extra weight corrects for sampling from μ, and what happens if it is unbounded? → $\pi_\text{old}/\mu$ = 10. Tokens the sampler rarely drew get large weights and the variance of the gradient explodes, so implementations truncate the weight at a constant, trading a little bias for bounded variance, as IMPALA's V-trace does. Wrong: "no correction is needed, the two copies share an architecture" → Follow-up: the weights differ by two updates. Is μ(a) equal to $\pi_\text{old}(a)$?
- Outline:
  - Where the KL goes. In the reward, per token (PPO-RLHF, `llm.rlhf`), it shapes advantages. In the loss (GRPO), it is a separate gradient term estimated from sampled tokens: k1 = $\log(\pi/\pi_\text{ref})$ is unbiased and can be negative; k3 = $(\rho-1)-\log\rho$ is unbiased and non-negative (Schulman 2020). Several reasoning-RL recipes drop the KL term when the reward is an exact verifier and rely on the clip and on held-out evaluations instead.
  - Length normalisation. The per-answer mean $1/|o_i|$ favours long wrong answers and short correct ones. A token mean over the whole batch, or a constant such as the maximum length, removes the length term (Liu et al. 2025; Yu et al. 2025). Log answer length separately for correct and wrong answers.
  - Standard-deviation normalisation multiplies a group's advantages by about 3 at 1 or 7 correct of 8 and by 2 at 4 of 8, up-weighting prompts the model nearly always or nearly never solves. Dr. GRPO removes it (Liu et al. 2025); whether the reweighting helps depends on the task.
  - Zero-signal groups (`llm.reasoning-rl`): dynamic sampling keeps drawing prompts and drops all-correct and all-wrong groups until the batch is full (Yu et al. 2025).
  - Asymmetric clip: $\epsilon_\text{low}$ = 0.2, $\epsilon_\text{high}$ = 0.28 in DAPO. Track policy entropy and the clip fraction at each bound separately.
  - Stale and mismatched rollouts. Asynchronous generation trains on samples from older weights (Noukhovitch et al. 2024); a separate inference engine can also compute slightly different probabilities from the trainer's for the same weights. Correct with a truncated weight $\min(\pi_\text{old}/\mu,\,c)$ (Espeholt et al. 2018).
  - Choosing a method. An exact verifier: GRPO or PPO against it, with held-out tests the policy never trains on. Preferences only: DPO, or PPO against a reward model with a KL budget. A small budget: rejection-sampling fine-tuning, or best-of-n at inference, whose KL from the base policy is $\log n-(n-1)/n$. Over-optimisation curves: gold reward rises, then falls, as KL grows (Gao, Schulman, Hilton 2022).
- Lab: Worked prediction. Predict first: for groups of 8 with binary rewards, sketch the factor 1/std that standard-deviation normalisation applies against the number correct, k = 1 to 7. Reveal: a U shape, 3.02 at k = 1 and k = 7, 2.31 at 2 and 6, 2.07 at 3 and 5, 2.00 at 4; at k = 0 or 8 the advantages are 0 and only the ε in the denominator prevents division by zero.
- Practice (hardest first):
  1. [derivation-to-number] (O3) A group of 8 scores [1, 1, 1, 1, 1, 1, 1, 0]. GRPO advantages with standard-deviation normalisation (population std), and without it? Then the per-token gradient weight on the wrong answer, 400 tokens long, with std normalisation and per-answer length normalisation. → **With: +0.378 and −2.646. Without: +0.125 and −0.875. Per token: −2.646/400 ≈ −0.0066.**
  2. [numeric] (O1) At a sampled token π = 0.5 and $\pi_\text{ref}$ = 0.25. k1 and k3? → **k1 = ln 2 = 0.693; k3 = (0.5 − 1) − ln 0.5 = 0.193.**
  3. [numeric] (O4) $\epsilon_\text{low}$ = 0.2, $\epsilon_\text{high}$ = 0.28. A token has $\pi_\text{old}$ = 0.02 and a positive advantage. Highest probability after one clipped update? With a symmetric ε = 0.2? → **0.0256; 0.024.**
  4. [find-the-bug] (O2) The team wants a loss with no length bias. Pick the line.
     ```
     1 ratio = torch.exp(logp - old_logp)                       # (B, T)
     2 s1 = ratio * adv[:, None]
     3 s2 = torch.clamp(ratio, 1 - eps, 1 + eps) * adv[:, None]
     4 pg = -torch.min(s1, s2)
     5 pg = (pg * mask).sum(-1) / mask.sum(-1)                   # per answer
     6 loss = pg.mean()
     ```
     → **Line 5**: dividing by each answer's own length gives long answers smaller per-token weights; use `(pg * mask).sum() / mask.sum()` or divide by a constant. Distractors: line 1, "use a ratio of probabilities" — the exponential of the log difference is that ratio. Line 4, "should be max" — the min is the pessimistic bound. Line 3, "clip the advantage" — PPO clips the ratio.
  5. [choice] (O2) Over 300 GRPO steps with per-answer length normalisation, wrong answers grow from 300 to 1,400 tokens on average, correct answers stay near 350, and accuracy is flat. Most likely cause? → **The length normalisation: a wrong answer's penalty per token shrinks as it grows.** Distractors: "The model is reasoning longer on hard problems" — correct answers would lengthen too, and accuracy would move. "The KL coefficient is too low" — that would loosen all answers, not wrong ones only. "The reward model prefers long answers" — the reward is an exact-match verifier.
  6. [choice] (O5) Rollouts come from weights two updates old. A token has μ = 0.002 under the sampler and $\pi_\text{old}$ = 0.02 under the trainer. With the truncated weight $\min(\pi_\text{old}/\mu,\,2)$, what weight does the token get, and why truncate? → **2; the raw weight of 10 would let rarely sampled tokens dominate the variance of the gradient.** Distractors: "10; truncation biases the estimate, so avoid it" — the bias buys bounded variance. "0.1" — the ratio is upside down; the weight is target over sampler. "1; the copies share an architecture" — they do not share weights.
  7. [short design answer] (O5) You have a reward model from 50k preference pairs and a unit-test verifier for code tasks, and one 8-GPU node for two weeks. Plan post-training. Rubric: verifiable code tasks get RL against the verifier (GRPO or PPO) with held-out tests the policy never trains on; preference-only domains get DPO or PPO against the reward model with a KL budget; best-of-n as the baseline for each; a length-normalisation choice with length logged by correctness; a hacking monitor (samples, held-out evals); a rollout-throughput estimate showing the plan fits the budget.
- Review cards:
  - k3 KL estimator → $(\rho-1)-\log\rho$ with $\rho=\pi_\text{ref}/\pi$; unbiased and never negative.
  - Why does per-answer length normalisation lengthen wrong answers? → A negative advantage spread over more tokens costs less per token.
  - What does dividing by the group standard deviation do to a prompt with 7 of 8 correct? → Multiplies its advantages by about 3, against 2 for a prompt at 4 of 8.
  - What would happen to rare tokens under a symmetric clip of 0.2? → Each update raises them by at most 20% of a tiny probability; likely tokens take the mass and entropy falls.
  - Why truncate the importance weight for stale rollouts? → An unbounded $\pi_\text{old}/\mu$ explodes on tokens the sampler rarely drew; truncation trades a little bias for bounded variance.
- Build: Token-level PPO with a value head and a per-token KL reward on a small language model (≤ 0.5B parameters), compared with the GRPO you built in `llm.reasoning-rl` on the same verifier task at an equal number of sampled tokens, one GPU, ≤ 4 hours. Ablate the loss normaliser (per-answer mean versus batch token mean) and log answer length separately for correct and wrong answers. Auto-check: GAE over tokens with the done flag at end-of-sequence matches a reference; the k1 and k3 estimators average to the exact KL of a toy distribution within 2% over 10⁵ samples; the importance weight never exceeds its configured cap; held-out accuracy of the better method beats the SFT starting point across 3 seeds with a confidence interval that excludes zero. (~180 min)
- Sources: Ouyang et al. 2022, "Training language models to follow instructions with human feedback", arXiv:2203.02155. Gao, Schulman, Hilton 2022, "Scaling Laws for Reward Model Overoptimization", arXiv:2210.10760. Schulman 2020, "Approximating KL Divergence", blog post. Shao et al. 2024, "DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models", arXiv:2402.03300. DeepSeek-AI 2025, "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning", arXiv:2501.12948. Yu et al. 2025, "DAPO: An Open-Source LLM Reinforcement Learning System at Scale", arXiv:2503.14476. Liu et al. 2025, "Understanding R1-Zero-Like Training: A Critical Perspective", arXiv:2503.20783. Espeholt et al. 2018, "IMPALA: Scalable Distributed Deep-RL with Importance Weighted Actor-Learner Architectures", arXiv:1802.01561. Noukhovitch et al. 2024, "Asynchronous RLHF: Faster and More Efficient Off-Policy RL for Language Models", arXiv:2410.18252. Rafailov et al. 2023, "Direct Preference Optimization: Your Language Model is Secretly a Reward Model", arXiv:2305.18290.

### `rl.search` — Planning with a model: MCTS and the AlphaZero loop
- Path: elective
- Promise: Run PUCT selection by hand, turn visit counts into a training target, and say how a value for a half-finished reasoning trace can be obtained for tree search over LLM reasoning.
- Minutes: read 20 · practice 22
- Prerequisites: `rl.td`, `rl.policy-gradient`, `llm.test-time-compute`
- Objectives:
  - O1: Compute PUCT scores and select the next action to simulate.
  - O2: Explain search as policy improvement and training as distillation of the search distribution.
  - O3: Compute a policy target from visit counts at a given temperature, and name two ways to value a partial reasoning trace with the main failure of each.
  - O4: Say where evidence for tree search over LLM reasoning steps is strong and where it is thin.
- Hook: AlphaGo Zero's network alone rated about 3,000 Elo; with tree search on top, above 5,000 (Silver et al. 2017).
- Socratic sequence:
  1. Q: A network proposes moves; search tries 1,600 simulated futures before choosing. The search player is much stronger. What target should you train the network's policy on? → The search's visit distribution; the network learns to predict what search would have chosen. Wrong: "the move that was finally played" → Follow-up: search visited move A 60 times and move B 30 times, and B was played. Does the label "B" tell the network what search found out about A?
  2. Q: PUCT score $Q+c\,P\sqrt{N}/(1+n)$ with c = 1.5, parent visits N = 16. Action a: Q = 0.5, P = 0.2, n = 3. Action b: Q = 0.3, P = 0.6, n = 1. Action c: Q = 0, P = 0.2, n = 0. Which is simulated next? → b (2.1, against 0.8 for a and 1.2 for c). Wrong: "a, it has the highest Q" → Follow-up: compute the exploration term for b. What happens to it as b's visit count grows?
  3. Q: After 100 simulations the root's visit counts are [60, 30, 10]; the network's prior was [0.2, 0.6, 0.2]. Policy target at temperature 1? → [0.6, 0.3, 0.1]. Search moved mass from the prior's favourite to the move it found best, and training on the target puts that finding into the network. Wrong: "keep the prior's favourite, the network was confident" → Follow-up: if the target were the prior, what would the network learn that it did not already predict?
  4. Q: Over LLM reasoning, a "move" is a reasoning step and a half-finished solution has no game result. How could you value it? → Roll out several completions from it and score them with a verifier (a Monte Carlo value), or train a process reward model on step-level labels (Lightman et al. 2023). Rollouts cost compute at every node; a process reward model is cheap per node, but search seeks out its errors. Wrong: "score the partial text with the outcome reward model" → Follow-up: that model was trained on finished answers. Has it ever seen a proof that stops halfway?
- Outline:
  - MCTS: select by PUCT, expand, evaluate with the value network, back up; visit counts form an improved policy.
  - Policy target $\pi(a)\propto n(a)^{1/\tau}$: τ = 1 copies the visit shares, τ → 0 picks the most-visited move. AlphaZero samples at τ = 1 early in a game for variety and plays greedily later.
  - AlphaZero loop: self-play with search, train the policy toward visit counts and the value toward outcomes; search plus distillation is policy iteration.
  - MuZero learns the model it plans with.
  - LLMs: best-of-n and majority voting (`llm.test-time-compute`) are search without a tree. Tree search over reasoning steps needs values for partial traces, from rollouts or a process reward model; gains are clearest where answers can be checked exactly and thin elsewhere.
- Lab: `rl-gridworld` with MCTS mode. Predict first: on a maze with a dead end that looks promising to the prior, how many simulations does MCTS need before its visit counts favour the true path: 10, 100 or 1,000? Then run with increasing budgets.
- Practice (hardest first):
  1. [derivation-to-number] (O1) The PUCT example from the sequence. Scores for a, b, c and the selected action? → **a: 0.8; b: 2.1; c: 1.2; select b.**
  2. [numeric] (O3) Root visit counts [60, 30, 10]. Policy targets at τ = 1 and τ = 0.5? → **[0.6, 0.3, 0.1]; [0.783, 0.196, 0.022]** (squares 3,600, 900, 100 over 4,600).
  3. [choice] (O2) What does the AlphaZero policy network learn to imitate? → **The visit-count distribution of search from that position.** Distractors: "The move that won the game" — the game's result trains the value head, not the policy. "Human expert moves" — AlphaZero used none. "The prior it started with" — that would not improve.
  4. [free recall] (O3) Two ways to value a half-finished reasoning trace for tree search, and the main failure of each. → Rollouts scored by a verifier: compute at every node, noisy with few rollouts. A process reward model: cheap per node, but search exploits its errors.
  5. [free recall] (O4) Where does tree search over LLM reasoning steps show clear gains, and where is the evidence thin? → Clear where answers can be checked exactly (maths with a final answer, code with tests), so partial traces can be valued; thin elsewhere, where best-of-n and majority voting at equal compute are strong baselines.
- Review cards:
  - PUCT → $Q+c\,P\sqrt{N}/(1+n)$.
  - Why train the policy toward visit counts rather than the move played? → Visit counts carry search's judgement of every move; one played move carries a single label.
  - What would happen if the policy target were the prior? → The network would learn nothing search found; no improvement.
  - Valuing a partial reasoning trace → verifier-scored rollouts, or a process reward model.
- Build: none.
- Sources: Kocsis, Szepesvári 2006, "Bandit based Monte-Carlo Planning", ECML 2006. Silver et al. 2017, "Mastering the game of Go without human knowledge", Nature 550. Silver et al. 2018, "A general reinforcement learning algorithm that masters chess, shogi, and Go through self-play", Science 362. Schrittwieser et al. 2020, "Mastering Atari, Go, Chess and Shogi by Planning with a Learned Model", arXiv:1911.08265. Lightman et al. 2023, "Let's Verify Step by Step", arXiv:2305.20050.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `rl` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `rl` lessons, so there is one exam. Prerequisite tracks: `llm`, `math`, `code`, `ml`, `dl`.
  - Spine: 5 lessons; 7 items from prerequisite tracks, 17 from `rl`.
  - Elite path: 6 lessons; 7 items from prerequisite tracks, 17 from `rl`.
  - With `rl.search` started too: 7 lessons; 7 items from prerequisite tracks, 17 from `rl`.
- Objectives covered: spine objectives of `rl` (`rl.mdp` through `rl.ppo`); `rl.llm` O2–O4 for elite learners; earlier tracks: `llm.rlhf` and `llm.dpo` (what each changes), `math.expectation` (log-derivative trick), `dl.training-diagnostics` (reading a training curve), `evals.statistics` (is a held-out gain real).
- Sample items:
  1. [derivation-to-number] γ = 0.9. From s, action A pays 2 and ends; action B pays 0 and moves to s′, where the only action pays 3 and ends. Q(s, A), Q(s, B), V*(s)? → **2; 2.7; 2.7.**
  2. [find-the-bug] A PPO loop computes `old_logp` freshly from the current model at the start of every epoch instead of once when the batch was collected. Consequence? → **The ratio is 1 at the start of every epoch, so clipping never bounds the cumulative change across epochs; the trust region is gone.**
  3. [short design answer] An RLHF run's reward climbs steadily, KL to the reference reaches 40 nats, and evaluators say answers got longer and more flattering. Diagnose and give three changes in order. Rubric: names reward-model over-optimisation and sycophancy; changes: raise β or cap KL, add a length penalty or length-controlled evaluation, refresh the reward model with on-policy comparisons; names the held-out evaluation that would show improvement.

## Capstone (Phase 6)
**Brief.** Build one generative or decision-making system end to end, small enough for one GPU, and prove it works with measurements a sceptic would accept. Choose one option:
- **A. Class-conditional latent diffusion.** Train a small autoencoder and a diffusion or flow-matching transformer on a 64×64 dataset; add classifier-free guidance and a fast sampler.
- **B. A mini-VLM.** Freeze a small CLIP- or SigLIP-class encoder and a small instruction-tuned LM (≤ 1B); train a projector, then instruction-tune; evaluate against a blind baseline and a balanced presence probe.
- **C. RL with a verifier.** GRPO or PPO on a small LM for a task with exact verification (arithmetic, countdown, unit-tested functions), against SFT and best-of-n baselines.

Compute budget: ≤ 8 GPU-hours on one 24 GB GPU. Logging the budget is part of the work.

**Deliverables.**
1. A repository a stranger can run: one command reproduces the main number; unit and property tests for the core math (losses, samplers, advantages).
2. A report of at most four pages: the claim in one sentence, the baseline, the main result with confidence intervals over at least 3 seeds, one ablation, three failure cases with examples, and a compute log.
3. A five-minute recorded or written walkthrough of one decision you changed your mind about, and the evidence that changed it.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Correctness | Core math untested or wrong | Tests exist but miss a known failure (e.g. noise coefficient, ratio direction) | Unit tests plus at least one property test per core function | Also matches an independent reference implementation numerically on a fixed batch |
| Measurement | Single run, no baseline | Baseline present, no variance reported | ≥ 3 seeds with intervals; baseline is fair (same compute, tuned) | Also reports a metric chosen to catch the obvious failure (blind baseline, held-out verifier set, prompt adherence) |
| Understanding | No ablation | Ablation run but not interpreted | Ablation isolates one component with a prediction made before running it | Prediction was wrong and the report explains why |
| Engineering | Does not run from a clean clone | Runs with manual steps | One command, pinned dependencies, budget logged | Also profiled; the slowest stage is named with a measured number |
| Honesty of write-up | Claims exceed evidence | Limitations listed generically | Limitations specific to this result | Names the experiment that would most likely overturn the main claim |

**Time.** About 20 hours of learner working time, counted apart from the lesson hours.
