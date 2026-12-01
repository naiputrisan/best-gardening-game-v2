// Sunny Acres — crop catalogue.
// One crop, one row: how long it takes to ripen, how thirsty it is,
// what it sells for, and which season pays extra for it.
export const CROPS = {
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    growDays: 3,
    waterPerDay: 1,
    sell: 6,
    seedCost: 2,
    season: 'Summer',
    leaf: '#2f9e44',
    fruit: '#e03131',
    blurb: 'Fast and reliable. Loves Summer sun.',
  },
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    emoji: '🥕',
    growDays: 2,
    waterPerDay: 1,
    sell: 4,
    seedCost: 1,
    season: 'Spring',
    leaf: '#40c057',
    fruit: '#fd7e14',
    blurb: 'Quickest crop of all. Pays best in Spring.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    emoji: '🎃',
    growDays: 5,
    waterPerDay: 2,
    sell: 12,
    seedCost: 4,
    season: 'Autumn',
    leaf: '#2b8a3e',
    fruit: '#f76707',
    blurb: 'Slow, thirsty, worth a fortune in Autumn.',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    emoji: '🌻',
    growDays: 4,
    waterPerDay: 1,
    sell: 9,
    seedCost: 3,
    season: 'Summer',
    leaf: '#2f9e44',
    fruit: '#fab005',
    blurb: 'Tall and cheerful. A Summer showpiece.',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    emoji: '🍓',
    growDays: 3,
    waterPerDay: 1,
    sell: 5,
    seedCost: 3,
    season: 'Spring',
    leaf: '#37b24d',
    fruit: '#f06595',
    blurb: 'Keeps fruiting: harvest it again and again.',
    regrows: true,
  },
};

export const CROP_IDS = Object.keys(CROPS);

export function cropById(id) {
  return CROPS[id] || null;
}

// Growth stages shown on a plot: 0 seed, 1 sprout, 2 bush, 3 budding, 4 ripe.
export function stageOf(plot) {
  if (!plot.crop) return 0;
  const crop = CROPS[plot.crop];
  const frac = Math.min(1, plot.growth / crop.growDays);
  if (frac >= 1) return 4;
  if (frac >= 0.66) return 3;
  if (frac >= 0.33) return 2;
  if (frac > 0) return 1;
  return 0;
}

export function isRipe(plot) {
  if (!plot.crop) return false;
  return plot.growth >= CROPS[plot.crop].growDays;
}

// A crop in its favourite season sells for 1.5x (rounded up).
export function sellPrice(cropId, season) {
  const crop = CROPS[cropId];
  const bonus = crop.season === season ? 1.5 : 1;
  return Math.ceil(crop.sell * bonus);
}
