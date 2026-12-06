// The Keeper's Lamp — the room's tuning, all in one place.
//
// One painted interior: a lighthouse keeper's study at dusk. A plaster wall above,
// a wooden floor band below, a single arched window looking out on the night sea,
// and furniture that all stands on the same floor line, so nothing floats and the
// perspective never moves. The room lives in 1280x720 logical coordinates; the
// painter scales it to the window. Below the floor line sit the dialogue bar and
// the inventory strip.

/** The room's size, and where the floor band starts and ends. */
export const FIELD = {
  width: 1280,
  height: 720,
  floorY: 496,
  floorBottom: 558,
};

/** Fixed simulation step: sixty updates a second, whatever the display does. */
export const STEP = 1 / 60;

/** Mara, the apprentice: walking speed, and where her feet rest on the floor. */
export const MARA = {
  startX: 620,
  feetY: 552,
  walkSpeed: 340,
  height: 130,
  width: 54,
};

/**
 * The places Mara can click, as rectangles in room coordinates. Each one names
 * the spot Mara stands when she reaches it.
 */
export const HOTSPOTS = {
  table: {
    id: 'table',
    label: 'Chart table',
    x: 48, y: 388, w: 368, h: 170,
    standX: 240,
  },
  lamp: {
    id: 'lamp',
    label: 'Oil lamp',
    x: 1010, y: 366, w: 120, h: 192,
    standX: 1070,
  },
  chest: {
    id: 'chest',
    label: 'Sea chest',
    x: 1124, y: 480, w: 138, h: 76,
    standX: 1168,
  },
  anselm: {
    id: 'anselm',
    label: 'Anselm, the keeper',
    x: 856, y: 316, w: 150, h: 242,
    standX: 836,
  },
};

/** How far the puzzle has got: 0 nothing found, 1 key held, 2 lens held, 3 lit. */
export const PROGRESS = {
  START: 0,
  KEY: 1,
  LENS: 2,
  LIT: 3,
};

/** The two things Mara can carry, in strip order. */
export const ITEMS = {
  key: {
    id: 'key',
    label: 'Brass key',
    hint: 'fits the sea-chest',
  },
  lens: {
    id: 'lens',
    label: 'Star lens',
    hint: 'belongs in the lamp',
  },
};

/** The lamp's beam, sweeping the window once the lens is seated. */
export const BEAM = {
  originX: 1070,
  originY: 426,
  sweepSeconds: 2.4,
};

/** The room's palette: warm plaster and wood, cold night outside the window. */
export const PALETTE = {
  backdrop: '#171310',
  wall: '#3a2c22',
  wallDark: '#2c211a',
  wainscot: '#241a13',
  floor: '#4a3423',
  floorDark: '#3a2818',
  floorLine: '#2e1f12',
  windowNight: '#101d33',
  sea: '#16324a',
  seaLight: '#2a4d6b',
  star: '#e8e4c8',
  plaster: '#6b4f35',
  brass: '#c9973f',
  brassDark: '#8a6420',
  brassLight: '#f2c94c',
  wood: '#5d3f24',
  woodDark: '#46301c',
  paper: '#e8dcc0',
  paperDark: '#c9b98f',
  teal: '#2f6f6a',
  tealDark: '#1f4a46',
  maraCoat: '#b8452f',
  maraScarf: '#e8b93f',
  anselmCoat: '#2c4a6b',
  anselmBeard: '#d8d2c4',
  skin: '#e8b98a',
  hair: '#3a2418',
  dialogue: '#1c1410',
  dialogueEdge: '#6b4f35',
  text: '#f2ead8',
  muted: '#b8a888',
  inventory: '#241a13',
  slot: '#33241a',
  slotEdge: '#6b4f35',
  glow: '#f2c94c',
  win: '#f2c94c',
};

/** Typefaces: a serif for spoken lines, a system sans for the interface. */
export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** The dialogue bar and the inventory strip, both below the floor line. */
export const DIALOGUE_BAR = { x: 24, y: 566, w: 1232, h: 78 };
export const INVENTORY_BAR = { x: 24, y: 650, w: 1232, h: 58 };
export const SLOT = { size: 44, gap: 12 };
