// Sprout Valley — mouse + keyboard: translate clicks and keys into the
// world's actions. Hit-testing reuses the renderer's own rectangles, so a
// button is clickable exactly where it is drawn.
import { CROP_LIST } from './config.js';
import { plotAtPoint, uiRects } from './render.js';
import {
  SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, TOOL_HARVEST,
  TOOL_SEED, TOOL_WATER, buySeed, endDay, restart, sellAll, sellOne,
  useToolOnBed,
} from './world.js';

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/**
 * Wire the canvas to the game. `hooks` is what input needs from main:
 * onAction(kind) for sounds, setScreen / getState, and the view (mouse).
 */
export function attachInput(canvas, getState, hooks) {
  const ui = uiRects();
  const view = { mouseX: 640, mouseY: 400, hoverPlot: -1, gardenerX: 640 };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function startIfTitle(state) {
    if (state.screen === SCREEN_TITLE) {
      state.screen = SCREEN_PLAY;
      return true;
    }
    return false;
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    view.mouseX = p.x;
    view.mouseY = p.y;
    view.hoverPlot = plotAtPoint(p.x, p.y);
    view.gardenerX = Math.max(280, Math.min(1020, p.x));
  });

  canvas.addEventListener('click', (event) => {
    const state = getState();
    hooks.unlockAudio();
    const p = canvasPoint(event);
    if (startIfTitle(state)) return;
    if (state.screen === SCREEN_SUMMARY) { restart(state); return; }
    if (state.screen !== SCREEN_PLAY) return;

    // Seed shop rows: click selects, the + corner buys one.
    for (const r of ui.seeds) {
      if (!inside(r, p.x, p.y)) continue;
      if (p.x > r.x + r.w - 36) {
        if (buySeed(state, r.id)) hooks.onAction('sell');
        else hooks.onAction('error');
      } else {
        state.selectedSeed = r.id;
        state.tool = TOOL_SEED;
        state.message = `${CROP_LIST.find((c) => c.id === r.id).name} selected — click a bed to plant it.`;
      }
      return;
    }
    // Harvest rows: click sells one of that crop.
    for (const r of ui.harvest) {
      if (!inside(r, p.x, p.y)) continue;
      if (sellOne(state, r.id)) hooks.onAction('sell');
      else hooks.onAction('error');
      return;
    }
    if (inside(ui.sellAll, p.x, p.y)) {
      if (sellAll(state)) hooks.onAction('sell');
      else hooks.onAction('error');
      return;
    }
    for (const r of ui.tools) {
      if (inside(r, p.x, p.y)) {
        state.tool = r.id;
        state.message = r.id === TOOL_WATER
          ? 'Watering can ready — click a planted bed.'
          : r.id === TOOL_SEED
            ? 'Planting — pick a seed, then click an empty bed.'
            : 'Harvest basket ready — click a ripe crop.';
        return;
      }
    }
    if (inside(ui.endDay, p.x, p.y)) {
      endDay(state);
      hooks.onAction('day');
      return;
    }
    if (inside(ui.mute, p.x, p.y)) {
      state.muted = !state.muted;
      return;
    }
    // Otherwise: use the current tool on the bed under the click.
    const plot = plotAtPoint(p.x, p.y);
    if (plot >= 0) {
      const before = state.message;
      const did = useToolOnBed(state, plot);
      if (did) hooks.onAction(state.tool === TOOL_WATER ? 'water' : state.tool === TOOL_SEED ? 'plant' : 'harvest');
      else if (state.message === before) hooks.onAction('error');
      else hooks.onAction('error');
    }
  });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    hooks.unlockAudio();
    if (event.repeat) return;
    const key = event.code;
    if (state.screen === SCREEN_TITLE && (key === 'Space' || key === 'Enter')) {
      state.screen = SCREEN_PLAY;
      event.preventDefault();
      return;
    }
    if (state.screen === SCREEN_SUMMARY && key === 'KeyR') {
      restart(state);
      return;
    }
    if (key === 'KeyP' && (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSED)) {
      state.screen = state.screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
      return;
    }
    if (state.screen !== SCREEN_PLAY) return;
    if (key === 'KeyW') state.tool = TOOL_WATER;
    else if (key === 'KeyH') state.tool = TOOL_HARVEST;
    else if (key === 'KeyE') { endDay(state); hooks.onAction('day'); }
    else if (key === 'KeyS') { if (sellAll(state)) hooks.onAction('sell'); else hooks.onAction('error'); }
    else if (key === 'KeyM') state.muted = !state.muted;
    else if (key === 'KeyB') { if (buySeed(state, state.selectedSeed)) hooks.onAction('sell'); else hooks.onAction('error'); }
    else if (key.startsWith('Digit')) {
      const n = Number(key.slice(5));
      const crop = CROP_LIST[n - 1];
      if (crop) {
        state.selectedSeed = crop.id;
        state.tool = TOOL_SEED;
        state.message = `${crop.name} selected — click a bed to plant it.`;
      }
    }
  });

  return view;
}
