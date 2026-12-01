// Sunny Acres — mouse and keyboard: pick a tool, click a bed or a button.
// Panel geometry comes from render.js (TOOL_ROWS, PANEL_BUTTONS).
import { CROP_IDS } from './crops.js';
import { plant, water, harvestPlot, clearPlot, buySeed, sellAll, advanceDay } from './sim.js';
import { bedAt, TOOL_ROWS, PANEL_BUTTONS } from './render.js';

export function attachInput(canvas, state, hooks) {
  const mouse = { x: 0, y: 0, inside: false };

  function toolName() {
    if (state.tool === 'can') return 'Watering Can';
    if (state.tool === 'hand') return 'Harvest Hand';
    if (state.tool === 'shovel') return 'Shovel';
    return 'Seeds';
  }

  function useToolOnBed(i) {
    let msg;
    if (state.tool === 'can') msg = water(state, i);
    else if (state.tool === 'hand') msg = harvestPlot(state, i);
    else if (state.tool === 'shovel') msg = clearPlot(state, i);
    else msg = plant(state, i, state.tool.slice(5));
    state.message = msg;
    hooks.onAction();
  }

  function inBox(b, x, y) {
    return b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  }

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    mouse.inside = true;
    state.selectedPlot = bedAt(mouse.x, mouse.y);
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
    state.selectedPlot = -1;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    if (state.over) {
      // Any click on the end screen restarts.
      if (x >= 540 && x <= 740 && y >= 430 && y <= 474) hooks.onRestart();
      return;
    }
    if (inBox(PANEL_BUTTONS.nextDay, x, y)) {
      advanceDay(state);
      hooks.onAction();
      return;
    }
    if (inBox(PANEL_BUTTONS.sellAll, x, y)) {
      state.message = sellAll(state);
      hooks.onAction();
      return;
    }
    // Tool rows are checked last-wins so a buy button beats its seed row.
    for (let k = TOOL_ROWS.length - 1; k >= 0; k--) {
      const row = TOOL_ROWS[k];
      if (!inBox(row, x, y)) continue;
      if (row.kind === 'buy') {
        state.message = buySeed(state, row.id);
      } else if (row.kind === 'seed') {
        state.tool = `seed:${row.id}`;
        state.message = `${row.label} seeds in hand — click an empty bed.`;
      } else {
        state.tool = row.kind;
        state.message = `${toolName()} in hand.`;
      }
      hooks.onAction();
      return;
    }
    const bed = bedAt(x, y);
    if (bed >= 0) useToolOnBed(bed);
  });

  window.addEventListener('keydown', (e) => {
    if (state.over) {
      if (e.key === 'r' || e.key === 'R') hooks.onRestart();
      return;
    }
    const k = e.key.toLowerCase();
    const seedIndex = ['1', '2', '3', '4', '5'].indexOf(k);
    if (seedIndex >= 0) {
      state.tool = `seed:${CROP_IDS[seedIndex]}`;
      state.message = 'Seed packet in hand — click an empty bed.';
    } else if (k === '6') {
      state.tool = 'can';
      state.message = 'Watering can in hand.';
    } else if (k === '7') {
      state.tool = 'hand';
      state.message = 'Harvest hand ready — click a ripe crop.';
    } else if (k === '8') {
      state.tool = 'shovel';
      state.message = 'Shovel ready — click a bed to clear it.';
    } else if (k === 'n') {
      advanceDay(state);
    } else if (k === 's') {
      state.message = sellAll(state);
    } else {
      return;
    }
    hooks.onAction();
    e.preventDefault();
  });

  return mouse;
}
