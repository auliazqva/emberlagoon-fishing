// shots.js — staged screenshot scenes (?shot=title|fight|catch|shop).
// Each one puts the real game into a peak moment — same engine state,
// same renderer — so the screenshots are honest renders of play.

import { speciesById } from './config.js';

function seedLog(g, rows) {
  g.log = rows.map(([id, kg, value, perfect]) => {
    const sp = speciesById(id);
    return { species: id, name: sp.name, rarity: sp.rarity, kg, value,
      perfect: !!perfect, hour: 15, spot: 'reef' };
  });
  g.journal = {};
  for (const e of g.log) g.journal[e.species] = (g.journal[e.species] || 0) + 1;
  g.bestFish = [...g.log].sort((a, b) => b.value - a.value)[0] || null;
}

function commonDay(g) {
  seedLog(g, [
    ['ember-minnow', 0.7, 16], ['coral-perch', 2.1, 34], ['lagoon-bream', 3.8, 71, true],
    ['violet-wrasse', 2.6, 84], ['sunset-koi', 4.4, 152, true], ['glass-eel', 1.9, 118],
    ['obsidian-tuna', 11.2, 196],
  ]);
  g.coins = 538; g.dayEarned = 612; g.caught = 7; g.casts = 11;
  g.perfects = 2; g.rarePlus = 3; g.heavy = 1; g.streak = 4; g.bestStreak = 4;
  g.gear = { rod: 1, line: 1, lure: 1, boat: 0 };
  g.spot = 'deep';
  for (const q of g.quests) q.done = true;
}

export function stageShot(g, name) {
  commonDay(g);
  g.overlay = null; g.paused = false; g.message = ''; g.messageT = 0;
  if (name === 'title') {
    // cover: a legendary First-Light Marlin leaping on the line at dusk
    g.hour = 18.15; g.dayT = 0.87; g.phase = 'fight'; g.titleShot = true;
    const sp = speciesById('first-light-marlin');
    g.fight = {
      species: sp, kg: 28.4, perfect: true, distance: 26, maxDistance: 60,
      tension: 64, stamina: 70, maxStamina: 140, surge: 0, surgeIn: 2,
      surgeWarn: 0, leap: 1, leapT: 0.42, redT: 0, t: 3.1,
      x: 566, y: 542, fightMul: 1.22,
    };
  } else if (name === 'fight') {
    g.hour = 17.55; g.dayT = 0.83; g.phase = 'fight';
    const sp = speciesById('magma-grouper');
    g.fight = {
      species: sp, kg: 16.4, perfect: true, distance: 21, maxDistance: 60,
      tension: 87, stamina: 46, maxStamina: 129, surge: 0.8, surgeIn: 0,
      surgeWarn: 0, leap: 1, leapT: 0.46, redT: 0, t: 4.2,
      x: 430 + 21 * 13.2, y: 520 - 21 * 1.15, fightMul: 1.22,
    };
  } else if (name === 'catch') {
    g.hour = 18.4; g.dayT = 0.89; g.phase = 'caught';
    g.caught = 8; g.coins = 1150; g.dayEarned = 1224; g.streak = 5; g.bestStreak = 5;
    const sp = speciesById('cinder-serpent');
    g.lastCatch = { species: sp.id, name: sp.name, rarity: sp.rarity, kg: 21.6,
      value: 612, perfect: true, hour: 18.4, spot: 'deep', streak: 5, t: 0.55 };
    g.journal[sp.id] = 1; g.bestFish = g.lastCatch;
  } else if (name === 'shop') {
    g.hour = 16.7; g.dayT = 0.76; g.phase = 'aim'; g.overlay = 'shop';
    g.caught = 9; g.coins = 386; g.dayEarned = 894;
    seedLog(g, [
      ['ember-minnow', 0.7, 16], ['coral-perch', 2.1, 34], ['lagoon-bream', 3.8, 71, true],
      ['violet-wrasse', 2.6, 84], ['sunset-koi', 4.4, 152, true], ['glass-eel', 1.9, 118],
      ['obsidian-tuna', 11.2, 196], ['aurora-ray', 13.5, 287], ['ash-mullet', 3.1, 58],
    ]);
    g.journal['magma-grouper'] = 1;
  }
  return g;
}
