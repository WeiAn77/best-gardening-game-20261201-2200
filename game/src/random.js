// Sunpetal Acres — a small seeded random source (game/src/random.js).
// Screenshots and the game itself share this: the same seed always grows the
// same garden, so a staged screenshot is a real game, not a mock-up.

/** Mulberry32: a tiny deterministic generator from one 32-bit seed. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry of `items` with the generator's next roll. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** An integer in [min, max] inclusive, from the generator. */
export function intBetween(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** A weighted pick from [{ value, weight }] entries. */
export function weighted(rng, entries) {
  let total = 0;
  for (const e of entries) total += e.weight;
  let roll = rng() * total;
  for (const e of entries) {
    roll -= e.weight;
    if (roll <= 0) return e.value;
  }
  return entries[entries.length - 1].value;
}

/** Shuffle a copy of `items` in place order, from the generator. */
export function shuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
