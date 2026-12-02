// Sunpetal Acres — tiny garden sounds (game/src/sound.js).
// No audio files: every sound is a few WebAudio oscillators and a noise
// buffer, built once and played on demand. Silence is the default until the
// player presses a key or clicks, which is also what browsers require.

let ctx = null;
let muted = false;

/** Create the audio context on the first user gesture. */
export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freq, at, dur, type, gain) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
  g.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(ctx.currentTime + at);
  osc.stop(ctx.currentTime + at + dur + 0.05);
}

function splash() {
  if (!ctx || muted) return;
  const len = Math.floor(ctx.sampleRate * 0.25);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  const g = ctx.createGain();
  g.gain.value = 0.25;
  src.connect(filter);
  filter.connect(g);
  g.connect(ctx.destination);
  src.start();
}

/** Play the sound for one of the world's event bits. */
export function playEvents(events) {
  if (!ctx || muted) return;
  if (events & 1) {
    // Plant: a soft pop.
    tone(320, 0, 0.12, 'sine', 0.18);
    tone(480, 0.06, 0.1, 'sine', 0.12);
  }
  if (events & 2) splash();
  if (events & 4) {
    // Harvest: a little rising chime, then the coin.
    tone(523, 0, 0.12, 'triangle', 0.2);
    tone(659, 0.08, 0.12, 'triangle', 0.2);
    tone(784, 0.16, 0.18, 'triangle', 0.22);
    tone(1318, 0.26, 0.16, 'sine', 0.14);
  }
  if (events & 8) tone(140, 0, 0.18, 'square', 0.08);
  if (events & 16) {
    // Quest done: a happy arpeggio.
    tone(523, 0, 0.1, 'triangle', 0.18);
    tone(659, 0.09, 0.1, 'triangle', 0.18);
    tone(784, 0.18, 0.1, 'triangle', 0.18);
    tone(1046, 0.27, 0.22, 'triangle', 0.2);
  }
  if (events & 32) {
    // Level up: a bright fanfare.
    tone(392, 0, 0.12, 'triangle', 0.2);
    tone(523, 0.1, 0.12, 'triangle', 0.2);
    tone(659, 0.2, 0.12, 'triangle', 0.2);
    tone(784, 0.3, 0.3, 'triangle', 0.22);
  }
  if (events & 64) {
    tone(900, 0, 0.08, 'sine', 0.1);
    tone(700, 0.08, 0.12, 'sine', 0.1);
  }
  if (events & 128) {
    tone(220, 0, 0.08, 'triangle', 0.14);
    tone(180, 0.07, 0.1, 'triangle', 0.12);
  }
  if (events & 256) {
    // A new day: a gentle morning chord.
    tone(262, 0, 0.3, 'sine', 0.1);
    tone(330, 0.05, 0.3, 'sine', 0.1);
    tone(392, 0.1, 0.35, 'sine', 0.1);
  }
  if (events & 512) {
    // Festival: the full chime.
    [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.2));
  }
}
