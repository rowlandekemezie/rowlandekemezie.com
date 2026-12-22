# Transformers (`tf`)
Phase: 4 · Lessons: 11 · Core hours: 25.3 · Spine hours: 24.0

Hours count reading + practice + build for each lesson. Reading and practice: 7.8 h for all lessons,
6.5 h on the spine. Builds: 17.5 h, all of them on the spine. Spine: 9 lessons. Elite adds
`tf.long-context`. Elective: `tf.encoders`. The boss exam (24 items, about 40 min) is listed below. The track
starts where `dl.language-model` (Phase 3) ends: next-token loss, perplexity and a bigram baseline
are taught there, so `tf` opens with tokenization.

## Why this track exists
Nearly every model an AI engineer ships or a research engineer trains is a decoder-only transformer
or a close relative. Someone who can't write attention, count a model's parameters or size its KV
cache can't debug a fine-tune, estimate serving cost, or read a new architecture paper. The track
ends with a GPT the learner wrote, trained, and sampled from with a KV cache they built.

## What it leaves out, and why
- **RNNs, LSTMs and seq2seq history.** One Socratic step in `tf.attention` shows the
  fixed-size-state bottleneck, and `dl.rnn` (elite, Phase 3) covers recurrence. Gating equations don't come up in the job.
- **FlashAttention internals.** They live in `sys.kernels` (Phase 7), where the memory hierarchy is
  taught. `tf.attention` gives the $O(T^2)$ memory problem that motivates it.
- **The BERT-family zoo.** `tf.encoders` (elective) teaches masked language modelling and where
  encoders still win. The variants differ in training recipe, not in idea.
- **State-space models and linear attention.** Hybrids exist, and the field hasn't settled which
  will last. We don't think they're needed for the job yet. We'll revisit this every year.
- **Hugging Face `transformers` tutorials.** Learners work in PyTorch directly. Once you know the
  internals, the library takes an afternoon.
- **Word2vec training tricks** (negative sampling, hierarchical softmax). Only the geometry carries
  forward. It's taught in `tf.embeddings`.

## Entry and exit
- Requires: `math.vectors`, `math.matrices`, `math.probability`, `math.entropy`, `math.mle`,
  `code.pytorch`, `code.broadcasting`, `ml.logistic-regression`, `dl.mlp`, `dl.backprop`,
  `dl.optimizers`, `dl.normalization`, `dl.residuals`, `dl.training-diagnostics`,
  `dl.language-model` (which teaches next-token NLL, perplexity and the bigram baseline this track
  starts from)
- Exit competences:
  - Implement byte-level BPE (train, encode, decode) and predict the failures tokenization causes.
    (§1 Language models: "Implement BPE")
  - Implement causal scaled dot-product and multi-head attention, and derive the $1/\sqrt{d}$.
    (§1 Language models: "scaled dot-product attention")
  - Build, train and debug a small GPT, starting from the loss it should have at step 0.
    (§1 Language models: "a small GPT from scratch"; §1 Deep learning: diagnose a broken run)
  - Count parameters and FLOPs per token from a config. Compute KV-cache memory for any model,
    context and batch. (§1 Language models: "Estimate … KV-cache memory")
  - Implement temperature, top-k and top-p sampling over a KV cache, and explain why decoding is
    bound by memory bandwidth. (§1 Language models; leads into §1 AI engineering: "Budget cost and
    latency")

## Lessons

### `tf.tokenization` — Tokenizers decide what the model can see
- Path: spine
- Promise: Implement byte-level BPE, compare models with different tokenizers in bits per byte, and
  predict where a tokenizer breaks arithmetic, spelling and non-English text.
- Minutes: read 24 · practice 27
- Prerequisites: `dl.language-model`
- Objectives:
  - O1: Trace BPE training by hand on a small corpus.
  - O2: Implement BPE training, encoding (merges replayed in rank order) and decoding.
  - O3: Compute how vocabulary size changes sequence length and embedding parameters.
  - O4: Diagnose failures caused by tokenization: digit chunking, letter counting, the cost of
    under-represented scripts, untrained tokens, and special tokens forged in user text.
  - O5: Convert a loss in nats per token to bits per byte, and use it to compare models whose
    tokenizers differ.
- Hook: 1 MB of text is a million positions at the character level and about 250,000 at 4 bytes
  per token: 16 times less attention work. The price is that the model stops seeing letters.
- Socratic sequence:
  1. Q: A character-level model reads 1 MB of text. How many positions is that? How many at 4 bytes
     per token? Attention compares every pair of positions. How much cheaper does the token version
     make attention? → $10^6$ positions against $2.5\times10^5$, so 16× fewer pairs. Wrong: "4×" →
     Follow-up: how many pairs are there among $T$ positions, and among $T/4$?
  2. Q: Then why not make every word a token? A model trained on 2023 news meets "unbundlement".
     What ID does the embedding lookup receive? → Only the shared `<unk>` ID, the same one every
     unknown word gets. Everything that made this word different is lost. Wrong: "The model works it
     out from context." → Follow-up: "unbundlement" and "Zelenskyy" both read the `<unk>` row. What
     can the model tell apart about them?
  3. Q: What fixed set of base symbols can spell any string at all? → The 256 byte values. Wrong:
     "All Unicode characters" → Follow-up: there are over a million code points. How many embedding
     rows would that need, and how often would most of them be seen?
  4. Q: Starting from bytes, you may add one token. One merge of a pair shrinks the corpus by how many
     tokens, and which pair should you pick? → By the pair's count, so pick the most frequent pair.
     Wrong: "The longest common word" → Follow-up: "the" appears 2 times and "e s" appears 9 times.
     Which merge removes more tokens?
  5. Q: The learned merges are 1) `b c`→`bc`, then 2) `a b`→`ab`. Encode "abc" by replaying merges in
     order, then by taking the longest vocabulary entry from the left. Same tokens? → No.
     [a, bc] against [ab, c]. The model only ever saw the first kind. Wrong: "Always the same" →
     Follow-up: write out both segmentations of "abc".
  6. Q: Tokenizer X averages 1 byte per token and Y averages 4. Both models score 1.0 nats per token
     on the same text. Equally good? → No. Y pays the same loss for four times as much text. Compare
     in bits per byte. Wrong: "Yes, the losses are equal." → Follow-up: what is the total loss of a
     1,000-byte page under each?
- Outline:
  - Characters make sequences long. Words make the vocabulary unbounded. Subwords sit in between.
  - Byte-level BPE starts from 256 bytes, so no input is out of vocabulary.
  - Training repeats one step: count adjacent pairs, merge the most frequent, record the merge.
    Encoding replays merges in rank order.
  - Pre-tokenization (a regex split on spaces, digits and punctuation) keeps merges from crossing
    word boundaries.
  - A bigger vocabulary means shorter sequences, but a bigger embedding table and softmax, and more
    rare tokens that barely get trained.
  - Loss per token depends on the tokenizer; bits per byte doesn't. Bits per byte = nats per token
    / (ln 2 × bytes per token). Compare models with different tokenizers only in bits per byte.
  - Failures that come from the tokenizer:
    - digits chunked inconsistently, so arithmetic suffers;
    - letters hidden inside tokens, so spelling and counting suffer;
    - several times more tokens, and so more cost, for scripts the training text had little of;
    - glitch tokens whose embeddings were never trained.
  - Special tokens such as end-of-text and role markers must never be produced from user text.
    Otherwise users can forge role boundaries.
- Lab: `bpe-tokenizer` (`first-merge`). Predict first: on the toy corpus ("low" ×5, "lower" ×2,
  "newest" ×6, "widest" ×3), which adjacent pair merges first? → `e s` (9). It ties with `s t`, and
  the lab's rule picks the smaller ids. The learner then trains 300 merges on `alice` and predicts
  (`script-cost`) the Hindi line's tokens per character relative to the English line → about 5× or
  more.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1) Word counts: "hug" ×10, "pug" ×5, "pun" ×12, "bun" ×4, "hugs" ×5.
     Start from characters, with no end-of-word marker. Give the first three merges, then encode
     "hugs" and "bug". → Merges `u g` (20), `u n` (16), `h ug` (15). "hugs" → [hug, s]. "bug" →
     [b, ug].
  2. [derivation-to-number] (O5) A model scores 0.80 nats/token, and its tokenizer averages 4.0
     bytes/token. Bits per byte? → $0.80/\ln2=1.154$ bits/token, then $/4=0.289$ (±0.005).
  3. [numeric] (O3) The vocabulary grows from 32,000 to 128,000 with $d=4096$ and untied input and
     output embeddings. How many parameters are added? → $96{,}000\times4096\times2=786{,}432{,}000$
     (±1%).
  4. [find-the-bug] (O2) `encode()` walks the string and at each position takes the longest
     substring found in the vocabulary. Which line is wrong, and why does it matter? → The
     longest-match loop. BPE must replay merges in rank order. Longest-match produces token
     sequences the model was never trained on.
  5. [predict-output] (O4) A tokenizer splits digit runs into chunks of three from the left. What are
     the tokens for "1234567"? → ["123", "456", "7"]. Place values land in different positions
     depending on the number's length.
  6. [choice] (O4) A user message contains the literal text `<|endoftext|>`, and your tokenizer maps
     it to the special token's ID. What's the fix? → Encode user text with special tokens
     disallowed, so the string becomes ordinary bytes. Distractors: "No risk, it's only a string" —
     the model reads IDs, and this ID means the document ended; "Strip angle brackets" — breaks code
     and HTML and misses other special tokens; "A larger vocabulary" — unrelated.
- Review cards:
  - Why byte-level BPE never meets an unknown token → its base vocabulary is all 256 byte values
  - One BPE training step → count adjacent pairs, merge the most frequent, record the merge
  - What would happen if you encoded by greedy longest-match → token sequences differ from the ones
    seen in training, so quality drops silently
  - Why Hindi text costs more tokens than English in an English-trained BPE → few merges were learned
    for its UTF-8 bytes (3 bytes per character), so it stays near byte level
  - Glitch token → a token in the vocabulary that was rare or absent in training, so its embedding
    is untrained
  - Why compare models in bits per byte, not loss per token → a token covers a different amount of
    text in each tokenizer
- Build: `bpe.py` with `train(text, vocab_size)`, `encode`, `decode` and a special-token policy.
  Checked by `pytest tests/test_bpe.py`:
  - `decode(encode(s)) == s` for arbitrary Unicode strings (property test);
  - training on the fixture corpus at vocabulary 512 reproduces the reference's first 20 merges;
  - the fixture text encodes to no more tokens than the reference produces;
  - special-token text in user input encodes as bytes unless explicitly allowed.

  (~180 min)
- Sources: Sennrich, Haddow, Birch 2016, "Neural Machine Translation of Rare Words with Subword
  Units", ACL, arXiv 1508.07909. Radford et al. 2019, "Language Models are Unsupervised Multitask
  Learners", OpenAI technical report. Kudo, Richardson 2018, "SentencePiece", arXiv 1808.06226.

### `tf.embeddings` — An embedding is a lookup table you train
- Path: spine
- Promise: Count embedding parameters, work out which rows a batch updates, and measure similarity in
  embedding space.
- Minutes: read 15 · practice 15
- Prerequisites: `tf.tokenization`, `math.matrices`, `dl.mlp`
- Objectives:
  - O1: Show that a lookup equals a one-hot vector times a matrix. Compute which rows receive
    gradient.
  - O2: Compute embedding parameter counts with and without weight tying.
  - O3: Compute cosine similarity and rank nearest neighbours.
  - O4: Explain the unembedding: each logit is a dot product with that token's output vector.
- Hook: GPT-2 small has 124M parameters, and 38.6M of them, nearly a third, are one table:
  $50{,}257\times768$ token embeddings.
- Socratic sequence:
  1. Q: Multiply the one-hot vector for token 3 (vocabulary 5) by a $5\times2$ matrix $E$. What comes
     out? → Row 3 of $E$. Wrong: "A weighted mix of all rows" → Follow-up: how many entries of a
     one-hot vector are nonzero?
  2. Q: A batch contains token 7 twice and never token 8. After backprop, which rows of $E$ have
     changed? → Row 7 only, with the two gradients summed. Wrong: "All of them, $E$ is one
     parameter." → Follow-up: what is the derivative of $\text{onehot}(7)\,E$ with respect to row 8?
  3. Q: Then what do you expect of the row for a token that appears 30 times in 10 billion training
     tokens? → It's barely trained and close to its random initialisation. Wrong: "As good as any
     other row" → Follow-up: how many updates did that row receive?
  4. Q: The last layer computes logits $=hW_U$ with $W_U$ of shape $d\times V$. What is column $j$ of
     $W_U$ for? → It is token $j$'s output vector, and its logit is a dot product with $h$. Could
     $E^\top$ serve as $W_U$? → Yes. That's weight tying. Wrong: "No, input and output mean
     different things." → Follow-up: should "cat" and "kitten" get similar logits in similar
     contexts? Then should their output vectors be close?
- Outline:
  - A token ID selects a row of $E\in\mathbb{R}^{V\times d}$. That equals $\text{onehot}(i)\,E$,
    and the lookup is the cheap way to compute it.
  - Only rows of tokens in the batch get gradient. Rare tokens stay close to their initialisation.
  - The unembedding $W_U$ turns the final hidden state into one logit per token, each a dot product.
  - Tying sets $W_U=E^\top$ and saves $Vd$ parameters. It helps small models most.
  - Directions in embedding space carry some meaning, but the classic analogy demos are weaker than
    they look: the lab shows why.
  - In a transformer the embedding is only a starting point. Every layer rewrites the vector for its
    context.
- Lab: `embedding-space-3d` (`analogy-inputs`). Predict first: among 10,000 words, which vector is
  nearest by cosine to king − man + woman? → king itself. Demos that report "queen" exclude the
  input words. The learner then checks a pair that looks close in the 3D projection against its
  cosine in the full space.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1) The batch has token IDs [5, 9, 5]. The gradients arriving at the
     three embedding outputs are $[1,0]$, $[0,2]$ and $[3,1]$. What is the gradient on row 5 of $E$,
     and on row 9? → Row 5: $[4,1]$. Row 9: $[0,2]$. Every other row: zero.
  2. [numeric] (O2) $V=50{,}257$ and $d=768$. How many parameters does tying save? →
     $38{,}597{,}376$ (±0.1%).
  3. [numeric] (O3) Cosine similarity of $a=[1,2,2]$ and $b=[2,0,1]$? → $4/(3\sqrt5)=0.596$
     (±0.005).
  4. [choice] (O4) Why does tying make sense? → Both matrices map token identity to and from the
     same $d$-dimensional space, so similar tokens should get similar vectors in both. Distractors:
     "Inference gets faster" — the output matmul is the same size; "Backprop requires it" — it
     doesn't; "Output embeddings aren't trained" — they get gradient through every logit.
  5. [free recall] (O1) Why are rare tokens' embeddings poor? → A row gets gradient only when its
     token appears, so rare rows get few updates.
- Review cards:
  - Embedding lookup as matrix algebra → $\text{onehot}(i)\,E$ selects row $i$
  - Rows of $E$ that get gradient from a batch → only the rows of tokens in it
  - What would happen to a token that never appears in training → its row stays at its random
    initialisation
  - Logit for token $j$ → dot product of the final hidden state with token $j$'s output vector
  - Parameters saved by tying → $V\times d$
  - Why tying input and output embeddings is reasonable → both map token identity to and from the
    same $d$-dimensional space, so similar tokens want similar vectors in both
- Build: none. The embedding table is part of the `tf.gpt` build.
- Sources: Mikolov, Chen, Corrado, Dean 2013, "Efficient Estimation of Word Representations in Vector
  Space", arXiv 1301.3781. Press, Wolf 2017, "Using the Output Embedding to Improve Language Models",
  EACL, arXiv 1608.05859.

### `tf.attention` — Attention is a soft dictionary lookup
- Path: spine
- Promise: Implement causal scaled dot-product attention, and say what each operation is for and
  what it costs.
- Minutes: read 25 · practice 25
- Prerequisites: `tf.embeddings`, `math.vectors`, `math.probability`, `dl.backprop`
- Objectives:
  - O1: Compute an attention output by hand for three tokens.
  - O2: Derive the variance of $q\cdot k$ for random vectors and explain the $1/\sqrt{d}$.
  - O3: Implement the causal mask and verify that no output depends on later tokens.
  - O4: Compute attention's FLOPs and score-matrix memory as functions of $T$ and $d$.
  - O5: Show that attention without position information is permutation-equivariant.
- Hook: At $d=256$, unscaled scores between random unit-variance vectors have standard deviation 16.
  The softmax of numbers that far apart puts nearly all weight on one key, and the gradients to every
  other key vanish.
- Socratic sequence:
  1. Q: "The trophy did not fit in the suitcase because it was too big." An RNN has carried the
     sentence in one 512-number vector, overwritten a little at every step. When it reaches "it",
     which word does that vector hold more precisely, "trophy" or "suitcase"? → "suitcase". It was
     written 1 step ago, "trophy" 7 steps ago. Yet "it" needs "trophy". Wrong: "Both equally, the
     vector holds the whole sentence." → Follow-up: the same 512 numbers must also carry a
     2,000-word document. Can every word in it survive intact?
  2. Q: Suppose "it" could score every earlier word for relevance and take a weighted mix. What does
     each earlier word need to provide: one thing to be scored against, one thing to hand over? → A
     key and a value. "it" brings a query. Wrong: "One vector can do both." → Follow-up: the
     features that make "trophy" match "what was too big?" and the content it should pass on: must
     they be the same features?
  3. Q: The scores for three words are [2, 1, 0]. Turn them into positive weights that sum to 1. →
     Softmax: 0.665, 0.245, 0.090. Wrong: "Divide by the sum: 2/3, 1/3, 0." → Follow-up: what
     weight does that give a score of −1?
  4. Q: $q$ and $k$ each have 256 independent unit-variance components. What is the standard
     deviation of $q\cdot k$? → 16. Softmax over scores that spread is nearly one-hot, so divide by
     $\sqrt d$. Wrong: "About 1, each term is small." → Follow-up: what is the variance of a sum of
     256 independent unit-variance terms?
  5. Q: Training processes all 1,024 positions in one pass. What stops position 10 from reading
     token 11, the token it must predict? → A causal mask: scores to later positions are set to
     $-\infty$ before the softmax. Wrong: "Nothing is needed, the model only sees the past." →
     Follow-up: which columns does row 10 of $QK^\top$ contain?
- Outline:
  - Each position emits a query, a key and a value via learned linear maps: $Q=XW_Q$,
    $K=XW_K$, $V=XW_V$.
  - $\text{softmax}(QK^\top/\sqrt d)\,V$: similarity scores become weights, and the output is a
    weighted average of values.
  - $\operatorname{Var}(q\cdot k)=d$ for unit-variance components. Dividing by $\sqrt d$ keeps
    scores at unit variance, so the softmax stays trainable.
  - The causal mask makes a parallel training pass equal to generating left to right. That's why
    one forward pass trains on every position at once.
  - With no positions, attention is permutation-equivariant: "dog bites man" and "man bites dog"
    give "bites" the same output. `tf.positional` fixes this.
  - Cost: $QK^\top$ is $2T^2d$ FLOPs per head, and the score matrix is $T^2$ numbers. At $T=32{,}768$
    in fp16 that is 2 GiB per head. `sys.kernels` shows how FlashAttention avoids storing it.
  - Subtract the row maximum before exponentiating, or large scores overflow.
- Lab: `attention-lab` (`nearest-key`). Predict first: keys are drawn in 2D and $q=(0.5,0.3)$.
  Which token gets the most attention? → *cat*, the largest dot product, not *mat*, the nearest
  key. Challenge (`scale`): at $d=256$ without $1/\sqrt d$, predict the largest of 8 weights →
  above 0.9.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O1) $q=[1,0]$; keys $k_1=[1,0]$, $k_2=[0,1]$, $k_3=[1,1]$; values
     $v_1=[1,0]$, $v_2=[0,1]$, $v_3=[1,1]$; $d=2$, scaled. Output? → Scores $[1,0,1]/\sqrt2$,
     weights $[0.401,0.198,0.401]$, output $[0.802,0.599]$ (±0.005).
  2. [derivation-to-number] (O2) Components of $q$ and $k$ are independent with mean 0 and variance
     1, and $d=64$. Standard deviation of $q\cdot k$, and of $q\cdot k/\sqrt d$? → 8, then 1.
  3. [find-the-bug] (O3) `scores = q @ k.transpose(-2, -1) / math.sqrt(d)` /
     `scores = scores.masked_fill(mask == 0, float('-inf'))` / `w = scores.softmax(dim=-2)` /
     `out = w @ v`. Which line? → Line 3. The softmax must run over keys (`dim=-1`). As written each
     column sums to 1, and future tokens leak through the normalisation.
  4. [numeric] (O4) FLOPs for $QK^\top$ in one head with $T=4096$ and $d_{head}=128$? →
     $2\cdot4096^2\cdot128=4.29\times10^9$ (±1%).
  5. [predict-output] (O3) A causal model reads 10 tokens. You change token 5 (0-indexed). Which
     output positions can change? → Positions 5 to 9.
  6. [choice] (O5) You shuffle the inputs of an attention layer that has no position information.
     What happens to the outputs? → They are shuffled the same way. Distractors: "Unchanged" —
     confuses equivariance with invariance, which holds only after pooling; "Random" — the
     computation is deterministic; "It errors" — the shapes are unchanged.
- Review cards:
  - Why divide scores by $\sqrt d$ → $\operatorname{Var}(q\cdot k)=d$, and unscaled softmax
    saturates and kills gradients
  - What would happen without the causal mask in training → each position sees its target, the loss
    collapses, and generation fails
  - Softmax dimension in attention → over keys, the last axis
  - FLOPs of $QK^\top$ per head → $2T^2d$
  - Why subtract the row max before softmax → keeps exp from overflowing without changing the result
- Build: `attention.py`, single-head causal attention in NumPy and PyTorch. Checked by
  `pytest tests/test_attention.py`:
  - matches `torch.nn.functional.scaled_dot_product_attention` to 1e-5;
  - property test: perturbing token $j$ changes no output at any $i<j$;
  - every weight row sums to 1;
  - scores of $10^4$ produce no NaN.

  (~120 min)
- Sources: Bahdanau, Cho, Bengio 2014, "Neural Machine Translation by Jointly Learning to Align and
  Translate", arXiv 1409.0473. Vaswani et al. 2017, "Attention Is All You Need", NeurIPS, arXiv
  1706.03762.

### `tf.multi-head` — Many small heads beat one big one
- Path: spine
- Promise: Implement multi-head attention with correct reshapes, and compute how grouped-query
  attention shrinks keys and values.
- Minutes: read 18 · practice 20
- Prerequisites: `tf.attention`
- Objectives:
  - O1: Implement multi-head attention with reshapes and transposes, without Python loops over
    heads.
  - O2: Compute parameter counts for the Q, K, V and O projections in MHA and GQA.
  - O3: Explain why one head can't serve two lookups at once, and name two head types found in
    trained models.
  - O4: Compute the K/V reduction factor of GQA and MQA.
- Hook: One head gives each position one weighted average. To copy the previous token and also pull
  in the sentence's subject, a model needs two averages. Splitting $d=768$ into 12 heads of 64 gives
  12 lookups for the same FLOPs.
- Socratic sequence:
  1. Q: At "it", the model needs both the previous token and the subject "trophy". One head gives one
     weight distribution. Can it serve both well? → No. The output is a single mixture, so the two
     contents blur together. Wrong: "Yes, put 0.5 on each." → Follow-up: the output is then the
     average of two value vectors. If they use the same dimensions, can a later layer pull them
     apart?
  2. Q: So use 12 heads. If each head had size 768, FLOPs would grow 12×. What size per head keeps the
     cost the same as one 768-wide head? → $768/12=64$. Wrong: "Smaller heads lose information." →
     Follow-up: the 12 outputs of 64 are concatenated. How many numbers per position come out?
  3. Q: You have $(B,T,768)$ and want $(B,12,T,64)$. Does `x.view(B, 12, T, 64)` work? → No. It
     regroups numbers across tokens. You need `view(B, T, 12, 64).transpose(1, 2)`. Wrong: "Yes,
     the element count matches." → Follow-up: in $(B,T,768)$ memory, the 768 numbers of token 0 come
     first. After `view(B, 12, T, 64)`, where does head 0 at position 1 get its numbers from?
  4. Q: When decoding, each head caches K and V for every past token. If 32 query heads shared 8 K/V
     heads, how much smaller is the cache? → 4×. Wrong: "Then quality falls 4×." → Follow-up: the
     32 queries still differ. What do the heads in a group still disagree about?
- Outline:
  - $h$ heads of size $d/h$ cost the same FLOPs as one head of size $d$.
  - Project to $d$, reshape to $(B,T,h,d_h)$, transpose to $(B,h,T,d_h)$, attend, merge back, then
    $W_O$ mixes the heads.
  - MHA parameters (no bias): $4d^2$.
  - Trained heads specialise. Previous-token heads and induction heads together copy patterns: in
    "[A][B] … [A]", they predict [B] (Olsson et al. 2022).
  - MQA shares one K/V head. GQA uses $g$ groups, shrinking K/V parameters and cache by $h/g$, with
    quality close to MHA (Ainslie et al. 2023).
- Lab: Worked prediction: "One head of width 768 against 12 heads of width 64: predict the ratio of
  attention FLOPs." → 1. The learner then counts both.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [numeric] (O2) $d=4096$, 32 query heads, 8 K/V heads, $d_h=128$, no bias. Attention parameters
     per layer? → $W_Q$ 16,777,216 + $W_K$ 4,194,304 + $W_V$ 4,194,304 + $W_O$ 16,777,216 =
     **41,943,040**, against 67,108,864 for MHA (±0.5%).
  2. [find-the-bug] (O1) `q = self.wq(x).view(B, T, h, dh)` / `q = q.view(B, h, T, dh)` /
     `att = q @ k.transpose(-2, -1)`. Which line? → Line 2. It must be `.transpose(1, 2)`. `view`
     regroups tokens across heads, silently.
  3. [predict-output] (O1) Input $(2,10,512)$, $h=8$. Shape of the score tensor? → $(2,8,10,10)$.
  4. [choice] (O3) What does an induction head do? → Finds an earlier occurrence of the current token
     and attends to the token after it, so it can be copied. Distractors: "Attends to the previous
     token" — that's the previous-token head it works with; "Attends to the first token" — that's an
     attention sink; "Counts tokens" — nothing in its mechanism counts.
  5. [numeric] (O4) 64 query heads, MQA. K/V cache reduction factor relative to MHA? → 64.
- Review cards:
  - Why many heads → each head is a separate weighted average, so heads can look up different things
  - MHA parameter count without bias → $4d^2$
  - What would happen if you used `view` instead of `transpose` to split heads → tokens get mixed
    across heads with no error raised
  - GQA cache saving → $h/g$, query heads over K/V heads
  - Induction head → copies the token that followed the previous occurrence of the current token
- Build: `mha.py`, an attention module with `n_heads` and `n_kv_heads`. Checked by
  `pytest tests/test_mha.py`:
  - with `n_kv_heads == n_heads`, matches `torch.nn.MultiheadAttention` given the same weights, to
    1e-5;
  - causality property test;
  - a GQA output equals an MHA output whose K/V heads are copied within groups;
  - the parameter counter matches the formula.

  (~90 min)
- Sources: Vaswani et al. 2017, arXiv 1706.03762. Shazeer 2019, "Fast Transformer Decoding: One
  Write-Head is All You Need", arXiv 1911.02150. Ainslie et al. 2023, "GQA: Training Generalized
  Multi-Query Transformer Models from Multi-Head Checkpoints", arXiv 2305.13245. Olsson et al. 2022,
  "In-context Learning and Induction Heads", arXiv 2209.11895.

### `tf.positional` — Attention can't see word order until you give it positions
- Path: spine
- Promise: Implement RoPE, and predict what each position scheme does beyond its training length.
- Minutes: read 22 · practice 20
- Prerequisites: `tf.attention`
- Objectives:
  - O1: Show that attention without position information can't tell word orders apart.
  - O2: Implement RoPE and verify that $q\cdot k$ depends only on the offset.
  - O3: Compute RoPE wavelengths for a given dimension pair and base.
  - O4: Compare learned absolute positions, sinusoids, RoPE and ALiBi beyond the training length.
- Hook: With a learned table trained on 1,024 positions, position 1,025 has no embedding at all,
  because the table has 1,024 rows.
- Socratic sequence:
  1. Q: Feed "dog bites man" and "man bites dog" to attention with no position information and no
     causal mask. Does the output at "bites" differ? → No. It attends over the same set of keys and values. Wrong: "Yes,
     the order changed." → Follow-up: write the weighted sum for "bites" in both cases. Which term
     changes?
  2. Q: Add a learned vector per position from a 1,024-row table, trained on 1,024-token sequences.
     What happens at position 1,500? → There is no row. Wrong: "It generalises." → Follow-up: what
     does the lookup return for row 1,500?
  3. Q: In 2D, rotate $q$ at position $m$ by $m\theta$ and $k$ at position $n$ by $n\theta$. What does
     $q\cdot k$ depend on? → Only $(n-m)\theta$, the offset. Wrong: "On both positions" → Follow-up:
     rotate both vectors by another 100 steps. Did the angle between them change?
  4. Q: With $\theta=\pi/6$ per token, offsets 0 and 12 give the same angle. How can the model tell
     them apart? → Use many frequencies: fast ones resolve short offsets and slow ones resolve long
     ones. Wrong: "Use a smaller $\theta$." → Follow-up: with a tiny $\theta$, can you tell offset 1
     from offset 2?
  5. Q: Train with RoPE on 4k tokens, then run 16k. Do the slowest pairs see rotation angles they
     never saw in training? → Yes. Quality breaks without rescaling (`tf.long-context`). Wrong:
     "It's relative, so it's fine." → Follow-up: training offsets went up to 4,095. What happens to
     the slowest pair's angle at offset 10,000?
- Outline:
  - Adding a learned or sinusoidal position vector to each token works, but it's absolute, and a
    learned table stops at its length.
  - Attention mostly needs the offset. RoPE rotates $q$ and $k$ so that
    $\langle R_mq,R_nk\rangle=\langle q,R_{n-m}k\rangle$.
  - Frequencies are $\theta_i=b^{-2i/d}$. Fast pairs encode local order and slow pairs encode long
    range. Wavelength: $\lambda_i=2\pi b^{2i/d}$.
  - Rotate $q$ and $k$, never $v$. The relative property lives in the dot product.
  - ALiBi adds a per-head linear penalty $-m\,|i-j|$ and extrapolates further in perplexity.
  - In a KV-cached decode step, the new token's position is the cache length. Using 0 there is a
    common bug.
- Lab: `rope` (`same-gap`, tier 3; a figure with a worked rotation until it ships). Predict first:
  $q$ at position 5 and $k$ at position 3 score 0.62. What do the same vectors score at positions
  105 and 103? → 0.62.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O3) RoPE with $d=128$ and base 10,000. Wavelength in tokens of the
     slowest pair ($i=63$)? → $2\pi\cdot10000^{126/128}=2\pi\cdot8660\approx54{,}400$ (±1%).
  2. [derivation-to-number] (O2) 2D RoPE with $\theta=\pi/6$. $q=k=[1,0]$, with $q$ at position 2 and
     $k$ at position 5. $q\cdot k$? Then at positions 10 and 13? → $\cos(3\pi/6)=0$ both times.
  3. [find-the-bug] (O2) In the decode loop: `pos = torch.arange(x.shape[1])` /
     `q, k = rope(q, pos), rope(k, pos)` / `k_cache = cat([k_cache, k])`. Which line? → Line 1. With
     one new token, every step is rotated as position 0. It must be
     `arange(cache_len, cache_len + 1)`.
  4. [choice] (O4) A model with learned absolute positions up to 2,048 receives 3,000 tokens. What
     happens? → An index error, or garbage if the index is clamped. Distractors: "Gradual
     degradation" — closer to ALiBi; "Fine, attention ignores position" — the model was trained with
     positions added; "It slows down" — cost isn't the failure.
  5. [free recall] (O3) Why do fast pairs carry local order and slow pairs long-range order? → A fast
     rotation separates nearby offsets but wraps around after one wavelength. A slow one barely
     moves over short offsets but stays unambiguous far out.
  6. [predict-output] (O1) Attention with no position information and no causal mask receives "dog
     bites man". Swap the first and last tokens. What happens to the three output vectors? → The same
     three vectors, permuted: the outputs at "dog" and "man" trade places, and the output at "bites"
     is unchanged.
- Review cards:
  - What RoPE makes $q\cdot k$ depend on → only the offset $n-m$
  - Why not rotate $v$ → the relative property lives in $q\cdot k$, and rotating $v$ adds absolute
    position to the outputs
  - What would happen at position 1,500 with a 1,024-row learned table → there is no embedding, so
    it errors or reads garbage
  - Position of a new token during cached decoding → the current cache length
- Build: `rope.py`. Checked by `pytest tests/test_rope.py`:
  - property test: $\langle R_mq,R_nk\rangle=\langle R_{m+s}q,R_{n+s}k\rangle$ for random
    $q,k,m,n,s$ (tolerance 1e-4);
  - rotation preserves norms;
  - matches the reference in the documented half-split layout.

  (~60 min)
- Sources: Vaswani et al. 2017, arXiv 1706.03762. Su et al. 2021, "RoFormer: Enhanced Transformer
  with Rotary Position Embedding", arXiv 2104.09864. Press, Smith, Lewis 2021, "Train Short, Test
  Long: Attention with Linear Biases Enables Input Length Extrapolation", arXiv 2108.12409.

### `tf.transformer-block` — The residual stream is the model's working memory
- Path: spine
- Promise: Assemble a pre-norm transformer block, and work out a model's parameter count and
  per-token FLOPs from its config.
- Minutes: read 22 · practice 25
- Prerequisites: `tf.multi-head`, `tf.positional`, `dl.residuals`, `dl.normalization`
- Objectives:
  - O1: Implement a pre-norm block: $x+\text{Attn}(\text{Norm}(x))$, then
    $x+\text{MLP}(\text{Norm}(x))$.
  - O2: Compute parameters per layer ($12d^2$ for a $4d$ MLP) and for a whole model.
  - O3: Explain why pre-norm lets a deep stack train without the long warmup post-norm needs.
  - O4: Implement SwiGLU and compute the hidden size that keeps MLP parameters equal ($8d/3$).
  - O5: Compute forward FLOPs per token ($\approx2N$) and the attention term's share.
- Hook: Four numbers give you GPT-2 small's parameter count. 12 layers × $12\cdot768^2$ = 84.9M in
  the blocks, plus 38.6M token and 0.8M position embeddings, is about 124M.
- Socratic sequence:
  1. Q: A layer with attention only. What does it output for a sequence of one token? → That token's
     value, a linear map of its input. Attention moves information between positions but can't
     compute new features within one. Hence the per-position MLP. Wrong: "Softmax is nonlinear, so
     attention is enough." → Follow-up: with one token, what are the softmax weights?
  2. Q: Stack 48 layers of $x\leftarrow f(x)$, each scaling the gradient by 0.9 at initialisation.
     How much gradient reaches layer 1? → $0.9^{48}\approx0.006$. With $x\leftarrow x+f(x)$? → The
     identity path carries it through undiminished. Wrong: "The same, depth is depth." → Follow-up:
     what is the derivative of $x+f(x)$ when $f'$ is near zero?
  3. Q: Post-norm is $x\leftarrow\text{Norm}(x+f(x))$. Pre-norm is $x\leftarrow x+f(\text{Norm}(x))$.
     In which does an untouched copy of the input reach the last layer? → Pre-norm. Wrong: "Both" →
     Follow-up: in post-norm, what operation sits on the main path between every pair of layers?
  4. Q: Attention has $4d^2$ weights. The MLP goes $d\to4d\to d$. Parameters per layer? → $12d^2$.
     Wrong: "$8d^2$" → Follow-up: how many weights in one $d\times4d$ matrix, and how many such
     matrices does the MLP have?
  5. Q: In a forward pass each parameter takes part in one multiply-add per token. FLOPs per token
     for a 1.3B model, ignoring attention scores? → 2.6 GFLOPs. Wrong: "1.3 GFLOPs" → Follow-up: how
     many FLOPs is one multiply-add?
- Outline:
  - Attention moves information between positions. The MLP computes per position and holds much of a
    model's stored associations.
  - Both read from and add to the residual stream, a $d$-vector per position that every layer shares.
    The identity path is what makes depth trainable (`dl.residuals`).
  - Pre-norm leaves the residual path untouched. Post-norm, the original design, needs careful warmup
    and struggles at depth (Xiong et al. 2020). RMSNorm drops mean-centring and works about as well.
  - A $4d$ GELU MLP has $8d^2$ weights, so a layer has $12d^2$. SwiGLU uses three matrices, so a
    hidden size of $8d/3$ matches the parameter count.
  - Forward FLOPs per token ≈ $2N$ plus $2\,n_{layer}\,T\,d$ for attention scores. The ratio of the
    second to $2N_{\text{non-emb}}$ is $T/(12d)$.
- Lab: Worked prediction: "From $V=50{,}257$, $n_{ctx}=1{,}024$, $d=768$, $L=12$, predict GPT-2
  small's parameter count to two significant figures before reading on." → About 124M.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [numeric] (O2) $d=2048$, 24 layers, vocabulary 50,000 with tied embeddings, $4d$ GELU MLP;
     ignore norms and biases. Total parameters? → $24\cdot12\cdot2048^2+50{,}000\cdot2048=
     1{,}207{,}959{,}552+102{,}400{,}000=1.31\times10^9$ (±1%).
  2. [derivation-to-number] (O5) For that model at context $T=2048$, what is the ratio of the
     attention-score FLOPs to $2N_{\text{non-emb}}$? → $T/(12d)=2048/24{,}576=0.083$ (±0.002).
  3. [numeric] (O4) SwiGLU with $d=4096$. Hidden size that matches a $4d$ GELU MLP's parameter count?
     → $8\cdot4096/3=10{,}923$ (±1%).
  4. [find-the-bug] (O1) A class docstring says "pre-norm block". Its forward pass:
     `x = self.ln1(x + self.attn(x))` / `x = self.ln2(x + self.mlp(x))`. What's wrong? → Both lines
     are post-norm. Pre-norm is `x = x + self.attn(self.ln1(x))`, and the same for the MLP.
  5. [choice] (O3) Why does pre-norm train deep stacks without elaborate warmup? → An unnormalised
     identity path runs from input to output, so gradients reach early layers intact. Distractors:
     "Normalisation makes residuals unnecessary" — remove the residual and it fails; "Pre-norm has
     fewer parameters" — the count is identical; "Post-norm can't run on GPUs" — irrelevant.
  6. [free recall] (O1) Attention's job compared with the MLP's? → Attention moves information
     between positions. The MLP transforms each position on its own.
- Review cards:
  - Parameters per layer with a $4d$ MLP → $12d^2$
  - Forward FLOPs per token → about $2N$
  - Why the residual stream makes depth trainable → the identity path's derivative is 1, so gradients
    pass every layer
  - What would happen if you moved the norm onto the residual path (post-norm) in a 96-layer model →
    harder optimisation: it needs warmup tricks and often diverges
  - SwiGLU hidden size at equal parameters → $8d/3$
- Build: `block.py` and `count.py`. Checked by `pytest tests/test_block.py`:
  - the formula counter matches `sum(p.numel())` for 20 random configs (property test);
  - a pre-norm block with zero-initialised output projections is the identity at initialisation;
  - shapes are preserved.

  (~90 min)
- Sources: Vaswani et al. 2017, arXiv 1706.03762. Xiong et al. 2020, "On Layer Normalization in the
  Transformer Architecture", ICML, arXiv 2002.04745. Zhang, Sennrich 2019, "Root Mean Square Layer
  Normalization", NeurIPS, arXiv 1910.07467. Shazeer 2020, "GLU Variants Improve Transformer", arXiv
  2002.05202. Kaplan et al. 2020, "Scaling Laws for Neural Language Models", arXiv 2001.08361 (FLOPs
  accounting).

### `tf.gpt` — Build GPT: 300 lines that learn to write
- Path: spine
- Promise: Implement and train a small decoder-only transformer from scratch, and diagnose its run
  from the loss curve and samples.
- Minutes: read 20 · practice 30
- Prerequisites: `tf.transformer-block`, `tf.tokenization`, `dl.optimizers`,
  `dl.training-diagnostics`
- Objectives:
  - O1: Assemble embeddings, blocks, final norm and unembedding into a working GPT.
  - O2: Predict the loss of a correctly initialised model at step 0.
  - O3: Run the sanity checks in order: initial loss, overfitting one batch, then the full run.
  - O4: Diagnose bugs from symptoms: loss stuck at $\ln V$, loss near 0 with garbage samples, NaN,
    validation loss rising.
  - O5: Scale residual-branch initialisation with depth, and explain why.
- Hook: A correctly initialised model on 65 characters starts at loss 4.17. If yours starts at 27,
  the run was broken before the first step.
- Socratic sequence:
  1. Q: At initialisation the logits are near zero. What loss should a 65-character model show at
     step 0? → $\ln65=4.17$. Wrong: "Any value, it's random." → Follow-up: what distribution does
     the softmax of an all-zero vector give?
  2. Q: Before the full run, you train on one batch of $4\times64$ tokens for 300 steps. What loss
     should you reach, and what does failing to reach it tell you? → Near 0. If not, the model or
     the optimiser has a bug. Wrong: "It stays near 4.17, one batch is too little." → Follow-up: can
     10M parameters memorise 256 targets?
  3. Q: Train and validation loss are both 0.02 after 200 steps, but the samples are gibberish. What
     do you suspect? → Future tokens leak into the input: a mask or target-shift bug. Wrong: "The
     model is excellent." → Follow-up: at 0.02 nats, the model almost always knows the next
     character. Do the samples look like it does?
  4. Q: Each of 48 residual branches adds an independent output of variance $\sigma^2$ to the
     stream. How does the stream's standard deviation compare with one branch's? → $\sqrt{48}=6.9$
     times. Scale each branch by $1/\sqrt{48}$ to keep it near 1. Wrong: "48 times" → Follow-up:
     for independent terms, do variances add, or standard deviations?
  5. Q: The loss sits at exactly 4.17 for 1,000 steps. Is the learning rate too high, or is nothing
     learning? → Nothing is learning: the gradients aren't reaching the weights. Wrong: "LR too high"
     → Follow-up: what does a too-high LR do to a loss curve, stay flat or bounce and explode?
- Outline:
  - Token embedding (+ positions or RoPE) → $L$ blocks → final norm → logits. About 300 lines.
  - Initialise with small weights (std 0.02), and scale residual output projections by
    $1/\sqrt{2L}$ so the stream doesn't grow with depth.
  - Sanity ladder: initial loss ≈ $\ln V$, then overfit one batch, then the full data with a
    validation curve, then scale up.
  - Data: random windows; inputs are `x[t:t+T]` and targets are `x[t+1:t+T+1]`.
  - AdamW, warmup then cosine decay, gradient clipping at 1.0. No weight decay on norms and biases.
  - Reading symptoms:
    - flat at $\ln V$: no learning;
    - near 0 with garbage samples: leakage;
    - spikes: learning rate;
    - train falling while validation rises: overfitting a small corpus.
  - Sample during training. Text goes from noise to words to structure, which is a check no loss
    number gives you.
- Lab: Worked prediction: "Predict the step-0 loss for a 65-character vocabulary and for a
  50,257-token vocabulary." → 4.17 and 10.82. The `training-doctor` lab (`flat-loss`) from
  `dl.training-diagnostics` is linked for the flat-loss case.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [find-the-bug] (O4) Train and validation loss both reach 0.02 in 200 steps. Samples are
     gibberish. Code: `mask = torch.triu(torch.ones(T, T))` /
     `att = att.masked_fill(mask[:T, :T] == 0, float('-inf'))`. Which line? → Line 1. `triu` keeps
     the future and hides the past. It must be `tril`.
  2. [derivation-to-number] (O5) 24 layers, two residual branches each, every branch adding unit
     variance at initialisation, with no scaling. Stream std after the last layer relative to one
     branch? → $\sqrt{48}=6.93$ (±0.05).
  3. [numeric] (O2) Expected initial loss with a 50,257-token vocabulary? → $\ln50{,}257=10.82$
     (±0.01).
  4. [ordering] (O3) Put in order: overfit one batch; check the initial loss against $\ln V$; train
     on full data while watching validation; scale model and data up. → Initial loss, overfit one
     batch, full data, scale up.
  5. [choice] (O4) With a 65-character vocabulary, loss stays at exactly 4.17 for 1,000 steps. Most
     likely cause? → No gradient reaches the weights: `optimizer.step()` is missing, `zero_grad()` is
     misplaced, or the LR is 0. Distractors: "LR too high" — that oscillates or explodes, it doesn't
     sit flat; "Model too small" — even a bigram beats $\ln V$; "Overfitting" — train loss would
     fall.
  6. [short design] (O4) A 10M-parameter model on a 1 MB corpus: validation loss rises from step
     3,000 while train loss keeps falling. Give two changes and justify them. Rubric: more data, or a
     smaller model or more dropout; early stopping on validation; check the validation split comes
     from the same distribution.
  7. [ordering] (O1) Put the training forward pass in order: final norm; token-embedding lookup;
     unembedding to logits; the stack of transformer blocks; cross-entropy against the targets
     shifted by one. → Embedding lookup, blocks, final norm, unembedding, cross-entropy.
- Review cards:
  - Expected loss at initialisation → $\ln V$
  - Why overfit one batch first → it proves model and optimiser can learn before you spend compute
  - What would happen to a 96-layer model with unscaled residual branches → stream variance grows
    with depth, activations blow up and training is unstable
  - Loss near 0 with garbage samples → future tokens are leaking
  - Flat loss at exactly $\ln V$ → nothing is learning
- Build: `gpt.py` plus `train.py`. Checked by `pytest tests/test_gpt.py`:
  - `forward` returns logits $(B,T,V)$ and a loss;
  - the initial loss is within 0.1 of $\ln V$;
  - a fixed $4\times64$ batch overfits to loss < 0.05 within 300 steps;
  - causality property test;
  - the parameter count matches the `tf.transformer-block` counter;
  - the CPU config ($L=4$, $d=128$, context 64) reaches the reference implementation's validation
    loss on the shipped public-domain character corpus within 5%, in under 15 minutes on a laptop.
    The threshold is stored in the test.

  (~300 min)
- Sources: Radford et al. 2018, "Improving Language Understanding by Generative Pre-Training", OpenAI
  technical report. Radford et al. 2019, OpenAI technical report (GPT-2). Loshchilov, Hutter 2019,
  "Decoupled Weight Decay Regularization", ICLR, arXiv 1711.05101. Karpathy 2022, nanoGPT (GitHub
  repository), a reference implementation of the same scale.

### `tf.sampling` — Decoding turns probabilities into text, and every rule has a failure
- Path: spine
- Promise: Implement temperature, top-k and top-p sampling, and predict how each reshapes the next-token
  distribution.
- Minutes: read 18 · practice 20
- Prerequisites: `tf.gpt`
- Objectives:
  - O1: Compute the distribution after temperature scaling.
  - O2: Compute the kept set and renormalised probabilities for top-k and top-p.
  - O3: Explain why greedy and beam search degenerate into repetition in open-ended text.
  - O4: Choose decoding settings for extraction, creative text and best-of-N, and justify them.
  - O5: Implement a sampler that never emits a filtered token.
- Hook: The same logits [2, 1, 0] give [0.665, 0.245, 0.090] at temperature 1, [0.867, 0.117, 0.016]
  at 0.5 and [0.506, 0.307, 0.186] at 2. Every decoding rule is a decision about that tail.
- Socratic sequence:
  1. Q: Logits [1, 0]. You double them. Is the softmax sharper, flatter or unchanged? → Sharper:
     0.731 becomes 0.881. Wrong: "Unchanged, softmax normalises." → Follow-up: compute softmax of
     [1, 0] and of [2, 0]. Are they equal?
  2. Q: Dividing logits by $T$ is temperature. What do $T\to0$ and $T\to\infty$ give, and does $T$
     ever change which token is most likely? → Argmax, then uniform. The ranking never changes.
     Wrong: "$T\to0$ gives uniform." → Follow-up: at $T=0.01$, [2, 1, 0] becomes [200, 100, 0].
     What's its softmax?
  3. Q: You always take the argmax while writing a story. What happens after a few hundred tokens? →
     It loops on repeated phrases. Wrong: "The best story, every token is the likeliest." →
     Follow-up: if repeating a phrase makes that phrase more likely next time, what does greedy do
     next, and after that?
  4. Q: Top-k with $k=3$ on a flat distribution over 12 plausible tokens: what fraction of
     probability is thrown away? And on a peaked one where the top token has 0.97? → 75%. On the
     peaked one it keeps two junk tokens. A rule that adapts keeps the smallest set with mass
     $\ge p$: top-p. Wrong: "$k=3$ is always safe." → Follow-up: add up the bars you keep in each
     case.
  5. Q: Your eval at $T=0.7$ scores 81% today and 78% tomorrow with the same model on the same 200
     items. Regression? → Not necessarily: the standard error is about 2.8 points. Wrong: "Yes, it
     fell 3 points." → Follow-up: compute $\sqrt{0.8\cdot0.2/200}$.
- Outline:
  - Temperature divides logits. It sharpens or flattens the distribution and never reorders it.
  - Top-k keeps $k$ tokens. That cuts plausible tokens when the distribution is flat and keeps junk
    when it's peaked.
  - Top-p keeps the smallest set whose mass reaches $p$, so it adapts to the distribution's shape.
  - Min-p keeps tokens whose probability is at least a fraction of the top token's (Nguyen et al.
    2024). Many open-model servers offer it. A re-analysis found its claimed quality gains don't
    hold up (Schaeffer et al. 2025), so measure any sampler on your own task.
  - Greedy and beam search maximise likelihood. Human text isn't maximum-likelihood, and
    likelihood-maximising text repeats itself (Holtzman et al. 2019). For extraction and translation,
    greedy is fine.
  - Order matters: temperature then top-p keeps a different set from top-p then temperature.
  - Sampling makes outputs random variables, so evals report distributions (`evals.statistics`).
    Even $T=0$ isn't guaranteed deterministic on GPUs, because batching and floating-point order
    change.
  - Repetition penalties are blunt. They also punish needed repeats, such as variable names in code.
- Lab: `sampling-lab` (`temperature`). Predict first: on a peaked distribution with logits listed,
  what is p(" time") at $T=0.5$? → 0.995. Then (`topk-flat`): with top-k = 3 on a flat
  distribution, what fraction of probability is discarded? → About 75%.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) Sorted probabilities [0.50, 0.20, 0.15, 0.10, 0.05] with top-p
     0.8. Which tokens are kept, and what is the second token's renormalised probability? → The first
     three (cumulative 0.85). $0.20/0.85=0.235$ (±0.002).
  2. [numeric] (O1) Logits [2, 1, 0] at $T=0.5$. Probability of the top token? → 0.867 (±0.003).
  3. [find-the-bug] (O5) `top = probs.topk(k)` / `idx = torch.multinomial(top.values, 1)` /
     `return idx`. Which line? → Line 3. `idx` indexes the top-k list, not the vocabulary. Return
     `top.indices[idx]`.
  4. [choice] (O4) You extract an invoice date into a JSON field. Which decoding? → $T=0$ with
     constrained output (`eng.structured-output`). Distractors: "$T=1$, top-p 0.95" — diversity is a
     defect here; "Beam size 20" — costly and favours short outputs; "$T=1.5$" — more invented
     dates.
  5. [free recall] (O3) Why does beam search hurt open-ended generation? → It maximises sequence
     likelihood, and high-likelihood continuations are generic and repetitive.
- Review cards:
  - Does temperature change the most likely token → never. It only sharpens or flattens.
  - Why top-p over top-k → the kept set adapts to how peaked the distribution is
  - What would happen if you sampled at $T=1.5$ for data extraction → more invalid or invented
    values
  - Why an eval at $T>0$ needs error bars → each run is a random sample of outputs
- Build: `sample(logits, temperature, top_k, top_p, rng)`. Checked by `pytest tests/test_sample.py`:
  - over $10^5$ draws, empirical frequencies match the analytically filtered distribution
    (chi-square, $p>0.001$);
  - $T=0$ returns the argmax;
  - `top_k=1` equals greedy;
  - property test: a filtered token is never emitted.

  (~60 min)
- Sources: Holtzman et al. 2019, "The Curious Case of Neural Text Degeneration", ICLR 2020, arXiv
  1904.09751. Fan, Lewis, Dauphin 2018, "Hierarchical Neural Story Generation", ACL, arXiv 1805.04833.
  Nguyen et al. 2024, "Turning Up the Heat: Min-p Sampling for Creative and Coherent LLM Outputs",
  ICLR 2025, arXiv 2407.01082. Schaeffer, Kazdan, Denisov-Blanch 2025, "Min-p, Max Exaggeration: A
  Critical Analysis of Min-p Sampling in Language Models" (first posted as "Turning Down the Heat"),
  arXiv 2506.13681.

### `tf.kv-cache` — Generation is memory-bound: the KV cache
- Path: spine
- Promise: Implement a KV-cached sampler, and compute cache memory and the decode-speed ceiling for
  any model.
- Minutes: read 20 · practice 25
- Prerequisites: `tf.sampling`, `tf.multi-head`
- Objectives:
  - O1: Explain why caching K and V is exact under a causal mask, and why Q isn't cached.
  - O2: Compute KV-cache bytes as $2\cdot L\cdot n_{kv}\cdot d_h\cdot T\cdot B\cdot\text{bytes}$.
  - O3: Implement incremental decoding with a cache and verify it matches uncached outputs.
  - O4: Compare prefill and decode, and compute the bandwidth bound on decode speed.
- Hook: An 80-layer model with $d=8192$ and full multi-head attention stores 2.5 MiB of keys and
  values per token in fp16. One 32k-token conversation needs 80 GiB, more than an entire 80 GB
  accelerator. With 8 K/V heads (GQA) it needs 10 GiB.
- Socratic sequence:
  1. Q: You've generated 500 tokens and want token 501. Rerunning all 501 positions, which earlier
     computations come out different from last step? → None. Under the causal mask, earlier keys and
     values can't depend on later tokens. Wrong: "All of them, the new token changes the context."
     → Follow-up: can token 37's key depend on token 501?
  2. Q: So keep K and V for past tokens. Why not keep Q? → Past queries are never used again. Only
     the newest query attends. Wrong: "Past positions need their outputs recomputed." → Follow-up:
     to predict token 502, do you need new outputs at earlier positions?
  3. Q: $L=32$, 8 K/V heads, $d_h=128$, fp16. How many bytes per token of cache, and how many at
     8,192 tokens? → $2\cdot32\cdot8\cdot128\cdot2=131{,}072$ B (128 KiB). 1 GiB per sequence.
     Wrong: "64 KiB" → Follow-up: how many tensors per layer go into the cache?
  4. Q: Each decoding step reads every weight once and does about 2 FLOPs per weight. The
     accelerator does $10^{15}$ FLOP/s and reads 3.35 TB/s. For 8B parameters in bf16 (16 GB),
     which takes longer: the reads or the math? → The reads: 4.8 ms against 0.016 ms. Decode is
     memory-bound. Wrong:
     "The math, LLMs are compute-heavy." → Follow-up: compute both times.
  5. Q: Now decode 64 sequences together. The weights are read once per step for all 64. What
     happens to tokens per second, and what eventually stops you adding sequences? → Throughput
     rises nearly 64×, until either compute binds or the KV caches fill memory. Wrong: "Nothing
     changes, each sequence needs its own pass." → Follow-up: do the 64 sequences use different
     weights?
- Outline:
  - With a cache, step $t$ projects one new token and attends over $t$ cached keys. Without one, it
    recomputes projections for all $t$ positions.
  - Cache bytes per token: $2\cdot L\cdot n_{kv}\cdot d_h\cdot\text{bytes}$. GQA and MQA divide it
    by $h/n_{kv}$. An 8-bit cache halves it again.
  - Multi-head latent attention (MLA) caches one compressed vector per token per layer and rebuilds
    keys and values from it. DeepSeek-V2 reports a cache 93.3% smaller than its earlier 67B dense
    model's (DeepSeek-AI 2024).
  - Prefill processes the prompt in parallel and is matrix-multiply heavy, so compute-bound. Decode
    produces one token per step and must read all weights plus the cache, so memory-bound.
  - Ceiling at batch 1: tokens/s ≤ bandwidth ÷ bytes read per step.
  - Batching spreads each weight read over many sequences, but every sequence brings its own cache.
    Cache memory sets the maximum batch (`llm.inference`).
  - A new token's RoPE position is the current cache length.
- Lab: `roofline` (`batch-one`). Predict first: an 8B model in bf16, batch 1, context 512, on an
  accelerator with 3.35 TB/s. At most how many tokens per second can decode reach? → About 220.
  Each token reads roughly 15 GB of weights: the input embedding table is indexed, not read in
  full. Then raise the batch and predict where the line meets the compute roof.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [derivation-to-number] (O2) $L=32$, $n_{kv}=8$, $d_h=128$, fp16, context 8,192, batch 16. Cache
     size? → 128 KiB × 8,192 × 16 = **16 GiB** (±1%).
  2. [derivation-to-number] (O4) $10^{15}$ FLOP/s and 3.35 TB/s, fp16 weights (2 bytes, about 2
     FLOPs per weight per token). Roughly what batch makes decode's weight matmuls compute-bound? →
     The ridge is $10^{15}/3.35\times10^{12}\approx300$ FLOP/byte, and intensity ≈ $B$ FLOP/byte,
     so $B\approx300$ (±10%).
  3. [numeric] (O4) Batch-1 ceiling: 7B parameters in int8 (7 GB) at 1 TB/s, cache ignored? → 143
     tokens/s (±2%).
  4. [find-the-bug] (O3) Cache layout $(B,h,T,d_h)$. `k_cache = torch.cat([k_cache, k_new], dim=1)`.
     What's wrong? → It concatenates along heads. Time is `dim=2`.
  5. [choice] (O1) Why cache K and V but not Q? → Past queries are never used again. Each step needs
     only the new query against all keys. Distractors: "Q is bigger" — same shape; "Q changes when
     new tokens arrive" — nothing in the past changes under a causal mask; "Q is cached too" — it
     isn't needed.
  6. [short design] (O4) Prefilling a 2,000-token prompt against decoding 2,000 tokens on the same
     hardware: which takes longer, and why? Rubric: decode. It is 2,000 sequential memory-bound
     steps. Prefill is one parallel compute-bound pass.
- Review cards:
  - KV-cache bytes per token → $2\cdot L\cdot n_{kv}\cdot d_h\cdot\text{bytes}$
  - Why decode is memory-bound → each step reads all weights for about 2 FLOPs per weight
  - What would happen to batch-1 decode speed if weights went from fp16 to int4 → up to about 4×
    faster, since there are 4× fewer bytes to read
  - What limits batch size in serving → KV-cache memory
  - Why caching is exact → under a causal mask, past keys and values never change
- Build: `generate.py` with a KV cache for the `tf.gpt` model. Checked by
  `pytest tests/test_kv.py`:
  - cached and uncached logits match at every step to 1e-4, as a property test over prompt lengths
    1–64;
  - cache tensor sizes after $n$ steps match the formula;
  - generating 256 tokens is at least 3× faster than uncached on the CPU config. This check is
    reported, not failed.

  (~150 min)
- Sources: Pope et al. 2022, "Efficiently Scaling Transformer Inference", arXiv 2211.05102. Shazeer
  2019, arXiv 1911.02150. Ainslie et al. 2023, arXiv 2305.13245. DeepSeek-AI 2024, "DeepSeek-V2: A
  Strong, Economical, and Efficient Mixture-of-Experts Language Model", arXiv 2405.04434.

### `tf.long-context` — A long context window isn't long-context ability
- Path: elite
- Promise: Compute what long context costs, and design a test that shows whether a model uses
  information 100,000 tokens back.
- Minutes: read 22 · practice 22
- Prerequisites: `tf.positional`, `tf.kv-cache`
- Objectives:
  - O1: Compute how KV memory and attention FLOPs scale from 8k to 128k context.
  - O2: Explain position interpolation, and why RoPE fails beyond its training length without it.
  - O3: Explain sliding-window attention and attention sinks, with their trade-offs.
  - O4: Design an eval that separates literal retrieval from reasoning over long context.
- Hook: Liu et al. (2023) moved the document holding the answer through a long multi-document
  context. Accuracy was highest with it at the start or end, and lowest in the middle.
- Socratic sequence:
  1. Q: Context grows from 8k to 128k. By what factor does the per-sequence KV cache grow, and by what
     factor do attention-score FLOPs over the whole sequence grow? → 16× and 256×. Wrong: "Both 16×"
     → Follow-up: how does the number of query–key pairs grow with $T$?
  2. Q: A RoPE model trained at 4k runs at 16k with every position divided by 4. What do you lose? →
     Local resolution: neighbours now sit 0.25 apart, so a short fine-tune is needed. Wrong:
     "Nothing" → Follow-up: tokens 100 and 101 now sit at 25 and 25.25. Did training ever show the
     model a fractional offset?
  3. Q: With sliding-window attention, each token sees the previous 4,096 tokens. Over 32 layers, how
     far back can information travel? → $32\times4096=131{,}072$ tokens, in principle. Wrong:
     "4,096" → Follow-up: layer 2 at position $t$ reads layer-1 outputs at $t-4096$. What did those
     outputs read?
  4. Q: You stream with a window cache that evicts the oldest tokens. Generation falls apart when the
     very first tokens leave, though they carry no content. Why? → Heads park excess attention
     weight on the first tokens, which act as attention sinks. Wrong: "They held the instructions."
     → Follow-up: replace them with a meaningless placeholder token. Does generation recover?
  5. Q: A model finds "the password is 7412" anywhere in 128k tokens. Can it therefore find every
     pair of conflicting clauses in a 128k-token contract? → No. A needle test checks literal lookup,
     while aggregation and multi-hop reasoning fail sooner. Wrong: "Yes, it uses the whole window."
     → Follow-up: what must the model compare in the needle test, and what in the conflict question?
- Outline:
  - KV memory grows linearly in $T$. Attention FLOPs over a whole sequence grow with $T^2$.
  - RoPE beyond its training length meets rotation angles it never saw. Position interpolation
    rescales positions (Chen et al. 2023). YaRN rescales frequency bands differently (Peng et al.
    2023). Both need some fine-tuning.
  - Sliding windows cap memory and compute. The receptive field grows with depth, but signal
    weakens over hops.
  - Attention sinks: keeping the first few tokens in a window cache keeps streaming stable (Xiao et
    al. 2023).
  - Many recent models mix layer types to cut the cache. Gemma 2 alternates 4,096-token
    sliding-window layers with global layers (Gemma Team 2024). Jamba has one attention layer for
    every seven Mamba (state-space) layers, and only attention layers keep a KV cache (Lieber et al.
    2024).
  - Effective context is shorter than advertised. Needle tests saturate early. Benchmarks with
    multi-hop and aggregation tasks show larger drops (Hsieh et al. 2024).
  - Long context or retrieval is a cost and quality decision you measure (`eng.rag`).
- Lab: `roofline` (context control). Predict first: for an 8B model at batch 32, does going from
  8k to 128k context change decode tokens/s more through compute or through memory? → Memory. The
  cache reads grow 16× while the weight reads stay the same.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [short design] (O4) Design a long-context eval for a contract-review product that a needle test
     would pass and the product would fail. Rubric: tasks that need aggregation or multi-hop
     reasoning across clauses; distractor clauses similar to the target; evidence placed in many
     position buckets; accuracy reported per bucket with intervals; a retrieval baseline for
     comparison.
  2. [derivation-to-number] (O3) Window 4,096 and 32 layers. Theoretical receptive field? →
     131,072 tokens.
  3. [derivation-to-number] (O3) At 128k context, half the layers are global and half use a
     4,096-token window. What fraction of the all-global KV cache is left? →
     $0.5+0.5\times4096/131072=0.516$ (±0.005). The global layers now hold almost all of it.
  4. [numeric] (O1) 8k → 128k. Factor on attention-score FLOPs for one full forward pass? → 256.
  5. [choice] (O2) Trained at 4k with RoPE, run at 16k with position interpolation by 4. What
     happens? → Positions are scaled by 1/4. Local resolution drops, and a brief fine-tune
     recovers most of it. Distractors: "Nothing, RoPE extrapolates" — unseen angles break it; "The
     KV cache shrinks 4×" — the token count is unchanged; "The model reads every fourth token" —
     every token is still present.
  6. [free recall] (O3) What is an attention sink? → The first tokens receive large attention
     whatever their content. Evicting them from a window cache breaks generation.
- Review cards:
  - Attention FLOPs over a sequence when context grows $k$× → $k^2$×
  - Why RoPE breaks past its training length → the slow pairs see rotation angles training never
    produced
  - What would happen if a streaming cache evicted the first tokens → attention sinks vanish and
    output degrades
  - Why a needle test overstates long-context ability → it checks literal lookup, not aggregation
    or multi-hop reasoning
- Build: none.
- Sources: Liu et al. 2023, "Lost in the Middle: How Language Models Use Long Contexts", TACL, arXiv
  2307.03172. Chen et al. 2023, "Extending Context Window of Large Language Models via Positional
  Interpolation", arXiv 2306.15595. Peng et al. 2023, "YaRN: Efficient Context Window Extension of
  Large Language Models", arXiv 2309.00071. Xiao et al. 2023, "Efficient Streaming Language Models
  with Attention Sinks", arXiv 2309.17453. Beltagy, Peters, Cohan 2020, "Longformer", arXiv
  2004.05150. Hsieh et al. 2024, "RULER: What's the Real Context Size of Your Long-Context Language
  Models?", arXiv 2404.06654. Gemma Team 2024, "Gemma 2: Improving Open Language Models at a
  Practical Size", arXiv 2408.00118. Lieber et al. 2024, "Jamba: A Hybrid Transformer-Mamba Language
  Model", arXiv 2403.19887.

### `tf.encoders` — Encoders still win at embedding and ranking
- Path: elective
- Promise: Choose between encoder-only, decoder-only and encoder–decoder models for a task, and
  explain masked language modelling.
- Minutes: read 18 · practice 15
- Prerequisites: `tf.transformer-block`
- Objectives:
  - O1: Explain masked language modelling and why bidirectional attention suits classification and
    embeddings.
  - O2: Compare training targets per sequence for masked and causal language modelling.
  - O3: Choose an architecture for retrieval embeddings, reranking, classification, translation and
    chat.
- Hook: BERT computes a loss on 15% of tokens, while a causal LM computes one on all of them. On the
  same text, the decoder gets about 6.7 times as many training targets.
- Socratic sequence:
  1. Q: Fill the blank: "The [MASK] barked at the mail carrier." Does the text to the right help? →
     Yes, "barked" decides it. A causal model can't see it. Wrong: "The left context is enough." →
     Follow-up: fill it using only "The".
  2. Q: A 512-token sequence. How many positions carry a loss under 15% masking, and how many under
     causal language modelling? → About 77, against 511. Wrong: "The same" → Follow-up: count the
     positions with a target in each.
  3. Q: You rerank 100 passages per query. A cross-encoder reads query and passage together. A
     bi-encoder embeds each separately. Which one lets you precompute passage vectors, and which is
     more accurate? → The bi-encoder precomputes. The cross-encoder is more accurate because query
     tokens attend to passage tokens. Wrong: "The cross-encoder can precompute too." → Follow-up:
     what input does the cross-encoder need for each score?
- Outline:
  - Encoder: bidirectional attention with no causal mask, trained to fill masked tokens.
  - Encoder–decoder: the decoder cross-attends to encoder outputs, with Q from the decoder and K and
    V from the encoder (T5).
  - Decoder-only won generation: one objective, every token a target, and in-context learning that
    improves with scale.
  - Encoders remain the right tool for embedding models (`eng.retrieval`), cross-encoder rerankers
    (`eng.rag`) and cheap low-latency classifiers.
- Lab: Worked prediction: "15% masking against causal LM on 512 tokens: predict the ratio of
  training targets." → About 6.7.
- Practice (hardest first; at least 3, at least half non-recognition):
  1. [find-the-bug] (O1) A BERT reimplementation passes `is_causal=True` to its attention. Which
     capability is lost? → Right context. The model can't use "barked" to fill the blank, which is
     the point of masked language modelling.
  2. [numeric] (O2) Masking rate 15%. Ratio of causal targets to masked targets per sequence? →
     $1/0.15=6.67$ (±0.05).
  3. [choice] (O3) Rerank the top 50 passages within 200 ms. → A small cross-encoder. Distractors:
     "A bi-encoder" — less accurate, and its strength is first-stage retrieval; "A large chat model
     scoring each passage" — too slow and costly per pair; "BM25" — already the first stage.
  4. [free recall] (O1) In cross-attention, where do Q, K and V come from? → Q from the decoder; K
     and V from the encoder output.
- Review cards:
  - Why masked LM suits classification and embeddings → every position sees both left and right
    context
  - Its cost → a loss on only about 15% of positions
  - What would happen if you embedded documents with a causal model's last token without
    fine-tuning → weaker embeddings, because the training objective didn't target a sentence vector
  - Cross-encoder against bi-encoder → joint attention is more accurate; separate encoding is
    precomputable and fast
- Build: none.
- Sources: Devlin et al. 2018, "BERT", arXiv 1810.04805. Raffel et al. 2019, "Exploring the Limits
  of Transfer Learning with a Unified Text-to-Text Transformer", arXiv 1910.10683. Reimers, Gurevych
  2019, "Sentence-BERT", arXiv 1908.10084. Nogueira, Cho 2019, "Passage Re-ranking with BERT", arXiv
  1901.04085.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `tf` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. No path has more than 12 `tf` lessons, so there is one exam. Prerequisite tracks: `dl`, `math`.
  - Spine: 9 lessons; 6 items from prerequisite tracks, 18 from `tf`.
  - Elite path: 10 lessons; 4 items from prerequisite tracks, 20 from `tf`.
  - With `tf.encoders` started too: 11 lessons; 2 items from prerequisite tracks, 22 from `tf`.
- Objectives covered:
  - all spine objectives of `tf` (`tf.tokenization` to `tf.kv-cache`);
  - for elite learners, `tf.long-context` O1–O3;
  - from earlier tracks: `math.entropy` (cross-entropy in nats), `dl.backprop` (softmax gradient),
    `code.broadcasting` (shapes through reshapes), `dl.training-diagnostics` (reading a loss curve).
- Sample items:
  1. [numeric] A model has $L=24$, $n_{kv}=4$, $d_h=128$ and a bf16 cache. How large is the KV cache
     for batch 8 at 32,768 tokens? → $2\cdot24\cdot4\cdot128\cdot2=49{,}152$ B per token (48 KiB);
     ×32,768×8 = **12 GiB**.
  2. [find-the-bug] `w = scores.softmax(-1)` / `w = w.masked_fill(mask == 0, 0.0)` / `out = w @ v`.
     Which line, and what does it leak? → Line 2. The mask is applied after the softmax, so future
     scores still sit in each row's normaliser and outputs depend on future tokens. Mask with
     $-\infty$ before the softmax.
  3. [derivation-to-number] (`dl.backprop`, `math.entropy`) Logits $z=[0,\ln3]$, target class 0. The
     gradient of cross-entropy with respect to $z$? → $\text{softmax}(z)-y=[0.25-1,\,0.75]=
     [-0.75,\,0.75]$.

