// Emberclash — every tuning number, colour and move in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620, wallLeft: 36, wallRight: 1244 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const MATCH = {
  roundsToWin: 2,
  roundTime: 60,
  introSeconds: 1.6,
  koSlowmoSeconds: 1.4,
  roundEndSeconds: 2.2,
  maxHealth: 100,
  maxMeter: 100,
  chipDamage: 1,
  meterOnHit: 9,
  meterOnBlock: 4,
  meterOnHurt: 6,
  fireballCost: 25,
  superCost: 100,
};

/**
 * One move: startup/active/recovery in frames (60 fps), damage, reach in px,
 * height band the defender must match, knockback, hitstun/blockstun in frames,
 * and how far the attacker lunges when it starts.
 * height: 'mid' is blocked standing or crouching, 'low' only crouch-blocked,
 * 'high' only standing-blocked, 'overhead' beats crouch block.
 */
export const MOVES = {
  jab:       { startup: 5,  active: 3, recovery: 9,  damage: 6,  reach: 78,  height: 'mid',      knockback: 60,  hitstun: 13, blockstun: 9,  lunge: 26,  meter: 9 },
  heavy:     { startup: 11, active: 4, recovery: 16, damage: 11, reach: 102, height: 'mid',      knockback: 170, hitstun: 19, blockstun: 13, lunge: 34,  meter: 12 },
  sweep:     { startup: 13, active: 4, recovery: 20, damage: 8,  reach: 96,  height: 'low',      knockback: 120, hitstun: 24, blockstun: 13, lunge: 30,  meter: 11, knockdown: true },
  uppercut:  { startup: 9,  active: 5, recovery: 22, damage: 13, reach: 84,  height: 'high',     knockback: 220, hitstun: 22, blockstun: 14, lunge: 10,  meter: 13, launch: true },
  fireball:  { startup: 15, active: 2, recovery: 20, damage: 0,  reach: 0,   height: 'mid',      knockback: 0,   hitstun: 0,  blockstun: 0,  lunge: 0,   meter: 0 },
  super:     { startup: 12, active: 6, recovery: 26, damage: 22, reach: 150, height: 'overhead', knockback: 320, hitstun: 30, blockstun: 18, lunge: 120, meter: 0 },
  airKick:   { startup: 4,  active: 6, recovery: 0,  damage: 9,  reach: 88,  height: 'mid',      knockback: 150, hitstun: 17, blockstun: 11, lunge: 0,   meter: 10 },
};

export const PROJECTILE = { speed: 560, radius: 16, damage: 9, hitstun: 16, blockstun: 12, knockback: 140 };

/** The two fighters: same move list, different bodies, reach, speed and feel. */
export const FIGHTERS = {
  ash: {
    id: 'ash',
    name: 'ASH',
    title: 'the Ember Fox',
    walkSpeed: 430,
    jumpSpeed: 1020,
    gravity: 2600,
    reachBonus: 0,
    damageBonus: 0,
    bodyWidth: 62,
    bodyHeight: 132,
    main: '#e8483f',
    dark: '#8f1d16',
    light: '#ffb347',
    accent: '#ffd23f',
    skin: '#f2b28c',
    trait: 'fox',
  },
  wren: {
    id: 'wren',
    name: 'WREN',
    title: 'the Storm Heron',
    walkSpeed: 370,
    jumpSpeed: 980,
    gravity: 2500,
    reachBonus: 14,
    damageBonus: 1,
    bodyWidth: 58,
    bodyHeight: 148,
    main: '#2fb8a6',
    dark: '#0f5e63',
    light: '#7fe3d0',
    accent: '#4fc3f7',
    skin: '#cfe8e2',
    trait: 'heron',
  },
};

export const PALETTE = {
  backdrop: '#14101f',
  skyTop: '#2b1d4e',
  skyMid: '#7a3b5e',
  skyLow: '#e2703a',
  moon: '#ffe9b8',
  far: '#3a2350',
  bridge: '#4a2c1e',
  bridgeDark: '#33200f',
  plank: '#6b4226',
  rope: '#c9a86a',
  lantern: '#ff5a3c',
  lanternGlow: '#ffb347',
  ground: '#241a12',
  text: '#fff6e8',
  muted: '#cbb8a3',
  gold: '#ffd23f',
  panel: '#1d1428',
  panelEdge: '#4a2c5e',
  p1: '#e8483f',
  p2: '#2fb8a6',
  healthFull: '#7ee081',
  healthMid: '#ffd23f',
  healthLow: '#ff5a3c',
  meter: '#4fc3f7',
  meterFull: '#ffd23f',
  spark: '#ffe066',
  ko: '#ff3b30',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match record is kept between visits (this browser only). */
export const RECORD_KEY = 'emberclash.record';
