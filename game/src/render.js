// Sunny Acres — everything the player sees, drawn on one canvas.
// Layout (1280x720): top bar with calendar, garden beds left, toolbelt
// and inventory panel right, message strip along the bottom.
import { CROPS, CROP_IDS, stageOf, isRipe, sellPrice } from './crops.js';
import {
  SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, COLS, ROWS,
  seasonOf, dayInSeason, coinsToGoal, totalHarvest,
} from './state.js';

export const W = 1280;
export const H = 720;

const BED_W = 196;
const BED_H = 158;
const BED_GAP_X = 14;
const BED_GAP_Y = 16;
const GARDEN_X = 32;
const GARDEN_Y = 92;
const PANEL_X = 888;
const PANEL_W = 360;

const SEASON_COLORS = {
  Spring: '#69db7c',
  Summer: '#ffd43b',
  Autumn: '#ffa94d',
  Winter: '#74c0fc',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bedRect(col, row) {
  return {
    x: GARDEN_X + col * (BED_W + BED_GAP_X),
    y: GARDEN_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function bedAt(px, py) {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const b = bedRect(c, r);
      if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
        return r * COLS + c;
      }
    }
  }
  return -1;
}

// ---- plants ---------------------------------------------------------------

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlant(ctx, cx, baseY, crop, stage, withered) {
  const leaf = withered ? '#8d6b3d' : crop.leaf;
  const fruit = withered ? '#7a5a34' : crop.fruit;
  ctx.strokeStyle = withered ? '#8d6b3d' : '#2b8a3e';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (stage === 0) {
    // Seeds just sown: three little dots in the soil.
    ctx.fillStyle = '#5c3d24';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const stemH = [0, 26, 44, 58, 62][stage];
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 4, baseY - stemH * 0.6, cx, baseY - stemH);
  ctx.stroke();
  if (stage === 1) {
    drawLeaf(ctx, cx, baseY - 16, 22, -0.7, leaf);
    drawLeaf(ctx, cx, baseY - 16, 22, 0.7, leaf);
    return;
  }
  drawLeaf(ctx, cx - 4, baseY - stemH * 0.55, 30, -0.9, leaf);
  drawLeaf(ctx, cx + 4, baseY - stemH * 0.55, 30, 0.9, leaf);
  drawLeaf(ctx, cx, baseY - stemH * 0.8, 26, -0.2, leaf);
  if (stage === 2) return;
  if (stage === 3) {
    // Buds / flowers before fruit.
    ctx.fillStyle = crop.id === 'sunflower' ? '#fff3bf' : '#ffffff';
    for (const [dx, dy] of [[-12, -stemH - 4], [10, -stemH - 10], [0, -stemH - 16]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY + dy, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Ripe: the crop itself, drawn per kind.
  const top = baseY - stemH;
  ctx.fillStyle = fruit;
  if (crop.id === 'tomato') {
    for (const [dx, dy, r] of [[-14, -8, 11], [12, -14, 12], [0, -2, 10]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, top + dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c92a2a';
      ctx.beginPath();
      ctx.arc(cx + dx - 3, top + dy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fruit;
    }
  } else if (crop.id === 'carrot') {
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx - 7, baseY - 26);
      ctx.lineTo(cx + dx + 7, baseY - 26);
      ctx.lineTo(cx + dx, baseY - 4);
      ctx.closePath();
      ctx.fill();
    }
    drawLeaf(ctx, cx - 10, baseY - 30, 20, -0.5, leaf);
    drawLeaf(ctx, cx + 10, baseY - 30, 20, 0.5, leaf);
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx, top - 6, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9480f';
    ctx.lineWidth = 2;
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * 0.4, top - 6, 6, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = '#fab005';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 16, top - 8 + Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5c3d24';
    ctx.beginPath();
    ctx.arc(cx, top - 8, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.id === 'strawberry') {
    for (const [dx, dy] of [[-14, -6], [12, -12], [0, -2]]) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.moveTo(cx + dx, top + dy + 8);
      ctx.quadraticCurveTo(cx + dx - 9, top + dy - 2, cx + dx, top + dy - 8);
      ctx.quadraticCurveTo(cx + dx + 9, top + dy - 2, cx + dx, top + dy + 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx + dx - 3, top + dy - 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A ripe crop glows a little so the player can spot it at a glance.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, top - 8, 42, 0, Math.PI * 2);
  ctx.stroke();
}

// ---- beds -----------------------------------------------------------------

function drawBed(ctx, state, i) {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const b = bedRect(col, row);
  const plot = state.plots[i];
  const selected = state.selectedPlot === i;

  // Wooden frame + soil.
  ctx.fillStyle = '#8d5a2b';
  rr(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 12);
  ctx.fill();
  const dry = plot.crop && plot.water === 0 && !plot.withered;
  ctx.fillStyle = dry ? '#a97b4f' : plot.water > 0 ? '#6b4423' : '#8a5a33';
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.fill();
  // Soil rows, kept clear of the bed label at the top.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = b.y + 52; y < b.y + b.h - 8; y += 30) {
    ctx.beginPath();
    ctx.moveTo(b.x + 10, y);
    ctx.lineTo(b.x + b.w - 10, y);
    ctx.stroke();
  }
  if (selected) {
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 4;
    rr(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 12);
    ctx.stroke();
  }

  const cx = b.x + b.w / 2;
  const baseY = b.y + b.h - 26;
  if (!plot.crop) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', cx, b.y + 24);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.font = '11px sans-serif';
    ctx.fillText('pick a seed, then click', cx, b.y + 42);
    return;
  }
  const crop = CROPS[plot.crop];
  const stage = stageOf(plot);
  drawPlant(ctx, cx, baseY, crop, stage, plot.withered);

  // Water drops show moisture, tucked in the top-right corner.
  if (plot.water > 0 && !plot.withered) {
    ctx.fillStyle = '#4dabf7';
    for (let d = 0; d < plot.water; d++) {
      const dx = b.x + b.w - 18 - d * 18;
      ctx.beginPath();
      ctx.moveTo(dx, b.y + 8);
      ctx.quadraticCurveTo(dx - 6, b.y + 18, dx, b.y + 22);
      ctx.quadraticCurveTo(dx + 6, b.y + 18, dx, b.y + 8);
      ctx.fill();
    }
  }
  if (dry) {
    ctx.strokeStyle = 'rgba(60,30,10,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(b.x + 20, b.y + b.h - 14);
    ctx.lineTo(b.x + 34, b.y + b.h - 26);
    ctx.lineTo(b.x + 30, b.y + b.h - 36);
    ctx.moveTo(b.x + b.w - 24, b.y + b.h - 12);
    ctx.lineTo(b.x + b.w - 40, b.y + b.h - 24);
    ctx.stroke();
  }

  // Label: crop, stage, ripe flag.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = plot.withered ? '#ffd8a8' : '#fff';
  const label = plot.withered
    ? `${crop.emoji} ${crop.name} — withered!`
    : isRipe(plot)
      ? `${crop.emoji} ${crop.name} — RIPE!`
      : `${crop.emoji} ${crop.name} · day ${Math.min(crop.growDays, Math.floor(plot.growth) + 1)}/${crop.growDays}`;
  ctx.fillText(label, b.x + 10, b.y + 18);
  if (isRipe(plot) && !plot.withered) {
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('✋ pick!', b.x + b.w - 10, b.y + b.h - 10);
  }
}

// ---- top bar: title, coins, season calendar -------------------------------

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2b6cb0';
  ctx.fillRect(0, 0, W, 70);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('☀️ Sunny Acres', 24, 32);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#d0ebff';
  ctx.fillText('a little gardening game', 24, 52);

  // Coins + goal.
  ctx.textAlign = 'right';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd43b';
  ctx.fillText(`🪙 ${state.coins} coins`, 1248, 30);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#fff';
  const left = coinsToGoal(state);
  ctx.fillText(left > 0 ? `Goal: ${GOAL_COINS} coins by Day ${TOTAL_DAYS} — ${left} to go` : '🎉 Goal reached!', 1248, 52);

  // Season calendar: 28 day cells, 4 seasons of 7.
  const calX = 330;
  const calY = 14;
  const cell = 22;
  const gap = 3;
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = '#fff';
  const season = seasonOf(state.day);
  ctx.fillText(`${season} · Day ${state.day} of ${TOTAL_DAYS} (${dayInSeason(state.day)}/7)`, calX, calY - 2 + 12);
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOf(d);
    const x = calX + (d - 1) * (cell + gap);
    const y = calY + 16;
    ctx.fillStyle = d === state.day ? '#ffffff' : SEASON_COLORS[s];
    rr(ctx, x, y, cell, cell, 5);
    ctx.fill();
    if (d === state.day) {
      ctx.strokeStyle = '#e8590c';
      ctx.lineWidth = 3;
      rr(ctx, x, y, cell, cell, 5);
      ctx.stroke();
    }
    ctx.fillStyle = d === state.day ? '#1971c2' : 'rgba(0,0,0,0.55)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cell / 2, y + 15);
  }
  ctx.textAlign = 'left';
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#d0ebff';
  let lx = calX;
  for (const s of SEASONS) {
    ctx.fillStyle = SEASON_COLORS[s];
    ctx.fillRect(lx, calY + 42, 10, 10);
    ctx.fillStyle = '#d0ebff';
    ctx.fillText(s, lx + 14, calY + 51);
    lx += 62;
  }
}

// ---- right panel: tools, inventory, buttons -------------------------------

export const PANEL_BUTTONS = { nextDay: null, sellAll: null, help: null };
export const TOOL_ROWS = []; // filled by drawPanel: {kind, id, x, y, w, h, label}

function drawPanel(ctx, state) {
  TOOL_ROWS.length = 0;
  ctx.fillStyle = '#fff8e1';
  rr(ctx, PANEL_X, 80, PANEL_W, 572, 14);
  ctx.fill();
  ctx.strokeStyle = '#e9c46a';
  ctx.lineWidth = 2;
  rr(ctx, PANEL_X, 80, PANEL_W, 572, 14);
  ctx.stroke();

  let y = 80;
  ctx.fillStyle = '#5c3d24';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧰 Toolbelt — click to pick', PANEL_X + 16, y + 26);
  y += 36;

  // Seed packets, one row each: emoji, name, seeds owned, price, buy button.
  for (const id of CROP_IDS) {
    const crop = CROPS[id];
    const selected = state.tool === `seed:${id}`;
    const rowH = 32;
    if (selected) {
      ctx.fillStyle = '#ffe066';
      rr(ctx, PANEL_X + 10, y, PANEL_W - 20, rowH, 8);
      ctx.fill();
    }
    ctx.fillStyle = '#5c3d24';
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'left';
    const bonus = crop.season === seasonOf(state.day) ? ' ★1.5×' : '';
    ctx.fillText(`${crop.emoji} ${crop.name}${bonus}`, PANEL_X + 18, y + 21);
    ctx.textAlign = 'right';
    ctx.fillText(`🌱 ×${state.seeds[id]}`, PANEL_X + PANEL_W - 96, y + 21);
    ctx.fillStyle = '#1971c2';
    ctx.fillText(`buy ${crop.seedCost}c`, PANEL_X + PANEL_W - 18, y + 21);
    TOOL_ROWS.push({ kind: 'seed', id, x: PANEL_X + 10, y, w: PANEL_W - 20, h: rowH, label: crop.name });
    TOOL_ROWS.push({ kind: 'buy', id, x: PANEL_X + PANEL_W - 100, y, w: 84, h: rowH, label: `buy ${crop.name}` });
    y += rowH + 4;
  }

  // Watering can / harvest hand / shovel.
  const tools = [
    { kind: 'can', label: '💧 Watering Can  (6)', hint: 'water a bed' },
    { kind: 'hand', label: '✋ Harvest Hand  (7)', hint: 'pick ripe crops' },
    { kind: 'shovel', label: '⛏️ Shovel  (8)', hint: 'clear a bed' },
  ];
  for (const t of tools) {
    const selected = state.tool === t.kind;
    if (selected) {
      ctx.fillStyle = '#a5d8ff';
      rr(ctx, PANEL_X + 10, y, PANEL_W - 20, 30, 8);
      ctx.fill();
    }
    ctx.fillStyle = '#5c3d24';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.label, PANEL_X + 18, y + 20);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#868e96';
    ctx.textAlign = 'right';
    ctx.fillText(t.hint, PANEL_X + PANEL_W - 18, y + 20);
    TOOL_ROWS.push({ kind: t.kind, id: t.kind, x: PANEL_X + 10, y, w: PANEL_W - 20, h: 30, label: t.label });
    y += 34;
  }

  // Inventory: seeds + harvest basket.
  y += 4;
  ctx.fillStyle = '#5c3d24';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest basket', PANEL_X + 16, y + 16);
  y += 24;
  ctx.font = '14px sans-serif';
  let anyHarvest = false;
  for (const id of CROP_IDS) {
    const n = state.harvest[id];
    if (n <= 0) continue;
    anyHarvest = true;
    const crop = CROPS[id];
    const price = sellPrice(id, seasonOf(state.day));
    ctx.fillStyle = '#5c3d24';
    ctx.fillText(`${crop.emoji} ${crop.name} ×${n} — sells ${price}c each`, PANEL_X + 18, y + 12);
    y += 18;
  }
  if (!anyHarvest) {
    ctx.fillStyle = '#868e96';
    ctx.fillText('Nothing harvested yet — ripe crops glow!', PANEL_X + 18, y + 12);
    y += 18;
  }
  ctx.fillStyle = '#5c3d24';
  ctx.font = '13px sans-serif';
  ctx.fillText(`Seeds in pocket: ${CROP_IDS.map((id) => `${CROPS[id].emoji}×${state.seeds[id]}`).join('  ')}`, PANEL_X + 18, y + 12);
  y += 28;

  // Buttons.
  const bw = (PANEL_W - 32) / 2;
  ctx.fillStyle = '#2f9e44';
  rr(ctx, PANEL_X + 16, y, bw - 6, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 Next Day (N)', PANEL_X + 16 + (bw - 6) / 2, y + 28);
  PANEL_BUTTONS.nextDay = { x: PANEL_X + 16, y, w: bw - 6, h: 44 };
  ctx.fillStyle = totalHarvest(state) > 0 ? '#e8590c' : '#adb5bd';
  rr(ctx, PANEL_X + 16 + bw, y, bw - 6, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('💰 Sell All (S)', PANEL_X + 16 + bw + (bw - 6) / 2, y + 28);
  PANEL_BUTTONS.sellAll = { x: PANEL_X + 16 + bw, y, w: bw - 6, h: 44 };
  y += 52;
  ctx.fillStyle = '#868e96';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Keys 1–5 pick seeds · 6 can · 7 hand · 8 shovel', PANEL_X + 16, y + 12);
  ctx.fillText('Rain waters beds free. Dry beds wither in 2 days.', PANEL_X + 16, y + 30);
}

// ---- watering can cursor + overlays ---------------------------------------

function drawCursorCan(ctx, state, mouse) {
  if (state.tool !== 'can' || !mouse.inside) return;
  const x = mouse.x;
  const y = mouse.y;
  ctx.save();
  ctx.translate(x, y);
  // Simple watering can: body, spout, handle, drops.
  ctx.fillStyle = '#4dabf7';
  rr(ctx, -16, -12, 30, 22, 6);
  ctx.fill();
  ctx.strokeStyle = '#1971c2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, -4);
  ctx.lineTo(30, 6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-16, -2, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#74c0fc';
  for (const [dx, dy] of [[30, 12], [36, 18], [26, 20]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, x + 10, y - 34, 118, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('💧 watering can', x + 16, y - 20);
}

function drawEndOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e1';
  rr(ctx, 340, 190, 600, 300, 18);
  ctx.fill();
  ctx.fillStyle = '#2b8a3e';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.won ? '🎉 Harvest Festival!' : '🌧️ Season Over', 640, 260);
  ctx.fillStyle = '#5c3d24';
  ctx.font = '18px sans-serif';
  ctx.fillText(`You earned ${state.earned} coins in ${TOTAL_DAYS} days.`, 640, 310);
  ctx.fillText(state.won
    ? `Goal of ${GOAL_COINS} coins reached — Sunny Acres thrives!`
    : `Goal was ${GOAL_COINS} coins — so close! Plant earlier next time.`, 640, 340);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#868e96';
  ctx.fillText('Press R to play again', 640, 400);
  ctx.fillStyle = '#2f9e44';
  rr(ctx, 540, 430, 200, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('↻ Play Again (R)', 640, 458);
}

// ---- main entry ------------------------------------------------------------

export function render(ctx, state, mouse) {
  // Sky + grass.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#a5d8ff');
  sky.addColorStop(0.12, '#d0ebff');
  sky.addColorStop(0.13, '#8ac926');
  sky.addColorStop(1, '#5aa843');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Sun + clouds.
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(1180, 40, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[180, 84, 1], [700, 78, 0.8]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 24 * s, cy + 4, 26 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTopBar(ctx, state);
  for (let i = 0; i < state.plots.length; i++) drawBed(ctx, state, i);
  drawPanel(ctx, state);

  // Message strip.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, 24, 656, 1232, 44, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  const weatherIcon = state.weather === 'rainy' ? '🌧️' : state.weather === 'cloudy' ? '⛅' : '☀️';
  ctx.fillText(`${weatherIcon} ${state.weatherNote}  —  ${state.message}`, 40, 684);

  drawCursorCan(ctx, state, mouse);
  if (state.over) drawEndOverlay(ctx, state);
  // The can stays visible even over the end overlay: it is the tool in hand.
  if (state.over) drawCursorCan(ctx, state, mouse);
}
