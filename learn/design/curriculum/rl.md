# Reinforcement learning (`rl`)
Phase: 6 · Lessons: 7 · Core hours: 15.8 · Spine hours: 11.2

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Post-training of language models is reinforcement learning: PPO with a reward model, GRPO with a verifier, best-of-n against a learned reward. Phase 4 taught what RLHF and RL with verifiable rewards change; this track teaches the machinery underneath, so a graduate can read a PPO implementation line by line, say why the advantage is detached, compute how many of a GRPO batch's groups carry no signal, and recognise reward hacking in a training log. Without it, RL code is a pile of hyperparameters copied from a blog post.

## What it leaves out, and why
- **Tabular RL beyond what PPO and RLHF need.** One lesson covers TD learning and Q-learning because critics and GAE are built from them. SARSA variants, eligibility traces in depth, Dyna, and convergence proofs are cut.
- **Continuous-control algorithms** (DDPG, TD3, SAC). Important for robotics, a specialisation of its own; the policy-gradient and actor-critic ideas they share are taught here.
- **Exploration research** (count-based bonuses, curiosity, Go-Explore). Rarely the bottleneck in LLM post-training, where the pretrained policy already explores reasonable outputs.
- **Offline RL** (CQL, IQL, decision transformers). Named in `rl.llm`, where DPO and rejection sampling are the offline methods practitioners actually use; the specialised algorithms are cut.
- **Multi-agent RL and game theory.** Specialist.
- **Inverse RL.** Reward modelling from preferences (Phase 4, `llm.rlhf`) is the form of it that matters now.

## Entry and exit
- Requires: `math.expectation`, `math.probability`, `math.gradients`, `code.numpy`, `code.pytorch`, `ml.gradient-descent`, `dl.backprop`, `llm.rlhf`, `llm.dpo`, `llm.reasoning-rl`
- Exit competences:
  - Derive the policy gradient and implement REINFORCE, GAE and PPO from scratch (§1 *Language models*: what RLHF and RL with verifiable rewards change, now at the level of the algorithm).
  - Compute PPO's clipped objective and GRPO's group advantages by hand and diagnose a run from KL, clip fraction and explained variance (§1 *Language models*; *Deep learning*: diagnose a broken run).
  - Choose between PPO, GRPO, DPO, rejection sampling and best-of-n for a reward source and budget (§1 *Language models*: when to use which).
  - Implement and train a small diffusion model, VLM or RL-tuned LM end to end in the Phase 6 capstone (§1 *Beyond text, systems*; *Career*: a capstone that proves a competence).

## Lessons

### `rl.mdp` — What an agent maximises: returns, values and the Bellman equation
- Path: spine
- Promise: Write a problem as an MDP, compute returns and values by hand, and solve a small MDP with value iteration.
- Minutes: read 20 · practice 25
- Prerequisites: `math.expectation`, `math.probability`, `code.numpy`
- Objectives:
  - O1: Compute the discounted return of a trajectory.
  - O2: Write the Bellman expectation and optimality equations for V and Q.
  - O3: Run value iteration on a gridworld and extract the greedy policy.
  - O4: Compute the effective horizon 1/(1 − γ) and predict how γ changes the optimal policy.
  - O5: Map LLM fine-tuning onto MDP terms: state, action, transition, reward.
- Hook: In RLHF the policy picks among about 100,000 tokens at each of hundreds of steps and receives one number at the end. Every algorithm in this track exists to send that number back to the right choices.
- Socratic sequence:
  1. Q: An LLM writes a 400-token answer and the reward model scores it 0.8 at the end. Which of the 400 choices earned the 0.8? → One sample cannot say; you need the expected reward from each point onward, under the policy. Wrong: "all equally" → Follow-up: token 3 was a typo the model later corrected. Should it be reinforced as much as the token that fixed the bug?
  2. Q: A robot receives reward 1 on its third step and 0 on the first two. With γ = 0.9, what is the return from the start? → 0.9² × 1 = 0.81. Why discount at all? Wrong: "no need" → Follow-up: a task that never ends pays 1 every step. What is its undiscounted return, and can you compare two such policies?
  3. Q: A chain s1 → s2 → end pays 0, then 10; γ = 0.9. V(s2)? V(s1)? Write V(s1) using V(s2). → 10; 9; V(s1) = r + γV(s2). That relation is the Bellman equation.
  4. Q: Add an action at s1: "stay", which pays 1 and returns to s1. With γ = 0.9, is staying forever better than going right? With γ = 0.5? → γ = 0.9: staying is worth 1/(1 − 0.9) = 10 > 9. γ = 0.5: staying is worth 2, going right 0.5 × 10 = 5. The discount changed the optimal policy. Wrong: "γ only scales values, the best action stays the same" → Follow-up: compute both values at both discounts.
  5. Q: Start with V = 0 everywhere and apply V(s) ← max over actions of [r + γV(s′)] to every state, again and again. Why should this settle? → Each sweep shrinks the largest error by a factor γ. The lesson then names value iteration and the contraction argument.
- Outline:
  - An MDP is (S, A, P, R, γ); the Markov property means the state holds everything relevant to the future.
  - Return $G_t=\sum_k\gamma^k r_{t+k+1}$; γ sets an effective horizon of about 1/(1 − γ) steps.
  - $V^\pi(s)$ and $Q^\pi(s,a)$ are expected returns; Bellman expectation: immediate reward plus discounted value of what follows.
  - Bellman optimality takes a max over actions; value iteration converges because the backup is a γ-contraction in the max norm.
  - For an LLM: state = prompt plus tokens so far; action = next token; transitions are deterministic; reward usually arrives only at the end; γ = 1 on a finite horizon.
  - With P unknown, as in almost every real problem, values must be learned from samples: the next lesson.
- Lab: `rl-gridworld`. Predict first: with γ = 0.9 and a cliff next to the shortest path, will value iteration's policy walk along the cliff edge when moves slip sideways 20% of the time? Then set the slip probability, step value iteration, and watch values spread from the goal.
- Practice (hardest first):
  1. [derivation-to-number] From s1, "right" pays 0 and leads to s2; from s2, "right" pays 10 and ends. From s1, "stay" pays 1 and returns to s1. With γ = 0.8, give V*(s1) and the optimal action. → Stay: 1/(1 − 0.8) = 5. Right: 0 + 0.8 × 10 = 8. **V*(s1) = 8, go right.**
  2. [numeric] Rewards [0, 0, 1] then termination, γ = 0.9. $G_0$? → **0.81.**
  3. [numeric] Effective horizon for γ = 0.99? → **100 steps.**
  4. [choice] An LLM produces a 400-token answer with reward only at the end, γ = 1. What is $Q(s_t,a_t)$ for a token in the middle? → **The expected final reward given the prefix and that token, with the policy writing the rest.** Distractors: "0, because intermediate rewards are 0" — confuses reward with value. "The final reward divided by 400" — value is not reward spread evenly. "Undefined without γ < 1" — finite episodes are fine with γ = 1.
  5. [cloze] $Q^*(s,a)=\mathbb E[\,r+\gamma\,\_\_\_\,]$ → $\max_{a'}Q^*(s',a')$.
- Review cards:
  - Bellman expectation equation for V → $V^\pi(s)=\mathbb E_\pi[r+\gamma V^\pi(s')]$.
  - Why does value iteration converge? → The optimality backup is a γ-contraction in the max norm; it has one fixed point.
  - What would happen to a "stay and collect 1 per step" policy's value if γ went from 0.9 to 0.99? → From 10 to 100.
  - LLM as an MDP → state = prompt + prefix; action = token; deterministic transitions; reward at the end.
- Build: Value iteration and greedy policy extraction on a gridworld with slip. Auto-check: values match a reference to 1e-6; property tests: with γ = 0, V equals the best immediate expected reward; adding a constant c to every reward in a continuing task adds c/(1 − γ) to every value; the greedy policy is unchanged by that shift. (~60 min)
- Sources: Sutton, Barto 2018, *Reinforcement Learning: An Introduction*, 2nd ed., MIT Press, chapters 3–4. Bellman 1957, *Dynamic Programming*, Princeton University Press.

### `rl.td` — Learning values from experience: TD, Q-learning and the deadly triad
- Path: spine
- Promise: Compute TD updates, implement Q-learning, and predict when bootstrapping with function approximation diverges.
- Minutes: read 20 · practice 25
- Prerequisites: `rl.mdp`, `ml.gradient-descent`
- Objectives:
  - O1: Compute a TD(0) error and update.
  - O2: Compare Monte Carlo and TD targets on bias and variance.
  - O3: Implement tabular Q-learning with ε-greedy exploration and correct terminal handling.
  - O4: Explain DQN's replay buffer and target network as fixes for correlated samples and a moving target.
  - O5: Explain why the max in Q-learning overestimates, and name the deadly triad.
- Hook: Monte Carlo learns nothing about a 10,000-step episode until it ends; TD learns from every step by trusting its own estimate of what comes next.
- Socratic sequence:
  1. Q: You estimate V(s₀) by averaging full returns. Episodes last 10,000 steps. When can you make the first update to V(s₀)? → After 10,000 steps.
  2. Q: You are in s with V(s) = 2.5, receive r = 1, and land in s′ with V(s′) = 2; γ = 0.9. What does this single transition suggest V(s) should be? Update with α = 0.1. → Target 1 + 1.8 = 2.8; error 0.3; V(s) = 2.53.
  3. Q: If V(s′) is wrong, is that target biased? Which has higher variance: a sum of 10,000 random rewards, or one reward plus an estimate? → Yes, biased; the long sum has the higher variance. That trade is TD versus Monte Carlo.
  4. Q: Two actions both have true value 0. Your estimates of each are 0 ± 1 with equal probability, independently. What is the expected value of the max of the two estimates? → 0.5. Wrong: "0, the noise averages out" → Follow-up: list the four equally likely outcomes and the max in each.
  5. Q: Predict: a linear Q-function trained off-policy with bootstrapped targets on a two-state example: features $x = 1$ and $x = 2$, so the estimates are $w$ and $2w$; reward 0; $\gamma = 0.99$; updates are only ever made on the transition from the first state to the second, each moving $w$ toward $\gamma \cdot 2w$. Do the weights converge or grow without bound? → They grow: each update multiplies $w$ by $1 + \alpha(2\gamma - 1) > 1$. The lesson then names the deadly triad.
- Outline:
  - TD error $\delta=r+\gamma V(s')-V(s)$; TD(0) moves V(s) a step toward the bootstrapped target.
  - Monte Carlo: unbiased, high variance, waits for the end. TD: biased by its own estimates, low variance, learns online. n-step returns sit in between and lead directly to GAE.
  - Q-learning bootstraps from $\max_{a'}Q(s',a')$, so it learns the greedy policy's values from any behaviour: off-policy.
  - DQN: a replay buffer breaks correlation between consecutive samples; a target network holds the regression target still for many steps.
  - The max over noisy estimates is biased upward; Double DQN separates selecting the action from evaluating it.
  - Deadly triad: function approximation + bootstrapping + off-policy data can diverge. PPO's critic is a TD-trained value head, so the triad's symptoms show up in LLM RL too.
- Lab: `rl-gridworld` in Q-learning mode. Predict first: with ε = 0 (pure greedy) from all-zero Q-values, will the agent find a goal that is 10 steps away? Then run with ε = 0 and ε = 0.1 and compare visit counts.
- Practice (hardest first):
  1. [derivation-to-number] Q(s, a) = 4, r = −1, $\max_{a'}Q(s',a')$ = 6, γ = 0.5, α = 0.5. New Q(s, a)? → Target −1 + 3 = 2; 4 + 0.5 × (2 − 4) = **3.**
  2. [numeric] V(s) = 2.5, r = 1, V(s′) = 2, γ = 0.9, α = 0.1. TD error and new V(s)? → **0.3; 2.53.**
  3. [find-the-bug] Pick the line.
     ```
     1 a = epsilon_greedy(Q[s], eps)
     2 s2, r, done = env.step(a)
     3 target = r + gamma * Q[s2].max()
     4 Q[s, a] += alpha * (target - Q[s, a])
     5 s = s2
     ```
     → **Line 3**: at a terminal transition there is no next state to bootstrap from; use `r + gamma * (1 - done) * Q[s2].max()`. Distractors: line 1, "should be greedy" — then the agent never explores. Line 4, "should update Q[s2, a]" — the visited pair is (s, a).
  4. [multi-select] Which configurations make up the deadly triad? → **Function approximation ✓, bootstrapping ✓, off-policy data ✓.** Distractors: "Exploration with ε-greedy" — exploration is not part of it. "Discounting" — every method discounts. "Large learning rate" — can destabilise anything, but is not the triad.
  5. [free recall] Two stabilisers in DQN and what each fixes. → Replay buffer: correlated consecutive samples. Target network: a regression target that moves with every update.
- Review cards:
  - TD error → $r+\gamma V(s')-V(s)$.
  - MC vs TD → unbiased and high variance vs biased and low variance.
  - Why does Q-learning overestimate? → The max of noisy estimates is biased upward.
  - What would happen if you bootstrapped through terminal states? → Values leak across episode boundaries and are wrong near the goal.
- Build: Tabular Q-learning on a gridworld with slip. Auto-check: over 5 seeds, the greedy policy matches value iteration's optimal policy on at least 95% of states after N episodes; a unit test feeds a terminal transition and checks no bootstrapping occurs. (~60 min)
- Sources: Sutton 1988, "Learning to Predict by the Methods of Temporal Differences", Machine Learning 3. Watkins, Dayan 1992, "Q-learning", Machine Learning 8. Mnih et al. 2015, "Human-level control through deep reinforcement learning", Nature 518. van Hasselt, Guez, Silver 2015, "Deep Reinforcement Learning with Double Q-learning", arXiv:1509.06461. Sutton, Barto 2018, chapters 6 and 11.

### `rl.policy-gradient` — The policy gradient: raise the log-probability of what worked
- Path: spine
- Promise: Derive REINFORCE with the log-derivative trick, compute a policy-gradient step by hand, and cut its variance with a baseline.
- Minutes: read 22 · practice 25
- Prerequisites: `rl.mdp`, `math.gradients`, `math.expectation`, `dl.backprop`
- Objectives:
  - O1: Derive $\nabla_\theta J=\mathbb E\big[\sum_t\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,G_t\big]$ with the log-derivative trick.
  - O2: Compute $\nabla\log\pi$ for a softmax policy and one REINFORCE update by hand.
  - O3: Prove that a state-dependent baseline leaves the gradient unbiased.
  - O4: Explain reward-to-go and why it reduces variance.
  - O5: Implement REINFORCE, including the token-level loss used in LLM RL code with correct position shifting and masking.
- Hook: You cannot backpropagate through "the unit tests passed". The policy gradient goes around the black box: raise the log-probability of sampled actions in proportion to how good the outcome was.
- Socratic sequence:
  1. Q: The reward is "did the generated code pass the unit tests": 0 or 1. What is the derivative of that reward with respect to a token the model sampled? → It does not exist; the reward is a black box over discrete choices. Wrong: "backprop through the reward model" → Follow-up: here the reward is a test runner. Which function would you differentiate?
  2. Q: What you can change is the probability of the actions you took. A 3-armed bandit's policy is (0.5, 0.3, 0.2); you pulled arm 0 and got reward 2. Which way should each logit move? → Arm 0's up relative to the others.
  3. Q: For discrete x, show that $\nabla_\theta\sum_x p_\theta(x)f(x)=\sum_x p_\theta(x)f(x)\nabla_\theta\log p_\theta(x)$. → Use $\nabla p=p\,\nabla\log p$. This is an expectation you can estimate from samples.
  4. Q: All rewards in a bandit fall between 10 and 12. With the plain estimator, what does every update do to the logit of whichever arm was sampled, including the worst one? → Pushes it up. Subtract 11 from every reward: what changes? → Arms below average are now pushed down. Does subtracting a constant change the expected gradient? → No. Wrong: "yes, it changes the objective" → Follow-up: compute $\sum_a\pi(a)\nabla\log\pi(a)\cdot b$. What is $\nabla\sum_a\pi(a)$?
  5. Q: In one trajectory, can the action at step 5 affect the reward at step 2? → No. So what can you drop from the weight on step 5's log-probability? → The rewards before step 5: reward-to-go. The lesson then writes REINFORCE with a baseline.
- Outline:
  - $\nabla\mathbb E[f]=\mathbb E[f\,\nabla\log p]$; the environment's dynamics drop out of $\nabla\log p(\tau)$ because they do not depend on θ.
  - Softmax policy: $\nabla_\text{logits}\log\pi(a)=\mathrm{onehot}(a)-\pi$.
  - Baseline: $\mathbb E_a[\nabla\log\pi(a\mid s)\,b(s)]=0$; with $b=V(s)$ the weight becomes the advantage.
  - Reward-to-go removes rewards an action could not have caused.
  - In code the surrogate loss is $-\sum_t\log\pi(a_t\mid s_t)\,\hat A_t$ with $\hat A$ detached: weighted maximum likelihood on your own samples.
  - The samples must come from the current policy; reusing a batch needs importance ratios, which is where PPO starts.
- Lab: `policy-gradient` with the baseline control. Predict first: over 20 seeds, will the spread of gradient estimates for arm 0's logit shrink, grow or stay the same when you subtract the mean reward? Then switch the baseline between none and batch mean and compare the spread across seeds.
- Practice (hardest first):
  1. [derivation-to-number] Softmax policy (0.5, 0.3, 0.2), sampled action 0, return G = 2, baseline b = 1.5. Gradient of $\log\pi(a)\,(G-b)$ with respect to the logits? → 0.5 × (1 − 0.5, −0.3, −0.2) = **(0.25, −0.15, −0.10).**
  2. [multi-select] Which baselines keep the policy gradient unbiased? → **A constant ✓; $V^\pi(s_t)$ ✓; any learned function of $s_t$ alone ✓.** Distractors: "$Q(s_t,a_t)$" — it depends on the action, so the zero-mean argument fails. "The return of the same trajectory" — depends on the action taken and cancels the signal.
  3. [find-the-bug] Pick the line. `ids` holds prompt + answer tokens, shape (B, T).
     ```
     1 logits = model(ids)
     2 logp = logits.log_softmax(-1)
     3 tok_logp = logp.gather(-1, ids[..., None]).squeeze(-1)
     4 tok_logp = tok_logp * answer_mask          # zero out prompt positions
     5 adv = (reward - baseline).detach()
     6 loss = -(tok_logp.sum(-1) * adv).mean()
     ```
     → **Line 3**: the logits at position t predict token t + 1; gather `logp[:, :-1]` with `ids[:, 1:]` and shift the mask to match. Distractors: line 5, "detach is wrong" — advantages are constants in the surrogate. Line 4, "prompt tokens should be trained too" — the prompt is not the policy's action. Line 6, "the sign is wrong" — minimising the negative objective is gradient ascent.
  4. [free recall] Prove in one line that a state-dependent baseline adds no bias. → $\sum_a\pi(a\mid s)\nabla\log\pi(a\mid s)\,b(s)=b(s)\nabla\sum_a\pi(a\mid s)=b(s)\nabla 1=0$.
- Review cards:
  - Log-derivative trick → $\nabla\mathbb E_p[f]=\mathbb E_p[f\,\nabla\log p]$.
  - Softmax log-probability gradient → onehot(a) − π.
  - What would happen if every reward were positive and you used no baseline? → Every sampled action is pushed up; only the relative size of pushes carries signal, so variance is high.
  - Why must the advantage be detached in the surrogate loss? → It is a weight, not a function of θ; gradients through it would train the baseline in the policy's direction.
- Build: REINFORCE with a learned baseline on a 10-armed bandit and a short-horizon control task. Auto-check: on a 3-armed bandit the learner's estimator matches the exact gradient within 5% after 10⁵ samples; with versus without baseline, the measured variance of the estimate is lower with it; return above threshold on the control task over 5 seeds. (~90 min)
- Sources: Williams 1992, "Simple statistical gradient-following algorithms for connectionist reinforcement learning", Machine Learning 8. Sutton, McAllester, Singh, Mansour 2000, "Policy Gradient Methods for Reinforcement Learning with Function Approximation", NeurIPS 12. Sutton, Barto 2018, chapter 13.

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
  1. Q: REINFORCE on an LLM gives all 400 tokens of one answer the same weight, final reward minus baseline. What information is missing? → Which tokens changed the expected outcome.
  2. Q: A critic estimates the expected final reward from each prefix. It reads 0.3 before token 120 and 0.7 after it; r = 0 and γ = 1 at that step. One-step advantage estimate for token 120? → δ = 0 + 0.7 − 0.3 = 0.4.
  3. Q: If the critic is exact, is δ an unbiased advantage estimate? If the critic outputs noise? → Yes; no, biased by the critic's error.
  4. Q: Compromise: sum future TD errors with weights $(\gamma\lambda)^l$. With δ = [1.0, 0.5, −0.2], episode ending after the third, and γλ = 0.9, what is Â₀? → 1 + 0.9 × 0.32 = 1.288 (Â₂ = −0.2, Â₁ = 0.32). What does λ = 1, γ = 1 give? → The sum of δs, which telescopes to return-to-go minus V(s₀). Wrong: "λ = 1 means trusting the critic fully" → Follow-up: write δ₀ + δ₁ + δ₂ out in terms of r and V. Which V terms survive?
  5. Q: Predict: a critic that outputs the same constant for every state has what explained variance? → 0. The lesson then defines the diagnostic.
- Outline:
  - Advantage $A=Q-V$; $\delta_t$ is a one-step estimate of it.
  - n-step estimates trade bias for variance; GAE averages all of them: $\hat A_t=\sum_l(\gamma\lambda)^l\delta_{t+l}$.
  - Recursion: $\hat A_t=\delta_t+\gamma\lambda(1-d_t)\hat A_{t+1}$; value targets $\hat A_t+V(s_t)$.
  - Explained variance $1-\mathrm{Var}(G-V)/\mathrm{Var}(G)$: ≤ 0 means the critic is no better than a constant.
  - Normalising advantages per batch keeps step sizes stable.
  - In LLM PPO the critic is a value head, often initialised from the reward model; critic-free methods (GRPO) replace it with a group baseline (`rl.llm`).
- Lab: `rl-gridworld` with a GAE λ slider. Predict first: as λ moves from 0 to 1, does the advantage heat-map along one trajectory get smoother or noisier, and does the spread of policy-gradient estimates across seeds grow or shrink? Then drag the slider.
- Practice (hardest first):
  1. [derivation-to-number] δ = [1.0, 0.5, −0.2], episode ends after t = 2, γλ = 0.9. Â₀, Â₁, Â₂? → **Â₂ = −0.2; Â₁ = 0.32; Â₀ = 1.288.**
  2. [find-the-bug] Pick the line.
     ```
     1 adv = 0
     2 for t in reversed(range(T)):
     3     next_v = values[t + 1] if t + 1 < T else last_value
     4     delta = rewards[t] + gamma * next_v * (1 - dones[t]) - values[t]
     5     adv = delta + gamma * lam * adv
     6     advantages[t] = adv
     ```
     → **Line 5**: missing `(1 - dones[t])`, so advantages leak across episode boundaries. Distractors: line 2, "should iterate forward" — the recursion needs future values. Line 4, "the done mask is wrong here" — it stops bootstrapping past a terminal state.
  3. [numeric] Var(returns) = 4, Var(returns − V) = 3. Explained variance? → **0.25.**
  4. [choice] What does λ = 1 give? → **Monte Carlo return minus V: unbiased, high variance.** Distractors: "Pure TD(0)" — that is λ = 0. "Zero variance" — Monte Carlo has the highest. "Unbiased only if V is exact" — at λ = 1 the V terms telescope away except the baseline, which adds no bias.
  5. [free recall] What does explained variance ≤ 0 tell you? → The critic predicts returns no better than a constant; its advantages are noise.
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
  1. Q: You collect a batch with $\pi_\text{old}$, take one gradient step, and want a second step on the same batch. The gradient formula assumed samples from the current policy. Whose samples are these now? → $\pi_\text{old}$'s. What corrects for that? → Weight each term by $r=\pi_\theta(a\mid s)/\pi_\text{old}(a\mid s)$.
  2. Q: An action had probability 0.25 under $\pi_\text{old}$ and 0.35 now. Ratio? → 1.4.
  3. Q: The surrogate $r\hat A$ keeps rising as r grows for $\hat A>0$. Running 10 epochs on one batch, what stops r reaching 10? → Nothing in the surrogate. Wrong: "the learning rate" → Follow-up: a small step per epoch, many epochs, many minibatches. Does anything in the objective push back?
  4. Q: PPO uses $\min(r\hat A,\ \mathrm{clip}(r,0.8,1.2)\hat A)$. For ($\hat A$ = +2, r = 1.5): value and gradient? (+2, 0.5)? (−1, 1.5)? → 2.4, zero gradient; 1.0, gradient pushes r up; −1.5, gradient pushes r down. Why take the min? → It removes the incentive to move further in the advantageous direction and never hides a loss.
  5. Q: RLHF also subtracts β·KL(π ‖ π_ref) from the reward. Is that the same constraint as the clip? → No. The clip bounds each update's step from $\pi_\text{old}$; the KL penalty bounds total drift from the SFT model across the whole run.
- Outline:
  - Ratio $r=\pi_\theta/\pi_\text{old}$; at θ = θ_old the surrogate $\mathbb E[r\hat A]$ has the policy gradient as its gradient.
  - Reusing data for K epochs makes the surrogate trustworthy only near $\pi_\text{old}$: TRPO enforces a KL constraint with second-order steps; PPO clips the ratio.
  - Four cases (sign of $\hat A$ × r inside or outside [1 − ε, 1 + ε]): the gradient is zero only when r has already moved past the boundary in the direction the advantage favours.
  - Practice: advantage normalisation, value loss (clipping it is contested), entropy bonus, gradient clipping, early stopping on approximate KL. Engstrom et al. and Andrychowicz et al. show these details move results as much as the headline algorithm.
  - In RLHF: per-update trust region (clip) and run-level leash (KL to reference) are separate knobs.
- Lab: `policy-gradient` with its PPO clip controls. Predict first: for $\hat A>0$, sketch the clipped objective as a function of r from 0 to 2 and mark where its gradient is zero; then do the same for $\hat A<0$. Check the sketch against the lesson's figure, then set ε = 0.2, run several epochs per batch with clipping on and off, and compare how far one batch moves the policy.
- Practice (hardest first):
  1. [derivation-to-number] ε = 0.2. For each (r, Â), give the objective and whether its gradient with respect to θ is zero: (1.5, +2), (0.5, +2), (0.5, −1), (1.5, −1). → **(2.4, zero); (1.0, non-zero); (−0.8, zero); (−1.5, non-zero).**
  2. [find-the-bug] Pick the line.
     ```
     1 ratio = torch.exp(new_logp - old_logp)
     2 s1 = ratio * adv
     3 s2 = torch.clamp(ratio, 1 - eps, 1 + eps) * adv
     4 policy_loss = -torch.max(s1, s2).mean()
     5 value_loss = ((values - returns) ** 2).mean()
     6 loss = policy_loss + 0.5 * value_loss - 0.01 * entropy
     ```
     → **Line 4**: must be `torch.min`; the max is optimistic and removes the trust region. Distractors: line 1, "use a ratio of probabilities" — exp of the log difference is that ratio. Line 6, "entropy sign" — subtracting entropy from the loss maximises it, as intended. Line 3, "clamp the advantage" — PPO clips the ratio.
  3. [numeric] Old probability 0.25, new 0.35. Ratio, and is the term clipped for Â > 0 with ε = 0.2? → **1.4; yes.**
  4. [choice] From the first epoch, clip fraction is 0.45 and approximate KL is 0.08 per update. Most likely cause and fix? → **Steps are too large: lower the learning rate or the number of epochs, or stop early on KL.** Distractors: "Raise ε" — hides the symptom by widening the region. "The critic underfits" — affects advantage quality, not how far the ratio moves. "Entropy bonus too high" — raises entropy; it does not by itself drive large per-update KL.
  5. [free recall] Name the two KL-type constraints in RLHF with PPO and what each bounds. → Clip (or a per-update KL): step size from $\pi_\text{old}$. KL penalty to $\pi_\text{ref}$: total drift from the SFT model.
- Review cards:
  - PPO-clip objective → $\min(r\hat A,\ \mathrm{clip}(r,1-\epsilon,1+\epsilon)\hat A)$.
  - When is the clipped term's gradient zero? → When r is already past the boundary in the direction the advantage favours.
  - What would happen if you used max instead of min? → The objective becomes optimistic and the ratio can run away within a batch.
  - High clip fraction and approximate KL from epoch one → steps too large.
  - Clip vs KL-to-reference → per-update step vs total drift.
- Build: PPO on a classic control task in under 300 lines. Auto-check: unit tests on the four (r, Â) cases; return above threshold across 5 seeds within a CPU budget; logged approximate KL, clip fraction and explained variance match the grader's computation on a fixed batch. (~180 min)
- Sources: Schulman et al. 2015, "Trust Region Policy Optimization", arXiv:1502.05477. Schulman et al. 2017, "Proximal Policy Optimization Algorithms", arXiv:1707.06347. Engstrom et al. 2020, "Implementation Matters in Deep Policy Gradients: A Case Study on PPO and TRPO", arXiv:2005.12729. Andrychowicz et al. 2020, "What Matters In On-Policy Reinforcement Learning? A Large-Scale Empirical Study", arXiv:2006.05990.

### `rl.llm` — RL on language models: the KL leash, group baselines and reward hacking
- Path: elite
- Promise: Implement GRPO on a verifiable task, compute group advantages and the share of groups that carry no signal, and recognise reward hacking in a training log.
- Minutes: read 25 · practice 30
- Prerequisites: `rl.ppo`, `llm.rlhf`, `llm.dpo`, `llm.reasoning-rl`
- Objectives:
  - O1: Write the KL-regularised RLHF objective, its closed-form optimum, and its per-token reward form.
  - O2: Compute GRPO group-normalised advantages and the fraction of groups with zero signal for a given pass rate and group size.
  - O3: Compute the KL of best-of-n sampling and use best-of-n as a baseline for RL.
  - O4: Identify reward hacking (length, format, verifier exploits) from reward versus held-out metrics and samples.
  - O5: Choose among PPO, GRPO, DPO, rejection-sampling fine-tuning and best-of-n for a reward source and compute budget.
- Hook: GRPO with 8 samples per prompt on problems the model already solves 90% of the time: 43% of groups come back all correct, every advantage in them is zero, and that compute buys nothing.
- Socratic sequence:
  1. Q: The objective is $\mathbb E[r]-\beta\,\mathrm{KL}(\pi\|\pi_\text{ref})$. As β → 0, what does the optimal policy do? As β → ∞? → Exploits the reward model without limit; stays at $\pi_\text{ref}$.
  2. Q: The optimum is $\pi^*\propto\pi_\text{ref}\exp(r/\beta)$. Two answers, each with reference probability 0.5, rewards 1 and 0, β = 1. Probabilities under π*? → e/(e + 1) ≈ 0.731 and 0.269. Wrong: "1 and 0, pick the better answer" → Follow-up: what does the KL term cost if π puts all its mass on one answer?
  3. Q: You sample 4 answers to one prompt; a verifier gives [1, 0, 0, 1]. You have no critic. What baseline can you compute from the group itself? → The group mean, 0.5. Normalised by the group's standard deviation (0.5), the advantages are? → [1, −1, −1, 1].
  4. Q: All 8 answers in a group are correct. Advantages? → All zero. With a 0.9 pass rate and groups of 8, what fraction of groups look like this? → 0.9⁸ + 0.1⁸ ≈ 0.43. Wrong: "about 10%" → Follow-up: compute 0.9⁸.
  5. Q: Over training, the verifier's reward goes from 0.55 to 0.92, a held-out test set's pass@1 goes from 0.52 to 0.49, and mean answer length triples. What do you look at first? → Samples, to find how the reward is being earned without solving the task. The lesson then names reward hacking and its usual forms.
- Outline:
  - Objective and optimum: $\max\mathbb E[r]-\beta\,\mathrm{KL}$; $\pi^*\propto\pi_\text{ref}e^{r/\beta}$, the identity DPO starts from.
  - Token-level form: sequence reward at the end, per-token KL penalty; credit assignment by a critic (PPO) or a group baseline (GRPO).
  - GRPO: G samples per prompt, $\hat A_i=(r_i-\bar r)/\mathrm{std}(r)$, no value network, one fewer model in memory. Whether to normalise by the standard deviation and how to normalise by length are debated, because both introduce biases; the lesson presents the arguments, not a verdict.
  - Zero-signal groups: probability $p^G+(1-p)^G$; filter by difficulty or build a curriculum.
  - Best-of-n has $\mathrm{KL}=\log n-(n-1)/n$ and is a strong baseline at small KL.
  - Over-optimisation: as KL from the start grows, gold reward rises then falls (Gao et al.); verifiers get exploited through formatting, special-casing tests, or length. Monitor held-out evals, samples and length.
  - Systems reality: generating rollouts dominates wall-clock; asynchronous generation makes data slightly off-policy, corrected with importance ratios.
- Lab: Worked prediction. Predict first: sketch the fraction of zero-signal groups against pass rate p ∈ [0, 1] for G = 4, 8 and 16. Reveal: U-shaped curves that rise faster at the ends for small G (at p = 0.9: 0.66, 0.43, 0.19).
- Practice (hardest first):
  1. [derivation-to-number] Pass rate 0.9, G = 8. Fraction of groups with zero signal? → 0.9⁸ + 0.1⁸ ≈ **0.430** (tolerance ±0.005).
  2. [numeric] KL of best-of-16 from the base policy, in nats? → ln 16 − 15/16 = **1.835** (tolerance ±0.01).
  3. [derivation-to-number] Group rewards [1, 0, 0, 1]: GRPO advantages with population standard deviation? Group [1, 1, 1, 1]? → **[1, −1, −1, 1]; all 0** (implementations add a small ε to the denominator).
  4. [choice] Verifier reward 0.55 → 0.92; held-out pass@1 0.52 → 0.49; mean length ×3. Most likely? → **Reward hacking: the policy found a way to satisfy the verifier without solving the tasks.** Distractors: "Underfitting" — training reward is rising. "The held-out set is harder" — that would not make it fall below its own starting value. "β too high" — a high β holds the policy near the reference and limits both curves.
  5. [short design answer] You have a reward model from 50k preference pairs and a unit-test verifier for code tasks, one 8-GPU node for two weeks. Plan post-training. Rubric: verifiable code tasks get RL against the verifier (GRPO or PPO) with held-out tests the policy never trains on; preference-only domains get DPO or PPO against the reward model with a KL budget; best-of-n as the baseline for each; a hacking monitor (length, samples, held-out evals); a rollout-throughput estimate showing the plan fits the budget.
- Review cards:
  - Optimal KL-regularised policy → $\pi^*\propto\pi_\text{ref}\exp(r/\beta)$.
  - GRPO advantage → $(r_i-\bar r)/\mathrm{std}(r)$ within the group.
  - What would happen to GRPO's learning signal if every prompt were already solved 99% of the time? → Most groups would be all-correct with zero advantages; almost no gradient.
  - Best-of-n KL → $\log n-(n-1)/n$.
  - Sign of reward hacking → training reward up, held-out metric flat or down, odd samples or lengths.
- Build: GRPO on a small language model (≤ 0.5B parameters) for arithmetic with an exact-match verifier, one GPU, ≤ 4 hours. Auto-check: property tests of the advantage function (zero-mean per group, zero for constant groups, invariant to adding a constant to all rewards); unit test of the KL estimator against an exact KL on a toy distribution; held-out accuracy improves over the SFT starting point across 3 seeds with a confidence interval that excludes zero. (~180 min)
- Sources: Ziegler et al. 2019, "Fine-Tuning Language Models from Human Preferences", arXiv:1909.08593. Stiennon et al. 2020, "Learning to summarize from human feedback", arXiv:2009.01325. Ouyang et al. 2022, "Training language models to follow instructions with human feedback", arXiv:2203.02155. Gao, Schulman, Hilton 2022, "Scaling Laws for Reward Model Overoptimization", arXiv:2210.10760. Rafailov et al. 2023, "Direct Preference Optimization", arXiv:2305.18290. Shao et al. 2024, "DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models", arXiv:2402.03300. DeepSeek-AI 2025, "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning", arXiv:2501.12948.

### `rl.search` — Planning with a model: MCTS and the AlphaZero loop
- Path: elective
- Promise: Run PUCT selection by hand, explain how search improves a policy and how the network distils it, and connect this to test-time search with verifiers.
- Minutes: read 20 · practice 20
- Prerequisites: `rl.td`, `rl.policy-gradient`
- Objectives:
  - O1: Compute PUCT scores and select the next action to simulate.
  - O2: Explain search as policy improvement and training as distillation of the search distribution.
  - O3: Compute pass@n with a perfect verifier and predict what changes when the verifier is a learned reward model.
  - O4: Say where evidence for tree search over LLM reasoning steps is strong and where it is thin.
- Hook: AlphaGo Zero's network alone rated about 3,000 Elo; with tree search on top, above 5,000 (Silver et al. 2017).
- Socratic sequence:
  1. Q: A network proposes moves; search tries 1,600 simulated futures before choosing. The search player is much stronger. What target should you train the network's policy on? → The search's visit distribution; the network learns to predict what search would have chosen.
  2. Q: PUCT score $Q+c\,P\sqrt{N}/(1+n)$ with c = 1.5, parent visits N = 16. Action a: Q = 0.5, P = 0.2, n = 3. Action b: Q = 0.3, P = 0.6, n = 1. Action c: Q = 0, P = 0.2, n = 0. Which is simulated next? → b (2.1, versus 0.8 and 1.2). Wrong: "a, it has the highest Q" → Follow-up: compute the exploration term for b. What happens to it as b's visit count grows?
  3. Q: Sampling 8 answers and keeping one a perfect verifier accepts is also search. With a 0.2 pass rate, what is the chance at least one passes? → 1 − 0.8⁸ ≈ 0.83.
  4. Q: Replace the perfect verifier with a learned reward model and raise n from 8 to 1,000. Does the chosen answer keep getting better? → Not necessarily; the selection exploits the reward model's errors (over-optimisation). Wrong: "more samples always help" → Follow-up: at n = 1,000, which answers have the highest learned reward: the best answers, or the ones the reward model overrates most?
- Outline:
  - MCTS: select by PUCT, expand, evaluate with the value network, back up; visit counts form an improved policy.
  - AlphaZero loop: self-play with search, train policy toward visit counts and value toward outcomes; search plus distillation is policy iteration.
  - MuZero learns the model it plans with.
  - LLMs: best-of-n, majority voting and tree search over reasoning steps are test-time search; gains depend on verifier quality and are largest where answers can be checked exactly.
- Lab: `rl-gridworld` with MCTS mode. Predict first: on a maze with a dead-end that looks promising to the prior, how many simulations does MCTS need before its visit counts favour the true path: 10, 100 or 1,000? Then run with increasing budgets.
- Practice (hardest first):
  1. [derivation-to-number] The PUCT example from the sequence. Scores for a, b, c and the selected action? → **a: 0.8; b: 2.1; c: 1.2; select b.**
  2. [numeric] Pass rate 0.2, n = 8, perfect verifier. P(at least one correct)? → 1 − 0.8⁸ = **0.832** (tolerance ±0.005).
  3. [choice] What does the AlphaZero policy network learn to imitate? → **The visit-count distribution of search from that position.** Distractors: "The move that won the game" — that trains the value head's outcome target, not the policy. "Human expert moves" — AlphaZero used none. "The prior it started with" — that would not improve.
  4. [free recall] Why can best-of-n with a learned reward model get worse as n grows? → Selection seeks out the reward model's errors; past some n, the chosen answers are the ones it overrates most.
- Review cards:
  - PUCT → $Q+c\,P\sqrt{N}/(1+n)$.
  - What does search give the network to learn from? → An improved policy (visit counts) and outcome targets for value.
  - What would happen to pass@n with a perfect verifier as n grows? → It rises toward 1 for any p > 0.
  - Search with a learned verifier → limited by over-optimisation of the verifier.
- Build: none.
- Sources: Kocsis, Szepesvári 2006, "Bandit based Monte-Carlo Planning", ECML 2006. Silver et al. 2017, "Mastering the game of Go without human knowledge", Nature 550. Silver et al. 2018, "A general reinforcement learning algorithm that masters chess, shogi, and Go through self-play", Science 362. Schrittwieser et al. 2020, "Mastering Atari, Go, Chess and Shogi by Planning with a Learned Model", arXiv:1911.08265.

## Boss exam
- Format: 50 minutes, 14 items, no notes. At least 10 non-recognition items. Pass: 75% overall and at least half of each objective group.
- Objectives covered: spine objectives of `rl` (`rl.mdp` through `rl.ppo`); `rl.llm` O2–O3 for elite learners; earlier tracks: `llm.rlhf` and `llm.dpo` (what each changes), `math.expectation` (log-derivative trick), `dl.training-diagnostics` (reading a training curve), `evals.statistics` (is a held-out gain real).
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

**Rubric** (each criterion scored 1–4; pass = no criterion below 2 and a total of at least 14 of 20):

| Criterion | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Correctness | Core math untested or wrong | Tests exist but miss a known failure (e.g. noise coefficient, ratio direction) | Unit tests plus at least one property test per core function | Also matches an independent reference implementation numerically on a fixed batch |
| Measurement | Single run, no baseline | Baseline present, no variance reported | ≥ 3 seeds with intervals; baseline is fair (same compute, tuned) | Also reports a metric chosen to catch the obvious failure (blind baseline, held-out verifier set, prompt adherence) |
| Understanding | No ablation | Ablation run but not interpreted | Ablation isolates one component with a prediction made before running it | Prediction was wrong and the report explains why |
| Engineering | Does not run from a clean clone | Runs with manual steps | One command, pinned dependencies, budget logged | Also profiled; the slowest stage is named with a measured number |
| Honesty of write-up | Claims exceed evidence | Limitations listed generically | Limitations specific to this result | Names the experiment that would most likely overturn the main claim |
