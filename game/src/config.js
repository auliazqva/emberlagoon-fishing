// config.js — Emberlagoon's data: species, spots, gear, quests, tuning.
// One job: every number and name the rest of the game reads. No logic here
// beyond small lookups, so the engine stays testable headlessly.

export const VIEW = { w: 1280, h: 720, waterY: 408 };
export const DAY = { startHour: 6, endHour: 20, seconds: 430, targetCoins: 1200 };

export const RARITY = {
  common:    { label: 'Common',    color: '#b8e6d9', glow: 0,   weight: 46 },
  uncommon:  { label: 'Uncommon',  color: '#7fe0a8', glow: 0.25, weight: 28 },
  rare:      { label: 'Rare',      color: '#5ec8ff', glow: 0.55, weight: 16 },
  epic:      { label: 'Epic',      color: '#c792ff', glow: 0.85, weight: 7.5 },
  legendary: { label: 'Legendary', color: '#ffc94d', glow: 1,   weight: 2.5 },
};

// Fourteen original lagoon species. shape drives the procedural fish painter:
// body depth, tail fork, fin sail, stripes/spots, snout. spots/times gate
// where and when each one bites, so place and hour both matter.
export const SPECIES = [
  { id:'ember-minnow', name:'Ember Minnow', rarity:'common', kg:[0.2,0.9], coins:14,
    body:'#ff9a5c', belly:'#ffe3b3', fin:'#e85d3d', pattern:'stripe', depth:0.34, tail:0.5, snout:0.2,
    spots:['shallows','reef'], times:['day','dusk'], fight:0.55, blurb:'Warm to the touch, quick as a spark.' },
  { id:'tide-sardine', name:'Tide Sardine', rarity:'common', kg:[0.3,1.2], coins:16,
    body:'#8fd8e8', belly:'#eafcff', fin:'#3d9db8', pattern:'stripe', depth:0.32, tail:0.55, snout:0.25,
    spots:['shallows','reef','deep'], times:['dawn','day'], fight:0.5, blurb:'Travels in silver ribbons at first light.' },
  { id:'kelp-goby', name:'Kelp Goby', rarity:'common', kg:[0.4,1.6], coins:20,
    body:'#6fae5e', belly:'#d8e8a8', fin:'#3f7a3a', pattern:'spots', depth:0.42, tail:0.45, snout:0.35,
    spots:['shallows'], times:['day'], fight:0.6, blurb:'Hides in the kelp and sulks when caught.' },
  { id:'coral-perch', name:'Coral Perch', rarity:'common', kg:[0.6,2.4], coins:26,
    body:'#ff7f9e', belly:'#ffd9e2', fin:'#d84f78', pattern:'bands', depth:0.52, tail:0.5, snout:0.3,
    spots:['reef','shallows'], times:['day','dusk'], fight:0.7, blurb:'Pink as reef stone, stubborn as reef stone.' },
  { id:'ash-mullet', name:'Ash Mullet', rarity:'uncommon', kg:[1.0,3.8], coins:42,
    body:'#9aa7b8', belly:'#e8edf2', fin:'#5d6b7d', pattern:'stripe', depth:0.4, tail:0.65, snout:0.3,
    spots:['shallows','deep'], times:['dawn','dusk'], fight:0.85, blurb:'Leaps first, thinks later. Every time.' },
  { id:'lagoon-bream', name:'Lagoon Bream', rarity:'uncommon', kg:[1.2,4.5], coins:52,
    body:'#f2c14e', belly:'#fff0c2', fin:'#c98a1e', pattern:'bands', depth:0.58, tail:0.5, snout:0.35,
    spots:['reef'], times:['day'], fight:0.9, blurb:'A golden plate that fights like a door.' },
  { id:'violet-wrasse', name:'Violet Wrasse', rarity:'uncommon', kg:[0.8,3.2], coins:58,
    body:'#8a6fe8', belly:'#d9c8ff', fin:'#5a3fb8', pattern:'spots', depth:0.44, tail:0.6, snout:0.45,
    spots:['reef','deep'], times:['dusk','day'], fight:0.95, blurb:'Paints itself violet for the evening tide.' },
  { id:'glass-eel', name:'Glass Eel', rarity:'rare', kg:[0.5,2.6], coins:96,
    body:'#b8f2e8', belly:'#ffffff', fin:'#6fd8c8', pattern:'glowline', depth:0.22, tail:0.35, snout:0.55,
    spots:['deep','reef'], times:['dusk','dawn'], fight:1.05, blurb:'You can read the sunset through it.' },
  { id:'obsidian-tuna', name:'Obsidian Tuna', rarity:'rare', kg:[4,14], coins:128,
    body:'#2e3d5c', belly:'#b8c8e0', fin:'#16233c', pattern:'stripe', depth:0.46, tail:0.8, snout:0.5,
    spots:['deep'], times:['day','dawn'], fight:1.35, blurb:'Black glass with an engine inside.' },
  { id:'sunset-koi', name:'Sunset Koi', rarity:'rare', kg:[1.5,5.5], coins:118,
    body:'#ff8a3d', belly:'#fff3d9', fin:'#e85d1e', pattern:'spots', depth:0.5, tail:0.85, snout:0.3,
    spots:['shallows','reef'], times:['dusk'], fight:1.0, blurb:'Only surfaces while the sky is orange.' },
  { id:'magma-grouper', name:'Magma Grouper', rarity:'epic', kg:[6,22], coins:240,
    body:'#7a2e1e', belly:'#ffb37a', fin:'#4a1708', pattern:'glowspots', depth:0.62, tail:0.55, snout:0.5,
    spots:['deep'], times:['dusk','day'], fight:1.6, blurb:'Lives by the vent. Glows when angry.' },
  { id:'aurora-ray', name:'Aurora Ray', rarity:'epic', kg:[5,18], coins:265,
    body:'#3d7ab8', belly:'#c8ecff', fin:'#7fe0c8', pattern:'glowspots', depth:0.3, tail:0.95, snout:0.4,
    spots:['reef','deep'], times:['dawn','dusk'], fight:1.45, blurb:'Flies underwater, trailing green light.' },
  { id:'cinder-serpent', name:'Cinder Serpent', rarity:'legendary', kg:[9,30], coins:520,
    body:'#3a2e4a', belly:'#ff9a5c', fin:'#ff6a2e', pattern:'glowline', depth:0.3, tail:0.9, snout:0.7,
    spots:['deep'], times:['dusk'], fight:1.9, blurb:'The caldera breathes. Sometimes it bites.' },
  { id:'first-light-marlin', name:'First-Light Marlin', rarity:'legendary', kg:[12,42], coins:640,
    body:'#1e6f8e', belly:'#eafcff', fin:'#ffc94d', pattern:'bands', depth:0.42, tail:1.0, snout:1.0,
    spots:['deep','reef'], times:['dawn'], fight:2.05, blurb:'A spear of sunrise. One cast in a hundred.' },
];

export const SPOTS = [
  { id:'shallows', name:'Ember Shallows', key:'1', x:0.62, depthLabel:'shallow · safe',
    note:'Warm flats by the palms. Fast bites, gentle fights.',
    rarityShift:0, biteSpeed:1.25, fightMul:0.85 },
  { id:'reef', name:'Turquoise Reef', key:'2', x:0.74, depthLabel:'reef · balanced',
    note:'Coral heads and colour. The all-round water.',
    rarityShift:0.35, biteSpeed:1.0, fightMul:1.0 },
  { id:'deep', name:'Caldera Deep', key:'3', x:0.87, depthLabel:'deep · dangerous',
    note:'Over the vent, past the drop-off. Giants live here.',
    rarityShift:0.8, biteSpeed:0.8, fightMul:1.22 },
];

// Four gear tracks, three tiers each. Every tier changes a real number the
// engine reads: reel speed, line strength, lure luck, boat reach/payout.
export const GEAR = [
  { id:'rod', name:'Rod', icon:'rod', tiers:[
    { name:'Bamboo Rod', cost:0 }, { name:'Volcanic-Glass Rod', cost:260 },
    { name:'Caldera Carbon Rod', cost:680 } ],
    blurb:'Reel faster, wider PERFECT hook window.' },
  { id:'line', name:'Line', icon:'line', tiers:[
    { name:'Hemp Line', cost:0 }, { name:'Braided Kelp Line', cost:230 },
    { name:'Obsidian-Weave Line', cost:620 } ],
    blurb:'Line survives deeper into the red zone.' },
  { id:'lure', name:'Lure', icon:'lure', tiers:[
    { name:'Shell Lure', cost:0 }, { name:'Glow-Pearl Lure', cost:300 },
    { name:'Biolume Ember Lure', cost:760 } ],
    blurb:'Bites come sooner; rare fish notice you.' },
  { id:'boat', name:'Boat', icon:'boat', tiers:[
    { name:'Driftwood Skiff', cost:0 }, { name:'Lagoon Runner', cost:340 },
    { name:'Ember Catamaran', cost:820 } ],
    blurb:'Longer casts; buyers pay a harbour bonus.' },
];

export const QUESTS = [
  { id:'five',   text:'Land 5 fish today',        goal:5,   reward:60,  metric:'caught' },
  { id:'rare',   text:'Land a Rare or better',    goal:1,   reward:90,  metric:'rarePlus' },
  { id:'perfect',text:'Hook 2 fish PERFECT',      goal:2,   reward:80,  metric:'perfects' },
  { id:'heavy',  text:'Land a fish over 8 kg',    goal:1,   reward:110, metric:'heavy' },
  { id:'streak', text:'Reach a ×4 catch streak',  goal:4,   reward:100, metric:'bestStreak' },
];

export function speciesById(id) { return SPECIES.find((s) => s.id === id); }
export function spotById(id) { return SPOTS.find((s) => s.id === id); }
export function gearById(id) { return GEAR.find((g) => g.id === id); }
export function timeBand(hour) {
  if (hour < 8.5) return 'dawn';
  if (hour >= 17) return 'dusk';
  return 'day';
}
