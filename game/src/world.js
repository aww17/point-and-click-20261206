// The game's state and rules: where Mara stands, what she carries, what the room
// remembers, and the small puzzle chain — key from the chart table, lens from the
// locked sea-chest, lens into the lamp. Clicking a hotspot walks Mara to it first,
// then the action answers at once; using a carried object on a hotspot is the same
// walk, then the use. Nothing here draws anything.
//
// The rules are tables, not branches: what each hotspot gives, and what each
// carried object does on each hotspot, so adding a step means adding a row. The
// room keeps Mara's walk in one nested object and what the furniture remembers in
// a flags object, so the painter and the shot stager read one shape.

import { HOTSPOTS, ITEMS, MARA, PROGRESS } from './config.js';
import {
  END_LINES,
  INSPECT_LINES,
  OBJECTIVES,
  OPENING_LINE,
  TALK_LINES,
  USE_LINES,
} from './dialogue.js';
import { play } from './audio.js';

export const EVENT_PICKUP = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_WIN = 4;

/** What a hotspot gives when looked at with empty hands, by progress. */
const PICKUPS = {
  table: { at: PROGRESS.START, gives: ITEMS.key.id, flag: 'drawer', next: PROGRESS.KEY, sound: 'pickup', event: EVENT_PICKUP },
};

/** What a carried object does on a hotspot: the line, the flag, the next step. */
const USES = {
  'key:chest': { at: PROGRESS.KEY, gives: ITEMS.lens.id, flag: 'chest', next: PROGRESS.LENS, line: 'keyOnChest', sound: 'unlock', event: EVENT_UNLOCK },
  'lens:lamp': { at: PROGRESS.LENS, gives: null, flag: 'lamp', next: PROGRESS.LIT, line: 'lensOnLamp', sound: 'win', event: EVENT_WIN },
};

/** A spoken line, typed out over a short time so it reads as speech. */
function newLine(entry) {
  return { speaker: entry.speaker, text: entry.text, shown: 0 };
}

export function createWorld(random) {
  const room = newRoom();

  /** A brand-new room: Mara by the window, Anselm in his chair, nothing found yet. */
  function newRoom() {
    return {
      progress: PROGRESS.START,
      mara: {
        x: MARA.startX,
        target: MARA.startX,
        walking: false,
        facing: -1,
      },
      pending: null,
      selected: null,
      inventory: [],
      dialogue: newLine(OPENING_LINE),
      talkIndex: 0,
      flags: { drawer: false, chest: false, lamp: false },
      beamTime: 0,
      sparkleTime: 0,
      won: false,
      wonAt: 0,
      playTime: 0,
      talkCount: 0,
      seed: random.nextInt(1, 1000000),
    };
  }

  /** Back to the opening line and the untouched room. */
  function reset() {
    const kept = room.seed;
    Object.assign(room, newRoom());
    room.seed = kept;
  }

  /** Say a line out loud (in the dialogue bar), restarting its typewriter. */
  function say(entry) {
    room.dialogue = newLine(entry);
  }

  /** The inspect line for a hotspot at the current progress. */
  function lineFor(id) {
    const lines = INSPECT_LINES[id];
    return lines[Math.min(room.progress, lines.length - 1)];
  }

  /** Walk Mara to a hotspot, then run the action when she arrives. */
  function walkOver(hotspot, action) {
    room.mara.target = hotspot.standX;
    room.mara.walking = true;
    room.pending = action;
  }

  /** Look at a hotspot: take what it gives, talk to Anselm, or just look. */
  function inspect(id) {
    const pickup = PICKUPS[id];
    if (pickup && room.progress === pickup.at) {
      room.flags[pickup.flag] = true;
      room.inventory.push(pickup.gives);
      room.progress = pickup.next;
      say(lineFor(id));
      play(pickup.sound);
      return pickup.event;
    }
    if (id === 'anselm') {
      const lines = TALK_LINES[room.progress];
      say(lines[room.talkIndex % lines.length]);
      room.talkIndex += 1;
      room.talkCount += 1;
      play('talk');
      return 0;
    }
    say(lineFor(id));
    play('click');
    return 0;
  }

  /** Use the selected carried object on a hotspot, or answer that it fits nowhere. */
  function useSelected(itemId, hotspotId) {
    const use = USES[`${itemId}:${hotspotId}`];
    if (use && room.progress === use.at) {
      room.flags[use.flag] = true;
      if (use.gives) room.inventory.push(use.gives);
      if (use.next === PROGRESS.LIT) {
        room.won = true;
        room.wonAt = room.playTime;
        room.beamTime = 0;
        room.inventory = room.inventory.filter((held) => held !== ITEMS.lens.id);
      }
      room.progress = use.next;
      room.selected = null;
      say(USE_LINES[use.line]);
      play(use.sound);
      return use.event;
    }
    const key = `${itemId}On${hotspotId[0].toUpperCase()}${hotspotId.slice(1)}`;
    say(USE_LINES[key] || USE_LINES.wrongPerson);
    play('click');
    return 0;
  }

  /**
   * Click a hotspot: with a carried object selected, use it there; otherwise look
   * at it. Mara walks over first; the action runs the moment she arrives.
   */
  function clickHotspot(id) {
    const hotspot = HOTSPOTS[id];
    if (!hotspot || room.won) return 0;
    if (room.selected) {
      walkOver(hotspot, () => useSelected(room.selected, id));
    } else {
      walkOver(hotspot, () => inspect(id));
    }
    return 0;
  }

  /** Click an inventory slot: pick that object up, or put it back with a second click. */
  function clickInventory(itemId) {
    if (room.won) return;
    if (!room.inventory.includes(itemId)) return;
    room.selected = room.selected === itemId ? null : itemId;
    play('click');
  }

  /** The hotspot under a logical point, or null. Anselm is checked last; he sits behind none. */
  function hotspotAt(x, y) {
    const order = ['table', 'lamp', 'chest', 'anselm'];
    const found = order
      .map((id) => HOTSPOTS[id])
      .find((spot) => x >= spot.x && x < spot.x + spot.w && y >= spot.y && y < spot.y + spot.h);
    return found ? found.id : null;
  }

  /** Move Mara one step toward where she is walking, running her action on arrival. */
  function walkMara(seconds) {
    const mara = room.mara;
    if (!mara.walking) return 0;
    const gap = mara.target - mara.x;
    const stride = MARA.walkSpeed * seconds;
    if (Math.abs(gap) <= stride) {
      mara.x = mara.target;
      mara.walking = false;
      const action = room.pending;
      room.pending = null;
      if (action) return action();
    } else {
      mara.facing = gap > 0 ? 1 : -1;
      mara.x += Math.sign(gap) * stride;
    }
    return 0;
  }

  /** Type the next few letters of the spoken line. */
  function typeLine(seconds) {
    const line = room.dialogue;
    if (line.shown < line.text.length) {
      line.shown = Math.min(line.text.length, line.shown + seconds * 55);
    }
  }

  /** Advance the room by one fixed step: Mara's walk, the typewriter, the lamp's beam. */
  function step(seconds) {
    room.playTime += seconds;
    typeLine(seconds);
    const event = walkMara(seconds);
    // An action that answered on arrival returns at once, as before: the lamp's
    // beam does not gain that step.
    if (event) return event;
    if (room.flags.lamp) {
      room.beamTime += seconds;
      room.sparkleTime = Math.max(0, room.sparkleTime - seconds);
    }
    return 0;
  }

  return {
    state: room,
    reset,
    clickHotspot,
    clickInventory,
    hotspotAt,
    step,
    say,
    objective() {
      return OBJECTIVES[Math.min(room.progress, OBJECTIVES.length - 1)];
    },
    endLines() {
      return END_LINES;
    },
  };
}
