// shots.js — the four screenshot scenes behind ?shot=encounter|clue|return|end.
// Each stages a real game state (same world builder, same rules data) at the
// moment the brief asks to see: an ordinary encounter with its choice, the
// true clue and gear, the changed pass on the way back, and the run's end.

import { makeEnemy, raiseStorm } from './world.js';

function clearAround(region, cx, cy, r = 4) {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x > 0 && y > 0 && x < 35 && y < 19 && region.tiles[y][x] !== '+') {
        region.tiles[y][x] = (x + y) % 5 === 0 ? ',' : '.';
      }
    }
  }
}

export function stageShot(name, state) {
  const p = state.player;
  if (name === 'encounter') {
    // Region 5, wind blowing east: a sleeping marmot at your elbow, two more
    // sleepers downwind. Striking is loud; the panel shows exactly who wakes.
    state.region = 5;
    state.deepest = 5;
    state.gear = new Set(['crampons', 'lantern', 'cloak']);
    const region = state.regions[4];
    region.visited = true;
    region.items = region.items.filter((it) => it.kind !== 'gear');
    clearAround(region, 15, 10, 6);
    region.tiles[9][17] = 'I';
    region.tiles[11][18] = '^';
    p.x = 15; p.y = 10; p.hp = 10; p.warmth = 16; p.pebbles = 3;
    region.enemies = [
      makeEnemy('marmot', 16, 10),
      makeEnemy('goat', 21, 9),
      makeEnemy('marmot', 23, 12),
      makeEnemy('raven', 9, 6),
    ];
    state.wind = 'east';
    state.nextWind = 'north';
    state.windIn = 4;
    state.turns = 87;
    state.noise = { x: p.x, y: p.y, radius: 3, label: 'A ringing strike', until: state.turns + 1 };
    state.log = [
      'Region 5 of 9: Marmot Burrows — heavy strikes, easily baited.',
      'A marmot sentinel sleeps at your elbow. Two more sleep downwind, east.',
      'Strike now and the wind wakes them all. Or throw a pebble west and walk past.',
    ];
  } else if (name === 'clue') {
    state.region = 2;
    state.deepest = 2;
    state.gear = new Set(['crampons']);
    const region = state.regions[1];
    region.visited = true;
    const sign = region.items.find((it) => it.kind === 'sign');
    clearAround(region, sign.x, sign.y, 3);
    region.items = region.items.filter((it) => it.kind !== 'gear');
    p.x = sign.x; p.y = sign.y; p.pebbles = 5;
    state.wind = 'north';
    state.nextWind = 'east';
    state.windIn = 8;
    state.turns = 23;
    state.log = [
      'Region 2 of 9: Goat Steps — a carved sign tells the truth here.',
      'Carved sign, true as stone: "' + state.quest.clue + '"',
      'Found the crampons (c): ice no longer slides you. Region 4 is open.',
    ];
  } else if (name === 'return') {
    state.questDone = true;
    raiseStorm(state);
    state.region = 7;
    state.deepest = 9;
    state.gear = new Set(['crampons', 'lantern', 'cloak', 'rope', 'axe']);
    const region = state.regions[6];
    region.visited = true;
    region.items = region.items.filter((it) => it.kind !== 'gear');
    clearAround(region, 12, 10, 3);
    p.x = 12; p.y = 10; p.hp = 8; p.warmth = 11; p.pebbles = 2;
    state.turns = 214;
    state.log = [
      state.quest.done,
      'Back at the Chasm of Bells, changed by the storm: cracked ice (x), fallen pines, wardens awake.',
      'Storm wind blows west and bells toll on their own. Get back to Pinefoot gate.',
    ];
  } else if (name === 'end') {
    state.questDone = true;
    state.storm = true;
    state.region = 1;
    state.deepest = 9;
    state.gear = new Set(['crampons', 'lantern', 'cloak', 'rope', 'axe']);
    state.turns = 261;
    state.felled = 6;
    p.x = 2; p.y = 10; p.hp = 5; p.warmth = 9;
    state.over = {
      win: true,
      cause: 'You walk out of Pinefoot gate with the quest settled. Behind you the bell rings downhill, and the pass is already forgetting your footprints.',
    };
    state.log = ['The run ends at Pinefoot gate. Death would have ended it anywhere else.'];
  }
  return state;
}
