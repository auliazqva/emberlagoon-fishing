// engine.js — Emberlagoon's pure game engine: cast, bite, hook, tension
// fight, species, shop, quests and the day loop. No canvas, no DOM, no
// audio: main.js feeds it input and drains its event queue, and the Node
// sim-test bots whole days through exactly these functions.

import { DAY, GEAR, QUESTS, RARITY, SPECIES, SPOTS, speciesById, spotById, timeBand } from './config.js';
import { clamp, lerp, makeRng, pickWeighted, range } from './random.js';

export function gearStats(gear) {
  return {
    reelSpeed: 1 + gear.rod * 0.32,          // distance closed per second
    perfectWindow: 0.24 + gear.rod * 0.07,  // seconds after the bite
    lineStrength: 1 + gear.line * 0.45,      // red-zone survival time
    biteSpeed: 1 + gear.lure * 0.3,
    rareLuck: gear.lure * 0.55,
    castReach: 1 + gear.boat * 0.14,
    payoutMul: 1 + gear.boat * 0.12,
  };
}

export function createGame(seed = 20261213) {
  const rng = makeRng(seed);
  const quests = [...QUESTS].sort(() => rng() - 0.5).slice(0, 3)
    .map((q) => ({ ...q, done: false }));
  return {
    seed, rng, phase: 'title', paused: false, overlay: null, // shop|log|help
    t: 0, dayT: 0, hour: DAY.startHour, day: 1,
    coins: 90, dayEarned: 0, caught: 0, casts: 0, perfects: 0,
    rarePlus: 0, heavy: 0, streak: 0, bestStreak: 0, bestFish: null,
    spot: 'reef', gear: { rod: 0, line: 0, lure: 0, boat: 0 },
    quests, log: [], journal: {}, events: [],
    aim: { x: 900, y: 470 }, power: 0, powerDir: 1, charging: false,
    cast: null,      // {x0,y0,x1,y1,t,dur} bobber in flight
    bobber: null,    // {x,y,wait,biteAt,nibbles,biteT,hooked}
    fight: null,     // {species,kg,distance,tension,stamina,surge,surgeT,...}
    lastCatch: null, message: '', messageT: 0, shake: 0,
  };
}

function emit(g, type, data = {}) { g.events.push({ type, ...data }); }
function say(g, text, secs = 2.4) { g.message = text; g.messageT = secs; }

export function startDay(g, keepGear = true) {
  const gear = keepGear ? g.gear : { rod: 0, line: 0, lure: 0, boat: 0 };
  const coins = keepGear ? g.coins : 90;
  const day = keepGear ? g.day : 1;
  const fresh = createGame(g.seed + day * 7919);
  Object.assign(g, fresh, { gear, coins, day, phase: 'aim', journal: g.journal || {} });
  say(g, `Day ${day} on Emberlagoon — earn ${DAY.targetCoins} coins by sunset.`, 3.4);
  emit(g, 'dayStart', { day });
  return g;
}

export function chooseSpot(g, spotId) {
  if (g.phase !== 'aim' || g.overlay) return false;
  if (!SPOTS.some((s) => s.id === spotId)) return false;
  g.spot = spotId;
  const spot = spotById(spotId);
  g.aim.x = 1280 * spot.x; g.aim.y = 478;
  say(g, `${spot.name} — ${spot.note}`, 2.6);
  emit(g, 'spot', { spot: spotId });
  return true;
}

// --- Cast: hold to charge, release to throw. Aim is a point on the water;
// power scales how far toward (or past) it the bobber lands, and landing
// near a rising-fish ring ("hot water") shortens the wait and lifts rarity.
export function beginCharge(g) {
  if (g.phase !== 'aim' || g.overlay || g.paused) return false;
  g.phase = 'charging'; g.power = 0; g.powerDir = 1; g.charging = true;
  emit(g, 'charge');
  return true;
}

export function releaseCast(g, rodTip) {
  if (g.phase !== 'charging') return false;
  const stats = gearStats(g.gear);
  const reach = clamp(g.power, 0.08, 1) * stats.castReach;
  const x1 = clamp(lerp(rodTip.x + 120, g.aim.x + 190, reach), 430, 1240);
  const y1 = clamp(g.aim.y + (reach - 0.72) * 90, 428, 648);
  g.cast = { x0: rodTip.x, y0: rodTip.y, x1, y1, t: 0, dur: 0.55 + reach * 0.5 };
  g.phase = 'casting'; g.charging = false; g.casts++;
  advanceClock(g, 8);
  emit(g, 'cast', { power: g.power });
  return true;
}

function landBobber(g) {
  const spot = spotById(g.spot);
  const stats = gearStats(g.gear);
  const hot = hotWaterAt(g, g.cast.x1, g.cast.y1);
  const wait = range(g.rng, 1.6, 4.6) / (spot.biteSpeed * stats.biteSpeed) * (hot ? 0.45 : 1);
  g.bobber = {
    x: g.cast.x1, y: g.cast.y1, t: 0, biteAt: wait, hot,
    nibbleAt: wait * range(g.rng, 0.35, 0.7), nibbled: false,
    biteT: -1, shadowA: g.rng() * Math.PI * 2,
  };
  g.cast = null; g.phase = 'waiting';
  say(g, hot ? 'Hot water! Something is already circling…' : 'The lure sinks. Watch the bobber…', 2);
  emit(g, 'splash', { x: g.bobber.x, y: g.bobber.y, hot });
}

// Rising-fish rings drift on the lagoon; casting into one is the skill shot.
export function hotSpots(g) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const speed = 0.011 + i * 0.004;
    const x = 560 + ((g.t * speed * 1280 + i * 431 + g.seed % 97) % 660);
    const y = 462 + i * 62 + Math.sin(g.t * 0.5 + i * 2.1) * 16;
    out.push({ x, y, r: 44 - i * 5 });
  }
  return out;
}
export function hotWaterAt(g, x, y) {
  return hotSpots(g).some((h) => Math.hypot(h.x - x, (h.y - y) * 1.7) < h.r);
}

// --- Bite & hook: a nibble fakes you out, then the real bite dunks the
// bobber with a "!" — hook inside the perfect window for a streak bonus,
// inside the bite window to fight at all, late and it is gone.
export function rollSpecies(g) {
  const spot = spotById(g.spot);
  const band = timeBand(g.hour);
  const stats = gearStats(g.gear);
  const pool = SPECIES.filter((s) => s.spots.includes(g.spot));
  const species = pickWeighted(g.rng, pool, (s) => {
    let w = RARITY[s.rarity].weight;
    const tier = ['common', 'uncommon', 'rare', 'epic', 'legendary'].indexOf(s.rarity);
    w *= 1 + tier * (spot.rarityShift + stats.rareLuck) * 0.55;
    if (s.times.includes(band)) w *= 2.1; else w *= 0.32;
    if (g.bobber && g.bobber.hot) w *= 1 + tier * 0.5;
    return w;
  });
  const kg = Math.round(range(g.rng, species.kg[0], species.kg[1]) *
    (0.75 + g.rng() * 0.55) * 10) / 10;
  return { species, kg: clamp(kg, species.kg[0] * 0.7, species.kg[1] * 1.25) };
}

export function hookAttempt(g) {
  if (g.phase !== 'waiting' || !g.bobber) return false;
  const stats = gearStats(g.gear);
  if (g.bobber.biteT < 0) { // struck at a nibble: scare it off, streak dies
    g.streak = 0; g.phase = 'aim'; g.bobber = null;
    say(g, 'Too soon — that was only a nibble. The fish is gone.', 2.4);
    emit(g, 'scared');
    return true;
  }
  const perfect = g.bobber.biteT <= stats.perfectWindow;
  const { species, kg } = rollSpecies(g);
  const spot = spotById(g.spot);
  g.fight = {
    species, kg, perfect,
    distance: 26 + kg * 2.2 + (g.bobber.x - 420) / 26,
    maxDistance: 60, tension: 22, stamina: 55 + kg * 4.5,
    maxStamina: 55 + kg * 4.5, surge: 0, surgeIn: range(g.rng, 1.6, 3.2),
    surgeWarn: 0, leap: 0, leapT: 0, redT: 0, t: 0,
    x: g.bobber.x, y: g.bobber.y, fightMul: spot.fightMul,
  };
  g.bobber = null; g.phase = 'fight';
  if (perfect) { g.perfects++; say(g, `PERFECT HOOK! A ${species.name} — hold to reel, ease off on surges!`, 2.8); }
  else say(g, `Hooked! A ${species.name} — hold to reel, ease off on surges!`, 2.8);
  emit(g, 'hook', { perfect, species: species.id });
  checkQuests(g);
  return true;
}

// --- The fight: holding reels the fish in but winds tension up; the fish
// surges on a telegraph and reeling through a surge spikes the line into
// the red, where it survives only so long before it snaps. Letting go
// bleeds tension but the fish recovers stamina and takes line back.
function updateFight(g, dt, reeling) {
  const f = g.fight;
  const stats = gearStats(g.gear);
  f.t += dt;
  f.surgeIn -= dt;
  if (f.surgeIn < 0.55 && f.surge <= 0) f.surgeWarn = 0.55 - Math.max(0, f.surgeIn);
  if (f.surgeIn <= 0 && f.surge <= 0) {
    f.surge = range(g.rng, 0.7, 1.25); f.surgeWarn = 0;
    f.leap = 1; f.leapT = 0;
    emit(g, 'surge', { species: f.species.id });
  }
  if (f.surge > 0) { f.surge -= dt; if (f.surge <= 0) f.surgeIn = range(g.rng, 1.8, 3.6) / f.species.fight; }
  if (f.leap > 0) { f.leapT += dt * 1.6; if (f.leapT >= 1) f.leap = 0; }

  const power = f.species.fight * f.fightMul * (0.55 + f.stamina / f.maxStamina * 0.7);
  if (reeling) {
    const gain = (f.surge > 0 ? 46 : 17) * power;
    f.tension += gain * dt;
    f.distance -= stats.reelSpeed * (f.surge > 0 ? 1.5 : 6.4) * dt *
      (1.25 - f.stamina / f.maxStamina * 0.55);
    f.stamina -= (f.surge > 0 ? 2.5 : 8.5) * dt;
    if (g.rng() < dt * 6) emit(g, 'reelTick');
  } else {
    f.tension -= 34 * dt;
    f.stamina = Math.min(f.maxStamina, f.stamina + 3.2 * dt);
    f.distance += (f.surge > 0 ? 7.5 : 1.1) * power * dt;
  }
  f.tension = clamp(f.tension, 0, 118);
  f.distance = clamp(f.distance, 0, f.maxDistance);
  f.x = 430 + f.distance * 13.2;
  f.y = 520 - f.distance * 1.15 + Math.sin(f.t * 3.1) * 7;

  if (f.tension >= 100) {
    f.redT += dt;
    if (f.redT > 0.55 * stats.lineStrength) return breakLine(g);
  } else f.redT = Math.max(0, f.redT - dt * 2);
  if (f.distance >= f.maxDistance - 0.01 && f.tension > 70) return breakLine(g);
  if (f.distance <= 0.4 || f.stamina <= -14) return landFish(g);
  return null;
}

function breakLine(g) {
  const name = g.fight.species.name;
  g.fight = null; g.phase = 'aim'; g.streak = 0; g.shake = 0.55;
  say(g, `SNAP! The line parted — the ${name} keeps your lure.`, 3);
  emit(g, 'snap', { species: name });
}

function landFish(g) {
  const f = g.fight;
  const stats = gearStats(g.gear);
  g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak);
  const streakMul = 1 + Math.min(g.streak - 1, 6) * 0.08;
  const sizeMul = 0.52 + (f.kg / f.species.kg[1]) * 0.58;
  const value = Math.max(4, Math.round(f.species.coins * sizeMul *
    streakMul * stats.payoutMul * (f.perfect ? 1.18 : 1)));
  const entry = {
    species: f.species.id, name: f.species.name, rarity: f.species.rarity,
    kg: f.kg, value, perfect: f.perfect, hour: g.hour, spot: g.spot,
  };
  g.log.push(entry);
  g.journal[f.species.id] = (g.journal[f.species.id] || 0) + 1;
  g.caught++; g.coins += value; g.dayEarned += value;
  if (['rare', 'epic', 'legendary'].includes(f.species.rarity)) g.rarePlus++;
  if (f.kg > 8) g.heavy++;
  if (!g.bestFish || value > g.bestFish.value) g.bestFish = entry;
  g.lastCatch = { ...entry, streak: g.streak, t: 0 };
  g.fight = null; g.phase = 'caught';
  say(g, `${f.species.name} landed! +${value} coins (streak ×${g.streak}).`, 3);
  emit(g, 'catch', entry);
  checkQuests(g);
}

export function dismissCatch(g) {
  if (g.phase !== 'caught') return false;
  g.phase = g.hour >= DAY.endHour ? 'dayEnd' : 'aim';
  if (g.phase === 'dayEnd') emit(g, 'dayEnd');
  return true;
}

// --- Shop, quests, clock, and the master update ---------------------------
export function buyGear(g, gearId) {
  const track = GEAR.find((t) => t.id === gearId);
  if (!track) return { ok: false, why: 'unknown gear' };
  const tier = g.gear[gearId];
  if (tier >= track.tiers.length - 1) return { ok: false, why: 'already finest' };
  const cost = track.tiers[tier + 1].cost;
  if (g.coins < cost) return { ok: false, why: 'not enough coins' };
  g.coins -= cost; g.gear[gearId]++;
  say(g, `${track.tiers[tier + 1].name} fitted! ${track.blurb}`, 2.8);
  emit(g, 'buy', { gear: gearId, tier: tier + 1, cost });
  return { ok: true, cost };
}

export function questProgress(g, quest) {
  const values = {
    caught: g.caught, rarePlus: g.rarePlus, perfects: g.perfects,
    heavy: g.heavy, bestStreak: g.bestStreak,
  };
  return Math.min(quest.goal, values[quest.metric] || 0);
}

function checkQuests(g) {
  for (const q of g.quests) {
    if (!q.done && questProgress(g, q) >= q.goal) {
      q.done = true; g.coins += q.reward; g.dayEarned += q.reward;
      say(g, `Quest done: ${q.text} (+${q.reward} coins)`, 3.2);
      emit(g, 'quest', { id: q.id, reward: q.reward });
    }
  }
}

function advanceClock(g, minutes) {
  g.hour = Math.min(DAY.endHour + 0.5, g.hour + minutes / 60);
  g.dayT = clamp((g.hour - DAY.startHour) / (DAY.endHour - DAY.startHour), 0, 1);
}

export function daySummary(g) {
  const bySpecies = {};
  for (const e of g.log) {
    bySpecies[e.name] = bySpecies[e.name] || { count: 0, value: 0, bestKg: 0 };
    bySpecies[e.name].count++; bySpecies[e.name].value += e.value;
    bySpecies[e.name].bestKg = Math.max(bySpecies[e.name].bestKg, e.kg);
  }
  return {
    caught: g.caught, casts: g.casts, earned: g.dayEarned,
    target: DAY.targetCoins, targetMet: g.dayEarned >= DAY.targetCoins,
    bestFish: g.bestFish, perfects: g.perfects, bestStreak: g.bestStreak,
    speciesSeen: Object.keys(g.journal).length, bySpecies,
    questsDone: g.quests.filter((q) => q.done).length,
  };
}

export function update(g, dt, input = {}) {
  if (g.paused || g.overlay) return g;
  g.t += dt;
  if (g.messageT > 0) g.messageT -= dt;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - dt);
  if (g.lastCatch) g.lastCatch.t += dt;
  if (g.phase === 'title' || g.phase === 'dayEnd') return g;

  advanceClock(g, dt * (DAY.endHour - DAY.startHour) * 60 / DAY.seconds);
  if (g.hour >= DAY.endHour && ['aim', 'charging'].includes(g.phase)) {
    g.phase = 'dayEnd'; g.charging = false;
    say(g, 'Sunset. The lagoon closes its ledger.', 3);
    emit(g, 'dayEnd');
    return g;
  }

  if (g.phase === 'charging') {
    g.power += g.powerDir * dt * 0.85;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.phase === 'casting' && g.cast) {
    g.cast.t += dt / g.cast.dur;
    if (g.cast.t >= 1) landBobber(g);
  } else if (g.phase === 'waiting' && g.bobber) {
    const b = g.bobber;
    b.t += dt;
    if (!b.nibbled && b.t >= b.nibbleAt && b.t < b.biteAt) {
      b.nibbled = true; emit(g, 'nibble', { x: b.x, y: b.y });
    }
    if (b.biteT < 0 && b.t >= b.biteAt) {
      b.biteT = 0; g.shake = Math.max(g.shake, 0.18);
      emit(g, 'bite', { x: b.x, y: b.y });
    } else if (b.biteT >= 0) {
      b.biteT += dt;
      if (b.biteT > 0.85) { // the window closes; it spits the lure
        g.bobber = null; g.phase = 'aim'; g.streak = 0;
        say(g, 'It spat the lure. Strike on the "!" next time.', 2.6);
        emit(g, 'missed');
      }
    }
  } else if (g.phase === 'fight' && g.fight) {
    updateFight(g, dt, !!input.reeling);
  }
  return g;
}

export { speciesById };
