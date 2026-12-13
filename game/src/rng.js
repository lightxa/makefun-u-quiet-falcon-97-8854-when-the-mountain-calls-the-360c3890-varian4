// rng.js — one seeded stream for the whole pass. Same seed, same mountain:
// regions, quest, wind schedule and warden placement all draw from here, so a
// run can be shared and replayed by its seed number alone.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
  };
}

// A short spoken name for a seed, so players can say which mountain they mean.
const SEED_WORDS = ['ash', 'bell', 'crow', 'drift', 'ember', 'frost', 'gale', 'hush'];
export function seedName(seed) {
  return SEED_WORDS[Math.abs(seed) % SEED_WORDS.length] + '-' + Math.abs(seed);
}
