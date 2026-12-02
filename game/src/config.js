// Sunpetal Acres — tuning, crops, seasons and tools (game/src/config.js).
// Every number the garden runs on lives here so the rest of the game reads
// like rules, not magic constants. All art is drawn in code; there are no
// image or audio assets and no network request anywhere in the game.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The garden grid: 6 beds across, 4 down. Plots are addressed [row][col].
export const COLS = 6;
export const ROWS = 4;
export const GARDEN = { x: 28, y: 92, w: 844, h: 616 };
export const PANEL = { x: 896, y: 92, w: 356, h: 624 };
export const TOPBAR = { x: 0, y: 0, w: 1280, h: 76 };
export const BOTTOMBAR = { x: 0, y: 724, w: 1280, h: 76 };

// One in-game day lasts this long in real seconds before the sun sets on its
// own; the player can always end the day early with Enter or the Sleep button.
export const DAY_SECONDS = 150;
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASONS.length; // 28: the Harvest Festival ends day 28.

// Water: a plot is "watered" while its moisture is above this line.
export const WATERED_LINE = 25;
export const WATER_PER_CAN = 45;
export const MOISTURE_MAX = 100;
export const DRY_SUNNY = 20;
export const DRY_CLOUDY = 10;
export const RAIN_WATER = 30;

// Growth: a crop advances one stage per GROWTH_PER_DAY of progress when
// watered; its favourite season doubles the pace, winter halves everything.
export const GROWTH_PER_DAY = 0.55;
export const FAVOURITE_SEASON_BOOST = 2;
export const WINTER_SLOWDOWN = 0.5;

// A crop: seed price, days of growth per stage, sell price, yield per harvest,
// favourite season, and the palette its drawing uses at every stage.
export const CROPS = {
  sunflower: {
    name: 'Sunflower', seed: 4, sell: 18, yieldMin: 2, yieldMax: 3,
    stages: 4, favourite: 'Summer',
    leaf: '#3f9e3a', stem: '#2f7d2b', bloom: '#ffc93c', core: '#6b4423',
    blurb: 'Tall, sunny, and quick to pay off.',
  },
  tomato: {
    name: 'Tomato', seed: 6, sell: 26, yieldMin: 2, yieldMax: 3,
    stages: 4, favourite: 'Summer',
    leaf: '#2e8b3a', stem: '#2f7d2b', bloom: '#e23b2e', core: '#c22a1e',
    blurb: 'Vines heavy with red fruit.',
  },
  carrot: {
    name: 'Carrot', seed: 3, sell: 14, yieldMin: 3, yieldMax: 4,
    stages: 4, favourite: 'Spring',
    leaf: '#4caf50', stem: '#2f7d2b', bloom: '#ff8c42', core: '#e56b1f',
    blurb: 'Pulls fast; loves a cool spring.',
  },
  pumpkin: {
    name: 'Pumpkin', seed: 8, sell: 42, yieldMin: 1, yieldMax: 2,
    stages: 4, favourite: 'Autumn',
    leaf: '#3a7d33', stem: '#2f7d2b', bloom: '#ff7b1c', core: '#d95f00',
    blurb: 'Slow, heavy, worth the wait.',
  },
  strawberry: {
    name: 'Strawberry', seed: 7, sell: 30, yieldMin: 2, yieldMax: 3,
    stages: 4, favourite: 'Spring',
    leaf: '#2f9e44', stem: '#2f7d2b', bloom: '#ff4d6d', core: '#d81b60',
    blurb: 'Sweet berries on low bushes.',
  },
  corn: {
    name: 'Corn', seed: 6, sell: 36, yieldMin: 2, yieldMax: 2,
    stages: 4, favourite: 'Summer',
    leaf: '#5aa843', stem: '#3e8e2f', bloom: '#ffd94d', core: '#e8b400',
    blurb: 'Tall stalks, golden ears.',
  },
};
export const CROP_ORDER = ['sunflower', 'tomato', 'carrot', 'pumpkin', 'strawberry', 'corn'];

// Tools, in panel order. Keys 1-6 pick seeds, Q/W/E/R/T pick tools.
export const TOOLS = {
  hoe: { name: 'Hoe', key: 'q', blurb: 'Till grass, clear weeds' },
  seeds: { name: 'Seeds', key: 'w', blurb: 'Plant the chosen seed' },
  can: { name: 'Watering Can', key: 'e', blurb: 'Water a bed' },
  harvest: { name: 'Harvest Basket', key: 'r', blurb: 'Pick ripe crops' },
  spray: { name: 'Bug Spray', key: 't', blurb: 'Chase aphids away' },
};
export const TOOL_ORDER = ['hoe', 'seeds', 'can', 'harvest', 'spray'];

// Weather rolled each morning. Rain waters every bed; sun dries them.
export const WEATHER = {
  sunny: { name: 'Sunny', dry: DRY_SUNNY, chance: 0.55 },
  cloudy: { name: 'Cloudy', dry: DRY_CLOUDY, chance: 0.25 },
  rain: { name: 'Rainy', dry: 0, chance: 0.2 },
};

// The palette each season paints the garden, sky and soil with.
export const SEASON_STYLE = {
  Spring: { sky: '#aee3f5', sky2: '#dff5e1', grass: '#7cc24f', grass2: '#5da53c', soil: '#6b4a2f', soilWet: '#4e3421', leaf: '#69b34c' },
  Summer: { sky: '#8fd0f0', sky2: '#fff3c4', grass: '#8fbf3f', grass2: '#6da32e', soil: '#7a5233', soilWet: '#54371e', leaf: '#7fb53a' },
  Autumn: { sky: '#f2c98f', sky2: '#f7e3c0', grass: '#c99a4a', grass2: '#a87c33', soil: '#6e4a2c', soilWet: '#4c3018', leaf: '#d08a2d' },
  Winter: { sky: '#cfdff0', sky2: '#eef4fb', grass: '#dfe9e4', grass2: '#c3d4c8', soil: '#5d4a38', soilWet: '#41301f', leaf: '#9db8a4' },
};

// Quests the garden hands out: three at a time, each paying coins and XP.
export const QUEST_POOL = [
  { kind: 'plant', crop: null, count: 6, coins: 12, xp: 8, text: 'Plant 6 seeds of any kind' },
  { kind: 'plant', crop: 'sunflower', count: 3, coins: 14, xp: 8, text: 'Plant 3 sunflowers' },
  { kind: 'plant', crop: 'tomato', count: 3, coins: 16, xp: 8, text: 'Plant 3 tomatoes' },
  { kind: 'harvest', crop: null, count: 5, coins: 20, xp: 12, text: 'Harvest 5 crops' },
  { kind: 'harvest', crop: 'carrot', count: 4, coins: 18, xp: 10, text: 'Harvest 4 carrots' },
  { kind: 'harvest', crop: 'pumpkin', count: 2, coins: 24, xp: 12, text: 'Harvest 2 pumpkins' },
  { kind: 'water', crop: null, count: 10, coins: 12, xp: 8, text: 'Water 10 beds' },
  { kind: 'earn', crop: null, count: 100, coins: 15, xp: 10, text: 'Earn 100 coins from harvests' },
  { kind: 'spray', crop: null, count: 3, coins: 16, xp: 10, text: 'Clear 3 aphid pests' },
];

// Experience: planting, watering, harvesting and pest-clearing all pay XP;
// every 30 XP is a level, and each level pays a coin bonus.
export const XP = { plant: 2, water: 1, harvest: 5, spray: 3, quest: 0 };
export const XP_PER_LEVEL = 30;
export const LEVEL_COIN_BONUS = 10;

export const START_COINS = 40;
export const START_SEEDS = { sunflower: 3, tomato: 2, carrot: 3, pumpkin: 1, strawberry: 2, corn: 1 };
