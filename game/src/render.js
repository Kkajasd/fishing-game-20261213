// render.js — painting Gullmere Pier on a 1280x720 canvas: a sky that walks
// from first light to lantern-light, layered hills and pines, the lighthouse,
// animated water with a sun-road on it, the pier and its angler, fish drawn
// fin by fin, and the day log that shows what the day was worth. Everything
// is vector shapes drawn each frame; there are no image assets at all.

import { RARITY_NAMES, SKY, SPECIES, UPGRADES, VIEW, clockLabel, phaseName } from './config.js';

const W = VIEW.w, H = VIEW.h, WY = VIEW.waterY;
const PANEL_X = 1006;

function hexRgb(color) {
  if (color.startsWith('rgb')) return color.match(/\d+/g).map(Number);
  return [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
function skyAt(dayT) {
  let i = 0;
  while (i < SKY.length - 2 && dayT > SKY[i + 1][0]) i++;
  const a = SKY[i], b = SKY[i + 1];
  const t = Math.max(0, Math.min(1, (dayT - a[0]) / (b[0] - a[0])));
  return { top: mix(a[1], b[1], t), horizon: mix(a[2], b[2], t), waterTop: mix(a[3], b[3], t), waterDeep: mix(a[4], b[4], t), sun: mix(a[5], b[5], t) };
}
// Deterministic scatter so sparkles and stars never flicker randomly.
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFish(ctx, x, y, size, angle, sp, flip = 1, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;
  const L = size * (sp && sp.long ? 1.5 : 1);
  const Hh = size * (sp && sp.long ? 0.3 : 0.46);
  if (sp && sp.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 1.15);
    g.addColorStop(0, 'rgba(255,226,140,0.55)');
    g.addColorStop(1, 'rgba(255,226,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, L * 1.15, 0, Math.PI * 2); ctx.fill();
  }
  const body = sp ? sp.body : '#33506b';
  const belly = sp ? sp.belly : '#33506b';
  const fin = sp ? sp.fin : '#26405a';
  // Tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.82, 0);
  ctx.quadraticCurveTo(-L * 1.28, -Hh * 1.25, -L * 1.18, -Hh * 0.15);
  ctx.quadraticCurveTo(-L * 1.05, 0, -L * 1.18, Hh * 0.15);
  ctx.quadraticCurveTo(-L * 1.28, Hh * 1.25, -L * 0.82, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.35, -Hh * 0.82);
  ctx.quadraticCurveTo(0, -Hh * 1.7, L * 0.34, -Hh * 0.78);
  ctx.quadraticCurveTo(0, -Hh * 0.55, -L * 0.35, -Hh * 0.82);
  ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -Hh, 0, Hh);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.9, 0);
  ctx.quadraticCurveTo(-L * 0.25, -Hh * 1.15, L * 0.45, -Hh * 0.72);
  ctx.quadraticCurveTo(L * 0.95, -Hh * 0.3, L, 0);
  ctx.quadraticCurveTo(L * 0.95, Hh * 0.34, L * 0.45, Hh * 0.74);
  ctx.quadraticCurveTo(-L * 0.25, Hh * 1.12, -L * 0.9, 0);
  ctx.fill();
  // Pattern, clipped to the body
  if (sp) {
    ctx.save();
    ctx.clip();
    ctx.globalAlpha = alpha * 0.5;
    if (sp.pattern === 'bars') {
      ctx.fillStyle = fin;
      for (let i = 0; i < 5; i++) ctx.fillRect(-L * 0.55 + i * L * 0.3, -Hh * 1.2, L * 0.13, Hh * 2.4);
    } else if (sp.pattern === 'stripe') {
      ctx.fillStyle = belly;
      ctx.fillRect(-L, -Hh * 0.16, L * 2, Hh * 0.3);
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = fin;
      for (let i = 0; i < 16; i++) {
        const px = -L * 0.7 + hash(i * 3 + size) * L * 1.45;
        const py = -Hh * 0.8 + hash(i * 7 + size) * Hh * 1.5;
        ctx.beginPath(); ctx.arc(px, py, size * 0.055, 0, Math.PI * 2); ctx.fill();
      }
    } else if (sp.pattern === 'patches') {
      ctx.fillStyle = fin;
      for (let i = 0; i < 6; i++) {
        const px = -L * 0.6 + hash(i * 11 + size) * L * 1.3;
        const py = -Hh * 0.7 + hash(i * 5 + size) * Hh * 1.3;
        ctx.beginPath(); ctx.ellipse(px, py, size * 0.24, size * 0.15, hash(i) * 2, 0, Math.PI * 2); ctx.fill();
      }
    } else { // scales
      ctx.strokeStyle = fin;
      ctx.lineWidth = 1.6;
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 7; col++) {
          ctx.beginPath();
          ctx.arc(-L * 0.62 + col * L * 0.22 + (row % 2) * L * 0.11, -Hh * 0.62 + row * Hh * 0.42, size * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  // Pectoral fin, gill, eye, mouth
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.28, Hh * 0.25);
  ctx.quadraticCurveTo(L * 0.02, Hh * 1.05, -L * 0.22, Hh * 0.9);
  ctx.quadraticCurveTo(L * 0.05, Hh * 0.45, L * 0.28, Hh * 0.25);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1.4, size * 0.035);
  ctx.beginPath();
  ctx.arc(L * 0.52, 0, Hh * 0.78, -0.9, 0.9);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.72, -Hh * 0.28, size * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14202c';
  ctx.beginPath(); ctx.arc(L * 0.75, -Hh * 0.28, size * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.78, -Hh * 0.34, size * 0.022, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.lineWidth = Math.max(1.2, size * 0.03);
  ctx.beginPath(); ctx.arc(L * 0.94, Hh * 0.14, size * 0.09, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - s * 0.05, y - s * 0.22, s * 0.1, s * 0.22);
  for (let i = 0; i < 3; i++) {
    const wdt = s * (0.62 - i * 0.16);
    const top = y - s * (0.45 + i * 0.34);
    ctx.beginPath();
    ctx.moveTo(x - wdt / 2, top + s * 0.42);
    ctx.lineTo(x, top);
    ctx.lineTo(x + wdt / 2, top + s * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

function drawSky(ctx, world, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, WY);
  g.addColorStop(0, sky.top);
  g.addColorStop(1, sky.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WY + 2);
  const dusk = Math.max(0, (world.dayT - 0.86) / 0.14);
  const dawn = Math.max(0, 1 - world.dayT / 0.1);
  const starA = Math.max(dusk, dawn) * 0.9;
  if (starA > 0.03) {
    for (let i = 0; i < 90; i++) {
      const x = hash(i * 3.1) * W, y = hash(i * 7.7) * 300;
      ctx.globalAlpha = starA * (0.35 + hash(i) * 0.65) * (0.7 + 0.3 * Math.sin(world.t * 2 + i));
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x, y, 1 + hash(i * 2) * 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Sun walks an arc; at lantern-light the moon takes over.
  const sunX = 140 + world.dayT * 860;
  const sunY = 392 - Math.sin(Math.min(1, world.dayT * 1.04) * Math.PI) * 300;
  const [sr, sg, sb] = hexRgb(sky.sun);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, `rgba(${sr},${sg},${sb},0.85)`);
  glow.addColorStop(0.35, `rgba(${sr},${sg},${sb},0.32)`);
  glow.addColorStop(1, `rgba(${sr},${sg},${sb},0)`);
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sunX, sunY, 190, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, world.dayT > 0.95 ? 24 : 34, 0, Math.PI * 2); ctx.fill();
  if (world.dayT > 0.95) { // crescent shadow
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(sunX + 13, sunY - 7, 21, 0, Math.PI * 2); ctx.fill();
  }
  // Clouds: soft clustered ellipses, tinted by the hour.
  for (const c of world.clouds) {
    ctx.fillStyle = mix('#ffffff', sky.horizon, 0.45);
    ctx.globalAlpha = 0.82;
    for (let i = 0; i < 5; i++) {
      const cx = c.x + (i - 2) * 34 * c.s;
      const cy = c.y + Math.sin(i * 2.1) * 7 * c.s;
      ctx.beginPath();
      ctx.ellipse(cx, cy, (44 - Math.abs(i - 2) * 8) * c.s, 17 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Gulls
  ctx.strokeStyle = 'rgba(30,45,65,0.75)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const b of world.birds) {
    const flap = Math.sin(world.t * 7 + b.phase) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 13, b.y + flap);
    ctx.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 13, b.y + flap);
    ctx.stroke();
  }
  return { sunX, sunY };
}

function drawHills(ctx, world, sky) {
  // Far snow-capped range
  ctx.fillStyle = mix(sky.top, '#5a6f96', 0.55);
  ctx.beginPath();
  ctx.moveTo(0, WY);
  const peaks = [[0, 330], [130, 238], [250, 318], [390, 205], [520, 300], [650, 232], [790, 322], [920, 248], [1060, 330], [1280, 280], [1280, WY]];
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [x, y] of [[130, 238], [390, 205], [650, 232], [920, 248]]) {
    ctx.beginPath();
    ctx.moveTo(x - 30, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 30, y + 34);
    ctx.lineTo(x + 12, y + 24); ctx.lineTo(x, y + 36); ctx.lineTo(x - 14, y + 22);
    ctx.closePath(); ctx.fill();
  }
  // Near forested ridge
  ctx.fillStyle = mix('#2c4a44', sky.top, 0.3);
  ctx.beginPath();
  ctx.moveTo(0, WY);
  ctx.quadraticCurveTo(240, 356, 520, 392);
  ctx.quadraticCurveTo(800, 356, 1280, 398);
  ctx.lineTo(1280, WY);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const x = 16 + i * 28 + hash(i * 3) * 12;
    const y = 398 + Math.sin(x * 0.006) * 14 + hash(i) * 8;
    pine(ctx, x, y + 22, 34 + hash(i * 5) * 30, mix('#1e3a34', sky.top, 0.25));
  }
  // Lighthouse on its point, beam sweeping once the light fades.
  const lx = 918, ly = 402;
  ctx.fillStyle = '#3a3f4a';
  ctx.beginPath();
  ctx.moveTo(lx - 52, WY); ctx.lineTo(lx - 20, ly + 6); ctx.lineTo(lx + 34, ly + 6); ctx.lineTo(lx + 62, WY);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#c9563c' : '#f2ead8';
    const wdt = 32 - i * 3;
    ctx.fillRect(lx - wdt / 2, ly - 6 - (i + 1) * 27, wdt, 27);
  }
  ctx.fillStyle = '#2c3242';
  ctx.fillRect(lx - 13, ly - 130, 26, 16);
  ctx.beginPath(); ctx.moveTo(lx - 18, ly - 130); ctx.lineTo(lx, ly - 152); ctx.lineTo(lx + 18, ly - 130); ctx.closePath(); ctx.fill();
  const lampOn = world.dayT > 0.78 || world.dayT < 0.1;
  ctx.fillStyle = lampOn ? '#ffe9a0' : '#9fb6c4';
  ctx.fillRect(lx - 8, ly - 126, 16, 10);
  if (lampOn) {
    const ang = Math.sin(world.t * 0.45) * 0.5 + 2.75;
    const beam = ctx.createLinearGradient(lx, ly - 121, lx + Math.cos(ang) * 420, ly - 121 + Math.sin(ang) * 420);
    beam.addColorStop(0, 'rgba(255,233,160,0.4)');
    beam.addColorStop(1, 'rgba(255,233,160,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 121);
    ctx.lineTo(lx + Math.cos(ang - 0.07) * 430, ly - 121 + Math.sin(ang - 0.07) * 430);
    ctx.lineTo(lx + Math.cos(ang + 0.07) * 430, ly - 121 + Math.sin(ang + 0.07) * 430);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, world, sky, sunX) {
  const g = ctx.createLinearGradient(0, WY, 0, H);
  g.addColorStop(0, sky.waterTop);
  g.addColorStop(0.25, mix(sky.waterTop, sky.waterDeep, 0.55));
  g.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WY, W, H - WY);
  // Light rays slanting into the green
  ctx.globalAlpha = 0.07 + 0.05 * Math.sin(Math.min(1, world.dayT) * Math.PI);
  ctx.fillStyle = '#fff6d8';
  for (let i = 0; i < 6; i++) {
    const x = 180 + i * 160 + Math.sin(world.t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, WY); ctx.lineTo(x + 46, WY); ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // The sun-road: broken glitter under the sun
  for (let i = 0; i < 110; i++) {
    const row = hash(i * 13.7);
    const y = WY + 8 + row * 240;
    const spread = 26 + row * 130;
    const x = sunX + (hash(i * 5.3) - 0.5) * 2 * spread + Math.sin(world.t * 1.8 + i) * 7;
    const len = 8 + hash(i * 3) * 30 * (0.4 + row);
    ctx.globalAlpha = 0.16 + 0.5 * Math.abs(Math.sin(world.t * 2.4 + i * 1.7)) * (1 - row * 0.55);
    ctx.strokeStyle = sky.sun;
    ctx.lineWidth = 2 + row * 2;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Wave strokes
  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 64; i++) {
    const row = hash(i * 9.1);
    const y = WY + 12 + row * 258;
    const x = ((hash(i * 4.7) * 1300 + world.t * (9 + row * 16)) % 1340) - 30;
    const len = 16 + row * 44;
    ctx.lineWidth = 1.4 + row * 1.8;
    ctx.globalAlpha = 0.1 + row * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3.4, x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Golden ripple: a feeding spot worth aiming at
  if (world.golden.active && world.mode !== 'title') {
    const gx = world.golden.x;
    for (let i = 0; i < 3; i++) {
      const p = ((world.t * 0.55 + i / 3) % 1);
      ctx.globalAlpha = (1 - p) * 0.85;
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(gx, WY + 6, 12 + p * 52, 3 + p * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) {
      const sx = gx + (hash(i * 6 + Math.floor(world.t * 2)) - 0.5) * 76;
      ctx.fillStyle = '#ffe9a0';
      ctx.beginPath(); ctx.arc(sx, WY + 2 + hash(i * 3) * 12, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Kelp, rocks, and the silhouettes of fish going about their day
  for (let i = 0; i < 12; i++) {
    const x = 70 + i * 82 + hash(i * 7) * 30;
    ctx.strokeStyle = 'rgba(46,110,84,0.65)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + Math.sin(world.t * 1.3 + i) * 16, H - 52, x + Math.sin(world.t * 1.3 + i + 1) * 22, H - 96 - hash(i) * 46);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(24,38,52,0.8)';
  for (let i = 0; i < 8; i++) {
    const x = 40 + i * 150 + hash(i * 11) * 60;
    ctx.beginPath();
    ctx.ellipse(x, H - 6, 46 + hash(i) * 40, 20 + hash(i * 2) * 14, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  for (const f of world.ambientFish) {
    const wiggle = Math.sin(world.t * 5 + f.phase) * 0.1;
    drawFish(ctx, f.x, f.y, f.size, wiggle * f.dir, null, f.dir, 0.42);
  }
  // Ripples left by splashes and nibbles
  for (const r of world.ripples) {
    ctx.globalAlpha = Math.max(0, 0.65 * (1 - r.t / 1.15));
    ctx.strokeStyle = '#eaf7fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, WY + 5, r.r, r.r * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawPierAndAngler(ctx, world) {
  const deckY = VIEW.deckY;
  // Posts going down into the water, with their reflections
  for (const px of [36, 150, 264, 378, 428]) {
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(px, deckY, 15, 150);
    ctx.fillStyle = 'rgba(90,64,48,0.35)';
    ctx.fillRect(px + 2, deckY + 150, 11, 44);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(px + 7, WY + 34, 20, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Deck planks
  for (let i = 0; i < 15; i++) {
    const x = i * 31;
    ctx.fillStyle = i % 2 ? '#8a6248' : '#7c563e';
    ctx.fillRect(x, deckY, 29, 17);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, deckY + 14, 29, 3);
    ctx.fillStyle = '#4c3626';
    ctx.beginPath(); ctx.arc(x + 6, deckY + 8, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 23, deckY + 8, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#68482f';
  ctx.fillRect(0, deckY + 17, 452, 9);
  // Lantern post at the pier's end
  const lampOn = world.dayT > 0.7 || world.dayT < 0.12 || world.upgrades.lantern > 0;
  ctx.fillStyle = '#3c3244';
  ctx.fillRect(416, deckY - 118, 7, 118);
  ctx.fillRect(404, deckY - 124, 31, 7);
  if (lampOn) {
    const g = ctx.createRadialGradient(419, deckY - 104, 2, 419, deckY - 104, 96);
    g.addColorStop(0, 'rgba(255,214,120,0.75)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(419, deckY - 104, 96, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#2c3242';
  rr(ctx, 407, deckY - 118, 24, 30, 4); ctx.fill();
  ctx.fillStyle = lampOn ? '#ffe2a0' : '#aebfd0';
  rr(ctx, 411, deckY - 114, 16, 22, 3); ctx.fill();
  // Crate, tackle box, coiled rope, bucket of the day's catch
  ctx.fillStyle = '#9a7048';
  ctx.fillRect(96, deckY - 40, 52, 40);
  ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 3;
  ctx.strokeRect(96, deckY - 40, 52, 40);
  ctx.beginPath(); ctx.moveTo(96, deckY - 40); ctx.lineTo(148, deckY); ctx.moveTo(148, deckY - 40); ctx.lineTo(96, deckY); ctx.stroke();
  ctx.fillStyle = '#b8452e';
  rr(ctx, 168, deckY - 26, 54, 26, 5); ctx.fill();
  ctx.fillStyle = '#8c3220';
  ctx.fillRect(168, deckY - 26, 54, 8);
  ctx.strokeStyle = '#5e2013'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(195, deckY - 26, 13, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#c9b088'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(258, deckY - 4 - i * 5, 24 - i * 4, 7, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const inBucket = Math.min(4, world.catches.length);
  for (let i = 0; i < inBucket; i++) {
    const sp = world.catches[world.catches.length - 1 - i].species;
    drawFish(ctx, 306 + i * 9, deckY - 34 - (i % 2) * 7, 21, -1.25 + i * 0.22, sp, 1, 1);
  }
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath();
  ctx.moveTo(288, deckY - 34); ctx.lineTo(338, deckY - 34); ctx.lineTo(330, deckY); ctx.lineTo(296, deckY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6a76';
  ctx.fillRect(286, deckY - 38, 54, 7);

  // ---- The angler ----
  const ax = 356, feet = deckY;
  const bob = Math.sin(world.t * 1.9) * 1.6;
  const lean = world.mode === 'charge' ? -world.power * 7
    : world.mode === 'reel' && world.hooked ? -world.hooked.tension * 9 : 0;
  ctx.save();
  ctx.translate(ax, feet);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(4, 3, 42, 7, 0, 0, Math.PI * 2); ctx.fill();
  // legs and boots
  ctx.fillStyle = '#3c4a5e';
  ctx.fillRect(-17, -58 + bob * 0.3, 14, 52);
  ctx.fillRect(5, -58 + bob * 0.3, 14, 52);
  ctx.fillStyle = '#2c2018';
  rr(ctx, -21, -10, 24, 10, 3); ctx.fill();
  rr(ctx, 3, -10, 26, 10, 3); ctx.fill();
  // coat
  const coat = ctx.createLinearGradient(0, -132, 0, -48);
  coat.addColorStop(0, '#2e7d74');
  coat.addColorStop(1, '#1f5a54');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-24 + lean, -52);
  ctx.quadraticCurveTo(-28 + lean, -108, -14 + lean, -128 + bob);
  ctx.lineTo(18 + lean, -128 + bob);
  ctx.quadraticCurveTo(28 + lean, -104, 24 + lean, -52);
  ctx.quadraticCurveTo(0, -44, -24 + lean, -52);
  ctx.fill();
  ctx.fillStyle = '#e8b34b';
  ctx.fillRect(-3 + lean, -126 + bob, 6, 74); // zip
  ctx.fillStyle = '#17504a';
  rr(ctx, -22 + lean, -82, 17, 15, 3); ctx.fill();
  rr(ctx, 7 + lean, -82, 17, 15, 3); ctx.fill();
  // scarf, fluttering
  ctx.fillStyle = '#c9563c';
  rr(ctx, -15 + lean, -138 + bob, 34, 13, 6); ctx.fill();
  ctx.beginPath();
  const flutter = Math.sin(world.t * 4.4) * 6;
  ctx.moveTo(-14 + lean, -130 + bob);
  ctx.quadraticCurveTo(-38 + lean, -122 + bob + flutter, -46 + lean, -98 + bob + flutter * 1.6);
  ctx.lineTo(-30 + lean, -94 + bob + flutter);
  ctx.quadraticCurveTo(-24 + lean, -114 + bob, -6 + lean, -124 + bob);
  ctx.closePath(); ctx.fill();
  // head and beanie
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(2 + lean, -152 + bob, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8c4a2e';
  ctx.beginPath(); ctx.arc(2 + lean, -156 + bob, 17.5, Math.PI * 1.02, Math.PI * 2.02); ctx.fill();
  ctx.fillRect(-16 + lean, -162 + bob, 37, 8);
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath(); ctx.arc(2 + lean, -174 + bob, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2018';
  ctx.beginPath(); ctx.arc(11 + lean, -151 + bob, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b87a52'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(10 + lean, -143 + bob, 5, 0.3, 1.7); ctx.stroke();
  ctx.fillStyle = 'rgba(232,130,110,0.55)';
  ctx.beginPath(); ctx.arc(14 + lean, -145 + bob, 4.4, 0, Math.PI * 2); ctx.fill();
  // arms reaching to the rod grip
  const hand = { x: 0, y: -120 + bob };
  ctx.strokeStyle = '#25665e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(12 + lean, -118 + bob); ctx.quadraticCurveTo(30, -112 + bob, hand.x + 34, hand.y + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10 + lean, -116 + bob); ctx.quadraticCurveTo(12, -104 + bob, hand.x + 22, hand.y + 12); ctx.stroke();
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(hand.x + 34, hand.y + 2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x + 22, hand.y + 12, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // ---- Rod and line ----
  const grip = { x: ax + 30, y: feet - 118 + bob };
  const tip = world.rodTip();
  ctx.strokeStyle = '#6e4a2a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 26, grip.y + 16);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 26, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#a87c4c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, (grip.y + tip.y) / 2 - 24, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#c9ccd2';
  ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7d8a96';
  ctx.beginPath(); ctx.arc(grip.x + 6, grip.y + 13, 4.5, 0, Math.PI * 2); ctx.fill();

  const lineTo = lineTarget(world);
  if (lineTo) {
    const sag = world.mode === 'reel' ? 6 : 42;
    for (const [style, width] of [['rgba(18,32,46,0.55)', 3.6], ['rgba(252,253,255,0.95)', 1.9]]) {
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + lineTo.x) / 2, Math.max(tip.y, lineTo.y) + sag, lineTo.x, lineTo.y);
      ctx.stroke();
    }
  }
}

function lineTarget(world) {
  if (world.mode === 'cast' || world.mode === 'wait' || world.mode === 'bite') {
    return { x: world.bobber.x, y: world.bobber.y };
  }
  if (world.mode === 'reel' && world.hooked) {
    return { x: world.hooked.x, y: world.hooked.y - 6 };
  }
  return null;
}

function drawBobberAndFish(ctx, world) {
  if (world.mode === 'wait' || world.mode === 'bite' || world.mode === 'cast') {
    const b = world.bobber;
    // the approaching shadow under the bobber
    if (world.mode !== 'cast' && world.shadow.species) {
      drawFish(ctx, world.shadow.x, world.shadow.y, 44, Math.sin(world.t * 3) * 0.12, world.shadow.species, world.shadow.x < b.x ? 1 : -1, 0.5);
    }
    ctx.save();
    ctx.translate(b.x, b.y - b.dip * 6);
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8452e';
    ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.6, -17, 3.2, 10);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(0, -18, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (world.mode === 'bite') {
      const pop = 1 + Math.sin(world.t * 18) * 0.14;
      ctx.save();
      ctx.translate(b.x, b.y - 62);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#b8862e'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#7a3a14';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();
    }
  }
  if (world.mode === 'reel' && world.hooked) {
    const h = world.hooked;
    const leaping = h.y < WY - 6;
    const angle = leaping ? Math.sin(world.t * 6) * 0.55 - 0.25 : Math.sin(world.t * 4.2) * 0.16;
    const size = 40 + Math.min(46, h.kg * 7);
    drawFish(ctx, h.x, h.y, size, angle, h.species, -1, leaping ? 1 : 0.92);
    // droplets streaming off a leaping fish
    if (leaping) {
      ctx.fillStyle = 'rgba(234,247,252,0.9)';
      for (let i = 0; i < 12; i++) {
        const dx = (hash(i * 3 + Math.floor(world.t * 9)) - 0.5) * size * 1.7;
        const dy = hash(i * 7 + Math.floor(world.t * 9)) * 44;
        ctx.beginPath(); ctx.arc(h.x + dx, h.y + 14 + dy, 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // particles and floaters
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.8);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(20,30,40,0.6)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function pill(ctx, x, y, w, label, value, accent) {
  ctx.fillStyle = 'rgba(13,32,44,0.78)';
  rr(ctx, x, y, w, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = accent;
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText(label, x + 13, y + 18);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(value, x + 13, y + 39);
}

function drawHud(ctx, world) {
  pill(ctx, 16, 14, 196, `DAY ${world.day} · ${phaseName(world.dayT).toUpperCase()}`, clockLabel(world.dayT), '#ffd76a');
  // sun-path bar inside the day pill's neighbour
  ctx.fillStyle = 'rgba(13,32,44,0.78)';
  rr(ctx, 222, 14, 196, 46, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DAYLIGHT LEFT', 235, 32);
  const grad = ctx.createLinearGradient(235, 0, 405, 0);
  grad.addColorStop(0, '#ffb27a'); grad.addColorStop(0.5, '#fff3c4'); grad.addColorStop(1, '#e06a5e');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 235, 39, 170, 9, 4); ctx.fill();
  ctx.fillStyle = grad;
  rr(ctx, 235, 39, Math.max(8, 170 * (1 - world.dayT)), 9, 4); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath(); ctx.arc(235 + 170 * world.dayT, 43.5, 6, 0, Math.PI * 2); ctx.fill();
  pill(ctx, 428, 14, 150, 'COINS', `${world.coins}`, '#ffd76a');
  pill(ctx, 588, 14, 170, 'CATCHES TODAY', `${world.catches.length} fish`, '#9fe8d8');
  pill(ctx, 768, 14, 218, 'HARBOURMASTER QUOTA', `${world.earnedToday} / ${world.quota} coins`, '#ffb27a');

  // context prompt, bottom left
  const prompts = {
    aim: 'Move mouse / ← → to aim · hold SPACE or mouse to charge the cast',
    charge: 'Release to cast — land in the golden ripple for rarer fish!',
    cast: 'Away it flies…',
    wait: 'Wait for the bobber to plunge…  (B shop · L log · P pause)',
    bite: 'STRIKE! Press SPACE or click!',
    reel: 'HOLD to reel · release when it surges or the line will snap',
    caught: 'Counted in the log! SPACE to cast again',
    dayend: 'The harbour bell has rung',
    title: '',
  };
  const prompt = world.shopOpen ? 'Click a row or press 1–4 to buy · B or Esc to close'
    : prompts[world.mode] || '';
  if (prompt) {
    ctx.font = 'bold 17px Verdana, sans-serif';
    const wdt = ctx.measureText(prompt).width + 36;
    ctx.fillStyle = 'rgba(13,32,44,0.82)';
    rr(ctx, 16, H - 52, wdt, 38, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.textAlign = 'left';
    ctx.fillText(prompt, 34, H - 27);
  }
  if (world.bannerTimer > 0 && world.banner) {
    ctx.font = 'italic bold 21px Georgia, serif';
    const wdt = ctx.measureText(world.banner).width + 44;
    ctx.globalAlpha = Math.min(1, world.bannerTimer / 0.5);
    ctx.fillStyle = 'rgba(13,32,44,0.85)';
    rr(ctx, (PANEL_X - wdt) / 2, 74, wdt, 42, 14); ctx.fill();
    ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.textAlign = 'center';
    ctx.fillText(world.banner, PANEL_X / 2, 102);
    ctx.globalAlpha = 1;
  }
  // aim marker and charge meter
  if (world.mode === 'aim' || world.mode === 'charge') {
    const tx = world.targetX();
    ctx.strokeStyle = 'rgba(255,215,106,0.9)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.ellipse(tx, WY + 6, 40, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.moveTo(tx, WY - 26 + Math.sin(world.t * 4) * 4);
    ctx.lineTo(tx - 9, WY - 42 + Math.sin(world.t * 4) * 4);
    ctx.lineTo(tx + 9, WY - 42 + Math.sin(world.t * 4) * 4);
    ctx.closePath(); ctx.fill();
    if (world.mode === 'charge') {
      ctx.fillStyle = 'rgba(13,32,44,0.88)';
      rr(ctx, 330, 130, 340, 46, 12); ctx.fill();
      ctx.strokeStyle = '#ffd76a'; ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 12px Verdana, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('CAST POWER — RELEASE TO THROW', 344, 148);
      const pg = ctx.createLinearGradient(344, 0, 656, 0);
      pg.addColorStop(0, '#7fd8a8'); pg.addColorStop(0.7, '#ffd76a'); pg.addColorStop(1, '#e06a5e');
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      rr(ctx, 344, 154, 312, 13, 6); ctx.fill();
      ctx.fillStyle = pg;
      rr(ctx, 344, 154, Math.max(10, 312 * world.power), 13, 6); ctx.fill();
    }
  }
  // tension duel meter
  if (world.mode === 'reel' && world.hooked) {
    const h = world.hooked;
    const x = 250, y = H - 154, wdt = 500;
    ctx.fillStyle = 'rgba(13,32,44,0.88)';
    rr(ctx, x - 18, y - 44, wdt + 36, 120, 16); ctx.fill();
    ctx.strokeStyle = h.tension > 0.86 ? '#e06a5e' : 'rgba(255,215,106,0.6)';
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(h.species.rarity >= 4 ? 'Something legendary is fighting…' : 'On the line!', x, y - 18);
    ctx.textAlign = 'right';
    ctx.fillStyle = h.surge > 0 ? '#ffb27a' : '#9fe8d8';
    ctx.font = 'bold 14px Verdana, sans-serif';
    ctx.fillText(h.surge > 0 ? 'IT SURGES — EASE OFF!' : 'steady… reel it in', x + wdt, y - 18);
    // distance
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, y, wdt, 13, 6); ctx.fill();
    ctx.fillStyle = '#7fd8e8';
    rr(ctx, x, y, wdt * (1 - h.dist), 13, 6); ctx.fill();
    ctx.fillStyle = '#cfeef8';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DISTANCE TO THE NET', x, y + 28);
    // tension with its green zone and the red snap zone
    const ty = y + 38;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, ty, wdt, 13, 6); ctx.fill();
    ctx.fillStyle = 'rgba(127,216,168,0.55)';
    ctx.fillRect(x + wdt * 0.3, ty, wdt * 0.42, 13);
    ctx.fillStyle = 'rgba(224,106,94,0.65)';
    ctx.fillRect(x + wdt * 0.86, ty, wdt * 0.14, 13);
    const tg = ctx.createLinearGradient(x, 0, x + wdt, 0);
    tg.addColorStop(0, '#7fd8a8'); tg.addColorStop(0.72, '#ffd76a'); tg.addColorStop(1, '#e06a5e');
    ctx.fillStyle = tg;
    rr(ctx, x, ty, Math.max(8, wdt * Math.min(1, h.tension)), 13, 6); ctx.fill();
    ctx.fillStyle = '#ffe9a0';
    ctx.fillText('LINE TENSION', x, ty + 28);
  }
}

function drawLogPanel(ctx, world) {
  const x = PANEL_X, y = 14, wdt = W - PANEL_X - 14, hgt = 470;
  ctx.fillStyle = 'rgba(10,28,40,0.86)';
  rr(ctx, x, y, wdt, hgt, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText('GULLMERE DAY LOG', x + wdt / 2, y + 34);
  ctx.fillStyle = '#9fc4d4';
  ctx.font = 'italic 13px Georgia, serif';
  ctx.fillText(`Day ${world.day} · every catch counted`, x + wdt / 2, y + 55);
  ctx.strokeStyle = 'rgba(255,215,106,0.4)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 18, y + 68); ctx.lineTo(x + wdt - 18, y + 68); ctx.stroke();

  const rows = world.catches.slice(-8);
  if (rows.length === 0) {
    ctx.fillStyle = '#cfe3ec';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('No fish yet today.', x + wdt / 2, y + 116);
    ctx.fillText('The bucket is empty,', x + wdt / 2, y + 140);
    ctx.fillText('the water is patient.', x + wdt / 2, y + 164);
  }
  rows.forEach((c, i) => {
    const ry = y + 92 + i * 37;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      rr(ctx, x + 12, ry - 17, wdt - 24, 34, 8); ctx.fill();
    }
    drawFish(ctx, x + 38, ry, 17, 0, c.species, 1, 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.fillText(`#${c.n} ${c.species.name}`, x + 66, ry - 1);
    ctx.fillStyle = '#9fc4d4';
    ctx.font = '12.5px Verdana, sans-serif';
    ctx.fillText(`${c.kg.toFixed(2)} kg · ${'★'.repeat(c.species.rarity)}`, x + 66, ry + 15);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(`${c.value}`, x + wdt - 20, ry + 5);
  });

  // With room to spare, the log notes who is feeding at this hour — the
  // quiet hint that dawn and dusk are worth fishing hard.
  if (rows.length <= 5) {
    const fy = y + 104 + Math.max(1, rows.length) * 37 + 14;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fe8d8';
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText('FEEDING AT THIS HOUR', x + 20, fy);
    const feeding = SPECIES
      .filter((sp) => world.dayT >= sp.hours[0] && world.dayT <= sp.hours[1])
      .sort((a, b) => b.rarity - a.rarity)
      .slice(0, 4);
    feeding.forEach((sp, i) => {
      const ry = fy + 24 + i * 25;
      drawFish(ctx, x + 36, ry - 4, 14, 0, sp, 1, 1);
      ctx.fillStyle = '#e8f2f6';
      ctx.font = '13.5px Georgia, serif';
      ctx.fillText(sp.name, x + 60, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#9fc4d4';
      ctx.font = '11.5px Verdana, sans-serif';
      ctx.fillText(sp.zone, x + wdt - 20, ry);
      ctx.textAlign = 'left';
    });
  }

  const footY = y + hgt - 96;
  ctx.strokeStyle = 'rgba(255,215,106,0.4)';
  ctx.beginPath(); ctx.moveTo(x + 18, footY); ctx.lineTo(x + wdt - 18, footY); ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe3ec';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText("TODAY'S WORTH", x + 20, footY + 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`${world.earnedToday} coins`, x + wdt - 20, footY + 28);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, x + 20, footY + 40, wdt - 40, 11, 5); ctx.fill();
  ctx.fillStyle = world.earnedToday >= world.quota ? '#7fd8a8' : '#ffb27a';
  rr(ctx, x + 20, footY + 40, Math.max(8, (wdt - 40) * Math.min(1, world.earnedToday / world.quota)), 11, 5); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fc4d4';
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillText(world.earnedToday >= world.quota
    ? 'Quota met — the harbourmaster smiles!'
    : `Quota ${world.quota} · ${world.quota - world.earnedToday} to go`, x + 20, footY + 70);
  if (world.bestToday) {
    ctx.fillText(`Best: ${world.bestToday.species.name} (${world.bestToday.value})`, x + 20, footY + 88);
  }
  // tackle summary under the log
  const ty = y + hgt + 14;
  ctx.fillStyle = 'rgba(10,28,40,0.82)';
  rr(ctx, x, ty, wdt, 118, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(159,232,216,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9fe8d8';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText('TACKLE  ·  B = SHOP', x + 18, ty + 26);
  UPGRADES.forEach((up, i) => {
    const ry = ty + 48 + i * 19;
    ctx.fillStyle = '#e8f2f6';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(up.name, x + 18, ry);
    for (let lvl = 0; lvl < 3; lvl++) {
      ctx.fillStyle = lvl < world.upgrades[up.id] ? '#ffd76a' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + wdt - 66 + lvl * 22, ry - 4, 6, 0, Math.PI * 2); ctx.fill();
    }
  });
}

function drawCaughtCard(ctx, world) {
  const c = world.lastCatch;
  if (!c) return;
  const x = 250, y = 150, wdt = 500, hgt = 300;
  const pop = Math.min(1, (4.2 - world.caughtTimer) * 5);
  ctx.save();
  ctx.translate(x + wdt / 2, y + hgt / 2);
  ctx.scale(0.85 + pop * 0.15, 0.85 + pop * 0.15);
  ctx.translate(-wdt / 2, -hgt / 2);
  ctx.fillStyle = 'rgba(10,28,40,0.92)';
  rr(ctx, 0, 0, wdt, hgt, 22); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fe8d8';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillText(`CATCH #${c.n} · ${RARITY_NAMES[c.species.rarity].toUpperCase()} — COUNTED IN THE LOG`, wdt / 2, 40);
  drawFish(ctx, wdt / 2, 128, 92, Math.sin(world.t * 3) * 0.06, c.species, 1, 1);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText(c.species.name, wdt / 2, 222);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '22px Georgia, serif';
  ctx.fillText('★'.repeat(c.species.rarity) + '☆'.repeat(5 - c.species.rarity), wdt / 2, 252);
  ctx.fillStyle = '#cfe3ec';
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${c.kg.toFixed(2)} kg  ·  worth ${c.value} coins  ·  today: ${world.earnedToday}`, wdt / 2, 282);
  ctx.restore();
}

export const SHOP_LAYOUT = { x: 190, y: 118, w: 620, rowH: 92, top: 196 };

function drawShop(ctx, world) {
  const { x, y, w: wdt, rowH, top } = SHOP_LAYOUT;
  const hgt = top - y + UPGRADES.length * rowH + 26;
  ctx.fillStyle = 'rgba(6,18,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(12,32,46,0.97)';
  rr(ctx, x, y, wdt, hgt, 22); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('⚓  The Tackle Shop  ⚓', x + wdt / 2, y + 48);
  ctx.fillStyle = '#cfe3ec';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(`Old Maren counts your coins: ${world.coins} in the purse`, x + wdt / 2, y + 76);
  UPGRADES.forEach((up, i) => {
    const ry = top + i * rowH;
    const level = world.upgrades[up.id];
    const price = level < 3 ? up.prices[level] : null;
    const afford = price !== null && world.coins >= price;
    ctx.fillStyle = afford ? 'rgba(255,215,106,0.1)' : 'rgba(255,255,255,0.045)';
    rr(ctx, x + 24, ry, wdt - 48, rowH - 14, 14); ctx.fill();
    ctx.strokeStyle = afford ? 'rgba(255,215,106,0.65)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.6; ctx.stroke();
    // little icon per ware
    ctx.save();
    ctx.translate(x + 72, ry + 39);
    ctx.strokeStyle = '#ffd76a'; ctx.fillStyle = '#ffd76a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    if (up.icon === 'rod') {
      ctx.beginPath(); ctx.moveTo(-20, 18); ctx.quadraticCurveTo(4, -6, 24, -22); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(24, -22); ctx.quadraticCurveTo(28, 2, 20, 16); ctx.stroke();
      ctx.fillStyle = '#d8452e'; ctx.beginPath(); ctx.arc(20, 18, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (up.icon === 'line') {
      ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.stroke();
    } else if (up.icon === 'lure') {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      g.addColorStop(0, 'rgba(255,233,160,0.95)'); g.addColorStop(1, 'rgba(255,233,160,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9ccd2'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(2, 14, 8, 0.4, 2.6); ctx.stroke();
    } else {
      ctx.strokeStyle = '#ffd76a';
      rr(ctx, -13, -20, 26, 40, 6); ctx.stroke();
      ctx.fillStyle = '#ffe2a0'; rr(ctx, -8, -14, 16, 28, 4); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -26, 8, Math.PI, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(`${i + 1}. ${up.name}`, x + 122, ry + 34);
    ctx.fillStyle = '#9fc4d4';
    ctx.font = '15px Georgia, serif';
    ctx.fillText(up.blurb, x + 122, ry + 58);
    for (let lvl = 0; lvl < 3; lvl++) {
      ctx.fillStyle = lvl < level ? '#ffd76a' : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + 132 + lvl * 24, ry + 70, 6.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.textAlign = 'right';
    if (price === null) {
      ctx.fillStyle = '#7fd8a8';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.fillText('FINEST', x + wdt - 48, ry + 46);
    } else {
      ctx.fillStyle = afford ? '#ffd76a' : '#e08a7a';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(`${price} coins`, x + wdt - 48, ry + 46);
    }
  });
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(8,22,36,0.34)';
  ctx.fillRect(0, 0, PANEL_X, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 17px Verdana, sans-serif';
  ctx.fillText('✦  G U L L M E R E   P I E R  ✦', PANEL_X / 2, 118);
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.strokeStyle = 'rgba(10,28,40,0.65)'; ctx.lineWidth = 8;
  ctx.strokeText('Lanterntide', PANEL_X / 2, 208);
  ctx.fillText('Lanterntide', PANEL_X / 2, 208);
  ctx.font = 'italic 25px Georgia, serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('One day, one rod, twelve kinds of fish —', PANEL_X / 2, 250);
  ctx.fillText('and a harbourmaster who wants his quota by dusk.', PANEL_X / 2, 284);
  const lines = [
    'Aim with the mouse or ← → · hold SPACE to charge, release to cast',
    'Strike when the bobber plunges · hold to reel, ease off on surges',
    'Golden ripples hide rare fish · B opens the tackle shop',
    'Dawn trout, dusk koi, and something golden after sunset…',
  ];
  ctx.font = '17.5px Verdana, sans-serif';
  lines.forEach((line, i) => {
    const wdt = ctx.measureText(line).width + 40;
    ctx.fillStyle = 'rgba(10,28,40,0.78)';
    rr(ctx, (PANEL_X - wdt) / 2, 318 + i * 46, wdt, 36, 12); ctx.fill();
    ctx.fillStyle = '#eaf4f8';
    ctx.fillText(line, PANEL_X / 2, 342 + i * 46);
  });
  const pulse = 0.75 + Math.sin(world.t * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('Press ENTER or click to cast off', PANEL_X / 2, 548);
  ctx.globalAlpha = 1;
}

function drawDayEnd(ctx, world) {
  ctx.fillStyle = 'rgba(6,14,28,0.62)';
  ctx.fillRect(0, 0, W, H);
  const x = 290, y = 96, wdt = 700, hgt = 520;
  ctx.fillStyle = 'rgba(12,32,46,0.97)';
  rr(ctx, x, y, wdt, hgt, 24); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.8; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(`Day ${world.day} — the bell has rung`, x + wdt / 2, y + 62);
  const met = world.earnedToday >= world.quota;
  ctx.fillStyle = met ? '#7fd8a8' : '#ffb27a';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText(met
    ? 'Quota met! The harbourmaster doffs his cap to you.'
    : `Short of the ${world.quota}-coin quota — the gulls keep the difference.`, x + wdt / 2, y + 98);
  const stats = [
    ['Fish counted', `${world.catches.length}`],
    ["The day's worth", `${world.earnedToday} coins`],
    ['Coins in purse', `${world.coins}`],
    ['Best catch', world.bestToday ? `${world.bestToday.species.name} · ${world.bestToday.kg.toFixed(2)} kg · ${world.bestToday.value} coins` : '—'],
    ['All-time catches', `${world.allTimeCatches}`],
  ];
  stats.forEach(([label, value], i) => {
    const ry = y + 152 + i * 52;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      rr(ctx, x + 44, ry - 30, wdt - 88, 44, 10); ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fc4d4';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillText(label.toUpperCase(), x + 66, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 23px Georgia, serif';
    ctx.fillText(value, x + wdt - 66, ry + 2);
  });
  if (world.bestToday) drawFish(ctx, x + wdt / 2, y + 448, 54, 0, world.bestToday.species, 1, 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`ENTER — sleep, then Day ${world.day + 1} (quota ${Math.round(world.quota * 1.35 + 60)})`, x + wdt / 2, y + hgt - 26);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(6,18,28,0.66)';
  ctx.fillRect(0, 0, W, H);
  const x = 320, y = 110, wdt = 640, hgt = 500;
  ctx.fillStyle = 'rgba(12,32,46,0.97)';
  rr(ctx, x, y, wdt, hgt, 22); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('How to fish Gullmere', x + wdt / 2, y + 56);
  const lines = [
    ['Aim', 'Mouse, or ← → / A D — shallows, channel, or deep water'],
    ['Cast', 'Hold SPACE / mouse to charge, release to throw'],
    ['Bite', 'When the bobber plunges and “!” pops — strike fast'],
    ['Reel', 'Hold to reel; release during surges to save the line'],
    ['Shop', 'B — rod, line, lure and lantern, three levels each'],
    ['Golden ripple', 'Cast into the shimmer: rarer fish, richer prices'],
    ['The day', '06:00–20:00. Species feed at their own hours'],
    ['Keys', 'P pause · M mute · H this help · Esc close'],
  ];
  lines.forEach(([k, v], i) => {
    const ry = y + 112 + i * 46;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(k, x + 196, ry);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#eaf4f8';
    ctx.font = '16px Verdana, sans-serif';
    ctx.fillText(v, x + 216, ry);
  });
}

export function render(ctx, world) {
  const sky = skyAt(world.dayT);
  const { sunX } = drawSky(ctx, world, sky);
  drawHills(ctx, world, sky);
  drawWater(ctx, world, sky, sunX);
  drawPierAndAngler(ctx, world);
  drawBobberAndFish(ctx, world);
  drawLogPanel(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  else drawHud(ctx, world);
  if (world.mode === 'caught') drawCaughtCard(ctx, world);
  if (world.shopOpen) drawShop(ctx, world);
  if (world.mode === 'dayend') drawDayEnd(ctx, world);
  if (world.helpOpen) drawHelp(ctx);
  if (world.paused) {
    ctx.fillStyle = 'rgba(6,18,28,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText('Paused — the tide waits', W / 2, H / 2);
  }
}
