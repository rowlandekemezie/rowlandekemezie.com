// Quality tiers (DESIGN.md 5.7): pick a starting tier from the device, then adapt render
// scale and tier from rAF deltas while frames are being drawn. The backing scale at rest (F5).
import type { Tier } from './types';
import { TIERS } from './scene';

export function initialTier(): Tier {
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency || 4;
  const dpr = devicePixelRatio || 1;
  if (
    !matchMedia('(pointer: coarse)').matches &&
    cores >= 8 &&
    (nav.deviceMemory ?? 8) >= 8 &&
    screen.width * screen.height * dpr * dpr <= 3840 * 2160
  )
    return 2;
  return cores >= 4 && (nav.deviceMemory ?? 4) >= 4 ? 1 : 0;
}

export interface QualityOptions {
  /** ?gl=t0|t1|t2: hold this tier at its full scale and never adapt. */
  pinned?: boolean;
  /** ?gl=force: adapt, but never give up with 'too-slow' (software renderers are slow by design). */
  force?: boolean;
  /** Portrait screen with a coarse pointer: the faster phone bail-out applies. */
  handheld?: boolean;
}

/**
 * The canvas backing scale (F5): device pixels at rest, at most 2x, and at most 2560×1600 device
 * pixels in all. Motion frames still render at the tier's own scale and are stretched to it.
 */
export const restScale = (cssW: number, cssH: number, dpr = devicePixelRatio || 1): number =>
  Math.min(dpr, 2, Math.sqrt((2560 * 1600) / Math.max(1, cssW * cssH)));

const quantize = (x: number): number => Math.round(x / 0.05) * 0.05;

export class QualityController {
  tier: Tier;
  scale: number;
  private readonly options: QualityOptions;
  private ema = 0;
  private frames = 0;
  private over = 0;
  private under = 0;
  private slowMs = 0;
  private window: number[] = [];

  constructor(start: Tier, options: QualityOptions = {}) {
    this.tier = start;
    this.scale = TIERS[start].scale[1];
    this.options = options;
  }

  /** Feed one rAF delta in ms while rendering. Returns the decision for the next frame. */
  sample(dtMs: number): { tier: Tier; scale: number; fallback?: 'too-slow' } {
    const t = TIERS[this.tier];
    // rAF cannot see below the vsync interval, so a tier's budget is never tighter than its frame cap.
    const budget = Math.max(t.budget, 1000 / t.fps);
    this.ema = this.frames++ ? this.ema + 0.1 * (dtMs - this.ema) : dtMs;
    if (this.options.pinned) return { tier: this.tier, scale: this.scale };

    let fallback = false;
    if (this.ema > 1.15 * budget) {
      this.under = 0;
      if (++this.over >= 10) this.lower();
    } else if (this.ema < 0.75 * budget) {
      this.over = 0;
      if (++this.under >= 60) {
        this.under = 0;
        this.scale = Math.min(t.scale[1], quantize(this.scale * 1.07));
      }
    } else {
      this.over = 0;
      this.under = 0;
    }

    const floor = this.tier === 0 && this.scale <= TIERS[0].scale[0] + 1e-6;
    this.slowMs = floor && this.ema > 40 ? this.slowMs + dtMs : 0;
    if (this.slowMs >= 2000) fallback = true;

    if (this.options.handheld) {
      // The median frame over the last second, against 33 ms (or the tier's own frame cap).
      this.window.push(dtMs);
      let sum = this.window.reduce((a, b) => a + b, 0);
      while (sum - this.window[0] >= 1000) sum -= this.window.shift() ?? 0;
      if (sum >= 1000) {
        const sorted = [...this.window].sort((a, b) => a - b);
        if (sorted[sorted.length >> 1] > Math.max(33, 1150 / TIERS[this.tier].fps)) fallback = true;
      }
    }

    return fallback && !this.options.force
      ? { tier: this.tier, scale: this.scale, fallback: 'too-slow' }
      : { tier: this.tier, scale: this.scale };
  }

  private lower(): void {
    const min = TIERS[this.tier].scale[0];
    this.over = 0;
    this.frames = 0;
    this.window = [];
    if (this.scale > min + 1e-6) this.scale = Math.max(min, quantize(this.scale * 0.85));
    else if (this.tier > 0) {
      this.tier = (this.tier - 1) as Tier;
      this.scale = TIERS[this.tier].scale[1];
    }
  }
}
