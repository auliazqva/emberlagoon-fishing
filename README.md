# Emberlagoon — a volcanic lagoon fishing day

![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/auliazqva/emberlagoon-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/auliazqva/emberlagoon-fishing/reward.svg)

An original fishing game built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

**Emberlagoon** is one fishing day on a volcanic lagoon: a caldera smoking
over turquoise water, a wooden skiff, and fourteen glowing species that
bite differently by **spot** (Ember Shallows, Turquoise Reef, Caldera Deep)
and by **hour** (dawn and dusk wake the legendaries). Aim with the mouse,
hold to charge the cast, land in the golden "rising fish" rings, strike
on the dunk and the "!" for a PERFECT hook, then fight the fish home:
hold to reel, release when it telegraphs a surge, and keep the line
tension out of the red or it snaps. Every catch is counted, journalled
and entered in the day ledger; the harbour shop sells rod, line, lure
and boat upgrades that change the cast, the fight and the payout. Earn
1,200 coins before the 20:00 sunset, then fish the next day with your gear.

## Play

Open `game/index.html` in a desktop browser (fully offline, no network),
or serve it:

```
node serve.ts   # then open http://localhost:8080
```

- **Mouse** — aim · hold & release to cast · click to strike · hold to reel
- **Space** — charge / cast / strike / reel, same as the mouse button
- **1 / 2 / 3** — Ember Shallows / Turquoise Reef / Caldera Deep
- **B** shop · **L** catch log & journal · **H** help · **M** mute · **P** pause

## What's inside

- A complete loop: aim + power cast, bobber and circling shadow, nibble
  fake-outs, a timed bite window with PERFECT hooks, and a tension fight
  with stamina, telegraphed surges, leaps and line snaps.
- 14 original species (Ember Minnow to the First-Light Marlin) with
  rarity, weight, value, spot and time-of-day preferences, each drawn by
  a procedural fish painter from its own data.
- Progression: a sun-arc day clock, daily quests, catch streaks, a
  species journal, a day ledger that shows what the day was worth, and
  four gear tracks (rod / line / lure / boat) with real effects.
- Painted-feel canvas art — caldera, lava seam, palms, sun glitter,
  bioluminescent plankton, bending rod and sagging line — plus a
  synthesized Web Audio lagoon score and fishing SFX. No files, no network.

Source split (one job per file):

- `game/src/config.js` — species, spots, gear, quests, tuning (pure data)
- `game/src/engine.js` — the pure engine: cast, bite, hook, tension
  fight, shop, quests, day loop (bot-tested headlessly in Node)
- `game/src/art.js` — procedural painting: lagoon, volcano, boat, fish
- `game/src/render.js` — line, bobber, fight, HUD, meters, prompts
- `game/src/screens.js` — title, catch card, shop + ledger, journal, help
- `game/src/audio.js` — synthesized music and effects
- `game/src/input.js` / `random.js` / `shots.js` / `main.js` — input,
  seeded RNG, staged screenshot scenes, glue
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored library.
- `screenshots/` — four real renders: dusk cover with a legendary on the
  line, a red-zone tension fight, the legendary catch card, shop + ledger.

## Hand in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed.
