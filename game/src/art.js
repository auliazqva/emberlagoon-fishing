// art.js — Emberlagoon's procedural painting: a volcanic lagoon at every
// hour of the day, the boat and fisher, and a fish painter that draws each
// species from its data (body, tail, pattern, glow). Canvas only, no assets.

import { VIEW } from './config.js';
import { clamp, lerp } from './random.js';

const { w: W, h: H, waterY } = VIEW;

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

// Sky/water palettes keyed by hour: dawn ember, morning, noon turquoise,
// golden afternoon, caldera dusk. The sun, light and mood all follow.
const PALETTES = [
  { hour: 6,  skyTop:'#3a2e5c', skyMid:'#b84a6e', skyLow:'#ff9a5c', sun:'#ffd9a0',
    waterTop:'#e88a5c', waterMid:'#2e7a8e', waterDeep:'#123a52', hill:'#4a2e4a', glow:0.9 },
  { hour: 9,  skyTop:'#2e7ac8', skyMid:'#6fc8e8', skyLow:'#c8f2e8', sun:'#fff3c2',
    waterTop:'#5fd8d0', waterMid:'#1e9db8', waterDeep:'#0d5a7a', hill:'#2e6b6e', glow:0.35 },
  { hour: 13, skyTop:'#1e6fd8', skyMid:'#4fb8f0', skyLow:'#b8f0f8', sun:'#ffffff',
    waterTop:'#4fe0d8', waterMid:'#12a8c8', waterDeep:'#0a5f8e', hill:'#2a7a72', glow:0.2 },
  { hour: 17, skyTop:'#4a4a9e', skyMid:'#e87a8e', skyLow:'#ffb37a', sun:'#ffe0a8',
    waterTop:'#f0a868', waterMid:'#2a8aa8', waterDeep:'#143a5e', hill:'#4a3560', glow:0.75 },
  { hour: 20, skyTop:'#1c1c42', skyMid:'#6e3560', skyLow:'#e85d3d', sun:'#ff9a5c',
    waterTop:'#c85a4a', waterMid:'#1e5a78', waterDeep:'#0a2440', hill:'#2a1e3e', glow:1 },
];
export function paletteAt(hour) {
  let a = PALETTES[0], b = PALETTES[PALETTES.length - 1];
  for (let i = 0; i < PALETTES.length - 1; i++)
    if (hour >= PALETTES[i].hour && hour <= PALETTES[i + 1].hour) { a = PALETTES[i]; b = PALETTES[i + 1]; break; }
  const t = clamp((hour - a.hour) / Math.max(0.01, b.hour - a.hour), 0, 1);
  const out = { glow: lerp(a.glow, b.glow, t) };
  for (const k of ['skyTop','skyMid','skyLow','sun','waterTop','waterMid','waterDeep','hill'])
    out[k] = mix(a[k], b[k], t);
  return out;
}
export function sunPos(hour) {
  const t = clamp((hour - 6) / 14, 0, 1);
  return { x: lerp(180, 1120, t), y: waterY - 26 - Math.sin(t * Math.PI) * 265, t };
}

function drawSky(ctx, g, pal) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, waterY, [[0, pal.skyTop], [0.55, pal.skyMid], [1, pal.skyLow]]);
  ctx.fillRect(0, 0, W, waterY + 2);
  const sun = sunPos(g.hour);
  const halo = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 190);
  halo.addColorStop(0, 'rgba(255,230,170,0.85)');
  halo.addColorStop(0.25, 'rgba(255,190,110,0.35)');
  halo.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
  // drifting cloud banks, warm-lit underneath
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + g.t * (4 + i)) % (W + 340)) - 170;
    const cy = 52 + (i % 3) * 46 + Math.sin(g.t * 0.12 + i) * 5;
    const s = 0.75 + (i % 4) * 0.22;
    ctx.fillStyle = 'rgba(255,255,255,0.20)';
    for (const [dx, dy, r] of [[0,0,46],[44,6,36],[-46,8,34],[18,-14,34]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.42 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,170,110,0.18)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 16 * s, 62 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // birds riding the caldera thermal
  ctx.strokeStyle = 'rgba(30,24,48,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = ((i * 211 + g.t * (14 + i * 2.4)) % (W + 120)) - 60;
    const by = 92 + (i % 3) * 34 + Math.sin(g.t * 0.9 + i * 1.7) * 8;
    const flap = Math.sin(g.t * 6 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawVolcano(ctx, g, pal) {
  // the caldera: a broad cone behind the lagoon, lava seam glowing at dusk
  const peakX = 565, peakY = 128;
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(215, waterY); ctx.quadraticCurveTo(400, 205, peakX - 58, peakY + 14);
  ctx.lineTo(peakX + 66, peakY + 10);
  ctx.quadraticCurveTo(760, 230, 905, waterY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.moveTo(peakX - 58, peakY + 14); ctx.lineTo(peakX + 66, peakY + 10);
  ctx.quadraticCurveTo(700, 215, 790, waterY); ctx.lineTo(650, waterY);
  ctx.quadraticCurveTo(600, 240, peakX - 10, peakY + 30); ctx.closePath(); ctx.fill();
  // crater glow + lava runnel
  const glow = 0.35 + pal.glow * 0.65;
  ctx.fillStyle = 'rgba(40,22,34,0.85)';
  ctx.beginPath(); ctx.ellipse(peakX + 4, peakY + 13, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(255,${Math.round(110 + glow * 60)},40,${0.55 + glow * 0.45})`;
  ctx.beginPath(); ctx.ellipse(peakX + 4, peakY + 13, 34, 6, 0, 0, Math.PI * 2); ctx.fill();
  // strata shading down the cone
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 7;
  for (const [sx, sy, ex, ey] of [[470, 250, 380, 392], [520, 210, 470, 398], [660, 230, 720, 396]]) {
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo((sx + ex) / 2 - 14, (sy + ey) / 2, ex, ey); ctx.stroke();
  }
  ctx.strokeStyle = `rgba(255,120,40,${0.5 + glow * 0.5})`;
  ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(peakX + 18, peakY + 20);
  ctx.quadraticCurveTo(peakX + 52, peakY + 96, peakX + 34, peakY + 168);
  ctx.quadraticCurveTo(peakX + 22, peakY + 224, peakX + 58, waterY - 6); ctx.stroke();
  ctx.lineWidth = 2.4; ctx.strokeStyle = `rgba(255,190,90,${glow})`;
  ctx.beginPath(); ctx.moveTo(peakX + 18, peakY + 20);
  ctx.quadraticCurveTo(peakX + 52, peakY + 96, peakX + 34, peakY + 168); ctx.stroke();
  // smoke plume drifting east
  for (let i = 0; i < 9; i++) {
    const p = ((g.t * 0.045 + i / 9) % 1);
    const sx = peakX + 6 + p * 190 + Math.sin(p * 9 + i) * 14;
    const sy = peakY - 6 - p * 96;
    ctx.fillStyle = `rgba(240,235,245,${0.30 * (1 - p)})`;
    ctx.beginPath(); ctx.ellipse(sx, sy, 17 + p * 46, 10 + p * 20, -0.2, 0, Math.PI * 2); ctx.fill();
  }
  // side islets + palm silhouettes
  ctx.fillStyle = pal.hill;
  ctx.beginPath(); ctx.ellipse(1058, waterY + 4, 235, 34, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(96, waterY + 6, 170, 30, 0, Math.PI, Math.PI * 2); ctx.fill();
  drawPalm(ctx, 1135, waterY - 2, 1.05, g.t, pal.hill);
  drawPalm(ctx, 1212, waterY + 2, 0.8, g.t + 2, pal.hill);
  drawPalm(ctx, 52, waterY + 2, 0.92, g.t + 4, pal.hill);
}
function drawPalm(ctx, x, y, s, t, color) {
  ctx.strokeStyle = color; ctx.lineCap = 'round';
  ctx.lineWidth = 7 * s;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 8 * s, y - 52 * s, x + 24 * s, y - 88 * s); ctx.stroke();
  ctx.lineWidth = 4.4 * s;
  for (let i = 0; i < 6; i++) {
    const a = -0.25 - i * 0.48 + Math.sin(t * 1.1 + i) * 0.03;
    const tx = x + 24 * s, ty = y - 88 * s;
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(tx + Math.cos(a) * 42 * s, ty + Math.sin(a) * 30 * s - 12 * s,
      tx + Math.cos(a) * 66 * s, ty + Math.sin(a) * 44 * s + 16 * s);
    ctx.stroke();
  }
}

function drawWater(ctx, g, pal) {
  ctx.fillStyle = grad(ctx, 0, waterY, 0, H,
    [[0, pal.waterTop], [0.28, pal.waterMid], [1, pal.waterDeep]]);
  ctx.fillRect(0, waterY, W, H - waterY);
  const sun = sunPos(g.hour);
  // sun glitter path
  for (let i = 0; i < 46; i++) {
    const yy = waterY + 8 + i * 6.6;
    const spread = 26 + i * 3.4;
    const xx = sun.x + Math.sin(g.t * 1.7 + i * 2.39) * spread * 0.55;
    const len = 14 + ((i * 37) % 40) + i * 0.7;
    ctx.strokeStyle = `rgba(255,${205 - i * 2},130,${0.5 - i * 0.008})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(xx - len / 2, yy); ctx.lineTo(xx + len / 2, yy); ctx.stroke();
  }
  // rolling wavelets
  ctx.lineWidth = 2;
  for (let row = 0; row < 9; row++) {
    const yy = waterY + 18 + row * 34;
    ctx.strokeStyle = `rgba(255,255,255,${0.16 - row * 0.012})`;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 26) {
      const y = yy + Math.sin(x * 0.018 + g.t * (1.1 + row * 0.13) + row * 1.7) * (2.4 + row * 0.35);
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // bioluminescent plankton motes, brighter as the light dies
  const motes = Math.round(24 + pal.glow * 70);
  for (let i = 0; i < motes; i++) {
    const mx = (i * 173.3 + Math.sin(g.t * 0.4 + i) * 22) % W;
    const my = waterY + 26 + ((i * 89.7) % (H - waterY - 60)) + Math.sin(g.t + i * 2) * 4;
    ctx.fillStyle = `rgba(120,255,220,${0.12 + pal.glow * 0.4 * (0.5 + 0.5 * Math.sin(g.t * 2 + i * 3))})`;
    ctx.beginPath(); ctx.arc(mx, my, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  // ambient fish silhouettes cruising under the surface
  for (let i = 0; i < 7; i++) {
    const dir = i % 2 ? -1 : 1;
    const speed = 16 + (i % 3) * 9;
    let fx = (i * 197 + g.t * speed * dir) % (W + 220);
    if (fx < -110) fx += W + 220;
    const fy = waterY + 74 + (i % 4) * 52 + Math.sin(g.t * 0.8 + i * 2.2) * 9;
    ctx.save();
    ctx.translate(fx, fy); ctx.scale(dir, 1);
    ctx.fillStyle = 'rgba(8,42,64,0.34)';
    const len = 44 + (i % 3) * 17, wig = Math.sin(g.t * 5 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.1, -len * 0.2, len / 2, 0);
    ctx.quadraticCurveTo(-len * 0.1, len * 0.2, -len / 2, 0);
    ctx.moveTo(-len / 2, 0); ctx.lineTo(-len / 2 - 15, -11 + wig);
    ctx.lineTo(-len / 2 - 15, 11 + wig); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // kelp + coral foreground corners
  drawKelp(ctx, 26, H, 1.15, g.t); drawKelp(ctx, 92, H, 0.85, g.t + 2);
  drawKelp(ctx, 1206, H, 1.05, g.t + 1); drawKelp(ctx, 1264, H, 0.8, g.t + 3);
  ctx.fillStyle = 'rgba(255,122,140,0.8)';
  for (const [cx, cy, r] of [[1188, 694, 17], [1222, 704, 12], [66, 700, 14], [36, 708, 10]]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.7, cy - r * 0.5, r * 0.45, 0, Math.PI * 2); ctx.fill();
  }
}
function drawKelp(ctx, x, y, s, t) {
  ctx.strokeStyle = 'rgba(22,110,80,0.75)'; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.lineWidth = (5 - i) * s;
    const sway = Math.sin(t * 1.2 + i * 1.4 + x) * 13 * s;
    ctx.beginPath(); ctx.moveTo(x + i * 11 * s, y);
    ctx.quadraticCurveTo(x + i * 11 * s + sway, y - 58 * s, x + i * 11 * s - sway * 0.6, y - (104 + i * 17) * s);
    ctx.stroke();
  }
}

// The fish painter: one procedural body per species data — tapered body,
// forked tail, dorsal sail, pattern (bands/stripes/spots/glow), eye, gill.
export function drawFish(ctx, sp, x, y, len, angle = 0, opts = {}) {
  const { flip = 1, alpha = 1, wiggle = 0, silhouette = false } = opts;
  const depth = len * sp.depth;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;
  const body = silhouette ? 'rgba(10,44,68,0.55)' : sp.body;
  const belly = silhouette ? body : sp.belly;
  const fin = silhouette ? body : sp.fin;
  if (!silhouette && sp.pattern.startsWith('glow')) {
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, len * 0.72);
    halo.addColorStop(0, 'rgba(255,170,90,0.4)'); halo.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = halo; ctx.fillRect(-len, -len * 0.7, len * 2, len * 1.4);
  }
  const wag = Math.sin(wiggle) * len * 0.04;
  // tail fin: a fork, never bigger than the body it drives
  ctx.fillStyle = fin;
  const tailX = len * (0.48 + sp.tail * 0.13);
  const tailY = depth * (0.4 + sp.tail * 0.2) + len * 0.025;
  ctx.beginPath();
  ctx.moveTo(-len * 0.36, 0);
  ctx.quadraticCurveTo(-len * 0.44, -tailY * 0.7 + wag, -tailX, -tailY + wag);
  ctx.quadraticCurveTo(-len * 0.46, wag * 0.4, -tailX, tailY + wag);
  ctx.quadraticCurveTo(-len * 0.44, tailY * 0.7 + wag, -len * 0.36, 0);
  ctx.fill();
  // dorsal sail, capped so shallow-bodied species stay fish-shaped
  const sailTop = -depth * 0.4 - Math.min(len * 0.085, depth * 0.42);
  ctx.beginPath();
  ctx.moveTo(-len * 0.22, -depth * 0.4);
  ctx.quadraticCurveTo(len * 0.02, sailTop, len * 0.24, -depth * 0.38);
  ctx.quadraticCurveTo(0, -depth * 0.52, -len * 0.22, -depth * 0.4);
  ctx.fill();
  // body
  const bodyGrad = ctx.createLinearGradient(0, -depth / 2, 0, depth / 2);
  bodyGrad.addColorStop(0, body); bodyGrad.addColorStop(0.62, body); bodyGrad.addColorStop(1, belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.05, -depth * 0.58, len * (0.3 + sp.snout * 0.22), -depth * 0.1);
  ctx.quadraticCurveTo(len * (0.42 + sp.snout * 0.3), 0, len * (0.3 + sp.snout * 0.22), depth * 0.14);
  ctx.quadraticCurveTo(-len * 0.05, depth * 0.58, -len * 0.42, 0);
  ctx.fill();
  if (!silhouette) {
    ctx.save(); ctx.clip();
    if (sp.pattern === 'bands') {
      ctx.fillStyle = fin;
      for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.19, -depth / 2, len * 0.085, depth);
    } else if (sp.pattern === 'stripe') {
      ctx.strokeStyle = fin; ctx.lineWidth = Math.max(2, len * 0.035);
      ctx.beginPath(); ctx.moveTo(-len * 0.42, depth * 0.04);
      ctx.quadraticCurveTo(0, -depth * 0.12, len * 0.44, depth * 0.02); ctx.stroke();
    } else if (sp.pattern === 'spots' || sp.pattern === 'glowspots') {
      ctx.fillStyle = sp.pattern === 'glowspots' ? '#ffd98a' : fin;
      for (let i = 0; i < 11; i++) {
        const sx = -len * 0.34 + ((i * 53) % 68) / 100 * len;
        const sy = Math.sin(i * 2.7) * depth * 0.3;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(1.6, len * 0.028), 0, Math.PI * 2); ctx.fill();
      }
    } else if (sp.pattern === 'glowline') {
      ctx.strokeStyle = '#a8ffe8'; ctx.lineWidth = Math.max(2, len * 0.03);
      ctx.shadowColor = '#6fffd8'; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.moveTo(-len * 0.42, depth * 0.1);
      ctx.quadraticCurveTo(0, depth * 0.28, len * 0.42, depth * 0.06); ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
    // pectoral fin, gill, eye, mouth
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.08, depth * 0.16);
    ctx.quadraticCurveTo(-len * 0.06, depth * 0.52 + wag * 0.4, len * 0.2, depth * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,50,0.35)'; ctx.lineWidth = Math.max(1.6, len * 0.016);
    ctx.beginPath(); ctx.arc(len * 0.2, 0, depth * 0.34, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(len * 0.33, -depth * 0.14, Math.max(2.4, len * 0.042), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#16233c';
    ctx.beginPath(); ctx.arc(len * 0.345, -depth * 0.14, Math.max(1.4, len * 0.024), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,50,0.55)';
    ctx.beginPath(); ctx.arc(len * (0.4 + sp.snout * 0.24), depth * 0.05, len * 0.045, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}

// Boat, fisher and the bending rod. rodTip is shared: the engine casts
// from it, the renderer strings the line to it.
export function rodTip(g) {
  const bob = Math.sin(g.t * 1.3) * 3;
  let bend = 0;
  if (g.phase === 'charging') bend = -g.power * 46;
  else if (g.phase === 'casting') bend = 30 * Math.sin(Math.min(1, g.cast.t) * Math.PI);
  else if (g.phase === 'fight' && g.fight) bend = 14 + g.fight.tension * 0.5;
  else if (g.phase === 'waiting') bend = 7 + Math.sin(g.t * 2.2) * 2.5;
  else if (g.phase === 'caught') bend = 42;
  return { x: 408 + bend * 0.35, y: 332 + bob + bend * 0.62, bend };
}

function drawBoat(ctx, g, pal) {
  const bob = Math.sin(g.t * 1.3) * 3;
  const rock = Math.sin(g.t * 0.9) * 0.012;
  ctx.save();
  ctx.translate(238, 492 + bob); ctx.rotate(rock);
  // hull reflection
  ctx.fillStyle = 'rgba(10,40,60,0.28)';
  ctx.beginPath(); ctx.ellipse(6, 66, 178, 17, 0, 0, Math.PI * 2); ctx.fill();
  // wooden hull with painted stripe
  const hull = grad(ctx, 0, -6, 0, 62, [[0, '#a8622e'], [0.55, '#8a4a20'], [1, '#5e2f12']]);
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-168, -8); ctx.quadraticCurveTo(-150, 44, -84, 56);
  ctx.lineTo(96, 56); ctx.quadraticCurveTo(158, 42, 178, -16);
  ctx.quadraticCurveTo(60, 4, -168, -8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,8,0.55)'; ctx.lineWidth = 2;
  for (const yy of [14, 30, 44]) {
    ctx.beginPath(); ctx.moveTo(-156 + yy, yy); ctx.quadraticCurveTo(0, yy + 10, 164 - yy * 0.4, yy - 6); ctx.stroke();
  }
  ctx.fillStyle = '#14b8a6';
  ctx.beginPath();
  ctx.moveTo(-168, -8); ctx.quadraticCurveTo(60, 4, 178, -16);
  ctx.lineTo(172, -2); ctx.quadraticCurveTo(60, 16, -160, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('E M B E R', 4, 38);
  // mast lantern (lit as dusk falls) + crate + bucket of the day's catch
  ctx.strokeStyle = '#5e3a18'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-118, -4); ctx.lineTo(-118, -118); ctx.stroke();
  const lampGlow = 0.25 + pal.glow * 0.75;
  const halo = ctx.createRadialGradient(-118, -126, 2, -118, -126, 52);
  halo.addColorStop(0, `rgba(255,205,110,${0.75 * lampGlow})`); halo.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(-172, -180, 108, 108);
  ctx.fillStyle = '#2a2a3a'; ctx.fillRect(-128, -140, 20, 26);
  ctx.fillStyle = `rgba(255,214,130,${0.45 + lampGlow * 0.55})`; ctx.fillRect(-124, -136, 12, 18);
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(-86, -26, 44, 24);
  ctx.strokeStyle = 'rgba(50,26,6,0.7)'; ctx.lineWidth = 2; ctx.strokeRect(-86, -26, 44, 24);
  ctx.fillStyle = '#3d6b8e';
  ctx.beginPath(); ctx.moveTo(96, -2); ctx.lineTo(102, -30); ctx.lineTo(134, -30); ctx.lineTo(140, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8e6f2'; ctx.beginPath(); ctx.ellipse(118, -30, 16, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  if (g.caught > 0) { // tails sticking out of the bucket: the counted catch
    ctx.fillStyle = '#ff9a5c';
    for (let i = 0; i < Math.min(3, g.caught); i++) {
      ctx.save(); ctx.translate(108 + i * 10, -34); ctx.rotate(-0.5 + i * 0.45);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, -15); ctx.lineTo(6, -15); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();

  // the fisher: straw hat, teal shirt, arms on the rod
  const fx = 262, fy = 486 + bob;
  ctx.save(); ctx.translate(fx, fy); ctx.rotate(rock);
  ctx.strokeStyle = '#33415e'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(-22, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -34); ctx.lineTo(30, -2); ctx.stroke();
  ctx.fillStyle = '#0e9488';
  ctx.beginPath();
  ctx.moveTo(-17, -96); ctx.quadraticCurveTo(16, -104, 22, -88);
  ctx.lineTo(16, -32); ctx.quadraticCurveTo(-4, -24, -14, -34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b98a';
  ctx.beginPath(); ctx.arc(4, -116, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.ellipse(4, -126, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -132, 17, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e85d3d'; ctx.fillRect(-13, -130, 34, 5);
  const tip = rodTip(g);
  const handX = 52, handY = -84 + (tip.bend || 0) * 0.18;
  ctx.strokeStyle = '#f2b98a'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(14, -88); ctx.quadraticCurveTo(38, -80, handX, handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -80); ctx.quadraticCurveTo(30, -66, handX - 14, handY + 12); ctx.stroke();
  ctx.restore();

  // the rod itself, bending with the fight (tip computed above)
  const butt = { x: fx + 34, y: fy - 72 };
  const ctrl = { x: (butt.x + tip.x) / 2 + 26, y: Math.min(butt.y, tip.y) - 44 + (tip.bend || 0) * 0.4 };
  ctx.strokeStyle = '#6e4218'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(butt.x, butt.y); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,170,0.5)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(butt.x, butt.y - 2); ctx.quadraticCurveTo(ctrl.x, ctrl.y - 2, tip.x, tip.y - 2); ctx.stroke();
  ctx.fillStyle = '#c8ccd8';
  ctx.beginPath(); ctx.arc(butt.x + 16, butt.y + 4, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6b7d';
  ctx.beginPath(); ctx.arc(butt.x + 16, butt.y + 4, 3.4, 0, Math.PI * 2); ctx.fill();
  return tip;
}

export function drawLagoon(ctx, g) {
  const pal = paletteAt(g.hour);
  drawSky(ctx, g, pal);
  drawVolcano(ctx, g, pal);
  drawWater(ctx, g, pal);
  const tip = drawBoat(ctx, g, pal);
  return { pal, tip };
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
