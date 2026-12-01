// Sprout Valley — screenshot scenes behind ?shot=start|plant|harvest|season.
// Each scene plays the real rules forward from a fresh garden: it plants with
// plantSeed, waters with waterBed, and ends days with endDay, then tops up a
// few beds with stageBed so one frame shows crops at every stage. The same
// seed always gives the same frame.
import {
  SCREEN_PLAY, SCREEN_TITLE, plantSeed, stageBed, waterBed,
} from './world.js';

/** Plant a crop in `index` by selecting it and using the real plant action. */
function plant(state, index, cropId) {
  state.selectedSeed = cropId;
  state.tool = 'seed';
  plantSeed(state, index);
}

function water(state, index) {
  state.tool = 'water';
  waterBed(state, index);
}

/** A lively mid-spring garden: crops at seed, sprout, growing and mature. */
function plantScene(state) {
  plant(state, 0, 'tomato'); stageBed(state, 0, 'tomato', 0.04, 1);
  plant(state, 1, 'carrot'); stageBed(state, 1, 'carrot', 0.2, 1);
  plant(state, 2, 'tomato'); stageBed(state, 2, 'tomato', 0.5, 1);
  plant(state, 3, 'carrot'); stageBed(state, 3, 'carrot', 0.8, 0);
  plant(state, 5, 'sunflower'); stageBed(state, 5, 'sunflower', 0.15, 1);
  plant(state, 6, 'tomato'); stageBed(state, 6, 'tomato', 0.6, 1);
  plant(state, 7, 'pumpkin'); stageBed(state, 7, 'pumpkin', 0.35, 0);
  plant(state, 10, 'carrot'); stageBed(state, 10, 'carrot', 0.55, 1);
  plant(state, 11, 'sunflower'); stageBed(state, 11, 'sunflower', 0.85, 1);
  // The gardener has just watered bed 3 (a dry carrot): the can is tilted,
  // drops falling, and the log counts the watering.
  water(state, 3);
  state.tool = 'water';
  state.message = 'Watered the Carrot. It can grow tonight.';
  // Staging planted 9 seeds; restock the shop rows so the inventory reads.
  state.seeds = { tomato: 2, carrot: 2, pumpkin: 1, sunflower: 1 };
  return SCREEN_PLAY;
}

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, state) {
  state.screen = SCREEN_PLAY;
  if (name === 'plant') {
    plantScene(state);
    state.day = 3; // Spring, day 3 — tomatoes and carrots love it.
    state.weather = 'sunny';
    return SCREEN_PLAY;
  }
  if (name === 'harvest') {
    plantScene(state);
    // Grow everything to ripe, then harvest two beds into the basket.
    for (const bed of state.beds) {
      if (bed.crop) { bed.growth = 1; bed.water = 1; }
    }
    state.tool = 'harvest';
    state.harvest = { tomato: 6, carrot: 4, pumpkin: 1, sunflower: 4 };
    state.coins = 87;
    state.xp = 145;
    state.level = 2;
    state.stats = { planted: 9, watered: 12, harvested: 15, earned: 42, sold: 9 };
    state.day = 6;
    state.weather = 'sunny';
    state.message = 'Harvested 3 Tomatoes! Sell them from the harvest basket.';
    return SCREEN_PLAY;
  }
  if (name === 'season') {
    // Autumn, day 9: pumpkins rule, the calendar shows the year nearly done.
    state.day = 29; // Autumn, day 9 of 10
    state.weather = 'cloudy';
    plant(state, 0, 'pumpkin'); stageBed(state, 0, 'pumpkin', 1, 0);
    plant(state, 1, 'pumpkin'); stageBed(state, 1, 'pumpkin', 0.75, 1);
    plant(state, 2, 'carrot'); stageBed(state, 2, 'carrot', 1, 1);
    plant(state, 3, 'tomato'); stageBed(state, 3, 'tomato', 0.5, 0);
    plant(state, 5, 'pumpkin'); stageBed(state, 5, 'pumpkin', 0.4, 1);
    plant(state, 6, 'carrot'); stageBed(state, 6, 'carrot', 0.85, 1);
    plant(state, 7, 'sunflower'); stageBed(state, 7, 'sunflower', 0.6, 0);
    plant(state, 10, 'pumpkin'); stageBed(state, 10, 'pumpkin', 0.2, 1);
    plant(state, 11, 'carrot'); stageBed(state, 11, 'carrot', 1, 1);
    state.harvest = { tomato: 9, carrot: 6, pumpkin: 3, sunflower: 2 };
    state.seeds = { tomato: 2, carrot: 5, pumpkin: 4, sunflower: 1 };
    state.coins = 134;
    state.xp = 260;
    state.level = 3;
    state.stats = { planted: 24, watered: 31, harvested: 38, earned: 118, sold: 22 };
    state.tool = 'water';
    state.message = 'Autumn arrives! Pumpkins love this season — plant them now.';
    return SCREEN_PLAY;
  }
  // start: title over a fresh spring garden with a few sprouts.
  plant(state, 1, 'tomato'); stageBed(state, 1, 'tomato', 0.2, 1);
  plant(state, 6, 'carrot'); stageBed(state, 6, 'carrot', 0.5, 1);
  plant(state, 11, 'sunflower'); stageBed(state, 11, 'sunflower', 0.12, 0);
  state.day = 1;
  state.weather = 'sunny';
  state.tool = 'water';
  state.screen = SCREEN_TITLE;
  return SCREEN_TITLE;
}
