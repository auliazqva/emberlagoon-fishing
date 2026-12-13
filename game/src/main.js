// main.js — Emberlagoon's glue: canvas, frame loop, input routing,
// particles/floaters, engine events → sound, and screen composition.

import { VIEW } from './config.js';
import { drawLagoon, rodTip } from './art.js';
import { drawHud, drawPlay, drawPrompt } from './render.js';
import { drawCatchCard, drawDayEnd, drawHelp, drawLog, drawPaused, drawShop, drawTitle } from './screens.js';
import {
  beginCharge, buyGear, chooseSpot, createGame, dismissCatch, hookAttempt,
  releaseCast, startDay, update,
} from './engine.js';
import { attachInput } from './input.js';
import { ensureAudio, isMuted, setMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';
import { clamp } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const shot = params.get('shot');
const g = createGame(seed);
if (shot) stageShot(g, shot);

const fx = { particles: [], floaters: [] };
let regions = [];
let reelingHeld = false;

function splash(x, y, count = 26, color = '#dff8ff', power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const v = (90 + Math.random() * 230) * power;
    fx.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + Math.random() * 3.4, life: 0.55 + Math.random() * 0.6,
      maxLife: 1.1, color, grav: 560,
    });
  }
}
function floater(text, x, y, color = '#ffd98a', size = 24) {
  fx.floaters.push({ text, x, y, color, size, life: 1.7, maxLife: 1.7 });
}

function drainEvents() {
  for (const e of g.events.splice(0)) {
    if (e.type === 'cast') sfx.cast();
    else if (e.type === 'splash') { sfx.splash(e.hot); splash(e.x, e.y, e.hot ? 38 : 24); }
    else if (e.type === 'nibble') { sfx.nibble(); splash(e.x, e.y, 7, '#b8ecff', 0.45); }
    else if (e.type === 'bite') { sfx.bite(); splash(e.x, e.y, 30); }
    else if (e.type === 'hook') { sfx.hook(e.perfect); if (e.perfect) floater('PERFECT HOOK!', 640, 210, '#ffd98a', 32); }
    else if (e.type === 'reelTick') sfx.reelTick();
    else if (e.type === 'surge' && g.fight) { sfx.surge(); splash(g.fight.x, g.fight.y + 14, 44, '#fff2d9', 1.25); }
    else if (e.type === 'snap') { sfx.snap(); floater('LINE SNAPPED!', 640, 230, '#ff8a6e', 34); }
    else if (e.type === 'missed' || e.type === 'scared') sfx.denied();
    else if (e.type === 'catch') {
      const rare = ['rare', 'epic', 'legendary'].includes(e.rarity);
      sfx.catchFish(rare);
      setTimeout(() => sfx.coin(), 330);
      splash(430, 470, 40, '#ffe9b8', 1.15);
      floater(`+${e.value} coins`, 470, 392, '#ffc94d', 30);
    } else if (e.type === 'quest') { sfx.quest(); floater(`QUEST +${e.reward}`, 640, 196, '#7fe0a8', 27); }
    else if (e.type === 'buy') sfx.buy();
    else if (e.type === 'dayEnd') sfx.quest();
  }
}

function regionAt(x, y) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

function doAction(action, data) {
  sfx.ui();
  if (action === 'start') { g.titleShot = false; startDay(g, false); }
  else if (action === 'spot') chooseSpot(g, data);
  else if (action === 'shop') g.overlay = g.overlay === 'shop' ? null : 'shop';
  else if (action === 'log') g.overlay = g.overlay === 'log' ? null : 'log';
  else if (action === 'help') g.overlay = g.overlay === 'help' ? null : 'help';
  else if (action === 'closeOverlay') g.overlay = null;
  else if (action === 'buy') { const r = buyGear(g, data); if (!r.ok) sfx.denied(); }
  else if (action === 'mute') setMuted(!isMuted());
  else if (action === 'pause') g.paused = !g.paused;
  else if (action === 'keepFishing') dismissCatch(g);
  else if (action === 'nextDay') { g.day++; startDay(g, true); }
}

const input = attachInput(canvas, VIEW, {
  move(x, y) {
    if (g.phase === 'aim' || g.phase === 'charging') {
      g.aim.x = clamp(x, 460, 1246);
      g.aim.y = clamp(y, 430, 652);
    }
  },
  press(x, y) {
    ensureAudio();
    const hit = regionAt(x, y);
    if (hit) { doAction(hit.action, hit.data); return; }
    if (g.overlay || g.paused) return;
    if (g.phase === 'title') doAction('start');
    else if (g.phase === 'aim') beginCharge(g);
    else if (g.phase === 'waiting') hookAttempt(g);
    else if (g.phase === 'fight') reelingHeld = true;
    else if (g.phase === 'caught') dismissCatch(g);
  },
  release() {
    if (g.phase === 'charging') releaseCast(g, rodTip(g));
    reelingHeld = false;
  },
  key(k) {
    ensureAudio();
    if (k === '1') chooseSpot(g, 'shallows');
    else if (k === '2') chooseSpot(g, 'reef');
    else if (k === '3') chooseSpot(g, 'deep');
    else if (k === 'b') doAction('shop');
    else if (k === 'l') doAction('log');
    else if (k === 'h') doAction('help');
    else if (k === 'm') doAction('mute');
    else if (k === 'p') doAction('pause');
    else if (k === 'escape') { if (g.overlay) g.overlay = null; else doAction('pause'); }
    else if (k === 'enter') {
      if (g.phase === 'title') doAction('start');
      else if (g.phase === 'caught') dismissCatch(g);
      else if (g.phase === 'dayEnd') doAction('nextDay');
    }
  },
});

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) g.t += dt; // staged scene: world animates, the moment holds
  else update(g, dt, { reeling: reelingHeld || (input.down && g.phase === 'fight') });
  drainEvents();
  for (const p of fx.particles) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.grav || 0) * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const f of fx.floaters) { f.life -= dt; f.y -= 34 * dt; }
  fx.floaters = fx.floaters.filter((f) => f.life > 0);

  regions = [];
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake * 15, (Math.random() - 0.5) * g.shake * 11);
  const { tip } = drawLagoon(ctx, g);
  drawPlay(ctx, g, tip, fx);
  if (g.phase !== 'title') drawHud(ctx, g, regions, { muted: isMuted() });
  if (g.phase !== 'title' && !g.titleShot) drawPrompt(ctx, g);
  if (g.phase === 'title' || g.titleShot) drawTitle(ctx, g, regions);
  if (g.phase === 'caught' && !g.overlay) drawCatchCard(ctx, g, regions);
  if (g.phase === 'dayEnd' && !g.overlay) drawDayEnd(ctx, g, regions);
  if (g.overlay === 'shop') drawShop(ctx, g, regions);
  else if (g.overlay === 'log') drawLog(ctx, g, regions);
  else if (g.overlay === 'help') drawHelp(ctx, g, regions);
  if (g.paused) drawPaused(ctx, g, regions);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks for the local play-test harness (read-only state + regions).
window.__emberlagoon = () => ({
  phase: g.phase, overlay: g.overlay, paused: g.paused, hour: Math.round(g.hour * 100) / 100,
  coins: g.coins, caught: g.caught, casts: g.casts, dayEarned: g.dayEarned,
  streak: g.streak, spot: g.spot, gear: { ...g.gear },
  biteReady: !!(g.bobber && g.bobber.biteT >= 0),
  fight: g.fight ? { species: g.fight.species.name, tension: Math.round(g.fight.tension),
    distance: Math.round(g.fight.distance), surge: g.fight.surge > 0 } : null,
  lastCatch: g.lastCatch ? g.lastCatch.name : null,
});
window.__emberlagoonRegions = () => regions.map((r) => ({ ...r }));
