// Keyboard and mouse input for two players on one keyboard, plus the mouse
// for menus. Held keys are read every frame; one-shot presses (start, pause,
// rematch) are queued as flags and taken once, so a press between two frames
// is never lost and never counted twice. Clicks are reported as logical
// coordinates in the 1280x720 field, so menus work at any window size.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_REMATCH = 4;

const P1_LEFT = new Set(['KeyA']);
const P1_RIGHT = new Set(['KeyD']);
const P1_JUMP = new Set(['KeyW']);
const P1_CROUCH = new Set(['KeyS']);
const P1_JAB = new Set(['KeyF']);
const P1_HEAVY = new Set(['KeyG']);
const P1_SWEEP = new Set(['KeyH']);
const P1_SPECIAL = new Set(['KeyT']);
const P1_UPPER = new Set(['KeyR']);

const P2_LEFT = new Set(['ArrowLeft']);
const P2_RIGHT = new Set(['ArrowRight']);
const P2_JUMP = new Set(['ArrowUp']);
const P2_CROUCH = new Set(['ArrowDown']);
const P2_JAB = new Set(['Numpad1', 'Comma']);
const P2_HEAVY = new Set(['Numpad2', 'Period']);
const P2_SWEEP = new Set(['Numpad3', 'Slash']);
const P2_SPECIAL = new Set(['Numpad0', 'KeyM']);
const P2_UPPER = new Set(['Numpad5', 'KeyN']);

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const REMATCH = new Set(['KeyR']);

/** A per-player snapshot of held keys, rebuilt from the live key set each frame. */
function emptyPad() {
  return { left: false, right: false, jump: false, crouch: false, jab: false, heavy: false, sweep: false, special: false, upper: false };
}

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let clicks = [];
  let lastClick = null;

  function codeOf(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    const code = codeOf(event);
    if (CONFIRM.has(code) || PAUSE.has(code) || REMATCH.has(code) || P1_LEFT.has(code) || P1_RIGHT.has(code) || P1_JUMP.has(code) || P1_CROUCH.has(code) || P2_LEFT.has(code) || P2_RIGHT.has(code) || P2_JUMP.has(code) || P2_CROUCH.has(code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(code);
    if (CONFIRM.has(code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(code)) actions |= ACTION_PAUSE;
    else if (REMATCH.has(code)) actions |= ACTION_REMATCH;
  });
  window.addEventListener('keyup', (event) => {
    held.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    held.clear();
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    const point = { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
    clicks.push(point);
    lastClick = point;
    actions |= ACTION_CONFIRM;
  });

  function pad(left, right, jump, crouch, jab, heavy, sweep, special, upper) {
    const p = emptyPad();
    for (const code of held) {
      if (left.has(code)) p.left = true;
      if (right.has(code)) p.right = true;
      if (jump.has(code)) p.jump = true;
      if (crouch.has(code)) p.crouch = true;
      if (jab.has(code)) p.jab = true;
      if (heavy.has(code)) p.heavy = true;
      if (sweep.has(code)) p.sweep = true;
      if (special.has(code)) p.special = true;
      if (upper.has(code)) p.upper = true;
    }
    return p;
  }

  return {
    player1() {
      return pad(P1_LEFT, P1_RIGHT, P1_JUMP, P1_CROUCH, P1_JAB, P1_HEAVY, P1_SWEEP, P1_SPECIAL, P1_UPPER);
    },
    player2() {
      return pad(P2_LEFT, P2_RIGHT, P2_JUMP, P2_CROUCH, P2_JAB, P2_HEAVY, P2_SWEEP, P2_SPECIAL, P2_UPPER);
    },
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Click points since the last call, in field coordinates. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    lastClick() {
      return lastClick;
    },
  };
}
