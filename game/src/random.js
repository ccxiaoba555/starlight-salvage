// A small seeded random generator (mulberry32), so a screenshot seed replays the
// same sky, and a live game can roll a fresh one. Nothing here touches Math.random
// once a generator is made: the world is reproducible from its seed.

export function createRandom(seed) {
  let state = seed >>> 0;
  return {
    next() {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
    angle() {
      return this.next() * Math.PI * 2;
    },
  };
}

/** A fresh seed from the clock, for a live game. */
export function freshSeed() {
  return Math.floor(Math.random() * 4294967296);
}
