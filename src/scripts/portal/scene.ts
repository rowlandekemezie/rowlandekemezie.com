// The single source of truth for the scene (DESIGN.md 5.4 and 5.7): every number the
// shader, the camera path, the label anchors and the picker agree on lives here. Pure; no DOM.
import type { Camera, RealmId, Rect, SceneLayout, Tier, Vec3 } from './types';
import { add, clamp, cross, easeApproach, easeEmerge, lerp, mix3, mul, norm, sub } from './math';

/** Focal constant of the fixed lens: 48.9° on the short axis, never animated. */
export const FOCAL = 2.2;

export const RING_C: Vec3 = [0, 1.5, 0];
export const RING_R = 1.25;

/** Hub objects sit at ±HUB_X × spread. */
export const HUB_X = 2.0;

/** Positions whose x is a multiple of the layout spread. */
const atSpread = (p: Vec3, spread: number): Vec3 => [p[0] * spread, p[1], p[2]];

// Label anchors (x × spread).
const anchors: Record<RealmId, Vec3> = {
  writing: [-HUB_X, 0.62, -5.2],
  projects: [0, 2.05, -6.4],
  about: [HUB_X, 1.3, -5.0],
  contact: [HUB_X, 0, -4.55],
};

export const anchorOf = (id: RealmId, layout: SceneLayout): Vec3 => atSpread(anchors[id], layout.spread);

// Pick colliders (x × spread): boxes are centre + half size, spheres and floor discs centre + radius.
export const colliders = {
  writing: { c: [-HUB_X, 0.22, -5.2] as Vec3, h: [0.46, 0.24, 0.52] as Vec3 },
  projects: { c: [0, 0.9, -6.4] as Vec3, h: [0.52, 0.92, 0.52] as Vec3 },
  about: { c: [HUB_X, 0.9, -5.0] as Vec3, r: 0.28 },
  contact: { c: [HUB_X, 0, -5.0] as Vec3, r: 0.48 },
};

export const colliderAt = atSpread;

interface Key {
  pos: Vec3;
  target: Vec3;
  shift: readonly [number, number];
}

// Camera keys K0 gateway (p = 0), K1 crossing (p = 0.55), K2 hub (p = 1).
const keys: Record<SceneLayout['mode'], readonly [Key, Key, Key]> = {
  landscape: [
    { pos: [-1.6, 1.3, 6.2], target: [-1.6, 1.3, 0], shift: [0, 0] },
    { pos: [0, 1.5, 0], target: [0, 1.35, -5.6], shift: [0, 0] },
    { pos: [0, 1.65, -0.8], target: [0, 0.95, -5.6], shift: [0, 0] },
  ],
  portrait: [
    { pos: [0, 1.8, 7.0], target: [0, 0.9, 0], shift: [0, 0] },
    { pos: [0, 1.5, 0], target: [0, 1.3, -5.6], shift: [0, 0] },
    { pos: [0, 2.4, -0.4], target: [0, 0, -5.6], shift: [0, 0.6] },
  ],
};

export const CROSS_AT = 0.55;

export function layoutFor(width: number, height: number): SceneLayout {
  const aspect = width / Math.max(height, 1);
  const landscape = aspect >= 1.2;
  return {
    mode: landscape ? 'landscape' : 'portrait',
    spread: landscape ? clamp(aspect / 1.6, 0.62, 1) : 0.62,
    aspect,
  };
}

/**
 * The camera path: K0 → K1 on easeApproach, then K1 → K2 on easeEmerge (math.ts), so the camera
 * is moving when it meets the membrane at K1 and the even field lasts a moment. The portrait hub's
 * lens shift is tuned for phones (aspect about 0.46); squarer portrait screens (tablets) have less
 * height for the same S = width, so it eases off toward 0.3 or the block leaves the top edge.
 */
export function cameraAt(p: number, layout: SceneLayout): Camera {
  const [k0, k1, k2] = keys[layout.mode];
  const t = clamp(p, 0, 1);
  const [a, b, e] = t <= CROSS_AT ? [k0, k1, easeApproach(t / CROSS_AT)] : [k1, k2, easeEmerge((t - CROSS_AT) / (1 - CROSS_AT))];
  const hubShift = b === k2 && layout.mode === 'portrait' ? lerp(0.6, 0.3, clamp((layout.aspect - 0.5) / 0.3, 0, 1)) : b.shift[1];
  return {
    pos: mix3(a.pos, b.pos, e),
    target: mix3(a.target, b.target, e),
    shift: [lerp(a.shift[0], b.shift[0], e), lerp(a.shift[1], hubShift, e)],
  };
}

/** Quality tiers (DESIGN.md 5.7), named after Blender's engines. */
export const TIERS = [
  { name: 'Workbench', steps: 32, refl: 0, shadow: 0, samples: 1, scale: [0.4, 0.5], dpr: 1, fps: 30, budget: 20 },
  { name: 'Eevee', steps: 56, refl: 28, shadow: 0, samples: 8, scale: [0.5, 0.75], dpr: 1, fps: 60, budget: 12 },
  { name: 'Cycles', steps: 96, refl: 48, shadow: 24, samples: 16, scale: [0.75, 1], dpr: 1.5, fps: 60, budget: 8 },
] as const;

/** Key light: the direction toward the softbox, and the softbox's own frame for the area light. */
const KEY = norm([-0.55, 0.75, 0.35]);
const KEY_U = norm(cross(KEY, [0, 1, 0]));
const KEY_V = cross(KEY_U, KEY);

/** Geometry and shading constants, compiled into GLSL. Arrays become vec3. */
const constants: Record<string, number | Vec3> = {
  FOCAL,
  RING_C,
  RING_R,
  RING_W: 0.06,
  HUB_X,
  STACK_Z: -5.2,
  PLATE: [0.3, 0.006, 0.42],
  PLATE_ROUND: 0.004,
  PLATE_PITCH: 0.022,
  PLATE_Y0: 0.006,
  PLATE_TWIST0: -0.2,
  PLATE_TWIST: 0.045,
  PLATE_LEAN: 0.004,
  PLATE_EDGE: 0.006,
  BLOCK_C: [0, 0.9, -6.4],
  BLOCK_H: [0.5, 0.9, 0.5],
  BLOCK_ROUND: 0.02,
  LATTICE: 0.18,
  LATTICE_BAR: 0.012,
  BOB_Z: -5.0,
  BOB_Y: 1.02,
  BOB_R: 0.13,
  BOB_K: 0.08,
  CONE_TOP: 1.0,
  CONE_TIP: 0.62,
  THREAD_Y0: 1.15,
  THREAD_Y1: 4.5,
  MARK_R: 0.42,
  MARK_W: 0.03,
  KEY,
  KEY_U,
  KEY_V,
  FOG: 0.035,
  GLOW_K: 14,
  GLOW_A: 0.035,
  GLOW_GAIN: 1.8,
  LIP: 3.0,
  RING_FALL: 0.35,
  AMB: 0.35,
  MEMBRANE: 0.62,
  RIM: 0.35,
};

const glslNumber = (x: number): string => {
  const s = String(Math.round(x * 1e6) / 1e6);
  return /[.e]/.test(s) ? s : `${s}.`;
};

/**
 * The #define block prepended to the scene shader. The layout is passed for completeness, but
 * nothing in the block depends on it (spread is the uniform uSpread), so a compiled program
 * survives every resize and rotation. `plateData` (one code per plate: +1 series, +4 archived)
 * becomes PLATE_DATA, a float array, only when it has one entry per plate.
 */
export function glslDefines(_layout: SceneLayout, tier: Tier, plates: number, accumulate: boolean, plateData?: readonly number[]): string {
  const t = TIERS[tier];
  const n = Math.round(clamp(plates, 1, 64));
  const ints: Record<string, number> = {
    TIER: tier,
    STEPS: t.steps,
    REFL_STEPS: t.refl,
    SHADOW_STEPS: t.shadow,
    PLATES: n,
    ACCUM: accumulate ? 1 : 0,
    // Workbench always draws the stack as one solid (F16d); the other tiers choose with uSolid.
    PLATE_SOLID: tier ? 0 : 1,
  };
  return [
    ...Object.entries(ints).map(([k, v]) => `#define ${k} ${v}`),
    ...Object.entries(constants).map(
      ([k, v]) => `#define ${k} ${typeof v === 'number' ? glslNumber(v) : `vec3(${v.map(glslNumber).join(',')})`}`,
    ),
    ...(plateData?.length === n ? [`#define PLATE_DATA float[${n}](${plateData.map(glslNumber).join(',')})`] : []),
  ].join('\n');
}

// The crossing (DESIGN-2.md F1): where each realm's object ends up when the camera has flown to it.

/** The realm pages keep the world in a 352 px column on wide screens, else in a band under the header. */
export const REALM_COLUMN = '(min-width: 88rem) and (min-aspect-ratio: 6/5)';
export const COLUMN_W = 352;

/** Each object's centre (x × spread) and the radius the hero pose frames. */
const heroes: Record<RealmId, readonly [Vec3, number]> = {
  writing: [[-HUB_X, 0.23, -5.2], 0.55],
  projects: [[0, 0.9, -6.4], 1],
  about: [[HUB_X, 1.02, -5.0], 0.35],
  contact: [[HUB_X, 0, -5.0], 0.5],
};

/**
 * The hero pose: the camera on the line from the object to the hub camera, at the distance where
 * the object's radius fills 40% of the rect's short side, with the lens shifted so the object sits
 * at the rect's centre of a W×H frame.
 */
export function heroAt(id: RealmId, layout: SceneLayout, W: number, H: number, rect: Rect): Camera {
  const [centre, r] = heroes[id];
  const target = atSpread(centre, layout.spread);
  const s = Math.min(W, H) / 2;
  const z = (FOCAL * r * s) / (0.4 * Math.max(1, Math.min(rect[2], rect[3])));
  return {
    pos: add(target, mul(norm(sub(cameraAt(1, layout).pos, target)), z)),
    target,
    shift: [(rect[0] + rect[2] / 2 - W / 2) / s, (H / 2 - rect[1] - rect[3] / 2) / s],
  };
}
