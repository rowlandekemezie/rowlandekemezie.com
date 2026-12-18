// Renders the loss surface as an axonometric SVG (technical-drawing projection, no perspective).
// Painter's algorithm over quads + trajectory segments. Colors come from CSS classes so the same
// SVG themes itself: quads use .qb{band}{shade}, lines use .tr-*, .ax-*.
import { L, grad } from './optim.mjs'

const rad = d => (d * Math.PI) / 180
const f1 = n => (Math.round(n * 10) / 10).toString()

export function renderSurface(o) {
  const {
    width = 760, height = 470, az = -24, el = 29,
    x0 = -6, x1 = 6, y0 = -2, y1 = 2, zmax = 76,
    sx = 1, sy = 1.45, sz = 3.3 / 76, floor = -1.15,
    nx = 48, ny = 20, bands = 11,
    traces = [], current = 0, gradientAt = null,
    pad = [44, 40, 40, 64], // top right bottom left
    id = 'surf', labels = true, floorContours = true,
  } = o
  const ca = Math.cos(rad(az)), sa = Math.sin(rad(az)), ce = Math.cos(rad(el)), se = Math.sin(rad(el))
  const raw = (t1, t2, z) => {
    const X = t1 * sx, Y = t2 * sy, Z = z
    const xr = X * ca - Y * sa
    const yr = X * sa + Y * ca
    return [xr, -(Z * ce + yr * se), yr * ce - Z * se]
  }
  // fit the box (floor plate + surface rim) into the viewBox
  const probe = []
  for (const a of [x0, x1]) for (const b of [y0, y1]) { probe.push(raw(a, b, floor)); probe.push(raw(a, b, Math.min(L(a, b), zmax) * sz)) }
  for (let i = 0; i <= 24; i++) { const a = x0 + (x1 - x0) * i / 24; probe.push(raw(a, y0, Math.min(L(a, y0), zmax) * sz)); probe.push(raw(a, y1, Math.min(L(a, y1), zmax) * sz)) }
  const bx0 = Math.min(...probe.map(p => p[0])), bx1 = Math.max(...probe.map(p => p[0]))
  const by0 = Math.min(...probe.map(p => p[1])), by1 = Math.max(...probe.map(p => p[1]))
  const scale = o.scale ?? Math.min((width - pad[1] - pad[3]) / (bx1 - bx0), (height - pad[0] - pad[2]) / (by1 - by0))
  const ox = pad[3] + ((width - pad[1] - pad[3]) - scale * (bx1 - bx0)) / 2 - scale * bx0
  const oy = pad[0] + ((height - pad[0] - pad[2]) - scale * (by1 - by0)) / 2 - scale * by0
  const P = (t1, t2, z) => { const r = raw(t1, t2, z); return [ox + scale * r[0], oy + scale * r[1], r[2]] }
  const zOf = (t1, t2) => Math.min(L(t1, t2), zmax) * sz
  const prims = []
  // light direction for shading (from upper-left-front)
  const lx = -0.45, ly = -0.55, lz = 0.7
  const ln = Math.hypot(lx, ly, lz)
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const a1 = x0 + ((x1 - x0) * i) / nx, a2 = x0 + ((x1 - x0) * (i + 1)) / nx
      const b1 = y0 + ((y1 - y0) * j) / ny, b2 = y0 + ((y1 - y0) * (j + 1)) / ny
      const corners = [[a1, b1], [a2, b1], [a2, b2], [a1, b2]]
      const pts = corners.map(([p, q]) => P(p, q, zOf(p, q)))
      const depth = pts.reduce((s, p) => s + p[2], 0) / 4
      const mc = [(a1 + a2) / 2, (b1 + b2) / 2]
      const lval = L(mc[0], mc[1])
      const band = Math.min(bands - 1, Math.floor((Math.sqrt(lval) / Math.sqrt(zmax)) * bands))
      // normal of z = L·sz over world coords
      const [g1, g2] = grad(mc[0], mc[1])
      const nxv = (-g1 * sz) / sx, nyv = (-g2 * sz) / sy, nzv = 1
      const nn = Math.hypot(nxv, nyv, nzv)
      const lam = (nxv * lx + nyv * ly + nzv * lz) / (nn * ln)
      const shade = lam > 0.82 ? 0 : lam > 0.62 ? 1 : lam > 0.4 ? 2 : 3
      prims.push({ depth, kind: 'q', d: 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z', cls: `qb${band} qs${shade}` })
    }
  }
  prims.sort((a, b) => b.depth - a.depth)

  const out = []
  out.push(`<svg class="surface" id="${id}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="${id}-t ${id}-d" xmlns="http://www.w3.org/2000/svg">`)
  out.push(`<title id="${id}-t">Loss surface L(θ) = θ₁² + 10θ₂² with optimizer trajectories</title>`)
  out.push(`<desc id="${id}-d">${o.desc ?? 'A long, narrow valley. Its floor runs along θ₁; the walls rise ten times faster along θ₂.'}</desc>`)
  // floor plate
  const F = (t1, t2) => P(t1, t2, floor)
  const fc = [F(x0, y0), F(x1, y0), F(x1, y1), F(x0, y1)]
  out.push(`<path class="ax-floor" d="M${fc.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z"/>`)
  // floor grid
  for (let t = Math.ceil(x0); t <= x1; t += 1) {
    const a = F(t, y0), b = F(t, y1)
    out.push(`<line class="ax-grid${t === 0 ? ' ax-grid-0' : ''}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`)
  }
  for (let t = y0; t <= y1 + 1e-9; t += 0.5) {
    const a = F(x0, t), b = F(x1, t)
    out.push(`<line class="ax-grid${Math.abs(t) < 1e-9 ? ' ax-grid-0' : ''}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`)
  }
  // floor contours: θ1² + 10θ2² = c²  (equal spacing in √L, same as the color bands)
  if (floorContours) {
    for (let k = 1; k <= 6; k++) {
      const c = k
      const pts = []
      for (let s = 0; s <= 96; s++) {
        const ang = (s / 96) * Math.PI * 2
        let t1 = c * Math.cos(ang), t2 = (c / Math.sqrt(10)) * Math.sin(ang)
        if (Math.abs(t1) > x1 || Math.abs(t2) > y1) { pts.push(null); continue }
        pts.push(F(t1, t2))
      }
      let d = '', pen = false
      for (const p of pts) { if (!p) { pen = false; continue } d += (pen ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); pen = true }
      out.push(`<path class="ax-contour" d="${d}"/>`)
    }
  }
  if (labels) {
    // color bar = the L axis: the same bands the surface uses (equal steps in √L)
    const cbx = 14, cbt = pad[0] + 6, cbh = Math.min(170, height * 0.42), cbw = 8
    out.push(`<text class="ax-name" x="${cbx}" y="${cbt - 8}">L</text>`)
    for (let k = 0; k < bands; k++) {
      const yTop = cbt + cbh * (1 - (k + 1) / bands), hh = cbh / bands
      out.push(`<rect class="qb${k} cb" x="${cbx}" y="${yTop.toFixed(1)}" width="${cbw}" height="${(hh + 0.4).toFixed(1)}"/>`)
    }
    out.push(`<rect class="cb-frame" x="${cbx}" y="${cbt}" width="${cbw}" height="${cbh}"/>`)
    for (const z of [0, 5, 20, 45, 76]) {
      const y = cbt + cbh * (1 - Math.sqrt(z / zmax))
      out.push(`<line class="ax-line" x1="${cbx + cbw}" x2="${cbx + cbw + 4}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text class="ax-tick" x="${cbx + cbw + 7}" y="${(y + 3.5).toFixed(1)}">${z}</text>`)
    }
    // θ1 ticks along the front edge (y0)
    for (let t = -6; t <= 6; t += 2) {
      const p = F(t, y0)
      out.push(`<line class="ax-line" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${(p[0] - 2).toFixed(1)}" y2="${(p[1] + 6).toFixed(1)}"/>`)
      out.push(`<text class="ax-tick" x="${(p[0] - 4).toFixed(1)}" y="${(p[1] + 17).toFixed(1)}" text-anchor="middle">${t < 0 ? '−' + -t : t}</text>`)
    }
    const pm = F(0.0, y0)
    out.push(`<text class="ax-name" x="${(pm[0] + 6).toFixed(1)}" y="${(pm[1] + 34).toFixed(1)}" text-anchor="middle"><tspan class="ax-sym">θ</tspan><tspan class="ax-sub" dy="3">1</tspan></text>`)
    // θ2 ticks along the right edge (x1)
    for (const t of [-2, -1, 0, 1, 2]) {
      const p = F(x1, t)
      out.push(`<line class="ax-line" x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${(p[0] + 6).toFixed(1)}" y2="${(p[1] + 1.5).toFixed(1)}"/>`)
      out.push(`<text class="ax-tick" x="${(p[0] + 10).toFixed(1)}" y="${(p[1] + 5).toFixed(1)}">${t < 0 ? '−' + -t : t}</text>`)
    }
    const pr = F(x1, y1 * 0.5)
    out.push(`<text class="ax-name" x="${(pr[0] + 28).toFixed(1)}" y="${(pr[1] - 2).toFixed(1)}"><tspan class="ax-sym">θ</tspan><tspan class="ax-sub" dy="3">2</tspan></text>`)
  }
  // trajectory floor shadows (projection lines, technical-drawing style)
  traces.forEach(tr => {
    if (!tr.shadow) return
    const pts = tr.pts.slice(0, (tr.upto ?? tr.pts.length - 1) + 1).filter(([p, q]) => Math.abs(q) <= y1 && Math.abs(p) <= x1)
    out.push(`<polyline class="tr-shadow ${tr.cls}" points="${pts.map(([p, q]) => F(p, q).slice(0, 2).map(v => v.toFixed(1)).join(',')).join(' ')}"/>`)
  })
  // gradient arrow on the floor at the chosen point
  if (gradientAt) {
    const [p, q] = gradientAt
    const [g1, g2] = grad(p, q)
    const n = Math.hypot(g1, g2)
    const len = 1.25
    const e = [p - (g1 / n) * len, q - (g2 / n) * len * 0.42]
    const A = F(p, q), B = F(e[0], e[1])
    const S = P(p, q, zOf(p, q))
    out.push(`<line class="tr-drop" x1="${S[0].toFixed(1)}" y1="${S[1].toFixed(1)}" x2="${A[0].toFixed(1)}" y2="${A[1].toFixed(1)}"/>`)
    out.push(`<line class="grad-arrow" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" marker-end="url(#${id}-ah)"/>`)
    out.push(`<text class="grad-label" x="${(B[0] + 8).toFixed(1)}" y="${(B[1] + 14).toFixed(1)}">−∇L</text>`)
  }
  out.push(`<defs><marker id="${id}-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="grad-head"/></marker></defs>`)
  out.push(`<g class="mesh">`)
  for (const pr of prims) {
    if (pr.kind === 'q') out.push(`<path class="${pr.cls}" d="${pr.d}"/>`)
  }
  out.push(`</g>`)
  // trajectories: polylines lifted onto the surface, drawn over the mesh with a knockout halo.
  // Viewed from above, the inside of a convex bowl is never occluded, so no depth sort is needed.
  const lift = (p, q) => P(p, q, zOf(p, q) + 0.03)
  traces.forEach(tr => {
    const pts = tr.pts.slice(0, (tr.upto ?? tr.pts.length - 1) + 1)
    const poly = []
    let esc = null
    for (let k = 0; k < pts.length; k++) {
      const [p, q] = pts[k]
      if (Math.abs(q) > y1 || Math.abs(p) > x1) { esc = poly[poly.length - 1]; break }
      if (k > 0) { // follow the surface between steps
        const [pp, pq] = pts[k - 1]
        for (let u = 1; u < 6; u++) { const t = u / 6; poly.push(lift(pp + (p - pp) * t, pq + (q - pq) * t)) }
      }
      poly.push(lift(p, q))
    }
    const d = poly.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')
    out.push(`<polyline class="tr-halo${tr.dim ? ' dim' : ''}" points="${d}"/><polyline class="tr-line ${tr.cls}${tr.dim ? ' dim' : ''}" points="${d}"/>`)
    if (esc) out.push(`<g class="tr-esc"><circle cx="${esc[0].toFixed(1)}" cy="${esc[1].toFixed(1)}" r="3.5"/><text x="${(esc[0] + 8).toFixed(1)}" y="${(esc[1] - 6).toFixed(1)}">leaves the plot</text></g>`)
  })
  // annotations: prediction marks, labelled steps, residuals
  for (const a of o.annotations ?? []) {
    if (a.type === 'pred') {
      const c = lift(a.at[0], a.at[1])
      out.push(`<g class="pred"><circle class="pred-ring" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="11"/><line x1="${(c[0] - 5).toFixed(1)}" y1="${(c[1] - 5).toFixed(1)}" x2="${(c[0] + 5).toFixed(1)}" y2="${(c[1] + 5).toFixed(1)}"/><line x1="${(c[0] - 5).toFixed(1)}" y1="${(c[1] + 5).toFixed(1)}" x2="${(c[0] + 5).toFixed(1)}" y2="${(c[1] - 5).toFixed(1)}"/>${label(c[0] + (a.dx ?? 16), c[1] + (a.dy ?? -14), a.label, a.anchor)}</g>`)
    } else if (a.type === 'resid') {
      const A = lift(...a.from), B = lift(...a.to)
      out.push(`<line class="resid" x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}"/>`)
    } else if (a.type === 'step') {
      const c = lift(a.at[0], a.at[1])
      out.push(`<g class="mk"><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="4"/></g>${label(c[0] + (a.dx ?? 12), c[1] + (a.dy ?? 16), a.label, a.anchor)}`)
    }
  }
  // markers on top: start (hollow) and current position per trace
  traces.forEach(tr => {
    const pts = tr.pts
    const s = P(pts[0][0], pts[0][1], zOf(pts[0][0], pts[0][1]) + 0.04)
    out.push(`<circle class="mk-start" cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="4.5"/>`)
    if (tr.upto != null && tr.marker) {
      const [p, q] = pts[tr.upto]
      if (Math.abs(q) <= y1 && Math.abs(p) <= x1) {
        const c = P(p, q, zOf(p, q) + 0.04)
        out.push(marker(tr.marker, c[0], c[1], tr.cls))
      }
    }
  })
  if (o.startLabel !== false && traces[0]) {
    const s = P(traces[0].pts[0][0], traces[0].pts[0][1], zOf(traces[0].pts[0][0], traces[0].pts[0][1]))
    out.push(label(s[0] - 12, s[1] - 10, `θ₀ = (${f1(traces[0].pts[0][0]).replace('-', '−')}, ${f1(traces[0].pts[0][1])})`, 'end'))
  }
  if (o.minLabel !== false) {
    const m = P(0, 0, 0)
    out.push(`<g class="ax-min"><line x1="${m[0].toFixed(1)}" y1="${(m[1] + 6).toFixed(1)}" x2="${m[0].toFixed(1)}" y2="${(m[1] + 30).toFixed(1)}"/><text x="${(m[0] + 4).toFixed(1)}" y="${(m[1] + 42).toFixed(1)}">minimum (0, 0)</text></g>`)
  }
  out.push(`</svg>`)
  return out.join('')
}

function label(x, y, text, anchor = 'start') {
  const w = text.length * 6.1 + 10
  const bx = anchor === 'end' ? x - w + 5 : x - 5
  return `<rect class="lbl-bg" x="${bx.toFixed(1)}" y="${(y - 11).toFixed(1)}" width="${w.toFixed(1)}" height="16" rx="2"/><text class="lbl-t" x="${x.toFixed(1)}" y="${(y + 1).toFixed(1)}" text-anchor="${anchor}">${text}</text>`
}

export function marker(kind, x, y, cls = '') {
  const X = x.toFixed(1), Y = y.toFixed(1)
  if (kind === 'circle') return `<g class="mk ${cls}"><circle cx="${X}" cy="${Y}" r="9" class="mk-halo"/><circle cx="${X}" cy="${Y}" r="5"/></g>`
  if (kind === 'square') return `<g class="mk ${cls}"><circle cx="${X}" cy="${Y}" r="9" class="mk-halo"/><rect x="${(x - 4.5).toFixed(1)}" y="${(y - 4.5).toFixed(1)}" width="9" height="9"/></g>`
  if (kind === 'triangle') return `<g class="mk ${cls}"><circle cx="${X}" cy="${Y}" r="9" class="mk-halo"/><path d="M${X} ${(y - 6).toFixed(1)}L${(x + 5.5).toFixed(1)} ${(y + 4).toFixed(1)}L${(x - 5.5).toFixed(1)} ${(y + 4).toFixed(1)}Z"/></g>`
  return ''
}

// Small 2D line chart of loss vs step on a log axis (the "scope trace" under the surface).
export function renderTrace(o) {
  const { width = 760, height = 150, series = [], steps = 80, ymin = 1e-6, ymax = 100, cursor = 37, id = 'trace', padL = 48, padR = 16, padT = 14, padB = 26, threshold = 1e-3 } = o
  const W = width - padL - padR, H = height - padT - padB
  const X = s => padL + (s / steps) * W
  const Y = v => padT + (1 - (Math.log10(Math.max(v, ymin)) - Math.log10(ymin)) / (Math.log10(ymax) - Math.log10(ymin))) * H
  const out = [`<svg class="trace" id="${id}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Loss against step, log scale" xmlns="http://www.w3.org/2000/svg">`]
  // graticule like a scope: major divisions
  for (let e = Math.log10(ymin); e <= Math.log10(ymax); e++) {
    const y = Y(10 ** e)
    out.push(`<line class="gr" x1="${padL}" x2="${padL + W}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>`)
    if ((e - Math.log10(ymin)) % 2 === 0) out.push(`<text class="ax-tick" x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">10${sup(e)}</text>`)
  }
  for (let s = 0; s <= steps; s += 10) {
    const x = X(s)
    out.push(`<line class="gr" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${padT}" y2="${padT + H}"/>`)
    out.push(`<text class="ax-tick" x="${x.toFixed(1)}" y="${padT + H + 16}" text-anchor="middle">${s}</text>`)
  }
  out.push(`<rect class="gr-frame" x="${padL}" y="${padT}" width="${W}" height="${H}"/>`)
  if (threshold) {
    const y = Y(threshold)
    out.push(`<line class="thr" x1="${padL}" x2="${padL + W}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/><text class="thr-l" x="${padL + 6}" y="${(y - 5).toFixed(1)}">target 10⁻³</text>`)
  }
  for (const s of series) {
    const pts = s.values.slice(0, steps + 1).map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`)
    const upto = s.upto ?? steps
    out.push(`<polyline class="lt ${s.cls} lt-future" points="${pts.slice(upto).join(' ')}"/>`)
    out.push(`<polyline class="lt ${s.cls}" points="${pts.slice(0, upto + 1).join(' ')}"/>`)
  }
  if (cursor != null) {
    const x = X(cursor)
    out.push(`<line class="cursor" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${padT - 6}" y2="${padT + H}"/><text class="cursor-l" x="${(x + 5).toFixed(1)}" y="${padT + 3}">step ${cursor}</text>`)
  }
  out.push(`<text class="ax-tick" x="${padL + W}" y="${padT + H + 16}" text-anchor="end" dx="0"></text>`)
  out.push('</svg>')
  return out.join('')
}
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }
export const sup = n => String(n).split('').map(c => SUP[c] ?? c).join('')
