// One fighter: the state machine, its moves and its boxes. No drawing and no
// opponent in here — the world owns positions, facing, collisions and damage,
// and asks this module what the fighter is doing and what it can be hit by.
import { FIELD, MATCH, MOVES } from './config.js';

export const POSE_IDLE = 'idle';
export const POSE_WALK = 'walk';
export const POSE_CROUCH = 'crouch';
export const POSE_JUMP = 'jump';
export const POSE_ATTACK = 'attack';
export const POSE_HIT = 'hit';
export const POSE_BLOCK = 'block';
export const POSE_DOWN = 'down';
export const POSE_KO = 'ko';
export const POSE_WIN = 'win';

const FRAMES = 60;

export function createFighter(def, startX) {
  const f = {
    def,
    x: startX,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing: 1,
    hp: MATCH.maxHealth,
    meter: 0,
    roundsWon: 0,
    pose: POSE_IDLE,
    poseFrame: 0,
    move: null,
    moveFrame: 0,
    moveHasHit: false,
    stun: 0,
    stunKind: null,
    downTimer: 0,
    ko: false,
    win: false,
    blocking: false,
    crouching: false,
    onGround: true,
    airAttackDone: false,
    combo: 0,
    comboTimer: 0,
    walkCycle: 0,
  };

  function resetRound(x, facing) {
    f.x = x;
    f.y = FIELD.groundY;
    f.vx = 0;
    f.vy = 0;
    f.facing = facing;
    f.hp = MATCH.maxHealth;
    f.meter = 0;
    f.pose = POSE_IDLE;
    f.poseFrame = 0;
    f.move = null;
    f.moveFrame = 0;
    f.moveHasHit = false;
    f.stun = 0;
    f.stunKind = null;
    f.downTimer = 0;
    f.ko = false;
    f.win = false;
    f.blocking = false;
    f.crouching = false;
    f.onGround = true;
    f.airAttackDone = false;
    f.combo = 0;
    f.comboTimer = 0;
  }

  /** True while the fighter can start a move or move around. */
  function canAct() {
    return !f.ko && f.stun <= 0 && f.downTimer <= 0 && f.move === null;
  }

  /** Start a move by name; returns false when it cannot start (busy, no meter, airborne rules). */
  function startMove(name) {
    if (!canAct()) return false;
    if (name === 'fireball' && f.meter < MATCH.fireballCost) return false;
    if (name === 'super' && f.meter < MATCH.superCost) return false;
    if (name === 'airKick') {
      if (f.onGround || f.airAttackDone) return false;
      f.airAttackDone = true;
    } else if (!f.onGround) {
      return false;
    }
    if (name === 'fireball') f.meter -= MATCH.fireballCost;
    if (name === 'super') f.meter -= MATCH.superCost;
    f.move = name;
    f.moveFrame = 0;
    f.moveHasHit = false;
    f.pose = POSE_ATTACK;
    f.poseFrame = 0;
    const move = MOVES[name];
    if (move.lunge) f.vx = f.facing * move.lunge * 4;
    return true;
  }

  /** The attack's reach box while it is in its active frames, else null. */
  function attackBox() {
    if (f.move === null) return null;
    const move = MOVES[f.move];
    const frame = f.moveFrame;
    if (frame < move.startup || frame >= move.startup + move.active) return null;
    const reach = move.reach + f.def.reachBonus;
    const front = f.facing === 1 ? f.x + f.def.bodyWidth / 2 : f.x - f.def.bodyWidth / 2 - reach;
    const height = f.move === 'sweep' ? 46 : f.move === 'uppercut' ? 150 : 64;
    const top = f.move === 'uppercut' ? f.y - f.def.bodyHeight - 30 : f.y - 96;
    return { x: front, y: top, w: reach, h: height, move: f.move, def: move };
  }

  /** The body box an attack must overlap to land. */
  function hurtBox() {
    const h = f.crouching ? f.def.bodyHeight * 0.68 : f.def.bodyHeight;
    return { x: f.x - f.def.bodyWidth / 2, y: f.y - h, w: f.def.bodyWidth, h };
  }

  /** True when holding away from the opponent while standing or crouching. */
  function isBlocking(awayHeld) {
    return canAct() && awayHeld && f.onGround;
  }

  /** Put the fighter into hitstun / blockstun / knockdown after a hit lands. */
  function takeHit(move, blocked, knockdown, launch, damage) {
    if (blocked) {
      f.hp = Math.max(1, f.hp - MATCH.chipDamage);
      f.stun = move.blockstun;
      f.stunKind = 'block';
      f.pose = POSE_BLOCK;
      f.poseFrame = 0;
      f.move = null;
      f.moveFrame = 0;
    } else {
      f.hp = Math.max(0, f.hp - damage);
      f.stun = move.hitstun;
      f.stunKind = 'hit';
      f.pose = POSE_HIT;
      f.poseFrame = 0;
      f.move = null;
      f.moveFrame = 0;
      if (knockdown || launch) {
        f.downTimer = knockdown ? 42 : 0;
        if (launch) {
          f.vy = -620;
          f.onGround = false;
        }
      }
      if (f.hp <= 0) {
        f.ko = true;
        f.pose = POSE_KO;
        f.poseFrame = 0;
        f.stun = 0;
        f.downTimer = 0;
      }
    }
  }

  function addMeter(amount) {
    f.meter = Math.min(MATCH.maxMeter, f.meter + amount);
  }

  /** Advance timers, gravity and the current move; called once per fixed step. */
  function update(dt) {
    f.poseFrame += 1;
    if (f.comboTimer > 0) {
      f.comboTimer -= 1;
      if (f.comboTimer === 0) f.combo = 0;
    }
    if (f.stun > 0) {
      f.stun -= 1;
      if (f.stun === 0 && !f.ko) {
        f.pose = f.downTimer > 0 ? POSE_DOWN : POSE_IDLE;
        f.poseFrame = 0;
      }
    }
    if (f.downTimer > 0) {
      f.downTimer -= 1;
      if (f.downTimer === 0 && !f.ko) {
        f.pose = POSE_IDLE;
        f.poseFrame = 0;
      }
    }
    if (f.move !== null) {
      f.moveFrame += 1;
      const move = MOVES[f.move];
      const total = move.startup + move.active + move.recovery;
      if (f.moveFrame >= total) {
        f.move = null;
        f.moveFrame = 0;
        if (!f.ko && f.stun <= 0 && f.downTimer <= 0) {
          f.pose = f.onGround ? POSE_IDLE : POSE_JUMP;
          f.poseFrame = 0;
        }
      }
    }
    if (!f.onGround) {
      f.vy += f.def.gravity * dt;
      f.y += f.vy * dt;
      if (f.y >= FIELD.groundY) {
        f.y = FIELD.groundY;
        f.vy = 0;
        f.onGround = true;
        f.airAttackDone = false;
        if (f.move === 'airKick') {
          f.move = null;
          f.moveFrame = 0;
        }
        if (!f.ko && f.stun <= 0 && f.downTimer <= 0 && f.move === null) {
          f.pose = POSE_IDLE;
          f.poseFrame = 0;
        }
      }
    }
    // Friction: a lunge decays, a walk stops when the key lifts (world sets vx).
    f.vx *= 0.86;
    if (Math.abs(f.vx) < 4) f.vx = 0;
    f.x += f.vx * dt;
    f.x = Math.max(FIELD.wallLeft + f.def.bodyWidth / 2, Math.min(FIELD.wallRight - f.def.bodyWidth / 2, f.x));
    if (f.pose === POSE_WALK) f.walkCycle += Math.abs(f.vx) * dt;
  }

  return { state: f, resetRound, canAct, startMove, attackBox, hurtBox, isBlocking, takeHit, addMeter, update };
}

export { FRAMES };
