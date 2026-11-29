// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens: title,
// character select, fight, paused and match over. Mouse clicks drive the
// menus; the keyboard drives the fight.
//
// ?seed=N fixes the match. ?shot=title|fight|special|ko (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { RECORD_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_REMATCH, createInput } from './input.js';
import { createMatch, EVENT_BLOCK, EVENT_FIREBALL, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_MATCH_END, EVENT_ROUND_END, EVENT_ROUND_START, EVENT_SUPER } from './world.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_OVER, SCREEN_PAUSED, SCREEN_SELECT, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const match = createMatch(createRandom(seed), { p1Id: 'ash', p2Id: 'wren', cpu2: true, difficulty: 'normal' });
const renderer = createRenderer(canvas);

const ui = {
  p1Choice: 'ash',
  cpu2: true,
  difficulty: 'normal',
  muted: false,
  record: '',
  fightFlash: 0,
};

function readRecord() {
  try {
    const raw = window.localStorage.getItem(RECORD_KEY);
    if (!raw) return '';
    const rec = JSON.parse(raw);
    if (!rec || typeof rec.wins !== 'number') return '';
    return `Match record on this machine: ${rec.wins} wins – ${rec.losses} losses`;
  } catch {
    return '';
  }
}

function saveRecord(won) {
  try {
    const raw = window.localStorage.getItem(RECORD_KEY);
    const rec = raw ? JSON.parse(raw) : { wins: 0, losses: 0 };
    if (won) rec.wins += 1;
    else rec.losses += 1;
    window.localStorage.setItem(RECORD_KEY, JSON.stringify(rec));
    ui.record = readRecord();
  } catch {
    // Storage can be off (private windows): the record then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, match);
  const screen = staged.screen;
  let painted = 0;
  function paint() {
    renderer.draw(match.state, screen, { ...ui, record: readRecord() }, 1.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;
  let savedResult = false;
  ui.record = readRecord();

  function announce(message) {
    status.textContent = message;
  }

  function startFight() {
    const p1 = ui.p1Choice;
    const p2 = p1 === 'ash' ? 'wren' : 'ash';
    // Rebuild the match with the chosen fighters and CPU setting.
    const fresh = createMatch(createRandom(Math.floor(Math.random() * 4294967296)), { p1Id: p1, p2Id: p2, cpu2: ui.cpu2, difficulty: ui.difficulty });
    match.state = fresh.state;
    match.step = fresh.step;
    match.autopilot = fresh.autopilot;
    match.reset = fresh.reset;
    match.startRound = fresh.startRound;
    match.cpu2 = fresh.cpu2;
    match.difficulty = fresh.difficulty;
    savedResult = false;
    screen = SCREEN_FIGHT;
    audio.unlock();
    audio.startMusic();
    announce(`${p1 === 'ash' ? 'Ash' : 'Wren'} versus ${p2 === 'ash' ? 'Ash' : 'Wren'}. Round 1. Fight!`);
  }

  function handleEvents(events) {
    if (events & EVENT_HIT) audio.punch(true);
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_FIREBALL) audio.whoosh();
    if (events & EVENT_SUPER) audio.super();
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_KO) audio.ko();
    if (events & EVENT_ROUND_START) {
      audio.round();
      ui.fightFlash = 0.9;
    }
    if (events & EVENT_ROUND_END) audio.bell();
    if (events & EVENT_MATCH_END) {
      audio.bell();
      screen = SCREEN_OVER;
      if (!savedResult) {
        savedResult = true;
        saveRecord(match.state.winner === match.state.fighters[0]);
      }
      announce(`${match.state.winner ? match.state.winner.def.name : 'Nobody'} wins the match. Press R to fight again.`);
    }
  }

  function clickIn(clicks, x, y, w, h) {
    return clicks.some((c) => c.x >= x && c.x <= x + w && c.y >= y && c.y <= y + h);
  }

  function handleSelectClicks(clicks) {
    if (clickIn(clicks, 180, 150, 380, 380)) {
      ui.p1Choice = 'ash';
      audio.click();
    } else if (clickIn(clicks, 720, 150, 380, 380)) {
      ui.p1Choice = 'wren';
      audio.click();
    } else if (clickIn(clicks, 400, 585, 480, 36)) {
      ui.cpu2 = !ui.cpu2;
      audio.click();
    } else if (clickIn(clicks, 400, 618, 480, 32)) {
      ui.difficulty = ui.difficulty === 'easy' ? 'normal' : ui.difficulty === 'normal' ? 'hard' : 'easy';
      audio.click();
    } else if (clickIn(clicks, 340, 655, 600, 40)) {
      startFight();
    }
  }

  function handleKeys(event) {
    if (screen === SCREEN_SELECT) {
      if (event.code === 'Digit1') ui.p1Choice = 'ash';
      else if (event.code === 'Digit2') ui.p1Choice = 'wren';
      else if (event.code === 'KeyC') ui.cpu2 = !ui.cpu2;
      else if (event.code === 'KeyV') ui.difficulty = ui.difficulty === 'easy' ? 'normal' : ui.difficulty === 'normal' ? 'hard' : 'easy';
    }
    if (event.code === 'KeyU' && (screen === SCREEN_FIGHT || screen === SCREEN_PAUSED)) {
      ui.muted = audio.toggleMute();
    }
  }
  window.addEventListener('keydown', handleKeys);

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += dt;
    if (ui.fightFlash > 0) ui.fightFlash -= dt;
    accumulator += dt;
    const actions = input.takeActions();
    const clicks = input.takeClicks();

    if (screen === SCREEN_TITLE) {
      match.step(STEP, { left: false, right: false, jump: false, crouch: false, jab: false, heavy: false, sweep: false, special: false, upper: false }, { left: false, right: false, jump: false, crouch: false, jab: false, heavy: false, sweep: false, special: false, upper: false });
      if (actions & ACTION_CONFIRM || clicks.length > 0) {
        audio.unlock();
        audio.click();
        screen = SCREEN_SELECT;
        announce('Choose your fighter. Ash or Wren.');
      }
    } else if (screen === SCREEN_SELECT) {
      handleSelectClicks(clicks);
      if (actions & ACTION_CONFIRM) startFight();
    } else if (screen === SCREEN_FIGHT) {
      if (actions & ACTION_PAUSE) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else {
        while (accumulator >= STEP) {
          const events = match.step(STEP, input.player1(), input.player2());
          handleEvents(events);
          accumulator -= STEP;
          if (match.state.phase === 'matchEnd') break;
        }
        if (match.state.phase === 'matchEnd' && screen === SCREEN_FIGHT) {
          // matchEnd is handled by EVENT_MATCH_END above; if it fired during
          // a step without the event (roundEnd path), flip the screen here.
          screen = SCREEN_OVER;
        }
      }
    } else if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        screen = SCREEN_FIGHT;
        announce('Playing.');
      }
    } else if (screen === SCREEN_OVER) {
      if (actions & ACTION_REMATCH || clicks.length > 0) {
        audio.click();
        startFight();
      }
    }
    if (screen !== SCREEN_FIGHT) accumulator = 0;
    renderer.draw(match.state, screen, ui, time);
  }

  // Leaving the tab pauses a running fight rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberclash. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
