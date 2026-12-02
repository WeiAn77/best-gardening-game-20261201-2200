// Sunpetal Acres — the garden itself: state, rules and days (game/src/world.js).
// No drawing lives here; this file only knows what a garden is and what a
// day does to it. The renderer reads this state, the input layer calls the
// verbs below, and shots.js drives the same verbs to stage screenshots.

import {
  COLS, ROWS, GARDEN, CROPS, CROP_ORDER, DAYS_PER_SEASON, SEASONS,
  TOTAL_DAYS, DAY_SECONDS, WATERED_LINE, WATER_PER_CAN, MOISTURE_MAX,
  GROWTH_PER_DAY, FAVOURITE_SEASON_BOOST, WINTER_SLOWDOWN, WEATHER,
  QUEST_POOL, XP, XP_PER_LEVEL, LEVEL_COIN_BONUS, START_COINS, START_SEEDS,
} from './config.js';
import { makeRng, pick, intBetween, weighted, shuffle } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_ERROR = 8;
export const EVENT_QUEST = 16;
export const EVENT_LEVEL = 32;
export const EVENT_SPRAY = 64;
export const EVENT_TILL = 128;
export const EVENT_DAY = 256;
export const EVENT_FESTIVAL = 512;

/** Which season a day belongs to, and which day inside that season. */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON)];
}
export function dayInSeasonOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** The rectangle of plot `index` (row-major) inside the garden area. */
export function plotRect(index) {
  const row = Math.floor(index / COLS);
  const col = index % COLS;
  const w = GARDEN.w / COLS;
  const h = GARDEN.h / ROWS;
  const pad = 7;
  return {
    x: GARDEN.x + col * w + pad,
    y: GARDEN.y + row * h + pad,
    w: w - pad * 2,
    h: h - pad * 2,
    cx: GARDEN.x + col * w + w / 2,
    cy: GARDEN.y + row * h + h / 2,
  };
}

/** A fresh, untilled plot. */
function freshPlot() {
  return { tilled: false, crop: null, stage: 0, progress: 0, moisture: 0, weed: false, pest: false, ripe: false };
}

/** A brand-new garden on day 1 of spring, from the given seed. */
export function newGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    day: 1,
    season: 'Spring',
    dayInSeason: 1,
    timeOfDay: 0,
    weather: 'sunny',
    coins: START_COINS,
    xp: 0,
    level: 1,
    seeds: { ...START_SEEDS },
    harvest: {},
    earned: 0,
    plots: Array.from({ length: COLS * ROWS }, () => freshPlot()),
    quests: [],
    stats: { planted: 0, watered: 0, harvested: 0, sprayed: 0, tilled: 0, pestsCleared: 0, earned: 0 },
    gardener: { x: GARDEN.x + GARDEN.w / 2, y: GARDEN.y + GARDEN.h + 26, face: -1, walking: false, phase: 0 },
    particles: [],
    message: 'Welcome to Sunpetal Acres! Till a bed, plant a seed, water it.',
    messageTimer: 6,
    selectedTool: 'seeds',
    selectedSeed: 'sunflower',
    hoverPlot: -1,
    paused: false,
    over: false,
    grade: null,
    festival: null,
    rainDrops: [],
  };
  for (const crop of CROP_ORDER) if (state.harvest[crop] === undefined) state.harvest[crop] = 0;
  rollWeather(state);
  dealQuests(state);
  return state;
}

/** Roll this morning's weather from the seasonal table. */
export function rollWeather(state) {
  const table = Object.entries(WEATHER).map(([value, w]) => ({ value, weight: w.chance }));
  state.weather = weighted(state.rng, table);
  if (state.weather === 'rain') {
    for (const plot of state.plots) {
      if (plot.tilled) plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + 30);
    }
  }
}

/** Deal three fresh quests, none repeating the current set's kinds. */
export function dealQuests(state) {
  const pool = shuffle(state.rng, QUEST_POOL);
  state.quests = pool.slice(0, 3).map((q) => ({ ...q, progress: 0, done: false }));
}

/** Add XP; a level-up pays a coin bonus and returns whether it happened. */
export function addXp(state, amount) {
  state.xp += amount;
  const level = Math.floor(state.xp / XP_PER_LEVEL) + 1;
  if (level > state.level) {
    state.level = level;
    state.coins += LEVEL_COIN_BONUS;
    return true;
  }
  return false;
}

/** Feed a counter into every open quest that watches it. Returns quests completed. */
function trackQuest(state, kind, crop, amount) {
  let completed = 0;
  for (const quest of state.quests) {
    if (quest.done || quest.kind !== kind) continue;
    if (quest.crop !== null && quest.crop !== crop) continue;
    quest.progress += amount;
    if (quest.progress >= quest.count) {
      quest.done = true;
      quest.progress = quest.count;
      state.coins += quest.coins;
      addXp(state, quest.xp);
      completed += 1;
    }
  }
  return completed;
}

/** Drop a few sparkles / droplets / coins over a plot for the renderer. */
export function spawnParticles(state, x, y, kind, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      kind,
      x: x + (state.rng() - 0.5) * 46,
      y: y + (state.rng() - 0.5) * 22,
      vx: (state.rng() - 0.5) * 40,
      vy: kind === 'water' ? 60 + state.rng() * 60 : -30 - state.rng() * 50,
      life: 0.7 + state.rng() * 0.5,
      age: 0,
      size: 3 + state.rng() * 4,
    });
  }
}

/** Till grass into a plantable bed, or clear a weed off a tilled bed. */
export function tillPlot(state, index) {
  const plot = state.plots[index];
  if (plot.crop) return { events: EVENT_ERROR, text: 'A crop already grows there.' };
  if (plot.weed) {
    plot.weed = false;
    state.stats.tilled += 1;
    spawnParticles(state, plotRect(index).cx, plotRect(index).cy, 'leaf', 6);
    return { events: EVENT_TILL, text: 'Weed pulled. The bed is clear.' };
  }
  if (plot.tilled) return { events: EVENT_ERROR, text: 'That bed is already tilled.' };
  plot.tilled = true;
  plot.moisture = 20;
  state.stats.tilled += 1;
  spawnParticles(state, plotRect(index).cx, plotRect(index).cy, 'soil', 8);
  return { events: EVENT_TILL, text: 'Bed tilled — ready for seeds.' };
}

/** Plant the selected seed in a tilled, empty bed. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  const crop = state.selectedSeed;
  if (!plot.tilled) return { events: EVENT_ERROR, text: 'Till the bed with the hoe first.' };
  if (plot.weed) return { events: EVENT_ERROR, text: 'Pull the weed first.' };
  if (plot.crop) return { events: EVENT_ERROR, text: 'Something already grows there.' };
  if (state.seeds[crop] <= 0) return { events: EVENT_ERROR, text: `No ${CROPS[crop].name} seeds left — buy more!` };
  state.seeds[crop] -= 1;
  plot.crop = crop;
  plot.stage = 0;
  plot.progress = 0;
  plot.ripe = false;
  state.stats.planted += 1;
  const leveled = addXp(state, XP.plant);
  const quests = trackQuest(state, 'plant', crop, 1);
  spawnParticles(state, plotRect(index).cx, plotRect(index).cy, 'leaf', 7);
  let events = EVENT_PLANT;
  if (leveled) events |= EVENT_LEVEL;
  if (quests > 0) events |= EVENT_QUEST;
  return { events, text: `${CROPS[crop].name} planted. Keep it watered!` };
}

/** Pour the watering can over a bed. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.tilled) return { events: EVENT_ERROR, text: 'Nothing to water there — till it first.' };
  if (plot.moisture >= MOISTURE_MAX) return { events: EVENT_ERROR, text: 'That bed is soaked already.' };
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + WATER_PER_CAN);
  state.stats.watered += 1;
  const leveled = addXp(state, XP.water);
  const quests = trackQuest(state, 'water', null, 1);
  const rect = plotRect(index);
  spawnParticles(state, rect.cx, rect.cy - 10, 'water', 14);
  let events = EVENT_WATER;
  if (leveled) events |= EVENT_LEVEL;
  if (quests > 0) events |= EVENT_QUEST;
  return { events, text: 'Splish! The bed drinks it up.' };
}

/** Pick a ripe crop into the harvest basket and sell it on the spot. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.crop) return { events: EVENT_ERROR, text: 'Nothing grows there yet.' };
  if (!plot.ripe) return { events: EVENT_ERROR, text: `${CROPS[plot.crop].name} is not ripe yet — stage ${plot.stage + 1} of 5.` };
  const crop = CROPS[plot.crop];
  let yieldCount = intBetween(state.rng, crop.yieldMin, crop.yieldMax);
  if (plot.pest) yieldCount = Math.max(1, yieldCount - 1);
  const value = yieldCount * crop.sell;
  state.harvest[plot.crop] += yieldCount;
  state.coins += value;
  state.earned += value;
  state.stats.earned += value;
  state.stats.harvested += yieldCount;
  const leveled = addXp(state, XP.harvest);
  const quests = trackQuest(state, 'harvest', plot.crop, yieldCount) + trackQuest(state, 'earn', null, value);
  const rect = plotRect(index);
  spawnParticles(state, rect.cx, rect.cy, 'coin', 10);
  plot.crop = null;
  plot.stage = 0;
  plot.progress = 0;
  plot.ripe = false;
  plot.pest = false;
  let events = EVENT_HARVEST;
  if (leveled) events |= EVENT_LEVEL;
  if (quests > 0) events |= EVENT_QUEST;
  return { events, text: `Harvested ${yieldCount} ${crop.name} — sold for ${value} coins!` };
}

/** Chase the aphids off a crop with the spray. */
export function sprayPlot(state, index) {
  const plot = state.plots[index];
  if (!plot.pest) return { events: EVENT_ERROR, text: 'No pests on that bed.' };
  plot.pest = false;
  state.stats.sprayed += 1;
  state.stats.pestsCleared += 1;
  const leveled = addXp(state, XP.spray);
  const quests = trackQuest(state, 'spray', null, 1);
  spawnParticles(state, plotRect(index).cx, plotRect(index).cy, 'leaf', 8);
  let events = EVENT_SPRAY;
  if (leveled) events |= EVENT_LEVEL;
  if (quests > 0) events |= EVENT_QUEST;
  return { events, text: 'Aphids gone! The crop can breathe again.' };
}

/** Use the currently selected tool on a plot. */
export function useTool(state, index) {
  if (state.over || state.paused) return { events: EVENT_NONE, text: '' };
  let result;
  if (state.selectedTool === 'hoe') result = tillPlot(state, index);
  else if (state.selectedTool === 'seeds') result = plantSeed(state, index);
  else if (state.selectedTool === 'can') result = waterPlot(state, index);
  else if (state.selectedTool === 'harvest') result = harvestPlot(state, index);
  else result = sprayPlot(state, index);
  state.message = result.text;
  state.messageTimer = 3.5;
  return result;
}

/** Buy one seed of `crop` from the shop panel. */
export function buySeed(state, crop) {
  if (state.over || state.paused) return { events: EVENT_NONE, text: '' };
  const price = CROPS[crop].seed;
  if (state.coins < price) {
    state.message = `Not enough coins for ${CROPS[crop].name} seeds (${price}).`;
    state.messageTimer = 3;
    return { events: EVENT_ERROR, text: state.message };
  }
  state.coins -= price;
  state.seeds[crop] += 1;
  state.selectedSeed = crop;
  state.selectedTool = 'seeds';
  state.message = `Bought a ${CROPS[crop].name} seed for ${price} coins.`;
  state.messageTimer = 3;
  return { events: EVENT_PLANT, text: state.message };
}

/** How fast a crop grows today: watered, favourite season, winter slowdown. */
export function growthRate(state, plot) {
  if (!plot.crop || plot.pest) return 0;
  if (plot.moisture < WATERED_LINE) return 0;
  let rate = GROWTH_PER_DAY;
  if (CROPS[plot.crop].favourite === state.season) rate *= FAVOURITE_SEASON_BOOST;
  if (state.season === 'Winter') rate *= WINTER_SLOWDOWN;
  return rate;
}

/** Close the day: grow crops, dry beds, roll pests and weeds, deal weather. */
export function advanceDay(state) {
  if (state.over) return { events: EVENT_NONE, text: '' };
  // Growth: a watered crop climbs its stages; stage 4 is ripe.
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    plot.progress += growthRate(state, plot);
    while (plot.progress >= 1 && plot.stage < 4) {
      plot.progress -= 1;
      plot.stage += 1;
    }
    if (plot.stage >= 4) {
      plot.stage = 4;
      plot.progress = 0;
      plot.ripe = true;
    }
  }
  // Beds dry out; rain already watered them at the morning roll.
  const dry = WEATHER[state.weather].dry;
  for (const plot of state.plots) {
    if (plot.tilled) plot.moisture = Math.max(0, plot.moisture - dry);
  }
  // Aphids find a random growing crop; weeds sprout on empty tilled beds.
  const growing = state.plots.filter((p) => p.crop && !p.ripe && !p.pest);
  if (growing.length > 0 && state.rng() < 0.45) {
    pick(state.rng, growing).pest = true;
  }
  const empty = state.plots.filter((p) => p.tilled && !p.crop && !p.weed);
  if (empty.length > 0 && state.rng() < 0.35) {
    pick(state.rng, empty).weed = true;
  }
  state.day += 1;
  state.timeOfDay = 0;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.grade = gradeFor(state);
    state.festival = {
      coins: state.coins,
      earned: state.earned,
      harvested: state.stats.harvested,
      planted: state.stats.planted,
      level: state.level,
    };
    return { events: EVENT_FESTIVAL, text: 'The Harvest Festival is here!' };
  }
  state.season = seasonOf(state.day);
  state.dayInSeason = dayInSeasonOf(state.day);
  rollWeather(state);
  // A fresh set of quests every morning keeps the garden busy.
  if (state.day % 2 === 1) dealQuests(state);
  const weatherLine = state.weather === 'rain'
    ? 'Rain overnight — every bed is watered.'
    : `${WEATHER[state.weather].name} morning in ${state.season}.`;
  state.message = `Day ${state.day} — ${weatherLine}`;
  state.messageTimer = 4;
  return { events: EVENT_DAY, text: state.message };
}

/** The festival grade: coins earned, crops harvested and level, together. */
export function gradeFor(state) {
  const score = state.earned + state.stats.harvested * 6 + state.level * 15;
  if (score >= 700) return { letter: 'S', title: 'Master Gardener' };
  if (score >= 480) return { letter: 'A', title: 'Fine Harvester' };
  if (score >= 300) return { letter: 'B', title: 'Steady Grower' };
  if (score >= 150) return { letter: 'C', title: 'Sprouting Talent' };
  return { letter: 'D', title: 'Seedling' };
}

/** Tick the clock and the particles; returns true when the day ends itself. */
export function tick(state, dt) {
  if (state.over || state.paused) return { events: EVENT_NONE, text: '' };
  state.timeOfDay += dt;
  if (state.messageTimer > 0) state.messageTimer -= dt;
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'water') p.vy += 260 * dt;
    if (p.kind === 'coin') p.vy += 140 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  if (state.weather === 'rain') {
    for (let i = 0; i < 2; i += 1) {
      state.rainDrops.push({ x: state.rng() * 1280, y: -10, speed: 420 + state.rng() * 160 });
    }
  }
  for (const drop of state.rainDrops) drop.y += drop.speed * dt;
  state.rainDrops = state.rainDrops.filter((d) => d.y < 820);
  if (state.timeOfDay >= DAY_SECONDS) return advanceDay(state);
  return { events: EVENT_NONE, text: '' };
}

/** Move the gardener toward `target` (clamped to the garden lawn). */
export function moveGardener(state, dx, dy, dt) {
  const g = state.gardener;
  const speed = 260;
  const nx = g.x + dx * speed * dt;
  const ny = g.y + dy * speed * dt;
  g.x = Math.max(GARDEN.x + 20, Math.min(GARDEN.x + GARDEN.w - 20, nx));
  g.y = Math.max(GARDEN.y + 30, Math.min(GARDEN.y + GARDEN.h + 40, ny));
  if (dx !== 0 || dy !== 0) {
    g.face = dx < 0 ? -1 : dx > 0 ? 1 : g.face;
    g.walking = true;
    g.phase += dt * 10;
  } else {
    g.walking = false;
  }
}
