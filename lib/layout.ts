import { PROJECTS } from "./portfolio";

/** Gallery geometry + scroll timeline, shared by the 3D scene and the UI. */

export const HALL_W = 7;
export const HALL_H = 4.4;
export const ART_Y = 1.9;
export const SPACING = 7.5;
export const FRONT_Z = 11;

export const N = PROJECTS.length;

/** -1 = left wall, +1 = right wall (alternating) */
export const sideOf = (i: number) => (i % 2 === 0 ? -1 : 1);
export const zOf = (i: number) => 2.5 - i * SPACING;
export const END_Z = zOf(N - 1) - 7;

/**
 * Camera keyframes: [intro] + 2 per artwork (the duplicate makes the camera
 * rest in front of each piece) + [outro at the contact wall].
 */
export const KEY_COUNT = 2 + 3 * N;
export const SEGMENTS = KEY_COUNT - 1;

/**
 * Per artwork: [walk] walk down the hall -> [stand] x2 stop right in front of it.
 * Key index of stand = 2 + 3i and 3 + 3i, so the rest point is 2.5 + 3i.
 */
export const progressForArt = (i: number) => (2.5 + 3 * i) / SEGMENTS;

/** which artwork is "current" for a given scroll progress (-1 = none) */
export function activeFromProgress(p: number): number {
  const k = p * SEGMENTS;
  if (k < 1.3 || k > 3 * N + 0.6) return -1;
  const i = Math.round((k - 2.5) / 3);
  return Math.min(N - 1, Math.max(0, i));
}