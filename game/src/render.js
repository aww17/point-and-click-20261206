// Painting only: the room's state in, pixels out. One painted interior, drawn the
// same way every frame — plaster wall, wooden floor band, one arched window on the
// night sea, the chart table, Anselm in his chair, the oil lamp, the sea-chest, and
// Mara walking the floor line. The 1280x720 room is scaled to fit the window and
// centred.
//
// How it is drawn: every visible thing is a small shape entry in a list — a box, a
// disc, a ring, a frame, a line of text, a filled path, a stroked path — and one
// small painter walks each list. The room's furniture is data, so moving a thing
// means editing one line of the list, and the painter itself stays short. Only the
// window's sky, the lamp's glow and the beam need custom code. All art is canvas
// shapes.

import { BEAM, DIALOGUE_BAR, FIELD, FONT, HOTSPOTS, INVENTORY_BAR, ITEMS, MARA, PALETTE, SLOT, UI_FONT } from './config.js';
import { END_LINES, END_PROMPT, END_TITLE } from './dialogue.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** The window's frame, in room coordinates. */
const WINDOW = { x: 452, y: 64, w: 352, h: 368 };

/** Stars over the sea, fixed in place so every frame paints the same sky. */
const STARS = [
  [480, 96, 2], [540, 140, 1.5], [610, 88, 2], [680, 160, 1.5], [760, 100, 2],
  [510, 190, 1.5], [590, 220, 1], [690, 200, 1.5], [770, 180, 1], [640, 130, 1],
  [470, 170, 1], [780, 140, 1.5],
];

/** Dust motes in the lamplight: fixed places, a gentle bob by time. */
const MOTES = [
  [296, 296, 2], [416, 236, 1.5], [876, 256, 2], [976, 326, 1.5], [696, 376, 2], [236, 416, 1.5],
];

/** The room's still wood and plaster: [kind, ...geometry, colour]. */
const STILL = [
  ['box', 0, 0, 1280, 496, 'wall'],
  ['box', 0, 0, 1280, 26, 'wallDark'],
  ['box', 0, 482, 1280, 14, 'wainscot'],
  ['box', 0, 496, 1280, 62, 'floor'],
  ['box', 0, 558, 1280, 162, 'backdrop'],
  // Framed charts pinned to the wall, left of the window.
  ['box', 88, 84, 124, 152, 'woodDark'],
  ['box', 96, 92, 108, 136, 'paper'],
  ['box', 236, 114, 112, 142, 'woodDark'],
  ['box', 244, 122, 96, 126, 'paperDark'],
];

/** The window's outer arch and inner arch, as path segments. */
const OUTER_ARCH = [['m', 438, 432], ['l', 438, 154], ['q', 628, 18, 818, 154], ['l', 818, 432]];
const INNER_ARCH = [['m', 452, 432], ['l', 452, 154], ['q', 628, 34, 804, 154], ['l', 804, 432]];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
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
  function label(value, x, y, size, color, align, font) {
    const key = `${size}:${font || FONT}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font || FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  function disc(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function box(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }

  function ring(x, y, radius, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  function frame(x, y, w, h, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(x, y, w, h);
  }

  function arcFill(x, y, radius, from, to, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, from, to);
    ctx.closePath();
    ctx.fill();
  }

  /** Walk a segment list into the current path. Segments: m/l/q/c with their points. */
  function tracePath(segments, close = true) {
    ctx.beginPath();
    for (const seg of segments) {
      if (seg[0] === 'm') ctx.moveTo(seg[1], seg[2]);
      else if (seg[0] === 'l') ctx.lineTo(seg[1], seg[2]);
      else if (seg[0] === 'q') ctx.quadraticCurveTo(seg[1], seg[2], seg[3], seg[4]);
      else if (seg[0] === 'c') ctx.bezierCurveTo(seg[1], seg[2], seg[3], seg[4], seg[5], seg[6]);
    }
    if (close) ctx.closePath();
  }

  function traceFill(segments, color) {
    ctx.fillStyle = color;
    tracePath(segments);
    ctx.fill();
  }

  function traceStroke(segments, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    tracePath(segments, false);
    ctx.stroke();
  }

  /** A colour name from the palette, or a literal colour passed straight through. */
  function colourOf(name) {
    return PALETTE[name] || name;
  }

  /** Paint one shape entry from a list. */
  function paintShape(s) {
    switch (s[0]) {
      case 'box': box(s[1], s[2], s[3], s[4], colourOf(s[5])); break;
      case 'disc': disc(s[1], s[2], s[3], colourOf(s[4])); break;
      case 'ring': ring(s[1], s[2], s[3], colourOf(s[4]), s[5]); break;
      case 'frame': frame(s[1], s[2], s[3], s[4], colourOf(s[5]), s[6]); break;
      case 'text': label(s[1], s[2], s[3], s[4], colourOf(s[5]), s[6], s[7] === 'sans' ? UI_FONT : FONT); break;
      case 'fill': traceFill(s[1], colourOf(s[2])); break;
      case 'stroke': traceStroke(s[1], colourOf(s[2]), s[3]); break;
      case 'arc': arcFill(s[1], s[2], s[3], s[4], s[5], colourOf(s[6])); break;
    }
  }

  /** Paint a whole list of shape entries, in order. */
  function paintList(list) {
    for (const shape of list) paintShape(shape);
  }

  /** The wall, the floor band, the skirting, and the charts on the wall. */
  function roomShapes() {
    const list = [...STILL];
    // Floorboard seams, slanting down the band.
    for (let n = 0; n < 9; n += 1) {
      const x = 40 + n * 150;
      list.push(['stroke', [['m', x, 500], ['l', x - 18, 558]], 'floorLine', 2]);
    }
    // The coast line on the first chart, and the compass rose.
    list.push(['stroke', [['m', 108, 196], ['c', 132, 156, 162, 176, 188, 126]], 'paperDark', 1.5]);
    list.push(['disc', 142, 146, 14, 'teal']);
    list.push(['disc', 142, 146, 7, 'paper']);
    // Ruled lines on the second chart.
    for (let n = 0; n < 4; n += 1) {
      list.push(['stroke', [['m', 254, 144 + n * 22], ['l', 326, 144 + n * 22]], 'woodDark', 1.5]);
    }
    return list;
  }

  /** The arched window: night sky, stars, the sea, and the far lighthouse answering. */
  function paintWindow(state) {
    const { x, y, w, h } = WINDOW;
    // Stone arch and frame.
    traceFill(OUTER_ARCH, PALETTE.plaster);
    // Night sky inside the arch.
    ctx.save();
    tracePath(INNER_ARCH);
    ctx.clip();
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    for (const [at, col] of [[0, '#0a1424'], [0.55, PALETTE.windowNight], [1, PALETTE.sea]]) {
      sky.addColorStop(at, col);
    }
    ctx.fillStyle = sky;
    ctx.fillRect(x, y - 30, w, h + 30);
    for (const [sx, sy, sr] of STARS) disc(sx, sy, sr, PALETTE.star);
    disc(752, 108, 18, '#e8e4c8');
    disc(746, 102, 15, '#f4efdb');
    // The sea, with a few pale wave lines.
    paintList([
      ['box', x, 326, w, 106, 'sea'],
    ]);
    const waves = [];
    for (let n = 0; n < 4; n += 1) {
      waves.push(['stroke', [['m', x + 20 + n * 40, 346 + n * 16], ['q', x + 60 + n * 40, 340 + n * 16, x + 110 + n * 40, 346 + n * 16]], 'seaLight', 2]);
    }
    paintList(waves);
    // The far lighthouse on its rock, dark until it answers the lamp.
    paintList([
      ['box', 600, 262, 26, 62, '#0d1526'],
      ['fill', [['m', 596, 262], ['l', 613, 240], ['l', 630, 262]], '#0d1526'],
    ]);
    if (state.flags.lamp) {
      const sweep = (state.beamTime % BEAM.sweepSeconds) / BEAM.sweepSeconds;
      drawBeam(-0.9 + sweep * 1.8);
      disc(613, 252, 7, PALETTE.win);
    } else {
      disc(613, 252, 4, '#3a3a2e');
    }
    // Window mullions.
    paintList([
      ['box', x + w / 2 - 4, y, 8, h, 'plaster'],
      ['box', x, y + 190, w, 8, 'plaster'],
    ]);
    ctx.restore();
  }

  /** The far lighthouse's answering beam, swept across the night at one angle. */
  function drawBeam(angle) {
    ctx.save();
    ctx.translate(613, 252);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, 180, 0);
    beam.addColorStop(0, 'rgba(242, 201, 76, 0.85)');
    beam.addColorStop(1, 'rgba(242, 201, 76, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(180, -26);
    ctx.lineTo(180, 26);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** The chart table, left: desk, charts, ink pot, and the drawer that hides the key. */
  function tableShapes(state) {
    const list = [
      ['box', 48, 424, 360, 16, 'wood'],
      ['box', 62, 440, 14, 116, 'woodDark'],
      ['box', 380, 440, 14, 116, 'woodDark'],
      ['box', 62, 464, 332, 54, 'woodDark'],
      ['box', 76, 476, 120, 30, 'paper'],
      ['box', 224, 472, 130, 38, 'paperDark'],
      ['stroke', [['m', 234, 494], ['c', 264, 474, 294, 494, 334, 480]], 'tealDark', 2],
      // Rolled charts and the ink pot.
      ['box', 88, 410, 90, 12, 'paper'],
      ['disc', 178, 416, 6, 'paperDark'],
      ['disc', 322, 418, 8, '#1c1c22'],
      ['box', 314, 406, 16, 12, '#1c1c22'],
      // The compass.
      ['disc', 264, 402, 12, 'brass'],
      ['disc', 264, 402, 8, 'paper'],
      // The compass: one stroke for both arms of the cross.
      ['stroke', [['m', 264, 396], ['l', 264, 408], ['m', 258, 402], ['l', 270, 402]], 'brassDark', 2],
    ];
    if (state.flags.drawer) {
      list.push(['box', 224, 518, 120, 26, 'wood']);
      list.push(['box', 230, 522, 108, 18, '#2c1c10']);
      list.push(['disc', 284, 531, 4, 'brass']);
    } else {
      list.push(['disc', 284, 491, 5, 'brass']);
    }
    return list;
  }

  /** Anselm in his high-backed chair, right of the window, pipe in hand. */
  function anselmShapes(state) {
    const list = [
      ['box', 856, 316, 150, 242, '#1f2f42'],
      ['box', 864, 324, 134, 120, '#27394f'],
      ['box', 850, 436, 162, 18, '#1f2f42'],
      // Head, white beard, navy coat.
      ['disc', 931, 378, 26, 'skin'],
      ['fill', [['m', 909, 382], ['q', 931, 444, 953, 382], ['q', 945, 402, 931, 404], ['q', 917, 402, 909, 382]], 'anselmBeard'],
      ['disc', 921, 372, 3, '#1c1410'],
      ['disc', 941, 372, 3, '#1c1410'],
      ['box', 905, 360, 52, 8, 'anselmBeard'],
      // Coat and shoulders.
      ['fill', [['m', 890, 454], ['q', 931, 434, 972, 454], ['l', 980, 558], ['l', 882, 558]], 'anselmCoat'],
      ['box', 927, 456, 8, 60, 'paper'],
      // His pipe, with a curl of smoke.
      ['box', 960, 400, 22, 5, 'woodDark'],
      ['disc', 984, 402, 5, '#1c1c22'],
      ['stroke', [['m', 984, 396], ['q', 992, 376, 982, 360]], 'rgba(232, 228, 200, 0.5)', 2],
    ];
    if (state.progress >= 1) {
      list.push(['text', '…', 1002, 346, 26, 'muted', 'left', 'serif']);
    }
    return list;
  }

  /** The oil lamp on its round table, and the sea-chest on the floor beside it. */
  function paintLampChest(state) {
    const lit = state.flags.lamp;
    paintList([
      // Round side table.
      ['disc', 1070, 466, 50, 'wood'],
      ['box', 1064, 466, 12, 90, 'woodDark'],
      ['box', 1028, 552, 84, 6, 'woodDark'],
      // The brass lamp: base, stem, glass, and its flame once lit.
      ['box', 1055, 448, 30, 10, 'brassDark'],
      ['box', 1066, 416, 7, 34, 'brass'],
      ['disc', 1070, 410, 12, 'brassLight'],
      ['fill', [['m', 1058, 410], ['l', 1082, 410], ['l', 1078, 384], ['l', 1062, 384]], lit ? 'rgba(242, 201, 76, 0.95)' : 'rgba(120, 110, 90, 0.55)'],
    ]);
    // The glow falls over the glass, and the flame over the glow.
    if (lit) {
      lampGlow(state);
      paintList([['fill', [['m', 1070, 380], ['q', 1079, 394, 1070, 404], ['q', 1061, 394, 1070, 380]], 'win']]);
    } else {
      paintList([['disc', 1070, 396, 5, '#4a4238']]);
    }
    // The sea-chest: iron bands, gull keyhole, open lid once unlocked.
    if (state.flags.chest) {
      paintList([
        ['fill', [['m', 1124, 510], ['l', 1124, 454], ['l', 1262, 454], ['l', 1262, 510]], 'woodDark'],
        ['box', 1132, 510, 122, 10, '#171008'],
        ['box', 1124, 510, 138, 44, 'wood'],
      ]);
    } else {
      paintList([
        ['box', 1124, 480, 138, 74, 'wood'],
        ['box', 1124, 480, 138, 12, 'woodDark'],
        ['box', 1144, 480, 10, 74, '#2c2c30'],
        ['box', 1228, 480, 10, 74, '#2c2c30'],
        ['disc', 1193, 520, 9, 'brassDark'],
        ['disc', 1193, 520, 4, '#171008'],
      ]);
    }
  }

  /** The warm halo around the lit lamp, flickering gently with the beam. */
  function lampGlow(state) {
    const flicker = 1 + Math.sin(state.beamTime * 7) * 0.12;
    const glow = ctx.createRadialGradient(1070, 396, 4, 1070, 396, 88 * flicker);
    glow.addColorStop(0, 'rgba(242, 201, 76, 0.55)');
    glow.addColorStop(1, 'rgba(242, 201, 76, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(1070, 396, 88 * flicker, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Mara, walking the floor line: red coat, yellow scarf, hair tied back, lantern in hand. */
  function maraShapes(state) {
    const mara = state.mara;
    const sway = mara.walking ? Math.sin(state.playTime * 14) * 4 : 0;
    return [
      // Coat.
      ['fill', [['m', -15, -76], ['q', 0, -90, 15, -76], ['l', 21, 0], ['l', -21, 0]], 'maraCoat'],
      // Head and hair.
      ['disc', 2, -102, 15, 'skin'],
      ['arc', 2, -106, 15, Math.PI, 0, 'hair'],
      ['box', -12, -106, 6, 26, 'hair'],
      // Yellow scarf, fluttering behind her.
      ['fill', [['m', -8, -86], ['q', -29, -82, -33, -68], ['q', -19, -68, -10, -76]], 'maraScarf'],
      ['box', -14, -90, 30, 7, 'maraScarf'],
      // Her little hand lantern, swaying as she walks.
      ['stroke', [['m', 16, -58], ['l', 26 + sway, -44]], 'brassDark', 2],
      ['disc', 26 + sway, -38, 6, 'brass'],
      ['disc', 26 + sway, -38, 3, state.flags.lamp ? 'win' : '#8a7a5a'],
    ];
  }

  /** Paint Mara where she stands, bobbing as she walks. */
  function paintMara(state) {
    const mara = state.mara;
    const bob = mara.walking ? Math.sin(state.playTime * 14) * 2 : 0;
    ctx.save();
    ctx.translate(mara.x, MARA.feetY + bob);
    ctx.scale(mara.facing, 1);
    paintList(maraShapes(state));
    ctx.restore();
  }

  /** A soft pulsing ring over each usable hotspot, so they read as clickable. */
  function paintHints(state, hoverId, focusId) {
    const pulse = 0.55 + Math.sin(state.playTime * 3) * 0.25;
    const tags = [];
    for (const spot of Object.values(HOTSPOTS)) {
      const active = hoverId === spot.id || focusId === spot.id;
      const cx = spot.x + spot.w / 2;
      ctx.save();
      ctx.globalAlpha = active ? 0.95 : pulse;
      ctx.strokeStyle = PALETTE.glow;
      ctx.lineWidth = active ? 3 : 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(spot.x + 2, spot.y + 2, spot.w - 4, spot.h - 4);
      ctx.restore();
      if (!active) continue;
      ctx.font = `15px ${UI_FONT}`;
      const width = ctx.measureText(spot.label).width + 20;
      const lx = Math.max(8, Math.min(FIELD.width - width - 8, cx - width / 2));
      const ly = spot.y - 30;
      tags.push(['box', lx, ly, width, 24, 'rgba(28, 20, 16, 0.92)']);
      tags.push(['frame', lx, ly, width, 24, 'glow', 1]);
      tags.push(['text', spot.label, lx + 10, ly + 17, 15, 'text', 'left', 'sans']);
    }
    paintList(tags);
  }

  /** The two carried objects, drawn small: the brass key and the star lens. */
  function itemShapes(itemId, x, y, size, selected) {
    const half = size / 2;
    const color = selected ? 'win' : (itemId === ITEMS.key.id ? 'brassLight' : '#cfe0e8');
    if (itemId === ITEMS.key.id) {
      // One stroke for the shaft and both teeth, as a single path.
      return [
        ['ring', x - 6, y, 8, color, 4],
        ['stroke', [['m', x + 2, y], ['l', x + half, y], ['m', x + half - 6, y], ['l', x + half - 6, y + 7], ['m', x + half - 2, y], ['l', x + half - 2, y + 7]], color, 4],
      ];
    }
    return [
      ['ring', x, y, 11, color, 3],
      ['stroke', [['m', x - 11, y], ['l', x + 11, y], ['m', x, y - 11], ['l', x, y + 11]], color, 3],
      ['disc', x, y, 3, 'win'],
    ];
  }

  /** Split a line into rows that fit the bar, by words. */
  function wrapLines(text, maxWidth) {
    const rows = [];
    let row = '';
    for (const word of text.split(' ')) {
      const trial = row ? `${row} ${word}` : word;
      if (ctx.measureText(trial).width > maxWidth && row) {
        rows.push(row);
        row = word;
      } else {
        row = trial;
      }
    }
    if (row) rows.push(row);
    return rows;
  }

  /** The dialogue bar: speaker name and the line, typed out letter by letter. */
  function paintDialogue(state) {
    const bar = DIALOGUE_BAR;
    const line = state.dialogue;
    const shown = line.text.slice(0, Math.floor(line.shown));
    const list = [
      ['box', bar.x, bar.y, bar.w, bar.h, 'dialogue'],
      ['frame', bar.x, bar.y, bar.w, bar.h, 'dialogueEdge', 2],
    ];
    if (line.speaker) {
      list.push(['text', line.speaker, bar.x + 18, bar.y + 26, 17, 'brassLight', 'left', 'sans']);
    }
    ctx.font = `19px ${FONT}`;
    wrapLines(shown, bar.w - 36).forEach((row, i) => {
      list.push(['text', row, bar.x + 18, bar.y + 54 + i * 22, 19, 'text', 'left', 'serif']);
    });
    paintList(list);
  }

  /** The inventory strip: two slots, the objective, and the steps already taken. */
  function paintInventory(state) {
    const bar = INVENTORY_BAR;
    const list = [
      ['box', bar.x, bar.y, bar.w, bar.h, 'inventory'],
      ['frame', bar.x, bar.y, bar.w, bar.h, 'dialogueEdge', 2],
      ['text', 'Carrying:', bar.x + 14, bar.y + 36, 15, 'muted', 'left', 'sans'],
    ];
    for (const [i, itemId] of [ITEMS.key.id, ITEMS.lens.id].entries()) {
      const sx = bar.x + 96 + i * (SLOT.size + SLOT.gap);
      const sy = bar.y + 6;
      list.push(['box', sx, sy, SLOT.size, SLOT.size, 'slot']);
      list.push(['frame', sx, sy, SLOT.size, SLOT.size, state.selected === itemId ? 'win' : 'slotEdge', state.selected === itemId ? 3 : 1.5]);
      if (state.inventory.includes(itemId)) {
        list.push(...itemShapes(itemId, sx + SLOT.size / 2, sy + SLOT.size / 2, SLOT.size, state.selected === itemId));
      }
      const item = ITEMS[itemId];
      list.push(['text', item.label, sx, bar.y + SLOT.size + 11, 10, state.inventory.includes(itemId) ? 'text' : 'muted', 'left', 'sans']);
    }
    list.push(['text', `Steps: ${state.progress} of 3`, bar.x + bar.w - 220, bar.y + 36, 15, 'muted', 'left', 'sans']);
    list.push(['text', state.selected ? 'Click a hotspot to use it' : 'Click a hotspot, or 1 / 2 to choose an object', bar.x + bar.w - 560, bar.y + 36, 14, 'muted', 'left', 'sans']);
    paintList(list);
  }

  /** Top bar: the game's title and the current objective. */
  function paintTopBar(state, objective) {
    // Measured with the title's face, as the title is drawn first.
    ctx.font = `22px ${FONT}`;
    const width = ctx.measureText(objective).width + 28;
    paintList([
      ['text', 'The Keeper\u2019s Lamp', 24, 34, 22, 'text', 'left', 'serif'],
      ['box', FIELD.width - width - 24, 12, width, 30, 'rgba(28, 20, 16, 0.85)'],
      ['frame', FIELD.width - width - 24, 12, width, 30, 'dialogueEdge', 1],
      ['text', objective, FIELD.width - width - 10, 33, 15, 'brassLight', 'left', 'sans'],
    ]);
  }

  /** A centred panel for the title screen and the ending. */
  function paintPanel(title, lines, prompt) {
    const width = 640;
    const height = 170 + lines.length * 30;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2 - 40;
    const list = [
      ['box', 0, 0, FIELD.width, FIELD.height, 'rgba(20, 14, 10, 0.82)'],
      ['box', x, y, width, height, 'dialogue'],
      ['frame', x, y, width, height, 'brass', 2],
      ['text', title, FIELD.width / 2, y + 64, 40, 'win', 'center', 'serif'],
    ];
    lines.forEach((row, i) => {
      list.push(['text', row, FIELD.width / 2, y + 108 + i * 30, 19, 'text', 'center', 'serif']);
    });
    list.push(['text', prompt, FIELD.width / 2, y + height - 28, 17, 'brassLight', 'center', 'sans']);
    paintList(list);
  }

  /** Paint one frame: the room, the people in it, then the bars and panels for the screen. */
  function draw(state, screen, hoverId, focusId, objective) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    paintList(roomShapes());
    paintWindow(state);
    paintList(tableShapes(state));
    paintList(anselmShapes(state));
    paintLampChest(state);
    paintMara(state);
    // Dust motes drifting in the lamplight.
    for (const [i, [mx, my, mr]] of MOTES.entries()) {
      const bob = Math.sin(state.playTime * 0.8 + i * 1.7) * 4;
      disc(mx, my + bob, mr, 'rgba(232, 220, 180, 0.35)');
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      paintHints(state, hoverId, focusId);
    }
    paintDialogue(state);
    paintInventory(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_OVER) {
      paintTopBar(state, objective);
    }
    if (screen === SCREEN_TITLE) {
      paintPanel('The Keeper\u2019s Lamp', [
        'A lighthouse keeper\u2019s study, at dusk. The lamp is dark,',
        'the star-lens is lost, and the ships are out in the black.',
        'Click the hotspots. Talk to Anselm. Light the lamp.',
      ], 'Click or press Space to begin');
    } else if (screen === SCREEN_OVER) {
      paintPanel(END_TITLE, END_LINES, END_PROMPT);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view: () => view };
}
