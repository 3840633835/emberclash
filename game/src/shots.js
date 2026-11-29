// The screenshot scenes behind ?shot=title|fight|special|ko. Each one plays the
// real rules forward from a fresh match with the CPU autopilot steering both
// fighters, then stages one readable moment — a jab landing, a fireball in
// flight, a knockout — so the frame is what a real game looks like and the
// same seed always gives the same frame.
import { FIELD, MATCH, MOVES, STEP } from './config.js';
import { SCREEN_FIGHT, SCREEN_TITLE } from './render.js';

function forceFight(match) {
  match.state.phase = 'fight';
  match.state.phaseTimer = 0;
  match.state.timeLeft = 58;
  match.state.announcement = '';
}

export function stageShot(name, match) {
  match.reset();
  const s = match.state;
  const ash = s.fighters[0];
  const wren = s.fighters[1];
  if (name !== 'fight' && name !== 'special' && name !== 'ko') {
    return { screen: SCREEN_TITLE, ui: {} };
  }
  forceFight(match);
  // Let the two autopilots spar first so health and meter are already dented.
  const warmup = name === 'fight' ? 6 : name === 'special' ? 4 : 3;
  const f1 = { state: ash, canAct: () => ash.stun <= 0 && ash.move === null && ash.downTimer <= 0 && !ash.ko };
  const f2 = { state: wren, canAct: () => wren.stun <= 0 && wren.move === null && wren.downTimer <= 0 && !wren.ko };
  for (let i = 0; i < Math.floor(warmup / STEP); i += 1) {
    const pad1 = match.autopilot(f1, f2);
    const pad2 = match.autopilot(f2, f1);
    match.step(STEP, pad1, pad2);
    if (s.phase !== 'fight') break;
  }
  if (s.phase !== 'fight') {
    // The warm-up already ended a round (rare): start clean, full health.
    match.reset();
    forceFight(match);
  }
  if (name === 'fight') {
    // Stage a jab landing: Ash a step inside jab range, Wren upright.
    ash.x = wren.x - 66;
    ash.y = FIELD.groundY;
    ash.vy = 0;
    ash.onGround = true;
    ash.move = null;
    ash.stun = 0;
    ash.downTimer = 0;
    wren.stun = 0;
    wren.move = null;
    wren.downTimer = 0;
    wren.crouching = false;
    // Wren is mid-sweep, so she cannot block; Ash's jab lands first (frames 5-8).
    wren.move = 'sweep';
    wren.moveFrame = 0;
    wren.moveHasHit = false;
    wren.pose = 'attack';
    wren.poseFrame = 0;
    // Ash throws the jab; step until its active frames connect.
    ash.move = 'jab';
    ash.moveFrame = 0;
    ash.moveHasHit = false;
    ash.pose = 'attack';
    ash.poseFrame = 0;
    ash.facing = 1;
    wren.facing = -1;
    const hpBefore = wren.hp;
    const empty = { left: false, right: false, jump: false, crouch: false, jab: false, heavy: false, sweep: false, special: false, upper: false };
    for (let i = 0; i < 12; i += 1) {
      wren.x = ash.x + 66;
      wren.facing = -1;
      match.step(STEP, empty, empty);
      if (s.hitstop > 0 || wren.hp < hpBefore) break;
    }
    return { screen: SCREEN_FIGHT, ui: {} };
  }
  if (name === 'special') {
    // Wren throws a Storm Orb from range while Ash jumps in with an air kick.
    ash.x = 400;
    wren.x = 920;
    ash.y = FIELD.groundY;
    wren.y = FIELD.groundY;
    ash.move = null;
    wren.move = null;
    ash.stun = 0;
    wren.stun = 0;
    wren.meter = 60;
    wren.facing = -1;
    ash.facing = 1;
    wren.move = 'fireball';
    wren.moveFrame = 0;
    wren.moveHasHit = false;
    wren.pose = 'attack';
    wren.poseFrame = 0;
    const empty = { left: false, right: false, jump: false, crouch: false, jab: false, heavy: false, sweep: false, special: false, upper: false };
    for (let i = 0; i < 26; i += 1) {
      match.step(STEP, empty, empty);
      if (s.projectiles.length > 0) break;
    }
    // Ash leaps to meet it.
    ash.vy = -760;
    ash.onGround = false;
    ash.pose = 'jump';
    ash.move = 'airKick';
    ash.moveFrame = 0;
    ash.moveHasHit = false;
    ash.airAttackDone = true;
    for (let i = 0; i < 14; i += 1) match.step(STEP, empty, empty);
    return { screen: SCREEN_FIGHT, ui: {} };
  }
  // ko: Ash's heavy finishes Wren off; freeze in the K.O. slow-mo.
  wren.hp = 6;
  ash.x = wren.x - 80;
  ash.y = FIELD.groundY;
  wren.y = FIELD.groundY;
  ash.move = null;
  wren.move = null;
  ash.stun = 0;
  wren.stun = 0;
  ash.facing = 1;
  wren.facing = -1;
  // Wren is mid-sweep, so she cannot block; Ash's heavy lands first (frames 11-15).
  wren.move = 'sweep';
  wren.moveFrame = 0;
  wren.moveHasHit = false;
  wren.pose = 'attack';
  wren.poseFrame = 0;
  ash.move = 'heavy';
  ash.moveFrame = 0;
  ash.moveHasHit = false;
  ash.pose = 'attack';
  ash.poseFrame = 0;
  const empty = { left: false, right: false, jump: false, crouch: false, jab: false, heavy: false, sweep: false, special: false, upper: false };
  for (let i = 0; i < 40; i += 1) {
    wren.x = ash.x + 80;
    wren.facing = -1;
    match.step(STEP, empty, empty);
    if (s.phase === 'ko') break;
  }
  for (let i = 0; i < 10; i += 1) match.step(STEP, empty, empty);
  return { screen: SCREEN_FIGHT, ui: {} };
}

export { MOVES };
