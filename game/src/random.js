// A seeded random source, so one seed always builds the same room. Mulberry32:
// a few integer ops, no dependencies, good enough for a painted scene.

export function createRandom(seed) {
  let s = seed >>> 0;

  /** A float in [0, 1). */
  function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let v = s;
    v = Math.imul(v ^ (v >>> 15), v | 1);
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
  }

  /** An integer in [min, max). */
  function nextInt(min, max) {
    return min + Math.floor(next() * (max - min));
  }

  return { next, nextInt };
}
