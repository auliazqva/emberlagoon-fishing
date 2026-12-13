// screens.js — full-screen and overlay panels: title cover, catch card,
// harbour shop with the day ledger, catch log & species journal, help,
// pause and the sunset day summary.

import { DAY, GEAR, RARITY, SPECIES, VIEW } from './config.js';
import { drawFish, roundRect } from './art.js';
import { button, panel, text } from './render.js';
import { daySummary, gearStats } from './engine.js';

const { w: W, h: H } = VIEW;

export function drawTitle(ctx, g, regions) {
  // Title block on the right so the boat, fisher and leaping fish own
  // the left and centre of the cover.
  const shade = ctx.createLinearGradient(0, 0, W, 0);
  shade.addColorStop(0, 'rgba(8,18,38,0.04)');
  shade.addColorStop(0.52, 'rgba(8,18,38,0.34)');
  shade.addColorStop(1, 'rgba(8,18,38,0.72)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
  const right = W - 56;
  text(ctx, 'A VOLCANIC LAGOON FISHING DAY', right, 140, 16, '#7fe0c8', 'right', 900);
  ctx.save();
  ctx.shadowColor = 'rgba(255,120,50,0.65)'; ctx.shadowBlur = 26;
  text(ctx, 'EMBER', right, 198, 84, '#ffd98a', 'right', 900);
  text(ctx, 'LAGOON', right, 276, 84, '#ff8a5c', 'right', 900);
  ctx.restore();
  text(ctx, 'Cast into golden rings. Strike on the “!”.', right, 332, 20, '#eafcff', 'right', 750);
  text(ctx, 'Reel through surges without snapping the line.', right, 361, 20, '#eafcff', 'right', 750);
  text(ctx, `Land 14 glowing species, earn ${DAY.targetCoins} coins by sunset.`, right, 390, 17.5, '#a8d8e8', 'right', 650);
  const chips = ['14 species', '3 spots', 'tension fights', 'shop + journal', 'dawn & dusk bites'];
  ctx.font = '800 14px "Trebuchet MS", sans-serif';
  const widths = chips.map((c) => ctx.measureText(c).width + 26);
  let cx = right - widths.reduce((a, b) => a + b + 10, -10);
  chips.forEach((chip, i) => {
    const w = widths[i];
    ctx.fillStyle = 'rgba(14,60,84,0.88)'; roundRect(ctx, cx, 414, w, 32, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(127,224,200,0.7)'; ctx.lineWidth = 1.4;
    roundRect(ctx, cx, 414, w, 32, 16); ctx.stroke();
    text(ctx, chip, cx + w / 2, 431, 14, '#c8f2e8', 'center', 800);
    cx += w + 10;
  });
  button(ctx, regions, 'start', undefined, right - 300, 472, 300, 62, '▶  START THE DAY', { active: true, size: 22 });
  text(ctx, 'Mouse aim · hold & release to cast · click to strike · hold to reel', right, 564, 15.5, '#c8e2ee', 'right', 650);
  text(ctx, 'Keys: 1/2/3 spots · B shop · L log · H help · M mute · P pause', right, 590, 15.5, '#c8e2ee', 'right', 650);
  text(ctx, 'Headphones on — the lagoon sings. Fully offline.', right, 616, 14, '#8fb8c8', 'right', 600);
}

export function drawCatchCard(ctx, g, regions) {
  const c = g.lastCatch;
  if (!c) return;
  const sp = SPECIES.find((s) => s.id === c.species);
  const x = 742, y = 148, w = 470, h = 404;
  panel(ctx, x, y, w, h, 0.92);
  ctx.strokeStyle = RARITY[c.rarity].color; ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  text(ctx, c.perfect ? '★ PERFECT HOOK ★' : 'LANDED!', x + w / 2, y + 36, 19, '#ffd98a', 'center', 900);
  // water tank behind the fish
  const tank = ctx.createLinearGradient(0, y + 58, 0, y + 218);
  tank.addColorStop(0, 'rgba(46,160,190,0.55)'); tank.addColorStop(1, 'rgba(10,60,96,0.75)');
  ctx.fillStyle = tank; roundRect(ctx, x + 24, y + 58, w - 48, 158, 12); ctx.fill();
  drawFish(ctx, sp, x + w / 2, y + 138, Math.min(288, 176 + c.kg * 7), Math.sin(g.t * 2) * 0.05,
    { wiggle: g.t * 6 });
  text(ctx, c.name, x + w / 2, y + 248, 34, '#fff', 'center', 900);
  text(ctx, `${RARITY[c.rarity].label} · ${c.kg} kg · streak ×${c.streak}`,
    x + w / 2, y + 282, 18, RARITY[c.rarity].color, 'center', 850);
  text(ctx, sp.blurb, x + w / 2, y + 310, 15.5, '#a8d8e8', 'center', 600);
  text(ctx, `+${c.value} coins`, x + 44, y + 352, 27, '#ffc94d', 'left', 900);
  text(ctx, `CAUGHT ${g.caught} today`, x + w - 44, y + 352, 19, '#7fe0c8', 'right', 900);
  button(ctx, regions, 'keepFishing', undefined, x + w / 2 - 130, y + h - 6, 260, 48,
    'KEEP FISHING  →', { active: true, size: 18 });
}

function ledgerLines(g) {
  const s = daySummary(g);
  return { summary: s, rows: Object.entries(s.bySpecies)
    .sort((a, b) => b[1].value - a[1].value) };
}

export function drawShop(ctx, g, regions) {
  ctx.fillStyle = 'rgba(6,16,32,0.55)'; ctx.fillRect(0, 0, W, H);
  const x = 86, y = 92, w = 1108, h = 536;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'HARBOUR SHOP', x + 34, y + 42, 32, '#ffd98a', 'left', 900);
  text(ctx, 'Gear that changes the cast, the fight and the payout.', x + 34, y + 72, 16, '#a8d8e8', 'left', 650);
  text(ctx, `◉ ${g.coins} coins`, x + w - 34, y + 42, 26, '#ffc94d', 'right', 900);
  button(ctx, regions, 'closeOverlay', undefined, x + w - 150, y + 62, 116, 36, 'CLOSE  ✕', { size: 14 });

  GEAR.forEach((track, i) => {
    const ry = y + 104 + i * 104;
    const tier = g.gear[track.id];
    const next = track.tiers[tier + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x + 30, ry, 612, 92, 12); ctx.fill();
    text(ctx, track.name.toUpperCase(), x + 52, ry + 24, 14, '#7fe0c8', 'left', 900);
    text(ctx, track.tiers[tier].name, x + 52, ry + 50, 21, '#fff', 'left', 900);
    text(ctx, track.blurb, x + 52, ry + 74, 14.5, '#a8d8e8', 'left', 600);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p <= tier ? '#ffc94d' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x + 470 + p * 24, ry + 26, 8, 0, Math.PI * 2); ctx.fill();
    }
    if (next) {
      const afford = g.coins >= next.cost;
      button(ctx, regions, 'buy', track.id, x + 438, ry + 42, 182, 40,
        `${next.name.split(' ').slice(0, 2).join(' ')} · ◉${next.cost}`,
        { active: afford, color: afford ? '#7a3a16' : '#26384c', size: 13.5 });
    } else {
      text(ctx, 'FINEST FITTED ✓', x + 529, ry + 62, 15, '#7fe0a8', 'center', 900);
    }
  });

  // the day ledger: what today was worth, beside the shop
  const lx = x + 676;
  ctx.fillStyle = 'rgba(255,201,77,0.08)';
  roundRect(ctx, lx, y + 104, 402, 408, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,77,0.45)'; ctx.lineWidth = 1.6;
  roundRect(ctx, lx, y + 104, 402, 408, 12); ctx.stroke();
  const { summary, rows } = ledgerLines(g);
  text(ctx, 'TODAY’S LEDGER', lx + 24, y + 134, 17, '#ffd98a', 'left', 900);
  text(ctx, `${g.caught} fish landed · ${summary.speciesSeen}/14 species in journal`,
    lx + 24, y + 160, 14.5, '#eafcff', 'left', 700);
  rows.slice(0, 7).forEach(([name, row], i) => {
    const ry = y + 192 + i * 30;
    text(ctx, `${name} ×${row.count}`, lx + 24, ry, 15, '#fff', 'left', 700);
    text(ctx, `best ${row.bestKg} kg`, lx + 252, ry, 13, '#a8d8e8', 'right', 600);
    text(ctx, `◉${row.value}`, lx + 378, ry, 15, '#ffc94d', 'right', 900);
  });
  if (!rows.length) text(ctx, 'Nothing landed yet — the ledger waits.', lx + 24, y + 196, 15, '#a8d8e8', 'left', 600);
  const stats = gearStats(g.gear);
  text(ctx, `Earned today  ◉ ${g.dayEarned} / ${DAY.targetCoins}`, lx + 24, y + 448, 19, '#7fe0c8', 'left', 900);
  text(ctx, `Reel ×${stats.reelSpeed.toFixed(2)} · payout ×${stats.payoutMul.toFixed(2)} · perfect window ${stats.perfectWindow.toFixed(2)}s`,
    lx + 24, y + 478, 13.5, '#a8d8e8', 'left', 650);
}

export function drawLog(ctx, g, regions) {
  ctx.fillStyle = 'rgba(6,16,32,0.55)'; ctx.fillRect(0, 0, W, H);
  const x = 70, y = 84, w = 1140, h = 552;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, 'CATCH LOG & SPECIES JOURNAL', x + 34, y + 42, 30, '#ffd98a', 'left', 900);
  const seen = Object.keys(g.journal).length;
  text(ctx, `${seen} of 14 species discovered · ${g.caught} landed today · ◉ ${g.dayEarned} earned`,
    x + 34, y + 72, 16, '#a8d8e8', 'left', 650);
  button(ctx, regions, 'closeOverlay', undefined, x + w - 150, y + 26, 116, 36, 'CLOSE  ✕', { size: 14 });
  // journal grid: colour for the discovered, silhouette for the rumoured
  SPECIES.forEach((sp, i) => {
    const col = i % 7, row = Math.floor(i / 7);
    const cx = x + 34 + col * 108, cy = y + 100 + row * 148;
    const count = g.journal[sp.id] || 0;
    ctx.fillStyle = count ? 'rgba(46,160,190,0.28)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, cx, cy, 98, 136, 10); ctx.fill();
    ctx.strokeStyle = count ? RARITY[sp.rarity].color : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.6; roundRect(ctx, cx, cy, 98, 136, 10); ctx.stroke();
    drawFish(ctx, sp, cx + 49, cy + 42, 76, 0, { silhouette: !count, wiggle: g.t * 4 + i });
    text(ctx, count ? sp.name : '???', cx + 49, cy + 84, 11.5, count ? '#fff' : '#7a93a8', 'center', 800);
    text(ctx, count ? `${RARITY[sp.rarity].label} ×${count}` : RARITY[sp.rarity].label,
      cx + 49, cy + 104, 11, RARITY[sp.rarity].color, 'center', 700);
    text(ctx, count ? `◉${sp.coins}+` : 'undiscovered', cx + 49, cy + 122, 11, '#ffc94d', 'center', 700);
  });
  // recent landings ledger
  const ly = y + 408;
  text(ctx, 'RECENT LANDINGS', x + 34, ly, 15, '#ffd98a', 'left', 900);
  const recent = [...g.log].slice(-6).reverse();
  if (!recent.length) text(ctx, 'No fish yet today. The first cast is waiting.', x + 34, ly + 30, 15, '#a8d8e8', 'left', 600);
  recent.forEach((e, i) => {
    const ry = ly + 30 + i * 0 + (i % 3) * 30;
    const rx = x + 34 + Math.floor(i / 3) * 540;
    text(ctx, `${e.perfect ? '★ ' : ''}${e.name} — ${e.kg} kg`, rx, ry, 15.5, '#fff', 'left', 750);
    text(ctx, `◉${e.value}`, rx + 470, ry, 15.5, '#ffc94d', 'right', 900);
  });
}

export function drawHelp(ctx, g, regions) {
  ctx.fillStyle = 'rgba(6,16,32,0.6)'; ctx.fillRect(0, 0, W, H);
  const x = 300, y = 96, w = 680, h = 528;
  panel(ctx, x, y, w, h, 0.96);
  text(ctx, 'HOW TO FISH EMBERLAGOON', x + w / 2, y + 44, 27, '#ffd98a', 'center', 900);
  const lines = [
    ['1 · AIM & CAST', 'Mouse aims. Hold click / SPACE to charge power, release to cast.'],
    ['', 'Golden “rising fish” rings bite fast and hide rarer fish.'],
    ['2 · STRIKE', 'A nibble dips the bobber — striking then scares the fish.'],
    ['', 'On the dunk and “!”, click fast: PERFECT hooks pay +18%.'],
    ['3 · THE FIGHT', 'Hold to reel, release to bleed line tension.'],
    ['', 'Fish telegraph a SURGE — reeling through it spikes the red zone.'],
    ['', 'Stay in the red too long and the line snaps.'],
    ['4 · SPOTS & HOURS', 'Keys 1/2/3: Shallows, Reef, Caldera Deep.'],
    ['', 'Dawn and dusk wake the legendary species.'],
    ['5 · SHOP & LOG', 'B buys rod / line / lure / boat. L shows journal + ledger.'],
    ['', `Earn ${DAY.targetCoins} coins before the 20:00 sunset.`],
  ];
  lines.forEach(([head, body], i) => {
    const ry = y + 96 + i * 34;
    if (head) text(ctx, head, x + 40, ry, 16, '#7fe0c8', 'left', 900);
    text(ctx, body, x + 212, ry, 15.5, '#eafcff', 'left', 600);
  });
  button(ctx, regions, 'closeOverlay', undefined, x + w / 2 - 110, y + h - 64, 220, 44,
    'BACK TO THE WATER', { active: true, size: 16 });
}

export function drawDayEnd(ctx, g, regions) {
  ctx.fillStyle = 'rgba(10,14,36,0.52)'; ctx.fillRect(0, 0, W, H);
  const s = daySummary(g);
  const x = 340, y = 104, w = 600, h = 512;
  panel(ctx, x, y, w, h, 0.95);
  text(ctx, s.targetMet ? '★ SUNSET LEDGER — TARGET BEATEN ★' : 'SUNSET ON EMBERLAGOON',
    x + w / 2, y + 46, 25, '#ffd98a', 'center', 900);
  text(ctx, `Day ${g.day} complete`, x + w / 2, y + 78, 16, '#a8d8e8', 'center', 700);
  const rows = [
    ['Fish landed', `${s.caught}  (${s.casts} casts)`],
    ['Coins earned today', `◉ ${s.earned} / ${s.target}`],
    ['Best fish', s.bestFish ? `${s.bestFish.name} · ${s.bestFish.kg} kg · ◉${s.bestFish.value}` : '—'],
    ['Perfect hooks', `${s.perfects}`],
    ['Best streak', `×${s.bestStreak}`],
    ['Quests done', `${s.questsDone} / 3`],
    ['Species in journal', `${s.speciesSeen} / 14`],
    ['Coins in purse', `◉ ${g.coins} (gear carries over)`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 126 + i * 38;
    text(ctx, label, x + 52, ry, 17, '#a8d8e8', 'left', 650);
    text(ctx, value, x + w - 52, ry, 17.5, '#fff', 'right', 900);
  });
  button(ctx, regions, 'nextDay', undefined, x + w / 2 - 150, y + h - 72, 300, 54,
    `▶  FISH DAY ${g.day + 1}`, { active: true, size: 20 });
}

export function drawPaused(ctx, g, regions) {
  ctx.fillStyle = 'rgba(6,16,32,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 440, 252, 400, 216, 0.95);
  text(ctx, 'PAUSED', 640, 312, 40, '#ffd98a', 'center', 900);
  text(ctx, 'The lagoon waits. The fish pretend not to.', 640, 352, 15.5, '#a8d8e8', 'center', 600);
  button(ctx, regions, 'pause', undefined, 520, 384, 240, 50, 'RESUME  P', { active: true, size: 18 });
}
