# Generative models (`gen`)
Phase: 6 · Lessons: 7 · Core hours: 13.0 · Spine hours: 10.4

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Production image, video and audio generators are diffusion or flow-matching models trained in a compressed latent space and steered with classifier-free guidance. An engineer who cannot write the training objective cannot tell a schedule bug from a data bug, cannot choose a sampler or a step count, and cannot say why a model ignores the prompt at guidance 1 and oversaturates at 15. The track goes from the likelihood question every generative model answers, through the VAE, to diffusion and flow matching implemented from scratch on data small enough to train on a laptop.

## What it leaves out, and why
- **GANs in depth.** One elective lesson covers the minimax objective, the optimal discriminator, mode collapse and where adversarial losses survive (codec and autoencoder decoders, few-step distillation). StyleGAN internals, progressive growing and the stabilisation-trick zoo are cut: few new generators are built on them.
- **Normalizing-flow architectures** (RealNVP, Glow). The change-of-variables formula is taught in `gen.objectives` because later lessons need it; coupling-layer designs are cut because the family lost to diffusion on quality per unit of compute.
- **Energy-based models and Boltzmann machines.** Historical. Score matching, the part that survived, is in `gen.flow-matching`.
- **Pixel-level autoregressive image models** (PixelCNN). One row of the comparison in `gen.objectives`; the idea lives on as tokenised images in `mm.native`.
- **Video- and 3D-specific architectures.** The mechanism (latent diffusion over spacetime patches) is in `gen.latent-diffusion`; product details change faster than a course can follow.
- **Discrete diffusion for text.** Masked diffusion language models have reached 8B parameters and roughly match an autoregressive model of the same size on some benchmarks (LLaDA, Nie et al. 2025, arXiv:2502.09992), but there is no settled default as of late 2026; named as open, not taught.

## Entry and exit
- Requires: `math.probability`, `math.expectation`, `math.mle`, `math.entropy`, `math.kl`, `math.gradients`, `code.pytorch`, `dl.mlp`, `dl.backprop`, `dl.optimizers`, `tf.attention`, `tf.transformer-block`, `tf.sampling`, `llm.scaling-laws`
- Exit competences:
  - Explain diffusion as learned denoising and implement a toy one: DDPM training and ancestral sampling on 2D data (§1 *Beyond text, systems*).
  - Derive the ELBO and implement a VAE with the reparameterisation trick (§1 *Beyond text, systems*; reuses *Foundations*: KL as extra bits, cross-entropy from maximum likelihood).
  - Choose a sampler, step count and guidance scale and predict the effect on cost, fidelity and diversity (§1 *Beyond text, systems*).
  - Estimate token count and compute for a latent diffusion transformer from image size, autoencoder downsampling and patch size (§1 *Language models*: compute estimation, applied to a new model family).

## Lessons

### `gen.objectives` — Every generative model is a bet on how to compute p(x)
- Path: spine
- Promise: Given any generative model, say whether it gives an exact likelihood, a bound, or none, and what that choice costs at sampling time.
- Minutes: read 18 · practice 20
- Prerequisites: `math.mle`, `math.kl`, `math.entropy`, `tf.sampling`
- Objectives:
  - O1: Classify autoregressive, latent-variable, flow, GAN and diffusion models by likelihood (exact, bound, implicit) and by sequential network calls per sample.
  - O2: Compute bits per dimension from a negative log-likelihood in nats.
  - O3: Apply the change-of-variables formula to transform a 1D density.
  - O4: Show that maximum likelihood minimises $\mathrm{KL}(p_\text{data}\,\|\,p_\theta)$ and predict its mode-covering behaviour on multimodal data.
- Hook: A pixel-level autoregressive model needs 12,288 sequential network calls for one 64×64 RGB image; a GAN needs one and cannot score any image; diffusion needs 20 to 50 and gives a bound.
- Socratic sequence:
  1. Q: A model generates a 64×64 RGB image one value at a time, each conditioned on all earlier values. How many sequential network calls does one image take? → 12,288. Wrong: "one, like a forward pass over a prompt" → Follow-up: while generating, can you compute the distribution of value 2 before value 1 has been sampled?
  2. Q: That model gives p(x) for any image as a product of 12,288 conditionals. A second model samples z ~ N(0, I) and decodes x = g(z) in one pass. Given an image x, what must you compute to get its p(x)? → The integral of p(x | z) p(z) over every z that could have produced x; intractable in high dimension. Wrong: "evaluate p(z) at the z that produced it" → Follow-up: you are handed only x. Which z produced it? Could several?
  3. Q: Z ~ Uniform(0, 1) and X = 3Z + 1. What is the density of X at 2? → 1/3. Wrong: "1, the map preserves density" → Follow-up: X ranges over an interval of length 3. What density makes that integrate to 1?
  4. Q: Fit one Gaussian by maximum likelihood to data clustered at −3 and +3. Could the fit sit on +3 with σ = 0.5? → No. A point at −3 would have log-density about −72 nats under it, so the fit moves to mean 0, σ ≈ 3. Wrong: "yes, matching one cluster exactly is the best fit" → Follow-up: compute log N(−3; 3, 0.5²). What does one such point do to the average log-likelihood?
  5. Q: So which models can report an exact p(x), which a bound, which none, and what does each pay at sampling time? → Autoregressive and invertible flows: exact, at the price of sequential sampling or constrained architectures. Latent-variable models and diffusion: a bound. GANs: none, one call. Wrong: "a GAN gives a density through its discriminator" → Follow-up: at the optimum the discriminator outputs $p_\text{data}/(p_\text{data}+p_g)$. To read off $p_g(x)$ from that, which other density would you need to know? The lesson then states the table.
- Outline:
  - Maximising likelihood is minimising forward KL from data to model; forward KL punishes zero mass where data exists, so likelihood-trained models cover every mode and smear mass between them.
  - Autoregressive factorisation, $p(x)=\prod_i p(x_i\mid x_{<i})$, gives exact likelihood and forces sequential sampling. Phase 4's LLMs are this family.
  - Latent-variable models sample in one pass and make $p(x)=\int p(x\mid z)p(z)\,dz$ intractable; the fix is a bound, the ELBO.
  - Invertible maps give exact likelihood through $p_X(x)=p_Z(g^{-1}(x))\,\lvert\det J_{g^{-1}}(x)\rvert$, at the price of architectures with cheap Jacobian determinants.
  - Bits per dimension, $\text{NLL}/(D\ln 2)$, makes likelihoods comparable across resolutions.
  - Likelihood and sample quality can disagree: a model can score well in bits per dimension and produce poor samples (Theis et al.), which is why later lessons measure samples separately.
- Lab: Worked prediction. Predict first: fit one Gaussian to an equal mixture of N(−3, 0.5²) and N(3, 0.5²), once by maximum likelihood and once by minimising reverse KL; give mean and σ for each. Reveal: maximum likelihood gives mean 0, σ = √(9 + 0.25) ≈ 3.04, with peak density where no data lies; reverse KL locks onto one mode, mean ≈ ±3, σ ≈ 0.5.
- Practice (hardest first):
  1. [derivation-to-number] (O2) A model assigns a negative log-likelihood of 2,400 nats to one 32×32×3 image. Bits per dimension? → D = 3,072; 2400 / (3072 × 0.6931) = **1.127 bits/dim** (tolerance ±0.01).
  2. [numeric] (O3) Z ~ Uniform(0, 1), X = 5Z − 2. Density of X at x = 0? → **0.2** (tolerance ±0.001).
  3. [ordering] (O1) Order by sequential network evaluations for one 64×64 RGB sample, fewest first: pixel-level autoregressive; GAN; diffusion with 1,000-step DDPM sampling; diffusion with a 50-step DDIM sampler. → GAN (1), DDIM (50), DDPM (1,000), autoregressive (12,288).
  4. [choice] (O4) You fit one Gaussian to bimodal data by maximum likelihood. Where is the fitted density highest? → **Between the two modes, where there is no data.** Distractors: "On the larger mode" — confuses forward KL with reverse KL, which is mode-seeking. "Equally on both modes" — a Gaussian has one peak. "Uniform over the data range" — confuses a Gaussian with a uniform fit.
  5. [cloze] (O4) Maximum likelihood minimises KL( ___ ‖ ___ ). → $p_\text{data}$ ‖ $p_\theta$.
- Review cards:
  - Maximum likelihood minimises which KL, and with what behaviour? → $\mathrm{KL}(p_\text{data}\|p_\theta)$; mode-covering.
  - Bits per dimension → NLL in nats ÷ (D · ln 2).
  - 1D change of variables → $p_X(x)=p_Z(g^{-1}(x))\,\lvert dg^{-1}/dx\rvert$.
  - Why can a GAN not report p(x)? → The generator defines samples, not a density; there is nothing tractable to evaluate.
  - What would happen to sampling time if you made an image model autoregressive over pixels? → One sequential call per value: 12,288 for a 64×64 RGB image.
- Build: Implement `bitsPerDim(nll, shape)` and a 1D change-of-variables density in NumPy. Auto-check: hidden tests on random affine and exponential maps compare the learner's density with a 10⁶-sample histogram (total variation < 0.01) and check bits per dimension on fixed inputs. (~40 min)
- Sources: Theis, van den Oord, Bethge 2015, "A note on the evaluation of generative models", arXiv:1511.01844. Dinh, Sohl-Dickstein, Bengio 2016, "Density estimation using Real NVP", arXiv:1605.08803.

### `gen.vae` — The VAE: a likelihood bound you can optimise with backprop
- Path: spine
- Promise: Derive the ELBO, implement a VAE with the reparameterisation trick, and diagnose posterior collapse from per-dimension KL.
- Minutes: read 22 · practice 25
- Prerequisites: `gen.objectives`, `math.kl`, `math.expectation`, `dl.backprop`, `dl.mlp`
- Objectives:
  - O1: Derive $\log p(x) = \text{ELBO} + \mathrm{KL}(q(z\mid x)\,\|\,p(z\mid x))$ and name what the gap measures.
  - O2: Compute the closed-form KL between a diagonal Gaussian and $\mathcal N(0,I)$.
  - O3: Implement the reparameterisation trick and explain why sampling $z\sim q$ blocks gradients without it.
  - O4: Diagnose posterior collapse from per-dimension KL and apply KL annealing or free bits.
  - O5: Predict the effect of the KL weight β on reconstructions, samples and latent usage.
- Hook: Decode random points from the 2D latent plane of a plain MNIST autoencoder and most come out as smudges; add one KL term to the loss and they come out as digits.
- Socratic sequence:
  1. Q: A plain autoencoder with a 2D code is trained on MNIST. You decode the point (0.3, −1.2), where no training image was encoded. What did training make the decoder do there? → Nothing; its output there is unconstrained. Wrong: "a blend of the nearby digits" → Follow-up: which term of the loss ever evaluated the decoder at a point no image was mapped to?
  2. Q: You want to sample codes from N(0, I) and decode them. What must be true of the codes the encoder produces? → They must fill the region N(0, I) puts mass on. Wrong: "spread them far apart so classes don't get confused" → Follow-up: if codes sit far apart, what lies between them, and where will most N(0, I) samples land?
  3. Q: Let the encoder output N(μ, σ²) per image and penalise its KL to N(0, 1). What is the KL when μ = 0 and σ = 1, and what does that code tell the decoder about the image? → Zero, and nothing. Wrong: "zero KL is the goal" → Follow-up: if every image's code distribution is N(0, 1), can the decoder tell a 3 from a 7?
  4. Q: The loss needs ∂/∂μ of an expectation over z ~ N(μ, σ²). Your code calls `torch.normal(mu, sigma)` and gets 1.7. How does 1.7 depend on μ in the autograd graph? → It does not; sampling cut the graph. Rewrite z so it does. → z = μ + σε with ε ~ N(0, 1) drawn outside the graph. Wrong: "autograd differentiates through sampling" → Follow-up: change μ by 0.01 and resample with a new seed. How much of the change in z came from μ?
  5. Q: Put the pieces together: what two terms must the loss trade off, and what does each pay for? → Reconstruction (information in the code) against KL to the prior (codes the prior can generate). Wrong: "only reconstruction matters; the KL is an optional regulariser" → Follow-up: drop the KL, train, then decode samples from N(0, I). Where do those samples land relative to the encoder's codes, and what did step 1 say the decoder does there? The lesson then derives the ELBO and shows the gap is the KL to the true posterior.
- Outline:
  - $\log p(x)$ splits exactly into the ELBO plus the KL from the encoder to the true posterior; maximising the ELBO raises the likelihood and makes the encoder more accurate.
  - ELBO = expected reconstruction log-likelihood − $\mathrm{KL}(q(z\mid x)\,\|\,p(z))$. The KL term makes the prior a valid place to sample from.
  - $z=\mu+\sigma\odot\epsilon$ moves the randomness into an input, so gradients reach μ and σ.
  - Gaussian KL in closed form: $\tfrac12\sum_j(\mu_j^2+\sigma_j^2-1-\ln\sigma_j^2)$.
  - A fixed-variance Gaussian decoder turns reconstruction into squared error, which averages over plausible outputs: the source of VAE blur.
  - Posterior collapse: a decoder strong enough to model x alone ignores z and per-dimension KL goes to zero. KL annealing and free bits keep information in the latent.
  - The VAE survives as the compressor in latent diffusion, with a small KL weight plus perceptual and adversarial losses (`gen.latent-diffusion`).
- Lab: Worked prediction, with `entropy-kl` (`which-kl`) revisited for the KL term. Predict first: as β goes from 0 to 4 for a VAE with a 2D latent on a toy 2D dataset, do the latent codes spread out or pull together, and do reconstructions sharpen or blur? Reveal: provided latent maps and reconstructions at β = 0, 1 and 4, in which separate islands become one filled Gaussian, reconstructions blur, and the per-dimension KL bars show dimensions switching off.
- Practice (hardest first):
  1. [derivation-to-number] (O2) One latent dimension has μ = 1, σ = 0.5. KL to $\mathcal N(0,1)$ in nats? → ½(1 + 0.25 − 1 − ln 0.25) = ½(0.25 + 1.386) = **0.818 nats** (tolerance ±0.005).
  2. [find-the-bug] (O3) Pick the line.
     ```
     1 mu, logvar = enc(x)
     2 std = torch.exp(logvar)
     3 z = mu + std * torch.randn_like(std)
     4 x_hat = dec(z)
     5 rec = F.mse_loss(x_hat, x, reduction="sum")
     6 kl = -0.5 * torch.sum(1 + logvar - mu**2 - logvar.exp())
     ```
     → **Line 2**: the standard deviation is `exp(0.5 * logvar)`. Distractors: line 3, "`randn_like` should be `rand_like`" — uniform noise is not the reparameterisation of a Gaussian. Line 6, "the sign is flipped" — this is the correct negative of ½Σ(1 + log σ² − μ² − σ²). Line 5, "sum should be mean" — that rescales reconstruction against KL, a β choice, not a bug.
  3. [choice] (O4) A VAE with a powerful autoregressive decoder trains to a good ELBO, but KL per latent dimension is about 0.001 nats in all 32 dimensions. What happened? → **Posterior collapse: the decoder models x without using z.** Distractors: "The encoder learned the true posterior" — KL to the *prior* near zero means q equals the prior, not that it is accurate. "Learning rate too low" — the ELBO is good, so optimisation has not stalled. "The latent is too small" — collapse happens at any size when the decoder can ignore z.
  4. [free recall] (O1) Write $\log p(x)$ as the ELBO plus one term, and say what that term measures. → $\mathrm{KL}(q(z\mid x)\,\|\,p(z\mid x))$: how far the encoder is from the true posterior.
  5. [free recall] (O5) You raise β from 1 to 4. Name two changes you expect and the reason for both. → **Blurrier reconstructions and fewer active latent dimensions: the stronger pull to the prior removes detail from the code, and β trades directly against the reconstruction term.**
- Review cards:
  - ELBO, two terms → $\mathbb E_q[\log p(x\mid z)] - \mathrm{KL}(q(z\mid x)\,\|\,p(z))$.
  - Why does `torch.normal(mu, sigma)` give no gradient to mu, and what fixes it? → Sampling is outside the graph; write $z=\mu+\sigma\epsilon$ with ε drawn separately.
  - KL of $\mathcal N(\mu,\sigma^2)$ to $\mathcal N(0,1)$ → $\tfrac12(\mu^2+\sigma^2-1-\ln\sigma^2)$.
  - What would happen if you dropped the KL term entirely? → A plain autoencoder: good reconstructions, and random prior samples decode to garbage.
  - Why are VAE samples blurry? → A fixed-variance Gaussian decoder is squared-error regression, which outputs the mean of plausible images.
- Build: VAE on MNIST in PyTorch, ≤ 10 minutes on CPU. Auto-check: (a) the learner's KL function matches a Monte Carlo estimate within 1% on random μ, σ; (b) a gradient test confirms ∂loss/∂μ and ∂loss/∂logvar are non-zero through the sampling step; (c) test-set negative ELBO is below the reference implementation's plus a 5% margin. (~90 min)
- Sources: Kingma, Welling 2013, "Auto-Encoding Variational Bayes", arXiv:1312.6114. Rezende, Mohamed, Wierstra 2014, "Stochastic Backpropagation and Approximate Inference in Deep Generative Models", arXiv:1401.4082. Bowman et al. 2015, "Generating Sentences from a Continuous Space", arXiv:1511.06349. Kingma et al. 2016, "Improved Variational Inference with Inverse Autoregressive Flow", arXiv:1606.04934 (free bits). Higgins et al. 2017, "β-VAE: Learning Basic Visual Concepts with a Constrained Variational Framework", ICLR 2017.

### `gen.gan` — GANs: the minimax game, and why diffusion took over
- Path: elective
- Promise: Derive the optimal discriminator, compute the game's value at equilibrium, and explain mode collapse and the non-saturating loss.
- Minutes: read 15 · practice 15
- Prerequisites: `gen.objectives`, `dl.optimizers`
- Objectives:
  - O1: Derive $D^*(x)=p_\text{data}(x)/(p_\text{data}(x)+p_g(x))$.
  - O2: Compute the value at equilibrium ($-\log 4$) and relate the generator's objective to Jensen–Shannon divergence.
  - O3: Compute the gradient of the minimax and non-saturating generator losses and explain why the second is used.
  - O4: Explain mode collapse and name where adversarial losses are still used.
- Hook: The original GAN paper's own generator loss gave almost no gradient early in training, so the paper swapped in a different one.
- Socratic sequence:
  1. Q: Real and generated samples are drawn in equal numbers. Near a point x, real data has density 0.3 and the generator 0.1. What should the best possible classifier output for P(real | x)? → 0.75. Wrong: "0.3" → Follow-up: of every four samples landing near x, how many are real?
  2. Q: Now the generator matches the data everywhere. What does that classifier output, and what is $\log D + \log(1-D)$ summed over one real and one fake? → 0.5 everywhere; $2\log 0.5=-\log 4$. Wrong: "1, the fakes now look real" → Follow-up: near any x the two densities are now equal. Of every two samples landing there, how many are real?
  3. Q: Early in training $D(G(z)) = 0.001$, i.e. logit l ≈ −6.9. Compute $d/dl$ of $\log(1-\sigma(l))$ and of $-\log\sigma(l)$. → $-\sigma(l)\approx-0.001$ versus $-(1-\sigma(l))\approx-0.999$. Wrong: "the loss is large, so the gradient must be large" → Follow-up: evaluate both derivatives at l = −6.9. Which one is large?
  4. Q: The generator outputs one of the data's 8 modes perfectly and nothing else. Which term of the value function charges it for the 7 missing modes? → None directly; the discriminator can learn to reject the one mode, and the generator hops to another. Wrong: "$\log(1-D(G(z)))$, because the discriminator sees the missing modes" → Follow-up: that term is evaluated only at generated samples. Does any generated sample land in a missing mode? The lesson then names this mode collapse.
- Outline:
  - Value $V(D,G)=\mathbb E_{p_\text{data}}[\log D(x)]+\mathbb E_{z}[\log(1-D(G(z)))]$.
  - For fixed G the optimal discriminator is the density ratio above; substituting gives $V=-\log 4+2\,\mathrm{JSD}(p_\text{data}\|p_g)$.
  - The non-saturating loss maximises $\log D(G(z))$: same fixed point, strong gradient when the generator is losing.
  - Nothing in the objective rewards covering every mode.
  - Diffusion won on stable training and mode coverage at the cost of many sampling steps. Adversarial terms remain in autoencoder and codec decoders for sharpness and in few-step distillation of diffusion models.
- Lab: Worked prediction. Predict first: a small GAN trained on 8 Gaussians arranged in a ring; at step 5,000, how many modes do its samples cover, and is that set stable between checkpoints? Reveal: a few modes, and the covered set drifts.
- Practice (hardest first):
  1. [derivation-to-number] (O1) At x, $p_\text{data}(x)=0.3$ and $p_g(x)=0.1$. What is $D^*(x)$? → **0.75**.
  2. [numeric] (O2) Value of the game $V(D^*,G)$ when $p_g=p_\text{data}$, in nats. → $-\ln 4$ = **−1.386** (tolerance ±0.005).
  3. [derivation-to-number] (O3) With $D=\sigma(l)$ and $l=-4$, compute $\lvert d/dl\rvert$ for the minimax generator loss $\log(1-\sigma(l))$. → $\sigma(-4)$ = **0.018** (tolerance ±0.001).
  4. [choice] (O3) Why use the non-saturating generator loss? → **When D rejects fakes confidently, the minimax loss has near-zero gradient; $-\log D(G(z))$ has a large one.** Distractors: "It changes the equilibrium" — both share the same fixed point. "It prevents mode collapse" — it does not. "It makes the game convex" — it stays non-convex.
  5. [free recall] (O4) Name two places adversarial losses are still used. → Decoders of image autoencoders and audio codecs (sharpness); few-step distillation of diffusion samplers.
- Review cards:
  - Optimal discriminator → $p_\text{data}/(p_\text{data}+p_g)$.
  - Value at equilibrium → $-\log 4$.
  - Why does the minimax generator loss stall early in training? → At $D(G(z))\approx0$ its gradient with respect to the logit is $-D\approx0$.
  - What would happen if the generator covered one mode perfectly? → No term penalises the others; D learns to reject that mode and G hops: mode collapse.
- Build: none.
- Sources: Goodfellow et al. 2014, "Generative Adversarial Nets", arXiv:1406.2661. Arjovsky, Chintala, Bottou 2017, "Wasserstein GAN", arXiv:1701.07875. Esser, Rombach, Ommer 2020, "Taming Transformers for High-Resolution Image Synthesis", arXiv:2012.09841.

### `gen.diffusion` — Diffusion: learn to remove a little noise, then do it many times
- Path: spine
- Promise: Implement DDPM training and ancestral sampling on 2D data, and explain why predicting the noise is the same as learning the score.
- Minutes: read 25 · practice 30
- Prerequisites: `gen.vae`, `math.probability`, `dl.mlp`, `dl.optimizers`
- Objectives:
  - O1: Compute $x_t$ from $x_0$ and ε given $\bar\alpha_t$, and invert it to recover $\hat x_0$ from a noise prediction.
  - O2: Derive the simplified training loss $\lVert\epsilon-\epsilon_\theta(x_t,t)\rVert^2$ from the closed-form forward process.
  - O3: Implement ancestral (DDPM) sampling and explain why the network must receive t.
  - O4: Compute signal-to-noise ratio along a schedule and check that the last step is close to pure noise.
  - O5: State the link between noise prediction and the score: $\epsilon_\theta\approx-\sqrt{1-\bar\alpha_t}\,\nabla\log p_t(x_t)$.
- Hook: Destroying an image with noise takes no learning at all; the whole method is a network that undoes one small step, applied backwards from pure noise. The training loop is eight lines.
- Socratic sequence:
  1. Q: Each step sets $x_t=\sqrt{0.99}\,x_{t-1}+\sqrt{0.01}\,\epsilon_t$ with fresh standard-normal noise. What fraction of the original signal's amplitude is left after 1,000 steps? → $0.99^{500}\approx0.0066$: under 1%, effectively pure noise. Wrong: "most of it; independent noise averages out" → Follow-up: each step multiplies the signal by about 0.995. What is $0.995^{1000}$?
  2. Q: To train a denoiser at step 700, must you simulate steps 1 to 700? What is the distribution of $a\epsilon_1+b\epsilon_2$ for independent standard normals? → $\mathcal N(0,a^2+b^2)$, so $x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\epsilon$ in one shot. Wrong: "yes, the process is defined step by step" → Follow-up: write $x_2$ in terms of $x_0$, $\epsilon_1$ and $\epsilon_2$. How many random numbers do you really need?
  3. Q: You are given $x_t$ and $\bar\alpha_t$. If someone told you ε exactly, could you recover $x_0$? → Yes: $x_0=(x_t-\sqrt{1-\bar\alpha_t}\epsilon)/\sqrt{\bar\alpha_t}$. So what is a sufficient thing for the network to predict? → ε. Wrong: "no, the noise destroyed the information" → Follow-up: solve $x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\epsilon$ for $x_0$. Once ε is given, which quantity on the right is still unknown?
  4. Q: The value $x_t = 0.8$ could come from t = 50 (barely noised) or t = 900 ($\bar\alpha\approx 0.0003$ on the linear schedule). Should the network predict the same ε for both? → No; at t = 900 almost all of $x_t$ is noise, at t = 50 almost none is. So the network must be told t. Wrong: "the input value determines the answer" → Follow-up: at t = 900, is the best guess of $x_0$ near 0.8 or near the data mean?
  5. Q: Predict, then reveal in the lab: start from pure noise and apply the trained denoiser backwards 1,000 times, adding fresh noise each step. What should come out? → Samples from the data distribution. Wrong: "a blurry average image, because the denoiser predicts a mean" → Follow-up: the sampler adds fresh noise after every step. Does the chain follow the mean, or draw around it at each step? The lesson then writes the sampler and the score connection.
- Outline:
  - The forward process has a closed form at any t, so training samples a random t per example; no step-by-step simulation.
  - Training: sample t, noise the data, regress the noise. The loss is a reweighted ELBO and a denoising objective.
  - Predicting ε, $x_0$ or $v$ are linear reparameterisations of each other given $x_t$ and t; the choice changes how the loss weights noise levels.
  - Ancestral sampling steps backwards with fresh noise at each step; the network needs t because the right amount of noise to remove depends on the noise level.
  - $\text{SNR}(t)=\bar\alpha_t/(1-\bar\alpha_t)$ falls from large to near zero. If the final SNR is not near zero, sampling starts from a distribution the network never saw at that t. The common linear schedule ends at $\bar\alpha_T\approx4\times10^{-5}$, not 0; the leftover signal teaches the model that the mean brightness of $x_T$ carries information, so it struggles to produce very dark or very bright images. Rescaling the schedule to zero terminal SNR, with v-prediction, fixes it (Lin et al. 2023).
  - Denoising is score estimation (Vincent 2011): the bridge to `gen.flow-matching`.
- Lab: `diffusion-2d`. Predict first: with the trained denoiser on two-moons, which noise level t makes the samples' shape first recognisable as the reverse process runs from t = 1,000 to 0? Then scrub t on the forward process, run reverse trajectories, and compare with your answer.
- Practice (hardest first):
  1. [derivation-to-number] (O1) $\bar\alpha_t = 0.36$, $x_0 = 2.0$, ε = −0.5. Compute $x_t$. The network then predicts ε̂ = −0.5; compute $\hat x_0$. → $x_t$ = 0.6·2 + 0.8·(−0.5) = **0.8**; $\hat x_0$ = (0.8 + 0.4)/0.6 = **2.0**.
  2. [numeric] (O4) Linear β schedule from $10^{-4}$ to 0.02 over T = 1,000. Using $\ln\bar\alpha_T\approx-\sum_t\beta_t$, estimate $\bar\alpha_T$. → Σβ ≈ 1000 × 0.01005 = 10.05; $\bar\alpha_T\approx e^{-10.05}$ ≈ **4.3 × 10⁻⁵** (accept 3 × 10⁻⁵ to 6 × 10⁻⁵).
  3. [find-the-bug] (O1, O2) Pick the line.
     ```
     1 x0 = batch()
     2 t = torch.randint(0, T, (B,))
     3 eps = torch.randn_like(x0)
     4 ab = alpha_bar[t].view(B, 1)
     5 xt = ab.sqrt() * x0 + (1 - ab) * eps
     6 loss = ((model(xt, t) - eps) ** 2).mean()
     ```
     → **Line 5**: the noise coefficient is `(1 - ab).sqrt()`. Distractors: line 2, "t should be shared across the batch" — per-example t is standard and lowers gradient variance. Line 6, "should predict x0" — ε-prediction is a valid parameterisation. Line 4, "wrong shape" — (B, 1) broadcasts correctly over 2D points.
  4. [multi-select] (O5) A DDPM-trained unconditional ε-network can be used, without retraining, for: → **(a) deterministic DDIM sampling with 50 steps ✓; (b) estimating the score $\nabla\log p_t$ ✓.** Distractors: (c) "classifier-free guidance" — needs a network trained with and without the condition. (d) "one-step sampling at the same quality" — needs distillation.
  5. [free recall] (O3) Why must the denoiser receive t? → The same $x_t$ is consistent with different noise levels, and the optimal denoising depends on how much of $x_t$ is noise.
- Review cards:
  - Forward process in closed form → $x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\epsilon$.
  - Simplified DDPM loss → $\mathbb E_{t,x_0,\epsilon}\lVert\epsilon-\epsilon_\theta(x_t,t)\rVert^2$.
  - Recover $\hat x_0$ from a noise prediction → $(x_t-\sqrt{1-\bar\alpha_t}\hat\epsilon)/\sqrt{\bar\alpha_t}$.
  - What would happen if the schedule ended with $\bar\alpha_T=0.05$ and you sampled from pure noise? → The first reverse step sees an input unlike anything it was trained on at T; samples degrade.
  - Why is predicting ε the same as learning the score? → For Gaussian noising, $\nabla\log p_t(x_t)=-\epsilon/\sqrt{1-\bar\alpha_t}$ in expectation (Tweedie / denoising score matching).
- Build: DDPM on 2D two-moons in PyTorch: schedule, training, ancestral sampling. Auto-check: unit test of `q_sample` against the analytic mean and variance (10k Monte Carlo samples, within 2%); after training, sliced Wasserstein distance between 5k samples and held-out data below 2× the reference implementation's; a trace test that sampling visits t in descending order and draws fresh noise at every step except the last. (~120 min)
- Sources: Sohl-Dickstein et al. 2015, "Deep Unsupervised Learning using Nonequilibrium Thermodynamics", arXiv:1503.03585. Ho, Jain, Abbeel 2020, "Denoising Diffusion Probabilistic Models", arXiv:2006.11239. Nichol, Dhariwal 2021, "Improved Denoising Diffusion Probabilistic Models", arXiv:2102.09672. Vincent 2011, "A Connection Between Score Matching and Denoising Autoencoders", Neural Computation 23(7). Salimans, Ho 2022, "Progressive Distillation for Fast Sampling of Diffusion Models", arXiv:2202.00512 (v-prediction). Lin et al. 2023, "Common Diffusion Noise Schedules and Sample Steps are Flawed", arXiv:2305.08891.

### `gen.guidance` — Fifty steps instead of a thousand, and steering with guidance
- Path: spine
- Promise: Choose a sampler and step count and set a classifier-free guidance scale, predicting the cost and the fidelity–diversity trade-off.
- Minutes: read 20 · practice 27
- Prerequisites: `gen.diffusion`, `tf.sampling`, `math.bayes`
- Objectives:
  - O1: Compute network evaluations and latency for a sampler configuration, including the cost of guidance.
  - O2: Implement classifier-free guidance at sampling time and condition dropout at training time.
  - O3: Predict how the guidance scale moves samples: fidelity up, diversity down, saturation at high values.
  - O4: Explain why DDIM can skip steps with the same trained network.
- Hook: 1,000 DDPM steps at 40 ms each is 40 seconds per image; DDIM gets comparable samples from the same weights in 50 steps.
- Socratic sequence:
  1. Q: Look at the DDPM loss. Which quantity in it involves two different timesteps at once? → None; it only uses $q(x_t\mid x_0)$ at one t. So does the network know how $x_{t-1}$ was linked to $x_t$? → No. Wrong: "the network learned the specific Markov chain" → Follow-up: point to the term of the loss where $x_{t-1}$ appears.
  2. Q: Then could a different process with the same per-t marginals, one that jumps from t = 1,000 to t = 980, reuse the network? → Yes; that is DDIM. Wrong: "no, the network only knows one-step transitions" → Follow-up: step 1 found that the loss uses $q(x_t\mid x_0)$ at a single t. Which training input would a 20-step jump change? The lesson shows its deterministic update.
  3. Q: Bayes: $\nabla\log p(x\mid c)=\nabla\log p(x)+\nabla\log p(c\mid x)$. You have a conditional prediction $\epsilon_c$ and an unconditional $\epsilon_u$ from the same network. Which combination points along $\nabla\log p(c\mid x)$? → $\epsilon_c-\epsilon_u$ (up to sign and scale). Wrong: "$\epsilon_c$ alone" → Follow-up: $\epsilon_c$ is the full conditional score. What is left if you subtract the part that is there without the condition?
  4. Q: Guided prediction $\epsilon_u+s(\epsilon_c-\epsilon_u)$ with $\epsilon_u=0.2$, $\epsilon_c=0.5$. Compute it for s = 0, 1, 3. → 0.2 (unconditional), 0.5 (conditional), 1.1 (pushed past conditional). Wrong: "s = 0 turns the prediction off" → Follow-up: substitute s = 0. What remains?
  5. Q: Predict: on a two-class 2D mixture, raising s from 1 to 7 makes the samples of each class spread out or concentrate, and where? → Concentrate, on the side of each class away from the other. Wrong: "spread out, because a larger push adds energy" → Follow-up: $s(\epsilon_c-\epsilon_u)$ points along $\nabla\log p(c\mid x)$. For class A, where is $p(A\mid x)$ highest in a two-class mixture? The lab confirms; the lesson then states the trade-off.
- Outline:
  - Training fixes only the marginals $q(x_t\mid x_0)$; any process with those marginals can use the network. DDIM picks a deterministic one with large jumps.
  - Deterministic sampling is solving the probability-flow ODE; higher-order solvers need fewer steps. Karras et al. (EDM) separate the design choices (noise-level parameterisation, step spacing, a second-order Heun solver, network preconditioning) and reach state-of-the-art image quality in about 35 network evaluations.
  - Classifier guidance used a separate noisy-image classifier; classifier-free guidance gets the same direction from the conditional and unconditional predictions of one network, trained with the condition dropped on a fraction of examples.
  - $\tilde\epsilon=\epsilon_u+s(\epsilon_c-\epsilon_u)$: s = 1 is plain conditional sampling. Ho and Salimans write $(1+w)\epsilon_c-w\epsilon_u$, so w = s − 1; check which convention a codebase uses before copying a value.
  - Guidance doubles cost per step: two forward passes, or one pass on a batch of two.
  - High s sharpens, saturates and removes diversity: the diffusion analogue of low temperature in `tf.sampling`.
  - Distillation (progressive, consistency models) cuts steps to 1–4 at some cost in quality.
- Lab: `diffusion-2d` in conditional mode. Predict first: at s = 7, will the samples' spread shrink, grow, or stay the same compared with s = 1, and will they move toward or away from the class boundary? Then drag the guidance slider.
- Practice (hardest first):
  1. [derivation-to-number] (O2) $\epsilon_u=0.2$, $\epsilon_c=0.5$, s = 3 in the $\epsilon_u+s(\epsilon_c-\epsilon_u)$ convention. Guided value, and the Ho–Salimans w that gives the same result? → **1.1; w = 2**.
  2. [numeric] (O1) 30 DDIM steps with classifier-free guidance, unbatched, 60 ms per forward pass. Latency per image? → 30 × 2 × 60 ms = **3.6 s** (tolerance ±0.05 s).
  3. [choice] (O2) What does training a classifier-free-guided model require? → **Replacing the condition with a null token on a fraction (often 10–20%) of training examples.** Distractors: "A classifier trained on noisy images" — that is classifier guidance. "Two separate networks" — one network serves both. "Nothing at training time" — the unconditional prediction must be learned.
  4. [choice] (O3) Same seed and prompt; you raise the guidance scale s from 3 to 12. Most likely change? → **Images follow the prompt more literally, colours oversaturate and samples from different seeds look more alike.** Distractors: "More diverse samples" — guidance pushes each sample toward regions the condition makes likely, which narrows them. "No change above about 7" — the push keeps growing with s, and so do the artefacts. "Faster sampling" — each step still needs a conditional and an unconditional pass.
  5. [predict-output] (O4) Same seed, same $x_T$, DDIM with η = 0, run twice. Are the two samples identical? With η = 1? → **Identical at η = 0 (deterministic); different at η = 1 (fresh noise each step).**
  6. [free recall] (O4) Why can DDIM skip steps without retraining? → The loss depends only on the marginals $q(x_t\mid x_0)$; DDIM is a different process with the same marginals.
- Review cards:
  - Classifier-free guidance formula → $\epsilon_u+s(\epsilon_c-\epsilon_u)$; s = 1 is no guidance.
  - Cost of guidance per step → two network evaluations.
  - What would happen at s = 15? → Oversaturated, low-diversity samples pushed far from other classes.
  - Why does DDIM reuse a DDPM network? → Same marginals; the loss never constrained the step-to-step process.
- Build: Extend the `gen.diffusion` build with condition dropout, CFG and a DDIM sampler. Auto-check: DDIM at η = 0 is deterministic (same seed → identical output); with η = 1 and all 1,000 steps its sample statistics match the DDPM sampler's within tolerance; class accuracy of guided samples, scored by a held-out classifier, rises monotonically over s ∈ {1, 2, 4}. (~90 min)
- Sources: Song, Meng, Ermon 2020, "Denoising Diffusion Implicit Models", arXiv:2010.02502. Dhariwal, Nichol 2021, "Diffusion Models Beat GANs on Image Synthesis", arXiv:2105.05233. Ho, Salimans 2022, "Classifier-Free Diffusion Guidance", arXiv:2207.12598. Salimans, Ho 2022, arXiv:2202.00512. Song, Dhariwal, Chen, Sutskever 2023, "Consistency Models", arXiv:2303.01469. Karras et al. 2022, "Elucidating the Design Space of Diffusion-Based Generative Models", arXiv:2206.00364.

### `gen.flow-matching` — Score, SDE and flow matching: one picture, straighter paths
- Path: elite
- Promise: Derive flow matching's regression target for straight paths, implement a 2D flow-matching model, and explain why straighter paths need fewer sampling steps.
- Minutes: read 25 · practice 28
- Prerequisites: `gen.guidance`, `math.gradients`
- Objectives:
  - O1: State the score-SDE view: a forward SDE, its reverse SDE, and a probability-flow ODE with the same marginals.
  - O2: Derive the conditional flow-matching target $v=x_1-x_0$ for linear interpolation paths.
  - O3: Implement flow-matching training and Euler sampling on 2D data.
  - O4: Explain why marginal paths curve where conditional paths cross, and what rectification does.
  - O5: Convert between ε-prediction and velocity prediction for a given path.
- Hook: With four Euler steps, a diffusion sampler cuts the corners of its curved paths and lands off the data; flow matching trains on straight paths so a few steps land on target. Several current image generators train this way (Esser et al. 2024).
- Socratic sequence:
  1. Q: You integrate dx/dt = v(x, t) from t = 0 to 1 with a single Euler step. When is the result exact? → When v is constant along the path: a straight line at constant speed. Wrong: "when v is small" → Follow-up: v = 10 everywhere, one step of size 1: what is the error? Now v = cos(2πt): what does one step give, and what is the true displacement?
  2. Q: Pair noise $x_0=-1$ with a data point $x_1=3$ along $x_t=(1-t)x_0+t x_1$. What is the velocity, and where is $x_t$ at t = 0.25? → 4, constant; 0. Wrong: "3, the data point" → Follow-up: differentiate $x_t=(1-t)x_0+t x_1$ with respect to t.
  3. Q: A network trained to predict that velocity sees $x_t=0$ at t = 0.5. It could be the midpoint of a path from −1 to 1 or from 1 to −1. Under squared loss, what single prediction is best? → 0, the average of +2 and −2. Wrong: "it picks one of them" → Follow-up: which v minimises $(v-2)^2+(v+2)^2$?
  4. Q: So does the learned (marginal) velocity field move points along straight lines? → Not where conditional paths cross; there it averages and paths bend. Wrong: "yes, every training path is straight" → Follow-up: in step 3 the network predicted 0 where two straight paths cross. Is 0 the velocity of either path? Rectification re-pairs each noise sample with the output it generated and retrains, which removes crossings.
  5. Q: Write diffusion's path with $x_\text{data}$ for the data point (it plays the role of $x_1$ above): $\sqrt{\bar\alpha_t}\,x_\text{data}+\sqrt{1-\bar\alpha_t}\,\epsilon$. Do the two coefficients sum to 1, and does each change linearly in t? → No. Their squares sum to 1, which preserves variance, so the point moves on an arc, not the straight segment between noise and data. Wrong: "it is the same straight line written with square roots" → Follow-up: at $\bar\alpha=0.5$ compute both coefficients and their sum. Is that point on the segment between ε and $x_\text{data}$? The lesson then shows both as instances of one framework with different paths and loss weights.
- Outline:
  - Diffusion as an SDE: the reverse SDE needs the score; the probability-flow ODE gives deterministic samples with the same marginals and an exact likelihood.
  - Flow matching: choose an interpolation between noise and data, regress the conditional velocity; the learned marginal field transports noise to data.
  - Linear path: $x_t=(1-t)x_0+t x_1$, target $x_1-x_0$. One line differs from diffusion training.
  - Marginal paths curve where conditional paths cross; rectified flow straightens them by re-pairing and retraining.
  - With matching paths and weights, diffusion training is a special case; the practical differences are the path, the time-step sampling (logit-normal in Esser et al.) and the loss weighting. Which choices matter at scale is partly settled, partly folklore; the lesson marks which is which.
- Lab: `diffusion-2d` in flow mode. Predict first: at 4 Euler steps, which model's samples sit closer to the data, DDPM-trained or flow-matching-trained, and by roughly how much? Then compare trajectories side by side and slide the step count from 1 to 50.
- Practice (hardest first):
  1. [derivation-to-number] (O2, O3) Noise $x_0=-1$, data $x_1=3$, linear path. Give the target velocity, $x_t$ at t = 0.25, and where one Euler step of size 1 from $x_0$ lands with the exact conditional velocity. → **4; 0; 3.**
  2. [find-the-bug] (O3) Pick the line.
     ```
     1 x1 = data(); x0 = torch.randn_like(x1)
     2 t = torch.rand(B, 1)
     3 xt = (1 - t) * x0 + t * x1
     4 target = x0 - x1
     5 loss = ((model(xt, t) - target) ** 2).mean()
     6 # sample: x = randn(); for k in range(K): x = x + model(x, k / K) / K
     ```
     → **Line 4**: the velocity is `x1 - x0`. Distractors: line 2, "t must be logit-normal" — that is a weighting choice, not a bug. Line 6, "Euler should run from t = 1 to 0" — with $x_0$ as noise, integration runs from 0 to 1. Line 3, "wrong interpolation" — correct linear path.
  3. [derivation-to-number] (O4) Conditional paths +2 and −2 both pass through x = 0 at t = 0.5 with equal probability. What velocity does the squared-loss optimum predict there? → **0.**
  4. [derivation-to-number] (O5) Linear path $x_t=(1-t)x_0+t x_1$ with $x_0$ the noise. At t = 0.5 and $x_t=1.0$, a network predicts the noise $\hat x_0=0.4$. Give $\hat x_1$, the velocity $\hat v$, and $\hat v$ as a formula in $x_t$, $\hat x_0$ and t. → $\hat x_1=(x_t-(1-t)\hat x_0)/t$ = **1.6**; $\hat v=\hat x_1-\hat x_0=(x_t-\hat x_0)/t$ = **1.2.**
  5. [choice] (O4) Why do straighter marginal paths reduce sampling cost? → **Euler error comes from curvature; a straight constant-velocity path is integrated exactly in one step.** Distractors: "Smaller velocity norms" — speed does not set the error. "Fewer parameters" — same network. "They remove stochasticity" — DDIM is already deterministic.
  6. [free recall] (O1) What does the probability-flow ODE share with the reverse SDE, and what does it give up? → The same marginals $p_t$; it gives up per-step noise, which makes sampling deterministic and the likelihood exactly computable.
- Review cards:
  - Flow-matching target on the linear path → $x_1-x_0$.
  - Why do learned flow paths still curve? → Where conditional paths cross, squared loss averages their velocities.
  - What would happen to a one-step Euler sampler on perfectly straight, non-crossing paths? → It would be exact.
  - Probability-flow ODE → deterministic process with the same marginals as the diffusion SDE.
- Build: 2D flow matching in PyTorch. Auto-check: unit test of the target on random tensors; at 4 Euler steps, sliced Wasserstein distance to held-out data is lower than the learner's own DDPM model sampled with 4 DDIM steps. (~75 min)
- Sources: Song, Ermon 2019, "Generative Modeling by Estimating Gradients of the Data Distribution", arXiv:1907.05600. Song et al. 2020, "Score-Based Generative Modeling through Stochastic Differential Equations", arXiv:2011.13456. Lipman et al. 2022, "Flow Matching for Generative Modeling", arXiv:2210.02747. Liu, Gong, Liu 2022, "Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow", arXiv:2209.03003. Esser et al. 2024, "Scaling Rectified Flow Transformers for High-Resolution Image Synthesis", arXiv:2403.03206.

### `gen.latent-diffusion` — Latent diffusion and diffusion transformers: where the compute goes
- Path: spine
- Promise: Estimate token count and compute for a latent diffusion transformer from image size, autoencoder downsampling and patch size, and choose metrics that catch what FID misses.
- Minutes: read 22 · practice 27
- Prerequisites: `gen.guidance`, `gen.vae`, `tf.transformer-block`, `tf.attention`, `llm.scaling-laws`
- Objectives:
  - O1: Compute latent size and compression ratio for an autoencoder's downsampling factor and channel count.
  - O2: Compute a DiT's token count for a patch size and predict how attention and MLP cost change with resolution.
  - O3: Explain how conditioning enters (cross-attention, adaLN, joint attention over text and image tokens) and what the text encoder contributes.
  - O4: Extend the token count to video with spatial and temporal compression.
  - O5: Choose evaluation metrics (FID, CLIP score, human preference) and state each one's failure mode.
- Hook: Pixel-space diffusion at 512×512 touches 786,432 values at every step; a latent model touches 16,384, 48 times fewer, and its autoencoder runs once.
- Socratic sequence:
  1. Q: A 512×512 RGB image, 50 denoising steps in pixel space. How many values does the network process per step, and in total? → 786,432 per step; about 39.3 million. Now encode once into a 64×64×4 latent and denoise there: values per step? → 16,384, a factor of 48. Wrong: "the latent saves memory, not compute, since the same network runs" → Follow-up: the denoiser's cost grows with the values it processes per step. How many fewer does it see, and how many times does the autoencoder run per image?
  2. Q: What can the autoencoder discard without a viewer noticing, and what must it keep? → Imperceptible high-frequency detail; it must keep layout, objects and texture that people see. Wrong: "nothing; any compression visibly hurts" → Follow-up: a JPEG at quality 90 discards most of the file's bits. Can you see the difference?
  3. Q: If the autoencoder smears small text, can any amount of diffusion training produce sharp small text? → No; the decoder sets the quality ceiling for every sample. Wrong: "yes, a strong enough diffusion model learns to sharpen" → Follow-up: every sample passes through the decoder last. If the decoder cannot output sharp small text from any latent, where would the sharp text come from? (Later models moved from 4 to 16 latent channels for this reason.)
  4. Q: A DiT uses patch size 2 on a 128×128×16 latent. How many tokens? Double the image side: how do the attention-score FLOPs ($QK^\top$ and the weighted sum of V) and the MLP FLOPs change? → 4,096 tokens; ×16 for the attention scores, ×4 for the MLP and for the Q, K, V and output projections. Wrong: "both ×4" → Follow-up: the scores compare every token with every token. How does the number of pairs grow when tokens ×4?
  5. Q: FID falls from 12 to 9, yet users say the new model follows prompts worse. What input does FID never look at? → The prompt. Wrong: "FID scores quality, so it must catch worse prompt following" → Follow-up: FID's inputs are a set of generated images and a set of reference images. Where would the prompt enter? The lesson then states what each metric measures.
- Outline:
  - Two stages: a perceptual autoencoder removes imperceptible detail once; diffusion models the remaining content in latent space.
  - The autoencoder's reconstruction errors appear in every sample; the KL weight is small, and perceptual and adversarial losses keep it sharp.
  - DiT: patchify the latent, run transformer blocks, inject t and class through adaLN-zero. Peebles and Xie report sample quality improving steadily with transformer compute.
  - Tokens $=\frac{H}{fp}\cdot\frac{W}{fp}\cdot\frac{F}{f_t}$; attention cost grows with the square, so patch size and temporal compression decide whether a video model is affordable.
  - Text conditioning by cross-attention to text-encoder outputs, or by joint attention over concatenated text and image tokens (MM-DiT).
  - Preference fine-tuning carries over from language models: Diffusion-DPO applies the DPO loss of `llm.dpo` with the ELBO standing in for the intractable likelihood (Wallace et al. 2023).
  - FID compares Inception-feature statistics of samples and references: blind to prompts, biased at small sample counts. CLIP score measures image–text alignment and saturates. Human preference stays the reference.
- Lab: Worked prediction. Predict first: a 1024×1024 image, autoencoder with f = 8 and 16 channels, DiT patch 2. How many tokens? At 2048×2048? Reveal: 4,096 and 16,384; attention-score FLOPs ×16, MLP and projection FLOPs ×4.
- Practice (hardest first):
  1. [derivation-to-number] (O4) A 5-second 720×1280 video at 24 fps. The autoencoder compresses 8× in each spatial dimension and 4× in time; the DiT uses 2×2 spatial patches. How many tokens (ignore any special handling of the first frame)? → 120/4 = 30 latent frames; 90 × 160 latent grid → 45 × 80 = 3,600 patches per frame; **108,000 tokens**.
  2. [numeric] (O1) Compression ratio from a 512×512×3 image to a 64×64×4 latent? → **48.**
  3. [choice] (O5) FID dropped from 12 to 9 but users report worse prompt following. Most likely explanation? → **FID measures image statistics against a reference set, not prompt alignment.** Distractors: "FID is computed on pixels" — it uses Inception features. "Lower FID is worse" — lower is better. "Too few samples" — that makes FID noisy; it does not explain a specific prompt-following complaint.
  4. [short design answer] (O2) Cut sampling cost 4× for a 1024² DiT without retraining the autoencoder. Name two options with their costs. Rubric: (a) each option quantified (e.g. patch 2 → 4 cuts tokens 4×, attention-score FLOPs 16×, needs DiT retraining and loses fine detail); (b) step reduction via a better ODE solver or distillation, with its quality cost; (c) guidance distillation or batching to remove the second forward pass; (d) states what to measure before and after (FID, CLIP score, side-by-side human preference). Strong answers cover two options with numbers and a measurement plan.
  5. [choice] (O3) In an MM-DiT (Stable Diffusion 3), how do the prompt's tokens reach the image tokens? → **Text and image tokens join one attention operation in every block, each modality with its own weights, so image tokens attend to text tokens and the reverse.** Distractors: "Only through adaLN scale and shift" — adaLN carries the timestep and a pooled text vector, not per-token text. "Through the autoencoder" — the autoencoder never sees text. "Through a CLIP-score term in the loss" — the loss is the flow-matching loss alone.
- Review cards:
  - Latent size for f = 8, 4 channels at 512² → 64×64×4 = 16,384 values.
  - DiT tokens → (H/(f·p)) × (W/(f·p)).
  - What would happen to attention cost if you halved the patch size? → Tokens ×4, attention-score FLOPs ×16, projection and MLP FLOPs ×4.
  - Why can't diffusion training fix blurry small text from the autoencoder? → The decoder sets the quality ceiling for every sample.
  - What does FID not measure? → Prompt adherence.
- Build: `ditCost({H, W, frames, fSpatial, fTime, patch, layers, width})` returning tokens and forward FLOPs per step. Auto-check: reference table of six configurations within 1%; property tests: tokens scale by 4 when H and W double, attention-score FLOPs by 16, projection and MLP FLOPs by 4. (~45 min)
- Sources: Rombach et al. 2021, "High-Resolution Image Synthesis with Latent Diffusion Models", arXiv:2112.10752. Peebles, Xie 2022, "Scalable Diffusion Models with Transformers", arXiv:2212.09748. Esser et al. 2024, arXiv:2403.03206. Heusel et al. 2017, "GANs Trained by a Two Time-Scale Update Rule Converge to a Local Nash Equilibrium", arXiv:1706.08500 (FID). Hessel et al. 2021, "CLIPScore: A Reference-free Evaluation Metric for Image Captioning", arXiv:2104.08718. Wallace et al. 2023, "Diffusion Model Alignment Using Direct Preference Optimization", arXiv:2311.12908.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `gen` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `gen` lessons, so there is one exam. Prerequisite tracks: `math`, `tf`, `dl`, `llm`.
  - Spine: 5 lessons; 7 items from prerequisite tracks, 17 from `gen`.
  - Elite path: 6 lessons; 7 items from prerequisite tracks, 17 from `gen`.
  - With `gen.gan` started too: 7 lessons; 7 items from prerequisite tracks, 17 from `gen`.
- Objectives covered: all spine objectives of `gen`; `gen.flow-matching` O2 for elite learners; earlier tracks: `math.kl` (closed-form KL), `math.mle` (forward KL), `tf.sampling` (temperature vs guidance), `llm.scaling-laws` (compute estimates), `dl.training-diagnostics` (reading a loss curve).
- Sample items:
  1. [derivation-to-number] Encoder outputs μ = 0, σ = 2 for one latent dimension. KL to N(0, 1)? → ½(0 + 4 − 1 − ln 4) = ½(3 − 1.386) = **0.807 nats**.
  2. [find-the-bug] A DDPM sampler loop: `for t in range(T): x = step(model, x, t)` with `step` implementing the reverse update. → **The loop runs t upwards; reverse sampling must run from T − 1 down to 0.**
  3. [short design answer] A product team wants 1024² images in under 1 second on one GPU; the current model takes 50 steps with CFG at 45 ms per forward pass. Give the current latency and a plan. Rubric: computes 50 × 2 × 45 ms = 4.5 s; proposes step reduction (distillation or solver), guidance distillation or batched CFG, and states the quality checks (FID plus human preference on a fixed prompt set); a strong answer reaches < 1 s with arithmetic (e.g. 8 distilled steps × 1 pass × 45 ms = 0.36 s).

