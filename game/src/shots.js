// Screenshot scenes behind ?shot=start|plant|water|harvest. Each scene is
// built with the game's own rules — planting and watering through the real
// plantSeed and waterPlot, growth through the real season multiplier — so
// every frame is a moment a real game reaches, and the same seed always
// grows the same frame. Growth is staged directly (rather than by ending
// days) so the calendar in the shot stays the one the scene names.

import { plantSeed, seasonMultiplier, waterPlot } from './state.js';
import { cropById, seasonById } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Plant `cropId` in a plot, water it, and grow it by `days` of watered days
 * in the garden's current season, using the real growth maths.
 */
function stagePlot(garden, plotIndex, cropId, days) {
  const plot = garden.plots[plotIndex];
  plantSeed(garden, plot, cropId);
  waterPlot(garden, plot);
  const crop = cropById(plot.cropId);
  if (!crop) return;
  const season = seasonById(['spring', 'summer', 'autumn', 'winter'][garden.seasonIndex]);
  plot.growth = Math.min(1, (days * seasonMultiplier(crop, season)) / crop.daysToRipe);
  plot.moisture = 85;
}

/**
 * Stage `garden` for the named shot and return the screen to draw and the
 * staged pointer (tool + position) the scene shows.
 */
export function stageShot(name, garden, input) {
  const shot = name ?? 'start';
  // Staged scenes buy whatever seeds they need; the purse is not the story.
  garden.coins = 500;
  garden.banner = null;
  garden.bannerUntil = 0;
  if (shot === 'start') {
    stagePlot(garden, 0, 'lettuce', 1);
    stagePlot(garden, 1, 'carrot', 1);
    stagePlot(garden, 5, 'strawberry', 1);
    garden.coins = 40;
    garden.lastMessage = 'Welcome to Sprout Hollow — plant a seed to begin!';
    input.tool = 'tomato';
    input.mouseX = 700;
    input.mouseY = 300;
    return { screen: SCREEN_TITLE, pointer: input };
  }
  if (shot === 'plant') {
    stagePlot(garden, 0, 'lettuce', 1);
    stagePlot(garden, 1, 'carrot', 1);
    stagePlot(garden, 2, 'strawberry', 0);
    stagePlot(garden, 4, 'tomato', 0);
    stagePlot(garden, 5, 'sunflower', 0);
    garden.coins = 38;
    garden.lastMessage = 'Seeds in the soil — water them every day!';
    input.tool = 'pumpkin';
    input.mouseX = 700;
    input.mouseY = 250;
    return { screen: SCREEN_PLAY, pointer: input };
  }
  if (shot === 'water') {
    // A summer garden, mid-growth, with the can in hand over a thirsty bed.
    garden.seasonIndex = 1;
    garden.day = 3;
    stagePlot(garden, 0, 'tomato', 2);
    stagePlot(garden, 1, 'sunflower', 2);
    stagePlot(garden, 2, 'strawberry', 2);
    stagePlot(garden, 4, 'lettuce', 1);
    stagePlot(garden, 5, 'tomato', 2);
    stagePlot(garden, 6, 'carrot', 2);
    stagePlot(garden, 8, 'sunflower', 1);
    garden.plots[1].moisture = 10;
    garden.plots[6].moisture = 15;
    garden.coins = 46;
    garden.lastMessage = 'Splish splash — the summer beds are thirsty!';
    input.tool = 'can';
    input.mouseX = 44 + 1 * (188 + 18) + 94;
    input.mouseY = 96 + 40;
    input.mouseDown = true;
    return { screen: SCREEN_PLAY, pointer: input };
  }
  // harvest: an autumn garden, ripe crops, a full basket and a fat purse.
  garden.seasonIndex = 2;
  garden.day = 4;
  stagePlot(garden, 0, 'pumpkin', 4);
  stagePlot(garden, 1, 'pumpkin', 4);
  stagePlot(garden, 2, 'carrot', 3);
  stagePlot(garden, 3, 'tomato', 3);
  stagePlot(garden, 4, 'sunflower', 3);
  stagePlot(garden, 5, 'strawberry', 3);
  stagePlot(garden, 6, 'lettuce', 2);
  stagePlot(garden, 8, 'carrot', 3);
  stagePlot(garden, 9, 'pumpkin', 3);
  garden.coins = 186;
  garden.harvest = { lettuce: 6, carrot: 9, strawberry: 5, tomato: 7, sunflower: 4, pumpkin: 2 };
  garden.totalHarvests = 33;
  garden.totalEarned = 402;
  garden.level = 5;
  garden.lastMessage = 'A bumper autumn harvest — click a READY crop to pick it!';
  input.tool = 'can';
  input.mouseX = 138;
  input.mouseY = 150;
  return { screen: SCREEN_PLAY, pointer: input };
}
