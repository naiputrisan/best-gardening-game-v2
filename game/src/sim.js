// Sunny Acres — the simulation: planting, watering, days passing.
// Every rule that makes the garden live or die lives here.
import { CROPS, isRipe, sellPrice } from './crops.js';
import { TOTAL_DAYS, GOAL_COINS, emptyPlot, seasonOf } from './state.js';

const WEATHERS = [
  { kind: 'sunny', weight: 5, note: 'A bright morning over Sunny Acres.' },
  { kind: 'cloudy', weight: 3, note: 'Soft clouds drift by. Crops sip slowly.' },
  { kind: 'rainy', weight: 2, note: 'Rain! Every bed is watered for free.' },
];

function pickWeather(rng) {
  const total = WEATHERS.reduce((a, w) => a + w.weight, 0);
  let roll = rng() * total;
  for (const w of WEATHERS) {
    roll -= w.weight;
    if (roll <= 0) return w;
  }
  return WEATHERS[0];
}

// Plant one seed of cropId into plot i. Returns a message for the player.
export function plant(state, i, cropId) {
  const plot = state.plots[i];
  if (!plot || plot.crop) return 'That bed is already planted.';
  if (state.seeds[cropId] <= 0) return `No ${CROPS[cropId].name} seeds left — buy more!`;
  state.seeds[cropId]--;
  state.plots[i] = { crop: cropId, growth: 0, water: 0, dryDays: 0, withered: false };
  return `${CROPS[cropId].name} seeds tucked into bed ${i + 1}. Water them!`;
}

export function water(state, i) {
  const plot = state.plots[i];
  if (!plot || !plot.crop) return 'Nothing planted there to water.';
  if (plot.withered) return 'That plant withered. Clear it with the shovel.';
  if (plot.water >= 2) return 'That bed is already soaked.';
  plot.water = Math.min(2, plot.water + 1);
  plot.dryDays = 0;
  return `Splish! Bed ${i + 1} is watered.`;
}

export function harvestPlot(state, i) {
  const plot = state.plots[i];
  if (!plot || !plot.crop) return 'Nothing to pick there.';
  if (plot.withered) return 'Withered — clear it with the shovel first.';
  if (!isRipe(plot)) return 'Not ripe yet — give it another day or two.';
  const crop = CROPS[plot.crop];
  state.harvest[plot.crop]++;
  if (crop.regrows) {
    // Strawberries fruit again: back to budding, ready in one more day.
    plot.growth = Math.max(0, crop.growDays - 1);
    return `Picked a ${crop.name}! It will fruit again tomorrow.`;
  }
  state.plots[i] = emptyPlot();
  return `Picked a ripe ${crop.name}! Sell it from the basket.`;
}

export function clearPlot(state, i) {
  const plot = state.plots[i];
  if (!plot || (!plot.crop && !plot.withered)) return 'That bed is already empty.';
  state.plots[i] = emptyPlot();
  return `Bed ${i + 1} cleared and ready for planting.`;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) return `Need ${crop.seedCost} coins for ${crop.name} seeds.`;
  state.coins -= crop.seedCost;
  state.seeds[cropId]++;
  return `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
}

// Sell everything in the harvest basket at today's prices.
export function sellAll(state) {
  const season = seasonOf(state.day);
  let gained = 0;
  let count = 0;
  for (const id of Object.keys(state.harvest)) {
    const n = state.harvest[id];
    if (n <= 0) continue;
    gained += n * sellPrice(id, season);
    count += n;
    state.harvest[id] = 0;
  }
  if (count === 0) return 'Basket is empty — harvest something first!';
  state.coins += gained;
  state.earned += gained;
  state.soldToday += gained;
  return `Sold ${count} harvest for ${gained} coins!`;
}

// One night passes: crops grow if watered, dry out if not, rain helps.
export function advanceDay(state, rng = Math.random) {
  if (state.over) return;
  const weather = pickWeather(rng);
  state.weather = weather.kind;
  state.weatherNote = weather.note;
  state.soldToday = 0;
  const rainy = weather.kind === 'rainy';
  const season = seasonOf(state.day);
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered) continue;
    const crop = CROPS[plot.crop];
    if (rainy) plot.water = 2;
    if (plot.water > 0) {
      // Watered beds grow; Winter growth is slow (every other day).
      const slow = season === 'Winter' && state.day % 2 === 0;
      if (!slow) plot.growth = Math.min(crop.growDays, plot.growth + 1);
      plot.water = Math.max(0, plot.water - crop.waterPerDay);
      plot.dryDays = 0;
    } else {
      plot.dryDays++;
      if (plot.dryDays >= 2) {
        plot.withered = true;
        plot.growth = Math.max(0, plot.growth - 1);
      }
    }
  }
  state.day++;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.earned >= GOAL_COINS;
    state.message = state.won
      ? `Harvest Festival! You earned ${state.earned} coins — Sunny Acres thrives!`
      : `Winter is over. You earned ${state.earned} of ${GOAL_COINS} coins — try again!`;
    return;
  }
  state.message = rainy
    ? `Day ${state.day} — rain watered every bed for free!`
    : `Day ${state.day} of ${TOTAL_DAYS} — ${season}. Don't let beds dry out!`;
}
