// Shared types for the gateway renderer (DESIGN.md 5.2). Types only: boot.ts imports
// this file with `import type`, so nothing here may produce runtime code.

export type RealmId = 'writing' | 'projects' | 'about' | 'contact';
export type HitId = RealmId | 'portal';
/** A realm page that shows the world in a column or band (DESIGN-2.md F1). */
export type RealmView = 'writing' | 'projects';
/** A rect in CSS px: x, y, width, height. */
export type Rect = readonly [number, number, number, number];
export type PortalState = 'poster' | 'loading' | 'live' | 'static';
export type PortalPhase = 'outside' | 'crossing' | 'hub';
export type Tier = 0 | 1 | 2; // 0 Workbench, 1 Eevee, 2 Cycles
export type FallbackReason =
  | 'no-webgl2'
  | 'reduced-motion'
  | 'forced-colors'
  | 'save-data'
  | 'slow-network'
  | 'low-memory'
  | 'still'
  | 'software-renderer'
  | 'compile-failed'
  | 'too-slow'
  | 'context-lost';
export type Vec3 = readonly [number, number, number];
export interface Camera {
  pos: Vec3;
  target: Vec3;
  shift: readonly [number, number];
}
export interface SceneLayout {
  mode: 'landscape' | 'portrait';
  spread: number;
  aspect: number;
}
