// data.js — the pass on paper: nine regions, the gear that gates them, the
// three quests a seed can set, and the wardens who hold the ordinary ground.

export const MAP_W = 36;
export const MAP_H = 20;

// Gear is found before the danger it answers. `gate` names the region whose
// entrance refuses you without it; `use` is the decision it adds in a fight.
export const GEAR = {
  crampons: { glyph: 'c', name: 'crampons', gate: 4, use: 'ice no longer slides you' },
  lantern: { glyph: 'L', name: 'storm lantern', gate: 6, use: 'F: flash blinds wardens beside you' },
  cloak: { glyph: 'C', name: 'heavy cloak', gate: 0, use: 'warmth drains half as fast, noise -1' },
  rope: { glyph: 'r', name: 'bell rope', gate: 7, use: 'cross the chasm tiles' },
  axe: { glyph: 'a', name: 'ice axe', gate: 0, use: 'strikes hit for 3, crack ice pillars' },
};
// Where each piece waits: always at least one region before its gate.
export const GEAR_HOME = { crampons: 2, lantern: 4, cloak: 5, rope: 6, axe: 6 };

export const REGIONS = [
  { name: 'Pinefoot', note: 'the village gate, and the way home', trees: 26, rocks: 6, ice: 0, dark: false },
  { name: 'Goat Steps', note: 'a carved sign tells the truth here', trees: 14, rocks: 16, ice: 0, dark: false },
  { name: 'Salt Hollow', note: 'wardens sleep where the salt is', trees: 10, rocks: 12, ice: 6, dark: false },
  { name: 'The Icefall', note: 'crampons or a long slide down', trees: 4, rocks: 10, ice: 70, dark: false },
  { name: 'Marmot Burrows', note: 'heavy strikes, easily baited', trees: 6, rocks: 22, ice: 10, dark: false },
  { name: 'The Lantern Dark', note: 'no lantern, no way through', trees: 0, rocks: 30, ice: 0, dark: true },
  { name: 'Chasm of Bells', note: 'rope across, bells below, wind decides who hears', trees: 2, rocks: 18, ice: 24, dark: false },
  { name: 'White Stairs', note: 'the last climb, in the open wind', trees: 0, rocks: 14, ice: 8, dark: false },
  { name: 'Summit Shrine', note: 'the quest waits, then the way back', trees: 2, rocks: 12, ice: 30, dark: false },
];

// Exactly one quest per seed. The clue is carved in region 2 and never lies.
export const QUESTS = [
  {
    id: 'relic', title: 'Recover the Sun Bell',
    goal: 'Take the Sun Bell (&) from the Summit Shrine, then carry it home.',
    clue: 'The Sun Bell hangs in region 9. It rings at every step home: wardens will hear you coming.',
    done: 'The Sun Bell is yours. It rings downhill with every step.',
  },
  {
    id: 'curse', title: 'Break the Hush Curse',
    goal: 'Strike the curse stone (&) in region 9 three times, then get home.',
    clue: 'The curse stone stands in region 9. Three honest strikes break it; each one is loud.',
    done: 'The curse stone splits. The pass exhales, and the storm answers.',
  },
  {
    id: 'beast', title: 'Drive Out the Summit Ram',
    goal: 'Drive the Summit Ram (R) from region 9, then get home alive.',
    clue: 'The Summit Ram holds region 9. Bait its charge into stone; do not trade blows.',
    done: 'The Ram bounds away into the white. The shrine is quiet, for now.',
  },
];

// Ordinary wardens. `heavy` is the telegraphed strike you can bait into rock.
export const WARDENS = {
  goat: { glyph: 'g', name: 'goat warden', hp: 3, dmg: 1, heavy: 2, speed: 1, hears: 1.0 },
  marmot: { glyph: 'm', name: 'marmot sentinel', hp: 5, dmg: 1, heavy: 3, speed: 1, hears: 0.8 },
  raven: { glyph: 'v', name: 'bell raven', hp: 2, dmg: 1, heavy: 1, speed: 2, hears: 1.3 },
  ram: { glyph: 'R', name: 'Summit Ram', hp: 12, dmg: 2, heavy: 4, speed: 1, hears: 1.0 },
};

export const DIRS = {
  north: { x: 0, y: -1, arrow: '^', label: 'NORTH' },
  east: { x: 1, y: 0, arrow: '>', label: 'EAST' },
  south: { x: 0, y: 1, arrow: 'v', label: 'SOUTH' },
  west: { x: -1, y: 0, arrow: '<', label: 'WEST' },
};
export const DIR_NAMES = Object.keys(DIRS);
