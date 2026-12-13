// main.js — wires the keyboard to the rules and the rules to the canvas.
// One key, one turn. The seed in the address bar (?seed=97) is the mountain;
// [ and ] walk to neighbouring seeds, R restarts the same one.

import { act } from './rules.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { buildWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);

let seed = Number.parseInt(params.get('seed') || '97', 10);
if (!Number.isFinite(seed)) seed = 97;
let state = buildWorld(seed);
const shot = params.get('shot');
if (shot) stageShot(shot, state);

function paint() {
  draw(ctx, state);
  status.textContent = 'Region ' + state.region + ' of 9, health ' + state.player.hp +
    ', quest: ' + state.quest.title + (state.over ? '. ' + state.over.cause : '');
}
paint();

const MOVE_KEYS = {
  ArrowUp: 'north', w: 'north', k: 'north',
  ArrowDown: 'south', s: 'south', j: 'south',
  ArrowLeft: 'west', a: 'west', h: 'west',
  ArrowRight: 'east', d: 'east', l: 'east',
};

addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === '[' || key === ']') {
    seed += key === ']' ? 1 : -1;
    state = buildWorld(seed);
    paint();
    return;
  }
  if (key === 'r' || key === 'R') {
    state = buildWorld(seed);
    paint();
    return;
  }
  if (MOVE_KEYS[key]) {
    event.preventDefault();
    act(state, { type: 'move', dir: MOVE_KEYS[key] });
  } else if (key === 't' || key === 'T') {
    act(state, { type: 'throwAim' });
  } else if (key === 'f' || key === 'F') {
    act(state, { type: 'flash' });
  } else if (key === '.' || key === ' ') {
    event.preventDefault();
    act(state, { type: 'wait' });
  } else {
    return;
  }
  paint();
});
