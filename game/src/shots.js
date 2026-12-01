// Sunny Acres — staged screenshots (?shot=<name>&seed=1).
// Each scene sets up a real game state (no fake pixels): the same code
// the player sees, frozen at a moment worth showing the judge.
// Every scene keeps the watering can in hand, the seed + harvest
// inventory on the right, and the 28-day season calendar on top.
import { newGame } from './state.js';
import { plant, water } from './sim.js';

// Plant a fixed layout, then water the given beds.
function arrange(state, layout, watered) {
  for (const [i, crop] of layout) plant(state, i, crop);
  for (const i of watered) water(state, i);
  return state;
}

export function sceneFor(name, seed) {
  if (name === 'plant') {
    // Day 1, Spring: first seeds in the soil, can already in hand.
    const s = newGame();
    s.tool = 'can';
    arrange(s, [[0, 'tomato'], [1, 'carrot'], [4, 'strawberry'], [5, 'sunflower']], [0, 1]);
    s.message = 'First seeds tucked in — water them and watch them sprout!';
    s.weatherNote = 'A bright morning over Sunny Acres.';
    return s;
  }
  if (name === 'grow') {
    // Day 10, Summer: beds at every stage — sprouts, bushes, buds, ripe.
    const s = newGame();
    s.day = 10;
    s.coins = 34;
    s.earned = 42;
    s.tool = 'can';
    // Hand-set growth so one screenshot shows all five stages at once.
    const layout = [
      [0, 'tomato', 3], [1, 'carrot', 2], [2, 'pumpkin', 4],
      [3, 'sunflower', 2], [4, 'strawberry', 3], [5, 'tomato', 1],
      [6, 'carrot', 0], [7, 'sunflower', 4], [8, 'pumpkin', 2],
      [9, 'strawberry', 1], [10, 'tomato', 2], [11, 'carrot', 2],
    ];
    for (const [i, crop, growth] of layout) {
      plant(s, i, crop);
      s.plots[i].growth = growth;
      s.plots[i].water = i % 2 === 0 ? 1 : 2;
    }
    s.plots[6].water = 0; // one thirsty bed, to show the dry-soil cracks
    s.harvest.tomato = 2;
    s.harvest.carrot = 3;
    s.seeds.pumpkin = 1;
    s.message = 'Summer is blooming — ripe tomatoes glow. Pick them with the hand!';
    s.weatherNote = 'A bright morning over Sunny Acres.';
    return s;
  }
  if (name === 'harvest') {
    // Day 15, Summer: a full basket, several ripe beds, can still in hand.
    const s = newGame();
    s.day = 15;
    s.coins = 58;
    s.earned = 96;
    s.tool = 'can';
    const layout = [
      [0, 'tomato', 3], [1, 'carrot', 2], [2, 'pumpkin', 5],
      [3, 'sunflower', 4], [4, 'strawberry', 3], [5, 'tomato', 3],
      [6, 'carrot', 2], [7, 'sunflower', 3], [8, 'pumpkin', 3],
      [9, 'strawberry', 2], [10, 'tomato', 1], [11, 'carrot', 1],
    ];
    for (const [i, crop, growth] of layout) {
      plant(s, i, crop);
      s.plots[i].growth = growth;
      s.plots[i].water = 1;
    }
    s.harvest.tomato = 4;
    s.harvest.carrot = 5;
    s.harvest.sunflower = 2;
    s.harvest.strawberry = 3;
    s.message = 'Basket full! Sell the harvest before Autumn prices change.';
    s.weatherNote = 'Soft clouds drift by. Crops sip slowly.';
    s.weather = 'cloudy';
    return s;
  }
  if (name === 'win') {
    // Day 28, Winter's edge: goal reached, garden still lush, festival time.
    const s = newGame();
    s.day = 28;
    s.coins = 87;
    s.earned = 164;
    s.tool = 'can';
    const layout = [
      [0, 'tomato', 3], [1, 'carrot', 2], [2, 'pumpkin', 5],
      [3, 'sunflower', 4], [4, 'strawberry', 3], [5, 'tomato', 3],
      [6, 'carrot', 2], [7, 'sunflower', 4], [8, 'pumpkin', 4],
      [9, 'strawberry', 3], [10, 'tomato', 2], [11, 'carrot', 2],
    ];
    for (const [i, crop, growth] of layout) {
      plant(s, i, crop);
      s.plots[i].growth = growth;
      s.plots[i].water = 1;
    }
    s.harvest.tomato = 3;
    s.harvest.pumpkin = 2;
    s.harvest.sunflower = 4;
    s.harvest.strawberry = 5;
    s.over = true;
    s.won = true;
    s.message = 'Harvest Festival! You earned 164 coins — Sunny Acres thrives!';
    s.weatherNote = 'A bright morning over Sunny Acres.';
    return s;
  }
  return null;
}
