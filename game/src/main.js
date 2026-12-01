// Sunny Acres — bootstrap: build the canvas, load a ?shot= scene or a
// fresh game, wire input, and run the draw loop.
import { newGame } from './state.js';
import { render, W, H } from './render.js';
import { attachInput } from './input.js';
import { sceneFor } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 1);

let state = null;
if (shotName) {
  state = sceneFor(shotName, seed);
}
if (!state) state = newGame();

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const statusEl = document.getElementById('status');
function syncStatus() {
  statusEl.textContent = `Day ${state.day} · ${state.message}`;
}

const mouse = attachInput(canvas, state, {
  onAction() {
    const msg = state.message || '';
    if (/Picked|Sold|Bought/.test(msg)) sfx.harvest();
    else if (/Splish|watered/.test(msg)) sfx.water();
    else if (/tucked|seeds in/.test(msg)) sfx.plant();
    else if (/Day \d+/.test(msg)) sfx.day();
    syncStatus();
    render(ctx, state, mouse);
  },
  onRestart() {
    // Mutate the same object in place: input handlers closed over it.
    const fresh = newGame();
    for (const k of Object.keys(fresh)) state[k] = fresh[k];
    syncStatus();
    render(ctx, state, mouse);
  },
});

// Staged screenshots need a fixed pretend-cursor on the grass strip below
// the beds so the watering can shows in hand without covering any label;
// real players move their own mouse.
if (shotName) {
  mouse.x = 440;
  mouse.y = 625;
  mouse.inside = true;
  state.selectedPlot = 1;
}

function frame() {
  render(ctx, state, mouse);
  requestAnimationFrame(frame);
}
frame();

// Signal the screenshot runner that the first frame is painted.
window.__shotReady = true;
syncStatus();
