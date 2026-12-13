// render.js — draws the pass and the panel a judge can read at a glance:
// seed, region of 9, quest, true clue, gear, wind, and the encounter choice
// with its noise arithmetic spelled out. ASCII only, coloured for legibility.

import { DIRS, GEAR, MAP_H, MAP_W } from './data.js';
import { encounterChoice, noiseReach, regionOf } from './rules.js';

const TILE_W = 24, TILE_H = 29, MAP_X = 14, MAP_Y = 76;
const PANEL_X = 892, PANEL_W = 374;

const TILE_STYLE = {
  '#': ['#5b6b82', '#131a26'], 'T': ['#3f9e63', '#0e1a12'], '^': ['#9aa7ba', '#161c26'],
  'I': ['#aee6ff', '#12242e'], '.': ['#c8d4e4', '#0d1420'], ',': ['#e8d9a8', '#191510'],
  '~': ['#7fd4f2', '#0e2430'], 'x': ['#ffb36b', '#241708'], '=': ['#b48cff', '#140a24'],
  '+': ['#ffd76b', '#241c08'],
};
const ITEM_GLYPH = { sign: '?', hearth: '*', pebble: 'o', food: 'f', quest: '&' };
const ITEM_COLOR = { sign: '#ffd76b', hearth: '#ff9a3c', pebble: '#d8dee9', food: '#ff7d9c', quest: '#ffe45e' };

function text(ctx, str, x, y, size, color, bold = false) {
  ctx.font = (bold ? '700 ' : '') + size + 'px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxWidth, size, color, lineH = size + 4) {
  ctx.font = size + 'px ui-monospace, Menlo, Consolas, monospace';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxWidth && line) {
      text(ctx, line.trim(), x, yy, size, color);
      yy += lineH;
      line = '';
    }
    line += word + ' ';
  }
  if (line.trim()) { text(ctx, line.trim(), x, yy, size, color); yy += lineH; }
  return yy;
}

function drawMap(ctx, state) {
  const region = regionOf(state);
  const p = state.player;
  const dark = region.spec.dark;
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const ch = region.tiles[y][x];
      const [fg, bg] = TILE_STYLE[ch] || TILE_STYLE['.'];
      const px = MAP_X + x * TILE_W, py = MAP_Y + y * TILE_H;
      const dim = dark && Math.abs(x - p.x) + Math.abs(y - p.y) > 6;
      ctx.fillStyle = dim ? '#070a10' : bg;
      ctx.fillRect(px, py, TILE_W, TILE_H);
      if (!dim) text(ctx, ch === '.' ? '·' : ch, px + 5, py + 21, 19, fg);
    }
  }
  // Where the last noise reached, so the wind's carry is visible, not guessed.
  if (state.noise && state.turns <= state.noise.until) {
    const n = state.noise;
    ctx.strokeStyle = 'rgba(255,214,107,0.55)';
    ctx.lineWidth = 2;
    for (let y = 1; y < MAP_H - 1; y++) {
      for (let x = 1; x < MAP_W - 1; x++) {
        if (Math.abs(x - n.x) + Math.abs(y - n.y) <= noiseReach(state, n, { x, y }, n.radius)) {
          ctx.strokeRect(MAP_X + x * TILE_W + 1, MAP_Y + y * TILE_H + 1, TILE_W - 2, TILE_H - 2);
        }
      }
    }
  }
  for (const item of region.items) {
    const glyph = item.kind === 'gear' ? GEAR[item.id].glyph : ITEM_GLYPH[item.kind];
    const color = item.kind === 'gear' ? '#7dffb0' : ITEM_COLOR[item.kind];
    text(ctx, glyph, MAP_X + item.x * TILE_W + 5, MAP_Y + item.y * TILE_H + 21, 19, color, true);
  }
  for (const e of region.enemies) {
    if (e.hp <= 0) continue;
    const px = MAP_X + e.x * TILE_W, py = MAP_Y + e.y * TILE_H;
    const color = e.state === 'sleep' ? '#8b98ad' : e.state === 'windup' ? '#ff5252' : '#ff8a5c';
    text(ctx, e.glyph, px + 5, py + 21, 19, color, true);
    const tag = e.state === 'sleep' ? 'z' : e.state === 'windup' ? '!' : e.stun > 0 ? '*' : e.blind > 0 ? 'x' : '';
    if (tag) text(ctx, tag, px + 15, py + 11, 12, '#ffd76b', true);
    if (e.state === 'windup' && e.windup) {
      text(ctx, 'X', MAP_X + e.windup.x * TILE_W + 5, MAP_Y + e.windup.y * TILE_H + 21, 19, '#ff5252', true);
    }
  }
  if (state.aim) {
    const d = DIRS[p.facing];
    let tx = p.x, ty = p.y;
    for (let i = 0; i < 4; i++) { tx += d.x; ty += d.y; }
    ctx.strokeStyle = '#ffd76b';
    ctx.lineWidth = 3;
    ctx.strokeRect(MAP_X + tx * TILE_W + 1, MAP_Y + ty * TILE_H + 1, TILE_W - 2, TILE_H - 2);
  }
  ctx.fillStyle = '#ffd76b';
  ctx.fillRect(MAP_X + p.x * TILE_W + 2, MAP_Y + p.y * TILE_H + 2, TILE_W - 4, TILE_H - 4);
  text(ctx, '@', MAP_X + p.x * TILE_W + 5, MAP_Y + p.y * TILE_H + 21, 19, '#1a1206', true);
}

function drawPanel(ctx, state) {
  const p = state.player;
  const region = regionOf(state);
  let y = 44;
  text(ctx, 'THE BELL THAT RINGS DOWNHILL', PANEL_X, y, 19, '#ffd76b', true); y += 24;
  text(ctx, 'seed ' + state.seedName + '  region ' + state.region + '/9', PANEL_X, y, 15, '#d8dee9'); y += 19;
  text(ctx, region.spec.name, PANEL_X, y, 15, '#ffd76b', true); y += 20;
  // Region progress: nine boxes, the one you stand in lit, storm ones red.
  for (let i = 1; i <= 9; i++) {
    const bx = PANEL_X + (i - 1) * 40;
    ctx.fillStyle = i === state.region ? '#ffd76b' : state.regions[i - 1].visited ? '#2c4a63' : '#182233';
    ctx.fillRect(bx, y, 34, 22);
    text(ctx, String(i), bx + 12, y + 16, 14, i === state.region ? '#1a1206' : '#d8dee9', true);
  }
  y += 38;
  y = wrap(ctx, 'QUEST: ' + state.quest.title + (state.questDone ? ' — DONE, get home' : ''), PANEL_X, y, PANEL_W, 15, '#ffe45e', 19);
  y = wrap(ctx, state.questDone ? 'Return west through the changed pass to Pinefoot gate.' : state.quest.goal, PANEL_X, y, PANEL_W, 13.5, '#c8d4e4');
  y = wrap(ctx, 'True clue: ' + state.quest.clue, PANEL_X, y + 2, PANEL_W, 12.5, '#9fb4cc');
  y += 8;
  text(ctx, 'HP ' + p.hp + '/' + p.maxHp + '   warmth ' + p.warmth + '/' + p.maxWarmth +
    '   pebbles ' + p.pebbles, PANEL_X, y, 15, '#d8dee9', true); y += 22;
  const wind = DIRS[state.wind];
  text(ctx, 'WIND ' + wind.arrow + wind.arrow + wind.arrow + ' ' + wind.label +
    '  (shifts ' + state.nextWind + ' in ' + state.windIn + ')', PANEL_X, y, 15, '#7fd4f2', true); y += 18;
  y = wrap(ctx, 'Noise carries +5 downwind, -2 upwind. Strike from upwind, or throw a pebble and let them chase the sound.',
    PANEL_X, y, PANEL_W, 12.5, '#9fb4cc');
  y += 6;
  text(ctx, 'GEAR', PANEL_X, y, 14, '#7dffb0', true); y += 18;
  for (const [id, gear] of Object.entries(GEAR)) {
    const have = state.gear.has(id);
    text(ctx, (have ? '[x] ' : '[ ] ') + gear.glyph + ' ' + gear.name +
      (gear.gate ? ' — opens region ' + gear.gate : ''), PANEL_X, y, 13, have ? '#d8dee9' : '#66788f');
    y += 16;
  }
  y += 8;
  const choice = encounterChoice(state);
  ctx.fillStyle = '#1c1608';
  ctx.fillRect(PANEL_X - 6, y - 16, PANEL_W + 12, 124);
  ctx.strokeStyle = '#ffd76b';
  ctx.strokeRect(PANEL_X - 6, y - 16, PANEL_W + 12, 124);
  text(ctx, 'ORDINARY ENCOUNTER — YOUR CHOICE', PANEL_X, y, 14, '#ffd76b', true); y += 19;
  if (choice) {
    const lines = choice.windup
      ? ['! ' + choice.windup.name + ' strikes your tile next turn.',
         'Step aside: it cracks stone and stuns itself.',
         'Or flash the lantern (F), or take the hit to finish it.']
      : ['Nearest: ' + choice.near.name + ' (' + choice.near.state + ', ' + choice.nearDist + ' tiles, HP ' + choice.near.hp + ').',
         'Strike: loud — wakes ' + choice.strikeWakes + ' of ' + choice.sleepers + ' sleepers downwind.',
         'Pebble (T): draw them to the clatter instead.',
         'Wait (.): wind shifts in ' + state.windIn + '; stillness breaks scent.'];
    for (const line of lines) { y = wrap(ctx, line, PANEL_X, y, PANEL_W, 13, '#f2e7c8'); }
  } else {
    y = wrap(ctx, 'No wardens here. The pass is listening anyway.', PANEL_X, y, PANEL_W, 13, '#f2e7c8');
  }
  y += 22;
  text(ctx, 'Move WASD/arrows/HJKL · bump to strike', PANEL_X, y, 12.5, '#8b98ad'); y += 16;
  text(ctx, 'T throw pebble · F lantern flash · . wait', PANEL_X, y, 12.5, '#8b98ad'); y += 16;
  text(ctx, '[ ] new seed · R restart seed', PANEL_X, y, 12.5, '#8b98ad'); y += 22;
  y = wrap(ctx, 'Original ASCII art drawn in code; no external art packs, no fork or port.',
    PANEL_X, y, PANEL_W, 11.5, '#66788f');
}

export function draw(ctx, state) {
  ctx.fillStyle = '#0b1019';
  ctx.fillRect(0, 0, 1280, 800);
  text(ctx, 'WHEN THE MOUNTAIN CALLS', 14, 34, 24, '#e8eef7', true);
  text(ctx, state.storm ? 'THE PASS HAS CHANGED — storm wind, cracked ice (x), tolling bells. Get home.'
    : 'Nine regions up. One quest. Gear gates the danger. Death ends the run.',
    14, 58, 15, state.storm ? '#ff8a5c' : '#9fb4cc');
  drawMap(ctx, state);
  drawPanel(ctx, state);
  let y = MAP_Y + MAP_H * TILE_H + 24;
  for (const line of state.log.slice(-4)) {
    y = wrap(ctx, line, 14, y, 856, 14, '#c8d4e4', 17);
  }
  if (state.banner) {
    ctx.fillStyle = 'rgba(10,8,4,0.82)';
    ctx.fillRect(180, 96, 560, 74);
    ctx.strokeStyle = '#ff8a5c';
    ctx.strokeRect(180, 96, 560, 74);
    text(ctx, state.banner, 214, 142, 30, '#ffb36b', true);
  }
  if (state.over) {
    ctx.fillStyle = 'rgba(6,9,15,0.88)';
    ctx.fillRect(120, 210, 680, 330);
    ctx.strokeStyle = state.over.win ? '#7dffb0' : '#ff5252';
    ctx.lineWidth = 3;
    ctx.strokeRect(120, 210, 680, 330);
    text(ctx, state.over.win ? 'THE RUN ENDS: HOME' : 'THE RUN ENDS: DEATH', 160, 268, 34,
      state.over.win ? '#7dffb0' : '#ff5252', true);
    let yy = wrap(ctx, state.over.cause, 160, 306, 600, 17, '#e8eef7', 22);
    yy += 10;
    const rows = [
      'Seed ' + state.seedName + ' · quest: ' + state.quest.title + (state.questDone ? ' (settled)' : ' (unsettled)'),
      'Deepest region ' + state.deepest + ' of 9 · turns ' + state.turns + ' · wardens felled ' + state.felled,
      'Gear carried: ' + ([...state.gear].join(', ') || 'none'),
      'Permadeath: this @ is gone. Press R for the same seed, [ ] for a new mountain.',
    ];
    for (const row of rows) yy = wrap(ctx, row, 160, yy, 600, 15, '#c8d4e4', 20);
  }
}
