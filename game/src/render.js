// Sunpetal Acres — everything the eye sees (game/src/render.js).
// Canvas 2D only, every sprite drawn from code: soil beds, crops at five
// growth stages, the gardener with their watering can, the season calendar,
// the seed and harvest inventories, weather and particles. It also owns the
// rectangles the input layer clicks, through uiRects(), so the buttons the
// player sees are exactly the buttons the game answers.

import {
  VIEW_W, VIEW_H, GARDEN, PANEL, COLS, ROWS, CROPS, CROP_ORDER,
  TOOLS, TOOL_ORDER, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, DAY_SECONDS,
  SEASON_STYLE, WEATHER,
} from './config.js';
import { plotRect, seasonOf, dayInSeasonOf } from './world.js';

/** Every clickable rectangle, in one place: buttons, tool rows, seed rows. */
export function uiRects() {
  const tools = [];
  let y = 120;
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    tools.push({ x: PANEL.x + 12, y, w: PANEL.w - 24, h: 32 });
    y += 37;
  }
  const seeds = [];
  y = 332;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    seeds.push({ x: PANEL.x + 12, y, w: PANEL.w - 24, h: 28 });
    y += 32;
  }
  return {
    sleepButton: { x: 1140, y: 14, w: 116, h: 48 },
    helpButton: { x: 1072, y: 14, w: 56, h: 48 },
    startButton: { x: 490, y: 556, w: 300, h: 64 },
    restartButton: { x: 490, y: 596, w: 300, h: 64 },
    tools,
    seeds,
  };
}

const TOOL_ICON = { hoe: '⛏', seeds: '🌱', can: '🚿', harvest: '🧺', spray: '🧴' };
const CROP_ICON = { sunflower: '🌻', tomato: '🍅', carrot: '🥕', pumpkin: '🎃', strawberry: '🍓', corn: '🌽' };
const WEATHER_ICON = { sunny: '☀️', cloudy: '⛅', rain: '🌧️' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop at one growth stage, rooted at (x, y) on the soil. */
function drawCrop(ctx, cropKey, stage, cx, baseY, size, t) {
  const crop = CROPS[cropKey];
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  if (stage === 0) {
    // A fresh seed: a little mound and two first leaves.
    ctx.fillStyle = crop.stem;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 4, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, cx - 6, baseY - 8, 7, -0.6, crop.leaf);
    leaf(ctx, cx + 6, baseY - 8, 7, 0.6, crop.leaf);
    return;
  }
  const h = size * (0.35 + stage * 0.22);
  const topY = baseY - h;
  // Stem.
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.55, cx + sway, topY);
  ctx.stroke();
  // Leaves along the stem.
  const leaves = stage + 1;
  for (let i = 0; i < leaves; i += 1) {
    const ly = baseY - (h * (i + 1)) / (leaves + 1);
    leaf(ctx, cx + sway * 0.5 - 8, ly, 10 + stage * 2, -0.7, crop.leaf);
    leaf(ctx, cx + sway * 0.5 + 8, ly, 10 + stage * 2, 0.7, crop.leaf);
  }
  if (stage === 1) return;
  if (cropKey === 'sunflower') {
    // A tall stalk crowned by one big golden head.
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    for (let p = 0; p < 10; p += 1) {
      const a = (p / 10) * Math.PI * 2;
      ctx.ellipse(cx + sway + Math.cos(a) * 13, topY + Math.sin(a) * 13, 8, 4, a, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.fillStyle = crop.core;
    ctx.beginPath();
    ctx.arc(cx + sway, topY, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropKey === 'pumpkin') {
    // A fat pumpkin resting on the soil, vines curling out.
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx - 18, baseY - 8, 10, 0.4, 2.6);
    ctx.stroke();
    const r = stage === 4 ? 26 : 14 + stage * 3;
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - r * 0.55, r, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.core;
    ctx.lineWidth = 2;
    for (const off of [-0.4, 0, 0.4]) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(off) * r * 0.4, baseY - r * 1.3);
      ctx.quadraticCurveTo(cx + Math.sin(off) * r * 0.9, baseY - r * 0.7, cx + Math.sin(off) * r * 0.4, baseY + r * 0.15);
      ctx.stroke();
    }
  } else if (cropKey === 'carrot') {
    // Feathery tops; when ripe, orange shoulders peek out of the soil.
    for (let i = -2; i <= 2; i += 1) {
      leaf(ctx, cx + i * 5 + sway * 0.4, topY + 6, 9, i * 0.5, crop.leaf);
    }
    if (stage >= 3) {
      ctx.fillStyle = crop.bloom;
      ctx.beginPath();
      ctx.moveTo(cx - 7, baseY - 2);
      ctx.lineTo(cx + 7, baseY - 2);
      ctx.lineTo(cx + 2, baseY + 10);
      ctx.lineTo(cx - 2, baseY + 10);
      ctx.closePath();
      ctx.fill();
    }
  } else if (cropKey === 'corn') {
    // Tall stalks with golden ears tucked at the sides.
    if (stage >= 3) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = crop.bloom;
        ctx.beginPath();
        ctx.ellipse(cx + side * 12, baseY - h * 0.45, 6, 14, side * 0.3, 0, Math.PI * 2);
        ctx.fill();
        leaf(ctx, cx + side * 14, baseY - h * 0.45, 8, side * 0.9, crop.leaf);
      }
    }
    if (stage === 4) {
      ctx.fillStyle = crop.core;
      ctx.beginPath();
      ctx.arc(cx + sway, topY - 4, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Tomato and strawberry: fruit dots on a bushy plant.
    const fruit = stage === 4 ? 5 : stage === 3 ? 3 : 0;
    for (let i = 0; i < fruit; i += 1) {
      const fx = cx + sway * 0.5 + Math.cos(i * 2.4) * 16;
      const fy = baseY - h * (0.35 + (i % 3) * 0.22);
      ctx.fillStyle = stage === 4 ? crop.bloom : '#7fae5a';
      ctx.beginPath();
      ctx.arc(fx, fy, cropKey === 'tomato' ? 8 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(fx - 2, fy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx + sway, topY - 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** One garden bed: soil, moisture, weed, pest, crop and hover ring. */
function drawPlot(ctx, state, index, t) {
  const plot = state.plots[index];
  const r = plotRect(index);
  const style = SEASON_STYLE[state.season];
  if (!plot.tilled) {
    ctx.fillStyle = style.grass2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const gx = r.x + 18 + i * ((r.w - 36) / 3);
      ctx.beginPath();
      ctx.moveTo(gx, r.y + r.h - 14);
      ctx.lineTo(gx + 4, r.y + r.h - 30);
      ctx.moveTo(gx + 8, r.y + r.h - 14);
      ctx.lineTo(gx + 10, r.y + r.h - 28);
      ctx.stroke();
    }
    text(ctx, '🌿', r.cx, r.cy - 8, '26px sans-serif', '#fff', 'center');
    text(ctx, 'till me', r.cx, r.cy + 20, '12px system-ui, sans-serif', 'rgba(255,255,255,0.85)', 'center');
    return;
  }
  const wet = plot.moisture > 25;
  ctx.fillStyle = wet ? style.soilWet : style.soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const fy = r.y + (r.h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, fy);
    ctx.lineTo(r.x + r.w - 10, fy);
    ctx.stroke();
  }
  // Moisture dots along the bottom edge.
  for (let i = 0; i < 5; i += 1) {
    const mx = r.x + 16 + i * ((r.w - 32) / 4);
    ctx.fillStyle = plot.moisture > i * 20 ? '#5db9e8' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.arc(mx, r.y + r.h - 10, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.weed) {
    ctx.strokeStyle = '#3f7d2c';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.cx + i * 12, r.cy + 16);
      ctx.quadraticCurveTo(r.cx + i * 14, r.cy - 6, r.cx + i * 20, r.cy - 18);
      ctx.stroke();
    }
    text(ctx, 'weed!', r.cx, r.y + 16, 'bold 12px system-ui, sans-serif', '#ffe08a', 'center');
  }
  if (plot.crop) {
    drawCrop(ctx, plot.crop, plot.stage, r.cx, r.y + r.h - 26, 46, t);
    if (plot.ripe) {
      const pulse = 0.6 + Math.sin(t * 4 + index) * 0.4;
      ctx.fillStyle = `rgba(255, 215, 80, ${0.5 + pulse * 0.5})`;
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2 + t;
        ctx.beginPath();
        ctx.arc(r.cx + Math.cos(a) * 34, r.cy - 10 + Math.sin(a) * 26, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, 'RIPE!', r.x + r.w - 8, r.y + 15, 'bold 13px system-ui, sans-serif', '#ffd94d', 'right');
    } else if (plot.stage > 0) {
      // A dark pill in the top-left corner keeps the label off the plant.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, r.x + 6, r.y + 7, 58, 16, 8);
      ctx.fill();
      text(ctx, `stage ${plot.stage + 1}/5`, r.x + 12, r.y + 15, '11px system-ui, sans-serif', 'rgba(255,255,255,0.9)');
    }
  }
  if (plot.pest) {
    // Aphids cluster at the bottom-right, clear of the stage label.
    ctx.fillStyle = '#2b2b2b';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(r.x + r.w - 34 + i * 12, r.y + r.h - 30, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 14, r.y + r.h - 30, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', r.x + r.w - 14, r.y + r.h - 29, 'bold 14px system-ui, sans-serif', '#fff', 'center');
  }
  if (state.hoverPlot === index) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
    ctx.stroke();
  }
}

/** The gardener, standing in the garden with the selected tool in hand. */
function drawGardener(ctx, state, t) {
  const g = state.gardener;
  const bob = g.walking ? Math.sin(g.phase) * 3 : Math.sin(t * 2) * 1.5;
  const x = g.x;
  const y = g.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, g.y + 26, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and overalls.
  ctx.fillStyle = '#3a6ea5';
  ctx.fillRect(x - 11, y + 6, 9, 20);
  ctx.fillRect(x + 2, y + 6, 9, 20);
  ctx.fillStyle = '#4a7fb5';
  roundRect(ctx, x - 13, y - 12, 26, 20, 6);
  ctx.fill();
  // Shirt sleeves and arms reaching forward.
  ctx.strokeStyle = '#e2574c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 6);
  ctx.lineTo(x + g.face * 16, y + 2);
  ctx.moveTo(x + 10, y - 6);
  ctx.lineTo(x + g.face * 16, y + 2);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 22, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(x, y - 28, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 31, 11, 7, 0, Math.PI, 0);
  ctx.fill();
  // The tool in hand — the watering can, front and centre when selected.
  const hx = x + g.face * 20;
  const hy = y + 2;
  if (state.selectedTool === 'can') {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(g.face * -0.35);
    ctx.fillStyle = '#5db9e8';
    roundRect(ctx, -6, -10, 22, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#3f9fd4';
    ctx.fillRect(14, -6, 14, 4);
    ctx.beginPath();
    ctx.moveTo(26, -5);
    ctx.lineTo(34, 2);
    ctx.lineTo(26, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3f9fd4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-6, -4, 6, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
    text(ctx, '💧', hx + 26, hy + 16, '13px sans-serif', '#fff', 'center');
  } else if (state.selectedTool === 'hoe') {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy + 14);
    ctx.lineTo(hx + 8, hy - 14);
    ctx.stroke();
    ctx.fillStyle = '#9aa0a6';
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy - 14);
    ctx.lineTo(hx + 20, hy - 8);
    ctx.lineTo(hx + 12, hy - 2);
    ctx.closePath();
    ctx.fill();
  } else if (state.selectedTool === 'harvest') {
    ctx.fillStyle = '#b5793a';
    ctx.beginPath();
    ctx.ellipse(hx + 6, hy + 4, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(hx + 2, hy + 1, 4, 0, Math.PI * 2);
    ctx.arc(hx + 10, hy + 2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.selectedTool === 'spray') {
    ctx.fillStyle = '#7bc96f';
    roundRect(ctx, hx - 2, hy - 12, 12, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#4a9e3f';
    ctx.fillRect(hx + 1, hy - 16, 6, 5);
  } else {
    text(ctx, '🌱', hx + 8, hy + 2, '16px sans-serif', '#fff', 'center');
  }
}

/** The season calendar: 28 day cells in four season blocks, today marked.
 * The day line sits above the cells so nothing spills past the top bar. */
function drawCalendar(ctx, state) {
  const x0 = 330;
  const cell = 13;
  const gap = 2;
  text(ctx, `Day ${state.day} of ${TOTAL_DAYS} · ${state.season} · Day ${dayInSeasonOf(state.day)} of ${DAYS_PER_SEASON}`, x0, 12, '12px system-ui, sans-serif', 'rgba(255,255,255,0.95)');
  const y0 = 24;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const season = seasonOf(d);
    const si = SEASONS.indexOf(season);
    const x = x0 + (d - 1) * (cell + gap) + si * 6;
    const isToday = d === state.day;
    const isPast = d < state.day;
    ctx.fillStyle = isToday ? '#ffd94d' : isPast ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.8)';
    roundRect(ctx, x, y0, cell, 18, 4);
    ctx.fill();
    if (isToday) {
      ctx.fillStyle = '#7a4a00';
      ctx.beginPath();
      ctx.moveTo(x + cell / 2, y0 + 18);
      ctx.lineTo(x + 3, y0 + 24);
      ctx.lineTo(x + cell - 3, y0 + 24);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (let s = 0; s < 4; s += 1) {
    const x = x0 + s * 7 * (cell + gap) + s * 6;
    text(ctx, SEASONS[s], x + (7 * (cell + gap)) / 2 - gap / 2, y0 + 40, 'bold 11px system-ui, sans-serif', 'rgba(255,255,255,0.9)', 'center');
  }
}

/** The top bar: title, calendar, coins, XP, weather and the Sleep button. */
function drawTopBar(ctx, state, t) {
  const rects = uiRects();
  ctx.fillStyle = 'rgba(43, 84, 44, 0.92)';
  ctx.fillRect(0, 0, VIEW_W, 76);
  text(ctx, '🌻 SUNPETAL ACRES', 24, 30, 'bold 26px system-ui, sans-serif', '#ffe9a8');
  text(ctx, 'plant · water · harvest', 24, 56, '12px system-ui, sans-serif', 'rgba(255,255,255,0.75)');
  drawCalendar(ctx, state);
  // Coins and level.
  text(ctx, `🪙 ${state.coins}`, 800, 26, 'bold 20px system-ui, sans-serif', '#ffd94d');
  text(ctx, `Level ${state.level} · ${state.xp} XP`, 800, 50, '12px system-ui, sans-serif', 'rgba(255,255,255,0.85)');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 800, 60, 130, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 800, 60, 130 * ((state.xp % 30) / 30), 6, 3);
  ctx.fill();
  // Weather and the day's sun.
  text(ctx, `${WEATHER_ICON[state.weather]} ${WEATHER[state.weather].name}`, 950, 26, 'bold 16px system-ui, sans-serif', '#fff');
  const frac = Math.min(1, state.timeOfDay / DAY_SECONDS);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 950, 44, 100, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  roundRect(ctx, 950, 44, 100 * frac, 6, 3);
  ctx.fill();
  text(ctx, frac > 0.85 ? 'sunset soon' : 'daylight', 950, 62, '11px system-ui, sans-serif', 'rgba(255,255,255,0.8)');
  // Help and Sleep buttons.
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, rects.helpButton.x, rects.helpButton.y, rects.helpButton.w, rects.helpButton.h, 10);
  ctx.fill();
  text(ctx, '?', rects.helpButton.x + 28, rects.helpButton.y + 25, 'bold 22px system-ui, sans-serif', '#2b542c', 'center');
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, rects.sleepButton.x, rects.sleepButton.y, rects.sleepButton.w, rects.sleepButton.h, 10);
  ctx.fill();
  text(ctx, '🌙 Sleep', rects.sleepButton.x + 58, rects.sleepButton.y + 25, 'bold 16px system-ui, sans-serif', '#5b3a00', 'center');
  void t;
}

/** The right panel: tools, seed shop, harvest basket and quests. */
function drawPanel(ctx, state) {
  const rects = uiRects();
  ctx.fillStyle = 'rgba(255, 251, 235, 0.96)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d9c48a';
  ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.stroke();
  text(ctx, 'TOOLS  (Q W E R T)', PANEL.x + 14, 106, 'bold 13px system-ui, sans-serif', '#7a5a1e');
  for (let i = 0; i < TOOL_ORDER.length; i += 1) {
    const tool = TOOL_ORDER[i];
    const r = rects.tools[i];
    const selected = state.selectedTool === tool;
    ctx.fillStyle = selected ? '#2b542c' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd94d' : '#d9c48a';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    text(ctx, `${TOOL_ICON[tool]}  ${TOOLS[tool].name}`, r.x + 10, r.y + 17, 'bold 14px system-ui, sans-serif', selected ? '#fff' : '#3a3a3a');
    text(ctx, TOOLS[tool].key.toUpperCase(), r.x + r.w - 12, r.y + 17, 'bold 12px system-ui, sans-serif', selected ? '#ffd94d' : '#999', 'right');
  }
  text(ctx, 'SEEDS — click a row to buy 1', PANEL.x + 14, 320, 'bold 13px system-ui, sans-serif', '#7a5a1e');
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const crop = CROP_ORDER[i];
    const r = rects.seeds[i];
    const selected = state.selectedSeed === crop;
    const favourite = CROPS[crop].favourite === state.season;
    ctx.fillStyle = selected ? '#fff3c4' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8a800' : '#e3d3a0';
    ctx.lineWidth = selected ? 2.5 : 1;
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.stroke();
    text(ctx, `${CROP_ICON[crop]} ${CROPS[crop].name}`, r.x + 8, r.y + 15, '13px system-ui, sans-serif', '#3a3a3a');
    text(ctx, favourite ? '★ in season' : '', r.x + 128, r.y + 15, '11px system-ui, sans-serif', '#c07f00');
    text(ctx, `×${state.seeds[crop]}`, r.x + r.w - 66, r.y + 15, 'bold 13px system-ui, sans-serif', '#2b542c', 'right');
    text(ctx, `${CROPS[crop].seed}🪙`, r.x + r.w - 8, r.y + 15, '13px system-ui, sans-serif', '#7a5a1e', 'right');
  }
  // Harvest basket: what the season has paid so far.
  text(ctx, 'HARVEST BASKET', PANEL.x + 14, 548, 'bold 13px system-ui, sans-serif', '#7a5a1e');
  let hx = PANEL.x + 14;
  let hy = 568;
  for (const crop of CROP_ORDER) {
    text(ctx, `${CROP_ICON[crop]} ${state.harvest[crop]}`, hx, hy, '13px system-ui, sans-serif', '#3a3a3a');
    hx += 56;
    if (hx > PANEL.x + PANEL.w - 60) {
      hx = PANEL.x + 14;
      hy += 20;
    }
  }
  text(ctx, `earned ${state.earned}🪙 · ${state.stats.harvested} picked`, PANEL.x + 14, 606, '12px system-ui, sans-serif', '#7a5a1e');
  // Quests.
  text(ctx, 'TODAY’S QUESTS', PANEL.x + 14, 632, 'bold 13px system-ui, sans-serif', '#7a5a1e');
  let qy = 652;
  for (const quest of state.quests) {
    const done = quest.done;
    ctx.fillStyle = done ? '#dff0d8' : '#fff';
    roundRect(ctx, PANEL.x + 12, qy - 9, PANEL.w - 24, 18, 6);
    ctx.fill();
    text(ctx, done ? '✓' : '○', PANEL.x + 24, qy, 'bold 13px system-ui, sans-serif', done ? '#2b7a2b' : '#999', 'center');
    text(ctx, quest.text, PANEL.x + 38, qy, '12px system-ui, sans-serif', done ? '#5a7a5a' : '#3a3a3a');
    text(ctx, `${Math.min(quest.progress, quest.count)}/${quest.count}`, PANEL.x + PANEL.w - 16, qy, 'bold 12px system-ui, sans-serif', '#7a5a1e', 'right');
    qy += 22;
  }
}

/** The bottom bar: the garden's message and the controls reminder. */
function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(43, 84, 44, 0.92)';
  ctx.fillRect(0, 724, VIEW_W, 76);
  const msg = state.messageTimer > 0 ? state.message : hoverHint(state);
  text(ctx, msg, 24, 756, '15px system-ui, sans-serif', '#fff');
  text(ctx, '1-6 seeds · Q/W/E/R/T tools · WASD walk · Space use tool · Enter sleep · H help · P pause · M sound', 24, 782, '12px system-ui, sans-serif', 'rgba(255,255,255,0.7)');
  text(ctx, 'Sunpetal Acres — an original garden', VIEW_W - 24, 782, '12px system-ui, sans-serif', 'rgba(255,255,255,0.55)', 'right');
}

function hoverHint(state) {
  if (state.hoverPlot >= 0) {
    const plot = state.plots[state.hoverPlot];
    if (!plot.tilled) return 'Grassy bed — till it with the hoe (Q).';
    if (plot.weed) return 'A weed! Clear it with the hoe (Q).';
    if (!plot.crop) return `Tilled bed, moisture ${plot.moisture}% — plant a seed (W) or water it (E).`;
    const crop = CROPS[plot.crop];
    const pest = plot.pest ? ' · aphids! Spray (T).' : '';
    const ripe = plot.ripe ? ' — RIPE! Harvest (R).' : ` — stage ${plot.stage + 1}/5, moisture ${plot.moisture}%.`;
    return `${crop.name}${ripe}${pest}`;
  }
  return 'Click a bed to use the tool in hand. The garden grows while you play.';
}

/** Rain streaks, drifting clouds and butterflies over the garden. */
function drawWeather(ctx, state, t) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120, 170, 220, 0.7)';
    ctx.lineWidth = 2;
    for (const drop of state.rainDrops) {
      ctx.beginPath();
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 6, drop.y + 16);
      ctx.stroke();
    }
  }
  // Clouds drift across the garden, faint enough to read the beds through.
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((t * 12 + i * 420) % 1400) - 60;
    const cy = 96 + i * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 21, cy + 3, 24, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // A butterfly wanders the beds when it is not raining.
  if (state.weather !== 'rain') {
    const bx = 300 + Math.sin(t * 0.7) * 180;
    const by = 220 + Math.cos(t * 1.1) * 60;
    const flap = Math.sin(t * 14) * 0.5;
    ctx.fillStyle = '#ff9ecf';
    ctx.beginPath();
    ctx.ellipse(bx - 5, by, 6, 4 + flap * 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(bx + 5, by, 6, 4 + flap * 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Floating particles: water drops, leaves, soil and coins. */
function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const alpha = 1 - p.age / p.life;
    if (p.kind === 'water') ctx.fillStyle = `rgba(93, 185, 232, ${alpha})`;
    else if (p.kind === 'coin') ctx.fillStyle = `rgba(255, 217, 77, ${alpha})`;
    else if (p.kind === 'soil') ctx.fillStyle = `rgba(107, 74, 47, ${alpha})`;
    else ctx.fillStyle = `rgba(90, 180, 70, ${alpha})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The play field: sky, lawn, beds, gardener, weather and particles. */
function drawGarden(ctx, state, t) {
  const style = SEASON_STYLE[state.season];
  const sky = ctx.createLinearGradient(0, 76, 0, 724);
  sky.addColorStop(0, style.sky);
  sky.addColorStop(1, style.sky2);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 76, VIEW_W, 648);
  // The lawn under the beds.
  ctx.fillStyle = style.grass;
  roundRect(ctx, GARDEN.x - 12, GARDEN.y - 12, GARDEN.w + 24, GARDEN.h + 24, 18);
  ctx.fill();
  ctx.fillStyle = style.grass2;
  for (let i = 0; i < 12; i += 1) {
    const fx = GARDEN.x + ((i * 173) % GARDEN.w);
    const fy = GARDEN.y + ((i * 97) % GARDEN.h);
    ctx.beginPath();
    ctx.ellipse(fx, fy, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < COLS * ROWS; i += 1) drawPlot(ctx, state, i, t);
  drawGardener(ctx, state, t);
  drawParticles(ctx, state);
  drawWeather(ctx, state, t);
  if (state.season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, 76, VIEW_W, 648);
    text(ctx, '❄ winter — growth is slow, keep beds watered ❄', VIEW_W / 2, 88, '13px system-ui, sans-serif', '#fff', 'center');
  }
}

/** The title screen over a living garden. */
function drawTitle(ctx, state) {
  drawGarden(ctx, state, 2);
  ctx.fillStyle = 'rgba(20, 50, 25, 0.55)';
  ctx.fillRect(0, 76, VIEW_W, 648);
  text(ctx, '🌻 SUNPETAL ACRES 🌻', VIEW_W / 2, 220, 'bold 64px system-ui, sans-serif', '#ffe9a8', 'center');
  text(ctx, 'A little garden, four seasons, twenty-eight days.', VIEW_W / 2, 268, '20px system-ui, sans-serif', '#fff', 'center');
  text(ctx, 'Till beds · plant six crops · water them · chase the aphids · harvest at the festival.', VIEW_W / 2, 310, '17px system-ui, sans-serif', '#eaf7dd', 'center');
  text(ctx, 'Crops grow through five stages — plant what the season loves and it grows twice as fast.', VIEW_W / 2, 338, '17px system-ui, sans-serif', '#eaf7dd', 'center');
  text(ctx, 'Mouse + keyboard · WASD to walk · 1-6 seeds · Q/W/E/R/T tools · Space use · Enter sleep', VIEW_W / 2, 380, '15px system-ui, sans-serif', '#cfe8c0', 'center');
  const rects = uiRects();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, rects.startButton.x, rects.startButton.y, rects.startButton.w, rects.startButton.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  roundRect(ctx, rects.startButton.x, rects.startButton.y, rects.startButton.w, rects.startButton.h, 14);
  ctx.stroke();
  text(ctx, '▶  Start Gardening', rects.startButton.x + 150, rects.startButton.y + 33, 'bold 24px system-ui, sans-serif', '#5b3a00', 'center');
  text(ctx, 'or press Enter', VIEW_W / 2, 648, '14px system-ui, sans-serif', 'rgba(255,255,255,0.8)', 'center');
}

/** The help overlay: every control on one card. */
function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20, 50, 25, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#fffbe9';
  roundRect(ctx, 340, 130, 600, 500, 16);
  ctx.fill();
  text(ctx, 'How to garden', 640, 170, 'bold 28px system-ui, sans-serif', '#2b542c', 'center');
  const lines = [
    ['🖱 Click a bed', 'use the tool in hand on that bed'],
    ['⛏ Hoe (Q)', 'till grass, pull weeds'],
    ['🌱 Seeds (W) + 1-6', 'pick a seed, click a tilled bed to plant'],
    ['🚿 Watering can (E)', 'water a bed — crops only grow when wet'],
    ['🧺 Harvest (R)', 'pick ripe crops and sell them at once'],
    ['🧴 Spray (T)', 'chase aphids off a struggling crop'],
    ['🌙 Sleep (Enter)', 'end the day: crops grow, beds dry, weather rolls'],
    ['🚶 WASD / arrows', 'walk the gardener around the beds'],
    ['☀️ Seasons', 'each lasts 7 days; plant what the season loves'],
    ['🏆 Festival', 'day 28 ends the season — earn the best grade'],
  ];
  let y = 210;
  for (const [a, b] of lines) {
    text(ctx, a, 380, y, 'bold 15px system-ui, sans-serif', '#2b542c');
    text(ctx, b, 620, y, '15px system-ui, sans-serif', '#444');
    y += 34;
  }
  text(ctx, 'Click anywhere to close', 640, 590, '14px system-ui, sans-serif', '#7a5a1e', 'center');
}

/** The Harvest Festival: final grade and the season's numbers. */
function drawGameOver(ctx, state) {
  drawGarden(ctx, state, 2);
  ctx.fillStyle = 'rgba(20, 50, 25, 0.62)';
  ctx.fillRect(0, 76, VIEW_W, 648);
  const g = state.grade;
  const f = state.festival;
  text(ctx, '🎉 THE HARVEST FESTIVAL 🎉', VIEW_W / 2, 200, 'bold 44px system-ui, sans-serif', '#ffe9a8', 'center');
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 300, 62, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, g.letter, VIEW_W / 2, 302, 'bold 72px system-ui, sans-serif', '#5b3a00', 'center');
  text(ctx, g.title, VIEW_W / 2, 392, 'bold 24px system-ui, sans-serif', '#fff', 'center');
  text(ctx, `Coins in hand ${f.coins}  ·  earned ${f.earned}  ·  ${f.harvested} crops picked  ·  ${f.planted} seeds planted  ·  level ${f.level}`, VIEW_W / 2, 440, '18px system-ui, sans-serif', '#eaf7dd', 'center');
  text(ctx, 'The garden rests for winter. Come spring, it all begins again.', VIEW_W / 2, 480, '16px system-ui, sans-serif', '#cfe8c0', 'center');
  const rects = uiRects();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, rects.restartButton.x, rects.restartButton.y, rects.restartButton.w, rects.restartButton.h, 14);
  ctx.fill();
  text(ctx, '↻  Plant Again', rects.restartButton.x + 150, rects.restartButton.y + 33, 'bold 22px system-ui, sans-serif', '#5b3a00', 'center');
  text(ctx, 'or press Enter', VIEW_W / 2, 690, '14px system-ui, sans-serif', 'rgba(255,255,255,0.8)', 'center');
}

/** Draw the whole frame for `screen`: title, play, help or over. */
export function render(ctx, state, screen, t) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (screen === 'title') {
    drawTitle(ctx, state);
  } else if (screen === 'over') {
    drawGameOver(ctx, state);
    drawTopBar(ctx, state, t);
    drawBottomBar(ctx, state);
  } else {
    drawGarden(ctx, state, t);
    drawTopBar(ctx, state, t);
    drawPanel(ctx, state);
    drawBottomBar(ctx, state);
    if (screen === 'help') drawHelp(ctx);
    if (state.paused) {
      ctx.fillStyle = 'rgba(20, 50, 25, 0.55)';
      ctx.fillRect(0, 76, VIEW_W, 648);
      text(ctx, '⏸ PAUSED', VIEW_W / 2, 380, 'bold 48px system-ui, sans-serif', '#fff', 'center');
      text(ctx, 'press P to keep gardening', VIEW_W / 2, 430, '18px system-ui, sans-serif', '#eaf7dd', 'center');
    }
  }
}
