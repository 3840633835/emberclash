// Drawing only: the match state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Fighters are drawn from their own state —
// pose, move and frame — so a screenshot of a jab landing is the real game,
// not a posed picture.
import { FIELD, FONT, MATCH, MOVES, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_SELECT = 'select';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight = 700) {
    const key = `${weight}:${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function limb(x1, y1, x2, y2, width, color) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  // ---- the stage: a lantern bridge at dusk, drawn fresh every frame ----
  function drawStage(time) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Moon and its glow.
    const moonGlow = context.createRadialGradient(1060, 120, 10, 1060, 120, 150);
    moonGlow.addColorStop(0, 'rgba(255,233,184,0.85)');
    moonGlow.addColorStop(1, 'rgba(255,233,184,0)');
    context.fillStyle = moonGlow;
    context.fillRect(880, -30, 360, 300);
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(1060, 120, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(214,164,90,0.5)';
    context.beginPath();
    context.arc(1046, 110, 10, 0, Math.PI * 2);
    context.arc(1072, 132, 7, 0, Math.PI * 2);
    context.fill();
    // Distant pagoda and rooftops.
    context.fillStyle = PALETTE.far;
    context.fillRect(60, 430, 220, 190);
    context.beginPath();
    context.moveTo(40, 430);
    context.lineTo(300, 430);
    context.lineTo(170, 380);
    context.closePath();
    context.fill();
    context.fillRect(120, 330, 100, 60);
    context.beginPath();
    context.moveTo(100, 330);
    context.lineTo(240, 330);
    context.lineTo(170, 295);
    context.closePath();
    context.fill();
    context.fillRect(1010, 470, 180, 150);
    context.beginPath();
    context.moveTo(995, 470);
    context.lineTo(1205, 470);
    context.lineTo(1100, 425);
    context.closePath();
    context.fill();
    // Bridge deck and ropes.
    context.fillStyle = PALETTE.bridgeDark;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    context.fillStyle = PALETTE.plank;
    for (let i = 0; i < 16; i += 1) {
      const x = i * 80;
      context.fillRect(x + 3, FIELD.groundY, 74, 14);
      context.fillStyle = i % 2 ? '#7a4e2c' : PALETTE.plank;
      context.fillRect(x + 3, FIELD.groundY + 14, 74, 4);
      context.fillStyle = PALETTE.plank;
    }
    context.strokeStyle = PALETTE.rope;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(0, FIELD.groundY - 78);
    context.quadraticCurveTo(640, FIELD.groundY - 30, 1280, FIELD.groundY - 78);
    context.stroke();
    context.beginPath();
    context.moveTo(0, FIELD.groundY - 40);
    context.quadraticCurveTo(640, FIELD.groundY - 4, 1280, FIELD.groundY - 40);
    context.stroke();
    // Hanging lanterns, swaying gently.
    for (let i = 0; i < 6; i += 1) {
      const lx = 110 + i * 210;
      const sway = Math.sin(time * 0.9 + i * 1.7) * 7;
      const ly = 150 + (i % 2) * 26;
      context.strokeStyle = PALETTE.rope;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(lx, 0);
      context.lineTo(lx + sway, ly);
      context.stroke();
      const glow = context.createRadialGradient(lx + sway, ly + 26, 4, lx + sway, ly + 26, 62);
      glow.addColorStop(0, 'rgba(255,179,71,0.55)');
      glow.addColorStop(1, 'rgba(255,179,71,0)');
      context.fillStyle = glow;
      context.fillRect(lx + sway - 62, ly - 36, 124, 124);
      context.fillStyle = PALETTE.lantern;
      context.beginPath();
      context.ellipse(lx + sway, ly + 26, 17, 24, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.lanternGlow;
      context.beginPath();
      context.ellipse(lx + sway, ly + 26, 10, 17, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffd23f';
      context.fillRect(lx + sway - 2, ly + 2, 4, 48);
    }
    // Drifting embers.
    for (let i = 0; i < 26; i += 1) {
      const ex = ((i * 173.3 + time * (12 + (i % 5) * 6)) % 1320) - 20;
      const ey = 80 + ((i * 97.7) % 480) + Math.sin(time * 1.3 + i) * 14 - ((time * 8 + i * 40) % 120) * 0.4;
      context.fillStyle = i % 3 ? 'rgba(255,179,71,0.75)' : 'rgba(255,90,60,0.8)';
      context.beginPath();
      context.arc(ex, ey, i % 4 === 0 ? 3 : 2, 0, Math.PI * 2);
      context.fill();
    }
  }

  // ---- one fighter, drawn from its state ----
  function drawFighter(f, time) {
    const d = f.def;
    const dir = f.facing;
    const x = f.x;
    const feet = f.y;
    const bob = f.pose === 'idle' ? Math.sin(time * 3 + x) * 2.5 : 0;
    const h = d.bodyHeight;
    const crouch = f.crouching || f.pose === 'crouch';
    const squash = crouch ? 0.68 : 1;
    const hipY = feet - 58 * squash + bob * 0.4;
    const shoulderY = feet - (crouch ? 84 : 118) * squash + bob;
    const headY = shoulderY - 26;
    // Ground shadow.
    context.fillStyle = 'rgba(0,0,0,0.35)';
    context.beginPath();
    context.ellipse(x, feet + 8, 46, 8, 0, 0, Math.PI * 2);
    context.fill();
    // Tail (Ash) / scarf (Wren) behind the body.
    if (d.trait === 'fox') {
      const wag = Math.sin(time * 2.4 + x * 0.05) * 8;
      context.strokeStyle = d.light;
      context.lineWidth = 16;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(x - dir * 16, hipY + 6);
      context.quadraticCurveTo(x - dir * 52, hipY + 2 + wag, x - dir * 66, hipY - 26 + wag);
      context.stroke();
      context.strokeStyle = '#fff6e8';
      context.lineWidth = 8;
      context.beginPath();
      context.moveTo(x - dir * 58, hipY - 14 + wag);
      context.lineTo(x - dir * 66, hipY - 26 + wag);
      context.stroke();
    } else {
      const flutter = Math.sin(time * 3.1 + x * 0.05) * 6;
      context.strokeStyle = d.light;
      context.lineWidth = 12;
      context.beginPath();
      context.moveTo(x - dir * 10, shoulderY + 8);
      context.quadraticCurveTo(x - dir * 46, shoulderY + 22 + flutter, x - dir * 62, shoulderY + 44 + flutter);
      context.stroke();
    }
    // Legs.
    const stepping = f.pose === 'walk' ? Math.sin(f.walkCycle * 6) * 14 : 0;
    const legSpread = f.pose === 'jump' ? 10 : 16;
    if (f.pose === 'ko' || f.pose === 'down') {
      // Lying flat: body along the ground.
      drawDownBody(f, x, feet, dir);
      return;
    }
    limb(x - 8, hipY, x - legSpread - stepping, feet, 13, d.dark);
    limb(x + 8, hipY, x + legSpread + stepping, feet, 13, d.dark);
    limb(x - legSpread - stepping, feet - 8, x - legSpread - stepping - 4, feet, 11, '#241a12');
    limb(x + legSpread + stepping, feet - 8, x + legSpread + stepping + 4, feet, 11, '#241a12');
    // Torso: gi top with belt.
    context.fillStyle = d.main;
    context.beginPath();
    context.moveTo(x - 24, shoulderY);
    context.lineTo(x + 24, shoulderY);
    context.lineTo(x + 18, hipY + 4);
    context.lineTo(x - 18, hipY + 4);
    context.closePath();
    context.fill();
    context.fillStyle = d.accent;
    context.fillRect(x - 19, hipY - 2, 38, 7);
    // Head.
    context.fillStyle = d.skin;
    context.beginPath();
    context.arc(x + dir * 3, headY, 17, 0, Math.PI * 2);
    context.fill();
    // Headband / crest.
    if (d.trait === 'fox') {
      context.fillStyle = d.main;
      context.beginPath();
      context.moveTo(x - 12 + dir * 3, headY - 10);
      context.lineTo(x - 4 + dir * 3, headY - 32);
      context.lineTo(x + 4 + dir * 3, headY - 12);
      context.closePath();
      context.moveTo(x + 6 + dir * 3, headY - 10);
      context.lineTo(x + 14 + dir * 3, headY - 30);
      context.lineTo(x + 18 + dir * 3, headY - 8);
      context.closePath();
      context.fill();
      context.fillStyle = d.accent;
      context.fillRect(x - 15 + dir * 3, headY - 12, 34, 5);
    } else {
      context.strokeStyle = d.light;
      context.lineWidth = 5;
      context.beginPath();
      context.moveTo(x - 14 + dir * 3, headY - 6);
      context.quadraticCurveTo(x - 30, headY - 26, x - dir * 26, headY - 34);
      context.stroke();
      context.fillStyle = d.dark;
      context.fillRect(x - 15 + dir * 3, headY - 12, 34, 5);
    }
    // Eye: determined, facing the foe.
    context.fillStyle = '#14101f';
    context.beginPath();
    context.arc(x + dir * 11, headY - 2, 3.2, 0, Math.PI * 2);
    context.fill();
    // Arms: pose decides the front arm.
    const arm = armPose(f, dir, shoulderY);
    // Rear arm: guard.
    limb(x - dir * 4, shoulderY + 8, x + dir * 12, shoulderY + 30, 11, d.dark);
    // Front arm.
    limb(arm.x1, arm.y1, arm.x2, arm.y2, 12, d.main);
    context.fillStyle = d.skin;
    context.beginPath();
    context.arc(arm.x2, arm.y2, 8, 0, Math.PI * 2);
    context.fill();
    // Hit flash: a white overlay while in hitstun.
    if (f.pose === 'hit' && f.poseFrame % 4 < 2) {
      context.fillStyle = 'rgba(255,255,255,0.35)';
      context.beginPath();
      context.arc(x + dir * 3, headY, 17, 0, Math.PI * 2);
      context.fill();
      context.fillRect(x - 24, shoulderY, 48, hipY - shoulderY + 4);
    }
    // Block shimmer.
    if (f.pose === 'block' || f.blocking) {
      context.strokeStyle = 'rgba(127,212,255,0.85)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(x + dir * 26, shoulderY + 22, 34, -1.2, 1.2);
      context.stroke();
    }
  }

  function drawDownBody(f, x, feet, dir) {
    const d = f.def;
    context.fillStyle = d.main;
    roundRect(x - 66, feet - 34, 132, 30, 12);
    context.fill();
    context.fillStyle = d.skin;
    context.beginPath();
    context.arc(x + dir * 66, feet - 22, 15, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#14101f';
    context.fillRect(x + dir * 58, feet - 30, 12, 3);
    context.fillStyle = d.accent;
    context.fillRect(x - 20, feet - 34, 40, 6);
    // Dizzy stars.
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      context.fillStyle = '#ffd23f';
      context.beginPath();
      context.arc(x + dir * 66 + Math.cos(a) * 24, feet - 52 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** Where the front arm goes, from the fighter's pose and move frame. */
  function armPose(f, dir, shoulderY) {
    const x = f.x;
    const guard = { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * 30, y2: shoulderY + 26 };
    if (f.move === null) {
      if (f.pose === 'crouch') return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * 34, y2: shoulderY + 44 };
      if (f.pose === 'jump') return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * 26, y2: shoulderY - 12 };
      if (f.pose === 'hit') return { x1: x + dir * 6, y1: shoulderY + 6, x2: x - dir * 22, y2: shoulderY + 10 };
      return guard;
    }
    const move = MOVES[f.move];
    const frame = f.moveFrame;
    const active = frame >= move.startup && frame < move.startup + move.active;
    const windup = frame < move.startup ? frame / Math.max(1, move.startup) : 1;
    if (f.move === 'jab') {
      const ext = active ? 58 : 30 + windup * 10;
      return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * ext, y2: shoulderY + 8 };
    }
    if (f.move === 'heavy') {
      const ext = active ? 78 : 30 + windup * 16;
      return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * ext, y2: shoulderY + 2 };
    }
    if (f.move === 'uppercut') {
      const ext = active ? -34 : 10 + windup * 8;
      return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * 44, y2: shoulderY + ext };
    }
    if (f.move === 'sweep') {
      return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * 20, y2: shoulderY + 46 };
    }
    if (f.move === 'fireball' || f.move === 'super') {
      const ext = active ? 52 : 24 + windup * 14;
      return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * ext, y2: shoulderY + 4 };
    }
    if (f.move === 'airKick') {
      return { x1: x + dir * 6, y1: shoulderY + 6, x2: x + dir * 30, y2: shoulderY + 30 };
    }
    return guard;
  }

  function drawProjectile(p) {
    const glow = context.createRadialGradient(p.x, p.y, 2, p.x, p.y, 40);
    glow.addColorStop(0, 'rgba(255,255,255,0.9)');
    glow.addColorStop(0.4, p.color);
    glow.addColorStop(1, 'rgba(255,122,60,0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(p.x, p.y, 40, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#fff6e8';
    context.beginPath();
    context.arc(p.x, p.y, 10, 0, Math.PI * 2);
    context.fill();
  }

  function drawImpactBurst(state) {
    if (state.hitstop <= 0 || !state.lastHit) return;
    const { x, y } = state.lastHit;
    context.fillStyle = '#fff6e8';
    context.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const r = i % 2 ? 12 : 30;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
    context.fillStyle = '#ffd23f';
    context.beginPath();
    context.arc(x, y, 9, 0, Math.PI * 2);
    context.fill();
  }

  function drawParticles(particles) {
    for (const p of particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      context.globalAlpha = alpha;
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawFloats(floats) {
    for (const fl of floats) {
      const alpha = clamp(fl.life / fl.maxLife, 0, 1);
      context.globalAlpha = alpha;
      text(fl.text, fl.x, fl.y, fl.text.includes('HITS') ? 26 : 30, fl.color, 'center', 800);
    }
    context.globalAlpha = 1;
  }

  // ---- the HUD: health, timer, pips, meters, names ----
  function drawHud(state) {
    const a = state.fighters[0];
    const b = state.fighters[1];
    // Health bars.
    healthBar(40, 26, 480, 26, a.hp, false, a.def.main);
    healthBar(760, 26, 480, 26, b.hp, true, b.def.main);
    // Timer.
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.arc(640, 40, 34, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    text(String(Math.ceil(state.timeLeft)), 640, 52, 30, PALETTE.text, 'center', 800);
    // Names and round pips.
    text(a.def.name, 40, 78, 20, PALETTE.text, 'left', 800);
    text(b.def.name, 1240, 78, 20, PALETTE.text, 'right', 800);
    text(a.def.title, 40, 100, 13, PALETTE.muted, 'left', 400);
    text(b.def.title, 1240, 100, 13, PALETTE.muted, 'right', 400);
    pips(40, 108, a.roundsWon);
    pips(1240, 108, b.roundsWon, true);
    // Meters, bottom corners.
    meterBar(40, 668, 300, 14, a.meter, a.def.main);
    meterBar(940, 668, 300, 14, b.meter, b.def.main);
    text('METER', 40, 660, 12, PALETTE.muted, 'left', 700);
    text('METER', 1240, 660, 12, PALETTE.muted, 'right', 700);
    if (a.meter >= MATCH.maxMeter) text('SUPER READY — press T', 350, 690, 14, PALETTE.meterFull, 'left', 800);
    if (b.meter >= MATCH.maxMeter) text('SUPER READY — press M', 930, 690, 14, PALETTE.meterFull, 'right', 800);
    // Combo counters.
    if (a.combo >= 2) {
      text(`${a.combo} HITS`, 60, 170, 30, PALETTE.gold, 'left', 800);
    }
    if (b.combo >= 2) {
      text(`${b.combo} HITS`, 1220, 170, 30, PALETTE.gold, 'right', 800);
    }
  }

  function healthBar(x, y, w, h, hp, flip, color) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(x - 3, y - 3, w + 6, h + 6, 6);
    context.fill();
    const frac = clamp(hp / MATCH.maxHealth, 0, 1);
    const fillColor = frac > 0.55 ? PALETTE.healthFull : frac > 0.25 ? PALETTE.healthMid : PALETTE.healthLow;
    context.fillStyle = fillColor;
    if (flip) {
      roundRect(x + w * (1 - frac), y, w * frac, h, 4);
    } else {
      roundRect(x, y, w * frac, h, 4);
    }
    context.fill();
    // Ticks every 25 health.
    context.fillStyle = 'rgba(0,0,0,0.4)';
    for (let i = 1; i < 4; i += 1) context.fillRect(x + (w * i) / 4 - 1, y, 2, h);
    void color;
  }

  function meterBar(x, y, w, h, meter, color) {
    context.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(x - 2, y - 2, w + 4, h + 4, 5);
    context.fill();
    const frac = clamp(meter / MATCH.maxMeter, 0, 1);
    context.fillStyle = frac >= 1 ? PALETTE.meterFull : PALETTE.meter;
    roundRect(x, y, w * frac, h, 3);
    context.fill();
    void color;
  }

  function pips(x, y, won, right = false) {
    for (let i = 0; i < MATCH.roundsToWin; i += 1) {
      const px = right ? x - i * 26 : x + i * 26;
      context.fillStyle = i < won ? PALETTE.gold : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(px - (right ? 8 : -8), y, 8, 0, Math.PI * 2);
      context.fill();
    }
  }

  function announcementBanner(state, time) {
    const label = state.announcement;
    if (!label) return;
    const big = label === 'FIGHT!' || label === 'K.O.!' || label === 'TIME UP';
    const pop = 1 + Math.sin(Math.min(1, time * 4)) * 0.04;
    context.save();
    context.translate(640, 300);
    context.scale(pop, pop);
    context.fillStyle = 'rgba(20,10,30,0.55)';
    const w = label.length * (big ? 34 : 22) + 80;
    roundRect(-w / 2, -58, w, 116, 14);
    context.fill();
    text(label, 0, big ? 26 : 16, big ? 64 : 40, label === 'K.O.!' ? PALETTE.ko : PALETTE.gold, 'center', 900);
    context.restore();
    if (state.phase === 'roundEnd' || state.phase === 'matchEnd') {
      const sub = state.phase === 'matchEnd'
        ? 'Press R or click REMATCH to fight again'
        : 'Next round starts soon — first to 2 rounds takes the match';
      text(sub, 640, 380, 18, PALETTE.muted, 'center', 400);
    }
  }

  function drawPanel(title, lines, prompt) {
    const w = 640;
    const h = 150 + lines.length * 32;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2;
    context.fillStyle = 'rgba(20,12,32,0.92)';
    roundRect(x, y, w, h, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 64, 44, PALETTE.text, 'center', 900);
    for (let i = 0; i < lines.length; i += 1) text(lines[i], FIELD.width / 2, y + 112 + i * 32, 19, PALETTE.muted, 'center', 400);
    text(prompt, FIELD.width / 2, y + h - 26, 20, PALETTE.gold, 'center', 700);
  }

  // ---- screens ----
  function drawTitle(state, ui, time) {
    drawStage(time);
    for (const f of state.fighters) drawFighter(f, time);
    context.fillStyle = 'rgba(20,10,30,0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('EMBERCLASH', 640, 168, 92, PALETTE.gold, 'center', 900);
    text('LANTERN BRIDGE DUEL', 640, 208, 26, PALETTE.text, 'center', 700);
    text('Two fighters. One bridge. First to 2 rounds.', 640, 248, 20, PALETTE.muted, 'center', 400);
    const pulse = 0.65 + Math.sin(time * 3) * 0.35;
    context.globalAlpha = pulse;
    text('Press SPACE or click to start', 640, 672, 26, PALETTE.text, 'center', 800);
    context.globalAlpha = 1;
    text('P1: A/D move · W jump · S crouch · F jab · G heavy · H sweep · R uppercut · T special   —   P2: Arrows · , jab · . heavy · / sweep · N uppercut · M special', 640, 700, 15, PALETTE.muted, 'center', 400);
    if (ui.record) text(ui.record, 640, 300, 15, PALETTE.muted, 'center', 400);
  }

  function drawSelect(state, ui, time) {
    drawStage(time);
    for (const f of state.fighters) drawFighter(f, time);
    context.fillStyle = 'rgba(20,10,30,0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    text('CHOOSE YOUR FIGHTER', 640, 90, 44, PALETTE.text, 'center', 900);
    card(180, 150, 380, 380, state.fighters[0], ui.p1Choice === 'ash', 'P1 — press 1 or click');
    card(720, 150, 380, 380, state.fighters[1], ui.p1Choice === 'wren', 'P1 — press 2 or click');
    text('P2 is the other fighter. Toggle CPU below, or hand Player 2 the arrows.', 640, 566, 17, PALETTE.muted, 'center', 400);
    const cpuLabel = ui.cpu2 ? 'P2: CPU — ON (click to play 2 humans)' : 'P2: CPU — OFF (click for CPU opponent)';
    text(cpuLabel, 640, 604, 19, ui.cpu2 ? PALETTE.meterFull : PALETTE.text, 'center', 700);
    text(`CPU skill: ${ui.difficulty.toUpperCase()} (click to change)`, 640, 634, 17, PALETTE.muted, 'center', 400);
    const pulse = 0.65 + Math.sin(time * 3) * 0.35;
    context.globalAlpha = pulse;
    text('Press ENTER or click FIGHT to begin', 640, 682, 22, PALETTE.gold, 'center', 800);
    context.globalAlpha = 1;
  }

  function card(x, y, w, h, fighter, selected, hint) {
    context.fillStyle = selected ? 'rgba(255,210,63,0.22)' : 'rgba(20,12,32,0.85)';
    roundRect(x, y, w, h, 16);
    context.fill();
    context.strokeStyle = selected ? PALETTE.gold : PALETTE.panelEdge;
    context.lineWidth = selected ? 4 : 2;
    context.stroke();
    const d = fighter.def;
    text(d.name, x + w / 2, y + 56, 44, d.main, 'center', 900);
    text(d.title, x + w / 2, y + 88, 18, PALETTE.muted, 'center', 400);
    // Pose the fighter large inside the card.
    const savedX = fighter.x;
    const savedY = fighter.y;
    fighter.x = x + w / 2;
    fighter.y = y + 280;
    const savedFacing = fighter.facing;
    fighter.facing = 1;
    drawFighter(fighter, 0);
    fighter.x = savedX;
    fighter.y = savedY;
    fighter.facing = savedFacing;
    const lines = d.id === 'ash'
      ? ['Fast jab, quick feet', 'Ember Bolt fireball', 'Super: Nova Rush — a blazing dash']
      : ['Longest reach in the game', 'Storm Orb fireball', 'Super: Heron Dive — overhead slam'];
    // Stat lines under the portrait.
    text(lines[0], x + w / 2, y + 300, 15, PALETTE.text, 'center', 400);
    text(lines[1], x + w / 2, y + 322, 15, PALETTE.text, 'center', 400);
    text(lines[2], x + w / 2, y + 344, 15, PALETTE.text, 'center', 400);
    text(hint, x + w / 2, y + h - 12, 13, PALETTE.muted, 'center', 400);
  }

  /** Paint one frame: stage, fighters, HUD and the screen's panels. */
  function draw(state, screen, ui, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    if (screen === SCREEN_TITLE) {
      drawTitle(state, ui, time);
      return;
    }
    if (screen === SCREEN_SELECT) {
      drawSelect(state, ui, time);
      return;
    }
    drawStage(time);
    for (const f of state.fighters) drawFighter(f, time);
    for (const p of state.projectiles) drawProjectile(p);
    drawParticles(state.particles);
    drawImpactBurst(state);
    drawFloats(state.floats);
    drawHud(state);
    if (state.phase === 'fight' && ui.fightFlash > 0) {
      context.globalAlpha = clamp(ui.fightFlash, 0, 1);
      text('FIGHT!', 640, 320, 72, PALETTE.gold, 'center', 900);
      context.globalAlpha = 1;
    }
    if (state.phase === 'intro' || state.phase === 'ko' || state.phase === 'roundEnd') announcementBanner(state, time);
    if (state.phase === 'fight' && state.announcement === 'FIGHT!' && state.phaseTimer > 0) {
      // The FIGHT! call flashes briefly at the round's start.
    }
    if (screen === SCREEN_PAUSED) {
      context.fillStyle = 'rgba(20,10,30,0.6)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('Paused', ['P1: A/D move · F/G/H attacks · T special', 'P2: Arrows · , . / attacks · M special', ui.muted ? 'Sound: OFF (U to unmute)' : 'Sound: ON (U to mute)'], 'Press P to resume');
    }
    if (screen === SCREEN_OVER) {
      context.fillStyle = 'rgba(20,10,30,0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      const w = state.winner;
      const lines = [
        `${w ? w.def.name : 'Nobody'} takes the match ${state.fighters[0].roundsWon} – ${state.fighters[1].roundsWon}`,
        'Rounds are first to 2 · 60 seconds · best of three',
      ];
      drawPanel(`${w ? w.def.name : 'DRAW'} WINS!`, lines, 'Press R or click to fight again');
    }
    if (state.flash > 0) {
      context.fillStyle = `rgba(255,240,180,${clamp(state.flash * 2, 0, 0.55)})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
