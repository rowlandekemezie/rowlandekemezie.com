// The world palette (DESIGN.md 2.3): read the --world-* tokens from the world element,
// convert them to linear light, and ease between themes over --dur-theme.
import { easeSettle } from './math';

/** Token names, in uniform order: uVoid … uKey. */
export const PALETTE_TOKENS = [
  'void',
  'haze',
  'floor',
  'steel',
  'metal',
  'bronze',
  'glass',
  'emissive',
  'emissive-core',
  'field',
  'key',
] as const;

/** Uniform names matching PALETTE_TOKENS. */
export const PALETTE_UNIFORMS = ['uVoid', 'uHaze', 'uFloor', 'uSteel', 'uMetal', 'uBronze', 'uGlass', 'uEmit', 'uEmitCore', 'uField', 'uKey'];

// Index of the three scalars after the 11 colours.
export const EXPOSURE = 33;
export const KEY_GAIN = 34;
/** Vignette strength: the white cyc takes half of 5.5's vignette, so its corners stay white. */
export const VIGNETTE = 35;
/** Emitter strength on the white cyc, relative to the dark studio. */
const LIGHT_EMIT = 0.45;

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

function parseColor(value: string): [number, number, number] {
  const v = value.trim();
  if (v[0] === '#') {
    const hex = v.length < 6 ? v.slice(1, 4).replace(/./g, '$&$&') : v.slice(1, 7);
    const n = parseInt(hex, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const m = v.match(/[\d.]+/g) ?? [];
  return [Number(m[0] ?? 0) / 255, Number(m[1] ?? 0) / 255, Number(m[2] ?? 0) / 255];
}

/** Inverse of the luminance ACES curve in shader.ts, for y below its asymptote. */
function untone(y: number): number {
  const v = Math.min(y, 0.98);
  const a = 2.43 * v - 2.51;
  const b = 0.59 * v - 0.03;
  return (-b - Math.sqrt(b * b - 0.56 * a * v)) / (2 * a);
}

/**
 * The tokens as a flat array: 11 linear RGB colours, then exposure, key gain and vignette. The backdrop
 * colours (void, haze, field) are display colours: they are pre-scaled through the inverse tone
 * curve so the studio reads as exactly its token at the centre of the frame, matching the poster.
 */
export function readPalette(world: HTMLElement): Float32Array {
  const css = getComputedStyle(world);
  const out = new Float32Array(36);
  const exposure = Number.parseFloat(css.getPropertyValue('--world-exposure')) || 1;
  const light = document.documentElement.dataset.theme === 'light';
  PALETTE_TOKENS.forEach((name, i) => {
    const rgb = parseColor(css.getPropertyValue(`--world-${name}`)).map(linear);
    // On the white cyc the emitters are tuned for the black studio: at full strength the tone
    // curve rolls them off toward white and the umber reads as pastel peach.
    let k = light && name.startsWith('emissive') ? LIGHT_EMIT : 1;
    if (name === 'void' || name === 'haze' || name === 'field') {
      const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
      k = lum > 0 ? untone(lum) / lum / exposure : 1;
    }
    out.set([rgb[0] * k, rgb[1] * k, rgb[2] * k], i * 3);
  });
  out[EXPOSURE] = exposure;
  out[KEY_GAIN] = light ? 3.0 : 2.2;
  out[VIGNETTE] = light ? 0.5 : 1;
  return out;
}

/** Eases the live palette toward the latest tokens. */
export class PaletteEase {
  current: Float32Array;
  private from: Float32Array;
  private to: Float32Array;
  private start = 0;
  private duration = 400;

  constructor(initial: Float32Array) {
    this.current = initial.slice();
    this.from = initial.slice();
    this.to = initial;
  }

  /** Start easing toward `next` at time `now` (ms). */
  retarget(next: Float32Array, now: number, durationMs: number): void {
    this.from = this.current.slice();
    this.to = next;
    this.start = now;
    this.duration = Math.max(durationMs, 1);
  }

  /** Advance to `now`; returns true while the palette is still moving. */
  step(now: number): boolean {
    const t = Math.min((now - this.start) / this.duration, 1);
    const e = easeSettle(t);
    for (let i = 0; i < this.to.length; i++) this.current[i] = this.from[i] + (this.to[i] - this.from[i]) * e;
    return t < 1;
  }
}

/** --dur-theme in milliseconds (accepts ms or s). */
export function themeDuration(world: HTMLElement): number {
  const v = getComputedStyle(world).getPropertyValue('--dur-theme').trim();
  const n = Number.parseFloat(v);
  if (!Number.isFinite(n)) return 400;
  return v.endsWith('ms') ? n : n * 1000;
}
