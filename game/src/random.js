// A small seeded random source, so the painted texture is identical on every run.
//
// Screenshots have to be reproducible: the floor grain, the wall speckles and the
// plank joints all come from here, never from Math.random. One fixed seed for the
// whole game — change it and the entire attic re-grains.

/**
 * splitmix32: a tiny deterministic generator. Feed it a seed, get back a function
 * that returns a fresh number in [0, 1) on every call, always in the same order.
 */
export function makeRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x9e3779b9) >>> 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    z = (z ^ (z >>> 15)) >>> 0;
    return z / 4294967296;
  };
}

/** The one seed the game paints with. */
export const PAINT_SEED = 20261207;

/** A value in [min, max) drawn from a seeded source. */
export function between(rng, min, max) {
  return min + rng() * (max - min);
}

/** A whole number in [min, max] drawn from a seeded source. */
export function whole(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One entry of a list, chosen from a seeded source. */
export function oneOf(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** A shuffled copy of a list, drawn from a seeded source (Fisher–Yates). */
export function shuffled(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
