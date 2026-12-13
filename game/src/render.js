// render.js — the play scene over the lagoon: line, bobber, the fish on
// the end of it, HUD (clock, coins, counted catch, target, quests), spot
// tabs, power and tension meters, prompts and floating feedback.

import { DAY, RARITY, SPOTS, VIEW, spotById } from './config.js';
import { drawFish, roundRect } from './art.js';
import { hotSpots, questProgress } from './engine.js';
import { clamp, lerp } from './random.js';

const { w: W, h: H } = VIEW;
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  ctx.fillStyle = `rgba(10,26,44,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(140,230,220,0.4)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.restore();
}
export function text(ctx, str, x, y, size, color = '#fff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(str, x + 1.5, y + 1.5);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
export function button(ctx, regions, action, data, x, y, w, h, label, opts = {}) {
  const { active = false, color = '#123a52', textColor = '#eafcff' } = opts;
  let { size = 15 } = opts;
  ctx.font = `800 ${size}px ${FONT}`;
  while (size > 10 && ctx.measureText(label).width > w - 16) {
    size -= 0.5;
    ctx.font = `800 ${size}px ${FONT}`;
  }
  ctx.save();
  ctx.fillStyle = active ? '#e85d3d' : color;
  roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = active ? '#ffd98a' : 'rgba(140,230,220,0.55)'; ctx.lineWidth = active ? 2.4 : 1.4;
  roundRect(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, textColor, 'center', 800);
  regions.push({ action, data, x, y, w, h });
}

function fmtHour(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function drawHud(ctx, g, regions, ui) {
  panel(ctx, 14, 12, W - 28, 58, 0.78);
  text(ctx, 'EMBERLAGOON', 30, 34, 21, '#ffd98a', 'left', 900);
  text(ctx, `Day ${g.day} · volcanic lagoon`, 30, 56, 12.5, '#a8d8e8', 'left', 600);
  // clock with a small sun-arc beside it
  text(ctx, fmtHour(g.hour), 306, 34, 20, '#fff', 'center', 900);
  text(ctx, g.hour < 8.5 ? 'dawn bite' : g.hour >= 17 ? 'dusk bite' : 'midday', 306, 56, 11.5, '#ffd98a', 'center', 700);
  const cx = 392, cy = 52;
  ctx.strokeStyle = 'rgba(255,217,138,0.55)'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(cx, cy, 21, Math.PI, Math.PI * 2); ctx.stroke();
  const sa = Math.PI + g.dayT * Math.PI;
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath(); ctx.arc(cx + Math.cos(sa) * 21, cy + Math.sin(sa) * 21, 5, 0, Math.PI * 2); ctx.fill();
  // coins + counted catch + target
  text(ctx, `◉ ${g.coins}`, 448, 33, 22, '#ffc94d', 'left', 900);
  text(ctx, 'coins', 448, 55, 11.5, '#a8d8e8', 'left', 600);
  text(ctx, `CAUGHT  ${g.caught}`, 560, 33, 23, '#7fe0c8', 'left', 900);
  text(ctx, g.bestFish ? `best: ${g.bestFish.name} ${g.bestFish.kg} kg` : 'no fish yet — cast!', 560, 55, 11.5, '#a8d8e8', 'left', 600);
  const tw = 210, tx = 782;
  text(ctx, `Day target ${g.dayEarned} / ${DAY.targetCoins}`, tx, 30, 13.5, '#fff', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, tx, 42, tw, 13, 6); ctx.fill();
  const frac = clamp(g.dayEarned / DAY.targetCoins, 0, 1);
  ctx.fillStyle = frac >= 1 ? '#7fe0a8' : '#ffc94d';
  if (frac > 0) { roundRect(ctx, tx, 42, Math.max(13, tw * frac), 13, 6); ctx.fill(); }
  if (g.streak >= 2) text(ctx, `STREAK ×${g.streak}`, tx + tw + 12, 41, 16, '#ff9a5c', 'left', 900);
  // buttons
  const labels = [
    ['shop', 'SHOP  B'], ['log', 'LOG  L'], ['help', 'HELP  H'],
    ['mute', ui.muted ? 'SOUND OFF' : 'SOUND  M'], ['pause', g.paused ? 'RESUME' : 'PAUSE  P'],
  ];
  labels.forEach(([action, label], i) => {
    button(ctx, regions, action, undefined, W - 14 - (5 - i) * 104, 82, 96, 34, label,
      { active: g.overlay === action || (action === 'pause' && g.paused), size: 13.5 });
  });
  // spot tabs: where you fish matters
  SPOTS.forEach((spot, i) => {
    const x = 14 + i * 198;
    button(ctx, regions, 'spot', spot.id, x, 82, 190, 34,
      `${spot.key}  ${spot.name}`, { active: g.spot === spot.id, size: 14.5 });
  });
  // quest tracker (hidden under overlays and the catch card)
  if (!['title', 'caught', 'dayEnd'].includes(g.phase) && !g.overlay && !g.titleShot) {
    panel(ctx, W - 262, 126, 248, 34 + g.quests.length * 24, 0.72);
    text(ctx, 'TODAY’S QUESTS', W - 244, 144, 12.5, '#ffd98a', 'left', 900);
    g.quests.forEach((q, i) => {
      const done = q.done;
      text(ctx, `${done ? '✓' : '○'} ${q.text}`, W - 244, 168 + i * 24, 13,
        done ? '#7fe0a8' : '#eafcff', 'left', 650);
      text(ctx, done ? `+${q.reward}` : `${questProgress(g, q)}/${q.goal} · +${q.reward}`,
        W - 30, 168 + i * 24, 12.5, '#ffc94d', 'right', 800);
    });
  }
}

function drawLine(ctx, tip, end, sag, tension = 0) {
  const mx = (tip.x + end.x) / 2, my = Math.max(tip.y, end.y) + sag;
  ctx.strokeStyle = tension > 78 ? 'rgba(255,110,80,0.95)' : 'rgba(255,255,255,0.88)';
  ctx.lineWidth = tension > 78 ? 2.6 : 2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(mx, my, end.x, end.y); ctx.stroke();
}

function drawHotSpots(ctx, g) {
  if (!['aim', 'charging'].includes(g.phase)) return;
  for (const h of hotSpots(g)) {
    const pulse = 1 + Math.sin(g.t * 3.2 + h.x) * 0.12;
    ctx.strokeStyle = 'rgba(255,201,77,0.85)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * pulse, h.r * 0.36 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * 0.62 * pulse, h.r * 0.22 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    text(ctx, 'rising fish', h.x, h.y - h.r * 0.42 - 8, 12, '#ffd98a', 'center', 800);
  }
}

function castPoint(c) {
  const t = clamp(c.t, 0, 1);
  return {
    x: lerp(c.x0, c.x1, t),
    y: lerp(c.y0, c.y1, t) - Math.sin(t * Math.PI) * 150,
  };
}

export function drawPlay(ctx, g, tip, fx) {
  drawHotSpots(ctx, g);

  if (g.phase === 'aim' || g.phase === 'charging') {
    // aim reticle + dotted cast arc preview
    const a = g.aim;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(a.x, a.y, 26, 10, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(a.x, a.y, 7, 3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([5, 8]);
    ctx.strokeStyle = 'rgba(255,217,138,0.75)';
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + a.x) / 2, Math.min(tip.y, a.y) - 150, a.x, a.y); ctx.stroke();
    ctx.setLineDash([]);
    drawLine(ctx, tip, { x: tip.x + 26, y: tip.y + 62 }, 16);
    ctx.fillStyle = '#ff5c4d';
    ctx.beginPath(); ctx.arc(tip.x + 26, tip.y + 66, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(tip.x + 26, tip.y + 62, 4, 0, Math.PI * 2); ctx.fill();
  }

  if (g.phase === 'charging') {
    const x = 452, y = 236, h = 210;
    panel(ctx, x - 16, y - 34, 74, h + 66, 0.78);
    text(ctx, 'POWER', x + 21, y - 16, 13, '#ffd98a', 'center', 900);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; roundRect(ctx, x, y, 42, h, 9); ctx.fill();
    const ph = h * g.power;
    const grad = ctx.createLinearGradient(0, y + h, 0, y);
    grad.addColorStop(0, '#2ee6a8'); grad.addColorStop(0.62, '#ffc94d'); grad.addColorStop(1, '#ff5c4d');
    ctx.fillStyle = grad;
    if (ph > 4) { roundRect(ctx, x, y + h - ph, 42, ph, 9); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    const sweetY = y + h * (1 - 0.72);
    ctx.beginPath(); ctx.moveTo(x - 7, sweetY); ctx.lineTo(x + 49, sweetY); ctx.stroke();
    text(ctx, 'sweet', x + 21, y + h + 17, 11.5, '#a8d8e8', 'center', 700);
  }

  if (g.phase === 'casting' && g.cast) {
    const p = castPoint(g.cast);
    drawLine(ctx, tip, p, 30 - g.cast.t * 18);
    const halo = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, 26);
    halo.addColorStop(0, 'rgba(255,220,150,0.9)'); halo.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = halo; ctx.fillRect(p.x - 28, p.y - 28, 56, 56);
    ctx.fillStyle = '#ff5c4d'; ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x - 2, p.y - 3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(g.cast.x1, g.cast.y1, 24, 9, 0, 0, Math.PI * 2); ctx.stroke();
  }

  if (g.phase === 'waiting' && g.bobber) {
    const b = g.bobber;
    const biting = b.biteT >= 0;
    const dip = biting ? 13 : (b.nibbled && b.t < b.nibbleAt + 0.45 ? 6 : Math.sin(g.t * 2.6) * 2.6);
    // the shadow circling under the bobber, closing in
    const orbit = clamp(1 - b.t / Math.max(0.1, b.biteAt), 0.12, 1);
    const sx = b.x + Math.cos(g.t * 1.5 + b.shadowA) * 86 * orbit;
    const sy = b.y + 30 + Math.sin(g.t * 1.5 + b.shadowA) * 20 * orbit;
    ctx.save(); ctx.globalAlpha = 0.5;
    drawFish(ctx, { body:'#0a2c44', belly:'#0a2c44', fin:'#0a2c44', pattern:'stripe', depth:0.4, tail:0.6, snout:0.4 },
      sx, sy, 92, Math.sin(g.t * 1.5 + b.shadowA) * 0.25, { flip: Math.cos(g.t * 1.5 + b.shadowA) > 0 ? -1 : 1, wiggle: g.t * 7 });
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const rr = ((g.t * 26 + i * 17) % 52) + 8;
      ctx.strokeStyle = `rgba(255,255,255,${0.5 - rr / 130})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(b.x, b.y + 4, rr, rr * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawLine(ctx, tip, { x: b.x, y: b.y + dip }, 44);
    ctx.fillStyle = '#ff5c4d';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip - 4, 6.4, Math.PI, Math.PI * 2); ctx.fill();
    if (biting) {
      const scale = 1 + Math.sin(g.t * 18) * 0.14;
      ctx.save(); ctx.translate(b.x + 34, b.y - 62); ctx.scale(scale, scale);
      ctx.fillStyle = '#ff5c4d';
      ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.4; ctx.stroke();
      text(ctx, '!', 0, 2, 40, '#fff', 'center', 900);
      ctx.restore();
      text(ctx, 'STRIKE!', b.x + 34, b.y - 108, 21, '#ffd98a', 'center', 900);
    }
  }

  if (g.phase === 'fight' && g.fight) drawFight(ctx, g, tip);
  if (g.phase === 'caught' && g.lastCatch) {
    // the landed fish arcs toward the boat bucket behind the catch card
    const sp = g.lastCatch;
    const t = clamp(g.lastCatch.t / 0.9, 0, 1);
    const x = lerp(560, 356, t), y = 452 - Math.sin(t * Math.PI) * 128;
    drawLine(ctx, tip, { x: x - 40, y: y - 8 }, 20, 40);
  }
  drawFx(ctx, fx);
}

function drawFight(ctx, g, tip) {
  const f = g.fight;
  const len = clamp(84 + f.kg * 5.2, 92, 212);
  let fx = f.x, fy = f.y, angle = Math.sin(f.t * 2.4) * 0.14;
  if (f.leap > 0) {
    const lt = clamp(f.leapT, 0, 1);
    fy -= Math.sin(lt * Math.PI) * 98;
    angle = lerp(-0.58, 0.5, lt);
  }
  // wake + splash rings where it thrashes
  for (let i = 0; i < 3; i++) {
    const rr = ((g.t * 44 + i * 23) % 74) + 14;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 - rr / 170})`; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 16, rr * 1.25, rr * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const mouth = { x: fx - len * 0.46, y: fy - 4 };
  drawLine(ctx, tip, mouth, Math.max(4, 52 - f.tension * 0.55), f.tension);
  drawFish(ctx, f.species, fx, fy, len, angle, { flip: -1, wiggle: g.t * 11 });
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath(); ctx.arc(mouth.x, mouth.y, 5, 0, Math.PI * 2); ctx.fill();
  if (g.titleShot) return; // cover scene: fish and line only, no fight panel
  if (f.surgeWarn > 0 || f.surge > 0) {
    const label = f.surge > 0 ? 'SURGE! LET GO OF THE REEL!' : '⚠ IT’S ABOUT TO SURGE — EASE OFF!';
    ctx.font = `900 25px ${FONT}`;
    const w = ctx.measureText(label).width + 44;
    panel(ctx, W / 2 - w / 2, 122, w, 42, 0.85);
    const blink = Math.sin(g.t * 16) > 0;
    text(ctx, label, W / 2, 144, 25,
      f.surge > 0 ? '#ff8a6e' : blink ? '#ff8a6e' : '#ffd98a', 'center', 900);
  }
  // tension + stamina + distance: the fight, readable at a glance
  const bx = 300, bw = 680, by = H - 104;
  panel(ctx, bx - 18, by - 44, bw + 36, 118, 0.85);
  text(ctx, `${f.species.name} · ${f.kg} kg`, bx, by - 24, 19, RARITY[f.species.rarity].color, 'left', 900);
  text(ctx, `${RARITY[f.species.rarity].label}${f.perfect ? ' · PERFECT HOOK' : ''}`, bx + bw, by - 24, 14, '#ffd98a', 'right', 800);
  text(ctx, 'LINE TENSION', bx, by + 2, 12.5, '#a8d8e8', 'left', 800);
  const zones = [[0, 0.55, '#2ee6a8'], [0.55, 0.8, '#ffc94d'], [0.8, 1, '#ff5c4d']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color; ctx.globalAlpha = 0.32;
    roundRect(ctx, bx + bw * a, by + 12, bw * (b - a) - 3, 20, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
  const tf = clamp(f.tension / 100, 0, 1);
  ctx.fillStyle = f.tension >= 80 ? '#ff5c4d' : f.tension >= 55 ? '#ffc94d' : '#2ee6a8';
  if (tf > 0.01) { roundRect(ctx, bx, by + 12, Math.max(16, bw * tf), 20, 7); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(bx + bw * tf, by + 6); ctx.lineTo(bx + bw * tf - 8, by - 6); ctx.lineTo(bx + bw * tf + 8, by - 6);
  ctx.closePath(); ctx.fill();
  text(ctx, f.tension >= 80 ? 'RED ZONE — LINE SNAPPING!' : 'hold to reel · release to bleed tension',
    bx + bw, by + 2, 12.5, f.tension >= 80 ? '#ff8a6e' : '#a8d8e8', 'right', 800);
  text(ctx, 'FISH STAMINA', bx, by + 48, 12.5, '#a8d8e8', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, bx + 118, by + 40, 300, 14, 7); ctx.fill();
  ctx.fillStyle = '#5ec8ff';
  const sf = clamp(f.stamina / f.maxStamina, 0, 1);
  if (sf > 0.01) { roundRect(ctx, bx + 118, by + 40, Math.max(14, 300 * sf), 14, 7); ctx.fill(); }
  text(ctx, `${Math.max(0, f.distance).toFixed(0)} m to the boat`, bx + bw, by + 48, 15, '#fff', 'right', 900);
}

export function drawPrompt(ctx, g) {
  if (g.overlay || g.phase === 'title' || g.phase === 'dayEnd' || g.phase === 'fight') return;
  const prompts = {
    aim: `Aim with the mouse · HOLD click / SPACE to charge · release to cast into the golden rings`,
    charging: 'Release to cast — land in a golden “rising fish” ring!',
    casting: '…',
    waiting: g.bobber && g.bobber.biteT >= 0 ? 'STRIKE! Click / SPACE now — fast for a PERFECT hook!'
      : 'Wait for the dunk and the “!” — striking at a nibble scares it off',
    fight: 'HOLD to reel · RELEASE when it surges · keep tension out of the red',
    caught: 'Click / SPACE to keep fishing',
  };
  const label = prompts[g.phase];
  if (!label) return;
  ctx.font = `700 16.5px ${FONT}`;
  const w = ctx.measureText(label).width + 44;
  panel(ctx, (W - w) / 2, H - 46, w, 34, 0.8);
  text(ctx, label, W / 2, H - 28, 16.5, '#eafcff', 'center', 700);
  if (g.messageT > 0 && g.message && g.phase !== 'fight') {
    ctx.font = `800 18px ${FONT}`;
    const mw = ctx.measureText(g.message).width + 40;
    panel(ctx, (W - mw) / 2, 126, mw, 38, 0.82);
    text(ctx, g.message, W / 2, 146, 18, '#ffd98a', 'center', 800);
  }
}

function drawFx(ctx, fx) {
  for (const p of fx.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of fx.floaters) {
    ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
    text(ctx, f.text, f.x, f.y, f.size, f.color, 'center', 900);
  }
  ctx.globalAlpha = 1;
}
