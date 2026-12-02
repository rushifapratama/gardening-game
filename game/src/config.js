// Sprout Hollow: every number the garden runs on. Crops, seasons, prices and
// the tuning of growth, water and the calendar live here and nowhere else,
// so balancing the game means editing this file alone.

/** Logical canvas size the renderer scales to the window. */
export const VIEW = { width: 1280, height: 720 };

/** Days in one season; four seasons make one year. */
export const DAYS_PER_SEASON = 5;

/** Starting coins for a new garden. */
export const START_COINS = 40;

/** The four seasons, in year order, with the palette each one paints. */
export const SEASONS = [
  { id: 'spring', name: 'Spring', skyTop: '#bfe8ff', skyBottom: '#eafbe7', accent: '#ff9ecf', leaf: '#7ed957' },
  { id: 'summer', name: 'Summer', skyTop: '#8fd4ff', skyBottom: '#fff3c4', accent: '#ffb703', leaf: '#2f9e44' },
  { id: 'autumn', name: 'Autumn', skyTop: '#ffd9a0', skyBottom: '#ffe9c9', accent: '#e76f51', leaf: '#d9480f' },
  { id: 'winter', name: 'Winter', skyTop: '#cdd8ea', skyBottom: '#f2f5fa', accent: '#74c0fc', leaf: '#5c7cfa' },
];

/**
 * One crop: how long it takes to ripen (in watered days), what a seed costs,
 * what a harvest sells for, which season it loves and which it hates, and the
 * colours its leaves and fruit wear at every growth stage.
 */
export const CROPS = [
  {
    id: 'lettuce', name: 'Lettuce', key: '1', seedPrice: 3, sellPrice: 7, daysToRipe: 2,
    favourite: 'spring', hates: 'winter', hardy: false,
    leaf: '#69b34c', leafDark: '#3e7d2e', fruit: '#8ce99a', fruitShape: 'ball',
    blurb: 'Quick and leafy. Loves spring.',
  },
  {
    id: 'carrot', name: 'Carrot', key: '2', seedPrice: 5, sellPrice: 11, daysToRipe: 3,
    favourite: 'spring', hates: 'summer', hardy: true,
    leaf: '#40c057', leafDark: '#2b8a3e', fruit: '#fd7e14', fruitShape: 'root',
    blurb: 'Hardy roots, even in the cold.',
  },
  {
    id: 'strawberry', name: 'Strawberry', key: '3', seedPrice: 8, sellPrice: 15, daysToRipe: 3,
    favourite: 'spring', hates: 'winter', hardy: false,
    leaf: '#2f9e44', leafDark: '#1f6b2e', fruit: '#fa5252', fruitShape: 'berry',
    blurb: 'Sweet red berries, spring to summer.',
  },
  {
    id: 'tomato', name: 'Tomato', key: '4', seedPrice: 10, sellPrice: 19, daysToRipe: 4,
    favourite: 'summer', hates: 'winter', hardy: false,
    leaf: '#37b24d', leafDark: '#237a31', fruit: '#e03131', fruitShape: 'round',
    blurb: 'Sun-lover. Best under summer skies.',
  },
  {
    id: 'sunflower', name: 'Sunflower', key: '5', seedPrice: 9, sellPrice: 17, daysToRipe: 4,
    favourite: 'summer', hates: 'autumn', hardy: false,
    leaf: '#2b8a3e', leafDark: '#1d5c28', fruit: '#ffd43b', fruitShape: 'flower',
    blurb: 'Tall, golden, and always facing the sun.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '6', seedPrice: 15, sellPrice: 32, daysToRipe: 5,
    favourite: 'autumn', hates: 'spring', hardy: false,
    leaf: '#2f9e44', leafDark: '#1f6b2e', fruit: '#f76707', fruitShape: 'pumpkin',
    blurb: 'Slow and heavy. Autumn pays for patience.',
  },
];

/** Growth stages a crop passes through, as fractions of ripeness. */
export const STAGE_CUTS = [0, 0.2, 0.45, 0.7, 0.95];

/** Moisture a plot loses at the end of each day. */
export const DAILY_DRYING = 35;
/** Moisture a plot needs to grow at full speed. */
export const WET_ENOUGH = 30;
/** Growth a dry plot still manages each day (a fraction of a watered day). */
export const DRY_GROWTH = 0.25;
/** Growth multiplier in a crop's favourite season. */
export const FAVOURITE_BOOST = 1.5;
/** Growth multiplier in a crop's hated season. */
export const HATED_SLOW = 0.25;
/** Growth multiplier in winter for crops that are not hardy. */
export const WINTER_SLOW = 0.2;
/** Moisture a watering adds. */
export const WATER_AMOUNT = 100;

/** Garden layout: 3 beds of 4 plots each. */
export const GARDEN = {
  cols: 4,
  rows: 3,
  plotWidth: 188,
  plotHeight: 118,
  gapX: 18,
  gapY: 16,
  x: 44,
  y: 96,
};

/** Right-hand panel (harvest basket, level, tips). */
export const PANEL = { x: 924, y: 96, width: 312, height: 386 };

/** Bottom seed bar. */
export const SEED_BAR = { x: 44, y: 516, width: 1192, height: 172 };

/** How many harvests it takes to level the garden up. */
export const HARVESTS_PER_LEVEL = 8;

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? null;
}

export function seasonById(id) {
  return SEASONS.find((season) => season.id === id) ?? SEASONS[0];
}
