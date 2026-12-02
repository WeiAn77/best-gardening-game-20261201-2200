// Sunpetal Acres — staged screenshot scenes (game/src/shots.js).
// Each scene plays the real rules forward from a fresh garden for a fixed
// number of days — tilling, buying seeds, planting, watering, spraying pests
// and harvesting — so the frame is what a real game looks like at that day,
// and the same seed always gives the same frame. ?shot=garden is the cover.

import { CROP_ORDER } from './config.js';
import {
  newGame, tillPlot, plantSeed, waterPlot, harvestPlot, sprayPlot,
  buySeed, advanceDay, spawnParticles, plotRect,
} from './world.js';

/** Clear weeds and pests, then water every tilled bed. */
function tendBeds(state) {
  for (let i = 0; i < 24; i += 1) {
    const plot = state.plots[i];
    if (plot.weed) tillPlot(state, i);
    if (plot.pest) sprayPlot(state, i);
    if (plot.tilled && !plot.weed) waterPlot(state, i);
  }
}

/** Till every bed in the garden. */
function tillAll(state) {
  for (let i = 0; i < 24; i += 1) tillPlot(state, i);
}

/** Plant `crop` on each listed plot (buying first when the pouch is empty). */
function plantRow(state, crop, plots) {
  for (const index of plots) {
    state.selectedSeed = crop;
    if (state.seeds[crop] <= 0) buySeed(state, crop);
    plantSeed(state, index);
  }
}

/** Pick every ripe crop in the garden; returns the beds it freed. */
function harvestRipe(state) {
  const freed = [];
  for (let i = 0; i < 24; i += 1) {
    if (state.plots[i].ripe) {
      harvestPlot(state, i);
      freed.push(i);
    }
  }
  return freed;
}

/** What each season loves to grow: the replant rotation draws from it. */
const SEASON_CROPS = {
  Spring: ['carrot', 'strawberry', 'sunflower'],
  Summer: ['sunflower', 'tomato', 'corn'],
  Autumn: ['pumpkin', 'tomato', 'strawberry'],
  Winter: ['carrot', 'pumpkin'],
};

/** Plant a season-loving crop in every empty tilled bed (buying seeds first). */
function fillEmpty(state) {
  const list = SEASON_CROPS[state.season];
  for (let i = 0; i < 24; i += 1) {
    const plot = state.plots[i];
    if (plot.tilled && !plot.crop && !plot.weed) {
      const crop = list[(i + state.day) % list.length];
      state.selectedSeed = crop;
      if (state.seeds[crop] <= 0) buySeed(state, crop);
      plantSeed(state, i);
    }
  }
}

/** One full garden day: tend the beds, then sleep. */
function gardenDay(state) {
  tendBeds(state);
  return advanceDay(state);
}

/**
 * The opening wave: a mixed first planting across all four rows, bought
 * with the starting coins and the pouch the game opens with.
 */
function firstPlanting(state) {
  buySeed(state, 'sunflower');
  buySeed(state, 'sunflower');
  buySeed(state, 'sunflower');
  buySeed(state, 'tomato');
  buySeed(state, 'tomato');
  buySeed(state, 'carrot');
  buySeed(state, 'carrot');
  tillAll(state);
  plantRow(state, 'sunflower', [0, 1, 2, 3, 4, 5]);
  plantRow(state, 'tomato', [6, 7, 8, 9]);
  plantRow(state, 'carrot', [12, 13, 14, 15, 16]);
  plantRow(state, 'pumpkin', [18]);
  plantRow(state, 'strawberry', [19, 20]);
  plantRow(state, 'corn', [21]);
}

/** Grow the garden to the morning of `targetDay`, harvesting on the way.
 * Ripe beds are picked and immediately replanted, so the garden stays full
 * and the stages stay mixed; day 9 plants pumpkins in the freed beds so
 * they are ripe for the autumn harvest shot, day 20 plants hardy carrots
 * for the winter shot. */
function growToDay(state, targetDay) {
  const HARVEST_DAYS = [4, 6, 9, 13, 20];
  while (state.day < targetDay) {
    const d = state.day;
    let freed = [];
    if (HARVEST_DAYS.includes(d)) freed = harvestRipe(state);
    if (d === 9 && freed.length >= 2) {
      // Autumn planting, sown early: pumpkins take the season's crown and
      // are ripe by the autumn harvest shot.
      plantRow(state, 'pumpkin', freed.slice(0, 2));
      if (freed.length >= 3) plantRow(state, 'strawberry', freed.slice(2, 3));
      freed = freed.slice(3);
    }
    if (d === 20 && freed.length >= 2) {
      // Late hardy carrots for the winter beds.
      plantRow(state, 'carrot', freed.slice(0, 4));
      freed = freed.slice(4);
    }
    fillEmpty(state);
    gardenDay(state);
    if (state.over) break;
  }
}

/** Park the gardener by a bed, can in hand, droplets in the air. */
function poseGardener(state, plotIndex) {
  const r = plotRect(plotIndex);
  state.gardener.x = r.cx;
  state.gardener.y = r.y + r.h + 18;
  state.gardener.face = -1;
  state.selectedTool = 'can';
  spawnParticles(state, r.cx, r.cy - 10, 'water', 16);
}

/**
 * Finish a staged scene: drop the frozen water droplets the simulation
 * sprayed (the staged clock never ticks, so they would hang in the air
 * forever), and restock the pouch from the season's earnings so the seed
 * inventory reads as a gardener's, not an empty pocket.
 */
function finishShot(state) {
  state.particles = [];
  // A rainy morning shows its rain: the staged clock never ticks, so seed
  // the drops in place instead of waiting for them to fall.
  if (state.weather === 'rain') {
    for (let i = 0; i < 40; i += 1) {
      state.rainDrops.push({ x: state.rng() * 1280, y: 80 + state.rng() * 640, speed: 500 });
    }
  }
  // Restock the pouch from the season's earnings so the seed inventory reads
  // as a gardener's, not an empty pocket.
  buySeed(state, 'sunflower');
  buySeed(state, 'sunflower');
  buySeed(state, 'tomato');
  buySeed(state, 'carrot');
  buySeed(state, 'carrot');
}

/**
 * Stage the named scene on a fresh garden and return the screen to draw.
 * garden: summer, day 10 — the cover. planting: spring, day 2 — first
 * sprouts. harvest: autumn, day 17 — ripe beds and a full basket. seasons:
 * winter, day 24 — the calendar near its end under snow.
 */
export function stageShot(name, state) {
  if (name === 'planting') {
    buySeed(state, 'sunflower');
    tillAll(state);
    plantRow(state, 'sunflower', [0, 1, 2]);
    plantRow(state, 'carrot', [6, 7, 8]);
    plantRow(state, 'tomato', [12, 13]);
    tendBeds(state);
    advanceDay(state);
    finishShot(state);
    state.timeOfDay = 30;
    state.selectedTool = 'seeds';
    state.selectedSeed = 'strawberry';
    state.gardener.x = 320;
    state.gardener.y = 480;
    state.message = 'Spring, day 2 — the first sprouts are up. Keep planting!';
    state.messageTimer = 99;
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    firstPlanting(state);
    growToDay(state, 17);
    finishShot(state);
    state.timeOfDay = 55;
    state.selectedTool = 'harvest';
    const r = plotRect(13);
    state.gardener.x = r.cx;
    state.gardener.y = r.y + r.h + 18;
    state.gardener.face = 1;
    spawnParticles(state, r.cx, r.cy, 'coin', 12);
    state.message = 'Autumn, day 17 — pumpkins ripe, basket full, festival soon.';
    state.messageTimer = 99;
    return { screen: 'play' };
  }
  if (name === 'seasons') {
    firstPlanting(state);
    growToDay(state, 24);
    finishShot(state);
    state.timeOfDay = 40;
    poseGardener(state, 7);
    state.message = 'Winter, day 24 — four seasons on the calendar, four days to the festival.';
    state.messageTimer = 99;
    return { screen: 'play' };
  }
  // garden: the cover — summer, day 11, beds at every stage of growth.
  firstPlanting(state);
  growToDay(state, 11);
  finishShot(state);
  state.timeOfDay = 55;
  poseGardener(state, 8);
  state.message = 'Summer, day 11 — water the beds, harvest what is ripe, plant for autumn.';
  state.messageTimer = 99;
  return { screen: 'play' };
}

/** The fresh state a staged scene starts from (seed 1, always). */
export function freshStagedState() {
  return newGame(1);
}

export { CROP_ORDER };
