// random.js — seeded RNG so a day can be replayed and bot-tested exactly.

export function makeRng(seed = 1) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (rng, lo, hi) => lo + rng() * (hi - lo);
export function pickWeighted(rng, items, weightOf) {
  let total = 0;
  for (const it of items) total += Math.max(0, weightOf(it));
  let roll = rng() * total;
  for (const it of items) { roll -= Math.max(0, weightOf(it)); if (roll <= 0) return it; }
  return items[items.length - 1];
}
