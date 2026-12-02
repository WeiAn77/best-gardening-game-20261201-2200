// Sunpetal Acres — keyboard and mouse (game/src/input.js).
// One factory owns every control: WASD/arrows walk the gardener, 1-6 pick a
// seed, Q/W/E/R/T pick a tool, Space uses the tool on the hovered bed, Enter
// ends the day, and a click does the obvious thing wherever it lands — a
// panel button, a seed row, a bed, or the Sleep button. It never draws; the
// renderer owns the rectangles it reads through uiRects().

import { CROP_ORDER, TOOLS, TOOL_ORDER } from './config.js';
import { plotRect, useTool, buySeed } from './world.js';
import { uiRects } from './render.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Nearest plot centre to (x, y), or -1 when the point is outside the beds. */
function plotAtPoint(x, y) {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < 24; i += 1) {
    const r = plotRect(i);
    if (x < r.x - 6 || x > r.x + r.w + 6 || y < r.y - 6 || y > r.y + r.h + 6) continue;
    const d = Math.hypot(x - r.cx, y - r.cy);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

export function createInput(state, hooks) {
  const keys = new Set();
  const rects = uiRects();

  function selectSeed(crop) {
    state.selectedSeed = crop;
    state.selectedTool = 'seeds';
    state.message = `${cropName(crop)} seeds selected — click a tilled bed to plant.`;
    state.messageTimer = 3;
  }
  function cropName(crop) {
    const names = { sunflower: 'Sunflower', tomato: 'Tomato', carrot: 'Carrot', pumpkin: 'Pumpkin', strawberry: 'Strawberry', corn: 'Corn' };
    return names[crop] || crop;
  }

  function actOnPlot(index) {
    const result = useTool(state, index);
    hooks.sound(result.events);
  }

  function handleClick(x, y) {
    const screen = hooks.screen();
    if (screen === 'title') {
      if (inside(x, y, rects.startButton)) hooks.start();
      return;
    }
    if (screen === 'over') {
      if (inside(x, y, rects.restartButton)) hooks.restart();
      return;
    }
    if (screen === 'help') {
      hooks.toggleHelp();
      return;
    }
    // Playing: the Sleep button ends the day.
    if (inside(x, y, rects.sleepButton)) {
      hooks.sleep();
      return;
    }
    // A tool button picks that tool.
    for (let i = 0; i < TOOL_ORDER.length; i += 1) {
      if (inside(x, y, rects.tools[i])) {
        state.selectedTool = TOOL_ORDER[i];
        state.message = `${TOOLS[TOOL_ORDER[i]].name} in hand — ${TOOLS[TOOL_ORDER[i]].blurb}.`;
        state.messageTimer = 3;
        hooks.sound(0);
        return;
      }
    }
    // A seed row buys one seed and selects it.
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (inside(x, y, rects.seeds[i])) {
        const result = buySeed(state, CROP_ORDER[i]);
        hooks.sound(result.events);
        return;
      }
    }
    // A bed takes the selected tool.
    const plot = plotAtPoint(x, y);
    if (plot >= 0) actOnPlot(plot);
  }

  function handleMove(x, y) {
    state.hoverPlot = plotAtPoint(x, y);
    state.mouse = { x, y };
  }

  function handleKeyDown(code) {
    if (code === 'KeyM') {
      hooks.toggleMute();
      return;
    }
    const screen = hooks.screen();
    if (screen === 'title') {
      if (code === 'Enter' || code === 'Space') hooks.start();
      return;
    }
    if (screen === 'over') {
      if (code === 'Enter' || code === 'Space') hooks.restart();
      return;
    }
    if (code === 'KeyH') {
      hooks.toggleHelp();
      return;
    }
    if (screen === 'help') {
      if (code === 'Escape' || code === 'Enter') hooks.toggleHelp();
      return;
    }
    if (code === 'KeyP') {
      state.paused = !state.paused;
      state.message = state.paused ? 'Paused — press P to keep gardening.' : 'Back to the garden!';
      state.messageTimer = 2.5;
      return;
    }
    if (state.paused) return;
    if (code === 'Enter') {
      hooks.sleep();
      return;
    }
    if (code === 'Space') {
      const plot = state.hoverPlot >= 0 ? state.hoverPlot : nearestPlotToGardener();
      if (plot >= 0) actOnPlot(plot);
      return;
    }
    // 1-6 pick a seed; Q/W/E/R/T pick a tool.
    const seedIndex = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(code);
    if (seedIndex >= 0) {
      selectSeed(CROP_ORDER[seedIndex]);
      return;
    }
    const tool = TOOL_ORDER.find((t) => `Key${TOOLS[t].key.toUpperCase()}` === code);
    if (tool) {
      state.selectedTool = tool;
      state.message = `${TOOLS[tool].name} in hand — ${TOOLS[tool].blurb}.`;
      state.messageTimer = 3;
    }
  }

  function nearestPlotToGardener() {
    const g = state.gardener;
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < 24; i += 1) {
      const r = plotRect(i);
      const d = Math.hypot(g.x - r.cx, g.y - r.cy);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  /** Movement keys held down, as a unit vector for the gardener. */
  function moveVector() {
    let dx = 0;
    let dy = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
    if (dx !== 0 && dy !== 0) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }
    return { dx, dy };
  }

  return {
    keys,
    moveVector,
    handleClick,
    handleMove,
    handleKeyDown,
    keyDown(code) {
      keys.add(code);
      handleKeyDown(code);
    },
    keyUp(code) {
      keys.delete(code);
    },
  };
}
