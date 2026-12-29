export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));

/** How far something that starts at `from` and takes `duration` has come, 0 to 1. */
export const progress = (ms: number, from: number, duration: number) =>
  clamp((ms - from) / duration);

export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => t * t * (3 - 2 * t);

export const between = (from: number, to: number) => from + Math.random() * (to - from);

/** A wait of any length, as between raindrops: mostly short, now and then long. */
export const randomWait = (average: number, longest: number) =>
  Math.min(longest, -Math.log(1 - Math.random()) * average);

/** A random-looking number from 0 to 1 that is always the same for the same input. */
export function hash(a: number, b: number): number {
  let h = Math.imul(a + 7, 374761393) + Math.imul(b + 3, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The numbers 0 to n - 1 in a random order. */
export const shuffled = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ i, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ i }) => i);
