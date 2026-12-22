# Vision and multimodal (`mm`)
Phase: 6 · Lessons: 7 · Core hours: 11.1 · Spine hours: 7.0

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Most AI products now take images, screenshots, documents or audio as input, and the models behind them are transformers that turn those inputs into tokens. An engineer who cannot count visual tokens cannot budget a VLM's context or KV cache; one who does not know how CLIP was trained cannot predict where zero-shot classification fails; one who has not run a blind baseline cannot tell whether a VLM looks at the image at all. The track builds from patches-as-tokens to contrastive alignment to the encoder–projector–LLM recipe, with token arithmetic and evaluation at every step.

## What it leaves out, and why
- **Classic computer-vision pipelines** (SIFT, HOG, hand-built features, bag of visual words). Learned features replaced them; nothing in current practice depends on them.
- **The CNN architecture zoo** (VGG, Inception, EfficientNet, MobileNet variants). `dl.cnn` and `dl.residuals` cover convolution and residual nets; here CNNs appear only as the baseline ViT is compared against, and ConvNeXt as evidence that training recipes matter as much as architecture.
- **Detection and segmentation engineering** (anchors, feature pyramids, Mask R-CNN, the YOLO lineage). One elective lesson covers set prediction, IoU and promptable segmentation; specialist detail is for a CV-specialist course.
- **3D vision, NeRF and Gaussian splatting, pose and optical flow.** Specialist areas that a multimodal LLM engineer does not need.
- **Speech synthesis internals** (vocoders, prosody models). The audio elective covers speech as tokens and the latency budget of voice agents; synthesis architectures change too fast to be worth the hours.

## Entry and exit
- Requires: `dl.cnn`, `dl.residuals`, `tf.embeddings`, `tf.attention`, `tf.transformer-block`, `tf.positional`, `tf.tokenization`, `tf.kv-cache`, `llm.sft`, `ml.logistic-regression`, `ml.evaluation`, `math.entropy`, `evals.statistics`, `gen.vae`
- Exit competences (§1 has no explicit vision row; these extend the rows named):
  - Implement ViT patch embedding and the symmetric contrastive loss from scratch (§1 *Language models*: implementing core architectures from scratch).
  - Compute visual token counts and the KV-cache memory they add to a VLM (§1 *Language models*: KV-cache memory; *AI engineering*: budget cost and latency).
  - Evaluate a VLM against a blind baseline with confidence intervals (§1 *AI engineering*: ship with an eval suite and a measured baseline).
  - Predict where CLIP-style zero-shot classification fails and test for it (§1 *AI engineering*: measured baseline).

## Lessons

### `mm.vit` — Images as tokens: the Vision Transformer
- Path: spine
- Promise: Turn an image into patch tokens, compute a ViT's token count and attention cost, and say when a CNN's built-in assumptions still win.
- Minutes: read 20 · practice 25
- Prerequisites: `dl.cnn`, `tf.transformer-block`, `tf.positional`, `tf.embeddings`
- Objectives:
  - O1: Compute patch-token count and patch dimension for an image size and patch size.
  - O2: Implement patch embedding as reshape + linear and as a strided convolution, and show they are equal.
  - O3: Predict how attention FLOPs scale when the patch size halves.
  - O4: Explain why ViTs trail CNNs on small datasets and match or beat them with large-scale pretraining.
  - O5: Fine-tune a ViT at a higher resolution by interpolating its position embeddings.
- Hook: Trained on ImageNet's 1.3 million images, the original ViTs lost to ResNets of similar size; pretrained on 300 million images, they won (Dosovitskiy et al. 2020).
- Socratic sequence:
  1. Q: A transformer takes a sequence of vectors. Make each pixel of a 224×224×3 image a token. How many tokens, and how many attention scores per head per layer? → 50,176 tokens; about 2.5 × 10⁹ scores. Wrong: "fine, LLMs handle long contexts" → Follow-up: GPT-2's context is 1,024 tokens. How many times longer is this, and how many times more attention scores?
  2. Q: Cut the image into 16×16 patches instead. How many tokens, and how many numbers in each flattened patch? → 196 tokens of 768 values. Wrong: "196 tokens of 256 values" → Follow-up: each pixel has three channels. How many numbers are in a 16×16×3 block?
  3. Q: You apply one linear layer, with the same weights, to every flattened patch. Which convolution computes exactly the same thing? → Kernel 16×16, stride 16, D output channels. Wrong: "a 3×3 convolution" → Follow-up: how many input pixels does each output of a 3×3 kernel see, and do neighbouring outputs overlap?
  4. Q: A CNN's 3×3 kernel lets only neighbouring pixels interact in early layers, with the same weights everywhere. What does a ViT assume about which patches interact in layer 1? → Nothing; any patch can attend to any. On 10,000 labelled images, which do you expect to generalise better at equal size? → The CNN. Wrong: "the ViT, attention is more expressive" → Follow-up: if a model must learn from examples that nearby pixels matter more, where do those examples come from when you only have 10,000?
  5. Q: You trained at 224 with a 14×14 grid of learned position embeddings and now fine-tune at 384 with the same patch size. How many patches, and what do you do with the position embeddings? → 24×24 = 576 patches; resize the 14×14 grid of embeddings to 24×24 by 2D interpolation. Wrong: "copy the 196 trained embeddings to the first 196 positions and initialise the rest at random" → Follow-up: in raster order, embedding 195 meant the image's bottom-right corner. In a 24-wide grid, which row and column does position 195 fall on?
- Outline:
  - An image becomes (H/P)(W/P) tokens of dimension P²C through one linear projection; 224² at P = 16 gives 196 tokens of 768 values.
  - Patch embedding is a convolution with kernel = stride = P.
  - Locality and translation equivariance are free sample efficiency for a CNN; a ViT learns them from data, and its early layers end up attending mostly locally.
  - Tokens grow as 1/P² and attention cost as 1/P⁴: resolution and patch size are the compute budget.
  - Position embeddings live on a 2D grid; a new resolution means interpolating them.
  - CLS token or mean pooling; extra "register" tokens absorb the high-norm artefact tokens large ViTs otherwise create (Darcet et al.).
  - CNNs still win on small data and some latency-bound edge deployments; ConvNeXt shows a CNN with a modern training recipe closes most of the gap.
- Lab: `conv-kernel` in patch mode (`vit-tokens`). Predict first: a 224×224 image is cut into 16×16 patches by a stride-16 convolution. How many tokens, and by what factors do the token count and the attention FLOPs grow when the patch shrinks to 8? Then set kernel and stride to the patch size and read the token count (196; 784 at patch 8, so 4× the tokens and 16× the attention FLOPs).
- Practice (hardest first):
  1. [derivation-to-number] (O1) A ViT with patch 14 at 336×336, hidden size 1024, with a CLS token. Tokens in the sequence? Parameters in the patch embedding including bias? → 24² + 1 = **577 tokens**; patch dim 14·14·3 = 588; 588 × 1024 + 1024 = **603,136 parameters**.
  2. [numeric] (O3) Halving the patch size at fixed resolution multiplies attention-score FLOPs by? → **16.**
  3. [find-the-bug] (O2) Pick the line. `x` has shape (B, C, H, W) and is contiguous.
     ```
     1 B, C, H, W = x.shape
     2 x = x.reshape(B, C, H // P, P, W // P, P)
     3 x = x.permute(0, 2, 3, 4, 1, 5)
     4 x = x.reshape(B, (H // P) * (W // P), C * P * P)
     5 tokens = x @ W_embed            # W_embed: (C*P*P, D)
     ```
     → **Line 3**: the permutation must be `(0, 2, 4, 1, 3, 5)` so each token holds one patch's pixels; this one mixes rows of different patches. Distractors: line 2, "reshape fails on non-contiguous memory" — x is contiguous here. Line 4, "should be `view`" — `reshape` is correct after a permute. Line 5, "position embeddings are missing" — they are added after patchify, not inside it.
  4. [choice] (O4) You train from scratch on 10,000 labelled medical images at equal parameter count. Which architecture is likely to do better? → **A CNN: its locality prior substitutes for data.** Distractors: "A ViT, attention is more expressive" — expressivity is not the bottleneck at small data. "The same" — the original ViT results show strong dependence on data size. "A ViT with more heads" — heads do not add the missing prior.
  5. [free recall] (O5) How do you fine-tune a 224-trained ViT/16 at 384? → Keep P = 16, use 24×24 patches, interpolate the 14×14 position-embedding grid to 24×24.
- Review cards:
  - Tokens for 224², P = 16 → 196 (+1 CLS).
  - Patch embedding as a convolution → kernel P, stride P, D output channels.
  - What would happen to attention cost if you went from P = 16 to P = 8? → ×16.
  - Why do ViTs need more data than CNNs? → No built-in locality or translation equivariance; they learn it from examples.
  - Higher-resolution fine-tuning → interpolate position embeddings.
- Build: ViT-tiny in PyTorch, trained on CIFAR-10. Auto-check: conv patchify equals reshape patchify (max abs diff < 1e-5) on random inputs; shape tests on non-square images; test accuracy above the reference run's minus 3 points within a 15-minute GPU budget. (~120 min)
- Sources: Dosovitskiy et al. 2020, "An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale", arXiv:2010.11929. Touvron et al. 2020, "Training data-efficient image transformers & distillation through attention", arXiv:2012.12877. Darcet et al. 2023, "Vision Transformers Need Registers", arXiv:2309.16588. Liu et al. 2022, "A ConvNet for the 2020s", arXiv:2201.03545.

### `mm.self-supervised` — Image features without labels, and the collapse every method must prevent
- Path: elite
- Promise: Explain how contrastive, self-distillation and masked-image objectives each avoid representation collapse, and choose a pretrained backbone and an evaluation protocol for a downstream task.
- Minutes: read 20 · practice 22
- Prerequisites: `mm.vit`, `math.entropy`
- Objectives:
  - O1: Name representation collapse and the mechanism each method uses against it: negatives, a stop-gradient (with an EMA teacher in BYOL and DINO), or reconstruction.
  - O2: Compute the encoder's visible-patch count and attention-cost reduction for a masked autoencoder at a given mask ratio.
  - O3: Choose between linear probing, k-NN and fine-tuning for a label budget, and interpret a gap between them.
  - O4: Predict which augmentations a contrastive method depends on.
- Hook: Train a network to map two augmented crops of one image to the same vector and it finds the zero-effort answer within minutes: map every image to the same vector.
- Socratic sequence:
  1. Q: Minimise the distance between the embeddings of two augmentations of the same image. What is the loss of an encoder that outputs the zero vector for every input? → Zero, the minimum. Wrong: "it learns augmentation-invariant features" → Follow-up: which term of this loss would be higher for the constant encoder than for a good one?
  2. Q: Add a term that pushes embeddings of different images apart. With SimCLR's batch of N images and two views each, how many negatives does each view have? → 2N − 2. Wrong: "N − 1, the other images" → Follow-up: each of the other N − 1 images contributes two views. How many views in the batch are neither this one nor its positive? At N = 8, are those negatives likely to be hard? → No; there are few of them and most are already far apart, which is why contrastive methods want large batches.
  3. Q: SimSiam has no negatives and no momentum teacher. Both views go through the same encoder; a small predictor head maps one view's embedding toward the other's, and the other branch gets a stop-gradient, so it is treated as a constant target. Predict: remove the stop-gradient. What happens to the spread of embeddings? → It collapses: the per-dimension standard deviation of the normalised outputs falls toward zero and the features become useless (Chen and He 2020). The stop-gradient is what holds it up. BYOL and DINO keep a stop-gradient and also make the target branch an exponential moving average of the online one. Wrong: "nothing changes, the predictor head already breaks the symmetry" → Follow-up: with gradients flowing into both branches, what is the cheapest way to make the two outputs equal for every pair of views?
  4. Q: A third method masks 75% of patches and reconstructs the missing pixels. Can a constant output score well? → No; it must predict the content. How many of 196 patches does the encoder process? → 49. Wrong: "196, the encoder needs the whole grid" → Follow-up: the masked patches are dropped before the encoder, not replaced by a token; the decoder handles them. How many remain at a 75% mask ratio?
  5. Q: Self-distillation (DINO) trains features to match a teacher's distribution over learned prototypes, close to a soft class assignment. Masked reconstruction (MAE) trains features to predict pixels. Predict from the objectives: which gives the better linear probe on ImageNet, and which gains more from full fine-tuning? → Self-distillation gives the better linear probe, because its target is already class-like. Reconstruction features hold pixel-level detail that one linear layer maps to classes less well; full fine-tuning closes or reverses the gap. Wrong: "masked reconstruction, it solves the harder task" → Follow-up: the probe is a single linear layer on frozen features. Which target trained the features to be linearly separable by class? The lesson then states what each objective rewards.
- Outline:
  - Collapse is the default solution of any "make two views agree" objective.
  - Contrastive (SimCLR): negatives from the batch prevent collapse; large batches and strong crop and colour augmentation matter.
  - Self-distillation (BYOL, DINO): EMA teacher plus stop-gradient, with centring and sharpening in DINO; no negatives.
  - Masked image modelling (MAE): reconstruct masked pixels; the encoder sees only visible patches, which makes pretraining cheap.
  - Linear probe and k-NN measure features as they are; fine-tuning measures what they can become. Report both.
  - DINOv2-class backbones are a strong default for dense and retrieval tasks; which pretraining objective is best for VLM encoders is still argued.
- Lab: Worked prediction. Predict first: in SimSiam-style training, the per-dimension standard deviation of normalised embeddings with and without the stop-gradient after 20 epochs. Reveal: about $1/\sqrt d$ with it; near zero without it.
- Practice (hardest first):
  1. [numeric] (O2) MAE on ViT/16 at 224², mask ratio 75%. Patches seen by the encoder, and the reduction factor in encoder self-attention FLOPs versus all patches? → **49 patches; 16×** ((196/49)²).
  2. [numeric] (O1) SimCLR with batch N = 512, two views each. Negatives per view? → **1,022.**
  3. [choice] (O1) What prevents collapse in DINO? → **An EMA teacher with a stop-gradient, plus centring and sharpening of the teacher's outputs.** Distractors: "A large batch of negatives" — that is SimCLR. "Pixel reconstruction" — that is MAE. "Weight decay" — it does not prevent collapse.
  4. [short design answer] (O3) You have 2,000 labelled defect images and 2 million unlabelled factory images. Plan the first two weeks. Rubric: starts from a strong general backbone with linear-probe and k-NN baselines; considers in-domain self-supervised continuation only if the baseline shows a domain gap; fine-tunes with a held-out split by production line, not by image; reports linear probe and fine-tune numbers with confidence intervals.
  5. [choice] (O4) You train SimCLR with random crops but no colour jitter. What happens to the linear probe? → **It drops sharply: two crops of one image share a colour histogram, so the network can match views by colour alone.** Distractors: "Little change; crops carry the signal" — Chen et al. found crops and colour distortion together were the critical pair. "Collapse to a constant" — the negatives still prevent collapse. "Higher accuracy, since colour is informative" — the colour shortcut solves the pretext task without learning shapes or objects.
- Review cards:
  - What does any "make two views agree" loss converge to without a counter-measure? → A constant embedding (collapse).
  - Three anti-collapse mechanisms → negatives; a stop-gradient, often with an EMA teacher; reconstruction.
  - What would happen if you removed SimSiam's stop-gradient? → Collapse.
  - Linear probe vs fine-tune → features as they are vs features as a starting point.
- Build: SimSiam on CIFAR-10 for 20 epochs, with and without the stop-gradient. Auto-check: the logged per-dimension standard deviation of normalised embeddings exceeds $0.5/\sqrt d$ with the stop-gradient and falls below $0.1/\sqrt d$ without; k-NN accuracy above the reference run's minus 5 points. (~90 min)
- Sources: Chen et al. 2020, "A Simple Framework for Contrastive Learning of Visual Representations", arXiv:2002.05709. Grill et al. 2020, "Bootstrap your own latent", arXiv:2006.07733. Chen, He 2020, "Exploring Simple Siamese Representation Learning", arXiv:2011.10566. Caron et al. 2021, "Emerging Properties in Self-Supervised Vision Transformers", arXiv:2104.14294. He et al. 2021, "Masked Autoencoders Are Scalable Vision Learners", arXiv:2111.06377. Oquab et al. 2023, "DINOv2: Learning Robust Visual Features without Supervision", arXiv:2304.07193.

### `mm.clip` — CLIP: align images and text with a batch-sized classification problem
- Path: spine
- Promise: Implement the symmetric contrastive loss, build a zero-shot classifier from text prompts, and predict how batch size and temperature change training.
- Minutes: read 22 · practice 32
- Prerequisites: `mm.vit`, `tf.embeddings`, `math.entropy`, `ml.logistic-regression`
- Objectives:
  - O1: Implement the symmetric InfoNCE loss over an N×N similarity matrix.
  - O2: Compute the loss at initialisation (uniform logits): ln N.
  - O3: Build a zero-shot classifier from class-name prompts and predict the effect of prompt ensembling.
  - O4: Explain what the learned temperature does and why it is clipped.
  - O5: Contrast the softmax loss (CLIP) with the sigmoid loss (SigLIP) in batch-size dependence and communication.
  - O6: Name CLIP's known failure modes (counting, spatial relations, typographic attacks) and write a test for one.
- Hook: CLIP matched a supervised ResNet-50 on ImageNet zero-shot without training on one ImageNet label; its only task was to find, in a batch of 32,768 image–caption pairs, which caption belongs to which image.
- Socratic sequence:
  1. Q: You have 400 million (image, caption) pairs from the web and no class labels. Take a batch of 4 pairs. Describe a classification task with a known right answer for every image. → For each image, pick which of the 4 captions is its own; and for each caption, its image. Wrong: "generate each image's caption word by word" → Follow-up: one photo of a dog has thousands of valid captions. Must the model produce the exact words, or only tell its own caption from the other three?
  2. Q: Before training, every image–caption logit is equal. What is the cross-entropy of one row at N = 4? At N = 32,768? → ln 4 = 1.386; ln 32,768 = 10.40. Wrong: "zero, nothing has been learned yet" → Follow-up: what probability does a uniform guess assign to the correct caption, and what is −log of that?
  3. Q: Training runs on 64 GPUs with 512 pairs each. If each GPU computes the loss on its own 512 pairs, how many negatives does an image see? With an all-gather of embeddings first? → 511; 32,767. Wrong: "32,767 either way, the global batch is the batch" → Follow-up: without the all-gather, which embeddings can GPU 0's loss compare against? Which gives a harder and more informative task? → The gathered one.
  4. Q: After training you need a 1,000-class ImageNet classifier and have no labels. What do you send through the text encoder, and how do you decide the class of an image? → One prompt per class ("a photo of a {class}"); pick the class whose text embedding has the highest cosine similarity with the image embedding. Wrong: "fine-tune a classification head" → Follow-up: with zero labels, what would you fine-tune it on?
  5. Q: Predict: shown a photo of an apple with a paper label reading "iPod" stuck to it, what does zero-shot CLIP predict? → "iPod". Wrong: "apple, the fruit fills most of the pixels" → Follow-up: web captions often repeat text visible in the photo. What has CLIP been trained to match when an image contains a word? The lesson then explains why: it learned from captions, which often describe text in the image.
- Outline:
  - Two encoders produce L2-normalised embeddings; the N×N cosine similarities are multiplied by a learned logit scale.
  - Loss = mean of cross-entropy over rows (image → text) and columns (text → image); each row is an N-way classification whose negatives come from the batch.
  - Bigger batches mean more and harder negatives, and the softmax needs every embedding, hence the all-gather.
  - Temperature: a learned log-scale, initialised at 1/0.07 and clipped at 100 so training stays stable.
  - Zero-shot: the text embeddings of class prompts become the weights of a linear classifier; averaging over several templates helps.
  - SigLIP replaces the softmax with independent sigmoid terms per pair: no global normalisation, good results at smaller batches, chunked computation.
  - Known failures: counting, spatial relations, bag-of-words behaviour, typographic attacks (Goh et al.).
  - CLIP-family encoders are the vision tower inside most VLMs (`mm.vlm`).
- Lab: `clip-contrastive`. Predict first: lower the temperature from 0.07 to 0.01 on a fixed 16×16 similarity matrix. Does the loss on the hardest negative's row rise or fall, and does the gradient concentrate on fewer negatives or spread over more? Then move the temperature and batch-size sliders.
- Practice (hardest first):
  1. [derivation-to-number] (O1) N = 4. Image 1's row of scaled logits is [5, 2, 1, 1], correct caption at index 0. Image-to-text cross-entropy for that row? → −ln(e⁵ / (e⁵ + e² + 2e)) = −ln(148.41 / 161.24) = **0.083 nats** (tolerance ±0.002).
  2. [numeric] (O2) Loss at initialisation with uniform logits and N = 32,768. → ln 32,768 = **10.40 nats** (tolerance ±0.01).
  3. [find-the-bug] (O1) Pick the line.
     ```
     1 img = F.normalize(img_enc(x), dim=-1)
     2 txt = F.normalize(txt_enc(t), dim=-1)
     3 logits = img @ txt.T * logit_scale.exp()
     4 labels = torch.arange(N)
     5 loss = F.cross_entropy(logits, labels)
     6 loss = loss + F.cross_entropy(logits, labels)   # text -> image
     ```
     → **Line 6**: the text-to-image term needs `logits.T`, and the sum should be halved. Distractors: line 3, "should divide by `exp`" — logit_scale stores the log of the inverse temperature, so multiplying is right. Line 4, "labels must be one-hot" — `cross_entropy` takes class indices. Line 1, "normalising the wrong dimension" — −1 is the feature dimension.
  4. [choice] (O5) 64 GPUs × 512 pairs per GPU, loss computed per GPU without gathering. How many negatives does each image have? → **511.** Distractors: "32,767" — assumes the embeddings are gathered. "4,095" — the count for 8 GPUs with a gather. "0" — the batch supplies negatives on each GPU.
  5. [short design answer] (O3) A zero-shot CLIP classifier on 50 product categories gets 41% top-1. List three changes in order of cost and how you would measure each. Rubric: prompt templates and ensembling first; class-name disambiguation (synonyms, removing ambiguous names); few-shot linear probe on a handful of labels per class; fine-tuning last. Each measured on a held-out labelled set with a confidence interval.
  6. [short design answer] (O6) Write a test of CLIP's counting. Rubric: images of 1 to 6 copies of one object, with background and object size balanced across counts; prompts "a photo of k <objects>" for k = 1–6; zero-shot accuracy per true count against the 1/6 chance rate, each with an interval; a control showing the object itself is recognised at every count.
  7. [choice] (O5) SigLIP replaces CLIP's softmax loss with a sigmoid loss on each image–text pair. What does that remove? → **The normalisation over the whole batch: each pair is an independent binary label, so no row needs a denominator over every caption, devices can exchange text embeddings in chunks, and small batches work well.** Distractors: "The negatives" — every mismatched pair is still a negative. "The temperature" — SigLIP keeps a learned temperature and adds a learned bias. "Paired data" — it still trains on image–text pairs.
  8. [free recall] (O4) What does CLIP's learned temperature control, and why is it clipped? → It scales the cosine similarities before the softmax, so it sets how sharply the loss separates the matching pair from the rest; the logit scale is capped at 100 because larger values destabilised training.
- Review cards:
  - CLIP loss → symmetric cross-entropy over rows and columns of the N×N similarity matrix.
  - Loss at initialisation → ln N.
  - Why does CLIP training all-gather embeddings? → Every other example in the global batch is a negative; without gathering each GPU sees only its own.
  - What would happen to zero-shot accuracy if you dropped the prompt template and used bare class names? → It usually drops; captions rarely consist of a bare noun, so templates match the training distribution better.
  - SigLIP vs CLIP → sigmoid per pair, no batch-wide softmax.
- Build: Symmetric CLIP loss and a zero-shot evaluator. Auto-check: loss on uniform logits equals ln N within 1e-5; property tests: the loss is symmetric under swapping image and text inputs, and invariant to jointly permuting the batch; zero-shot accuracy of a provided frozen encoder on a small labelled set matches the reference within 1 point. (~60 min)
- Sources: Radford et al. 2021, "Learning Transferable Visual Models From Natural Language Supervision", arXiv:2103.00020. van den Oord, Li, Vinyals 2018, "Representation Learning with Contrastive Predictive Coding", arXiv:1807.03748. Zhai et al. 2023, "Sigmoid Loss for Language Image Pre-Training", arXiv:2303.15343. Goh et al. 2021, "Multimodal Neurons in Artificial Neural Networks", Distill.

### `mm.vlm` — Vision-language models: an image encoder, a projector, and an LLM
- Path: spine
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Which connector and resolution scheme open models use changes yearly; the token and memory arithmetic does not.
- Promise: Design a VLM's image pathway, compute its visual token budget and KV cost, and choose a training recipe and an evaluation that would catch hallucination.
- Minutes: read 24 · practice 25
- Prerequisites: `mm.clip`, `llm.sft`, `tf.kv-cache`, `evals.statistics`
- Objectives:
  - O1: Compute visual tokens per image under fixed-resolution and tiled schemes, and the KV-cache memory they add.
  - O2: Compare connectors (MLP projector, cross-attention, resampler) by token count and what detail they keep.
  - O3: Order the standard training recipe and justify each stage and each frozen component.
  - O4: Diagnose language-prior hallucination with a blind baseline and a balanced presence probe.
  - O5: Choose resolution and tiling for document reading versus natural-image questions.
- Hook: A 2×2-tiled screenshot plus a thumbnail costs 2,880 tokens before the user types a word; ten of them in an agent's history cost 28,800.
- Socratic sequence:
  1. Q: A CLIP image encoder gives 576 patch embeddings of width 1,024. Your LLM's width is 4,096. What is the smallest trainable component that lets the LLM read those embeddings as if they were tokens? → A projection from 1,024 to 4,096 (linear or a 2-layer MLP) applied to each patch. Wrong: "retrain the LLM to accept 1,024-wide inputs" → Follow-up: the LLM's first layer expects 4,096 numbers per token. What is the smallest learned map from 1,024 numbers to 4,096?
  2. Q: Each image is now 576 tokens. A screenshot split into 2×2 tiles plus a thumbnail, each encoded separately: how many tokens? Ten screenshots? → 2,880; 28,800. Wrong: "576, tiling only splits the same image" → Follow-up: each of the four tiles and the thumbnail passes through the encoder on its own. How many encoder outputs is that?
  3. Q: The LLM has 32 layers, 8 KV heads of dimension 128, bf16. KV-cache bytes for one tiled screenshot? → 2 × 32 × 8 × 128 × 2 = 131,072 B per token × 2,880 ≈ 377 MB. Wrong: "images are free once encoded" → Follow-up: does the LLM attend to image tokens at every layer during decoding? What must it keep for each?
  4. Q: A resampler compresses every image to 64 learned query tokens. Which task suffers more: "describe this photo" or "what is the invoice total"? → The invoice: small text needs many pixels and many tokens. Wrong: "the description, it needs the whole scene" → Follow-up: the total is in 8-point type in one corner of a scanned page. How much of 64 tokens' capacity can go to that corner?
  5. Q: Your VLM says "yes" to "Is there a dog?" on 80% of images that contain no dog. Before changing the model, which experiment shows whether it uses the image at all? → Ask the same questions with the image removed (a blind baseline), and measure the yes-rate on a set balanced between present and absent objects. Wrong: "fine-tune on more images without dogs" → Follow-up: that changes the model before you know the cause. Which measurement shows whether the answer depends on the image at all? The lesson then names the language prior.
- Outline:
  - Late fusion: a (mostly frozen) vision encoder, a projector, visual tokens interleaved with text in the LLM.
  - An MLP projector keeps every patch; cross-attention with a Perceiver-style resampler compresses to a fixed count (Flamingo uses 64). The trade is detail against tokens.
  - Recipe: (1) train the projector on image–caption pairs with both towers frozen, so the new layer learns the mapping without damaging either; (2) instruction-tune projector and LLM on multimodal conversations, sometimes the vision encoder at a low learning rate; (3) preference tuning against hallucination. Data quality dominates architecture choices at this scale.
  - Resolution: reading documents needs pixels. Any-resolution tiling and token merging (pooling, pixel shuffle) trade tokens for legibility.
  - Native resolution: encode each image at its own size and aspect ratio with a variable number of patches instead of resizing to a square. NaViT packs patches from several images into one sequence; Qwen2-VL passes a variable token count to the LLM and gives each visual token time, height and width positions (M-RoPE).
  - Video multiplies the budget: tokens per frame × frames sampled. A 10-minute clip at 2 frames per second and 256 tokens per frame is 307,200 tokens, so video models pool tokens across neighbouring frames.
  - Hallucination from the language prior: the LLM answers what is usually true. Blind baselines score far above chance on many VQA benchmarks (Goyal et al. built VQA v2 to reduce this); balanced object-presence probes (POPE) measure it.
  - Early fusion, where images are tokens in the LLM's own vocabulary, is the next lesson; many open VLMs use the late-fusion recipe above.
- Lab: Worked prediction. Predict first: how many 576-token images fit in a 32,768-token context with 2,048 reserved for text, and how much KV memory those image tokens take for the model above. Then compute both and compare with the reveal (53 images; 30,528 tokens × 131,072 B ≈ 4.0 GB).
- Practice (hardest first):
  1. [derivation-to-number] (O1) The LLM above (32 layers, 8 KV heads, head dim 128, bf16). One image as 2×2 tiles + thumbnail at 576 tokens each. KV-cache bytes for the image tokens? → 2,880 × 131,072 = **377,487,360 B ≈ 377 MB** (tolerance ±1%).
  2. [numeric] (O1) 32,768-token context, 2,000 tokens reserved for text, 576 tokens per image. Maximum whole images? → floor(30,768 / 576) = **53.**
  3. [ordering] (O3) Order the training stages: instruction-tune projector and LLM on multimodal conversations; choose or pretrain a contrastive vision encoder; preference-tune against hallucination; train the projector on captions with both towers frozen. → Vision encoder → projector on captions → instruction tuning → preference tuning.
  4. [choice] (O4) Your VLM answers "yes" to "Is there a dog?" on 80% of dog-free images. Best first diagnostic? → **Run the same questions without images and on a balanced present/absent probe; measure the yes-rate on absent objects.** Distractors: "Increase resolution" — the dog is absent, not small. "Add projector layers" — capacity is not the evidence here. "Lower the sampling temperature" — a systematic yes-bias is not sampling noise.
  5. [short design answer] (O2, O5) Choose an architecture and resolution for extracting fields from scanned invoices. Rubric: high-resolution tiling or a native-resolution encoder with the token budget computed; considers an OCR-plus-LLM pipeline as the baseline to beat; evaluates field-level exact match on held-out vendors with confidence intervals; names a failure to probe (small totals, rotated scans); picks an MLP projector that keeps every patch token rather than a 64-query resampler, which compresses small print away.
- Review cards:
  - Visual tokens for CLIP ViT-L/14 at 336² → 576.
  - What would happen to KV memory if you tiled every image 2×2 plus a thumbnail? → ×5 per image.
  - Why freeze both towers in stage 1? → The randomly initialised projector would send large gradients into the pretrained encoder and LLM; freezing lets it learn the mapping first.
  - Blind baseline → same questions, no image; measures how much the language prior alone answers.
  - MLP projector vs resampler → every patch kept vs a fixed small token count.
- Build: Evaluate an open VLM on 200 yes/no object questions balanced by presence, plus the same questions with the image removed. Report accuracy and the yes-rate on absent objects, each with a Wilson 95% interval. Auto-check: output JSON schema; balance of the question set; the grader recomputes the intervals with a reference function and compares. (~90 min)
- Sources: Alayrac et al. 2022, "Flamingo: a Visual Language Model for Few-Shot Learning", arXiv:2204.14198. Liu et al. 2023, "Visual Instruction Tuning", arXiv:2304.08485. Liu et al. 2023, "Improved Baselines with Visual Instruction Tuning", arXiv:2310.03744. Jaegle et al. 2021, "Perceiver: General Perception with Iterative Attention", arXiv:2103.03206. Goyal et al. 2017, "Making the V in VQA Matter", arXiv:1612.00837. Li et al. 2023, "Evaluating Object Hallucination in Large Vision-Language Models", arXiv:2305.10355. Dehghani et al. 2023, "Patch n' Pack: NaViT, a Vision Transformer for any Aspect Ratio and Resolution", arXiv:2307.06304. Wang et al. 2024, "Qwen2-VL: Enhancing Vision-Language Model's Perception of the World at Any Resolution", arXiv:2409.12191.

### `mm.native` — Native multimodal models: one token stream for every modality
- Path: elite
- Promise: Explain how images and audio become discrete tokens inside one autoregressive model, compute the token cost of each choice, and say what early fusion can do that late fusion cannot.
- Minutes: read 20 · practice 20
- Prerequisites: `mm.vlm`, `gen.vae`, `tf.tokenization`
- Objectives:
  - O1: Compute tokens per image and bits per image for a VQ tokenizer with codebook size K and downsampling f.
  - O2: Implement the straight-through estimator and the codebook and commitment losses of VQ-VAE.
  - O3: Contrast early fusion and late fusion in what they can generate and in training stability.
  - O4: Compute token rates for a residual-VQ audio codec and compare them with text.
- Hook: A 256×256 image through a VQ tokenizer with 16× downsampling and an 8,192-entry codebook becomes 256 tokens, 3,328 bits, from 1,572,864 bits of raw pixels.
- Socratic sequence:
  1. Q: An LLM samples its output from a softmax over a vocabulary. For the same softmax to emit an image, what must an image become? → A sequence of integers from a finite codebook. Wrong: "a vector of pixel values the softmax predicts directly" → Follow-up: a softmax gives a distribution over a finite list. How many distinct 256×256 RGB images are there?
  2. Q: An encoder turns a 256×256 image into a 16×16 grid of vectors; each vector is replaced by its nearest entry in an 8,192-entry codebook. Tokens per image, and bits per image? → 256 tokens × 13 bits = 3,328 bits. Wrong: "8,192 bits" → Follow-up: how many bits does one index into 8,192 entries need, and how many indices does one image have?
  3. Q: Choosing the nearest codebook entry is an argmin. What gradient does the reconstruction loss send back to the encoder through it? → None. So what do you do? → Copy the decoder's input gradient straight to the encoder's output (straight-through), and add losses that pull codebook entries and encoder outputs toward each other. Wrong: "argmin has gradient zero, that's fine" → Follow-up: if the gradient is zero, which encoder weights change during training?
  4. Q: An audio codec emits 75 frames per second with 8 codebooks per frame. Tokens per second? Speech runs at about 3 text tokens per second. Ratio? → 600; about 200×. Wrong: "75, one per frame" → Follow-up: each frame carries one index from each of 8 codebooks, and each index is a token. How many per second?
  5. Q: Predict: put image tokens and text tokens in one vocabulary and train one transformer on mixed sequences. Name one thing it can do that a LLaVA-style model cannot without an extra decoder. → Generate images (interleaved with text) as ordinary tokens. Wrong: "answer questions about images" → Follow-up: a LLaVA-style model already does that. What can its output vocabulary not contain? The lesson then covers the costs: token counts and reported training instabilities.
- Outline:
  - VQ-VAE: nearest-codebook quantisation; straight-through gradient; codebook loss and commitment loss with stop-gradients on opposite sides.
  - Codebook collapse (few entries used) and fixes: EMA codebook updates, finite scalar quantisation with no learned codebook.
  - Early fusion: one vocabulary, one transformer, any-to-any generation. Chameleon reports instabilities at scale that needed architectural fixes such as query–key normalisation.
  - Continuous alternatives keep images as continuous latents and attach a diffusion head; whether discrete or continuous image tokens win at scale is not settled.
  - Audio: residual VQ codecs stack several codebooks per frame; token rate = frame rate × codebooks.
- Lab: Worked prediction. Predict first: tokens per second for speech through a 75 Hz, 8-codebook codec, versus the same speech transcribed as text. Reveal: 600 versus about 3.
- Practice (hardest first):
  1. [derivation-to-number] (O1) 512×512 image, f = 16, codebook of 16,384 entries. Tokens and bits? → 32² = **1,024 tokens**; 14 bits each = **14,336 bits**.
  2. [numeric] (O4) A codec at 50 frames/s with 4 residual codebooks of 1,024 entries. Tokens per second and bitrate? → **200 tokens/s; 2,000 bit/s (2 kbps).**
  3. [find-the-bug] (O2) Pick the line.
     ```
     1 z_e = enc(x)
     2 idx = torch.cdist(z_e, codebook).argmin(-1)
     3 z_q = codebook[idx]
     4 z_st = z_q                                   # straight-through
     5 x_hat = dec(z_st)
     6 loss = mse(x_hat, x) + mse(z_q, z_e.detach()) + beta * mse(z_e, z_q.detach())
     ```
     → **Line 4**: must be `z_e + (z_q - z_e).detach()`; as written, no reconstruction gradient reaches the encoder. Distractors: line 6, "the detaches are reversed" — the codebook term detaches the encoder and the commitment term detaches the codebook, which is correct. Line 2, "should be argmax" — this is a distance, not a similarity.
  4. [choice] (O3) What can an early-fusion model do that a late-fusion VLM cannot without adding a decoder? → **Emit images as tokens interleaved with text.** Distractors: "Read images at higher resolution" — resolution depends on the tokenizer or encoder, not on fusion. "Use fewer tokens per image" — VQ tokenizers often use more. "Avoid training instabilities" — early fusion reported more of them, not fewer.
- Review cards:
  - Straight-through estimator → $z_e+\mathrm{sg}(z_q-z_e)$.
  - Bits per VQ image → tokens × log₂ K.
  - What would happen if the straight-through line were dropped? → The encoder receives no reconstruction gradient.
  - Audio token rate → frame rate × number of codebooks.
- Build: none.
- Sources: van den Oord, Vinyals, Kavukcuoglu 2017, "Neural Discrete Representation Learning", arXiv:1711.00937. Esser, Rombach, Ommer 2020, arXiv:2012.09841. Mentzer et al. 2023, "Finite Scalar Quantization: VQ-VAE Made Simple", arXiv:2309.15505. Chameleon Team 2024, "Chameleon: Mixed-Modal Early-Fusion Foundation Models", arXiv:2405.09818. Zeghidour et al. 2021, "SoundStream: An End-to-End Neural Audio Codec", arXiv:2107.03312. Défossez et al. 2022, "High Fidelity Neural Audio Compression", arXiv:2210.13438.

### `mm.dense` — Detection and segmentation as set prediction
- Path: elective
- Promise: Compute IoU and detection precision and recall, explain how bipartite matching removes duplicate boxes, and use a promptable segmenter inside a pipeline.
- Minutes: read 18 · practice 20
- Prerequisites: `mm.vit`, `ml.evaluation`
- Objectives:
  - O1: Compute the IoU of two boxes.
  - O2: Compute precision and recall at an IoU threshold for a small set of predictions.
  - O3: Explain DETR's bipartite matching loss and why it makes non-maximum suppression unnecessary.
  - O4: Design a pipeline from open-vocabulary detection and promptable segmentation, and name its failure modes.
- Hook: Classic detectors output thousands of overlapping candidate boxes and depend on a hand-tuned suppression step; set the threshold wrong and people standing close together disappear.
- Socratic sequence:
  1. Q: A detector outputs three boxes on one person, scores 0.9, 0.85 and 0.8, all overlapping the true box. Scored against one ground-truth box, how many false positives? → Two; duplicates count against you. Wrong: "none, all three cover the right person" → Follow-up: the evaluator matches each ground-truth box to at most one prediction. What happens to the other two? So what did classic detectors add? → Non-maximum suppression.
  2. Q: Boxes [0, 0, 4, 4] and [2, 2, 6, 6] (x1, y1, x2, y2). IoU? → intersection 4, union 28, IoU = 1/7 ≈ 0.143. Wrong: "0.25, intersection over one box's area" → Follow-up: IoU divides by the union. What area do the two boxes cover together?
  3. Q: Now the model always outputs a set of 100 predictions, and the loss first matches each ground-truth object to exactly one prediction, one-to-one. What target does a duplicate prediction get? → "No object", so it is penalised and the model learns not to duplicate. Wrong: "it still matches the same object" → Follow-up: in a one-to-one matching, how many predictions can one object be matched to?
  4. Q: You want "the mask of the thing the user clicked". Besides the image, what input must the model take? → A prompt: a point, box or text. Wrong: "nothing else; segment everything and return the largest mask" → Follow-up: the user clicked the cup, not the table it stands on. Where would the model learn which one? The lesson then shows promptable segmentation.
- Outline:
  - IoU and precision/recall at a threshold; mAP averages precision over recall levels, classes and (in COCO) IoU thresholds.
  - DETR: a fixed set of query slots, Hungarian matching between predictions and objects, set-level loss; no anchors, no suppression.
  - Promptable segmentation (SAM): image encoder run once, light decoder per prompt.
  - Open-vocabulary detection uses CLIP-style text embeddings as class weights.
  - Pipeline failure modes: small objects, crowded scenes, label vocabulary mismatch, latency of the image encoder.
- Lab: Worked prediction. Predict first: which image region does a trained object query attend to in the last decoder layer, the object's centre or its edges? Reveal: provided last-layer decoder attention maps from a trained DETR, which concentrate on the object's extremities, as Carion et al. report.
- Practice (hardest first):
  1. [derivation-to-number] (O1) Boxes [0, 0, 4, 4] and [2, 2, 6, 6]. IoU? → **1/7 ≈ 0.143.**
  2. [numeric] (O2) 3 ground-truth objects; 5 predictions, of which 2 match distinct objects at IoU ≥ 0.5, 1 duplicates an already-matched object, 2 match nothing. Precision and recall at IoU 0.5? → **Precision 2/5 = 0.4; recall 2/3 ≈ 0.667.**
  3. [choice] (O3) Why does DETR not need non-maximum suppression? → **One-to-one matching in the loss gives duplicates a "no object" target.** Distractors: "Its boxes never overlap" — overlap is allowed. "It uses a higher score threshold" — thresholds do not remove duplicates. "Transformers cannot output duplicates" — they can; the loss discourages it.
  4. [short design answer] (O4) Count and outline every forklift in warehouse video at 5 fps on one GPU. Rubric: open-vocabulary detector or fine-tuned detector with labelled frames; promptable segmenter run on detections only; image encoder cost per frame computed against the 200 ms budget; evaluation on held-out cameras with precision and recall at a stated IoU.
- Review cards:
  - IoU → intersection area ÷ union area.
  - What would happen without suppression in a classic detector? → Several boxes per object, each extra one a false positive.
  - Hungarian matching → one-to-one assignment of predictions to objects minimising matching cost.
  - Promptable segmentation → heavy image encoder once, light decoder per prompt.
- Build: none.
- Sources: Ren et al. 2015, "Faster R-CNN: Towards Real-Time Object Detection with Region Proposal Networks", arXiv:1506.01497. Carion et al. 2020, "End-to-End Object Detection with Transformers", arXiv:2005.12872. Kirillov et al. 2023, "Segment Anything", arXiv:2304.02643.

### `mm.audio` — Speech in and out: spectrograms, Whisper and the voice-agent latency budget
- Path: elective
- Promise: Compute frame rates and sequence lengths for speech models, compute word error rate, and budget latency for a voice agent.
- Minutes: read 18 · practice 20
- Prerequisites: `mm.vit`, `tf.transformer-block`
- Objectives:
  - O1: Compute mel frames and encoder positions for an audio length, window and hop.
  - O2: Compute word error rate from substitutions, deletions and insertions.
  - O3: Explain why a weakly supervised encoder–decoder recogniser can produce text on silence.
  - O4: Budget end-to-end latency for a cascaded voice agent and name what can be streamed.
- Hook: 30 seconds of 16 kHz audio is 480,000 samples; Whisper's encoder sees it as 1,500 positions.
- Socratic sequence:
  1. Q: 30 s of audio at 16 kHz. How many samples? Could each be a transformer token? → 480,000; no, far too many. Wrong: "yes, that fits in a long-context model" → Follow-up: attention cost grows with the square of length. How many times more is 480,000² than 1,500²?
  2. Q: A spectrogram with a 25 ms window and a 10 ms hop. Frames in 30 s? Then a convolution with stride 2? → 3,000 frames; 1,500 positions. Wrong: "1,200 frames, 30 s divided by 25 ms" → Follow-up: windows overlap, and a new one starts every hop. How many 10 ms hops fit in 30 s?
  3. Q: The recogniser's decoder is a language model trained on 680,000 hours of web audio with its transcripts. Predict: given 10 s of silence, does it output nothing? → Often not; a language-model decoder can produce fluent text the audio does not contain. Wrong: "silence gives empty output" → Follow-up: what text appears in the training transcripts at the end of many web videos, where the audio is music or silence?
  4. Q: A cascaded voice agent: the system waits 500 ms of silence to decide the user has finished, speech recognition takes 300 ms, the LLM's time to first token is 400 ms, speech synthesis needs 200 ms for its first audio. When does the user hear a reply? → 1.4 s after they stop speaking. Wrong: "400 ms, the LLM's time to first token" → Follow-up: list what runs before the LLM starts and after its first token. Which of those run one after another? Which stages can stream to shorten that? → Recognition during speech, LLM tokens into synthesis as they arrive.
- Outline:
  - Log-mel spectrograms: 25 ms windows, 10 ms hop, 80 mel bins in Whisper (128 in large-v3); a 2D input a transformer encoder can patch or convolve.
  - Whisper: encoder–decoder trained on 680,000 hours of weakly supervised data; multilingual, with task tokens.
  - WER = (S + D + I) / N; it can exceed 100%.
  - Failure modes: hallucination on silence or music, accents and domain vocabulary; voice-activity detection helps.
  - Voice agents: cascaded (ASR → LLM → TTS) versus speech-to-speech models on codec tokens (`mm.native`); latency is dominated by endpointing and first-token times.
- Lab: Worked prediction. Predict first: the WER of a transcript that has every word right but inserts "thanks for watching" at the end of a 10-word reference. Reveal: 3/10 = 30%.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Reference of 10 words; the hypothesis has 1 substitution, 1 deletion and 2 insertions. WER? → (1 + 1 + 2)/10 = **40%.**
  2. [numeric] (O1) 20 s of audio, 10 ms hop, encoder convolution stride 2. Encoder positions? → **1,000.**
  3. [numeric] (O4) The voice agent from the sequence with endpointing cut to 250 ms and recognition streamed so only 100 ms remain after the user stops. Time to first audio? → 250 + 100 + 400 + 200 = **950 ms.**
  4. [choice] (O3) A recogniser outputs fluent sentences during long silences. First fix? → **Voice-activity detection to skip non-speech segments.** Distractors: "Lower the decoding temperature" — reduces variety, not the cause. "A larger model" — the failure comes from the training data. "Raise the sample rate" — irrelevant to silence.
- Review cards:
  - Frames per second at a 10 ms hop → 100.
  - WER → (S + D + I) / N.
  - Why can a speech recogniser hallucinate on silence? → Its decoder is a language model trained on transcripts that contain text over non-speech audio.
  - What would happen to voice-agent latency if nothing streamed? → All stage latencies add up after the user stops.
- Build: none.
- Sources: Radford et al. 2022, "Robust Speech Recognition via Large-Scale Weak Supervision", arXiv:2212.04356. Baevski et al. 2020, "wav2vec 2.0: A Framework for Self-Supervised Learning of Speech Representations", arXiv:2006.11477. Défossez et al. 2022, arXiv:2210.13438.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `mm` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `mm` lessons, so there is one exam. Prerequisite tracks: `dl`, `tf`, `math`, `ml`, `llm`, `evals`, and `gen` once `mm.native` is started.
  - Spine: 3 lessons; 7 items from prerequisite tracks, 17 from `mm`.
  - Elite path: 5 lessons; 7 items from prerequisite tracks, 17 from `mm`.
  - With both electives started: 7 lessons; 7 items from prerequisite tracks, 17 from `mm`.
- Objectives covered: spine objectives of `mm` (`mm.vit`, `mm.clip`, `mm.vlm`); earlier tracks: `tf.kv-cache` (cache bytes), `tf.attention` (quadratic cost), `math.entropy` (cross-entropy at uniform logits), `evals.statistics` (intervals on a probe), `gen.vae` (latent compression, for learners who took the `mm.native` elite lesson).
- Sample items:
  1. [derivation-to-number] ViT/16 at 448×448. Patch tokens? Attention-score FLOPs relative to 224×224? → **784 tokens; 16×** (tokens ×4).
  2. [numeric] CLIP batch with uniform initial logits, N = 1,024. Image-to-text loss? → ln 1,024 = **6.93 nats.**
  3. [short design answer] A VLM agent takes a 1,280×800 screenshot every step and the context fills after 12 steps. Give two ways to fit 50 steps and the cost of each. Rubric: computes current tokens per screenshot from the tiling scheme; options with numbers (fewer tiles or a lower resolution for old screenshots, token merging, dropping or summarising old screenshots, a resampler); names what each loses (small text, earlier visual state) and how to test it (task success on a held-out agent benchmark).

