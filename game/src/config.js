// The Last Lantern: constants for the attic scene, its palette and its hotspots.
// One file, one job: every number the painters and the input code agree on lives here,
// so a hotspot's picture, its click shape and the spot Mira walks to can never drift apart.

/** Logical canvas size. The page scales it; the game always thinks in these pixels. */
export const VIEW_W = 1280;
export const VIEW_H = 600;

/** The floor band Mira walks in: she never leaves it, so clicks on the wall can't strand her. */
export const FLOOR_TOP = 468;
export const FLOOR_BOTTOM = 566;
export const WALK_SPEED = 190; // pixels per second

/** Hand-painted dusk palette: warm lamp light against a cold blue night. */
export const PALETTE = {
  wall: '#8a6a4e',
  wallDark: '#6d4f38',
  wallLight: '#a5815f',
  beam: '#4a3220',
  floor: '#5d4128',
  floorDark: '#4a3018',
  plank: '#6e4e2e',
  skyDusk: '#2c3e63',
  skyHorizon: '#e08a4c',
  sea: '#1d2f4a',
  seaLight: '#2f4a6b',
  brass: '#c9973f',
  brassDark: '#8a6524',
  glass: '#f7e3a1',
  teal: '#2e6f6a',
  tealDark: '#20504d',
  scarf: '#c0392b',
  skin: '#f2c89b',
  hair: '#3a2a1a',
  rugRed: '#8e3b2f',
  rugGold: '#d9a441',
  catGrey: '#7a756e',
  catDark: '#57524c',
  ember: '#ff7a2f',
  night: '#101623',
};

/** A hotspot: where it is drawn, what shape answers a click, where Mira stands to use it. */
export const HOTSPOTS = [
  {
    id: 'lantern', label: 'Storm lantern', kind: 'circle',
    x: 822, y: 380, r: 58, standX: 800, standY: 540,
  },
  {
    id: 'window', label: 'Round window', kind: 'circle',
    x: 640, y: 168, r: 102, standX: 640, standY: 540,
  },
  {
    id: 'cupboard', label: 'Cupboard', kind: 'rect',
    x: 1036, y: 168, w: 178, h: 262, standX: 1060, standY: 540,
  },
  {
    id: 'cat', label: 'Brine the cat', kind: 'circle',
    x: 612, y: 508, r: 48, standX: 700, standY: 545,
  },
  {
    id: 'shelf', label: 'High shelf', kind: 'rect',
    x: 986, y: 74, w: 208, h: 62, standX: 1050, standY: 540,
  },
  {
    id: 'rug', label: 'Grandmother\u2019s rug', kind: 'ellipse',
    x: 640, y: 516, rx: 212, ry: 42, standX: 640, standY: 545,
  },
  {
    id: 'stove', label: 'Little stove', kind: 'rect',
    x: 272, y: 322, w: 118, h: 108, standX: 360, standY: 540,
  },
  {
    id: 'door', label: 'Stair door', kind: 'rect',
    x: 66, y: 176, w: 146, h: 254, standX: 232, standY: 540,
  },
  {
    // Appears only after Brine knocks it off the shelf.
    id: 'key', label: 'Brass key', kind: 'circle',
    x: 1012, y: 470, r: 26, standX: 1012, standY: 540, hiddenUntil: 'keyDropped',
  },
];

/** The two inventory objects. Exactly two: the whole puzzle hangs on them. */
export const ITEMS = {
  oil: { id: 'oil', name: 'Oil can', blurb: 'Grandmother\u2019s oil, for the lantern.' },
  key: { id: 'key', name: 'Brass key', blurb: 'Cold, heavy — it opens the stair door.' },
};

/** Seconds a hint bubble stays on screen after an action that teaches a rule. */
export const HINT_SECONDS = 4;
