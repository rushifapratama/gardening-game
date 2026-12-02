// Everything the player sees: the sky and season weather, the garden beds
// with crops at every growth stage, the watering can in hand, the seed and
// harvest inventory, and the season calendar — all drawn on one canvas.

import {
  CROPS, DAYS_PER_SEASON, GARDEN, PANEL, SEASONS, SEED_BAR, VIEW,
  cropById, seasonById,
} from './config.js';
import { isReady, seasonOf, stageOf } from './state.js';
import { canCardRect, endDayRect, plotRect, seedCardRect } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_HELP = 'help';

/** Little bursts: water drops, sparkles and floating "+coins" text. */
const particles = [];
const floaters = [];

export function spawnSplash(x, y) {
  for (let i = 0; i < 14; i += 1) {
    particles.push({
      kind: 'drop', x: x + (Math.random() - 0.5) * 60, y: y - 10,
      vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 90,
      life: 0.7, max: 0.7, size: 3 + Math.random() * 3,
    });
  }
}

export function spawnSparkle(x, y) {
  for (let i = 0; i < 10; i += 1) {
    particles.push({
      kind: 'star', x: x + (Math.random() - 0.5) * 90, y: y + (Math.random() - 0.5) * 50,
      vx: (Math.random() - 0.5) * 20, vy: -20 - Math.random() * 30,
      life: 0.9, max: 0.9, size: 3 + Math.random() * 4,
    });
  }
}

export function spawnFloater(x, y, text, colour) {
  floaters.push({ x, y, text, colour, life: 1.4, max: 1.4 });
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floaters.length - 1; i >= 0; i -= 1) {
    const f = floaters[i];
    f.life -= dt;
    f.y -= 28 * dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop plant at its growth stage, rooted at the plot centre. */
function drawPlant(ctx, crop, stage, cx, baseY, t) {
  const sway = Math.sin(t * 1.6 + cx * 0.05) * 2;
  if (stage === 0) {
    ctx.fillStyle = '#8d6e63';
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.arc(cx + i * 14, baseY - 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const height = [0, 18, 34, 48, 58][stage];
  ctx.strokeStyle = crop.leafDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - height * 0.6, cx + sway, baseY - height);
  ctx.stroke();
  if (stage === 1) {
    drawLeaf(ctx, cx - 8, baseY - 12, 16, -0.7, crop.leaf);
    drawLeaf(ctx, cx + 8, baseY - 12, 16, 0.7, crop.leaf);
    return;
  }
  drawLeaf(ctx, cx - 14, baseY - height * 0.45, 26, -0.8, crop.leaf);
  drawLeaf(ctx, cx + 14, baseY - height * 0.55, 26, 0.8, crop.leaf);
  drawLeaf(ctx, cx - 10, baseY - height * 0.8, 22, -0.5, crop.leafDark);
  drawLeaf(ctx, cx + 10, baseY - height * 0.8, 22, 0.5, crop.leafDark);
  if (stage < 3) return;
  const topY = baseY - height;
  const fruitY = topY - (stage === 4 ? 8 : 2);
  ctx.fillStyle = crop.fruit;
  if (crop.fruitShape === 'ball' || crop.fruitShape === 'round') {
    const r = crop.fruitShape === 'ball' ? 22 : 13;
    ctx.beginPath();
    ctx.arc(cx + sway, fruitY, stage === 4 ? r : r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 4 && crop.fruitShape === 'round') {
      ctx.beginPath();
      ctx.arc(cx + sway - 12, fruitY - 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.fruitShape === 'root') {
    ctx.beginPath();
    ctx.moveTo(cx + sway - 9, fruitY + 4);
    ctx.lineTo(cx + sway + 9, fruitY + 4);
    ctx.lineTo(cx + sway, fruitY + 22);
    ctx.closePath();
    ctx.fill();
  } else if (crop.fruitShape === 'berry') {
    for (const [dx, dy] of [[-12, 0], [10, -4], [0, 8]]) {
      ctx.beginPath();
      ctx.arc(cx + sway + dx, fruitY + dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.fruitShape === 'flower') {
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + sway + Math.cos(a) * 16, fruitY + Math.sin(a) * 16, 9, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8d5a2b';
    ctx.beginPath();
    ctx.arc(cx + sway, fruitY, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.fruitShape === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx + sway, fruitY + 2, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9480f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway, fruitY - 14);
    ctx.lineTo(cx + sway, fruitY + 18);
    ctx.stroke();
  }
  if (stage === 4) {
    ctx.fillStyle = '#fff9db';
    ctx.beginPath();
    ctx.arc(cx + sway - 6, fruitY - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A watering can, drawn at the pointer while the can is in hand. */
function drawWateringCan(ctx, x, y, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#4dabf7';
  ctx.strokeStyle = '#1971c2';
  ctx.lineWidth = 3;
  roundRect(ctx, -26, -14, 52, 30, 8);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(26, -6);
  ctx.lineTo(46, -22);
  ctx.lineTo(52, -16);
  ctx.lineTo(34, 2);
  ctx.closePath();
  ctx.fillStyle = '#74c0fc';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-26, -10);
  ctx.quadraticCurveTo(-44, -26, -34, -34);
  ctx.quadraticCurveTo(-24, -40, -18, -28);
  ctx.stroke();
  ctx.fillStyle = '#e7f5ff';
  ctx.beginPath();
  ctx.arc(50, -20, 5, 0, Math.PI * 2);
  ctx.fill();
  if (pouring) {
    ctx.fillStyle = '#4dabf7';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(52 + i * 3, -12 + i * 12, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSky(ctx, season, t) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, season.skyTop);
  gradient.addColorStop(1, season.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Season weather drifting across the garden.
  ctx.save();
  if (season.id === 'spring') {
    ctx.fillStyle = 'rgba(255, 158, 207, 0.7)';
    for (let i = 0; i < 10; i += 1) {
      const x = ((i * 173 + t * 22) % 1360) - 40;
      const y = ((i * 97 + t * 30) % 760) - 20;
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 4, t + i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (season.id === 'summer') {
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(1180, 60, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 212, 59, 0.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + t * 0.1;
      ctx.beginPath();
      ctx.moveTo(1180 + Math.cos(a) * 38, 60 + Math.sin(a) * 38);
      ctx.lineTo(1180 + Math.cos(a) * 50, 60 + Math.sin(a) * 50);
      ctx.stroke();
    }
  } else if (season.id === 'autumn') {
    for (let i = 0; i < 12; i += 1) {
      const x = ((i * 211 + t * 26) % 1360) - 40;
      const y = ((i * 131 + t * 34) % 760) - 20;
      ctx.fillStyle = i % 2 ? 'rgba(230, 113, 57, 0.75)' : 'rgba(255, 183, 3, 0.75)';
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, t * 0.8 + i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 24; i += 1) {
      const x = ((i * 167 + t * 14) % 1360) - 40;
      const y = ((i * 113 + t * 26) % 760) - 20;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTopBar(ctx, garden, t) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  roundRect(ctx, 16, 10, VIEW.width - 32, 62, 14);
  ctx.fill();
  ctx.fillStyle = '#2b5937';
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌱 Sprout Hollow', 32, 42);
  // Season calendar: four season chips, day dots under the current one.
  const chipW = 108;
  const chipX = 330;
  SEASONS.forEach((season, i) => {
    const x = chipX + i * (chipW + 8);
    const current = season.id === seasonOf(garden).id;
    ctx.fillStyle = current ? season.accent : 'rgba(0,0,0,0.08)';
    roundRect(ctx, x, 18, chipW, 30, 9);
    ctx.fill();
    ctx.fillStyle = current ? '#ffffff' : '#495057';
    ctx.font = `${current ? 'bold' : 'normal'} 16px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(season.name, x + chipW / 2, 34);
    if (current) {
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        ctx.fillStyle = d < garden.day ? '#ffffff' : 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(x + 22 + d * 18, 58, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  ctx.fillStyle = '#2b5937';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${garden.coins} coins`, 1232, 30);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#495057';
  ctx.fillText(`Year ${garden.year} · Day ${garden.day} of ${DAYS_PER_SEASON}`, 1232, 56);
  void t;
}

function drawPlot(ctx, garden, plot, index, hover, t) {
  const rect = plotRect(index);
  const wet = plot.moisture >= 30;
  ctx.fillStyle = hover ? '#8a6d4b' : '#7a5c3e';
  roundRect(ctx, rect.x - 3, rect.y - 3, rect.width + 6, rect.height + 6, 12);
  ctx.fill();
  ctx.fillStyle = wet ? '#5b3f27' : '#8a6d4b';
  roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
  ctx.fill();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 8, rect.y + (rect.height / 3) * i);
    ctx.lineTo(rect.x + rect.width - 8, rect.y + (rect.height / 3) * i);
    ctx.stroke();
  }
  if (plot.cropId) {
    const crop = cropById(plot.cropId);
    const cx = rect.x + rect.width / 2;
    const baseY = rect.y + rect.height - 16;
    drawPlant(ctx, crop, stageOf(plot), cx, baseY, t);
    // Growth bar.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, rect.x + 12, rect.y + 8, rect.width - 24, 7, 4);
    ctx.fill();
    ctx.fillStyle = isReady(plot) ? '#ffd43b' : '#69db7c';
    roundRect(ctx, rect.x + 12, rect.y + 8, (rect.width - 24) * plot.growth, 7, 4);
    ctx.fill();
    if (isReady(plot)) {
      ctx.fillStyle = '#ffd43b';
      roundRect(ctx, rect.x + rect.width / 2 - 34, rect.y + rect.height - 26, 68, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#5c4000';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('READY!', rect.x + rect.width / 2, rect.y + rect.height - 12);
    } else if (!wet) {
      ctx.fillStyle = '#1971c2';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText('💧', rect.x + rect.width - 10, rect.y + 34);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, rect.x + 10, rect.y + rect.height - 10);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', rect.x + rect.width / 2, rect.y + rect.height / 2 + 5);
  }
  if (hover) {
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    roundRect(ctx, rect.x - 3, rect.y - 3, rect.width + 6, rect.height + 6, 12);
    ctx.stroke();
  }
}

function drawPanel(ctx, garden) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
  ctx.fill();
  ctx.fillStyle = '#2b5937';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest Basket', PANEL.x + 16, PANEL.y + 30);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#495057';
  ctx.fillText(`Garden level ${garden.level} · ${garden.totalHarvests} harvests`, PANEL.x + 16, PANEL.y + 54);
  let y = PANEL.y + 86;
  for (const crop of CROPS) {
    const count = garden.harvest[crop.id];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(PANEL.x + 26, y - 5, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#212529';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(crop.name, PANEL.x + 44, y);
    ctx.textAlign = 'right';
    ctx.fillText(`× ${count}`, PANEL.x + PANEL.width - 16, y);
    ctx.textAlign = 'left';
    y += 30;
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath();
  ctx.moveTo(PANEL.x + 16, y + 2);
  ctx.lineTo(PANEL.x + PANEL.width - 16, y + 2);
  ctx.stroke();
  ctx.fillStyle = '#2b5937';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`Total earned: ${garden.totalEarned} coins`, PANEL.x + 16, y + 28);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillStyle = '#868e96';
  const season = seasonOf(garden);
  const tip = season.id === 'winter'
    ? 'Winter is slow — hardy carrots still grow.'
    : `${season.name} tip: ${CROPS.find((c) => c.favourite === season.id)?.name ?? 'Lettuce'} grows fastest now.`;
  const words = tip.split(' ');
  let line = '';
  let ty = y + 56;
  for (const word of words) {
    if ((line + word).length > 34) {
      ctx.fillText(line, PANEL.x + 16, ty);
      line = '';
      ty += 18;
    }
    line += `${word} `;
  }
  ctx.fillText(line, PANEL.x + 16, ty);
}

function drawSeedBar(ctx, garden, input) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  roundRect(ctx, SEED_BAR.x, SEED_BAR.y, SEED_BAR.width, SEED_BAR.height, 14);
  ctx.fill();
  ctx.fillStyle = '#2b5937';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Seed pouches — click a pouch, then click a bed to plant · Q: watering can · N: end day · H: help', SEED_BAR.x + 16, SEED_BAR.y + 22);
  CROPS.forEach((crop, i) => {
    const rect = seedCardRect(i);
    const selected = input.tool === crop.id;
    const owned = garden.seeds[crop.id];
    ctx.fillStyle = selected ? '#fff3bf' : '#f8f9fa';
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#fab005' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, rect.x, rect.y, rect.width, rect.height, 10);
    ctx.stroke();
    drawPlant(ctx, crop, 3, rect.x + rect.width / 2, rect.y + 58, 0);
    ctx.fillStyle = '#212529';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.name, rect.x + rect.width / 2, rect.y + 80);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#495057';
    ctx.fillText(`own ${owned} · ${crop.seedPrice} coins`, rect.x + rect.width / 2, rect.y + 98);
    ctx.fillStyle = '#868e96';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(`[${crop.key}] ${crop.daysToRipe}d · sells ${crop.sellPrice}`, rect.x + rect.width / 2, rect.y + 113);
  });
  const can = canCardRect();
  const canSelected = input.tool === 'can';
  ctx.fillStyle = canSelected ? '#d0ebff' : '#f8f9fa';
  roundRect(ctx, can.x, can.y, can.width, can.height, 10);
  ctx.fill();
  ctx.strokeStyle = canSelected ? '#1971c2' : 'rgba(0,0,0,0.15)';
  ctx.lineWidth = canSelected ? 3 : 1;
  roundRect(ctx, can.x, can.y, can.width, can.height, 10);
  ctx.stroke();
  drawWateringCan(ctx, can.x + can.width / 2, can.y + 48, false);
  ctx.fillStyle = '#212529';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Watering Can', can.x + can.width / 2, can.y + 80);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#495057';
  ctx.fillText('[Q] water the beds', can.x + can.width / 2, can.y + 98);
  const end = endDayRect();
  ctx.fillStyle = '#2f9e44';
  roundRect(ctx, end.x, end.y, end.width, end.height, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('🌙 End Day', end.x + end.width / 2, end.y + 52);
  ctx.font = '14px Georgia, serif';
  ctx.fillText('[N] grow & dry', end.x + end.width / 2, end.y + 78);
  ctx.fillText('the garden', end.x + end.width / 2, end.y + 98);
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    if (p.kind === 'drop') {
      ctx.fillStyle = '#4dabf7';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.colour;
    ctx.font = 'bold 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, garden, now) {
  if (!garden.banner || now > garden.bannerUntil) return;
  const alpha = Math.min(1, (garden.bannerUntil - now) / 500);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(43, 89, 55, 0.9)';
  const w = 420;
  roundRect(ctx, VIEW.width / 2 - w / 2, 84, w, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(garden.banner, VIEW.width / 2, 118);
  ctx.globalAlpha = 1;
}

function drawMessage(ctx, garden) {
  if (!garden.lastMessage) return;
  ctx.fillStyle = 'rgba(33, 37, 41, 0.75)';
  roundRect(ctx, 44, 486, 860, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(garden.lastMessage, 58, 504);
}

function drawTitle(ctx, garden) {
  ctx.fillStyle = 'rgba(20, 40, 25, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌱 Sprout Hollow', VIEW.width / 2, 250);
  ctx.font = 'italic 26px Georgia, serif';
  ctx.fillText('A garden of seasons — plant, water, harvest, repeat.', VIEW.width / 2, 300);
  ctx.fillStyle = '#fff3bf';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('Press Space or click to start · H for help', VIEW.width / 2, 380);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Twelve beds, six crops, four seasons. Water every day,', VIEW.width / 2, 440);
  ctx.fillText('plant what the season loves, and sell the harvest.', VIEW.width / 2, 466);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 25, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fffdf5';
  roundRect(ctx, 340, 110, 600, 470, 16);
  ctx.fill();
  ctx.fillStyle = '#2b5937';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('How to play', 372, 156);
  ctx.fillStyle = '#212529';
  ctx.font = '17px Georgia, serif';
  const lines = [
    '1 · Pick a seed pouch (click it, or keys 1–6),',
    '     then click an empty bed to plant.',
    '2 · Pick the watering can (Q) and click a bed',
    '     to water it. Watered crops grow fast;',
    '     dry ones barely grow.',
    '3 · Click a READY crop to harvest it and',
    '     earn coins. Buy more seeds with coins.',
    '4 · Press N (or End Day) to end the day:',
    '     crops grow and soil dries out.',
    '5 · Seasons change every 5 days. Each crop',
    '     has a favourite season — plant what',
    '     the season loves. Winter is slow,',
    '     except for hardy carrots.',
    '',
    'Mouse: point, click, plant, water, harvest.',
    'Keyboard: 1–6 seeds · Q can · N end day · H help',
  ];
  let y = 190;
  for (const line of lines) {
    ctx.fillText(line, 372, y);
    y += 26;
  }
  ctx.fillStyle = '#2b5937';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('Press H or click to close.', 372, y + 12);
}

/** Create the renderer bound to a canvas. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  ctx.scale(dpr, dpr);

  function draw(garden, input, screen, now, dt) {
    const t = now / 1000;
    stepParticles(dt);
    const season = seasonOf(garden);
    drawSky(ctx, season, t);
    drawTopBar(ctx, garden, t);
    garden.plots.forEach((plot, index) => {
      drawPlot(ctx, garden, plot, index, index === input.hoverPlot && screen === SCREEN_PLAY, t);
    });
    drawPanel(ctx, garden);
    drawSeedBar(ctx, garden, input);
    drawMessage(ctx, garden);
    drawParticles(ctx);
    drawBanner(ctx, garden, now);
    if (screen === SCREEN_PLAY && input.tool === 'can') {
      drawWateringCan(ctx, input.mouseX, input.mouseY - 10, input.mouseDown);
    }
    if (screen === SCREEN_PLAY && input.tool !== 'can') {
      const crop = cropById(input.tool);
      if (crop) {
        ctx.save();
        ctx.globalAlpha = 0.9;
        drawPlant(ctx, crop, 1, input.mouseX, input.mouseY + 6, t);
        ctx.restore();
      }
    }
    if (screen === SCREEN_TITLE) drawTitle(ctx, garden);
    if (screen === SCREEN_HELP) drawHelp(ctx);
  }

  return { draw };
}
