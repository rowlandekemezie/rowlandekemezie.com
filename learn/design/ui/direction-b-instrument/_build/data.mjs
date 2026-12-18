// Curriculum skeleton used by the map, track and progress mockups.
// Track ids and anchor lessons are fixed by the brief; the rest are this direction's proposal.
// status: m mastered · l learned · p in progress · x proved by placement · '' not started
// e: elective (not on the spine)

export const phases = [
  { n: 0, name: 'Start' }, { n: 1, name: 'Foundations' }, { n: 2, name: 'Machine learning' },
  { n: 3, name: 'Deep learning' }, { n: 4, name: 'Language models' }, { n: 5, name: 'AI engineering' },
  { n: 6, name: 'Beyond text' }, { n: 7, name: 'Systems' }, { n: 8, name: 'Frontier' }, { n: 9, name: 'Career' },
]

const L = (id, title, min, opts = {}) => ({ id, title, min, ...opts })

export const tracks = [
  { id: 'start', phase: 0, name: 'How this school works', lessons: [
    L('start.method', 'Answer first, then read', 12, { s: 'm' }), L('start.map', 'Reading the map', 8, { s: 'm' }), L('start.setup', 'Python, NumPy, a notebook', 15, { s: 'm' }) ] },
  { id: 'math', phase: 1, name: 'Math for ML', lessons: [
    L('math.vectors', 'Vectors as arrows and lists', 20, { s: 'm' }), L('math.matrices', 'Matrices as maps', 24, { s: 'm' }), L('math.eigen', 'Eigenvectors and curvature', 25, { s: 'm' }),
    L('math.svd', 'SVD and low rank', 22, { s: 'm', e: 1 }), L('math.derivatives', 'Derivatives as local slopes', 18, { s: 'm' }), L('math.chain-rule', 'The chain rule', 20, { s: 'm' }),
    L('math.gradients', 'Gradients in many dimensions', 22, { s: 'm' }), L('math.probability', 'Probability for models', 24, { s: 'm' }), L('math.bayes', "Bayes' rule", 18, { s: 'l', due: 1 }),
    L('math.expectation', 'Expectation and variance', 20, { s: 'm' }), L('math.gaussian', 'The Gaussian', 18, { s: 'm' }), L('math.mle', 'Maximum likelihood', 24, { s: 'm' }),
    L('math.entropy', 'Entropy as average surprise', 22, { s: 'l' }), L('math.kl', 'KL divergence as extra bits', 20, { s: 'l', due: 1 }) ] },
  { id: 'code', phase: 1, name: 'Numerical programming', lessons: [
    L('code.numpy', 'Arrays without loops', 22, { s: 'x' }), L('code.broadcasting', 'Broadcasting rules', 18, { s: 'x', due: 1 }), L('code.pytorch', 'Tensors and autograd', 25, { s: 'x' }),
    L('code.debugging', 'Shape bugs and how to find them', 18, { s: 'x' }), L('code.data', 'Data loading and batching', 16, { s: 'x', e: 1 }) ] },
  { id: 'ml', phase: 2, name: 'Learning from data', lessons: [
    L('ml.linear-regression', 'Linear regression as least squares', 24, { s: 'l' }), L('ml.gradient-descent', 'Gradient descent and the learning rate', 24, { s: 'p', here: 1 }),
    L('ml.sgd', 'Mini-batches and noise', 22), L('ml.logistic-regression', 'Logistic regression and cross-entropy', 25), L('ml.regularization', 'L2, L1 and what they do to weights', 20),
    L('ml.generalization', 'Overfitting, validation and leakage', 24), L('ml.evaluation', 'Metrics you can defend', 22), L('ml.trees', 'Trees and gradient boosting', 25),
    L('ml.pca', 'PCA from the covariance matrix', 22), L('ml.clustering', 'k-means and its failure modes', 18, { e: 1 }) ] },
  { id: 'dl', phase: 3, name: 'Neural networks', lessons: [
    L('dl.mlp', 'The multilayer perceptron', 22), L('dl.backprop', 'Backpropagation by hand', 25), L('dl.autodiff', 'Reverse-mode autodiff from scratch', 25),
    L('dl.init', 'Initialisation and signal scale', 20), L('dl.optimizers', 'Momentum, RMSProp, Adam', 24), L('dl.normalization', 'Batch and layer norm', 22),
    L('dl.residuals', 'Residual connections', 18), L('dl.cnn', 'Convolutions', 24), L('dl.dropout', 'Dropout and weight decay', 16, { e: 1 }), L('dl.training-diagnostics', 'Reading a broken loss curve', 25) ] },
  { id: 'tf', phase: 4, name: 'Transformers', lessons: [
    L('tf.tokenization', 'BPE tokenization', 22), L('tf.embeddings', 'Embeddings', 18), L('tf.attention', 'Scaled dot-product attention', 25),
    L('tf.multi-head', 'Multi-head attention', 20), L('tf.transformer-block', 'The transformer block', 24), L('tf.positional', 'Positions: sinusoids to RoPE', 22),
    L('tf.gpt', 'A small GPT from scratch', 25), L('tf.sampling', 'Sampling: temperature, top-p', 18), L('tf.kv-cache', 'The KV cache', 20) ] },
  { id: 'llm', phase: 4, name: 'Training LLMs', lessons: [
    L('llm.pretraining', 'Pretraining objective and data', 24), L('llm.data', 'Data mixtures and dedup', 20, { e: 1 }), L('llm.scaling-laws', 'Scaling laws and 6ND', 24),
    L('llm.sft', 'Supervised fine-tuning', 20), L('llm.lora', 'LoRA and low-rank updates', 20), L('llm.rlhf', 'RLHF', 25), L('llm.dpo', 'DPO', 22),
    L('llm.reasoning-rl', 'RL with verifiable rewards', 24), L('llm.quantization', 'Quantization', 22), L('llm.moe', 'Mixture of experts', 22),
    L('llm.inference', 'Inference: batching and latency', 24), L('llm.distillation', 'Distillation', 18, { e: 1 }) ] },
  { id: 'eng', phase: 5, name: 'Building with models', lessons: [
    L('eng.prompting', 'Prompts as programs', 18), L('eng.structured-output', 'Structured output', 18), L('eng.tool-use', 'Tool use', 22), L('eng.rag', 'Retrieval-augmented generation', 25),
    L('eng.retrieval-eval', 'Measuring retrieval', 20), L('eng.agents', 'Agents and their loops', 24), L('eng.security', 'Prompt injection and guardrails', 22), L('eng.cost', 'Cost and latency budgets', 18) ] },
  { id: 'evals', phase: 5, name: 'Evaluation', lessons: [
    L('evals.why', 'Why evals come first', 15), L('evals.metrics', 'Metrics for generation', 20), L('evals.datasets', 'Building an eval set', 20),
    L('evals.llm-judge', 'LLM as judge', 22), L('evals.statistics', 'Error bars and significance', 24), L('evals.online', 'Online evals', 18, { e: 1 }) ] },
  { id: 'gen', phase: 6, name: 'Generative models', lessons: [
    L('gen.vae', 'Variational autoencoders', 25), L('gen.gan', 'GANs', 20, { e: 1 }), L('gen.diffusion', 'Diffusion as denoising', 25), L('gen.flow-matching', 'Flow matching', 22, { e: 1 }), L('gen.guidance', 'Guidance', 18) ] },
  { id: 'mm', phase: 6, name: 'Vision and multimodal', lessons: [
    L('mm.vit', 'Vision transformers', 20), L('mm.clip', 'CLIP and contrastive learning', 22), L('mm.vlm', 'Vision-language models', 22), L('mm.speech', 'Speech models', 20, { e: 1 }) ] },
  { id: 'rl', phase: 6, name: 'Reinforcement learning', lessons: [
    L('rl.mdp', 'Markov decision processes', 22), L('rl.value-iteration', 'Value iteration', 20, { e: 1 }), L('rl.q-learning', 'Q-learning', 22), L('rl.policy-gradient', 'Policy gradients', 25), L('rl.ppo', 'PPO', 24) ] },
  { id: 'sys', phase: 7, name: 'ML systems', lessons: [
    L('sys.gpu', 'How a GPU executes', 24), L('sys.roofline', 'The roofline model', 20), L('sys.kernels', 'Writing a fused kernel', 25, { e: 1 }), L('sys.mixed-precision', 'Mixed precision', 18),
    L('sys.distributed', 'Data, tensor, pipeline parallel', 25), L('sys.serving', 'Serving at scale', 22), L('sys.mlops', 'Reproducible training runs', 20) ] },
  { id: 'safety', phase: 8, name: 'Safety and interpretability', lessons: [
    L('safety.alignment', 'What alignment means', 22), L('safety.interp', 'Mechanistic interpretability', 25), L('safety.superposition', 'Superposition', 24),
    L('safety.sae', 'Sparse autoencoders', 24, { e: 1 }), L('safety.red-teaming', 'Red-teaming', 20) ] },
  { id: 'research', phase: 8, name: 'Research skills', lessons: [
    L('research.reading', 'Reading a paper in an hour', 18), L('research.reproducing', 'Reproducing a result', 25), L('research.experiments', 'Experiments that can fail', 22), L('research.writing', 'Writing it up', 18, { e: 1 }) ] },
  { id: 'career', phase: 9, name: 'Getting hired and getting great', lessons: [
    L('career.roles', 'The roles and what they test', 15), L('career.portfolio', 'A portfolio of proof', 18), L('career.interviews', 'ML interviews', 24), L('career.system-design', 'ML system design', 24) ] },
]

// Cross-track prerequisites drawn on the map (lesson → lesson)
export const edges = [
  ['math.gradients', 'ml.gradient-descent'], ['math.eigen', 'ml.gradient-descent'], ['math.matrices', 'ml.linear-regression'],
  ['math.mle', 'ml.logistic-regression'], ['math.entropy', 'ml.logistic-regression'], ['code.numpy', 'ml.linear-regression'],
  ['math.svd', 'ml.pca'], ['math.chain-rule', 'dl.backprop'], ['code.pytorch', 'dl.autodiff'], ['ml.gradient-descent', 'dl.optimizers'],
  ['ml.logistic-regression', 'dl.mlp'], ['dl.residuals', 'tf.transformer-block'], ['dl.normalization', 'tf.transformer-block'],
  ['math.vectors', 'tf.embeddings'], ['math.kl', 'llm.rlhf'], ['dl.training-diagnostics', 'llm.pretraining'], ['tf.gpt', 'llm.pretraining'],
  ['tf.kv-cache', 'llm.inference'], ['math.svd', 'llm.lora'], ['tf.sampling', 'eng.prompting'], ['tf.embeddings', 'eng.rag'],
  ['ml.evaluation', 'evals.metrics'], ['math.expectation', 'evals.statistics'], ['math.kl', 'gen.vae'], ['dl.cnn', 'mm.vit'],
  ['tf.attention', 'mm.vit'], ['math.expectation', 'rl.mdp'], ['rl.ppo', 'llm.rlhf'], ['llm.inference', 'sys.serving'],
  ['llm.quantization', 'sys.mixed-precision'], ['tf.attention', 'safety.interp'], ['eng.security', 'safety.red-teaming'],
  ['llm.scaling-laws', 'sys.distributed'], ['evals.statistics', 'research.experiments'], ['research.reproducing', 'career.portfolio'],
]

export const all = tracks.flatMap(t => t.lessons.map(l => ({ ...l, track: t.id, phase: t.phase })))
export const byId = Object.fromEntries(all.map(l => [l.id, l]))
export const counts = (() => {
  const c = { m: 0, l: 0, p: 0, x: 0, n: 0, total: all.length, spine: 0, spineMin: 0, allMin: 0 }
  for (const l of all) { c[l.s || 'n']++; if (!l.e) { c.spine++; c.spineMin += l.min } c.allMin += l.min }
  return c
})()
