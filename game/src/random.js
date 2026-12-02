// A tiny seeded random number generator (mulberry32), so a screenshot seed
// always grows the same garden and a play session can be replayed.

/** Build a generator from any integer seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    /** Next float in [0, 1). */
    next() {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** Next integer in [min, max]. */
    int(min, max) {
      return min + Math.floor(this.next() * (max - min + 1));
    },
    /** Pick one item from an array. */
    pick(items) {
      return items[Math.floor(this.next() * items.length)];
    },
  };
}
