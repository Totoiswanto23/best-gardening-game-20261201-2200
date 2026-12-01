// Sprout Valley — everything the player sees, drawn on one canvas.
// No images: sky, soil, plants, the gardener and every panel are shapes.
// The HUD never hides: beds, seed + harvest inventory and the season
// calendar stay on screen on the title, play, pause and summary screens.
import {
  CROPS, CROP_LIST, DAYS_PER_SEASON, GRID, SEASONS, SEASON_NAMES, STAGE_NAMES, VIEW,
} from './config.js';
import { dayInSeason, isWinter, seasonIndexOf, seasonOf, stageOf } from './world.js';

export const PANELS = {
  left: { x: 8, y: 72, w: 208, h: 640 },
  right: { x: 1072, y: 72, w: 200, h: 640 },
  top: { x: 0, y: 0, w: 1280, h: 64 },
  message: { x: 232, y: 566, w: 832, h: 34 },
};

// Clickable zones, in the same coordinates the renderer draws them.
export function uiRects() {
  const seeds = CROP_LIST.map((crop, i) => ({
    id: crop.id, kind: 'seed',
    x: PANELS.left.x + 8, y: 124 + i * 62, w: PANELS.left.w - 16, h: 56,
  }));
  const harvest = CROP_LIST.map((crop, i) => ({
    id: crop.id, kind: 'harvest',
    x: PANELS.left.x + 8, y: 396 + i * 40, w: PANELS.left.w - 16, h: 34,
  }));
  return {
    seeds,
    harvest,
    sellAll: { x: PANELS.left.x + 8, y: 560, w: PANELS.left.w - 16, h: 34 },
    tools: [
      { id: 'water', x: PANELS.right.x + 8, y: 104, w: 56, h: 56 },
      { id: 'seed', x: PANELS.right.x + 72, y: 104, w: 56, h: 56 },
      { id: 'harvest', x: PANELS.right.x + 136, y: 104, w: 56, h: 56 },
    ],
    endDay: { x: PANELS.right.x + 8, y: 176, w: PANELS.right.w - 16, h: 44 },
    mute: { x: PANELS.right.x + 8, y: 664, w: PANELS.right.w - 16, h: 34 },
  };
}

export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plotW + GRID.gapX),
    y: GRID.y + row * (GRID.plotH + GRID.gapY),
    w: GRID.plotW,
    h: GRID.plotH,
  };
}

export function plotAtPoint(x, y) {
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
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

function panel(ctx, x, y, w, h, fill = 'rgba(255,255,255,0.88)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,20,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---- plants ---------------------------------------------------------------

function drawSeedDots(ctx, cx, cy) {
  ctx.fillStyle = '#f5e6c8';
  for (const [dx, dy] of [[-14, 4], [0, -4], [14, 4]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeaves(ctx, cx, cy, s, color) {
  ctx.fillStyle = color;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + dir * 12 * s, cy - 6 * s, 12 * s, 6 * s, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFruit(ctx, cx, cy, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

/** One crop at one stage, centred at (cx, cy) in a plot. */
export function drawCrop(ctx, cropId, stage, cx, cy, s = 1) {
  const crop = CROPS[cropId];
  if (!crop || stage <= 0) return;
  if (stage === 1) { drawSeedDots(ctx, cx, cy + 18); return; }
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 26);
  ctx.lineTo(cx, cy - 18 * s);
  ctx.stroke();
  if (stage === 2) { drawLeaves(ctx, cx, cy - 6, 0.7 * s, crop.leaf); return; }
  if (cropId === 'sunflower') {
    drawLeaves(ctx, cx, cy + 2, 0.9 * s, crop.leaf);
    // Big yellow head.
    ctx.fillStyle = '#fdd835';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 20 * s, cy - 26 * s + Math.sin(a) * 20 * s, 9 * s, 5 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFruit(ctx, cx, cy - 26 * s, stage >= 5 ? 13 * s : 9 * s, '#6d4c41');
    return;
  }
  if (cropId === 'carrot') {
    // Feathery tops; the orange root peeks out when mature.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3 * s;
    for (const dx of [-12, -4, 4, 12]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s, cy - 10 * s);
      ctx.lineTo(cx + dx * 1.4 * s, cy - 34 * s);
      ctx.stroke();
    }
    if (stage >= 4) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, cy + 18);
      ctx.lineTo(cx + 9 * s, cy + 18);
      ctx.lineTo(cx, cy + 34);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  // Tomato bush / pumpkin vine: leaves, then fruit.
  drawLeaves(ctx, cx, cy - 4, s, crop.leaf);
  drawLeaves(ctx, cx, cy + 8, 0.8 * s, crop.leaf);
  if (stage >= 3) {
    const n = cropId === 'pumpkin' ? 1 : 3;
    const r = cropId === 'pumpkin' ? (stage >= 5 ? 20 : 14) * s : (stage >= 5 ? 9 : 6) * s;
    for (let i = 0; i < n; i += 1) {
      const fx = cx + (i - (n - 1) / 2) * 26 * s;
      drawFruit(ctx, fx, cy + 12, r, stage >= 5 ? crop.fruit : '#9ccc65');
    }
  }
}

// ---- the gardener ---------------------------------------------------------

function drawWateringCan(ctx, x, y, tilt, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  // Body.
  ctx.fillStyle = '#78909c';
  roundRect(ctx, -16, -12, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#546e7a';
  roundRect(ctx, -16, -12, 34, 8, 6);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = '#78909c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(34, -16);
  ctx.stroke();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath();
  ctx.arc(36, -17, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#546e7a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-2, -12, 12, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = '#4fc3f7';
    for (let i = 0; i < 5; i += 1) {
      const dy = (i * 9 + ((Date.now() / 90) % 9)) % 45;
      ctx.beginPath();
      ctx.arc(x + 40 + (i % 2) * 5, y - 8 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The gardener, always holding the watering can — it is the valley's tool. */
function drawGardener(ctx, x, y, tool, selectedSeed, pouring) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 34);
  ctx.lineTo(x - 10, y);
  ctx.moveTo(x + 8, y - 34);
  ctx.lineTo(x + 10, y);
  ctx.stroke();
  // Body: green apron over a shirt.
  ctx.fillStyle = '#8d6e63';
  roundRect(ctx, x - 18, y - 72, 36, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#66bb6a';
  roundRect(ctx, x - 15, y - 62, 30, 34, 6);
  ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(x, y - 84, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdd835';
  ctx.beginPath();
  ctx.ellipse(x, y - 94, 24, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f9a825';
  roundRect(ctx, x - 11, y - 106, 22, 12, 5);
  ctx.fill();
  // Arm + watering can in the right hand.
  ctx.strokeStyle = '#ffcc9e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 62);
  ctx.lineTo(x + 30, y - 46);
  ctx.stroke();
  drawWateringCan(ctx, x + 44, y - 44, pouring ? -0.5 : -0.15, pouring);
  // Left hand: a seed packet, or a harvest basket.
  if (tool === 'seed') {
    ctx.fillStyle = '#fff8e1';
    roundRect(ctx, x - 34, y - 58, 16, 22, 3);
    ctx.fill();
    ctx.strokeStyle = '#a1887f';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawCrop(ctx, selectedSeed, 2, x - 26, y - 40, 0.45);
  } else if (tool === 'harvest') {
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.ellipse(x - 28, y - 48, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFruit(ctx, x - 32, y - 54, 5, '#e53935');
    drawFruit(ctx, x - 24, y - 56, 5, '#fb8c00');
  }
}

// ---- screens --------------------------------------------------------------

function drawSky(ctx, season, weather, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, season.sky[0]);
  grad.addColorStop(0.55, season.sky[1]);
  grad.addColorStop(0.551, season.grass);
  grad.addColorStop(1, season.grass);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun or clouds.
  if (weather === 'sunny') {
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.arc(1020, 100, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, r] of [[960, 96, 26], [1000, 88, 32], [1040, 98, 24]]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (weather === 'rainy') {
    ctx.strokeStyle = 'rgba(66,165,245,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const rx = (i * 53 + ((t / 8) % 40)) % VIEW.width;
      const ry = (i * 31 + ((t / 3) % 720)) % 560;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 12);
      ctx.stroke();
    }
  }
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 97 + ((t / 20) % 200)) % VIEW.width;
      const sy = (i * 61 + ((t / 14) % 720)) % 560;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A wooden fence along the back of the garden.
  ctx.fillStyle = '#a1887f';
  ctx.fillRect(GRID.x - 8, 66, GRID.x + 5 * GRID.plotW + 4 * GRID.gapX + 16 - GRID.x + 8, 6);
  for (let i = 0; i <= 10; i += 1) {
    const fx = GRID.x - 4 + i * 82;
    ctx.fillRect(fx, 56, 8, 20);
  }
}

function drawTopBar(ctx, state) {
  const season = seasonOf(state);
  panel(ctx, 0, 0, VIEW.width, 64, 'rgba(60,40,16,0.82)');
  text(ctx, '🌱 Sprout Valley', 16, 33, 26, '#fffde7', 'left', true);
  // Coins + level.
  text(ctx, `🪙 ${state.coins}`, 250, 33, 22, '#ffe082', 'left', true);
  text(ctx, `Lv ${state.level}  •  ${state.xp} XP`, 360, 33, 16, '#fffde7');
  // Season calendar: four chips + ten day dots.
  const calX = 560;
  SEASONS.forEach((s, i) => {
    const x = calX + i * 108;
    const current = i === seasonIndexOf(state);
    ctx.fillStyle = current ? '#fffde7' : 'rgba(255,255,255,0.18)';
    roundRect(ctx, x, 10, 100, 24, 12);
    ctx.fill();
    if (current) {
      ctx.strokeStyle = '#fdd835';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    text(ctx, s.name, x + 50, 22, 14, current ? '#4e342e' : '#fffde7', 'center', current);
  });
  for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
    const x = calX + 8 + (d - 1) * 42;
    ctx.fillStyle = d === dayInSeason(state) ? '#fdd835' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x, 48, d === dayInSeason(state) ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(d), x, 48, 9, d === dayInSeason(state) ? '#4e342e' : '#fffde7', 'center', true);
  }
  text(ctx, `Day ${state.day}/40`, 1000, 22, 16, '#fffde7', 'left', true);
  const weatherIcon = state.weather === 'sunny' ? '☀ Sunny' : state.weather === 'rainy' ? '🌧 Rainy' : '☁ Cloudy';
  text(ctx, weatherIcon, 1000, 46, 14, '#fffde7');
  if (isWinter(state)) text(ctx, '❄ Frost — crops rest', 1264, 33, 14, '#fffde7', 'right');
}

function drawLeftPanel(ctx, state, ui) {
  const p = PANELS.left;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'SEED SHOP', p.x + 12, p.y + 20, 15, '#4e342e', 'left', true);
  text(ctx, 'click + to buy, click row to plant', p.x + 12, p.y + 38, 10, '#8d6e63');
  ui.seeds.forEach((r, i) => {
    const crop = CROP_LIST[i];
    const owned = state.seeds[crop.id] ?? 0;
    const selected = state.tool === 'seed' && state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#fff9c4' : 'rgba(0,0,0,0.05)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f9a825';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    drawCrop(ctx, crop.id, 3, r.x + 20, r.y + 32, 0.45);
    text(ctx, crop.name, r.x + 44, r.y + 14, 14, '#3e2723', 'left', true);
    text(ctx, `${owned} seeds • ${crop.seedPrice}c`, r.x + 48, r.y + 36, 11, '#6d4c41');
    text(ctx, `sell ${crop.sellPrice}c • ${crop.days}d`, r.x + 48, r.y + 50, 10, '#8d6e63');
    text(ctx, '+', r.x + r.w - 16, r.y + 28, 20, '#2e7d32', 'center', true);
  });
  text(ctx, 'HARVEST BASKET', p.x + 12, 386, 15, '#4e342e', 'left', true);
  ui.harvest.forEach((r, i) => {
    const crop = CROP_LIST[i];
    const n = state.harvest[crop.id] ?? 0;
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    drawFruit(ctx, r.x + 16, r.y + 17, 8, crop.fruit);
    text(ctx, `${crop.name} × ${n}`, r.x + 32, r.y + 17, 13, n > 0 ? '#3e2723' : '#bcaaa4', 'left', true);
    text(ctx, n > 0 ? `${crop.sellPrice}c each` : '—', r.x + r.w - 10, r.y + 17, 11, '#6d4c41', 'right');
  });
  const sell = ui.sellAll;
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
  ctx.fill();
  text(ctx, 'SELL ALL  (S)', sell.x + sell.w / 2, sell.y + 17, 14, '#ffffff', 'center', true);
  text(ctx, 'Harvested this year:', p.x + 12, 622, 12, '#6d4c41');
  text(ctx, `${state.stats.harvested} crops • ${state.stats.earned}c earned`, p.x + 12, 644, 12, '#3e2723', 'left', true);
  text(ctx, 'Keys: 1-4 seeds • W water', p.x + 12, 678, 11, '#8d6e63');
  text(ctx, 'H harvest • E end day • P pause', p.x + 12, 696, 11, '#8d6e63');
}

function drawRightPanel(ctx, state, ui) {
  const p = PANELS.right;
  panel(ctx, p.x, p.y, p.w, p.h);
  text(ctx, 'TOOLS', p.x + 12, p.y + 20, 15, '#4e342e', 'left', true);
  const toolLabels = { water: '💧 Water', seed: '🌱 Plant', harvest: '🧺 Pick' };
  ui.tools.forEach((r) => {
    const active = state.tool === r.id;
    ctx.fillStyle = active ? '#c8e6c9' : 'rgba(0,0,0,0.06)';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = '#2e7d32';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    text(ctx, toolLabels[r.id], r.x + r.w / 2, r.y + r.h / 2, 12, '#3e2723', 'center', true);
  });
  const end = ui.endDay;
  ctx.fillStyle = '#ef6c00';
  roundRect(ctx, end.x, end.y, end.w, end.h, 8);
  ctx.fill();
  text(ctx, '🌙 END DAY  (E)', end.x + end.w / 2, end.y + 22, 15, '#ffffff', 'center', true);
  // Season tip.
  const season = seasonOf(state);
  const loved = CROP_LIST.filter((c) => c.best.includes(season.id)).map((c) => c.name);
  text(ctx, season.name + ' loves:', p.x + 12, 256, 13, '#4e342e', 'left', true);
  text(ctx, loved.length ? loved.join(', ') : 'nothing grows — rest!', p.x + 12, 276, 12, '#2e7d32', 'left', true);
  text(ctx, 'GARDEN LOG', p.x + 12, 312, 13, '#4e342e', 'left', true);
  text(ctx, `Planted ${state.stats.planted} • Watered ${state.stats.watered}`, p.x + 12, 336, 11, '#6d4c41');
  text(ctx, `Harvested ${state.stats.harvested} • Sold ${state.stats.sold}`, p.x + 12, 356, 11, '#6d4c41');
  text(ctx, `Coins earned ${state.stats.earned}`, p.x + 12, 376, 11, '#6d4c41');
  const mute = ui.mute;
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  roundRect(ctx, mute.x, mute.y, mute.w, mute.h, 8);
  ctx.fill();
  text(ctx, state.muted ? '🔇 Sound off (M)' : '🔊 Sound on (M)', mute.x + mute.w / 2, mute.y + 17, 12, '#3e2723', 'center', true);
}

function drawBeds(ctx, state, hoverPlot, t) {
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    const r = plotRect(i);
    // Soil.
    ctx.fillStyle = bed.water > 0 ? '#5d4037' : '#8d6e63';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#4e342e';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 3; f += 1) {
      const fy = r.y + (f * r.h) / 4;
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    // Winter frost.
    if (isWinter(state)) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8);
      ctx.fill();
    }
    const stage = stageOf(bed);
    if (bed.crop) {
      drawCrop(ctx, bed.crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 6, 1.15);
      if (stage === 5) {
        // Ready sparkle.
        const tw = 0.6 + 0.4 * Math.sin(t / 200 + i);
        ctx.fillStyle = `rgba(255,235,59,${tw.toFixed(2)})`;
        ctx.font = 'bold 20px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', r.x + r.w - 18, r.y + 24);
      }
      if (bed.water > 0) {
        ctx.fillStyle = '#4fc3f7';
        ctx.beginPath();
        ctx.arc(r.x + 16, r.y + 16, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(r.x + 26, r.y + 22, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Stage + crop label.
    if (bed.crop) {
      text(ctx, `${CROPS[bed.crop].name} — ${STAGE_NAMES[stage]}`, r.x + r.w / 2, r.y + r.h - 12, 12, '#fffde7', 'center', true);
    } else {
      text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h - 12, 12, 'rgba(255,253,231,0.75)', 'center');
    }
    if (i === hoverPlot) {
      ctx.strokeStyle = '#fdd835';
      ctx.lineWidth = 4;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
      ctx.stroke();
    }
  }
}

function overlay(ctx, title, lines, accent = '#2e7d32') {
  ctx.fillStyle = 'rgba(30,20,8,0.55)';
  ctx.fillRect(0, 64, VIEW.width, VIEW.height - 64);
  const w = 640;
  const h = 120 + lines.length * 30;
  const x = (VIEW.width - w) / 2;
  const y = 140;
  panel(ctx, x, y, w, h, 'rgba(255,253,240,0.97)');
  ctx.fillStyle = accent;
  roundRect(ctx, x, y, w, 8, 4);
  ctx.fill();
  text(ctx, title, x + w / 2, y + 46, 34, '#3e2723', 'center', true);
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + 92 + i * 30, 16, '#5d4037', 'center');
  });
}

/** Draw the whole frame. `view` carries mouse + animation state from main. */
export function draw(ctx, state, view) {
  const season = seasonOf(state);
  const t = view.time;
  drawSky(ctx, season, state.weather, t);
  drawTopBar(ctx, state);
  const ui = uiRects();
  drawLeftPanel(ctx, state, ui);
  drawRightPanel(ctx, state, ui);
  drawBeds(ctx, state, view.hoverPlot, t);
  // Message bar under the beds.
  panel(ctx, PANELS.message.x, PANELS.message.y, PANELS.message.w, PANELS.message.h, 'rgba(255,255,255,0.85)');
  text(ctx, state.message, PANELS.message.x + 12, PANELS.message.y + 17, 14, '#4e342e');
  // The gardener walks the path below the beds, watering can in hand.
  // The can pours when the player hovers a planted bed, or a bed was just
  // watered (so the plant screenshot shows the pour mid-action).
  const justWatered = state.beds.some((b) => b.justWatered > 0);
  const pouring = state.tool === 'water'
    && (justWatered || (view.hoverPlot >= 0 && state.beds[view.hoverPlot]?.crop));
  drawGardener(ctx, view.gardenerX, 706, state.tool, state.selectedSeed, pouring);

  if (state.screen === 'title') {
    overlay(ctx, '🌱 Sprout Valley', [
      'A tiny garden, four seasons, one watering can.',
      'Plant seeds, water them, harvest, sell — and mind the seasons!',
      'CLICK a bed to plant or water  •  1-4 pick a seed  •  E ends the day',
      'Press SPACE or click anywhere to start',
    ]);
  } else if (state.screen === 'paused') {
    overlay(ctx, 'Paused', ['The garden waits for you.', '', 'Press P to keep gardening'], '#ef6c00');
  } else if (state.screen === 'summary') {
    overlay(ctx, 'A Year in the Valley!', [
      `You planted ${state.stats.planted} seeds and harvested ${state.stats.harvested} crops.`,
      `You sold ${state.stats.sold} crops and earned ${state.stats.earned} coins.`,
      `Final level ${state.level}  •  ${state.xp} XP  •  ${state.coins} coins in the purse.`,
      '',
      'Press R to start a new year',
    ]);
  }
}

export { SEASON_NAMES };
