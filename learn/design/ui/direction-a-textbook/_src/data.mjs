// Curriculum skeleton and one learner's state, shared by every mockup so the
// numbers agree across screens. Track ids and anchor lesson ids are from the brief.
// path: s = spine (minimum path to job-ready), e = elite path only, x = elective.

export const parts = [
  { id: 0, roman: "", name: "Start", chapters: [0] },
  { id: 1, roman: "I", name: "Foundations", chapters: [1, 2] },
  { id: 2, roman: "II", name: "Machine learning", chapters: [3] },
  { id: 3, roman: "III", name: "Deep learning", chapters: [4] },
  { id: 4, roman: "IV", name: "Language models", chapters: [5, 6] },
  { id: 5, roman: "V", name: "AI engineering", chapters: [7, 8] },
  { id: 6, roman: "VI", name: "Beyond text", chapters: [9, 10, 11] },
  { id: 7, roman: "VII", name: "Systems", chapters: [12] },
  { id: 8, roman: "VIII", name: "Frontier", chapters: [13, 14] },
  { id: 9, roman: "IX", name: "Career", chapters: [15] },
];

const L = (slug, title, min, path, lab) => ({ slug, title, min, path, lab });

export const chapters = [
  { n: 0, id: "start", name: "How this school works", short: "Start", lessons: [
    L("method", "How this school works", 8, "s"),
    L("map", "Reading the map", 6, "s"),
    L("setup", "Set up Python, NumPy and PyTorch", 12, "s"),
  ]},
  { n: 1, id: "math", name: "Math for ML", short: "Math", lessons: [
    L("vectors", "Vectors as arrows and as lists", 18, "s", "linear-transform"),
    L("matrices", "Matrices are functions", 22, "s", "linear-transform"),
    L("derivatives", "Derivatives as local slopes", 16, "s"),
    L("chain-rule", "The chain rule", 18, "s"),
    L("gradients", "Gradients point uphill", 20, "s", "gradient-descent-3d"),
    L("probability", "Probability and distributions", 22, "s"),
    L("bayes", "Bayes’ rule", 16, "s", "bayes-update"),
    L("expectation", "Expectation and variance", 18, "s"),
    L("mle", "Maximum likelihood", 20, "s"),
    L("entropy", "Entropy and cross-entropy", 20, "s", "entropy-kl"),
    L("kl", "KL divergence as extra bits", 16, "s", "entropy-kl"),
    L("eigen", "Eigenvectors and the SVD", 24, "e"),
  ]},
  { n: 2, id: "code", name: "Numerical programming", short: "Code", lessons: [
    L("numpy", "NumPy without loops", 20, "s"),
    L("broadcasting", "Broadcasting", 14, "s"),
    L("pytorch", "PyTorch tensors and autograd", 22, "s"),
    L("einsum", "einsum for everything", 12, "e"),
  ]},
  { n: 3, id: "ml", name: "Learning from data", short: "ML", lessons: [
    L("linear-regression", "Linear regression", 20, "s", "regression-fit"),
    L("gradient-descent", "Gradient descent", 18, "s", "gradient-descent-3d"),
    L("logistic-regression", "Logistic regression", 20, "s", "decision-boundary"),
    L("generalization", "Overfitting and generalization", 22, "s"),
    L("regularization", "Regularization", 16, "s"),
    L("evaluation", "Metrics and validation", 22, "s"),
    L("pca", "PCA", 20, "e"),
    L("trees", "Gradient-boosted trees", 22, "x"),
  ]},
  { n: 4, id: "dl", name: "Neural networks", short: "Neural nets", lessons: [
    L("mlp", "The multilayer perceptron", 20, "s"),
    L("backprop", "Backpropagation", 25, "s", "backprop-stepper"),
    L("init", "Initialization", 16, "s"),
    L("optimizers", "SGD, momentum and Adam", 22, "s"),
    L("normalization", "Normalization layers", 18, "s"),
    L("residuals", "Residual connections", 16, "s"),
    L("training-diagnostics", "Reading a loss curve", 22, "s"),
    L("cnn", "Convolutional networks", 22, "e", "conv-kernel"),
    L("rnn", "Recurrent networks and their bottleneck", 18, "x"),
  ]},
  { n: 5, id: "tf", name: "Transformers", short: "Transformers", lessons: [
    L("tokenization", "Tokenization and BPE", 22, "s", "bpe-tokenizer"),
    L("embeddings", "Embeddings", 18, "s", "embedding-space-3d"),
    L("attention", "Scaled dot-product attention", 22, "s", "attention-lab"),
    L("multi-head", "Multi-head attention and masking", 20, "s"),
    L("transformer-block", "The transformer block", 24, "s"),
    L("positional", "Position: sinusoids to RoPE", 22, "s", "rope"),
    L("gpt", "A GPT from scratch", 25, "s"),
    L("sampling", "Sampling: temperature, top-k, top-p", 16, "s", "sampling-lab"),
    L("kv-cache", "The KV cache", 18, "s", "kv-cache-calculator"),
  ]},
  { n: 6, id: "llm", name: "Training LLMs", short: "LLMs", lessons: [
    L("pretraining", "Pretraining", 22, "s"),
    L("data", "Pretraining data", 18, "e"),
    L("scaling-laws", "Scaling laws", 20, "s", "scaling-laws"),
    L("sft", "Supervised fine-tuning", 18, "s"),
    L("lora", "LoRA", 18, "s", "lora-rank"),
    L("rlhf", "RLHF", 24, "s"),
    L("dpo", "DPO", 18, "s"),
    L("reasoning-rl", "RL with verifiable rewards", 22, "e"),
    L("quantization", "Quantization", 20, "s", "quantization"),
    L("moe", "Mixture of experts", 18, "e"),
    L("inference", "Inference: batching and speculative decoding", 22, "s"),
  ]},
  { n: 7, id: "eng", name: "Building with models", short: "AI eng.", lessons: [
    L("prompting", "Prompts as programs", 16, "s"),
    L("structured-output", "Structured output", 14, "s"),
    L("tool-use", "Tool use", 18, "s"),
    L("rag", "Retrieval-augmented generation", 24, "s", "rag-retrieval"),
    L("agents", "Agents", 22, "s", "agent-loop"),
    L("security", "Prompt injection and guardrails", 20, "s"),
    L("cost-latency", "Cost and latency budgets", 14, "s"),
  ]},
  { n: 8, id: "evals", name: "Evaluation", short: "Evals", lessons: [
    L("why", "Evals come first", 12, "s"),
    L("metrics", "Metrics for generated output", 20, "s"),
    L("llm-judge", "LLM-as-judge", 18, "s"),
    L("statistics", "Is the difference real?", 22, "s", "eval-significance"),
    L("harness", "Building an eval harness", 18, "e"),
  ]},
  { n: 9, id: "gen", name: "Generative models", short: "Generative", lessons: [
    L("autoencoders", "Autoencoders", 14, "e"),
    L("vae", "Variational autoencoders", 24, "e"),
    L("diffusion", "Diffusion", 25, "s", "diffusion-2d"),
    L("flow-matching", "Flow matching", 22, "x"),
  ]},
  { n: 10, id: "mm", name: "Vision and multimodal", short: "Multimodal", lessons: [
    L("vit", "Vision transformers", 18, "e"),
    L("clip", "CLIP", 18, "s"),
    L("vlm", "Vision-language models", 20, "e"),
  ]},
  { n: 11, id: "rl", name: "Reinforcement learning", short: "RL", lessons: [
    L("mdp", "Markov decision processes", 20, "e", "rl-gridworld"),
    L("q-learning", "Q-learning", 18, "x"),
    L("policy-gradient", "Policy gradients", 22, "e"),
    L("ppo", "PPO", 22, "e"),
  ]},
  { n: 12, id: "sys", name: "ML systems", short: "Systems", lessons: [
    L("gpu", "How a GPU runs a matmul", 22, "s", "roofline"),
    L("memory", "Where training memory goes", 18, "s"),
    L("distributed", "Data, tensor and pipeline parallelism", 25, "s", "parallelism-planner"),
    L("serving", "Serving", 20, "s"),
    L("mlops", "MLOps", 16, "x"),
  ]},
  { n: 13, id: "safety", name: "Safety and interpretability", short: "Safety", lessons: [
    L("alignment", "The alignment problem, concretely", 18, "e"),
    L("interp", "Mechanistic interpretability", 22, "e"),
    L("superposition", "Superposition", 22, "e", "superposition"),
    L("sae", "Sparse autoencoders", 20, "e"),
    L("red-teaming", "Red-teaming", 16, "s"),
  ]},
  { n: 14, id: "research", name: "Research skills", short: "Research", lessons: [
    L("reading", "Reading a paper in three passes", 14, "e"),
    L("reproducing", "Reproducing a result", 22, "e"),
    L("experiments", "Designing experiments", 20, "e"),
    L("writing", "Writing it up", 14, "x"),
  ]},
  { n: 15, id: "career", name: "Getting hired and getting great", short: "Career", lessons: [
    L("roles", "The roles and what they test", 12, "s"),
    L("portfolio", "A portfolio that proves it", 14, "s"),
    L("interviews", "ML interviews", 20, "s"),
    L("system-design", "ML system design", 22, "s"),
  ]},
];

// Chapter-level prerequisite edges [from, to].
export const chapterEdges = [
  [0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [5, 7], [7, 8],
  [1, 9], [4, 9], [5, 10], [4, 11], [4, 12], [6, 12], [5, 13], [6, 13],
  [4, 14], [8, 14], [6, 15], [7, 15],
];

// ---- One learner, Thursday 17 December 2026 ----
// s: new | started | learned | mastered | due | current ; r: predicted recall now
const S = {};
for (const c of chapters.slice(0, 5)) for (const l of c.lessons) S[`${c.id}.${l.slug}`] = { s: "mastered", r: 0.95 };
Object.assign(S, {
  "ml.pca": { s: "new", r: 0 }, "ml.trees": { s: "new", r: 0 }, "dl.cnn": { s: "new", r: 0 },
  "math.vectors": { s: "mastered", r: 0.97 }, "math.matrices": { s: "mastered", r: 0.96 },
  "math.chain-rule": { s: "due", r: 0.86 }, "math.entropy": { s: "due", r: 0.82 },
  "math.kl": { s: "mastered", r: 0.91 }, "math.eigen": { s: "mastered", r: 0.92 },
  "math.bayes": { s: "mastered", r: 0.93 }, "code.einsum": { s: "mastered", r: 0.9 },
  "ml.evaluation": { s: "due", r: 0.85 }, "ml.regularization": { s: "mastered", r: 0.91 },
  "dl.backprop": { s: "due", r: 0.74 }, "dl.optimizers": { s: "mastered", r: 0.92 },
  "dl.init": { s: "due", r: 0.84 }, "dl.normalization": { s: "due", r: 0.87 },
  "dl.rnn": { s: "mastered", r: 0.9 }, "dl.training-diagnostics": { s: "mastered", r: 0.94 },
  "tf.tokenization": { s: "mastered", r: 0.97 }, "tf.embeddings": { s: "mastered", r: 0.95 },
  "tf.attention": { s: "learned", r: 0.98 }, "tf.multi-head": { s: "current", r: 0 },
});
export const learner = S;
export const stateOf = (id) => S[id] ?? { s: "new", r: 0 };

export const lessonId = (c, l) => `${c.id}.${l.slug}`;
export const allLessons = chapters.flatMap((c) => c.lessons.map((l, i) => ({ ...l, ch: c, i, no: `${c.n}.${i + 1}`, id: lessonId(c, l) })));
export const byId = Object.fromEntries(allLessons.map((l) => [l.id, l]));
export const isDone = (id) => ["mastered", "due"].includes(stateOf(id).s);

const hrs = (ls, capstones) => Math.round((ls.reduce((a, l) => a + l.min * 3, 0) / 60 + capstones * 12) / 5) * 5; // core × 3 (reading, lab, questions, practice) + 12 h per capstone
export const stats = (() => {
  const spine = allLessons.filter((l) => l.path === "s");
  const elite = allLessons.filter((l) => l.path !== "x");
  return {
    total: allLessons.length,
    spine: spine.length,
    elite: elite.length,
    spineMastered: spine.filter((l) => isDone(l.id)).length,
    allMastered: allLessons.filter((l) => isDone(l.id)).length,
    spineHours: hrs(spine, 6),
    eliteHours: hrs(elite, 9),
    allHours: hrs(allLessons, 9),
    chapters: chapters.length,
  };
})();

export const chapterProgress = (c) => {
  const ls = c.lessons.map((l) => stateOf(lessonId(c, l)));
  const done = ls.filter((x) => ["mastered", "due"].includes(x.s)).length;
  const learned = ls.filter((x) => x.s === "learned").length;
  return { done, learned, n: ls.length, frac: (done + 0.5 * learned) / ls.length };
};

// Route from here to llm.rlhf: unmastered prerequisites in study order.
export const route = ["tf.multi-head", "tf.transformer-block", "tf.positional", "tf.gpt", "llm.pretraining", "llm.sft", "llm.rlhf"];
