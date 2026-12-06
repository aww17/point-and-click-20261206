// Mouse and keyboard input. The pointer is translated into the room's logical
// coordinates, so a click lands on the same hotspot at any window size; the cursor
// turns into a pointer over a hotspot. Keyboard: Tab cycles the hotspots, Enter or
// Space activates the focused one, 1 and 2 pick a carried object, R restarts,
// Escape puts the object back.
//
// One helper answers every pointer question — where it is, what hotspot and what
// inventory slot sit under it — and the handlers only act on that answer.

import { INVENTORY_BAR, ITEMS, SLOT } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;

/** The hotspots in Tab order. */
const HOTSPOT_CYCLE = ['table', 'lamp', 'chest', 'anselm'];

export function createInput(canvas, world, renderer, isPlaying) {
  let queued = 0;
  let hovered = null;
  let focusAt = -1;

  /** Window pixels to room coordinates, through the painter's current view. */
  function locate(clientX, clientY) {
    const box = canvas.getBoundingClientRect();
    const view = renderer.view();
    const ratio = window.devicePixelRatio || 1;
    const x = ((clientX - box.left) * ratio - view.x) / view.scale;
    const y = ((clientY - box.top) * ratio - view.y) / view.scale;
    const bar = INVENTORY_BAR;
    let item = null;
    if (y >= bar.y + 6 && y <= bar.y + 6 + SLOT.size) {
      for (const [i, id] of [ITEMS.key.id, ITEMS.lens.id].entries()) {
        const sx = bar.x + 96 + i * (SLOT.size + SLOT.gap);
        if (x >= sx && x < sx + SLOT.size) item = id;
      }
    }
    return { x, y, spot: world.hotspotAt(x, y), item };
  }

  /** Follow the pointer: track the hotspot under it and shape the cursor. */
  function trackHover(clientX, clientY) {
    hovered = locate(clientX, clientY).spot;
    canvas.style.cursor = hovered ? 'pointer' : 'default';
  }

  canvas.addEventListener('pointermove', (event) => {
    trackHover(event.clientX, event.clientY);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const found = locate(event.clientX, event.clientY);
    hovered = found.spot;
    if (!isPlaying()) {
      queued |= ACTION_CONFIRM;
      return;
    }
    if (found.item) {
      world.clickInventory(found.item);
      return;
    }
    if (found.spot) {
      world.clickHotspot(found.spot);
      return;
    }
    queued |= ACTION_CONFIRM;
  });

  /** One handler per key, in the order the game checks them. */
  const keyHandlers = {
    Tab(event) {
      event.preventDefault();
      focusAt = (focusAt + 1) % HOTSPOT_CYCLE.length;
    },
    Enter(event) {
      event.preventDefault();
      if (focusAt >= 0) world.clickHotspot(HOTSPOT_CYCLE[focusAt]);
      else queued |= ACTION_CONFIRM;
    },
    Space(event) {
      event.preventDefault();
      if (focusAt >= 0) world.clickHotspot(HOTSPOT_CYCLE[focusAt]);
      else queued |= ACTION_CONFIRM;
    },
    Digit1(event) {
      event.preventDefault();
      world.clickInventory(ITEMS.key.id);
    },
    Digit2(event) {
      event.preventDefault();
      world.clickInventory(ITEMS.lens.id);
    },
    KeyR(event) {
      event.preventDefault();
      queued |= ACTION_RESTART;
    },
    Escape(event) {
      event.preventDefault();
      if (world.state.selected) world.state.selected = null;
    },
  };

  window.addEventListener('keydown', (event) => {
    const confirm = event.code === 'Enter' || event.code === 'Space';
    if (!isPlaying()) {
      if (confirm && !event.repeat) queued |= ACTION_CONFIRM;
      if (confirm) event.preventDefault();
      return;
    }
    const handle = keyHandlers[event.code];
    if (handle) handle(event);
  });

  return {
    /** The hotspot id under the pointer, or null. */
    hover() {
      return hovered;
    },
    /** The keyboard-focused hotspot id, or null. */
    focus() {
      return focusAt >= 0 ? HOTSPOT_CYCLE[focusAt] : null;
    },
    /** Clear the keyboard focus (after a restart, so Tab starts fresh). */
    clearFocus() {
      focusAt = -1;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = queued;
      queued = 0;
      return taken;
    },
  };
}
