// Sunpetal Acres — the loop, the screens and the wiring (game/src/main.js).
// This is the only file index.html loads. It owns the canvas, the clock and
// the screens (title, play, help, festival), and hands everything else to
// the modules: world.js for the rules, render.js for the drawing, input.js
// for the controls, sound.js for the chimes, shots.js for the staged
// screenshots (?shot=garden|planting|harvest|seasons with a fixed seed).
// Restart reuses the same state object (its fields are replaced), so the
// input layer's closures never go stale.

import { VIEW_W, VIEW_H } from './config.js';
import { newGame, tick, advanceDay, moveGardener } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { ensureAudio, playEvents, toggleMute } from './sound.js';
import { stageShot, freshStagedState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);

canvas.width = VIEW_W;
canvas.height = VIEW_H;

let state = null;
let screen = 'title';
let staged = false;
let liveInput = null;
let lastStatus = '';
let lastTime = 0;
let elapsed = 0;

function seedFromUrl() {
  const seed = Number(params.get('seed'));
  return Number.isInteger(seed) && seed > 0 ? seed : (Math.random() * 1e9) | 0;
}

function setScreen(next) {
  screen = next;
}

/** Keep the screen-reader status line in step with the garden. */
function announce() {
  const line = state.over
    ? `Harvest Festival! Grade ${state.grade.letter}, ${state.grade.title}. ${state.festival.coins} coins in hand.`
    : `Day ${state.day}, ${state.season}. ${state.coins} coins, level ${state.level}. ${state.message}`;
  if (line !== lastStatus) {
    lastStatus = line;
    statusEl.textContent = line;
  }
}

/** End the day: the garden grows, the weather rolls, the festival may come. */
function sleep() {
  if (screen !== 'play' || state.over) return;
  const result = advanceDay(state);
  playEvents(result.events);
  if (state.over) setScreen('over');
  announce();
}

/** The hooks the input layer calls back into. */
function makeHooks() {
  return {
    screen: () => screen,
    start: () => {
      ensureAudio();
      setScreen('play');
      state.message = 'The garden is yours. Till a bed, plant, water, harvest!';
      state.messageTimer = 5;
    },
    restart: () => {
      // A fresh garden in the same object, so the controls keep working.
      Object.assign(state, newGame(seedFromUrl()));
      staged = false;
      setScreen('play');
      state.message = 'A new season begins. Till a bed, plant, water, harvest!';
      state.messageTimer = 5;
    },
    sleep: () => sleep(),
    toggleHelp: () => setScreen(screen === 'help' ? 'play' : 'help'),
    toggleMute: () => {
      const muted = toggleMute();
      state.message = muted ? 'Sound off.' : 'Sound on.';
      state.messageTimer = 2;
    },
    sound: (events) => playEvents(events),
  };
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_W,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_H,
  };
}

function attachListeners() {
  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = toLogical(event);
    liveInput.handleClick(p.x, p.y);
    announce();
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    liveInput.handleMove(p.x, p.y);
  });
  window.addEventListener('keydown', (event) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    ensureAudio();
    liveInput.keyDown(event.code);
    announce();
  });
  window.addEventListener('keyup', (event) => liveInput.keyUp(event.code));
  window.addEventListener('blur', () => liveInput.keys.clear());
  window.addEventListener('resize', fitCanvas);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}

/** One animation frame: walk, tick the day, draw. */
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
  lastTime = now;
  elapsed += dt;
  if (screen === 'play' && !staged && !state.over) {
    const move = liveInput.moveVector();
    moveGardener(state, move.dx, move.dy, dt);
    const result = tick(state, dt);
    if (result.events !== 0) {
      playEvents(result.events);
      if (state.over) setScreen('over');
      announce();
    }
  }
  render(ctx, state, screen, elapsed);
  requestAnimationFrame(frame);
}

/** Boot: a staged screenshot, or a fresh garden behind the title screen. */
function boot() {
  const shot = params.get('shot');
  if (shot) {
    // A staged screenshot: a fixed seed, the scene played forward by the
    // game's own rules, and the clock frozen so the frame never changes.
    state = freshStagedState();
    screen = stageShot(shot, state).screen;
    staged = true;
  } else {
    state = newGame(seedFromUrl());
    screen = 'title';
  }
  liveInput = createInput(state, makeHooks());
  attachListeners();
  fitCanvas();
  announce();
  requestAnimationFrame(frame);
}

boot();
