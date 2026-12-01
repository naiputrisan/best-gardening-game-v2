// Sunny Acres — game state: one object holds the whole garden.
// Nothing here draws or listens; it only describes what is true.
import { CROP_IDS } from './crops.js';

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 150;
export const COLS = 4;
export const ROWS = 3;

export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, dryDays: 0, withered: false };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) plots.push(emptyPlot());
  const seeds = {};
  for (const id of CROP_IDS) seeds[id] = 3;
  const harvest = {};
  for (const id of CROP_IDS) harvest[id] = 0;
  return {
    day: 1,
    coins: 12,
    earned: 0,
    seeds,
    harvest,
    plots,
    tool: 'can', // can | hand | shovel | seed:<cropId>
    weather: 'sunny', // sunny | cloudy | rainy
    weatherNote: 'A bright morning over Sunny Acres.',
    message: 'Plant some seeds, water them, and harvest before Winter ends!',
    over: false,
    won: false,
    selectedPlot: -1,
    soldToday: 0,
  };
}

// Coins the player still needs to reach the goal.
export function coinsToGoal(state) {
  return Math.max(0, GOAL_COINS - state.earned);
}

export function totalHarvest(state) {
  return Object.values(state.harvest).reduce((a, b) => a + b, 0);
}

export function totalSeeds(state) {
  return Object.values(state.seeds).reduce((a, b) => a + b, 0);
}
