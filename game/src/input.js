// Mouse and keyboard: where the pointer is in garden coordinates, which tool
// the player holds, and the clicks and keys the loop acts on each frame.

import { CROPS, GARDEN, PANEL, SEED_BAR, VIEW } from './config.js';

export const TOOL_CAN = 'can';

/** The tool belt: the watering can, or one seed pouch per crop. */
export function createInput(canvas) {
  const input = {
    mouseX: VIEW.width / 2,
    mouseY: VIEW.height / 2,
    mouseDown: false,
    clicked: false,
    clickX: 0,
    clickY: 0,
    tool: 'lettuce',
    hoverPlot: -1,
    keys: new Set(),
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = toLogical(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = toLogical(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseDown = true;
    input.clicked = true;
    input.clickX = point.x;
    input.clickY = point.y;
  });
  canvas.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouseDown = false;
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  return input;
}

/** Plot rectangle in logical coordinates, or null for an empty plot index. */
export function plotRect(index) {
  const col = index % GARDEN.cols;
  const row = Math.floor(index / GARDEN.cols);
  return {
    x: GARDEN.x + col * (GARDEN.plotWidth + GARDEN.gapX),
    y: GARDEN.y + row * (GARDEN.plotHeight + GARDEN.gapY),
    width: GARDEN.plotWidth,
    height: GARDEN.plotHeight,
  };
}

/** Which plot the point is over, or -1. */
export function plotAt(x, y) {
  for (let index = 0; index < GARDEN.cols * GARDEN.rows; index += 1) {
    const rect = plotRect(index);
    if (x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height) return index;
  }
  return -1;
}

function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}

/** Seed card rectangle for crop i in the bottom bar. */
export function seedCardRect(i) {
  const cardWidth = 132;
  const gap = 10;
  return {
    x: SEED_BAR.x + i * (cardWidth + gap),
    y: SEED_BAR.y + 34,
    width: cardWidth,
    height: 118,
  };
}

/** Watering-can card rectangle (after the six seed cards). */
export function canCardRect() {
  return {
    x: SEED_BAR.x + 6 * 142 + 4,
    y: SEED_BAR.y + 34,
    width: 132,
    height: 118,
  };
}

/** End Day button rectangle. */
export function endDayRect() {
  return {
    x: SEED_BAR.x + 6 * 142 + 146,
    y: SEED_BAR.y + 34,
    width: 150,
    height: 118,
  };
}

/** Read and clear the keys pressed since the last frame. */
export function takeKeys(input) {
  const pressed = new Set(input.keys);
  input.keys.clear();
  return pressed;
}

/**
 * Handle one click: pick a tool from the seed bar, end the day, or act on a
 * plot. Returns an action string the main loop executes.
 */
export function clickAction(input) {
  if (!input.clicked) return null;
  input.clicked = false;
  const { clickX: x, clickY: y } = input;
  for (let i = 0; i < CROPS.length; i += 1) {
    if (inside(x, y, seedCardRect(i))) return { type: 'tool', tool: CROPS[i].id };
  }
  if (inside(x, y, canCardRect())) return { type: 'tool', tool: TOOL_CAN };
  if (inside(x, y, endDayRect())) return { type: 'endday' };
  if (inside(x, y, { x: PANEL.x, y: PANEL.y, width: PANEL.width, height: PANEL.height })) return null;
  const plot = plotAt(x, y);
  if (plot >= 0) return { type: 'plot', plot };
  return null;
}

/** Number keys 1-6 pick a seed pouch, Q picks the watering can. */
export function keyTool(keys) {
  for (const crop of CROPS) {
    if (keys.has(crop.key)) return crop.id;
  }
  if (keys.has('q') || keys.has('0')) return TOOL_CAN;
  return null;
}
