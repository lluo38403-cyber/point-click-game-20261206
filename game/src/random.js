// A tiny seeded random source, so the painted texture is the same on every run.
// Screenshots must be reproducible: the grain, the plank lines and the speckles all come
// from here, never from Math.random, and the seed is fixed for the whole game.

/** mulberry32: small, fast, and deterministic for a given seed. */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The one seed the game paints with. Change it and the whole attic re-grains. */
export const PAINT_SEED = 20261206;

/** Pick a value in [min, max) from a seeded source. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one entry of an array from a seeded source. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
