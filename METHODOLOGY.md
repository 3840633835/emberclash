# Emberclash — how it was built and verified

## Design

The brief asks for a complete two-player fighting game judged mostly
through its screenshots, so the game was designed to read at a glance:
two distinct fighters on one screen, big health bars, a timer, round
pips, super meters, and a round that ends with a visible winner.

- **Fighters.** Ash the Ember Fox (crimson/orange, fast, short reach)
  and Wren the Storm Heron (teal/blue, slower, longest reach). Same six
  moves, different bodies, speed and reach, so the match-up itself is
  something to learn. Both are original characters drawn procedurally
  in canvas — no copied art, names or music.
- **Moves with real trade-offs.** Jab (5f startup, 78px), heavy (11f,
  102px, big hitstop), sweep (low, knockdown), uppercut (anti-air,
  launches), fireball (25 meter, travels, can be blocked or cancelled
  by an opposing fireball), Super (100 meter, overhead, 22 damage).
  Blocking is directional (hold away), height-aware (lows need a
  crouch-block, highs a stand-block, Supers beat crouch-block), and
  chips 1 damage.
- **Feel.** Hitstop (3–8 frames by move), screen shake, hit sparks
  with a starburst, damage numbers, combo counter, meter gain on hit /
  block / hurt, KO slow-mo into a K.O. banner.
- **Structure.** Best of three, 60-second rounds, first to 2 rounds;
  a timeout goes to the healthier fighter and a draw replays the
  round. Character select (mouse or keys 1/2), CPU opponent with three
  skill levels, pause, mute, rematch, and a local win/loss record.

## Files (one clear job each)

- `game/src/config.js` — tuning, palette, the move table, fighter defs
- `game/src/fighter.js` — one fighter's state machine, moves, boxes
- `game/src/world.js` — match, rounds, timer, hit resolution,
  projectiles, particles, CPU autopilot
- `game/src/render.js` — stage, fighters, HUD, effects, all screens
- `game/src/audio.js` — WebAudio-synthesized SFX and music loop
- `game/src/input.js` — two players on one keyboard + mouse menus
- `game/src/shots.js` — the four staged screenshot scenes
- `game/src/random.js` — seeded RNG; `game/src/main.js` — boot + loop

## Verification performed

1. **Syntax:** every `game/src/*.js` file passes `node --check`
   (as ESM), and `world.js` / `render.js` / `shots.js` import cleanly
   in Node.
2. **Logic, headless:** six full AI-vs-AI matches (Easy/Normal/Hard)
   in Node all reached `matchEnd` with a winner (49–84 s each), no
   negative health, no stalls; a passive match expired the 60 s timer
   and ended the round on time-up as specified.
3. **Screenshot staging, headless:** `stageShot` for all four scenes
   with seed 1 — title (100/100 HP), fight (jab landed: hitstop 3,
   spark particles, damage floats, combo 2), special (1 projectile in
   flight, Ash airborne), ko (Wren 0 HP, phase `ko`, announcement
   `K.O.!`, Ash in win pose).
4. **Visual check:** all four screenshots were opened and inspected
   in a real headless Chromium render at 1280×800 — title screen with
   both fighters, the jab landing with a starburst, the fireball
   mid-flight, and the K.O. finish with an empty health bar. Two
   issues found this way were fixed and re-shot: title text overlapping
   the fighters, and the hit landing reading too weakly (added the
   impact starburst).
5. **Determinism:** `main.ts` run twice with `MAKEFUN_OUTPUT_DIR`
   produces byte-identical output (see bundle notes).
6. **Offline:** `game/` loads no network resource — every script is a
   relative ES module under `game/`, audio is synthesized, art is
   drawn; the only external reference is none.
