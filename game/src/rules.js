// rules.js — one keyboard turn at a time. The heart of the game: every loud
// act makes noise, the wind carries it further downwind than up, and wardens
// telegraph a heavy strike you can bait into stone. An ordinary encounter is
// a choice between striking, throwing a pebble, waiting out the wind, or
// stepping aside and letting the heavy blow crack the mountain instead.

import { DIRS, DIR_NAMES, GEAR, MAP_H, MAP_W } from './data.js';
import { isSolid, raiseStorm } from './world.js';

export const regionOf = (state) => state.regions[state.region - 1];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function log(state, line) {
  state.log.push(line);
  if (state.log.length > 6) state.log.shift();
}

export function noiseReach(state, from, to, radius) {
  const wind = DIRS[state.wind];
  const dx = to.x - from.x, dy = to.y - from.y;
  const along = dx * wind.x + dy * wind.y;
  const carry = along > 0 ? (state.storm ? 7 : 5) : along < 0 ? -2 : 0;
  return Math.max(0, radius + carry);
}

// Sound wakes sleepers and pulls hunters to where it came from. Downwind
// wardens hear a strike from across the region; upwind ones may miss it.
export function makeNoise(state, x, y, radius, label) {
  const cloak = state.gear.has('cloak') ? 1 : 0;
  const r = Math.max(0, radius - cloak);
  state.noise = { x, y, radius: r, label, until: state.turns + 1 };
  let woke = 0;
  for (const e of regionOf(state).enemies) {
    if (e.hp <= 0) continue;
    const reach = noiseReach(state, { x, y }, e, r) * e.hears;
    if (dist(e, { x, y }) <= reach) {
      if (e.state === 'sleep') woke++;
      if (e.state !== 'windup') e.state = 'hunt';
      e.lastKnown = { x, y };
    }
  }
  if (woke) log(state, label + ' — the wind carries it ' + state.wind + ': ' + woke + ' warden(s) wake.');
  return woke;
}

function enemyAt(state, x, y) {
  return regionOf(state).enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
}

function die(state, cause) {
  state.over = { win: false, cause };
  log(state, cause);
}

function finishQuest(state) {
  state.questDone = true;
  log(state, state.quest.done);
  raiseStorm(state);
  log(state, 'Storm wind, cracked ice, bells tolling: get back to Pinefoot and out the west gate.');
}

function hurtEnemy(state, e, dmg) {
  e.hp -= dmg;
  if (e.kind === 'ram' && e.hp <= 3 && e.hp > 0 && !state.questDone) {
    e.hp = 0;
    log(state, 'The Summit Ram breaks and bounds into the white.');
    finishQuest(state);
    return;
  }
  if (e.hp <= 0) {
    state.felled++;
    log(state, 'The ' + e.name + ' is felled. The pass is quieter, briefly.');
    if (e.kind === 'ram' && !state.questDone) finishQuest(state);
  } else {
    e.state = 'hunt';
    e.lastKnown = { x: state.player.x, y: state.player.y };
  }
}

function gateFor(state, target) {
  for (const [id, gear] of Object.entries(GEAR)) {
    if (gear.gate === target && !state.gear.has(id)) return gear;
  }
  return null;
}

function enterRegion(state, target, x) {
  const gate = gateFor(state, target);
  if (gate) {
    log(state, 'No way on without the ' + gate.name + '. It waits somewhere behind you; the sign in region 2 told the truth.');
    return false;
  }
  state.region = target;
  state.deepest = Math.max(state.deepest, target);
  state.player.x = x;
  state.player.y = 10;
  const region = regionOf(state);
  if (!region.visited) {
    region.visited = true;
    log(state, 'Region ' + target + ' of 9: ' + region.spec.name + ' — ' + region.spec.note + '.');
  } else {
    log(state, 'Back in ' + region.spec.name + (state.storm ? ', changed by the storm.' : '.'));
  }
  return true;
}

function pickup(state) {
  const region = regionOf(state);
  const p = state.player;
  const idx = region.items.findIndex((it) => it.x === p.x && it.y === p.y);
  if (idx === -1) return;
  const item = region.items[idx];
  if (item.kind === 'gear') {
    state.gear.add(item.id);
    region.items.splice(idx, 1);
    log(state, 'Found the ' + GEAR[item.id].name + ' (' + GEAR[item.id].glyph + '): ' + GEAR[item.id].use + '.');
  } else if (item.kind === 'pebble') {
    p.pebbles += 2;
    region.items.splice(idx, 1);
    log(state, 'Pocketed 2 throwing pebbles (T, then a direction).');
  } else if (item.kind === 'food') {
    p.hp = Math.min(p.maxHp, p.hp + 4);
    region.items.splice(idx, 1);
    log(state, 'A salt cake: +4 health.');
  } else if (item.kind === 'sign') {
    log(state, 'Carved sign, true as stone: "' + state.quest.clue + '"');
  } else if (item.kind === 'hearth') {
    p.warmth = p.maxWarmth;
    log(state, 'A shepherd hearth. Warmth restored.');
  } else if (item.kind === 'quest' && state.quest.id === 'relic' && !state.questDone) {
    region.items.splice(idx, 1);
    finishQuest(state);
  }
}

function slide(state, dir) {
  const p = state.player;
  const region = regionOf(state);
  if (state.gear.has('crampons')) return;
  let slid = false;
  while (region.tiles[p.y][p.x] === '~' || region.tiles[p.y][p.x] === 'x') {
    const nx = p.x + dir.x, ny = p.y + dir.y;
    if (isSolid(region.tiles[ny][nx]) || enemyAt(state, nx, ny)) break;
    p.x = nx; p.y = ny; slid = true;
  }
  if (slid) {
    log(state, 'Ice takes your feet — crampons would have held.');
    makeNoise(state, p.x, p.y, 2, 'Skidding ice');
  }
}

export function act(state, action) {
  if (state.over) return;
  const p = state.player;
  const region = regionOf(state);
  state.banner = null;

  if (action.type === 'throwAim') {
    if (p.pebbles <= 0) { log(state, 'No pebbles left.'); return; }
    state.aim = !state.aim;
    log(state, state.aim ? 'Aim a pebble: press a direction. It lands 4 tiles away and makes its noise there.' : 'Pebble lowered.');
    return;
  }
  if (action.type === 'flash') {
    if (!state.gear.has('lantern')) { log(state, 'No lantern to flash.'); return; }
    if (state.flashIn > 0) { log(state, 'The lantern needs ' + state.flashIn + ' turns to recover.'); return; }
    state.flashIn = 6;
    let blinded = 0;
    for (const e of region.enemies) {
      if (e.hp > 0 && dist(e, p) <= 2) { e.blind = 2; e.state = 'hunt'; blinded++; }
    }
    log(state, 'Lantern flash: ' + blinded + ' warden(s) blinded for 2 turns. Quiet, but now they know where you are.');
    spendTurn(state);
    return;
  }

  if (action.type === 'wait') {
    p.still++;
    log(state, p.still >= 2
      ? 'You hold still and let the wind take your scent. Hunters lose the trail.'
      : 'You wait, listening. Wind shifts to ' + state.nextWind + ' in ' + state.windIn + ' turns.');
    spendTurn(state);
    return;
  }

  if (action.type !== 'move') return;
  const dir = DIRS[action.dir];
  p.facing = action.dir;

  if (state.aim) {
    state.aim = false;
    p.pebbles--;
    let tx = p.x, ty = p.y;
    for (let i = 0; i < 4; i++) {
      const nx = tx + dir.x, ny = ty + dir.y;
      if (nx < 1 || ny < 1 || nx >= MAP_W - 1 || ny >= MAP_H - 1 || isSolid(region.tiles[ny][nx])) break;
      tx = nx; ty = ny;
    }
    log(state, 'A pebble clatters away ' + action.dir + '. Whatever hears it will go and look.');
    makeNoise(state, tx, ty, 4, 'Pebble clatter');
    p.still = 0;
    spendTurn(state);
    return;
  }

  const nx = p.x + dir.x, ny = p.y + dir.y;
  const tile = region.tiles[ny]?.[nx];
  if (tile === undefined) return;

  const foe = enemyAt(state, nx, ny);
  if (foe) {
    const dmg = state.gear.has('axe') ? 3 : 2;
    log(state, 'You strike the ' + foe.name + ' for ' + dmg + (foe.state === 'sleep' ? ' in its sleep' : '') + '.');
    hurtEnemy(state, foe, dmg);
    makeNoise(state, p.x, p.y, 3, 'A ringing strike');
    p.still = 0;
    spendTurn(state);
    return;
  }

  const questItem = region.items.find((it) => it.kind === 'quest' && it.x === nx && it.y === ny);
  if (questItem && state.quest.id === 'curse' && !state.questDone) {
    questItem.strikes++;
    log(state, 'You strike the curse stone (' + questItem.strikes + ' of 3). The sound rolls downhill.');
    makeNoise(state, nx, ny, 5, 'The curse stone rings');
    if (questItem.strikes >= 3) {
      region.items.splice(region.items.indexOf(questItem), 1);
      finishQuest(state);
    }
    p.still = 0;
    spendTurn(state);
    return;
  }

  if (tile === '+') {
    if (nx === 0 && state.region === 1) {
      if (state.questDone) {
        state.over = { win: true, cause: 'You walk out of Pinefoot gate with the quest settled. The bell rings downhill behind you.' };
      } else {
        log(state, 'The gate home. The quest is not settled; the mountain is still calling.');
      }
      return;
    }
    const target = nx === 0 ? state.region - 1 : state.region + 1;
    if (target > 9) { log(state, 'The shrine wall. The only way is back down.'); return; }
    if (enterRegion(state, target, nx === 0 ? MAP_W - 2 : 1)) {
      p.still = 0;
      spendTurn(state);
    }
    return;
  }

  if (isSolid(tile)) {
    log(state, tile === 'I' ? 'An ice pillar. Bait a heavy strike into it and it may crack open.'
      : tile === 'T' ? 'A pine, heavy with snow.' : 'Mountain. No way through.');
    return;
  }
  if (tile === '=' && !state.gear.has('rope')) {
    log(state, 'The chasm, bells far below. The bell rope (region 6) crosses it.');
    return;
  }

  p.x = nx; p.y = ny; p.still = 0;
  if (tile === 'x') {
    log(state, 'Cracked ice sings underfoot.');
    makeNoise(state, nx, ny, 2, 'Cracking ice');
  }
  slide(state, dir);
  pickup(state);
  if (state.questDone && state.quest.id === 'relic') {
    makeNoise(state, p.x, p.y, 1, 'The Sun Bell rings');
  }
  spendTurn(state);
}

function spendTurn(state) {
  if (state.over) return;
  state.turns++;
  const p = state.player;
  if (state.flashIn > 0) state.flashIn--;

  // Wind schedule: announced ahead, so waiting for a shift is a real plan.
  if (--state.windIn <= 0) {
    state.wind = state.nextWind;
    state.nextWind = state.rng.pick(DIR_NAMES.filter((d) => d !== state.wind));
    state.windIn = state.rng.int(9, 13);
    log(state, 'The wind shifts: now blowing ' + state.wind + '. Noise will carry that way.');
  }
  // Storm bells toll on their own and wake the region.
  if (state.storm && state.turns % 15 === 0) {
    log(state, 'Somewhere below, a bell tolls by itself.');
    makeNoise(state, p.x, p.y, 6, 'The tolling bell');
  }
  // Cold above the burrows; the cloak halves it, hearths undo it.
  if (state.region >= 5 && (!state.gear.has('cloak') || state.turns % 2 === 0)) {
    p.warmth--;
    if (p.warmth === 5) log(state, 'Your hands are going numb. Find a hearth or hurry.');
    if (p.warmth <= 0) { die(state, 'The cold takes you in ' + regionOf(state).spec.name + '. Death ends the run.'); return; }
  }
  enemyTurn(state);
  if (p.hp <= 0 && !state.over) die(state, 'You fall in ' + regionOf(state).spec.name + '. Death ends the run; the pass keeps your gear.');
}

function enemyTurn(state) {
  const p = state.player;
  const region = regionOf(state);
  for (const e of region.enemies) {
    if (e.hp <= 0 || state.over) continue;
    if (e.blind > 0) { e.blind--; continue; }
    if (e.stun > 0) { e.stun--; continue; }
    if (e.state === 'sleep') {
      if (dist(e, p) <= 2) { e.state = 'hunt'; e.lastKnown = { x: p.x, y: p.y }; log(state, 'The ' + e.name + ' wakes at your nearness.'); }
      continue;
    }
    if (e.state === 'windup' && e.windup) {
      const t = e.windup;
      e.windup = null;
      e.state = 'hunt';
      if (p.x === t.x && p.y === t.y) {
        p.hp -= e.heavy;
        log(state, 'The ' + e.name + ' lands its heavy strike for ' + e.heavy + '.');
      } else if (region.tiles[t.y][t.x] === 'I' || region.tiles[t.y][t.x] === '^') {
        const wasIce = region.tiles[t.y][t.x] === 'I';
        region.tiles[t.y][t.x] = '.';
        e.stun = 2;
        log(state, 'Baited! The heavy strike cracks the ' + (wasIce ? 'ice pillar' : 'rock') + ' and stuns the ' + e.name + ' for 2 turns.');
        if (wasIce) region.items.push({ kind: 'food', x: t.x, y: t.y });
        makeNoise(state, t.x, t.y, 4, 'Cracking stone');
      } else {
        log(state, 'The heavy strike whistles past into empty snow.');
        e.stun = 1;
      }
      continue;
    }
    if (dist(e, p) === 1) {
      e.state = 'windup';
      e.windup = { x: p.x, y: p.y };
      log(state, 'The ' + e.name + ' rears up (!): heavy strike on your tile next turn. Step aside, or bait it into stone.');
      continue;
    }
    if (p.still >= 2 && dist(e, p) > 3) { e.state = 'sleep'; e.lastKnown = null; continue; }
    const target = dist(e, p) <= 7 ? p : e.lastKnown;
    if (!target) { e.state = 'sleep'; continue; }
    for (let step = 0; step < e.speed; step++) {
      const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: e.x + dx, y: e.y + dy }))
        .filter((c) => c.x > 0 && c.y > 0 && c.x < MAP_W - 1 && c.y < MAP_H - 1)
        .filter((c) => !isSolid(region.tiles[c.y][c.x]))
        .filter((c) => region.tiles[c.y][c.x] !== '=' || e.kind === 'raven')
        .filter((c) => !(c.x === p.x && c.y === p.y) && !enemyAt(state, c.x, c.y))
        .sort((a, b) => dist(a, target) - dist(b, target));
      if (options.length && dist(options[0], target) < dist(e, target)) {
        e.x = options[0].x; e.y = options[0].y;
      }
    }
    if (e.x === e.lastKnown?.x && e.y === e.lastKnown?.y && dist(e, p) > 4) {
      e.state = 'sleep';
      e.lastKnown = null;
    }
  }
}

// The encounter panel: what an ordinary fight offers right now, with the
// noise arithmetic shown, so the choice is legible at a glance.
export function encounterChoice(state) {
  const p = state.player;
  const foes = regionOf(state).enemies.filter((e) => e.hp > 0);
  if (!foes.length) return null;
  const near = foes.slice().sort((a, b) => dist(a, p) - dist(b, p))[0];
  const sleepers = foes.filter((e) => e.state === 'sleep');
  const strikeWakes = sleepers.filter(
    (e) => dist(e, p) <= noiseReach(state, p, e, 3) * e.hears,
  ).length;
  const windup = foes.find((e) => e.state === 'windup');
  return { near, nearDist: dist(near, p), sleepers: sleepers.length, strikeWakes, windup };
}
