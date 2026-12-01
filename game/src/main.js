// Sprout Valley — boot: build the world, wire input, run the frame loop.
// ?seed=N picks the garden's RNG seed; ?shot=start|plant|harvest|season
// stages a deterministic scene for screenshots instead of a fresh game.
// window.__game is the playtest hook: state, screen and the real actions.
import { VIEW } from './config.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { playSound, unlockAudio } from './audio.js';
import {
  SCREEN_PLAY, buySeed, endDay, freshState, harvestBed, jumpTo, plantSeed,
  restart, sellAll, stageBed, useToolOnBed, waterBed,
} from './world.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '1') || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const state = freshState(seed);
let screen = state.screen;
if (shot) {
  screen = stageShot(shot, state);
  state.screen = screen;
}

const view = attachInput(canvas, () => state, {
  unlockAudio,
  onAction: (kind) => playSound(kind, state.muted),
});

// In the plant shot the gardener stands by the bed that was just watered,
// can tilted over it, so the pour is in the frame.
if (shot === 'plant') view.gardenerX = 814;

function frame(now) {
  draw(ctx, state, { ...view, time: now, hoverPlot: view.hoverPlot, gardenerX: view.gardenerX });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// The playtest + screenshot hook: the live state and the game's own actions.
window.__game = {
  state,
  get screen() { return state.screen; },
  plant: (index) => plantSeed(state, index),
  water: (index) => waterBed(state, index),
  harvest: (index) => harvestBed(state, index),
  useTool: (index) => useToolOnBed(state, index),
  endDay: () => endDay(state),
  buy: (cropId) => buySeed(state, cropId),
  sellAll: () => sellAll(state),
  jumpTo: (seasonId, dayIn) => jumpTo(state, seasonId, dayIn),
  stageBed: (index, cropId, growth, water) => stageBed(state, index, cropId, growth, water),
  restart: () => restart(state),
  start: () => { state.screen = SCREEN_PLAY; },
};
