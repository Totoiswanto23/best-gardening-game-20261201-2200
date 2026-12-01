// Sprout Valley — static tuning: canvas size, garden grid, crops, seasons.
// One place for every number the world and the renderer share, so a balance
// tweak never means hunting through draw code.
export const VIEW = { width: 1280, height: 720 };

export const GRID = {
  cols: 5,
  rows: 3,
  x: 232,
  y: 84,
  plotW: 156,
  plotH: 148,
  gapX: 12,
  gapY: 14,
};

// A season lasts this many days; a year is the four seasons back to back.
export const DAYS_PER_SEASON = 10;
export const SEASONS = [
  { id: 'spring', name: 'Spring', sky: ['#bfe8ff', '#e8f7d8'], grass: '#7cc46a', leaf: '#5da24e' },
  { id: 'summer', name: 'Summer', sky: ['#8fd4ff', '#fff3b0'], grass: '#69b455', leaf: '#3f8f3a' },
  { id: 'autumn', name: 'Autumn', sky: ['#ffd9a0', '#ffeecf'], grass: '#a8a05c', leaf: '#c77b2d' },
  { id: 'winter', name: 'Winter', sky: ['#cfd8e6', '#f2f5fa'], grass: '#cdd6c2', leaf: '#8a9a8a' },
];
export const SEASON_NAMES = SEASONS.map((s) => s.name);

// Growth stages: 0 empty, 1 seed, 2 sprout, 3 growing, 4 mature, 5 ready.
export const STAGE_NAMES = ['', 'Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];

// Every crop: what a seed costs, what one fruit sells for, how many fruits a
// bed gives, how many watered days it needs, and which seasons it loves.
// best = full speed, anything else (except winter) = slow, winter = asleep.
export const CROPS = {
  tomato: {
    id: 'tomato', name: 'Tomato', seedPrice: 5, sellPrice: 4, yield: 3, days: 3,
    best: ['spring', 'summer'], soil: '#6b4a2f', leaf: '#3e7d32', fruit: '#e53935',
  },
  carrot: {
    id: 'carrot', name: 'Carrot', seedPrice: 3, sellPrice: 3, yield: 2, days: 2,
    best: ['spring', 'autumn'], soil: '#6b4a2f', leaf: '#558b2f', fruit: '#fb8c00',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', seedPrice: 8, sellPrice: 10, yield: 1, days: 4,
    best: ['autumn'], soil: '#6b4a2f', leaf: '#2e7d32', fruit: '#ef6c00',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', seedPrice: 4, sellPrice: 5, yield: 2, days: 2,
    best: ['summer'], soil: '#6b4a2f', leaf: '#33691e', fruit: '#fdd835',
  },
};
export const CROP_LIST = [CROPS.tomato, CROPS.carrot, CROPS.pumpkin, CROPS.sunflower];

export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, pumpkin: 1, sunflower: 2 };

export const XP_PLANT = 5;
export const XP_WATER = 2;
export const XP_HARVEST = 10;
export const XP_PER_LEVEL = 100;
export const LEVEL_BONUS_COINS = 20;

export const WEATHERS = ['sunny', 'cloudy', 'rainy'];
