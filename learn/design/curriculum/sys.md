# ML systems (`sys`)
Phase: 7 · Lessons: 12 · Core hours: 29.6 · Spine hours: 22.2

Hours in every track file count reading + practice + build for each lesson. Core hours cover every
lesson in the track (spine, elite and elective); spine hours cover spine lessons only. Boss exams and
capstones are listed separately in `phases-6-9-summary.md`.

## Why this track exists
Every decision about training or serving a model is an arithmetic problem before it is a coding problem: will it fit, how long will it take, which resource is the bottleneck, what will it cost. Teams that cannot do that arithmetic buy the wrong hardware, pick parallelism layouts that leave GPUs idle, and ship servers that use a few percent of the compute they pay for. This track makes the learner reason with numbers: FLOPs, bytes, bandwidth, arithmetic intensity, the roofline, the memory taken by weights, gradients, optimizer states and activations, what each form of parallelism shards and what it communicates, and how batching and paged KV caches set the economics of serving.

## What it leaves out, and why
- **GPU programming in CUDA C++.** The elite `sys.kernels` lesson uses Triton, which exposes the tiling and memory ideas without warp-level detail. CUDA is a specialisation for kernel engineers.
- **Compiler internals** (XLA, TorchInductor passes, MLIR). Learners use `torch.compile` and learn to read what it fused; writing compiler passes is cut.
- **Cluster networking and scheduling** (topology design, Slurm and Kubernetes administration). Bandwidth numbers per link are taught because plans depend on them; operating a cluster is a different job.
- **TPU-specific programming.** The roofline, sharding and collective ideas transfer directly; the chip numbers used are H100-class because they are the most widely published. A TPU appendix is a later addition.
- **Feature stores, orchestration products and MLOps tool tours.** `sys.mlops` teaches the failure modes (skew, drift, silent upstream change, unpowered canaries) and the checks that catch them; any specific product is a configuration exercise.
- **Edge and mobile deployment.** Quantisation is covered in Phase 4 and serving here; device-specific toolchains are cut.

Reference hardware throughout: an H100-class GPU with ≈ 989 TFLOP/s dense bf16, 80 GB of HBM at 3.35 TB/s, ≈ 450 GB/s per direction over NVLink inside a node, and ≈ 50 GB/s (400 Gb/s) per GPU across nodes. Lessons state these each time they are used, and the labs let the learner swap in other chips.

## Entry and exit
- Requires: `code.pytorch`, `dl.mlp`, `dl.optimizers`, `dl.training-diagnostics`, `tf.attention`, `tf.transformer-block`, `tf.kv-cache`, `tf.sampling`, `llm.pretraining`, `llm.scaling-laws`, `llm.moe`, `llm.inference`, `llm.quantization`, `evals.statistics`, `ml.evaluation`
- Exit competences:
  - Read a roofline plot: place an operation by its arithmetic intensity, say which ceiling binds, and predict which change moves it (§1 *Beyond text, systems*).
  - Compute training memory for weights, gradients, optimizer states and activations, and what DDP, ZeRO stages, FSDP, tensor, pipeline, context and expert parallelism each shard and communicate (§1 *Beyond text, systems*).
  - Estimate training time and cost from 6ND, cluster size and MFU, and choose a parallelism layout with numbers (§1 *Language models*: estimate training compute).
  - Compute KV-cache memory and decode throughput bounds, and explain continuous batching and paged attention (§1 *Language models*: KV-cache memory; *AI engineering*: budget cost and latency).
  - Design monitoring and rollout checks that catch silent production failures (§1 *AI engineering*: ship with a measured baseline).

## Lessons

### `sys.gpu` — What a GPU is fast at: FLOPs, bandwidth and the memory hierarchy
- Path: spine
- Promise: Compute a lower bound on any operation's time from its FLOPs and bytes, and say which of the two the GPU will run out of first.
- Minutes: read 22 · practice 27
- Prerequisites: `code.pytorch`, `dl.mlp`, `tf.transformer-block`
- Objectives:
  - O1: Compute time lower bounds for an operation from its FLOPs and bytes moved, given peak compute and bandwidth.
  - O2: Order the memory hierarchy (registers, shared memory, L2, HBM, NVLink, network) by bandwidth and capacity, with orders of magnitude.
  - O3: Compute tensor sizes in fp32, bf16, fp8 and int4.
  - O4: Explain why tensor cores need matching dtypes and dimension multiples, and why tiling lets a matmul reuse data from on-chip memory.
  - O5: Time GPU code correctly, accounting for asynchronous launches.
- Hook: An H100-class GPU performs about 10¹⁵ bf16 FLOPs per second but reads memory at 3.35 × 10¹² bytes per second; for every byte it fetches it must do about 300 FLOPs, or the arithmetic units wait.
- Socratic sequence:
  1. Q: Add two bf16 vectors elementwise. Per element, how many FLOPs and how many bytes move to and from HBM? → 1 FLOP; 6 bytes (two 2-byte reads, one 2-byte write). At 3.35 TB/s, how many elements per second can memory deliver, and what fraction of 989 TFLOP/s does that use? → About 5.6 × 10¹¹ elements/s, so 5.6 × 10¹¹ FLOP/s: under 0.1% of peak. Wrong: "close to peak, GPUs are fast" → Follow-up: memory delivers 3.35 × 10¹² bytes per second and each element needs 6. How many elements is that?
  2. Q: A 4096×4096 by 4096×4096 bf16 matmul. FLOPs? Bytes to read both inputs and write the output once? Time at each ceiling? → 1.37 × 10¹¹ FLOPs, 1.0 × 10⁸ bytes; 0.14 ms of compute versus 0.03 ms of memory traffic. Compute binds. Wrong: "memory binds, the matrices are huge" → Follow-up: compare 0.14 ms with 0.03 ms. Which ceiling takes longer to reach?
  3. Q: Those inputs total 64 MiB, and on-chip shared memory is about 228 KB per streaming multiprocessor. How can the matmul read each input value from HBM only a few times? → Tiling: load a block of each input on chip and use every loaded value in many multiply-adds before evicting it. Wrong: "it cannot; each output reads a full row and column, so every input is read 4,096 times" → Follow-up: put a 128×128 block of each input on chip together. How many multiply-adds can each loaded value take part in before either block is evicted?
  4. Q: You wrap `y = x @ x` in `time.perf_counter()` calls and measure 0.02 ms for a matmul that needs 1.1 ms of arithmetic. What did you measure? → The time to queue the kernel; the CPU returned before the GPU finished. Wrong: "the GPU is faster than its spec" → Follow-up: can any chip beat its own peak FLOP/s? What else could have returned in 0.02 ms?
- Outline:
  - Two ceilings: peak FLOP/s (tensor cores, for matmuls in bf16 or fp8) and memory bandwidth. Non-tensor-core fp32 arithmetic is about 15× slower than bf16 tensor-core arithmetic on this hardware.
  - Hierarchy, fastest to slowest: registers → shared memory/L1 (≈ 228 KB per SM) → L2 (≈ 50 MB) → HBM (80 GB, 3.35 TB/s) → NVLink to peers (≈ 450 GB/s per direction) → network (≈ 50 GB/s per GPU).
  - Tiling turns a memory-heavy problem into a compute-heavy one by reusing on-chip data; awkward shapes (dimensions not multiples of 64 or 128) waste tensor-core tiles.
  - The CPU launches kernels asynchronously; correct timing synchronises, warms up, and takes a median over many runs.
  - Each kernel launch costs microseconds of CPU time; thousands of tiny ops make the CPU the bottleneck (`sys.profiling`).
- Lab: `roofline` in introduction mode. Predict first: place three dots on the empty plot by guessing their FLOPs per byte: vector add, LayerNorm, a 4096³ matmul. Then reveal their true positions and ceilings.
- Practice (hardest first):
  1. [derivation-to-number] (O1) GELU over a bf16 tensor of 2³⁰ elements, reading and writing it once, at 3.35 TB/s. Lower bound on time? → 2³⁰ × 4 B = 4.29 GB; **1.28 ms** (tolerance ±0.05 ms).
  2. [numeric] (O1) Compute-bound time for an 8192³ bf16 matmul at 989 TFLOP/s? → 2 × 8192³ = 1.10 × 10¹² FLOPs; **1.11 ms** (tolerance ±0.03 ms).
  3. [find-the-bug] (O5) Pick the line.
     ```
     1 x = torch.randn(8192, 8192, device="cuda", dtype=torch.bfloat16)
     2 torch.cuda.synchronize()
     3 t0 = time.perf_counter()
     4 for _ in range(100): y = x @ x
     5 t1 = time.perf_counter()
     6 print((t1 - t0) / 100)
     ```
     → **Line 5**: call `torch.cuda.synchronize()` before reading the clock; as written it measures launch time. Distractors: line 2, "unnecessary" — it keeps `randn` out of the timing. Line 4, "the result is discarded so PyTorch skips the work" — eager PyTorch does not eliminate dead code.
  4. [numeric] (O3) Weights of a 7B model in fp32, bf16, fp8, int4? → **28 GB, 14 GB, 7 GB, 3.5 GB.**
  5. [ordering] (O2) Order by bandwidth, highest first: HBM, registers, network link per GPU, shared memory, NVLink, L2. → Registers, shared memory, L2, HBM, NVLink, network.
  6. [free recall] (O4) Why must a large matmul be tiled to approach peak FLOP/s, and what do tensor cores ask of its shapes? → Each tile of A and B loaded from HBM into shared memory is reused for a whole tile of outputs, so FLOPs per HBM byte grow with tile size; without reuse every multiply–add reads its operands from HBM and the kernel is memory-bound. Tensor cores need both operands in a supported dtype and dimensions in multiples of 8 or 16 elements, or the kernel pads or takes a slower path.
- Review cards:
  - Time lower bound for an op → max(FLOPs ÷ peak FLOP/s, bytes ÷ bandwidth).
  - Reference GPU numbers → ≈ 989 TFLOP/s bf16; 3.35 TB/s HBM; 80 GB.
  - Why does a matmul reach peak while a vector add cannot? → Tiling reuses each loaded value many times; elementwise ops use each byte once.
  - What would happen if you timed GPU code without synchronising? → You would measure kernel launch time, not execution.
- Build: Microbenchmarks: achieved bandwidth of a large copy and achieved FLOP/s of matmuls from 256 to 8192 on the learner's hardware (CPU fallback allowed). Auto-check: the grader compares the learner's timings with CUDA-event timings; results must not exceed the hardware's peaks (which catches unsynchronised timing); output JSON schema. (~60 min)
- Sources: NVIDIA 2022, "NVIDIA H100 Tensor Core GPU Architecture" (whitepaper). Jia, Maggioni, Staiger, Scarpazza 2018, "Dissecting the NVIDIA Volta GPU Architecture via Microbenchmarking", arXiv:1804.06826. He 2022, "Making Deep Learning Go Brrrr From First Principles" (blog post).

### `sys.roofline` — Arithmetic intensity decides which ceiling you are under
- Path: spine
- Promise: Compute the arithmetic intensity of matmuls, decode steps, elementwise ops and attention, place each on a roofline, and predict which change moves it up.
- Minutes: read 20 · practice 32
- Prerequisites: `sys.gpu`, `tf.kv-cache`
- Objectives:
  - O1: Compute arithmetic intensity for matmul, matrix-vector, elementwise and attention operations.
  - O2: Compute a GPU's ridge point from its peaks and say whether an operation is compute- or memory-bound.
  - O3: Predict the batch size at which LLM decode becomes compute-bound.
  - O4: Predict which optimisation (fusion, larger batch, lower precision) raises a given operation's attainable throughput.
  - O5: State what the roofline ignores.
- Hook: Decoding one token of a 7B model at batch 1 does 14 GFLOPs and reads 14 GB of weights; on a GPU that needs about 300 FLOPs per byte to stay busy, the arithmetic units idle 99.7% of the time.
- Socratic sequence:
  1. Q: Batch-1 decode for a 7B bf16 model: FLOPs per token (about 2 per parameter) and bytes of weights read? FLOPs per byte? → 14 GFLOP; 14 GB; 1. Wrong: "2, two FLOPs per parameter" → Follow-up: each bf16 parameter is 2 bytes. FLOPs per parameter divided by bytes per parameter?
  2. Q: The GPU's peak divided by its bandwidth is 989 / 3.35 ≈ 295 FLOPs per byte. At 1 FLOP per byte, what fraction of peak is reachable? → About 0.34%. Wrong: "all of it; the kernel takes longer" → Follow-up: at 1 FLOP per byte and 3.35 TB/s, how many FLOPs per second can arrive at the cores? Divide by 989 TFLOP/s.
  3. Q: Decode 64 sequences together. FLOPs per step? Weight bytes per step? Intensity? → 64× the FLOPs, the same weight bytes; about 64. At what batch does the weight matmul reach the ridge? → About 300 (ignoring KV-cache reads). Wrong: "batching doesn't change intensity, every sequence needs the weights" → Follow-up: do 64 sequences read the weights 64 times, or once per step?
  4. Q: Store the weights in int4 and dequantise inside the kernel. Batch-1 intensity? Upper bound on speedup? → About 4 FLOPs per byte; up to 4×, minus dequantisation cost and KV-cache reads. Wrong: "8×, int4 is eight times smaller" → Follow-up: eight times smaller than fp32. The baseline here stores bf16. How many bits is that?
  5. Q: LayerNorm over a large activation: can a bigger batch raise its intensity? → No; every element is read and written once whatever the batch. Wrong: "yes, a bigger batch raises intensity" → Follow-up: in step 3, batching helped because 64 sequences shared one read of the weights. What does LayerNorm read that two sequences could share? What can? → Fusing it into neighbouring kernels so the data is read once for several operations. The lesson then draws the roofline and these moves on it.
- Outline:
  - Intensity I = FLOPs ÷ bytes moved from HBM; attainable FLOP/s = min(peak, I × bandwidth).
  - Ridge = peak ÷ bandwidth ≈ 295 FLOPs/byte for the reference GPU in bf16.
  - Square bf16 matmul of side n: I ≈ n/3, compute-bound above n ≈ 900.
  - Decode: $I=2Bd^2/(2d^2+4Bd)\approx B$ for B ≪ d; batch is the lever, KV-cache reads (≈ 1 FLOP per byte) pull it back down at long context.
  - Elementwise, normalisation and softmax have I < 1: fuse them.
  - Lower precision raises intensity (fewer bytes) and the ridge moves (fp8 peak is about double bf16's).
  - The roofline is a bound: it ignores latency, cache effects, launch overhead and overlap. Use it to say what is possible, then measure.
- Lab: `roofline`. Predict first: at what batch size does a 4096×4096 decode matmul cross the ridge in bf16, counting weight reads only? If the weights are stored in fp8 and dequantised for a bf16 multiply, does that batch move up or down, and to about what? Then drag the batch and dtype controls and watch the dot cross. Reveal: about 295 in bf16; about 148 with fp8 weights, because each weight byte now feeds 2B FLOPs. If the multiply also runs in fp8, the ridge itself doubles to about 590 FLOPs per byte and the crossing stays near 295.
- Practice (hardest first):
  1. [derivation-to-number] (O1, O3) Decode for a d×d bf16 linear layer at batch B, counting weight reads only. Intensity as a function of B, and the B at which it reaches the ridge of a 989 TFLOP/s, 3.35 TB/s GPU? → **I = B; B ≈ 295.**
  2. [numeric] (O1) Intensity of a 4096³ bf16 matmul counting both input reads and the output write? → 2·4096³ / (3·4096²·2) = **1,365 FLOPs/byte** (tolerance ±5).
  3. [choice] (O2) LayerNorm over an (8, 4096, 4096) bf16 tensor takes 0.9 ms on a 3.35 TB/s GPU. Is it near its roofline? → **No: one read and one write is 537 MB, 0.16 ms at peak bandwidth; 0.9 ms suggests several passes over memory. Fuse it.** Distractors: "Near the roofline, compute-bound" — LayerNorm's intensity is below 1. "Near the roofline, memory-bound" — it is 5.6× slower than the memory bound. "Slow because tensor cores are idle" — LayerNorm does not use tensor cores.
  4. [multi-select] (O4) Which raise the arithmetic intensity of decode? → **Larger batch ✓; weight quantisation ✓; speculative decoding, which verifies several tokens per weight read ✓.** Distractors: "Tensor parallelism" — splits work across GPUs; per-GPU intensity is unchanged. "Longer context" — adds KV-cache reads at about 1 FLOP per byte, lowering it.
  5. [numeric] (O4) Batch-1 decode of a 7B model moves from bf16 to int4 weights. Speedup upper bound? → **About 4×**, less after dequantisation and KV reads.
  6. [free recall] (O5) Name three things the roofline model ignores. → Any three of: launch latency and fixed overhead, which dominate small operations; reuse in caches beyond the one memory level counted; communication between GPUs; occupancy and pipeline stalls that hold a kernel below both ceilings; clock throttling under power limits.
- Review cards:
  - Arithmetic intensity → FLOPs ÷ bytes moved from slow memory.
  - Ridge point of the reference GPU in bf16 → ≈ 295 FLOPs/byte.
  - Decode intensity at batch B → ≈ B (weights only).
  - What would happen to decode intensity at very long context? → KV-cache reads grow with context and pull it toward 1.
  - Why can't batching help LayerNorm? → Every element is read and written once regardless of batch.
- Build: `roofline(op, hw)`: intensity and bound for matmul, attention (with and without materialised scores) and elementwise ops. Auto-check: reference table within 1%; property tests: doubling all dimensions of a square matmul doubles intensity; elementwise intensity is independent of size; attainable throughput never exceeds either ceiling. (~45 min)
- Sources: Williams, Waterman, Patterson 2009, "Roofline: An Insightful Visual Performance Model for Multicore Architectures", Communications of the ACM 52(4). Pope et al. 2022, "Efficiently Scaling Transformer Inference", arXiv:2211.05102. Austin et al. 2025, *How to Scale Your Model* (Google DeepMind, online book).

### `sys.profiling` — Measure before you optimise: reading a training-step trace
- Path: spine
- Promise: Read a profiler trace, attribute step time to its causes, compute MFU, and pick the optimisation with the largest possible gain.
- Minutes: read 18 · practice 28
- Prerequisites: `sys.roofline`, `dl.training-diagnostics`
- Objectives:
  - O1: Attribute step time in a trace to data loading, forward, backward, optimizer, communication and idle gaps.
  - O2: Compute model FLOPs utilisation (MFU) from measured throughput.
  - O3: Diagnose a dataloader-bound, launch-bound or host-sync-bound step from its trace signature.
  - O4: Bound any optimisation's end-to-end gain with Amdahl's law.
- Hook: A team spends two weeks making attention 3× faster; training speeds up 4%, because attention was 6% of the step and the GPU spent 40% of every step waiting for data.
- Socratic sequence:
  1. Q: Attention is 6% of step time. You make it 3× faster and change nothing else. New step time as a fraction of the old? → 0.94 + 0.02 = 0.96. Wrong: "much faster, attention is the expensive part" → Follow-up: what fraction of the step did your change touch?
  2. Q: Before touching anything, what one measurement tells you where the time goes? → A timeline trace of CPU and GPU activity for a few steps. Wrong: "wrap each function in Python timers" → Follow-up: recall `sys.gpu`: what did `time.perf_counter()` measure around a CUDA call?
  3. Q: The trace shows GPU kernels of 20 μs separated by 30 μs gaps, and the CPU thread at 100%. Which resource is the bottleneck? → The CPU issuing kernels. Wrong: "the GPU, kernels are slow" → Follow-up: what is the GPU doing during the 30 μs gaps?
  4. Q: A 1.3B dense model trains at 380,000 tokens per second on 8 GPUs of 989 TFLOP/s. Using 6N FLOPs per token, what fraction of peak is that? → 2.96 × 10¹⁵ ÷ 7.91 × 10¹⁵ ≈ 37.5%. Wrong: "about 6%" → Follow-up: that used 1.3B FLOPs per token. How many FLOPs per parameter per token do forward and backward need together? Where could the other 62.5% go? → Memory-bound ops, communication, gaps, attention FLOPs not counted. The lesson then states MFU and the trace signatures.
- Outline:
  - MFU = (model FLOPs per token × tokens/s) ÷ (GPUs × peak); about 6N per token for dense training, plus an attention term at long context.
  - A trace has CPU tracks (Python, launches) and GPU streams (kernels, copies, collectives); gaps on the GPU stream are lost time.
  - Signatures: GPU idle between steps → input pipeline. Many tiny kernels with gaps and a busy CPU → launch overhead (fix with `torch.compile`, CUDA graphs, larger work per kernel). `.item()`, `print` of a tensor or a CPU-side condition on GPU data → host sync stall. Collectives not overlapping compute → exposed communication.
  - Amdahl's law: speeding up a fraction f by k gives at most $1/((1-f)+f/k)$.
  - Measurement hygiene: warm-up, synchronisation, median over steps, fixed inputs.
- Lab: Worked prediction. Predict first: in a provided trace screenshot, estimate the percentage of step time the GPU is idle before measuring it. Then measure it with the trace viewer's selection tool and compare.
- Practice (hardest first):
  1. [derivation-to-number] (O2) 1.3B model, 380,000 tokens/s on 8 GPUs at 989 TFLOP/s. MFU (6N, ignore attention)? → 6 × 1.3 × 10⁹ × 380,000 = 2.96 × 10¹⁵; ÷ 7.91 × 10¹⁵ = **37.5%** (tolerance ±0.5 points).
  2. [numeric] (O4) Data loading is 30% of the step; you make it 10× faster. Speedup of the whole step? → 1 / (0.7 + 0.03) = **1.37×** (tolerance ±0.01).
  3. [numeric] (O1) A 400 ms step's trace: waiting for data 60 ms, forward 90 ms, backward 180 ms, optimizer 20 ms, exposed all-reduce 30 ms, idle gaps 20 ms. Share of the step in model compute (forward, backward, optimizer), and the largest other cost? → **72.5%** (290 / 400); **data loading, 15%.**
  4. [find-the-bug] (O3) Pick the line. The loader uses `pin_memory=True`.
     ```
     1 for step, batch in enumerate(loader):
     2     batch = batch.to("cuda", non_blocking=True)
     3     loss = model(batch).mean()
     4     loss.backward(); opt.step(); opt.zero_grad()
     5     losses.append(loss.item())
     6     if step % 100 == 0: log(sum(losses) / len(losses))
     ```
     → **Line 5**: `.item()` forces a GPU-to-CPU sync every step. Keep `loss.detach()` on the GPU and sync every 100 steps. Distractors: line 2, "`non_blocking` is unsafe" — with pinned memory it overlaps the copy. Line 4, "`zero_grad` should come first" — order within the step is fine.
  5. [choice] (O3) GPU kernels of about 20 μs separated by 30 μs gaps; the CPU thread is at 100%. Diagnosis? → **Launch-bound: the CPU cannot issue kernels fast enough. Compile, use CUDA graphs, or increase work per kernel.** Distractors: "Dataloader-bound" — that leaves gaps between steps, not between kernels. "Memory-bound kernels" — those are slow kernels, not gaps. "Exposed communication" — no collectives appear.
- Review cards:
  - MFU → achieved model FLOP/s ÷ peak FLOP/s.
  - Amdahl's bound → $1/((1-f)+f/k)$.
  - What would happen if you logged `loss.item()` every step? → A host sync stall every step.
  - Signature of a launch-bound step → short kernels separated by gaps, CPU saturated.
- Build: Profile a provided slow training script with three planted bottlenecks (per-step host sync, `num_workers=0`, fp32 matmuls). Fix each and record its category and measured gain. Auto-check: step time on the grader's reference GPU at or below target; reported MFU within 5% of the grader's computation; each fix labelled with the right category. (~90 min)
- Sources: Amdahl 1967, "Validity of the single processor approach to achieving large scale computing capabilities", AFIPS Spring Joint Computer Conference. Chowdhery et al. 2022, "PaLM: Scaling Language Modeling with Pathways", arXiv:2204.02311 (MFU definition).

### `sys.kernels` — Fusion, tiling and FlashAttention: cut the bytes, keep the FLOPs
- Path: elite
- Promise: Compute the HBM traffic saved by fusing operations, derive the online-softmax update behind FlashAttention, and write a fused Triton kernel that matches PyTorch numerically.
- Minutes: read 25 · practice 25
- Prerequisites: `sys.profiling`, `tf.attention`
- Objectives:
  - O1: Compute HBM traffic for unfused versus fused chains of elementwise operations.
  - O2: Compute the memory of materialised attention scores for a given batch, head count and sequence length.
  - O3: Derive the online-softmax update (running max, rescaled running sum and output).
  - O4: Explain why FlashAttention recomputes attention in the backward pass instead of storing probabilities.
  - O5: Write a tiled Triton kernel for a fused operation and verify it against PyTorch on random and awkward shapes.
- Hook: One attention layer with 32 heads at 8,192 tokens materialises 2³¹ scores, 4 GiB in bf16, written to HBM and read back twice; FlashAttention computes the same exact result without ever writing them.
- Socratic sequence:
  1. Q: `y = gelu(x * a + b)` with scalars a and b, written as three PyTorch ops over N bf16 elements. Each op reads its input and writes its output. HBM bytes in total? As one fused kernel? → 12N; 4N. Wrong: "6N, three ops at 2 bytes each" → Follow-up: each op reads N bf16 elements and writes N. How many bytes is one op?
  2. Q: Attention scores for batch 1, 32 heads, 8,192 tokens, bf16. Size? → 8,192² × 32 × 2 B = 4 GiB. Softmax needs each row's max and sum before any probability can be written. Must the whole row sit in memory at once to get them? → No. Keep a running max and a running sum, and rescale the sum whenever the max grows; the next question checks the arithmetic. Wrong: "yes, the max is unknown until the whole row has been seen" → Follow-up: you can keep the largest value seen so far. When a larger one arrives, what must happen to the terms already summed against the old max?
  3. Q: You have seen the first half of a row, scores [2, 1]: running max 2, running sum e⁰ + e⁻¹ ≈ 1.368. The second half arrives: [3, 0]. Without revisiting the first half, what is the new sum relative to the new max of 3? → 1.368 × e^(2−3) + e⁰ + e⁻³ ≈ 1.553. Wrong: "add the new terms to the old sum" → Follow-up: the old terms were computed relative to max 2. Relative to max 3, what is the first half's e⁰ now worth?
  4. Q: The backward pass needs the attention probabilities. Store 4 GiB per layer, or recompute them from Q and K tiles? Which costs less on this hardware? → Recompute: the extra FLOPs run at tensor-core speed; the stored version costs HBM capacity and traffic. Wrong: "store them, recomputing doubles the work" → Follow-up: writing and reading 4 GiB at 3.35 TB/s takes about 2.6 ms. Recomputing $QK^\top$ for 32 heads of 128 dimensions is about 5.5 × 10¹¹ FLOPs. How long is that at 989 TFLOP/s? The lesson then assembles FlashAttention from these pieces.
- Outline:
  - Fusion: keep intermediates in registers or shared memory; elementwise chains drop from k round trips to one.
  - Tiling: blocks of Q, K and V sized to on-chip memory; each loaded block is reused across a whole tile of outputs.
  - Online softmax: running max m, running sum l, running output, all rescaled by $e^{m_\text{old}-m_\text{new}}$ when the max changes. Exact, not an approximation.
  - Backward recomputes scores tile by tile from Q, K and the saved row statistics: O(L) extra memory instead of O(L²).
  - Triton exposes blocks, masks and pointer arithmetic; the compiler handles warps. Accumulate in fp32 and subtract the max for stability.
  - FlashAttention-2 reorganises the work across thread blocks for higher occupancy; later versions use newer hardware features and lower precision.
- Lab: Worked prediction. Predict first: the final softmax probability of the score 3 in the row [2, 1, 3, 0] computed in two blocks, before computing it directly. Reveal: both give 0.644.
- Practice (hardest first):
  1. [derivation-to-number] (O3) Online softmax over blocks [2, 1] then [3, 0]. Running max and sum after each block, the final denominator relative to max 3, and the probability of the score 3? → After block 1: m = 2, l = 1.368. After block 2: m = 3, l = 1.368 × e⁻¹ + 1 + e⁻³ = **1.553**; P(3) = 1 / 1.553 = **0.644** (tolerance ±0.002).
  2. [numeric] (O1) Unfused versus fused HBM traffic for `gelu(x * a + b)` over N bf16 elements, as a ratio? → **3×** (12N vs 4N).
  3. [numeric] (O2) Materialised attention scores, batch 1, 32 heads, 8,192 tokens, bf16? → **4 GiB (4,294,967,296 B).**
  4. [find-the-bug] (O3, O5) Pick the line.
     ```
     1 m, l, acc = -inf, 0.0, 0.0
     2 for s_blk, v_blk in blocks:
     3     m_new = max(m, s_blk.max())
     4     p = exp(s_blk - m_new)
     5     l = l + p.sum()
     6     acc = acc * exp(m - m_new) + p @ v_blk
     7     m = m_new
     8 out = acc / l
     ```
     → **Line 5**: the old sum must be rescaled too: `l = l * exp(m - m_new) + p.sum()`. Distractors: line 6, "`acc` should not be rescaled" — it must be, for the same reason as l. Line 8, "divide inside the loop" — dividing once at the end is correct and cheaper.
  5. [choice] (O4) Why does FlashAttention recompute attention in the backward pass? → **Recomputing costs cheap tensor-core FLOPs; storing the probabilities costs O(L²) memory and HBM traffic.** Distractors: "Stored probabilities lose precision" — not the reason. "The backward pass needs different scores" — they are the same scores. "To make training deterministic" — unrelated.
- Review cards:
  - Online softmax rescale factor → $e^{m_\text{old}-m_\text{new}}$, applied to both the running sum and the running output.
  - Why fuse elementwise ops? → They are memory-bound; fusion removes round trips to HBM.
  - What would happen to memory if attention materialised scores at 32k tokens? → 16× the 8k figure per layer: 64 GiB for 32 heads in bf16.
  - Recompute vs store in FlashAttention's backward → recompute; FLOPs are cheap, bytes are not.
- Build: A fused softmax or fused LayerNorm-plus-residual kernel in Triton. Auto-check: property tests over random shapes, including non-powers of two and length-1 rows: max absolute error against PyTorch below 1e-2 in bf16 and 1e-5 in fp32; achieved bandwidth at least 70% of a copy kernel's on the same GPU. (~180 min)
- Sources: Milakov, Gimelshein 2018, "Online normalizer calculation for softmax", arXiv:1805.02867. Dao et al. 2022, "FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness", arXiv:2205.14135. Dao 2023, "FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning", arXiv:2307.08691. Tillet, Kung, Cox 2019, "Triton: An Intermediate Language and Compiler for Tiled Neural Network Computations", MAPL 2019.

### `sys.training-memory` — Where training memory goes: weights, gradients, optimizer states, activations
- Path: spine
- Promise: Compute the memory of a training run line by line and choose the cheapest fix when it does not fit.
- Minutes: read 22 · practice 30
- Prerequisites: `sys.gpu`, `dl.optimizers`, `llm.pretraining`
- Objectives:
  - O1: Compute bytes per parameter for mixed-precision AdamW: weights, gradients, fp32 master copy, two moments.
  - O2: Compute activation memory per transformer layer with and without materialised attention scores and with activation checkpointing.
  - O3: Choose among activation checkpointing, smaller micro-batches with gradient accumulation, and sharding, and predict each one's compute cost.
  - O4: Explain why bf16 training needs no loss scaling and where fp8 needs scaling factors.
- Hook: A 7B model's bf16 weights are 14 GB and fit on one 80 GB GPU; training it with AdamW needs 112 GB before a single activation is stored.
- Socratic sequence:
  1. Q: Training a 7B model with AdamW in mixed precision. List everything you store per parameter, with bytes. → bf16 weights 2, bf16 gradients 2, fp32 master weights 4, Adam first moment 4, second moment 4: 16 bytes, 112 GB. Wrong: "weights and gradients, 28 GB" → Follow-up: what must Adam remember about each parameter between steps, and in what precision does the update happen?
  2. Q: The backward pass of a matmul needs its input. One (sequence × hidden) bf16 tensor at s = 4,096, h = 4,096: size? If a layer keeps about 17 such tensors' worth (Korthikanti et al. count 34 bytes per element of s × h), and there are 32 layers? → 33.5 MB; 570 MB per layer; 18.3 GB. Wrong: "one tensor per layer, its output" → Follow-up: backward through attention and the MLP needs the input of every matmul inside the layer, plus the softmax and activation outputs. Is that one tensor? Double the sequence length? → Double, plus the attention scores grow 4× if they are materialised.
  3. Q: Keep only each layer's input and recompute the rest during backward. If backward costs twice the forward, how much extra compute? → One extra forward: about 33% more. Wrong: "double, you run everything twice" → Follow-up: forward is one third of forward plus backward. What does one more forward add?
  4. Q: fp16's largest value is 65,504 and its smallest normal is about 6 × 10⁻⁵. A gradient of 10⁻⁸ in fp16 becomes what? bf16 keeps fp32's exponent range. What does that remove the need for? → Underflow to zero; loss scaling. Wrong: "10⁻⁸; fp16 has enough precision" → Follow-up: fp16's smallest subnormal is about 6 × 10⁻⁸. What is the nearest value it can store to 10⁻⁸? The lesson then tabulates the whole budget.
- Outline:
  - Model states at 16 bytes per parameter: 2 + 2 + 4 + 4 + 4.
  - Activations grow with micro-batch × sequence × hidden × layers and dominate at long context.
  - Per layer (Korthikanti et al.), $sbh\,(34+5as/h)$ bytes without recomputation; the $5as/h$ term is the attention-score tensors that FlashAttention never stores.
  - Full checkpointing keeps 2sbh bytes per layer and adds a forward pass; selective recomputation targets the cheap-to-recompute, expensive-to-store tensors.
  - Gradient accumulation trades steps for memory with the same mathematical update (batch-statistics layers excepted).
  - bf16 has fp32's exponent range, so no loss scaling; fp8 has too few bits for one global scale and uses per-tensor or per-block scaling factors. The MX formats share one 8-bit power-of-two scale across each block of 32 values (Rouhani et al. 2023); DeepSeek-V3 was trained in fp8 with a scale per 1×128 activation tile and per 128×128 weight block (DeepSeek-AI 2024).
  - Peak memory is what matters; the allocator's fragmentation and temporary buffers sit on top of the estimate.
- Lab: `parallelism-planner` on one GPU (DP, TP and PP all 1) with a custom 1.3B shape (24 layers, hidden 2,048, 16 heads) at sequence 4,096. Predict first: in the GPU's memory bar, which part is tallest, model states or activations, at micro-batch 1 and at micro-batch 8? Then move the micro-batch slider and switch recomputation from none to full.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Activation memory per layer at s = 4,096, b = 1, h = 4,096, a = 32 using $sbh(34+5as/h)$. Then for 32 layers, and for 32 layers without the attention-score term. → 16,777,216 × 194 = **3.25 GB per layer; 104 GB; 18.3 GB** (tolerance ±2%).
  2. [numeric] (O1) Model-state memory for 7B parameters with mixed-precision AdamW? → **112 GB.**
  3. [numeric] (O3) Compute overhead of full activation checkpointing as a fraction of forward + backward, if backward = 2 × forward? → **1/3 ≈ 33%.**
  4. [choice] (O3) A 1.3B model runs out of memory at micro-batch 8, sequence 4,096 on an 80 GB GPU; model states take 21 GB. First fix? → **Activation checkpointing, or micro-batch 2 with 4× gradient accumulation: activations are the problem.** Distractors: "Shard optimizer states (ZeRO-1)" — they are 15.6 GB of a problem that is mostly activations. "fp8 weights" — weights are 2.6 GB. "Shrink the vocabulary" — the output layer is a small share here.
  5. [free recall] (O4) Why does bf16 training not need loss scaling? → Its exponent range matches fp32, so small gradients do not underflow.
- Review cards:
  - Bytes per parameter for mixed-precision AdamW → 16.
  - Activation memory per layer (Korthikanti) → $sbh(34+5as/h)$ bytes.
  - What would happen to activation memory if you doubled the sequence length with materialised attention? → The 34 term doubles; the attention-score term quadruples.
  - Cost of full checkpointing → about one extra forward pass, ≈ 33%.
- Build: `trainingMemory(config)` estimator. Auto-check: within 15% of `torch.cuda.max_memory_allocated` on three provided small configurations; property tests: monotone in micro-batch and sequence length; enabling checkpointing never increases the estimate. (~60 min)
- Sources: Micikevicius et al. 2017, "Mixed Precision Training", arXiv:1710.03740. Chen, Xu, Zhang, Guestrin 2016, "Training Deep Nets with Sublinear Memory Cost", arXiv:1604.06174. Rajbhandari et al. 2019, "ZeRO: Memory Optimizations Toward Training Trillion Parameter Models", arXiv:1910.02054. Korthikanti et al. 2022, "Reducing Activation Recomputation in Large Transformer Models", arXiv:2205.05198. Micikevicius et al. 2022, "FP8 Formats for Deep Learning", arXiv:2209.05433. Rouhani et al. 2023, "Microscaling Data Formats for Deep Learning", arXiv:2310.10537. DeepSeek-AI 2024, "DeepSeek-V3 Technical Report", arXiv:2412.19437.

### `sys.distributed` — Data parallelism, collectives and FSDP: what gets copied and what gets sharded
- Path: spine
- Promise: Compute the communication of ring all-reduce and the per-GPU memory under DDP, each ZeRO stage and FSDP, and predict when communication hides behind compute.
- Minutes: read 24 · practice 35
- Prerequisites: `sys.training-memory`
- Objectives:
  - O1: Compute per-GPU bytes sent by ring all-reduce, reduce-scatter and all-gather.
  - O2: Compute per-GPU model-state memory under DDP, ZeRO-1, ZeRO-2 and ZeRO-3/FSDP.
  - O3: Predict whether gradient communication can be hidden behind the backward pass.
  - O4: Explain what FSDP shards, when it gathers, and why it communicates 1.5× as much as DDP.
  - O5: Explain why adding data-parallel replicas stops paying off past the critical batch size.
- Hook: Eight GPUs each hold 14 GB of bf16 gradients for a 7B model that must be averaged every step: about 55 ms over NVLink, about 0.5 s over a 400 Gb/s network link.
- Socratic sequence:
  1. Q: Eight GPUs each compute gradients on a different eighth of the batch. To take the same step one GPU would take on the whole batch, what must happen? → Average the gradients across all eight. Wrong: "nothing; each GPU's gradient already estimates the full-batch gradient" → Follow-up: then the eight GPUs take eight different steps. Are their models still identical after the first one?
  2. Q: Naively, every GPU sends its 14 GB to GPU 0, which averages and sends the result back. How much does GPU 0 receive? → 98 GB. In a ring all-reduce each GPU sends 2(N − 1)/N × 14 GB. For N = 8? For N = 64? → 24.5 GB; 27.6 GB. Wrong: "ring cost grows with N like the naive one" → Follow-up: compute 2(N − 1)/N for N = 8 and N = 1,000.
  3. Q: Every GPU holds the full 12 bytes per parameter of fp32 optimizer state, and every GPU applies the identical update. What if each GPU kept and updated only one eighth of it? → ZeRO-1: 2 + 2 + 12/8 = 5.5 bytes per parameter. Wrong: "16/8 = 2 bytes" → Follow-up: only the optimizer state is split at this stage. Which of the 16 bytes stay whole on every GPU?
  4. Q: Shard the parameters too. What must each GPU do before a layer's forward, before its backward, and after its backward? → All-gather the layer's parameters; all-gather them again; reduce-scatter its gradients. Three transfers of the model's size versus DDP's two (all-reduce = reduce-scatter + all-gather): 1.5×. Wrong: "nothing before backward; the parameters are still there from forward" → Follow-up: FSDP frees a layer's gathered parameters right after its forward to save memory. What must happen before that layer's backward?
  5. Q: Gradients for the last layers are ready while the backward pass is still working on the first layers. What can the communication do meanwhile? → Start: bucketed all-reduce overlaps with the rest of backward. Wrong: "nothing; the all-reduce needs every gradient first" → Follow-up: does averaging the last layer's gradient across GPUs depend on the first layer's gradient? When does it stay exposed? → When communication takes longer than the backward compute that remains.
- Outline:
  - DDP: replicate the model, split the batch, all-reduce gradients; mathematically the same as large-batch SGD.
  - Collectives: all-reduce = reduce-scatter + all-gather. Ring all-reduce sends 2(N − 1)/N × S per GPU, nearly independent of N; latency, not bandwidth, grows with N.
  - Overlap: gradient buckets launch all-reduce during backward.
  - ZeRO stages: 1 shards optimizer states, 2 adds gradients, 3 adds parameters; FSDP is ZeRO-3 in PyTorch.
  - FSDP's three transfers cost 1.5× DDP's two, in exchange for memory that falls as 1/N.
  - Hierarchy: shard within a node over NVLink, replicate across nodes (hybrid sharding) when inter-node bandwidth is the limit.
  - Past the critical batch size, extra data parallelism buys little progress per step (McCandlish et al.); where it sits for a given run is measured, not known in advance.
- Lab: `parallelism-planner` in data-parallel mode. Predict first: for a 7B model on 8 GPUs, rank DDP, ZeRO-1, ZeRO-2 and FSDP by per-GPU memory and by bytes communicated per step. Then switch modes and compare with your ranking.
- Practice (hardest first):
  1. [derivation-to-number] (O2) 7B model on 8 GPUs, 16 bytes per parameter. Per-GPU model-state memory under DDP, ZeRO-1, ZeRO-2, ZeRO-3? → **112, 38.5, 26.25, 14 GB.**
  2. [numeric] (O1) Ring all-reduce of 14 GB across 8 GPUs at 450 GB/s per GPU per direction. Bytes sent per GPU and ideal time? → **24.5 GB; 54 ms** (tolerance ±3 ms).
  3. [numeric] (O1) The same 14 GB across 64 GPUs over 50 GB/s per-GPU links. Bytes sent per GPU and ideal time? → **27.6 GB; 0.55 s** (tolerance ±0.02 s).
  4. [numeric] (O3) Backward takes 120 ms. The gradient all-reduce takes 54 ms in total, in buckets launched as each bucket's gradients are ready; the last bucket holds 10% of the gradients and is ready only when backward ends. Ideal exposed communication time? → **About 5.4 ms** (tolerance ±0.5 ms): the first 48.6 ms runs under the remaining backward; the last bucket's share cannot.
  5. [choice] (O5) A run already sits past its critical batch size. You double the data-parallel replicas at the same per-GPU batch. What happens to the steps and wall-clock time needed to reach the target loss? → **Steps barely fall, so wall-clock barely improves while tokens and GPU-hours nearly double.** Distractors: "Steps halve" — that holds only well below the critical batch. "The loss diverges" — a larger batch at a tuned learning rate does not diverge by itself. "Communication per GPU halves" — ring all-reduce sends about twice the gradient size per GPU whatever the replica count.
  6. [choice] (O4) FSDP's per-step communication relative to DDP? → **1.5×.** Distractors: "The same" — FSDP adds a second all-gather of parameters. "N× more" — ring collectives send nearly constant bytes per GPU. "Less, because everything is sharded" — sharding saves memory, not communication.
  7. [ordering] (O4) One FSDP layer in one training step: forward compute; reduce-scatter gradients; all-gather parameters for forward; backward compute; free the full parameters; all-gather parameters for backward; optimizer step on the local shard. → All-gather (fwd) → forward → free → all-gather (bwd) → backward → reduce-scatter → optimizer step.
- Review cards:
  - Ring all-reduce bytes per GPU → 2(N − 1)/N × S.
  - What ZeRO-1, 2 and 3 shard → optimizer states; + gradients; + parameters.
  - Why does FSDP communicate 1.5× DDP? → Two all-gathers plus a reduce-scatter versus one reduce-scatter plus one all-gather.
  - What would happen to step time if gradient all-reduce did not overlap with backward? → Communication time adds directly to every step.
- Build: Data-parallel training with `torch.distributed` on 4 CPU processes (gloo), plus a ring all-reduce built from send and receive. Auto-check: gradients equal single-process large-batch gradients within 1e-5; property test: the ring all-reduce equals `all_reduce` on random tensors for N ∈ {2, 3, 4, 5}, including sizes not divisible by N. (~120 min)
- Sources: Patarasuk, Yuan 2009, "Bandwidth optimal all-reduce algorithms for clusters of workstations", Journal of Parallel and Distributed Computing 69(2). Sergeev, Del Balso 2018, "Horovod: fast and easy distributed deep learning in TensorFlow", arXiv:1802.05799. McCandlish et al. 2018, "An Empirical Model of Large-Batch Training", arXiv:1812.06162. Rajbhandari et al. 2019, arXiv:1910.02054. Li et al. 2020, "PyTorch Distributed: Experiences on Accelerating Data Parallel Training", arXiv:2006.15704. Zhao et al. 2023, "PyTorch FSDP: Experiences on Scaling Fully Sharded Data Parallel", arXiv:2304.11277.

### `sys.model-parallel` — Splitting the model itself: tensor, pipeline, context and expert parallelism
- Path: spine
- Promise: Shard a transformer layer across GPUs, count its collectives, compute pipeline bubbles and per-GPU memory, and say what each form of parallelism shards.
- Minutes: read 25 · practice 33
- Prerequisites: `sys.distributed`, `llm.moe`
- Objectives:
  - O1: Shard an MLP block with a column-parallel then a row-parallel matmul and count the all-reduces per layer.
  - O2: Compute the pipeline bubble fraction for p stages and m micro-batches.
  - O3: Compute per-GPU model-state memory under tensor × pipeline parallelism.
  - O4: Explain what context parallelism shards and when long sequences require it.
  - O5: Explain expert parallelism's all-to-all and the load-imbalance failure.
  - O6: Fill in a table of what each strategy shards: data, model states, weights within a layer, layers, sequence, experts.
- Hook: FSDP brings a 70B model's 1.12 TB of training state to 17.5 GB per GPU on 64 GPUs, but each GPU still gathers every layer whole, and the activations of a 32k-token sequence are not sharded at all.
- Socratic sequence:
  1. Q: 70B model, FSDP on 64 GPUs. Model states per GPU? Now the activations: one (sequence × hidden) bf16 tensor at s = 32,768, h = 8,192 is how big, and about 17 of those per layer (34 bytes per element) is how much? Does FSDP divide that by 64? → 17.5 GB; 537 MB; about 9.1 GB per layer; no, FSDP shards states, not activations. Wrong: "yes, FSDP shards everything" → Follow-up: each GPU still runs a full 32,768-token sequence through every layer. Which part of that work did sharding the parameters split?
  2. Q: Y = XW₁ with W₁ split by columns across two GPUs, each holding half. What does each GPU compute, and must they communicate yet? → Half of Y's columns; no. Then Z = YW₂ with W₂ split by rows to match. What does each GPU hold now? → A partial sum of Z; one all-reduce completes it. Wrong: "split W₂ by columns too" → Follow-up: GPU 0 holds only half of Y's columns. Which rows of W₂ can it use?
  3. Q: That all-reduce happens in every layer, twice in forward (attention and MLP), on the critical path, with an activation-sized payload. Should the GPUs in a tensor-parallel group sit in one node or across nodes? → One node, on NVLink. Wrong: "across nodes, so the group can be larger" → Follow-up: on an H100-class node NVLink gives each GPU about 900 GB/s; a typical inter-node link gives about 50 GB/s. With two all-reduces per layer on the critical path, which link sets the step time?
  4. Q: Split 32 layers into 4 stages on 4 GPUs and push one batch through. What fraction of time is each GPU idle? Split the batch into 8 micro-batches? → About 3/4; (p − 1)/(m + p − 1) = 3/11 ≈ 27%. Wrong: "zero, every GPU has its own layers" → Follow-up: draw the timeline. What is stage 4 doing while stage 1 works on the first micro-batch?
  5. Q: Experts live on different GPUs and a router sends each token to one. 40% of tokens choose the same expert out of 8. What happens to that expert's GPU, and to everyone waiting for it? → It becomes the straggler or drops tokens past its capacity; everyone waits. Hence load-balancing losses. Wrong: "the other GPUs take the overflow" → Follow-up: that expert's weights live on one GPU. Can another GPU run tokens through weights it does not hold? The lesson then fills in the sharding table.
- Outline:
  - Tensor parallelism (Megatron-LM): column-parallel then row-parallel matmuls, heads split across GPUs; one all-reduce per attention block and per MLP block in forward, the same in backward. Keep it inside a node (degree ≤ 8).
  - Sequence parallelism alongside TP shards the LayerNorm and dropout activations that TP would otherwise replicate.
  - Pipeline parallelism: stages of layers; micro-batches fill the pipe; bubble fraction (p − 1)/(m + p − 1). The 1F1B schedule bounds stored activations; interleaved stages shrink the bubble at the cost of more point-to-point traffic.
  - Context parallelism: shard the sequence; ring attention passes key and value blocks around the ring while each GPU computes its queries' attention.
  - Expert parallelism: all-to-all dispatch and combine; imbalance means stragglers or dropped tokens; auxiliary load-balancing losses or bias-based balancing.
  - What each shards: DP the batch; FSDP model states; TP weights and activations within a layer; PP layers; CP the sequence; EP experts.
- Lab: `parallelism-planner`, reading its pipeline timeline. Predict first: with p = 8 stages, how many micro-batches do you need to bring the bubble under 10%? Then set PP = 8, vary the micro-batches per step and read the idle share; the `bubble` challenge checks the case of 8 micro-batches.
- Practice (hardest first):
  1. [derivation-to-number] (O2) p = 8 stages. Bubble fraction (p − 1)/(m + p − 1) at m = 56 and at m = 8? → **7/63 ≈ 11.1%; 7/15 ≈ 46.7%.**
  2. [numeric] (O3) 70B model, TP = 8 and PP = 4, no FSDP, 16 bytes per parameter. Model states per GPU? → **35 GB.**
  3. [numeric] (O1) TP = 4, one MLP block's forward all-reduce over activations with b = 1, s = 4,096, h = 8,192 in bf16. Payload, and bytes each GPU sends in a ring all-reduce? → **64 MiB; 96 MiB** (2 × 3/4 × 64).
  4. [numeric] (O5) An MoE layer has 8 experts, one per GPU, and no capacity limit. The router sends 40% of a batch's tokens to one expert. That GPU's expert work relative to a balanced load, and the effect on the layer's time? → **3.2×** (0.40 / 0.125); every GPU waits for it at the return all-to-all, so the layer runs about 3.2× slower. With a capacity limit, the tokens over it are dropped instead.
  5. [choice] (O1) Why keep tensor parallelism inside a node? → **Its all-reduces are activation-sized, happen in every layer and sit on the critical path, so they need NVLink bandwidth.** Distractors: "TP needs shared GPU memory" — it uses collectives, not shared memory. "Pipeline parallelism cannot cross nodes" — PP is the one usually placed across nodes. "TP's memory savings vanish across nodes" — the savings are the same; the speed is not.
  6. [multi-select] (O4, O6) Which reduce activation memory per GPU? → **TP with sequence parallelism ✓; context parallelism ✓; pipeline parallelism ✓ (each stage stores only its layers' activations, though the first stage holds up to p micro-batches under 1F1B).** Distractors: "Data parallelism" — per-GPU micro-batch is unchanged. "ZeRO-3" — shards model states, not activations.
- Review cards:
  - Megatron MLP sharding → W₁ by columns, W₂ by rows; one all-reduce in forward.
  - Pipeline bubble fraction → (p − 1)/(m + p − 1).
  - What would happen if a tensor-parallel group spanned two nodes? → Every layer waits on activation all-reduces over the slow inter-node link.
  - What each strategy shards → DP batch; FSDP states; TP intra-layer weights; PP layers; CP sequence; EP experts.
- Build: Column- and row-parallel linear layers on 2–4 CPU processes, plus a pipeline-schedule simulator. Auto-check: the sharded MLP's output equals the unsharded one within 1e-5; exactly one collective per MLP forward; property test over (p, m): the simulator's bubble fraction equals the formula. (~150 min)
- Sources: Shoeybi et al. 2019, "Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism", arXiv:1909.08053. Huang et al. 2018, "GPipe: Efficient Training of Giant Neural Networks using Pipeline Parallelism", arXiv:1811.06965. Narayanan et al. 2021, "Efficient Large-Scale Language Model Training on GPU Clusters Using Megatron-LM", arXiv:2104.04473. Korthikanti et al. 2022, arXiv:2205.05198. Liu, Zaharia, Abbeel 2023, "Ring Attention with Blockwise Transformers for Near-Infinite Context", arXiv:2310.01889. Lepikhin et al. 2020, "GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding", arXiv:2006.16668. Fedus, Zoph, Shazeer 2021, "Switch Transformers", arXiv:2101.03961.

### `sys.parallelism-planning` — Plan a training run on paper before you book the cluster
- Path: spine
- Promise: Turn a model size, token budget and cluster into training FLOPs, GPU-hours, days and a parallelism layout, each justified with a number.
- Minutes: read 20 · practice 38
- Prerequisites: `sys.model-parallel`, `sys.profiling`, `llm.scaling-laws`
- Objectives:
  - O1: Compute training FLOPs (6ND), GPU-hours and wall-clock days for a target MFU.
  - O2: Choose a layout (FSDP or DP × TP × PP × CP) for a model and cluster, with memory and bandwidth arithmetic for each degree.
  - O3: Check a layout's global batch against the critical batch and its bubble against the micro-batch count.
  - O4: Budget a run, including failure overhead and evaluation.
- Hook: "Can we train a 7B model on 2T tokens this quarter with 1,024 GPUs?" Three lines answer it: 8.4 × 10²² FLOPs, about 59,000 GPU-hours at 40% MFU, about 2.4 days.
- Socratic sequence:
  1. Q: A 7B model trained on 2 trillion tokens. Training FLOPs? → 6ND = 8.4 × 10²². Wrong: "2ND = 2.8 × 10²²" → Follow-up: 2N per token is the forward pass. How many FLOPs per parameter does the backward pass add?
  2. Q: Each GPU peaks at 989 TFLOP/s and you expect 40% MFU. GPU-seconds? GPU-hours? Wall-clock on 1,024 GPUs? → 2.12 × 10⁸ s; about 59,000 h; about 58 h. Wrong: "use the peak, MFU is a detail" → Follow-up: at 100% MFU the run takes 23 hours. Have you ever seen a profiler trace with no gaps and no memory-bound kernels?
  3. Q: The model's 112 GB of training state does not fit on one 80 GB GPU. Smallest FSDP degree that leaves at least 40 GB per GPU for activations? → 3 (37.3 GB of states); in practice a power of two such as 4 or 8 inside a node. Wrong: "2, since 56 GB fits on an 80 GB GPU" → Follow-up: 56 GB of states on 80 GB leaves how much for activations? Is that at least 40 GB?
  4. Q: A colleague proposes TP = 16 across two nodes to fit a longer sequence. What do you ask for first? → The per-layer all-reduce time over the inter-node link versus the layer's compute time. Wrong: "how much memory TP = 16 saves" → Follow-up: memory is why they proposed it. What does tensor parallelism do in every layer, and over which link would half of it run?
  5. Q: Your plan uses p = 16 pipeline stages and m = 32 micro-batches. Bubble? Two ways to cut it? → 15/47 ≈ 32%. Wrong: "15/32 ≈ 47%" → Follow-up: the bubble formula divides by m + p − 1. What is that for m = 32, p = 16? Ways to cut it: raise m (more gradient accumulation at a fixed micro-batch size) or lower p (by raising TP or FSDP inside the memory budget). The lesson then assembles the full planning procedure.
- Outline:
  - Compute: C ≈ 6ND (add the attention term at long context); time = C ÷ (GPUs × peak × MFU).
  - Memory first: states ÷ (FSDP × TP × PP) + activations(micro-batch, sequence, checkpointing) ÷ (TP × CP) ≤ about 70% of HBM, leaving room for buffers and fragmentation.
  - Bandwidth decides placement: TP inside the node; PP and FSDP across nodes; DP outermost.
  - Batch: global batch = micro-batch × accumulation × data-parallel degree; keep it near or under the critical batch size.
  - MFU for well-tuned dense runs is commonly 35–55%; PaLM reported 46.2%. Failures and restarts cost several percent at scale (`sys.training-ops`).
  - The deliverable is a one-page plan: memory table, layout, step-time estimate, days, cost, top three risks.
- Lab: `parallelism-planner` in full mode. Predict first: for a 34B dense model at 8k context on 512 GPUs, write down your TP, PP and FSDP degrees and the per-GPU memory you expect. Then enter them and compare the planner's numbers with yours.
- Practice (hardest first):
  1. [short design answer] (O2, O3) Plan a 34B dense model (48 layers, hidden 8,192) at 8k context on 512 GPUs (64 nodes × 8; NVLink in a node; 400 Gb/s per GPU across nodes; 80 GB each). Rubric, each 0–2: (a) memory fits with numbers, e.g. states 34B × 16 = 544 GB, ÷ (TP 4 × FSDP 128) ≈ 1.1 GB per GPU, plus one gathered layer's TP shard ≈ 0.35 GB; (b) TP ≤ 8 inside a node with the reason; (c) activations with numbers: $34sbh$ = 2.28 GB per layer at b = 1, ÷ 4 with sequence parallelism = 0.57 GB, × 48 ≈ 27 GB, fits, or less with selective checkpointing; (d) global batch stated and compared with a critical-batch estimate; (e) communication overlap argued for the FSDP all-gathers; (f) time from 6ND at a stated MFU.
  2. [derivation-to-number] (O1) 70B model on 15T tokens, 16,384 GPUs at 989 TFLOP/s, 40% MFU. FLOPs, GPU-hours, days? → **6.3 × 10²⁴; 4.42 million GPU-hours; 11.3 days** (tolerance ±3%).
  3. [derivation-to-number] (O1) 7B on 2T tokens, 1,024 GPUs, 40% MFU. FLOPs, GPU-hours, hours of wall-clock? → **8.4 × 10²²; about 59,000; about 57.6 h** (tolerance ±3%).
  4. [numeric] (O1) A 7B model trains at 9,000 tokens/s per GPU on 989 TFLOP/s GPUs. MFU (6N)? → **38.2%** (tolerance ±0.5 points).
  5. [numeric] (O4) Training needs 4.42 million GPU-hours at the planned MFU. Add 10% for failures and restarts and 5% for evaluation, both as shares of training time. Total budget? → 4.42 × 1.15 = **5.08 million GPU-hours** (tolerance ±0.02 million).
  6. [choice] (O3) A 3D-parallel run reaches 22% MFU; the trace shows 30% of each step in pipeline bubbles with p = 16, m = 32. Best change? → **More micro-batches per step, or fewer stages by raising TP or FSDP within memory.** Distractors: "TP = 16 across nodes" — puts per-layer all-reduces on the slow link. "Larger micro-batches at the same global batch" — lowers m and grows the bubble. "Reduce data parallelism" — does not touch the bubble.
- Review cards:
  - Training FLOPs → ≈ 6ND.
  - Wall-clock → 6ND ÷ (GPUs × peak × MFU).
  - Placement rule → TP inside nodes; PP and FSDP across; DP outermost.
  - What would happen to the bubble if you halved the micro-batch size at a fixed global batch? → m doubles; the bubble shrinks.
  - Typical MFU for a well-tuned dense run → about 35–55%.
- Build: `planRun(model, cluster, layout)` returning per-GPU memory, step time, days and cost. Auto-check: six reference scenarios within 10%; property tests: more GPUs never increase per-GPU state memory; at fixed MFU, time scales as 1/GPUs; any layout with TP spanning nodes is flagged. (~90 min)
- Sources: Kaplan et al. 2020, "Scaling Laws for Neural Language Models", arXiv:2001.08361. Hoffmann et al. 2022, "Training Compute-Optimal Large Language Models", arXiv:2203.15556. Narayanan et al. 2021, arXiv:2104.04473. Chowdhery et al. 2022, arXiv:2204.02311. Austin et al. 2025, *How to Scale Your Model* (online book).

### `sys.serving` — Serving LLMs: prefill, decode, continuous batching and paged KV cache
- Path: spine
- Promise: Compute KV-cache memory and decode throughput bounds, find the largest batch a GPU can serve, and explain why continuous batching and paged attention multiply capacity.
- Minutes: read 25 · practice 33
- Prerequisites: `sys.roofline`, `tf.kv-cache`, `llm.inference`
- Objectives:
  - O1: Compute KV-cache bytes per token and per sequence for multi-head, grouped-query and multi-query attention.
  - O2: Compute a lower bound on decode step time from weight and KV bytes, and the resulting tokens per second at a batch size.
  - O3: Separate prefill (compute-bound, sets time to first token) from decode (memory-bound, sets time per output token).
  - O4: Explain continuous batching and paged attention and predict their effect on concurrency and memory waste.
  - O5: Compute the maximum concurrency for a given HBM size, weight size and context length.
- Hook: A 7B fp16 model on an 80 GB GPU leaves 66 GB for KV cache, room for about 126,000 tokens. Reserve 4,096 per request and you serve 30 users; allocate pages as tokens arrive, with a 600-token average, and you serve about 210.
- Socratic sequence:
  1. Q: 7B fp16 model on an 80 GB GPU: 14 GB of weights. KV cache costs 0.5 MiB per token (32 layers, 32 heads of 128 dims, fp16). How many tokens of cache fit in the remaining 66 GB? → About 126,000. Wrong: "132,000, 66 GB over 0.5 MB" → Follow-up: 0.5 MiB is 524,288 bytes. Divide 66 × 10⁹ by that.
  2. Q: The server reserves the maximum length, 4,096 tokens, for every request when it arrives. How many concurrent requests? If requests average 600 tokens, what fraction of the reserved memory holds real tokens? → 30; about 15%. Wrong: "about 210, 126,000 divided by 600" → Follow-up: memory is reserved at arrival for 4,096 tokens, not for the tokens actually written. How many reservations fit in 126,000?
  3. Q: Instead, allocate cache in 16-token blocks as tokens are produced, with a table mapping each sequence's logical blocks to physical ones. Concurrency at a 600-token average? Worst waste per sequence? → About 210; 15 tokens. Wrong: "the same, the total tokens didn't change" → Follow-up: under reservation, who is using the 3,496 tokens a 600-token request never reaches?
  4. Q: A static batch of 32 requests whose outputs range from 10 to 1,000 tokens. When can a new request join? → When the longest finishes; short requests' slots sit idle. Wrong: "as soon as any request finishes" → Follow-up: in a static batch every slot belongs to its request until the whole batch completes. What fills a slot after its request emits its last token? What if the batch is re-formed at every decode step? → Finished sequences leave and new ones enter each step: continuous batching.
  5. Q: Batch 1 decode reads 14 GB per step: lower bound 4.2 ms. Batch 32 at 2,048 tokens of context each adds 34 GB of KV reads. Step time? Aggregate tokens per second? → 14.4 ms; about 2,200 tokens/s versus 240. Wrong: "4.2 ms, the weights are read once whatever the batch" → Follow-up: each sequence also reads its own KV cache at every step. Add those bytes to the 14 GB. The lesson then states the latency–throughput curve.
- Outline:
  - Prefill processes all prompt tokens at once: matmul-heavy, compute-bound, sets time to first token (TTFT).
  - Decode produces one token per sequence per step: reads all weights plus each sequence's KV cache, memory-bound, sets time per output token (TPOT, also called inter-token latency).
  - KV bytes per token = 2 × layers × KV heads × head dim × bytes per value; grouped-query attention divides by the ratio of query heads to KV heads. Multi-head latent attention caches one compressed latent vector per token and layer, plus a small positional part, instead of per-head keys and values; DeepSeek-V2 reports a KV cache 93.3% smaller than its 67B dense predecessor's.
  - Static batching waits for the longest sequence; continuous (iteration-level) batching admits and retires sequences every step (Orca).
  - Paged attention stores KV in fixed blocks with a block table, removing reservation waste and enabling prefix sharing; Kwon et al. report 60–80% of KV memory wasted by earlier systems.
  - Chunked prefill interleaves long prompts with ongoing decodes so a long prompt does not stall everyone's next token.
  - Little's law: concurrency = throughput × latency. Raising batch raises throughput and each user's latency until memory or compute runs out.
- Lab: `batching-sim` (proposed), with `roofline` for the capacity numbers. Predict first: with the 7B model above and a stream of requests averaging 600 tokens, by what factor does paged allocation raise peak concurrency over max-length reservation? Then run both policies on the same arrival trace.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Batch 32, 2,048 tokens of context each, KV 0.5 MiB per token, 14 GB of weights, 3.35 TB/s. Decode step lower bound and aggregate tokens per second? → KV 34.4 GB; 48.4 GB per step; **14.4 ms; ≈ 2,220 tokens/s** (tolerance ±3%).
  2. [derivation-to-number] (O1) 32 layers, head dim 128, fp16. KV bytes per token with 32 KV heads and with 8? → **524,288 B (512 KiB); 131,072 B (128 KiB).**
  3. [numeric] (O2) Batch-1 decode upper bound in tokens per second for 14 GB of weights at 3.35 TB/s? → **≈ 239 tokens/s** (tolerance ±5).
  4. [numeric] (O5) 80 GB of HBM, 14 GB of weights, KV 0.5 MiB per token, every sequence at 4,096 tokens; ignore activations. Maximum concurrent sequences? → 4,096 × 524,288 B = 2.15 GB per sequence; (80 − 14) / 2.15 = 30.7, so **30.**
  5. [choice] (O3) At traffic peaks users wait 8 s for the first token, while inter-token latency stays normal. Most likely cause? → **Requests queue for admission because KV memory is full, or long prefills block the queue; fix with admission control, chunked prefill, prefix caching or more replicas.** Distractors: "Decode is memory-bound" — that sets inter-token latency, which is fine. "Sampling temperature" — no effect on latency. "The model is too large for one GPU" — then every request would be slow, not only at peaks.
  6. [free recall] (O4) Why does continuous batching beat static batching when output lengths vary? → Finished sequences free their slots at once instead of idling until the longest sequence in the batch ends.
- Review cards:
  - KV bytes per token → 2 × layers × KV heads × head dim × bytes.
  - Prefill vs decode → compute-bound and sets TTFT vs memory-bound and sets time per token.
  - What would happen to concurrency if you reserved max length per request? → Most reserved memory sits empty; concurrency drops several-fold.
  - Little's law → concurrency = throughput × latency.
- Build: A discrete-event simulator of a decode server with static and continuous batching over a paged KV allocator (block size 16). Auto-check: property tests: no block is ever owned by two sequences; freed blocks are reusable; waste per live sequence is under one block; on a seeded trace the throughput ratio of continuous to static matches the reference within 5%. (~150 min)
- Sources: Shazeer 2019, "Fast Transformer Decoding: One Write-Head is All You Need", arXiv:1911.02150. Yu et al. 2022, "Orca: A Distributed Serving System for Transformer-Based Generative Models", OSDI 2022. Pope et al. 2022, arXiv:2211.05102. Ainslie et al. 2023, "GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints", arXiv:2305.13245. Kwon et al. 2023, "Efficient Memory Management for Large Language Model Serving with PagedAttention", arXiv:2309.06180. DeepSeek-AI 2024, "DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model", arXiv:2405.04434.

### `sys.serving-fast` — Faster decoding: speculative decoding, prefix caching and disaggregation
- Path: elite
- Volatile: `verified: 2026-12`, `volatile: true` (C14). Which of these techniques serving engines turn on by default, and how drafts are built, change yearly; the acceptance-rate and memory arithmetic does not.
- Promise: Compute the speedup of speculative decoding from its acceptance rate, prove it leaves the output distribution unchanged, and size the gains from prefix caching and prefill–decode disaggregation.
- Minutes: read 22 · practice 29
- Prerequisites: `sys.serving`, `tf.sampling`, `llm.quantization`
- Objectives:
  - O1: Compute expected tokens per target forward pass for speculative decoding from the acceptance rate and draft length, and the net speedup given the draft's cost.
  - O2: Show that the accept–reject rule with residual resampling reproduces the target distribution exactly.
  - O3: Compute prefill savings from prefix caching for a workload with a shared prompt prefix.
  - O4: Explain prefill–decode disaggregation and when its KV transfer is worth paying.
  - O5: Choose a quantisation scheme for latency-bound versus throughput-bound serving.
- Hook: At batch 1, decode leaves over 99% of the GPU's compute idle. Speculative decoding spends it: a small model drafts 4 tokens and the large model checks all 4 in one forward pass that costs about as much as generating one.
- Socratic sequence:
  1. Q: Batch-1 decode is memory-bound at about 1 FLOP per byte. If the large model scores 5 tokens in one forward pass instead of 1, how much longer does that pass take? → About the same; it still reads the weights once. Wrong: "5× longer, five times the FLOPs" → Follow-up: at 1 FLOP per byte, which takes longer in that pass, the arithmetic or reading the weights? Does scoring 5 tokens read the weights 5 times?
  2. Q: A draft model proposes 4 tokens. Each is accepted with probability 0.8, independently, until the first rejection; the target then contributes one token of its own. Expected tokens per target pass? → (1 − 0.8⁵)/(1 − 0.8) = 3.36. Wrong: "4 × 0.8 = 3.2" → Follow-up: acceptance stops at the first rejection, and the target always adds one token. Write the expected count as 1 + 0.8 + 0.8² + …. How many terms are there?
  3. Q: Suppose you accept any draft token the target ranks in its top 5. What happens to the output distribution? → It drifts toward the draft model's. The exact rule accepts with probability min(1, p/q) and, on rejection, samples from the normalised max(0, p − q). Wrong: "close enough, users won't notice" → Follow-up: if the draft always proposes token A with q = 1 and the target gives A probability 0.3, how often should A appear in the output?
  4. Q: Every request begins with the same 3,000-token system prompt followed by 200 unique tokens. Which work is repeated across requests? Fraction of prefill FLOPs you could skip (ignoring the quadratic attention term)? → The prefill of the shared prefix; 3,000/3,200 ≈ 94%. Wrong: "none; every request is its own forward pass" → Follow-up: the first 3,000 tokens are identical in every request. Does their KV cache depend on anything that comes after them?
  5. Q: The same speculative setup gives 2.5× at batch 1 and 1.1× at batch 64. Why? → At batch 64 decode is closer to compute-bound, so verifying extra tokens costs real compute. Wrong: "the draft model is slower at batch 64" → Follow-up: at batch 64 with 5 tokens per sequence, the target's verification pass processes 320 tokens per weight read. Compare that intensity with the ridge of about 295. The lesson then states when each technique pays.
- Outline:
  - Speculative decoding: draft γ tokens, verify in one target pass, accept with min(1, p/q), resample from the residual on rejection. The output distribution equals the target's.
  - Expected tokens per target pass: $(1-\alpha^{\gamma+1})/(1-\alpha)$; net speedup divides by the cost of the drafts.
  - Self-drafting variants add prediction heads to the target instead of a separate draft model; the arithmetic is the same.
  - Gains shrink as batch grows and decode approaches the compute ceiling.
  - Prefix caching: hash KV blocks of shared prefixes (system prompts, few-shot examples, agent histories) and reuse them across requests (RadixAttention).
  - Disaggregation: separate prefill and decode GPU pools, each tuned for its metric, at the cost of moving KV caches between them.
  - Quantisation: weight-only int4 helps memory-bound decode; fp8 weights and activations help compute-bound prefill; fp8 KV cache doubles cache capacity.
- Lab: Worked prediction. Predict first: with α = 0.7 and a draft costing 5% of a target pass, which draft length γ from 1 to 8 maximises speedup? Then sweep γ in the lesson's code cell (speedup peaks at γ = 5–6, about 2.35×, and falls slowly after).
- Practice (hardest first):
  1. [derivation-to-number] (O1) α = 0.8, γ = 4, each draft pass costs 5% of a target pass. Expected tokens per target pass, and speedup over plain decoding? → **3.36; 3.36 / 1.2 = 2.8×.**
  2. [numeric] (O1) α = 0.5, γ = 4. Expected tokens per target pass? → **1.9375.**
  3. [numeric] (O3) 3,000-token shared prefix plus 200 unique tokens per request. Fraction of prefill FLOPs saved by prefix caching (ignore attention's quadratic term)? → **93.75%.**
  4. [choice] (O1) Speculative decoding gives 2.5× at batch 1 but 1.1× at batch 64. Why? → **At batch 64 decode is near the compute ceiling, so the extra verified tokens cost real compute.** Distractors: "Acceptance rate falls with batch size" — acceptance depends on the models and text, not batch. "The KV cache overflows" — would show as admission failures, not reduced speedup. "Draft models cannot be batched" — they can.
  5. [free recall] (O2) State the accept rule and the residual distribution. → Accept a draft token x with probability min(1, p(x)/q(x)); on rejection sample from max(0, p − q), normalised.
  6. [choice] (O5) One 70B model serves an interactive assistant at batch 1–4 and an offline summarisation job at batch 256. Which quantisation fits each? → **Weight-only int4 (for example AWQ) for the assistant, where decode time is set by reading weights; fp8 weights and activations for the batch job, where matmuls are compute-bound and fp8 tensor cores raise the ceiling.** Distractors: "Weight-only int4 for both" — at batch 256 the kernel is compute-bound and dequantisation adds work. "bf16 for the assistant, since quantisation adds latency" — at batch 1 the bytes of weight read set the latency. "fp8 KV cache only" — that helps long contexts, not weight reads.
  7. [free recall] (O4) What does prefill–decode disaggregation separate, and what does it cost? → Prefill (compute-bound) and decode (memory-bound) run on separate GPU pools, so long prefills stop stalling decode steps and each pool is sized for its own bottleneck. It costs a transfer of each request's KV cache from the prefill pool to the decode pool, worth paying when that transfer is short next to the interference it removes.
- Review cards:
  - Expected tokens per target pass → $(1-\alpha^{\gamma+1})/(1-\alpha)$.
  - Why does speculative decoding not change the output distribution? → The accept–reject rule with residual resampling is exact rejection sampling from p.
  - What would happen to speculative gains at large batch? → They shrink as decode becomes compute-bound.
  - Prefix caching saves → prefill compute and TTFT for repeated prefixes.
- Build: Speculative sampling over two small language models (or toy categorical distributions). Auto-check: chi-square test that 100,000 output tokens match the target distribution on a toy vocabulary (p > 0.01); measured tokens per target pass within 5% of the formula for the measured α. (~120 min)
- Sources: Leviathan, Kalman, Matias 2022, "Fast Inference from Transformers via Speculative Decoding", arXiv:2211.17192. Chen et al. 2023, "Accelerating Large Language Model Decoding with Speculative Sampling", arXiv:2302.01318. Zheng et al. 2023, "SGLang: Efficient Execution of Structured Language Model Programs", arXiv:2312.07104. Zhong et al. 2024, "DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving", arXiv:2401.09670. Frantar et al. 2022, "GPTQ", arXiv:2210.17323. Lin et al. 2023, "AWQ", arXiv:2306.00978.

### `sys.training-ops` — Running a large job: failures, checkpoints and loss spikes
- Path: elite
- Promise: Compute job failure rates and the optimal checkpoint interval, and triage a loss spike to data, optimiser or numerics.
- Minutes: read 20 · practice 22
- Prerequisites: `sys.parallelism-planning`, `dl.training-diagnostics`
- Objectives:
  - O1: Compute job mean time between failures from per-component rates and cluster size.
  - O2: Compute the optimal checkpoint interval from checkpoint cost and MTBF (Young's approximation).
  - O3: Triage a loss spike using reproducibility at the same data position, gradient norms and per-layer statistics, and choose a response.
  - O4: List the state required for an exact resume and the cost of determinism.
- Hook: Over a 54-day stretch of Llama 3 pre-training on 16,384 GPUs, the team logged 419 unexpected interruptions, about one every three hours (Dubey et al. 2024).
- Socratic sequence:
  1. Q: One GPU fails on average once every 50,000 hours. A job uses 16,384 GPUs and stops when any one fails. Expected time between job failures? → About 3 hours. Wrong: "50,000 hours, failures are per GPU" → Follow-up: if each GPU fails independently, how many failures does the whole cluster see in 50,000 hours?
  2. Q: Writing a checkpoint takes 60 s and the job fails every 10 hours. Checkpoint every minute: what do you lose? Every 10 hours: what do you lose? → Half of all time to writing; on average about 5 hours of work per failure. The optimum balances the two: √(2 × 60 × 36,000) ≈ 2,080 s ≈ 35 min. Wrong: "checkpoint as often as possible, writes are cheap" → Follow-up: one 60 s write every minute. What fraction of the job is spent writing?
  3. Q: The loss spikes at step 41,000 and recovers. You rerun from the step-40,000 checkpoint with the same data order and it spikes at the same step. What does that point to? → The data at that position. If it does not repeat? → Optimiser or numerics state. Wrong: "a bad GPU" → Follow-up: would a hardware fault reproduce at exactly the same step on a rerun?
  4. Q: Beyond weights and optimizer states, what must a checkpoint hold for the rerun to see the same data and randomness? → Dataloader position, RNG states, learning-rate schedule step, gradient-scaler state if any. Wrong: "weights and optimizer states are enough" → Follow-up: restart from them with a fresh dataloader. Which batch does step 40,001 see, and is it the batch the original run saw?
- Outline:
  - Job MTBF ≈ component MTBF ÷ number of components; at scale, failure handling is part of throughput.
  - Young's approximation: interval ≈ √(2 × checkpoint cost × MTBF). Asynchronous and sharded checkpoints cut the cost term.
  - Detection: hangs (collective timeouts), crashes, and silent data corruption that shows only as bad numbers.
  - Loss spikes: log gradient norm, update-to-weight ratio and per-layer activation norms. Responses: skip the offending batches and roll back (PaLM), lower the learning rate, tighten clipping, fix numerics (e.g. QK-norm, z-loss).
  - Exact resume needs dataloader state and RNG; full determinism costs speed and is often relaxed to "same data order".
- Lab: Worked prediction. Predict first: the fraction of wall-clock lost to checkpoints plus rework at checkpoint intervals of 5, 35 and 120 minutes, for 60 s checkpoints and a 10-hour MTBF. Reveal the curve: the loss is lowest near 35 minutes.
- Practice (hardest first):
  1. [derivation-to-number] (O2) Checkpoint write 60 s, job MTBF 10 h. Optimal interval by Young's approximation? → √(2 × 60 × 36,000) ≈ **2,078 s ≈ 35 min** (tolerance ±1 min).
  2. [numeric] (O1) Per-GPU MTBF 50,000 h, 16,384 GPUs. Job MTBF? → **≈ 3.05 h.**
  3. [choice] (O3) A spike at step 41k recovers in 200 steps, the gradient norm jumps 30×, and a rerun with the same data order spikes at the same step. First action? → **Inspect the batches at that position and skip or fix them; the cause is data-dependent.** Distractors: "Replace the GPUs" — a hardware fault would not reproduce at the same step. "Lower the learning rate for the whole run" — treats a local data issue globally. "Ignore it, it recovered" — repeated spikes at scale can turn into divergence.
  4. [ordering] (O3) Respond to a divergence: confirm it on dashboards (loss, gradient norm); roll back to the last good checkpoint; rerun with the same data order to test reproducibility; apply the targeted fix (skip data or adjust optimiser or numerics); resume and watch the same metrics. → In that order.
  5. [free recall] (O4) List the state needed for an exact resume, and what bitwise determinism costs. → Weights; optimiser state (moments and step count); the learning-rate schedule position; the data loader's position and sample order; RNG states on every rank; the loss-scaler state if used. Determinism needs deterministic kernels and a fixed reduction order, which run slower and rule out some atomic-based kernels.
- Review cards:
  - Job MTBF → per-component MTBF ÷ number of components.
  - Young's interval → √(2 × checkpoint cost × MTBF).
  - What would happen if checkpoints omitted the dataloader state? → The resumed run would see different data; spikes could not be reproduced.
  - A spike that repeats at the same data position on rerun → data-dependent.
- Build: none.
- Sources: Young 1974, "A first order approximation to the optimum checkpoint interval", Communications of the ACM 17(9). Chowdhery et al. 2022, arXiv:2204.02311. Zhang et al. 2022, "OPT: Open Pre-trained Transformer Language Models", arXiv:2205.01068. Dubey et al. 2024, "The Llama 3 Herd of Models", arXiv:2407.21783.

### `sys.mlops` — Keeping a model working after launch
- Path: spine
- Promise: Design versioning, data checks, drift monitoring and a rollout plan with enough traffic to detect a regression, for classic models and LLM features alike.
- Minutes: read 20 · practice 27
- Prerequisites: `evals.statistics`, `ml.evaluation`, `sys.serving`
- Objectives:
  - O1: Design a versioned pipeline (data, code, config, weights, eval results) that can reproduce any deployed model.
  - O2: Detect training–serving skew and compute a drift statistic (PSI) on an input.
  - O3: Plan a rollout (shadow, canary, A/B) with a rollback criterion and the sample size to detect a given regression.
  - O4: Design LLM-feature monitoring: prompt and model versioning, evaluation on sampled traffic, cost and latency objectives, provider model changes.
- Hook: In this lesson's scenario, a fraud model's precision falls from 0.91 to 0.62 in a week with no code change, because an upstream team started sending amounts in cents instead of dollars and nothing tested the input.
- Socratic sequence:
  1. Q: A fraud model's precision drops from 0.91 to 0.62 in a week. No one changed its code or weights. Name three places the change could have come from. → Upstream data or schema, the input distribution, labels or feedback, a dependency or provider. Wrong: "the model is overfitting" → Follow-up: overfitting happens during training, and the weights have not changed in a week. What has?
  2. Q: The mean of the "amount" feature jumps from 52 to 5,200 overnight. Most likely cause? What check, run before the model sees the data, would have caught it? → A unit change (dollars to cents); a schema-and-range check on inputs. Wrong: "a real surge in large transactions" → Follow-up: the mean rose by exactly a factor of 100 overnight across all customers. Which change produces exactly that factor?
  3. Q: A feature's histogram was [0.5, 0.5] in training and is [0.7, 0.3] this week. Compute Σ(a − e)·ln(a/e). → About 0.17, a moderate shift. Wrong: "0.2, the change in each bin" → Follow-up: each difference is multiplied by ln(a/e). Compute ln(0.7/0.5) and ln(0.3/0.5) and finish the sum.
  4. Q: Your canary must catch an error-rate rise from 2% to 3%. Roughly how many requests per arm for 80% power at α = 0.05? → About 3,800. You sent 500 and saw no difference. What can you conclude? → Very little; the test could not have detected it. Wrong: "no difference, so it's safe" → Follow-up: with 500 requests per arm, how many errors do you expect at 2% and at 3%, and how much would chance alone move those counts?
  5. Q: An LLM feature calls a hosted model by name, and the provider updates the model behind that name. What do you need in place to notice within a day? → A pinned model version where possible, a regression eval suite run on change, and evaluation of sampled live traffic. Wrong: "watch the provider's changelog" → Follow-up: providers do not always announce small updates. What in your own system would show a change in output quality? The lesson then lays out the full checklist.
- Outline:
  - ML systems accumulate debt in data dependencies, configuration and feedback loops, not in model code (Sculley et al.).
  - Training–serving skew: the same feature computed by two code paths; fix by sharing the code and logging served features.
  - Data validation: schema, ranges, null rates and category sets checked before training and at serving time.
  - Version everything that produced a model; a deployed model with no reproducible lineage cannot be debugged.
  - Rollouts: shadow (no user impact), canary (small share with a rollback rule), A/B (powered for the effect you care about). Label delay means some regressions show up weeks later.
  - Monitoring: input drift (PSI or similar), output drift, the business metric, latency and cost.
  - Retraining cadence: retrain from scratch on a schedule, or fine-tune the deployed model on fresh data (stateful, continual training). Pick the cadence at which the measured gain from fresher data pays for the training and evaluation it costs (Huyen 2022, chapter 9).
  - LLM features add prompt versions, provider model changes, guardrail hit rates, eval on sampled traffic, and privacy controls on logged prompts.
- Lab: `eval-significance` in rollout mode. Predict first: how many requests per arm before a 2% → 3% error-rate regression is detected 80% of the time? Then run simulated canaries at 500, 2,000 and 4,000 requests and count detections.
- Practice (hardest first):
  1. [derivation-to-number] (O2) PSI between expected bins [0.5, 0.5] and actual [0.7, 0.3]? → 0.2 ln 1.4 + (−0.2) ln 0.6 = 0.067 + 0.102 = **0.169** (tolerance ±0.002).
  2. [numeric] (O3) Per-arm sample size to detect 2% → 3% error rate, α = 0.05 two-sided, 80% power: $n\approx(1.96+0.84)^2\,[p_1(1-p_1)+p_2(1-p_2)]/(p_2-p_1)^2$. → **≈ 3,820** (tolerance ±200).
  3. [choice] (O2) Offline AUC is 0.94; in production the same model scores like a random ranker on a feature that is computed by a separate streaming job. Most likely? → **Training–serving skew in that feature.** Distractors: "Concept drift" — would degrade gradually, not collapse at launch. "Overfitting" — offline held-out AUC was high. "Label delay" — affects measurement, not the model's live ranking.
  4. [short design answer] (O4) Monitoring plan for an LLM support assistant that calls a hosted model. Rubric: pins the model version or detects changes; regression eval suite on every prompt or model change; LLM-judge or human review of sampled traffic with agreement checked; latency and cost objectives with alerts; guardrail and refusal rates tracked; privacy controls (redaction, retention) on logs; rollback path named.
  5. [free recall] (O1) What must be versioned and linked so any deployed model can be rebuilt? → The data snapshot (or the query and timestamp that produced it), the code commit, the config and hyperparameters, the environment (container image and library versions), the weights and the evaluation results, all tied together by one run id.
- Review cards:
  - PSI → Σ (actual − expected) · ln(actual / expected) over bins.
  - Training–serving skew → the same feature computed differently in training and serving.
  - What would happen if your canary had 500 requests per arm for a 1-point error-rate regression? → It would usually miss it; underpowered.
  - What must be versioned to reproduce a model? → Data, code, config, weights, eval results.
- Build: A data-validation and drift monitor over a provided log stream. Auto-check: flags the three injected incidents (unit change, null spike, category drift) on the day they start, with at most one false alarm over the clean period. (~90 min)
- Sources: Sculley et al. 2015, "Hidden Technical Debt in Machine Learning Systems", NeurIPS 2015. Breck et al. 2017, "The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction", IEEE Big Data 2017. Kohavi, Tang, Xu 2020, *Trustworthy Online Controlled Experiments*, Cambridge University Press. Huyen 2022, *Designing Machine Learning Systems*, O'Reilly, chapters 8–9.

## Boss exam
- Format: one exam of 24 items, about 40 minutes, under the rules of `learning-system.md` §6.3, which set the pass mark, the per-lesson floor, the timer and the retake wait (decisions U1 and V5). This section gives the blueprint only.
- Blueprint: the scope is every `sys` lesson on the learner's path (`learning-system.md` §5.3), with at least 2 items per lesson. `sys` also hosts `inf`: while fewer than 3 `inf` lessons are on the path, they are examined here (decision S3). Prerequisite tracks: `code`, `dl`, `tf`, `llm`, `evals`, `ml`, `eng`.
  - Spine: 11 lessons, 9 from `sys` plus `inf.engine` and `inf.load-testing`; 2 items from prerequisite tracks, 22 from the lessons in scope.
  - Elite path: 14 lessons, 12 from `sys` plus the two `inf` lessons, so two exams of 7 lessons; 7 items from prerequisite tracks in each.
  - Inference route: `inf` has its own exam, so this one covers only the `sys` lessons on that route.
- Objectives covered: spine objectives of `sys`; `sys.kernels` O3 and `sys.serving-fast` O1 for elite learners; earlier tracks: `llm.scaling-laws` (6ND), `tf.kv-cache` (cache bytes), `llm.quantization` (bytes per weight), `evals.statistics` (power), `dl.training-diagnostics` (reading curves).
- Sample items:
  1. [derivation-to-number] A 13B dense model trained on 1T tokens on 256 GPUs at 989 TFLOP/s and 45% MFU. Days? → 6 × 13 × 10⁹ × 10¹² = 7.8 × 10²² FLOPs; ÷ (256 × 4.45 × 10¹⁴) = 6.85 × 10⁵ s ≈ **7.9 days.**
  2. [derivation-to-number] A model with 80 layers, 8 KV heads of dimension 128, fp8 KV cache. 1,000 concurrent users at 4,000 tokens each: total KV memory? → 2 × 80 × 8 × 128 × 1 B = 163,840 B per token; × 4 × 10⁶ tokens = **655 GB.**
  3. [short design answer] A 13B model on 8 GPUs in one node: choose between DDP, FSDP and TP = 2 × FSDP = 4, with memory per GPU for each and one reason for your choice. Rubric: DDP needs 208 GB of states per GPU and does not fit; FSDP-8 needs 26 GB per GPU of states, leaving room for activations; TP 2 × FSDP 4 also gives 26 GB and halves activation memory per GPU at the cost of per-layer all-reduces; a strong answer picks by sequence length and measured step time.

## Capstone (Phase 7)
**Brief.** Show you can reason about an ML system with numbers and then make one fast. Two parts.

**Part 1 (everyone): the plan.** A one-page training plan for a 13B dense model on 1T tokens with 256 GPUs (32 nodes × 8, NVLink in a node, 400 Gb/s per GPU across nodes, 80 GB each): memory table per GPU, parallelism layout with the reason for each degree, step-time estimate, total days at a stated MFU, cost at a stated GPU-hour price, and the three risks most likely to cost a week.

**Part 2 (choose one).**
- **A. A mini inference engine.** For a ≤ 1B model: continuous batching, a paged KV allocator and greedy plus sampled decoding, in Python and PyTorch. Benchmark against a naive one-request-at-a-time loop on a seeded request trace: throughput, TTFT and inter-token latency at three load levels, plus a roofline placement of the decode step.
- **B. A measured distributed training run.** Train a 125M–350M GPT with FSDP on two or more GPUs (correctness may be shown on CPU processes, performance on the largest hardware available). Report MFU, a profiler-backed breakdown of step time, scaling efficiency from 1 to N GPUs, and one optimisation with its predicted and measured gain.

**Deliverables.** The plan; a repository with one command per benchmark; a report of at most four pages with every number traceable to a log; a list of what you would do with ten times the hardware.

**Rubric** (levels 0–3; complete at 2 or more on every criterion, `learning-system.md` §6.4):

| Criterion | 0 Missing | 1 Partial | 2 Meets | 3 Exceeds |
| --- | --- | --- | --- | --- |
| Arithmetic of the plan | Missing or wrong memory or FLOP figures | Figures right, layout unjustified | Every degree justified with memory or bandwidth numbers | Also sensitivity: what changes if MFU is 30% or a node fails daily |
| Correctness of the build | Outputs differ from reference | Matches reference on happy path only | Property tests (allocator invariants, sharded = unsharded) pass | Also tested under failure: preemption, OOM, a dropped request |
| Measurement | Single unsynchronised timing | Proper timing, no baseline | Baseline, warm-up, medians, three load levels or GPU counts | Profiler trace attributes ≥ 90% of step or request time |
| Prediction vs result | No predictions | Predictions made after the fact | Prediction recorded before each optimisation, compared with the result | Misses explained with a corrected model |
| Communication | Numbers without units or context | Report readable but claims exceed logs | Every number traceable to a log line | A reader could rerun and get the same numbers within noise |

**Time.** About 24 hours of learner working time, counted apart from the lesson hours.
