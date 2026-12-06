// The screenshot scenes behind ?shot=start|play|use|end. Each one plays the real
// rules forward from a fresh room, driven by scripted clicks through the same
// functions a player uses — walk to the table, take the key, open the chest, set
// the lens in the lamp — so every frame is what a short game really looks like, and
// the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Step the room until Mara has arrived and her action has answered, or 10 s pass. */
function waitForIdle(room) {
  for (let i = 0; i < 600; i += 1) {
    room.step(STEP);
    if (!room.state.mara.walking && !room.state.pending) return;
  }
}

/** Walk the whole puzzle chain: key from the table, lens from the chest, lens in the lamp. */
function solvePuzzle(room) {
  room.clickHotspot('table');
  waitForIdle(room);
  room.clickInventory('key');
  room.clickHotspot('chest');
  waitForIdle(room);
  room.clickInventory('lens');
  room.clickHotspot('lamp');
  waitForIdle(room);
}

/** Step the room forward a fixed number of seconds. */
function wait(room, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) room.step(STEP);
}

/**
 * Put `room` into the named scene (start, play, use or end; any other name is
 * start) and hand back the screen to draw over it.
 */
export function stage(name, room) {
  room.reset();
  if (name === 'play') {
    room.clickHotspot('table');
    waitForIdle(room);
    room.clickHotspot('anselm');
    waitForIdle(room);
    wait(room, 3);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'use') {
    solvePuzzle(room);
    wait(room, 2.0);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    solvePuzzle(room);
    wait(room, 2.5);
    return { screen: SCREEN_OVER };
  }
  wait(room, 5);
  return { screen: SCREEN_TITLE };
}
