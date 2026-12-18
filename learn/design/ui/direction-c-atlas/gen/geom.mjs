// Small, pure geometry kit for the atlas: scalar fields, marching squares, smoothing, paths.
// In the app these live in a pure module with property tests (e.g. every contour at level k
// separates grid points >= k from points < k; region outlines are closed; Chaikin keeps endpoints).

export function grid(w, h, cell, fn) {
  const nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1;
  const v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = fn(i * cell, j * cell);
  return { nx, ny, cell, v, at: (i, j) => v[j * nx + i] };
}

// Marching squares. Returns polylines (arrays of [x,y]) joined across cells.
export function contours(g, level) {
  const { nx, ny, cell } = g;
  const segs = [];
  const val = (i, j) => g.v[j * nx + i];
  const lerp = (a, b) => { const t = (level - a) / (b - a); return Math.max(0, Math.min(1, t)); };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = val(i, j), b = val(i + 1, j), c = val(i + 1, j + 1), d = val(i, j + 1);
    const code = (a >= level ? 8 : 0) | (b >= level ? 4 : 0) | (c >= level ? 2 : 0) | (d >= level ? 1 : 0);
    if (code === 0 || code === 15) continue;
    const x = i * cell, y = j * cell;
    // edge points with unique keys: top, right, bottom, left
    const T = { k: `h${i},${j}`, p: [x + cell * lerp(a, b), y] };
    const Rr = { k: `v${i + 1},${j}`, p: [x + cell, y + cell * lerp(b, c)] };
    const Bm = { k: `h${i},${j + 1}`, p: [x + cell * lerp(d, c), y + cell] };
    const Lf = { k: `v${i},${j}`, p: [x, y + cell * lerp(a, d)] };
    const center = (a + b + c + d) / 4;
    const S = (p, q) => segs.push([p, q]);
    switch (code) {
      case 1: case 14: S(Lf, Bm); break;
      case 2: case 13: S(Bm, Rr); break;
      case 3: case 12: S(Lf, Rr); break;
      case 4: case 11: S(T, Rr); break;
      case 6: case 9: S(T, Bm); break;
      case 7: case 8: S(Lf, T); break;
      case 5: if (center >= level) { S(Lf, T); S(Bm, Rr); } else { S(Lf, Bm); S(T, Rr); } break;
      case 10: if (center >= level) { S(T, Rr); S(Lf, Bm); } else { S(Lf, T); S(Bm, Rr); } break;
    }
  }
  // join
  const adj = new Map();
  segs.forEach((s, idx) => { for (const e of s) { if (!adj.has(e.k)) adj.set(e.k, []); adj.get(e.k).push(idx); } });
  const used = new Uint8Array(segs.length);
  const lines = [];
  for (let s0 = 0; s0 < segs.length; s0++) {
    if (used[s0]) continue;
    used[s0] = 1;
    const line = [segs[s0][0], segs[s0][1]];
    // extend forward then backward
    for (const dir of [1, -1]) {
      while (true) {
        const end = dir === 1 ? line[line.length - 1] : line[0];
        const next = (adj.get(end.k) || []).find((n) => !used[n]);
        if (next === undefined) break;
        used[next] = 1;
        const [p, q] = segs[next];
        const other = p.k === end.k ? q : p;
        if (dir === 1) line.push(other); else line.unshift(other);
      }
    }
    const closed = line.length > 2 && line[0].k === line[line.length - 1].k;
    const pts = line.map((e) => e.p);
    if (closed) pts.pop();
    lines.push({ pts, closed });
  }
  return lines;
}

export function chaikin(pts, closed, iter = 2) {
  let p = pts;
  for (let n = 0; n < iter; n++) {
    const out = [];
    const N = p.length;
    if (!closed) out.push(p[0]);
    for (let i = 0; i < (closed ? N : N - 1); i++) {
      const a = p[i], b = p[(i + 1) % N];
      out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    if (!closed) out.push(p[N - 1]);
    p = out;
  }
  return p;
}

export function simplify(pts, tol = 0.6, closed = false) {
  if (closed) {
    let q = pts;
    if (q.length > 1 && q[0][0] === q[q.length - 1][0] && q[0][1] === q[q.length - 1][1]) q = q.slice(0, -1);
    if (q.length < 4) return q;
    let far = 0, fd = -1;
    for (let i = 1; i < q.length; i++) { const d = Math.hypot(q[i][0] - q[0][0], q[i][1] - q[0][1]); if (d > fd) { fd = d; far = i; } }
    const a = simplify(q.slice(0, far + 1), tol), b = simplify([...q.slice(far), q[0]], tol);
    return [...a.slice(0, -1), ...b.slice(0, -1)];
  }
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop();
    let md = 0, mi = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

export const f1 = (n) => (Math.round(n * 10) / 10).toString();
export function pathD(pts, closed) {
  if (!pts.length) return "";
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) d += `L${f1(pts[i][0])} ${f1(pts[i][1])}`;
  return closed ? d + "Z" : d;
}

export function polyLength(pts) {
  let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s;
}

export function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function distRect(px, py, x0, y0, x1, y1) {
  const dx = Math.max(x0 - px, 0, px - x1), dy = Math.max(y0 - py, 0, py - y1);
  return Math.hypot(dx, dy);
}

// cubic bezier sample
export function bez(p0, p1, p2, p3, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
