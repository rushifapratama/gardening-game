// The garden itself: plots, seeds, harvests, coins, days and seasons.
// Every rule of the game lives here as pure state changes: planting, watering,
// harvesting and ending the day. The renderer only reads this state.

import {
  CROPS, DAILY_DRYING, DAYS_PER_SEASON, DRY_GROWTH, FAVOURITE_BOOST, GARDEN,
  HARVESTS_PER_LEVEL, HATED_SLOW, SEASONS, START_COINS, WATER_AMOUNT,
  WET_ENOUGH, WINTER_SLOW, cropById, seasonById,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_BOUGHT = 8;
export const EVENT_DAY = 16;
export const EVENT_SEASON = 32;
export const EVENT_DENIED = 64;

/** A fresh garden: empty beds, a starter purse and a few seeds. */
export function createGarden() {
  const plots = [];
  for (let row = 0; row < GARDEN.rows; row += 1) {
    for (let col = 0; col < GARDEN.cols; col += 1) {
      plots.push({
        row, col,
        cropId: null,
        growth: 0,
        moisture: 20,
        plantedDay: 0,
      });
    }
  }
  return {
    plots,
    coins: START_COINS,
    seeds: { lettuce: 3, carrot: 2, strawberry: 1, tomato: 0, sunflower: 0, pumpkin: 0 },
    harvest: { lettuce: 0, carrot: 0, strawberry: 0, tomato: 0, sunflower: 0, pumpkin: 0 },
    day: 1,
    seasonIndex: 0,
    year: 1,
    totalHarvests: 0,
    totalEarned: 0,
    level: 1,
    banner: null,
    bannerUntil: 0,
    lastEvent: EVENT_NONE,
    lastMessage: '',
  };
}

export function seasonOf(garden) {
  return SEASONS[garden.seasonIndex];
}

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 nearly ripe, 4 ready. */
export function stageOf(plot) {
  if (!plot.cropId) return -1;
  if (plot.growth >= 0.95) return 4;
  if (plot.growth >= 0.7) return 3;
  if (plot.growth >= 0.45) return 2;
  if (plot.growth >= 0.2) return 1;
  return 0;
}

export function isReady(plot) {
  return plot.cropId !== null && plot.growth >= 1;
}

export function seasonMultiplier(crop, season) {
  if (season.id === 'winter' && !crop.hardy) return WINTER_SLOW;
  if (season.id === crop.favourite) return FAVOURITE_BOOST;
  if (season.id === crop.hates) return HATED_SLOW;
  return 1;
}

/** Plant the chosen crop in an empty plot. Buys a seed first when out. */
export function plantSeed(garden, plot, cropId) {
  const crop = cropById(cropId);
  if (!crop || plot.cropId) return EVENT_DENIED;
  if (garden.seeds[cropId] <= 0) {
    if (garden.coins < crop.seedPrice) {
      garden.lastMessage = `Not enough coins for ${crop.name} seeds.`;
      return EVENT_DENIED;
    }
    garden.coins -= crop.seedPrice;
    garden.seeds[cropId] += 1;
    garden.lastEvent = EVENT_BOUGHT;
  }
  garden.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.growth = 0;
  plot.plantedDay = garden.day;
  garden.lastMessage = `${crop.name} planted. Keep it watered!`;
  return EVENT_PLANTED;
}

/** Water a plot: soak its soil to full. */
export function waterPlot(garden, plot) {
  if (plot.moisture >= 95) {
    garden.lastMessage = 'This soil is already soaked.';
    return EVENT_DENIED;
  }
  plot.moisture = Math.min(100, plot.moisture + WATER_AMOUNT);
  garden.lastMessage = 'Splish splash — watered!';
  return EVENT_WATERED;
}

/** Harvest a ripe crop: coins and a basket full of produce. */
export function harvestPlot(garden, plot) {
  const crop = cropById(plot.cropId);
  if (!crop || !isReady(plot)) return EVENT_DENIED;
  garden.coins += crop.sellPrice;
  garden.totalEarned += crop.sellPrice;
  garden.harvest[crop.id] += 1;
  garden.totalHarvests += 1;
  const newLevel = 1 + Math.floor(garden.totalHarvests / HARVESTS_PER_LEVEL);
  if (newLevel > garden.level) {
    garden.level = newLevel;
    garden.lastMessage = `Harvested ${crop.name} for ${crop.sellPrice} coins — garden level ${newLevel}!`;
  } else {
    garden.lastMessage = `Harvested ${crop.name} for ${crop.sellPrice} coins.`;
  }
  plot.cropId = null;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 25);
  return EVENT_HARVESTED;
}

/** End the day: crops grow (or stall), soil dries, the calendar turns. */
export function endDay(garden, now) {
  const season = seasonOf(garden);
  for (const plot of garden.plots) {
    if (!plot.cropId) {
      plot.moisture = Math.max(0, plot.moisture - DAILY_DRYING);
      continue;
    }
    const crop = cropById(plot.cropId);
    const watered = plot.moisture >= WET_ENOUGH;
    const rate = (watered ? 1 : DRY_GROWTH) * seasonMultiplier(crop, season);
    plot.growth = Math.min(1, plot.growth + rate / crop.daysToRipe);
    plot.moisture = Math.max(0, plot.moisture - DAILY_DRYING);
  }
  garden.day += 1;
  if (garden.day > DAYS_PER_SEASON) {
    garden.day = 1;
    garden.seasonIndex = (garden.seasonIndex + 1) % SEASONS.length;
    if (garden.seasonIndex === 0) garden.year += 1;
    const next = seasonOf(garden);
    garden.banner = `${next.name} arrives — Year ${garden.year}`;
    garden.bannerUntil = now + 2600;
    garden.lastMessage = `${next.name} is here. Check what loves this season!`;
    return EVENT_DAY | EVENT_SEASON;
  }
  garden.banner = `Day ${garden.day} — ${season.name}`;
  garden.bannerUntil = now + 1400;
  return EVENT_DAY;
}

/** Coins earned so far, for the score line. */
export function scoreOf(garden) {
  return garden.totalEarned + garden.totalHarvests * 2;
}

export function seasonName(garden) {
  return seasonById(seasonOf(garden).id).name;
}
