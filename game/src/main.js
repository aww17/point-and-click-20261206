// Boot and the one loop: input is read every frame, the room advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the painter draws
// what is there. The game moves between three screens — title, play, game over —
// each with its own update step, and a short pause after the lamp is lit so the
// player sees the beam before the ending panel arrives.
//
// ?seed=N fixes the room's details. ?shot=start|play|use|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice, and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stage } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_DT = 0.25;
/** Seconds of lamplight the player sees before the ending panel arrives. */
const WIN_WAIT = 1.4;

const query = new URLSearchParams(window.location.search);
const shotName = query.get('shot');
const seedText = Number.parseInt(query.get('seed') ?? '', 10);
const seedValue = Number.isInteger(seedText) ? seedText : Math.floor(Math.random() * 4294967296);

const board = document.getElementById('game');
const live = document.getElementById('status');
const room = createWorld(createRandom(seedValue));
const painter = createRenderer(board);

function shootScene(name) {
  const scene = stage(name, room);
  let painted = 0;
  function paint() {
    painter.draw(room.state, scene.screen, null, null, room.objective());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function playGame() {
  const input = createInput(board, room, painter, () => ui.screen === SCREEN_PLAY);
  const ui = { screen: SCREEN_TITLE, winTimer: 0, prev: performance.now() };

  // Screen readers hear the screen changes and each new dialogue line.
  function tell(message) {
    live.textContent = message;
  }

  /** Move to a screen, resetting the win pause on the way into play. */
  function go(screen, message) {
    ui.screen = screen;
    ui.winTimer = 0;
    if (message) tell(message);
  }

  function begin() {
    room.reset();
    input.clearFocus();
    go(SCREEN_PLAY, 'Playing. Find the star-lens.');
  }

  /** One update step per screen, given the frame's spare time. */
  const UPDATERS = {
    [SCREEN_TITLE]() {
      room.step(STEP);
    },
    [SCREEN_PLAY](delta) {
      let left = delta;
      while (left >= STEP) {
        const event = room.step(STEP);
        left -= STEP;
        if (event & EVENT_WIN) ui.winTimer = WIN_WAIT;
        if (room.state.won && ui.winTimer > 0) {
          ui.winTimer -= STEP;
          if (ui.winTimer <= 0) go(SCREEN_OVER, 'The light is back. The ships will find the harbour tonight.');
        }
      }
    },
    [SCREEN_OVER]() {},
  };

  function readActions() {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && ui.screen !== SCREEN_TITLE) begin();
    else if (actions & ACTION_CONFIRM && ui.screen === SCREEN_TITLE) begin();
    else if (actions & ACTION_CONFIRM && ui.screen === SCREEN_OVER) begin();
  }

  function tick(now) {
    requestAnimationFrame(tick);
    const delta = Math.min((now - ui.prev) / 1000, MAX_DT);
    ui.prev = now;
    readActions();
    UPDATERS[ui.screen](delta);
    painter.draw(room.state, ui.screen, input.hover(), input.focus(), room.objective());
  }

  // Leaving the tab pauses nothing (the game waits for clicks), but the dialogue keeps its place.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) ui.prev = performance.now();
  });

  tell('The Keeper\u2019s Lamp. Press Space or click to start.');
  requestAnimationFrame(tick);
}

if (shotName) shootScene(shotName);
else playGame();
