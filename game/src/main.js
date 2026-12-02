// Boot and the one loop: input is read every frame, the garden advances when
// the player acts or ends the day, and the renderer paints what is there.
// The game moves between three screens: title, play and help.
//
// ?seed=N fixes the garden's randomness. ?shot=start|plant|water|harvest
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { VIEW } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_DENIED, EVENT_HARVESTED, EVENT_PLANTED, EVENT_WATERED, createGarden,
  endDay, harvestPlot, isReady, plantSeed, waterPlot,
} from './state.js';
import {
  TOOL_CAN, clickAction, createInput, keyTool, plotAt, plotRect, takeKeys,
} from './input.js';
import {
  SCREEN_HELP, SCREEN_PLAY, SCREEN_TITLE, createRenderer,
  spawnFloater, spawnSparkle, spawnSplash,
} from './render.js';
import { stageShot } from './shots.js';
import { playDay, playDenied, playHarvest, playPlant, playWater } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
void createRandom(seed);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden();
const input = createInput(canvas);
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

function actOnPlot(index) {
  const plot = garden.plots[index];
  if (!plot) return;
  if (isReady(plot)) {
    const cropPrice = garden.coins;
    const event = harvestPlot(garden, plot);
    if (event & EVENT_HARVESTED) {
      const rect = plotRect(index);
      const cx = rect.x + rect.width / 2;
      const cy = rect.y + rect.height / 2;
      spawnSparkle(cx, cy);
      spawnFloater(cx, cy - 30, `+${garden.coins - cropPrice} coins`, '#ffd43b');
      playHarvest();
      announce(garden.lastMessage);
    }
    return;
  }
  if (input.tool === TOOL_CAN) {
    const event = waterPlot(garden, plot);
    if (event & EVENT_WATERED) {
      const rect = plotRect(index);
      spawnSplash(rect.x + rect.width / 2, rect.y + rect.height / 2 + 10);
      playWater();
    } else {
      playDenied();
    }
    announce(garden.lastMessage);
    return;
  }
  const event = plantSeed(garden, plot, input.tool);
  if (event & EVENT_PLANTED) {
    const rect = plotRect(index);
    spawnSparkle(rect.x + rect.width / 2, rect.y + rect.height / 2);
    playPlant();
  } else {
    playDenied();
  }
  announce(garden.lastMessage);
}

function runShot(name) {
  const scene = stageShot(name, garden, input);
  let painted = 0;
  function paint() {
    renderer.draw(garden, input, scene.screen, performance.now(), 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let last = performance.now();

  // A small handle for automated play-testing (read-only from outside).
  window.__sprout = { garden, input, screen: () => screen };

  function startGame() {
    screen = SCREEN_PLAY;
    garden.banner = 'Spring — Year 1';
    garden.bannerUntil = performance.now() + 2200;
    announce('Playing. Plant a seed, water it, harvest it when ready.');
  }

  function finishDay() {
    endDay(garden, performance.now());
    playDay();
    announce(garden.lastMessage);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    const keys = takeKeys(input);
    const tool = keyTool(keys);
    if (tool) input.tool = tool;
    if (keys.has(' ')) {
      if (screen === SCREEN_TITLE) startGame();
    }
    if (keys.has('h')) {
      screen = screen === SCREEN_HELP ? SCREEN_PLAY : SCREEN_HELP;
      announce(screen === SCREEN_HELP ? 'Help open.' : 'Playing.');
    }
    if (keys.has('n') && screen === SCREEN_PLAY) finishDay();
    input.hoverPlot = screen === SCREEN_PLAY ? plotAt(input.mouseX, input.mouseY) : -1;
    if (screen === SCREEN_TITLE && input.clicked) {
      input.clicked = false;
      startGame();
    }
    const action = clickAction(input);
    if (action) {
      if (screen === SCREEN_TITLE) {
        startGame();
      } else if (screen === SCREEN_HELP) {
        screen = SCREEN_PLAY;
      } else if (action.type === 'tool') {
        input.tool = action.tool;
      } else if (action.type === 'endday') {
        finishDay();
      } else if (action.type === 'plot') {
        actOnPlot(action.plot);
      }
    }
    renderer.draw(garden, input, screen, now, dt);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      announce('Paused while the tab is hidden.');
    }
  });

  announce('Sprout Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

void VIEW;
