// The match: rounds, the timer, projectiles, hit resolution, particles and
// the CPU autopilot. No drawing and no browser in here — step() advances one
// fixed step from two pads (real players or the autopilot) and returns what
// happened as bit flags, so the caller can play sounds without the world
// knowing about screens or audio.
import { FIELD, MATCH, MOVES, PROJECTILE, FIGHTERS, STEP } from './config.js';
import { createFighter, POSE_CROUCH, POSE_IDLE, POSE_JUMP, POSE_WALK, POSE_WIN, POSE_DOWN } from './fighter.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND_END = 8;
export const EVENT_MATCH_END = 16;
export const EVENT_FIREBALL = 32;
export const EVENT_SUPER = 64;
export const EVENT_JUMP = 128;
export const EVENT_DASH = 256;
export const EVENT_ROUND_START = 512;

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function edgePressed(now, before) {
  return now && !before;
}

export function createMatch(random, opts = {}) {
  const p1Id = opts.p1Id || 'ash';
  const p2Id = opts.p2Id || 'wren';
  const cpu2 = opts.cpu2 !== false;
  const difficulty = opts.difficulty || 'normal';

  const f1 = createFighter(FIGHTERS[p1Id], 420);
  const f2 = createFighter(FIGHTERS[p2Id], 860);
  f1.state.facing = 1;
  f2.state.facing = -1;

  const state = {
    fighters: [f1.state, f2.state],
    round: 1,
    phase: 'intro',
    phaseTimer: MATCH.introSeconds,
    timeLeft: MATCH.roundTime,
    projectiles: [],
    particles: [],
    floats: [],
    hitstop: 0,
    shake: 0,
    flash: 0,
    lastHit: null,
    winner: null,
    roundWinner: null,
    announcement: 'ROUND 1',
    timeUp: false,
  };

  let prevPad1 = null;
  let prevPad2 = null;
  let aiCooldown = 0;
  let aiPlan = { action: 'approach', until: 0 };
  let elapsed = 0;

  function reset() {
    state.round = 1;
    state.phase = 'intro';
    state.phaseTimer = MATCH.introSeconds;
    state.timeLeft = MATCH.roundTime;
    state.projectiles.length = 0;
    state.particles.length = 0;
    state.floats.length = 0;
    state.hitstop = 0;
    state.shake = 0;
    state.flash = 0;
    state.winner = null;
    state.roundWinner = null;
    state.announcement = 'ROUND 1';
    state.timeUp = false;
    f1.state.roundsWon = 0;
    f2.state.roundsWon = 0;
    f1.resetRound(420, 1);
    f2.resetRound(860, -1);
    prevPad1 = null;
    prevPad2 = null;
    elapsed = 0;
  }

  function startRound() {
    state.phase = 'intro';
    state.phaseTimer = MATCH.introSeconds;
    state.timeLeft = MATCH.roundTime;
    state.projectiles.length = 0;
    state.hitstop = 0;
    state.flash = 0;
    state.timeUp = false;
    state.announcement = `ROUND ${state.round}`;
    f1.resetRound(420, 1);
    f2.resetRound(860, -1);
  }

  function spawnParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - 60,
        life: 0.35 + random() * 0.25,
        maxLife: 0.6,
        color,
        size: 3 + random() * 5,
      });
    }
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floats.length - 1; i >= 0; i -= 1) {
      const fl = state.floats[i];
      fl.life -= dt;
      fl.y -= 42 * dt;
      if (fl.life <= 0) state.floats.splice(i, 1);
    }
  }

  /** Is the defender's block good against this move's height band? */
  function blockHolds(defender, move, awayHeld) {
    if (!awayHeld || !defender.onGround || defender.move !== null || defender.stun > 0) return false;
    if (move.height === 'low') return defender.crouching;
    if (move.height === 'high') return !defender.crouching;
    if (move.height === 'overhead') return false;
    return true;
  }

  function resolveHit(attacker, defender, moveName, box) {
    const move = MOVES[moveName];
    const atk = attacker === f1.state ? f1 : f2;
    const def = defender === f1.state ? f1 : f2;
    const blocked = blockHolds(defender, move, defender._awayHeld === true);
    const damage = move.damage + attacker.def.damageBonus;
    const hitX = defender.facing === 1 ? box.x : box.x + box.w;
    const hitY = box.y + box.h / 2;
    if (blocked) {
      def.takeHit(move, true, false, false, 0);
      def.state.vx = defender.facing * move.knockback * 0.6;
      atk.addMeter(3);
      def.addMeter(MATCH.meterOnBlock);
      spawnParticles(hitX, hitY, '#7fd4ff', 6, 220);
      state.lastHit = { x: hitX, y: hitY };
      state.hitstop = 2;
      return EVENT_BLOCK;
    }
    def.takeHit(move, false, !!move.knockdown, !!move.launch, damage);
    def.state.vx = defender.facing * move.knockback;
    atk.addMeter(move.meter);
    def.addMeter(MATCH.meterOnHurt);
    attacker.combo += 1;
    attacker.comboTimer = 90;
    spawnParticles(hitX, hitY, moveName === 'super' ? '#ffd23f' : '#ffe066', moveName === 'super' ? 26 : 12, moveName === 'super' ? 520 : 340);
    state.lastHit = { x: hitX, y: hitY };
    addFloat(hitX, hitY - 30, String(damage), '#fff6e8');
    if (attacker.combo >= 2) addFloat(hitX, hitY - 58, `${attacker.combo} HITS`, '#ffd23f');
    state.hitstop = moveName === 'super' ? 8 : moveName === 'heavy' ? 5 : 3;
    state.shake = moveName === 'super' ? 14 : moveName === 'heavy' ? 7 : 4;
    if (moveName === 'super') state.flash = 0.25;
    if (defender.hp <= 0) return EVENT_HIT | EVENT_KO;
    return EVENT_HIT;
  }

  function resolveProjectileHit(proj, defender) {
    const def = defender === f1.state ? f1 : f2;
    const attacker = proj.owner === f1.state ? f1 : f2;
    const move = PROJECTILE;
    const blocked = blockHolds(defender, { height: 'mid' }, defender._awayHeld === true);
    const hitX = defender.x;
    const hitY = defender.y - 90;
    if (blocked) {
      def.takeHit({ damage: 0, blockstun: move.blockstun, hitstun: 0 }, true, false, false, 0);
      def.state.vx = defender.facing * move.knockback * 0.5;
      spawnParticles(hitX, hitY, '#7fd4ff', 6, 220);
      state.lastHit = { x: hitX, y: hitY };
      return EVENT_BLOCK;
    }
    def.takeHit({ damage: move.damage, blockstun: 0, hitstun: move.hitstun }, false, false, false, move.damage);
    def.state.vx = defender.facing * move.knockback;
    attacker.addMeter(6);
    def.addMeter(MATCH.meterOnHurt);
    spawnParticles(hitX, hitY, '#ffe066', 10, 320);
    addFloat(hitX, hitY - 30, String(move.damage), '#fff6e8');
    state.hitstop = 3;
    state.shake = 4;
    if (defender.hp <= 0) return EVENT_HIT | EVENT_KO;
    return EVENT_HIT;
  }

  /** Steer one fighter: movement, jumps, crouch, block and attacks. */
  function drive(fighter, other, pad, prevPad) {
    const s = fighter.state;
    const o = other.state;
    const toward = o.x > s.x ? 1 : -1;
    s.facing = toward;
    const awayHeld = (toward === 1 && pad.left) || (toward === -1 && pad.right);
    s._awayHeld = awayHeld;
    if (!fighter.canAct()) {
      s.blocking = false;
      s.crouching = false;
      return 0;
    }
    let events = 0;
    s.crouching = pad.crouch && s.onGround;
    s.blocking = awayHeld && s.onGround;
    if (s.crouching) {
      s.pose = POSE_CROUCH;
      s.vx = 0;
    } else if (pad.left || pad.right) {
      const dir = pad.left ? -1 : 1;
      s.vx = dir * s.def.walkSpeed;
      s.pose = POSE_WALK;
      if (awayHeld) s.pose = POSE_IDLE;
    } else {
      s.vx = 0;
      if (s.onGround) s.pose = POSE_IDLE;
    }
    if (edgePressed(pad.jump, prevPad && prevPad.jump) && s.onGround && !s.crouching) {
      s.vy = -s.def.jumpSpeed;
      s.onGround = false;
      s.pose = POSE_JUMP;
      events |= EVENT_JUMP;
    }
    if (!s.onGround) {
      if (edgePressed(pad.jab, prevPad && prevPad.jab) || edgePressed(pad.heavy, prevPad && prevPad.heavy)) {
        fighter.startMove('airKick');
      }
    } else if (s.onGround) {
      if (edgePressed(pad.special, prevPad && prevPad.special)) {
        if (s.meter >= MATCH.superCost) {
          if (fighter.startMove('super')) events |= EVENT_SUPER;
        } else if (fighter.startMove('fireball')) {
          events |= EVENT_FIREBALL;
        }
      } else if (edgePressed(pad.upper, prevPad && prevPad.upper)) {
        fighter.startMove('uppercut');
      } else if (edgePressed(pad.jab, prevPad && prevPad.jab)) {
        fighter.startMove('jab');
      } else if (edgePressed(pad.heavy, prevPad && prevPad.heavy)) {
        fighter.startMove('heavy');
      } else if (edgePressed(pad.sweep, prevPad && prevPad.sweep)) {
        fighter.startMove('sweep');
      }
    }
    return events;
  }

  function separateBodies() {
    const a = f1.state;
    const b = f2.state;
    const minDist = (a.def.bodyWidth + b.def.bodyWidth) / 2 - 4;
    const overlap = minDist - Math.abs(a.x - b.x);
    if (overlap > 0 && Math.abs(a.y - b.y) < 120) {
      const push = overlap / 2;
      if (a.x < b.x) {
        a.x -= push;
        b.x += push;
      } else {
        a.x += push;
        b.x -= push;
      }
    }
  }

  function updateProjectiles(dt) {
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const p = state.projectiles[i];
      p.x += p.vx * dt;
      p.life -= dt;
      if (Math.random() < 0.4) {
        state.particles.push({ x: p.x, y: p.y + (random() - 0.5) * 20, vx: -p.vx * 0.1, vy: -30, life: 0.25, maxLife: 0.25, color: p.color, size: 3 });
      }
      if (p.x < FIELD.wallLeft || p.x > FIELD.wallRight || p.life <= 0) state.projectiles.splice(i, 1);
    }
  }

  function checkMelee() {
    let events = 0;
    for (const [atk, def] of [[f1, f2], [f2, f1]]) {
      const s = atk.state;
      if (s.move === null || s.moveHasHit) continue;
      const box = atk.attackBox();
      if (!box) continue;
      if (s.move === 'fireball' && s.moveFrame === MOVES.fireball.startup) {
        const dir = s.facing;
        state.projectiles.push({
          x: s.x + dir * 60,
          y: s.y - 96,
          vx: dir * PROJECTILE.speed,
          life: 1.6,
          owner: s,
          color: s.def.id === 'ash' ? '#ff7a3c' : '#4fc3f7',
        });
        s.moveHasHit = true;
        continue;
      }
      if (s.move === 'fireball') continue;
      const hurt = def.hurtBox();
      if (overlaps(box, hurt)) {
        s.moveHasHit = true;
        events |= resolveHit(s, def.state, s.move, box);
      }
    }
    return events;
  }

  function checkProjectiles() {
    let events = 0;
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const p = state.projectiles[i];
      const target = p.owner === f1.state ? f2 : f1;
      const hurt = target.hurtBox();
      const box = { x: p.x - PROJECTILE.radius, y: p.y - PROJECTILE.radius, w: PROJECTILE.radius * 2, h: PROJECTILE.radius * 2 };
      if (overlaps(box, hurt)) {
        state.projectiles.splice(i, 1);
        events |= resolveProjectileHit(p, target.state);
      }
    }
    // Opposing fireballs cancel each other out.
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      for (let j = i - 1; j >= 0; j -= 1) {
        const a = state.projectiles[i];
        const b = state.projectiles[j];
        if (a.owner !== b.owner && Math.abs(a.x - b.x) < 36 && Math.abs(a.y - b.y) < 36) {
          spawnParticles((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffffff', 10, 260);
          state.projectiles.splice(i, 1);
          state.projectiles.splice(j, 1);
          break;
        }
      }
    }
    return events;
  }

  function endRound(winnerFighter) {
    state.phase = 'ko';
    state.phaseTimer = MATCH.koSlowmoSeconds;
    state.roundWinner = winnerFighter ? winnerFighter.state : null;
    if (winnerFighter) {
      winnerFighter.state.roundsWon += 1;
      winnerFighter.state.win = true;
      winnerFighter.state.pose = POSE_WIN;
      winnerFighter.state.poseFrame = 0;
    }
    state.announcement = state.timeUp ? 'TIME UP' : 'K.O.!';
    return EVENT_KO;
  }

  function finishRound() {
    state.phase = 'roundEnd';
    state.phaseTimer = MATCH.roundEndSeconds;
    if (state.roundWinner) {
      state.announcement = `${state.roundWinner.def.name} TAKES ROUND ${state.round}`;
    } else {
      state.announcement = 'DRAW';
    }
  }

  /** The CPU autopilot: one pad a frame, with a reaction delay and a plan it
   * re-picks every half second or so. Difficulty sets how sharp it is. */
  function autopilot(self, other) {
    const s = self.state;
    const o = other.state;
    const sharp = difficulty === 'hard' ? 0.9 : difficulty === 'easy' ? 0.45 : 0.7;
    const pad = { left: false, right: false, jump: false, crouch: false, jab: false, heavy: false, sweep: false, special: false, upper: false };
    if (!self.canAct()) return pad;
    const dist = Math.abs(o.x - s.x);
    const toward = o.x > s.x ? 1 : -1;
    aiCooldown -= 1;
    if (aiCooldown <= 0) {
      aiCooldown = Math.floor((14 + random() * 22) / sharp);
      const roll = random();
      const oppAttacking = o.move !== null && o.moveFrame < MOVES[o.move].startup + MOVES[o.move].active;
      if (oppAttacking && roll < 0.45 * sharp) aiPlan = { action: 'block', until: elapsed + 0.35 + random() * 0.3 };
      else if (dist > 320 && s.meter >= MATCH.fireballCost && roll < 0.5) aiPlan = { action: 'fireball', until: elapsed + 0.2 };
      else if (dist > 200 && roll < 0.25) aiPlan = { action: 'jumpin', until: elapsed + 0.7 };
      else if (dist > 110) aiPlan = { action: 'approach', until: elapsed + 0.5 };
      else if (roll < 0.3) aiPlan = { action: 'retreat', until: elapsed + 0.4 };
      else if (roll < 0.55) aiPlan = { action: 'jab', until: elapsed + 0.15 };
      else if (roll < 0.72) aiPlan = { action: 'heavy', until: elapsed + 0.15 };
      else if (roll < 0.82) aiPlan = { action: 'sweep', until: elapsed + 0.15 };
      else if (roll < 0.9 && o.y < FIELD.groundY - 60) aiPlan = { action: 'upper', until: elapsed + 0.15 };
      else aiPlan = { action: 'block', until: elapsed + 0.3 };
    }
    if (elapsed > aiPlan.until && aiPlan.action !== 'approach' && aiPlan.action !== 'retreat') aiPlan = { action: 'approach', until: elapsed + 0.4 };
    switch (aiPlan.action) {
      case 'approach':
        if (toward === 1) pad.right = true;
        else pad.left = true;
        break;
      case 'retreat':
        if (toward === 1) pad.left = true;
        else pad.right = true;
        break;
      case 'block':
        if (toward === 1) pad.left = true;
        else pad.right = true;
        break;
      case 'jumpin':
        if (toward === 1) pad.right = true;
        else pad.left = true;
        pad.jump = true;
        if (!s.onGround && dist < 140) pad.heavy = true;
        break;
      case 'jab': pad.jab = true; break;
      case 'heavy': pad.heavy = true; break;
      case 'sweep': pad.sweep = true; break;
      case 'upper': pad.upper = true; break;
      case 'fireball':
        if (s.meter >= MATCH.superCost && random() < 0.4) pad.special = true;
        else if (s.meter >= MATCH.fireballCost) pad.special = true;
        break;
      default:
        break;
    }
    return pad;
  }

  /** One fixed step. `pad1`/`pad2` are the players' held-key snapshots. */
  function step(dt, pad1, pad2) {
    elapsed += dt;
    let events = 0;
    updateParticles(dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (state.hitstop > 0) {
      state.hitstop -= 1;
      return events;
    }
    if (state.phase === 'intro') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.phase = 'fight';
        state.announcement = 'FIGHT!';
        events |= EVENT_ROUND_START;
      }
      f1.update(dt);
      f2.update(dt);
      return events;
    }
    if (state.phase === 'ko') {
      state.phaseTimer -= dt;
      f1.update(dt);
      f2.update(dt);
      updateProjectiles(dt);
      if (state.phaseTimer <= 0) finishRound();
      return events;
    }
    if (state.phase === 'roundEnd') {
      state.phaseTimer -= dt;
      f1.update(dt);
      f2.update(dt);
      if (state.phaseTimer <= 0) {
        const w1 = f1.state.roundsWon;
        const w2 = f2.state.roundsWon;
        if (w1 >= MATCH.roundsToWin || w2 >= MATCH.roundsToWin) {
          state.phase = 'matchEnd';
          state.winner = w1 > w2 ? f1.state : f2.state;
          state.announcement = `${state.winner.def.name} WINS!`;
          events |= EVENT_MATCH_END;
        } else {
          state.round += 1;
          startRound();
        }
      }
      return events;
    }
    if (state.phase === 'matchEnd') {
      f1.update(dt);
      f2.update(dt);
      return events;
    }
    // phase === 'fight'
    state.timeLeft -= dt;
    const p2 = cpu2 ? autopilot(f2, f1) : pad2;
    events |= drive(f1, f2, pad1, prevPad1);
    events |= drive(f2, f1, p2, prevPad2);
    prevPad1 = pad1;
    prevPad2 = p2;
    f1.update(dt);
    f2.update(dt);
    separateBodies();
    events |= checkMelee();
    events |= checkProjectiles();
    updateProjectiles(dt);
    if (state.phase === 'fight' && (f1.state.hp <= 0 || f2.state.hp <= 0)) {
      const winner = f1.state.hp > 0 ? f1 : f2.state.hp > 0 ? f2 : null;
      events |= endRound(winner);
    } else if (state.phase === 'fight' && state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.timeUp = true;
      const winner = f1.state.hp === f2.state.hp ? null : f1.state.hp > f2.state.hp ? f1 : f2;
      events |= endRound(winner);
    }
    return events;
  }

  reset();
  return { state, reset, step, autopilot, startRound, cpu2, difficulty };
}
