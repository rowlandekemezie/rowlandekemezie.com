// Curriculum + one learner's state, used by every mockup so the numbers agree across screens.
// Positions are map-world coordinates (1120 x 850). Columns run west to east; rows north to south.
// In the real app positions are authored once per lesson in frontmatter (`map: { x, y }`) and
// checked at build time (no overlap, label fits, region contiguous).

export const WORLD = { w: 1120, h: 850 };

export const PHASES = [
  { n: 0, name: "Start" },
  { n: 1, name: "Foundations" },
  { n: 2, name: "Machine learning" },
  { n: 3, name: "Deep learning" },
  { n: 4, name: "Language models" },
  { n: 5, name: "AI engineering" },
  { n: 6, name: "Beyond text" },
  { n: 7, name: "Systems" },
  { n: 8, name: "Frontier" },
  { n: 9, name: "Career" },
];

// code = route shield text
export const TRACKS = [
  { id: "start", code: "ST", name: "How this school works", short: "Start", phase: 0 },
  { id: "math", code: "M", name: "Math for ML", short: "Math for ML", phase: 1 },
  { id: "code", code: "C", name: "Numerical programming", short: "Numerical programming", phase: 1 },
  { id: "ml", code: "ML", name: "Learning from data", short: "Learning from data", phase: 2 },
  { id: "dl", code: "DL", name: "Neural networks", short: "Neural networks", phase: 3 },
  { id: "tf", code: "TF", name: "Transformers", short: "Transformers", phase: 4 },
  { id: "llm", code: "LLM", name: "Training LLMs", short: "Training LLMs", phase: 4 },
  { id: "eng", code: "ENG", name: "Building with models", short: "Building with models", phase: 5 },
  { id: "evals", code: "EV", name: "Evaluation", short: "Evaluation", phase: 5 },
  { id: "gen", code: "GEN", name: "Generative models", short: "Generative models", phase: 6 },
  { id: "mm", code: "MM", name: "Vision and multimodal", short: "Vision & multimodal", phase: 6 },
  { id: "rl", code: "RL", name: "Reinforcement learning", short: "Reinforcement learning", phase: 6 },
  { id: "sys", code: "SYS", name: "ML systems", short: "ML systems", phase: 7 },
  { id: "safety", code: "SAF", name: "Safety and interpretability", short: "Safety & interpretability", phase: 8 },
  { id: "research", code: "RES", name: "Research skills", short: "Research skills", phase: 8 },
  { id: "career", code: "CAR", name: "Getting hired and getting great", short: "Getting hired", phase: 9 },
];

// [id, title, map label, prereqs, tier, core minutes, x, y, lab?]
// tier: s = spine (job-ready minimum), e = elite path, o = elective
const C = [40, 150, 272, 394, 516, 638, 760, 882, 1004];
const B = 16; // branch offset
const L = [
  ["start.method", "How to study here", "How to study here", [], "s", 12, C[0], 76],
  ["start.map", "Reading the map", "Reading the map", ["start.method"], "s", 8, C[0], 112],
  ["start.setup", "Set up your machine", "Set up your machine", ["start.method"], "s", 15, C[0], 148],

  ["math.vectors", "Vectors", "Vectors", ["start.method"], "s", 18, C[1], 76],
  ["math.matrices", "Matrices as maps", "Matrices as maps", ["math.vectors"], "s", 22, C[1], 112, "linear-transform"],
  ["math.eigen", "Eigenvectors and SVD", "Eigenvectors, SVD", ["math.matrices"], "e", 25, C[1] + B, 148],
  ["math.derivatives", "Derivatives", "Derivatives", ["start.method"], "s", 18, C[1], 204],
  ["math.chain-rule", "The chain rule", "Chain rule", ["math.derivatives"], "s", 20, C[1], 240],
  ["math.gradients", "Gradients", "Gradients", ["math.chain-rule", "math.vectors"], "s", 22, C[1], 276],

  ["math.probability", "Probability", "Probability", ["start.method"], "s", 20, C[2], 76],
  ["math.bayes", "Bayes' rule", "Bayes' rule", ["math.probability"], "s", 18, C[2], 112, "bayes-update"],
  ["math.expectation", "Expectation and variance", "Expectation", ["math.probability"], "s", 18, C[2], 148],
  ["math.gaussian", "The Gaussian", "The Gaussian", ["math.expectation"], "e", 20, C[2] + B, 184],
  ["math.mle", "Maximum likelihood", "Max. likelihood", ["math.expectation", "math.derivatives"], "s", 24, C[2], 220],
  ["math.entropy", "Entropy", "Entropy", ["math.expectation"], "s", 20, C[2], 256, "entropy-kl"],
  ["math.kl", "KL divergence", "KL divergence", ["math.entropy"], "s", 20, C[2], 292, "entropy-kl"],

  ["code.numpy", "NumPy arrays", "NumPy arrays", ["start.setup", "math.vectors"], "s", 20, C[1], 404],
  ["code.broadcasting", "Broadcasting", "Broadcasting", ["code.numpy"], "s", 15, C[1], 440],
  ["code.einsum", "einsum", "einsum", ["code.broadcasting", "math.matrices"], "e", 15, C[1] + B, 476],
  ["code.pytorch", "PyTorch tensors", "PyTorch tensors", ["code.broadcasting"], "s", 22, C[1], 512],
  ["code.profiling", "Profiling numerical code", "Profiling", ["code.pytorch"], "o", 18, C[1] + B, 548],

  ["ml.linear-regression", "Linear regression", "Linear regression", ["math.matrices", "code.numpy"], "s", 22, C[3], 112, "regression-fit"],
  ["ml.pca", "PCA", "PCA", ["math.eigen", "ml.linear-regression"], "e", 20, C[3] + B, 148],
  ["ml.gradient-descent", "Gradient descent", "Gradient descent", ["ml.linear-regression", "math.gradients"], "s", 22, C[3], 184, "gradient-descent-3d"],
  ["ml.regularization", "Regularization", "Regularization", ["ml.gradient-descent"], "e", 18, C[3] + B, 220],
  ["ml.logistic-regression", "Logistic regression", "Logistic regression", ["ml.gradient-descent", "math.mle"], "s", 22, C[3], 256, "decision-boundary"],
  ["ml.softmax", "Softmax and cross-entropy", "Softmax", ["ml.logistic-regression", "math.entropy"], "s", 20, C[3], 292],
  ["ml.generalization", "Generalization", "Generalization", ["ml.logistic-regression"], "s", 20, C[3], 328],
  ["ml.trees", "Trees and boosting", "Trees, boosting", ["ml.generalization"], "o", 24, C[3] + B, 364],
  ["ml.evaluation", "Evaluation metrics", "Evaluation metrics", ["ml.generalization"], "s", 22, C[3], 400],

  ["dl.mlp", "Multilayer perceptrons", "Perceptrons", ["ml.softmax", "code.pytorch"], "s", 20, C[4], 112],
  ["dl.cnn", "Convolutions", "Convolutions", ["dl.mlp"], "e", 22, C[4] + B, 148, "conv-kernel"],
  ["dl.backprop", "Backpropagation", "Backprop", ["dl.mlp", "math.chain-rule"], "s", 25, C[4], 184, "backprop-stepper"],
  ["dl.rnn", "Recurrent networks", "Recurrent nets", ["dl.backprop"], "o", 20, C[4] + B, 220],
  ["dl.autodiff", "Autodiff from scratch", "Autodiff", ["dl.backprop"], "s", 25, C[4], 256],
  ["dl.init", "Initialization", "Initialization", ["dl.backprop"], "e", 18, C[4] + B, 292],
  ["dl.optimizers", "Optimizers", "Optimizers", ["dl.backprop"], "s", 22, C[4], 328],
  ["dl.normalization", "Normalization", "Normalization", ["dl.optimizers"], "s", 20, C[4], 364],
  ["dl.residuals", "Residual connections", "Residuals", ["dl.normalization"], "s", 18, C[4], 400],
  ["dl.training-diagnostics", "Training diagnostics", "Diagnostics", ["dl.optimizers", "ml.generalization"], "s", 24, C[4], 436],

  ["gen.autoencoders", "Autoencoders", "Autoencoders", ["dl.mlp"], "e", 18, C[4], 580],
  ["gen.vae", "Variational autoencoders", "VAEs", ["gen.autoencoders", "math.kl"], "e", 25, C[4], 616],
  ["gen.diffusion", "Diffusion", "Diffusion", ["gen.vae", "math.gaussian"], "e", 24, C[4], 652, "diffusion-2d"],
  ["gen.guidance", "Guidance and conditioning", "Guidance", ["gen.diffusion"], "o", 18, C[4] + B, 688],

  ["tf.tokenization", "Tokenization", "Tokenization", ["code.pytorch", "math.probability"], "s", 22, C[5], 148, "bpe-tokenizer"],
  ["tf.embeddings", "Embeddings", "Embeddings", ["tf.tokenization", "dl.mlp"], "s", 18, C[5], 184, "embedding-space-3d"],
  ["tf.attention", "Attention", "Attention", ["tf.embeddings", "ml.softmax", "math.matrices"], "s", 25, C[5], 220, "attention-lab"],
  ["tf.multi-head", "Multi-head attention", "Multi-head", ["tf.attention"], "s", 18, C[5], 256],
  ["tf.transformer-block", "The transformer block", "Transformer block", ["tf.multi-head", "dl.residuals", "dl.normalization"], "s", 24, C[5], 292],
  ["tf.positional", "Positional encoding", "Positions", ["tf.transformer-block"], "s", 20, C[5], 328, "rope"],
  ["tf.sampling", "Sampling", "Sampling", ["tf.transformer-block"], "s", 18, C[5], 364, "sampling-lab"],
  ["tf.kv-cache", "The KV cache", "KV cache", ["tf.sampling", "tf.positional"], "s", 18, C[5], 400, "kv-cache-calculator"],

  ["rl.mdp", "Markov decision processes", "MDPs", ["math.expectation"], "s", 22, C[5], 508, "rl-gridworld"],
  ["rl.q-learning", "Value functions and Q-learning", "Q-learning", ["rl.mdp"], "o", 22, C[5] + B, 544],
  ["rl.policy-gradient", "Policy gradients", "Policy gradients", ["rl.mdp", "math.gradients"], "s", 24, C[5], 580],
  ["rl.ppo", "PPO", "PPO", ["rl.policy-gradient"], "e", 22, C[5], 616],

  ["mm.vit", "Vision transformers", "ViT", ["tf.transformer-block", "dl.cnn"], "e", 20, C[5], 688],
  ["mm.clip", "CLIP", "CLIP", ["mm.vit", "tf.embeddings"], "e", 20, C[5], 724],
  ["mm.vlm", "Vision-language models", "VLMs", ["mm.clip", "llm.sft"], "e", 22, C[5], 760],

  ["llm.pretraining", "Pretraining", "Pretraining", ["tf.kv-cache", "dl.training-diagnostics"], "s", 24, C[6], 76],
  ["llm.data", "Pretraining data", "Data", ["llm.pretraining"], "e", 20, C[6] + B, 112],
  ["llm.scaling-laws", "Scaling laws", "Scaling laws", ["llm.pretraining"], "s", 22, C[6], 148, "scaling-laws"],
  ["llm.sft", "Supervised fine-tuning", "Fine-tuning", ["llm.pretraining"], "s", 20, C[6], 184],
  ["llm.lora", "LoRA", "LoRA", ["llm.sft", "math.matrices"], "s", 20, C[6], 220, "lora-rank"],
  ["llm.rlhf", "RLHF", "RLHF", ["llm.sft", "rl.policy-gradient"], "s", 25, C[6], 256],
  ["llm.dpo", "DPO", "DPO", ["llm.sft", "math.kl"], "s", 22, C[6], 292],
  ["llm.reasoning-rl", "RL with verifiable rewards", "Reasoning RL", ["llm.rlhf"], "s", 25, C[6], 328],
  ["llm.quantization", "Quantization", "Quantization", ["llm.pretraining"], "s", 20, C[6], 364, "quantization"],
  ["llm.moe", "Mixture of experts", "Experts (MoE)", ["llm.pretraining"], "e", 20, C[6] + B, 400],
  ["llm.inference", "Inference at scale", "Inference", ["tf.kv-cache", "llm.quantization"], "s", 22, C[6], 436],

  ["eng.prompting", "Prompting as programming", "Prompting", ["tf.sampling"], "s", 18, C[6], 544],
  ["eng.rag", "Retrieval-augmented generation", "RAG", ["eng.prompting", "tf.embeddings"], "s", 24, C[6], 580, "rag-retrieval"],
  ["eng.structured-output", "Structured output", "Structured output", ["eng.prompting"], "s", 18, C[6], 616],
  ["eng.tool-use", "Tool use", "Tool use", ["eng.structured-output"], "s", 20, C[6], 652],
  ["eng.agents", "Agents", "Agents", ["eng.tool-use"], "s", 24, C[6], 688, "agent-loop"],
  ["eng.security", "Prompt injection", "Prompt injection", ["eng.agents"], "s", 22, C[6], 724],
  ["eng.cost-latency", "Cost and latency", "Cost, latency", ["eng.prompting", "tf.kv-cache", "tf.tokenization"], "s", 18, C[6], 760],

  ["sys.gpu", "How a GPU runs your code", "GPUs", ["code.pytorch"], "s", 22, C[7], 76],
  ["sys.roofline", "The roofline model", "Roofline", ["sys.gpu"], "e", 20, C[7] + B, 112, "roofline"],
  ["sys.memory", "Training memory", "Training memory", ["sys.gpu", "dl.optimizers"], "s", 22, C[7], 148],
  ["sys.distributed", "Data, tensor and pipeline parallelism", "Parallelism", ["sys.memory", "llm.pretraining"], "s", 25, C[7], 184, "parallelism-planner"],
  ["sys.serving", "Serving models", "Serving", ["llm.inference"], "s", 22, C[7], 220],
  ["sys.mlops", "Shipping and monitoring", "Shipping", ["sys.serving", "evals.why"], "s", 20, C[7], 256],

  ["evals.why", "Why evals come first", "Why evals first", ["eng.prompting"], "s", 15, C[7], 364],
  ["evals.datasets", "Building eval sets", "Eval sets", ["evals.why"], "s", 20, C[7], 400],
  ["evals.metrics", "Metrics for generation", "Metrics", ["evals.datasets", "ml.evaluation"], "s", 20, C[7], 436],
  ["evals.llm-judge", "LLM as judge", "LLM as judge", ["evals.metrics"], "s", 20, C[7], 472],
  ["evals.statistics", "Statistics for evals", "Statistics", ["evals.metrics", "math.expectation"], "s", 22, C[7], 508, "eval-significance"],

  ["career.roles", "The roles", "The roles", ["ml.evaluation"], "s", 15, C[7], 616],
  ["career.portfolio", "A portfolio that proves it", "Portfolio", ["career.roles"], "s", 18, C[7], 652],
  ["career.system-design", "ML system design interviews", "System design", ["sys.serving", "evals.metrics"], "s", 24, C[7], 688],
  ["career.interviews", "Interviews", "Interviews", ["career.portfolio", "career.system-design"], "s", 22, C[7], 724],

  ["safety.interp", "Mechanistic interpretability", "Interpretability", ["tf.transformer-block"], "e", 24, C[8], 76],
  ["safety.superposition", "Superposition", "Superposition", ["safety.interp"], "e", 22, C[8], 112, "superposition"],
  ["safety.sae", "Sparse autoencoders", "Sparse autoencoders", ["safety.superposition", "gen.autoencoders"], "e", 22, C[8], 148],
  ["safety.alignment", "The alignment problem", "Alignment", ["llm.rlhf"], "e", 22, C[8], 204],
  ["safety.red-teaming", "Red-teaming", "Red-teaming", ["eng.security", "safety.alignment"], "e", 20, C[8], 240],

  ["research.reading", "Reading papers", "Reading papers", ["llm.pretraining"], "e", 18, C[8], 312],
  ["research.reproducing", "Reproducing a result", "Reproducing", ["research.reading"], "e", 24, C[8], 348],
  ["research.experiments", "Designing experiments", "Experiments", ["research.reproducing", "evals.statistics"], "e", 22, C[8], 384],
  ["research.writing", "Writing it up", "Writing it up", ["research.experiments"], "o", 18, C[8] + B, 420],
];

export const LESSONS = L.map(([id, title, label, prereqs, tier, core, x, y, lab]) => ({
  id, title, label, prereqs, tier: { s: "spine", e: "elite", o: "elective" }[tier], core, x, y, lab: lab || null,
  track: id.split(".")[0],
}));
export const byId = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

// Sanity: every prereq exists, spine is closed under prereqs.
for (const l of LESSONS) for (const p of l.prereqs) {
  if (!byId[p]) throw new Error(`unknown prereq ${p} in ${l.id}`);
  if (l.tier === "spine" && byId[p].tier !== "spine") throw new Error(`spine ${l.id} needs non-spine ${p}`);
}

// depth = longest prerequisite chain from start.method (the contour value)
const memo = {};
export const depth = (id) => memo[id] ?? (memo[id] = byId[id].prereqs.length ? 1 + Math.max(...byId[id].prereqs.map(depth)) : 0);
for (const l of LESSONS) l.depth = depth(l.id);

// study minutes = core reading + lab + practice + first reviews
export const studyMin = (l) => Math.round(l.core * 2.4);

// Boss exams (one per track) and capstones (one per phase), drawn as trig points and build sites.
export const EXAMS = Object.fromEntries(TRACKS.filter((t) => t.id !== "start").map((t) => [t.id, { items: 18, minutes: 45 }]));
export const CAPSTONES = [
  { phase: 1, title: "A NumPy toolkit checked against finite differences", hours: 6, after: "code.pytorch" },
  { phase: 2, title: "A spam filter from scratch, with a defended metric", hours: 8, after: "ml.evaluation" },
  { phase: 3, title: "An autograd engine and the MLP it trains", hours: 10, after: "dl.training-diagnostics" },
  { phase: 4, title: "Pretrain, fine-tune and measure a 10M-parameter GPT", hours: 18, after: "llm.inference" },
  { phase: 5, title: "An LLM feature with an eval suite and a baseline", hours: 12, after: "evals.statistics" },
  { phase: 7, title: "Serve a model under a latency budget", hours: 10, after: "sys.mlops" },
  { phase: 9, title: "Portfolio review and mock loop", hours: 6, after: "career.interviews" },
];

// ---------- the learner ----------
// Today: Thursday 17 December 2026. Started 3 September 2026. Target retention 0.90.
// state: mastered | placed | learned (awaiting the 3-day check) | progress | open | locked
// R = current retrievability for mastered/placed/learned
export const TODAY = "Thursday 17 December";
const S = {
  "start.method": ["mastered", 0.97], "start.map": ["mastered", 0.95], "start.setup": ["placed", 0.99],
  "math.vectors": ["mastered", 0.96], "math.matrices": ["mastered", 0.93], "math.derivatives": ["mastered", 0.95],
  "math.chain-rule": ["mastered", 0.86], "math.gradients": ["mastered", 0.92], "math.probability": ["mastered", 0.94],
  "math.bayes": ["mastered", 0.91], "math.expectation": ["mastered", 0.93], "math.mle": ["mastered", 0.88],
  "math.entropy": ["mastered", 0.9], "math.kl": ["mastered", 0.79],
  "code.numpy": ["placed", 0.97], "code.broadcasting": ["placed", 0.95], "code.pytorch": ["mastered", 0.92],
  "ml.linear-regression": ["mastered", 0.95], "ml.gradient-descent": ["mastered", 0.93], "ml.logistic-regression": ["mastered", 0.91],
  "ml.softmax": ["mastered", 0.83], "ml.generalization": ["mastered", 0.9], "ml.evaluation": ["mastered", 0.89],
  "dl.mlp": ["mastered", 0.94], "dl.backprop": ["mastered", 0.87], "dl.autodiff": ["mastered", 0.92],
  "dl.optimizers": ["mastered", 0.91], "dl.normalization": ["learned", 0.95], "dl.residuals": ["learned", 0.97],
  "dl.training-diagnostics": ["learned", 0.98],
  "career.roles": ["mastered", 0.9],
  "tf.tokenization": ["progress", null],
};
export const state = (id) => {
  if (S[id]) return S[id][0];
  const l = byId[id];
  const ok = l.prereqs.every((p) => ["mastered", "placed", "learned"].includes(S[p]?.[0]));
  return ok ? "open" : "locked";
};
export const R = (id) => S[id]?.[1] ?? null;
export const CHARTED = new Set(["mastered", "placed", "learned"]);
export const HERE = "tf.tokenization";
export const SELECTED = "tf.attention";
export const DUE = LESSONS.filter((l) => R(l.id) !== null && R(l.id) < 0.9 && state(l.id) !== "learned").map((l) => l.id);

export const trackOf = (id) => TRACKS.find((t) => t.id === byId[id].track);
export const trackLessons = (t) => LESSONS.filter((l) => l.track === t);

// topological order with track order as tie-break (the recommended route)
export function topo(filter = () => true) {
  const ids = LESSONS.filter(filter).map((l) => l.id);
  const set = new Set(ids), done = new Set(), out = [];
  const visit = (id) => {
    if (done.has(id)) return; done.add(id);
    for (const p of byId[id].prereqs) if (set.has(p)) visit(p);
    out.push(id);
  };
  ids.forEach(visit);
  return out;
}

// prerequisite closure of target minus what is already charted: the "route" from you to a lesson
export function routeTo(target) {
  const need = new Set();
  const walk = (id) => { if (need.has(id)) return; if (CHARTED.has(state(id))) return; need.add(id); byId[id].prereqs.forEach(walk); };
  walk(target);
  return topo((l) => need.has(l.id));
}
