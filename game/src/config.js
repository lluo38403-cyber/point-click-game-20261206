// The Last Lantern — the numbers everyone agrees on.
//
// One file, one job: the stage size, the floor band Mira may walk in, the dusk
// palette, the clickable spots and the two things she can carry. The painter, the
// input code and the rules all read from here, so a spot's picture, its click
// shape and the place Mira stands to use it can never drift apart.

/** Logical stage size. The page scales the canvas; the game thinks in these pixels. */
export const STAGE_W = 1280;
export const STAGE_H = 600;

/** The floor band Mira walks in — clicks on the wall still land her somewhere sane. */
export const FLOOR_Y0 = 468;
export const FLOOR_Y1 = 566;
export const WALK_PX_S = 190;

/** Hand-mixed dusk palette: warm lamp gold against a cold blue night. */
export const COLORS = {
  plaster: '#8a6a4e',
  plasterDark: '#6d4f38',
  plasterLight: '#a5815f',
  timber: '#4a3220',
  floorWood: '#5d4128',
  floorShade: '#4a3018',
  plankLine: '#6e4e2e',
  duskTop: '#2c3e63',
  duskLow: '#e08a4c',
  seaDeep: '#1d2f4a',
  seaGlint: '#2f4a6b',
  brass: '#c9973f',
  brassShade: '#8a6524',
  lampGlass: '#f7e3a1',
  coat: '#2e6f6a',
  coatShade: '#20504d',
  scarfRed: '#c0392b',
  skinTone: '#f2c89b',
  hairDark: '#3a2a1a',
  rugWine: '#8e3b2f',
  rugGold: '#d9a441',
  catFur: '#7a756e',
  catShade: '#57524c',
  emberOrange: '#ff7a2f',
  nightInk: '#101623',
};

/**
 * A clickable spot. `shape` picks the hit test: 'disc' uses cx/cy/r,
 * 'box' uses x/y/w/h, 'oval' uses cx/cy/rx/ry. `approach` is where Mira
 * stands to use it. `visibleWhen` names a game flag that must be true
 * before the spot can be clicked at all.
 */
export const SPOTS = [
  { id: 'lantern', name: 'Storm lantern', shape: 'disc', cx: 822, cy: 380, r: 58, approach: { x: 800, y: 540 } },
  { id: 'window', name: 'Round window', shape: 'disc', cx: 640, cy: 168, r: 102, approach: { x: 640, y: 540 } },
  { id: 'cupboard', name: 'Cupboard', shape: 'box', x: 1036, y: 168, w: 178, h: 262, approach: { x: 1060, y: 540 } },
  { id: 'cat', name: 'Brine the cat', shape: 'disc', cx: 612, cy: 508, r: 48, approach: { x: 700, y: 545 } },
  { id: 'shelf', name: 'High shelf', shape: 'box', x: 986, y: 74, w: 208, h: 62, approach: { x: 1050, y: 540 } },
  { id: 'rug', name: "Grandmother's rug", shape: 'oval', cx: 640, cy: 516, rx: 212, ry: 42, approach: { x: 640, y: 545 } },
  { id: 'stove', name: 'Little stove', shape: 'box', x: 272, y: 322, w: 118, h: 108, approach: { x: 360, y: 540 } },
  { id: 'door', name: 'Stair door', shape: 'box', x: 66, y: 176, w: 146, h: 254, approach: { x: 232, y: 540 } },
  // Only clickable once Brine has knocked it off the shelf.
  { id: 'key', name: 'Brass key', shape: 'disc', cx: 1012, cy: 470, r: 26, approach: { x: 1012, y: 540 }, visibleWhen: 'dropped' },
];

/** The two things Mira can carry. The whole puzzle hangs on exactly these two. */
export const BELONGINGS = {
  oil: { id: 'oil', name: 'Oil can', note: "Grandmother's oil, for the lantern." },
  key: { id: 'key', name: 'Brass key', note: 'Cold, heavy — it opens the stair door.' },
};

/** How long a teaching hint stays on screen, in milliseconds. */
export const HINT_MS = 4000;

/** Spot lookup by id, for code that already knows which spot it wants. */
export const SPOT_BY_ID = Object.fromEntries(SPOTS.map((s) => [s.id, s]));

/** Every spot id, in scene order — handy for tests that walk the whole attic. */
export const SPOT_IDS = SPOTS.map((s) => s.id);
