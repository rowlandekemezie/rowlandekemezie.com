// Pure math behind the gradient-descent-3d lab mockup.
// Surface: L(θ) = θ1² + 10·θ2²   Hessian eigenvalues λ = 2, 20 → 2/λmax = 0.1, κ = 10.
// These are the numbers quoted in the lesson copy; regenerate and re-check if the surface changes.

export const L = (t1, t2) => t1 * t1 + 10 * t2 * t2
export const grad = (t1, t2) => [2 * t1, 20 * t2]
export const LAMBDA = [2, 20]

export function gd(theta0, lr, steps) {
  let [a, b] = theta0
  const out = [[a, b]]
  for (let i = 0; i < steps; i++) {
    const [ga, gb] = grad(a, b)
    a -= lr * ga
    b -= lr * gb
    out.push([a, b])
  }
  return out
}

// Heavy-ball momentum (Polyak 1964): v ← βv + ∇L, θ ← θ − ηv
export function momentum(theta0, lr, beta, steps) {
  let [a, b] = theta0
  let va = 0, vb = 0
  const out = [[a, b]]
  for (let i = 0; i < steps; i++) {
    const [ga, gb] = grad(a, b)
    va = beta * va + ga
    vb = beta * vb + gb
    a -= lr * va
    b -= lr * vb
    out.push([a, b])
  }
  return out
}

// Adam (Kingma & Ba 2015)
export function adam(theta0, lr, b1, b2, steps, eps = 1e-8) {
  let [a, b] = theta0
  let ma = 0, mb = 0, sa = 0, sb = 0
  const out = [[a, b]]
  for (let t = 1; t <= steps; t++) {
    const [ga, gb] = grad(a, b)
    ma = b1 * ma + (1 - b1) * ga
    mb = b1 * mb + (1 - b1) * gb
    sa = b2 * sa + (1 - b2) * ga * ga
    sb = b2 * sb + (1 - b2) * gb * gb
    const mha = ma / (1 - b1 ** t), mhb = mb / (1 - b1 ** t)
    const sha = sa / (1 - b2 ** t), shb = sb / (1 - b2 ** t)
    a -= (lr * mha) / (Math.sqrt(sha) + eps)
    b -= (lr * mhb) / (Math.sqrt(shb) + eps)
    out.push([a, b])
  }
  return out
}

export const losses = pts => pts.map(([a, b]) => L(a, b))
export const stepsTo = (pts, target) => {
  const i = pts.findIndex(([a, b]) => L(a, b) < target)
  return i < 0 ? Infinity : i
}
