// Sprout Valley — the garden itself: beds, seeds, water, seasons, coins.
// No drawing here, only rules: every action returns true when it did something
// and writes one short line to the message log for the player to see.
import {
  CROPS, CROP_LIST, DAYS_PER_SEASON, GRID, SEASONS, START_COINS, START_SEEDS,
  WEATHERS, XP_HARVEST, XP_PER_LEVEL, XP_PLANT, XP_WATER, LEVEL_BONUS_COINS,
} from './config.js';
import { makeRng, pick } from './random.js';

export const TOOL_WATER = 'water';
export const TOOL_SEED = 'seed';
export const TOOL_HARVEST = 'harvest';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

/** How fast `crop` grows in `seasonId`: 1 loved, 0.6 tolerated, 0 frozen. */
export function growthFactor(crop, seasonId) {
  if (seasonId === 'winter') return 0;
  return crop.best.includes(seasonId) ? 1 : 0.6;
}

/** Stage 0..5 from a bed's growth 0..1. */
export function stageOf(bed) {
  if (!bed.crop) return 0;
  if (bed.growth >= 1) return 5;
  if (bed.growth >= 0.7) return 4;
  if (bed.growth >= 0.35) return 3;
  if (bed.growth >= 0.08) return 2;
  return 1;
}

function freshBeds() {
  const beds = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    beds.push({ crop: null, growth: 0, water: 0, justWatered: 0 });
  }
  return beds;
}

export function freshState(seed) {
  return {
    seed,
    screen: SCREEN_TITLE,
    day: 1, // 1..40 across the year
    coins: START_COINS,
    xp: 0,
    level: 1,
    seeds: { ...START_SEEDS },
    harvest: { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0 },
    beds: freshBeds(),
    weather: 'sunny',
    tool: TOOL_WATER,
    selectedSeed: 'tomato',
    muted: false,
    message: 'Welcome to Sprout Valley! Pick a seed, plant it, water it.',
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    yearDone: false,
    seasonBest: 0, // best coins earned in the current season
    rngCalls: 0,
  };
}

export function seasonIndexOf(state) {
  return Math.floor((state.day - 1) / DAYS_PER_SEASON) % 4;
}

export function seasonOf(state) {
  return SEASONS[seasonIndexOf(state)];
}

export function dayInSeason(state) {
  return ((state.day - 1) % DAYS_PER_SEASON) + 1;
}

export function isWinter(state) {
  return seasonOf(state).id === 'winter';
}

function say(state, text) {
  state.message = text;
}

function addXp(state, amount) {
  state.xp += amount;
  const level = Math.floor(state.xp / XP_PER_LEVEL) + 1;
  if (level > state.level) {
    state.level = level;
    state.coins += LEVEL_BONUS_COINS;
    say(state, `Level ${level}! The village grants you ${LEVEL_BONUS_COINS} coins.`);
  }
}

function rollWeather(state) {
  const rng = makeRng(state.seed * 1000 + state.day * 7 + 3);
  state.weather = pick(rng, WEATHERS);
  state.rngCalls += 1;
  if (state.weather === 'rainy') {
    for (const bed of state.beds) bed.water = 1;
  }
}

/** Plant the selected seed in bed `index`. */
export function plantSeed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (bed.crop) { say(state, 'That bed is already planted.'); return false; }
  const cropId = state.selectedSeed;
  if ((state.seeds[cropId] ?? 0) <= 0) {
    say(state, `No ${CROPS[cropId].name} seeds left — buy more in the seed shop.`);
    return false;
  }
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.growth = 0;
  bed.water = 0;
  state.stats.planted += 1;
  addXp(state, XP_PLANT);
  const factor = growthFactor(CROPS[cropId], seasonOf(state).id);
  say(state, factor === 0
    ? `${CROPS[cropId].name} planted — but winter frost stops growth.`
    : factor < 1
      ? `${CROPS[cropId].name} planted. It grows slowly out of season.`
      : `${CROPS[cropId].name} planted — perfect season, it will grow fast!`);
  return true;
}

/** Water bed `index` with the watering can. */
export function waterBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (!bed.crop) { say(state, 'Nothing to water — plant a seed first.'); return false; }
  if (bed.water >= 1) { say(state, 'That bed is already soaked.'); return false; }
  bed.water = 1;
  bed.justWatered = 1;
  state.stats.watered += 1;
  addXp(state, XP_WATER);
  say(state, `Watered the ${CROPS[bed.crop].name}. It can grow tonight.`);
  return true;
}

/** Harvest bed `index` when its crop is ready. */
export function harvestBed(state, index) {
  const bed = state.beds[index];
  if (!bed) return false;
  if (!bed.crop) { say(state, 'That bed is empty.'); return false; }
  if (bed.growth < 1) { say(state, `The ${CROPS[bed.crop].name} is not ripe yet.`); return false; }
  const crop = CROPS[bed.crop];
  state.harvest[bed.crop] += crop.yield;
  state.stats.harvested += crop.yield;
  addXp(state, XP_HARVEST);
  say(state, `Harvested ${crop.yield} ${crop.name}${crop.yield > 1 ? 's' : ''}! Sell them from the harvest basket.`);
  bed.crop = null;
  bed.growth = 0;
  bed.water = 0;
  return true;
}

/** Use the current tool on bed `index` (what a click does). */
export function useToolOnBed(state, index) {
  if (state.tool === TOOL_WATER) return waterBed(state, index);
  if (state.tool === TOOL_SEED) return plantSeed(state, index);
  return harvestBed(state, index);
}

/** Buy one seed of `cropId` from the shop. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (state.coins < crop.seedPrice) {
    say(state, `Not enough coins for a ${crop.name} seed (${crop.seedPrice}c). Sell some harvest!`);
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] += 1;
  state.selectedSeed = cropId;
  state.tool = TOOL_SEED;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

/** Sell every harvested crop for coins. */
export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const crop of CROP_LIST) {
    const n = state.harvest[crop.id] ?? 0;
    if (n > 0) {
      total += n * crop.sellPrice;
      count += n;
      state.harvest[crop.id] = 0;
    }
  }
  if (count === 0) { say(state, 'Nothing to sell — harvest something first.'); return false; }
  state.coins += total;
  state.stats.earned += total;
  state.stats.sold += count;
  state.seasonBest = Math.max(state.seasonBest, state.stats.earned);
  addXp(state, count * 2);
  say(state, `Sold ${count} crops for ${total} coins!`);
  return true;
}

/** Sell one unit of a single harvested crop. */
export function sellOne(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop || (state.harvest[cropId] ?? 0) <= 0) return false;
  state.harvest[cropId] -= 1;
  state.coins += crop.sellPrice;
  state.stats.earned += crop.sellPrice;
  state.stats.sold += 1;
  say(state, `Sold 1 ${crop.name} for ${crop.sellPrice} coins.`);
  return true;
}

/** End the day: crops grow on watered beds, water dries, next day rolls in. */
export function endDay(state) {
  const season = seasonOf(state);
  for (const bed of state.beds) {
    bed.justWatered = 0;
    if (!bed.crop || bed.growth >= 1) continue;
    const crop = CROPS[bed.crop];
    const factor = growthFactor(crop, season.id);
    // A watered bed grows at full pace; a dry one crawls at a third.
    const pace = bed.water > 0 ? 1 : 0.33;
    bed.growth = Math.min(1, bed.growth + (pace * factor) / crop.days);
    bed.water = Math.max(0, bed.water - 0.5);
  }
  state.day += 1;
  if (state.day > DAYS_PER_SEASON * 4) {
    state.yearDone = true;
    state.screen = SCREEN_SUMMARY;
    say(state, 'A full year in the valley! Here is how your garden did.');
    return true;
  }
  const next = seasonOf(state);
  if (next.id !== season.id) {
    state.seasonBest = 0;
    say(state, `${next.name} arrives! New season, new favourites — check the calendar.`);
  } else if (state.weather === 'rainy') {
    say(state, `Day ${state.day} — rain watered every bed for free!`);
  } else {
    say(state, `Day ${state.day} — the garden grew overnight. Water what is thirsty!`);
  }
  rollWeather(state);
  return true;
}

/** Restart from scratch, keeping the same seed. */
export function restart(state) {
  const keep = state.seed;
  const fresh = freshState(keep);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
  state.screen = SCREEN_PLAY;
  say(state, 'A fresh garden! Plant, water, harvest, sell.');
}

/** Jump straight to a season/day (playtest + screenshot staging helper). */
export function jumpTo(state, seasonId, dayIn) {
  const idx = SEASONS.findIndex((s) => s.id === seasonId);
  if (idx < 0) return false;
  state.day = idx * DAYS_PER_SEASON + Math.max(1, Math.min(DAYS_PER_SEASON, dayIn));
  rollWeather(state);
  return true;
}

/**
 * Stage one bed exactly (used by ?shot= scenes): plant `cropId` at `growth`
 * with `water`, through the same fields a real game would fill. Returns false
 * for a bad index or crop.
 */
export function stageBed(state, index, cropId, growth, water) {
  const bed = state.beds[index];
  if (!bed || !CROPS[cropId]) return false;
  bed.crop = cropId;
  bed.growth = Math.max(0, Math.min(1, growth));
  bed.water = water ? 1 : 0;
  return true;
}
