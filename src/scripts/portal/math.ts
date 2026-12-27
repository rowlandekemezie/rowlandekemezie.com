// Pure math shared by the renderer and the DOM: vectors, easing, the spring, and the
// projection and picking that mirror the shader's lens exactly (DESIGN.md 5.6). No DOM.
import type { Camera, HitId, SceneLayout, Vec3 } from './types';
import { FOCAL, HUB_X, RING_C, RING_R, colliderAt, colliders } from './scene';

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const norm = (a: Vec3): Vec3 => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mix3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** CSS cubic-bezier(x1, y1, x2, y2) as a function of progress, solved by bisection. */
export function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const s = (lo + hi) / 2;
      if (at(x1, x2, s) < t) lo = s;
      else hi = s;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

// The motion tokens from DESIGN.md 2.2, for the moves the engine animates itself.
export const easeCross = bezier(0.65, 0, 0.35, 1);
// The camera path through the ring (scene.ts cameraAt). Approach speeds up into the membrane and
// emerge leaves it at about the same speed, so the camera passes through the glass instead of
// stopping in it: --ease-cross into a key at z = 0 and --ease-settle out of it both have zero
// speed there, which held the frame on the even crossing field for a sixth of the scroll.
export const easeApproach = bezier(0.55, 0, 0.8, 0.7);
export const easeEmerge = bezier(0.05, 0.475, 0.1, 1);
export const easeSettle = bezier(0.2, 0, 0, 1);
export const easeDepart = bezier(0.4, 0, 1, 1);
export const easeLight = bezier(0.16, 1, 0.3, 1);
export const easeFocus = bezier(0.22, 1, 0.36, 1);

/**
 * One step of a critically damped spring with angular frequency `w` (1/s), solved exactly so
 * it is stable for any frame time and never overshoots. Returns [value, velocity].
 */
export function spring(x: number, v: number, target: number, w: number, dt: number): [number, number] {
  const d = x - target;
  const e = Math.exp(-w * dt);
  const k = v + w * d;
  return [target + (d + k * dt) * e, (v - w * k * dt) * e];
}

/** The camera basis used by the shader: ww forward, uu right, vv up. */
export function basis(cam: Camera): [Vec3, Vec3, Vec3] {
  const ww = norm(sub(cam.target, cam.pos));
  const uu = norm(cross(ww, [0, 1, 0]));
  return [ww, uu, cross(uu, ww)];
}

/** World point to stage CSS pixels, or null when it is behind the lens. */
export function project(point: Vec3, cam: Camera, width: number, height: number): { x: number; y: number } | null {
  const [ww, uu, vv] = basis(cam);
  const d = sub(point, cam.pos);
  const z = dot(d, ww);
  if (z <= 0.05) return null;
  const s = Math.min(width, height) / 2;
  return {
    x: width / 2 + ((FOCAL * dot(d, uu)) / z + cam.shift[0]) * s,
    y: height / 2 - ((FOCAL * dot(d, vv)) / z + cam.shift[1]) * s,
  };
}

/** The primary ray through stage pixel (px, py): origin and unit direction, as the shader builds it. */
export function ray(px: number, py: number, width: number, height: number, cam: Camera): [Vec3, Vec3] {
  const s = Math.min(width, height);
  const [ww, uu, vv] = basis(cam);
  const u = (2 * px - width) / s - cam.shift[0];
  const v = (height - 2 * py) / s - cam.shift[1];
  return [cam.pos, norm(add(add(mul(uu, u), mul(vv, v)), mul(ww, FOCAL)))];
}

// The plates, mirrored from the shader (shader.ts plate(), scene.ts constants): plate i sits at
// (LEAN·i, Y0 + PITCH·i, 0) in stack space, twisted by TWIST0 + TWIST·i; a pulled plate (amount k)
// moves by PULL·k and its twist eases to PULL_TWIST.
const STACK_Z = -5.2;
export const plateFrame = (i: number, k: number, spread: number): [Vec3, number] => [
  [-HUB_X * spread + 0.004 * i + 0.34 * k, 0.006 + 0.022 * i, STACK_Z + 0.1 * k],
  lerp(-0.2 + 0.045 * i, 0.12, k),
];

/** The centre of plate i's top face in world space. */
export function plateTop(i: number, layout: SceneLayout, plate = { sel: -1, amt: 0 }): Vec3 {
  const [c] = plateFrame(i, i === plate.sel ? plate.amt : 0, layout.spread);
  return [c[0], c[1] + 0.006, c[2]];
}

/** Distance along the ray to an axis-aligned box, or Infinity (slab test). */
export function hitBox(ro: Vec3, rd: Vec3, c: Vec3, h: Vec3): number {
  let near = -Infinity;
  let far = Infinity;
  for (let i = 0; i < 3; i++) {
    const inv = 1 / rd[i];
    const a = (c[i] - h[i] - ro[i]) * inv;
    const b = (c[i] + h[i] - ro[i]) * inv;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far && far > 0 ? Math.max(near, 0) : Infinity;
}

/**
 * Which object is under stage pixel (px, py)? Mirrors the shader's portal rule: from outside
 * the ring, hub objects only answer through the membrane.
 */
export function pick(
  px: number,
  py: number,
  width: number,
  height: number,
  cam: Camera,
  layout: SceneLayout,
): HitId | null {
  const [ro, rd] = ray(px, py, width, height, cam);
  const t0 = -ro[2] / rd[2];
  const onDisc = (t: number) =>
    t > 0 && Math.hypot(ro[0] + rd[0] * t - RING_C[0], ro[1] + rd[1] * t - RING_C[1]) < RING_R;
  let best = Infinity;
  let hit: HitId | null = null;
  const take = (t: number, id: HitId) => {
    if (t < best) {
      best = t;
      hit = id;
    }
  };
  if (ro[2] > 0 && onDisc(t0)) take(t0, 'portal');
  if (ro[2] <= 0 || onDisc(t0)) {
    const { writing, projects, about, contact } = colliders;
    const k = layout.spread;
    take(hitBox(ro, rd, colliderAt(writing.c, k), writing.h), 'writing');
    take(hitBox(ro, rd, projects.c, projects.h), 'projects');
    // Ray against sphere (about).
    const oc = sub(ro, colliderAt(about.c, k));
    const b = dot(oc, rd);
    const disc = b * b - dot(oc, oc) + about.r * about.r;
    if (disc >= 0 && -b - Math.sqrt(disc) > 0) take(-b - Math.sqrt(disc), 'about');
    // Ray against the floor disc (contact).
    const mark = colliderAt(contact.c, k);
    const t = -ro[1] / rd[1];
    if (t > 0 && Math.hypot(ro[0] + rd[0] * t - mark[0], ro[2] + rd[2] * t - mark[2]) < contact.r) take(t, 'contact');
  }
  return hit;
}
