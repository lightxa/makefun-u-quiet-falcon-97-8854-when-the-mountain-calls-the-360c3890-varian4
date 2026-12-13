// world.js — builds the seeded pass: nine connected regions in a line up the
// mountain, gear placed before its gate, one quest at the summit, and the
// storm version of every region waiting for the walk home.

import { GEAR_HOME, MAP_H, MAP_W, QUESTS, REGIONS, WARDENS } from './data.js';
import { makeRng, seedName } from './rng.js';

const SOLID = new Set(['#', 'T', '^', 'I']);
export const isSolid = (ch) => SOLID.has(ch);

function blankRegion(rng, spec) {
  const tiles = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      const edge = x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1;
      row.push(edge ? '#' : '.');
    }
    tiles.push(row);
  }
  // The pass itself: a trodden path wandering across the middle rows.
  let py = 10;
  for (let x = 1; x < MAP_W - 1; x++) {
    tiles[py][x] = ',';
    if (rng.chance(0.35)) py = Math.max(6, Math.min(13, py + rng.pick([-1, 1])));
    tiles[py][x] = ',';
  }
  const scatter = (ch, count) => {
    for (let n = 0; n < count; n++) {
      const x = rng.int(1, MAP_W - 2), y = rng.int(1, MAP_H - 2);
      if (tiles[y][x] === '.') tiles[y][x] = ch;
    }
  };
  scatter('~', spec.ice);
  scatter('T', spec.trees);
  scatter('^', spec.rocks);
  if (spec.ice > 20) scatter('I', 7); // ice pillars: bait a heavy strike into one
  tiles[10][0] = '+';
  tiles[10][MAP_W - 1] = '+';
  return tiles;
}

function reachable(tiles) {
  const seen = new Set(['1,10']);
  const queue = [[1, 10]];
  while (queue.length) {
    const [x, y] = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, key = nx + ',' + ny;
      if (nx < 1 || ny < 1 || nx >= MAP_W - 1 || ny >= MAP_H - 1 || seen.has(key)) continue;
      if (isSolid(tiles[ny][nx]) || tiles[ny][nx] === '=') continue;
      seen.add(key);
      queue.push([nx, ny]);
    }
  }
  return seen;
}

function freeSpot(rng, region, taken, minX = 3, maxX = MAP_W - 4) {
  for (let tries = 0; tries < 200; tries++) {
    const x = rng.int(minX, maxX), y = rng.int(2, MAP_H - 3);
    const key = x + ',' + y;
    if (!region.reach.has(key) || taken.has(key)) continue;
    if (region.tiles[y][x] === '~') continue;
    taken.add(key);
    return { x, y };
  }
  return { x: 5, y: 10 };
}

const WARDEN_PLAN = [
  [], ['goat'], ['marmot', 'goat'], ['goat', 'raven'], ['marmot', 'marmot', 'goat'],
  ['raven', 'marmot'], ['goat', 'raven', 'marmot'], ['marmot', 'goat'], ['goat'],
];

export function makeEnemy(kind, x, y, awake = false) {
  const base = WARDENS[kind];
  return {
    kind, glyph: base.glyph, name: base.name, x, y,
    hp: base.hp, maxHp: base.hp, dmg: base.dmg, heavy: base.heavy,
    speed: base.speed, hears: base.hears,
    state: awake ? 'hunt' : 'sleep', stun: 0, blind: 0, windup: null, lastKnown: null,
  };
}

export function buildWorld(seed) {
  const rng = makeRng(seed * 2654435761);
  const quest = QUESTS[Math.abs(seed) % QUESTS.length];
  const regions = REGIONS.map((spec, i) => {
    const tiles = blankRegion(rng, spec);
    if (i === 6) { // Wind Shelf: a chasm band only the bell rope crosses
      for (let y = 1; y < MAP_H - 1; y++) { tiles[y][17] = '='; tiles[y][18] = '='; }
      tiles[10][17] = '='; tiles[10][18] = '=';
    }
    const region = { index: i + 1, spec, tiles, items: [], enemies: [], visited: false };
    region.reach = reachable(tiles);
    const taken = new Set(['1,10', (MAP_W - 2) + ',10']);
    for (const kind of WARDEN_PLAN[i]) {
      const spot = freeSpot(rng, region, taken, 12);
      region.enemies.push(makeEnemy(kind, spot.x, spot.y));
    }
    if (i === 1) region.items.push({ kind: 'sign', ...freeSpot(rng, region, taken, 4, 12) });
    if (i === 0 || i === 4 || i === 7) {
      region.items.push({ kind: 'hearth', ...freeSpot(rng, region, taken, 3, 10) });
    }
    region.items.push({ kind: 'pebble', ...freeSpot(rng, region, taken) });
    if (i % 2 === 1) region.items.push({ kind: 'food', ...freeSpot(rng, region, taken) });
    region.taken = taken;
    return region;
  });
  for (const [gearId, home] of Object.entries(GEAR_HOME)) {
    const region = regions[home - 1];
    region.items.push({ kind: 'gear', id: gearId, ...freeSpot(rng, region, region.taken, 6, 26) });
  }
  const summit = regions[8];
  summit.items.push({ kind: 'quest', x: 29, y: 10, strikes: 0 });
  for (const [dx, dy] of [[-2, -2], [0, -2], [2, -2], [-2, 2], [0, 2], [2, 2]]) {
    summit.tiles[10 + dy][29 + dx] = '^';
  }
  if (quest.id === 'beast') summit.enemies.push(makeEnemy('ram', 26, 10));
  regions[0].visited = true;

  return {
    seed, seedName: seedName(seed), rng, quest, regions,
    region: 1,
    player: { x: 2, y: 10, hp: 12, maxHp: 12, warmth: 20, maxWarmth: 20, pebbles: 3, facing: 'east', still: 0 },
    gear: new Set(), turns: 0, felled: 0, deepest: 1,
    wind: 'east', nextWind: 'north', windIn: 9,
    noise: null, aim: false, flashIn: 0,
    questDone: false, storm: false, over: null,
    log: ['The mountain called. Region 1 of 9: Pinefoot.'],
    banner: null,
  };
}

// The way back is not the way up: storm wind, cracked ice, fallen pines,
// fresh wardens awake in every region, and bells that toll on their own.
export function raiseStorm(state) {
  state.storm = true;
  state.wind = 'west';
  state.nextWind = 'south';
  state.windIn = 7;
  state.banner = 'THE PASS HAS CHANGED';
  for (const region of state.regions) {
    const rng = state.rng;
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        if (region.tiles[y][x] === '~' && rng.chance(0.3)) region.tiles[y][x] = 'x';
        if (region.tiles[y][x] === ',' && rng.chance(0.08)) region.tiles[y][x] = 'T';
      }
    }
    region.tiles[10][1] = ','; region.tiles[10][MAP_W - 2] = ',';
    const spot = freeSpot(rng, region, new Set(), 14, 30);
    region.enemies.push(makeEnemy(rng.pick(['goat', 'marmot', 'raven']), spot.x, spot.y, true));
    for (const e of region.enemies) if (e.state === 'sleep') e.state = 'hunt';
  }
}
