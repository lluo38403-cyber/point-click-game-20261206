// The Last Lantern — the world: what is true, what Mira carries, what happens.
//
// One file, one job: every rule of the little puzzle lives here as plain data and
// small functions, so the painter and the input code never decide the story.
//
// The puzzle in one line: oil the lantern, light it on its own flint wheel, and
// open the stair door with the brass key — but the key sits on the high shelf, and
// only Brine the cat can reach it. Brine remembers being petted, and says so.

import { SPOTS } from './config.js';

/** A fresh game. Nothing is read from storage: every run starts alike. */
export function newGame() {
  return {
    phase: 'title', // title | play | win
    mira: { x: 500, y: 540, dir: 1, moving: false },
    destination: null, // {x, y, then: {kind, id, item} | null}
    oil: false,
    key: false,
    dropped: false, // the brass key has been knocked off the shelf
    cupboard: false, // the cupboard stands open
    filled: false, // the lantern has oil in it
    lit: false, // the lantern is burning
    door: false, // the stair door stands open
    petted: false, // Brine has been petted at least once
    petCount: 0, // how many times Brine has been petted since the first
    won: false,
    taps: 0,
    beganAt: 0, // ms, set when the title is dismissed
    endedAt: 0,
    hover: null, // id of the spot under the mouse, or null
    chosen: null, // 'oil' | 'key' | null — the selected inventory item
    hints: true, // sparkle markers over usable spots
    tip: '',
    tipUntil: 0,
  };
}

/** The spots the player can actually click right now (the key hides until it drops). */
export function usableSpots(g) {
  return SPOTS.filter((s) => !s.visibleWhen || g[s.visibleWhen]);
}

/** The two inventory slots, in order, with what each one holds right now. */
export function packSlots(g) {
  return [
    { item: 'oil', held: g.oil },
    { item: 'key', held: g.key },
  ];
}

/** One dialogue line: who says it, and the words. The cat speaks in captions. */
export function sayLine(who, text) {
  return { speaker: who, text };
}

/** What Brine says on later pets — he cycles them, and never repeats the first meow. */
const PET_LINES = [
  'Brine purrs like a tiny engine, then pretends he did you no favour at all.',
  'Brine has decided the rug is his, the attic is his, and you are his.',
  'Brine blinks slowly at you. In cat, that is a sonnet.',
];

/**
 * What happens when Mira reaches a spot and uses it — or uses a chosen item on it.
 * Returns { lines, sfx }: lines go to the dialogue bar, sfx names a sound.
 * Using an item on the wrong thing is always a gentle refusal, never a dead end.
 */
export function applyUse(g, spotId, item) {
  const lines = [];
  let sfx = 'click';

  // --- Using a carried item on a spot ----------------------------------------
  if (item === 'oil') {
    if (spotId === 'lantern') {
      if (g.filled) {
        lines.push(sayLine('Mira', 'Already full to the brim. The wick is drinking it in.'));
      } else {
        g.filled = true;
        sfx = 'pour';
        lines.push(sayLine('Mira', 'Oil in, wick trimmed. One strike of the flint wheel and she’ll burn.'));
      }
      return { lines, sfx };
    }
    lines.push(sayLine('Mira', 'Oil belongs in the lantern, not on that. The attic has standards.'));
    return { lines, sfx: 'deny' };
  }
  if (item === 'key') {
    if (spotId === 'door') {
      if (g.door) {
        lines.push(sayLine('Mira', 'Already open — the stairs are waiting.'));
      } else {
        g.door = true;
        sfx = 'creak';
        lines.push(sayLine('Mira', 'The brass key turns like it was made for this door. Because it was.'));
        if (!g.lit) {
          lines.push(sayLine('Mira', 'But the lantern is still dark. Light first — the Wren needs the beam, not just an open door.'));
        }
      }
      return { lines, sfx };
    }
    lines.push(sayLine('Mira', 'That key opens one door in this house, and this isn’t it.'));
    return { lines, sfx: 'deny' };
  }

  // --- Plain clicks ------------------------------------------------------------
  switch (spotId) {
    case 'lantern': {
      if (g.lit) {
        lines.push(sayLine('Mira', 'There she burns — warm as a hearth, bright as a promise. Now the door.'));
      } else if (g.filled) {
        g.lit = true;
        sfx = 'strike';
        lines.push(sayLine('Mira', 'The flint wheel catches — and the storm lantern wakes up, gold as sunrise.'));
        lines.push(sayLine('Mira', 'The beam is ready. Now the door, before the Wren reaches the rocks.'));
      } else {
        lines.push(sayLine('Mira', 'The storm lantern. Bone dry — the wick hasn’t tasted oil in a month.'));
        lines.push(sayLine('Mira', 'Grandmother kept the oil in the cupboard. If the mice left any.'));
      }
      break;
    }
    case 'window': {
      if (g.lit) {
        lines.push(sayLine('Mira', 'The beam cuts the dark like a knife through butter. The Wren will see us now.'));
      } else {
        lines.push(sayLine('Mira', 'The sea is black as ink. Somewhere out there, the Wren is feeling for the shore.'));
      }
      break;
    }
    case 'cupboard': {
      if (!g.cupboard) {
        g.cupboard = true;
        g.oil = true;
        sfx = 'pickup';
        lines.push(sayLine('Mira', 'There — Grandmother’s oil can, behind the jam pots. Still half full.'));
        lines.push(sayLine('Mira', 'Oil can in the bag. The lantern is thirsty.'));
      } else {
        lines.push(sayLine('Mira', 'Empty but for dust and one very smug mouse.'));
      }
      break;
    }
    case 'cat': {
      if (!g.petted) {
        g.petted = true;
        g.dropped = true;
        sfx = 'purr';
        lines.push(sayLine('Brine', 'Mrrp.'));
        lines.push(sayLine('Mira', 'You knew where the key was all along, didn’t you, you furry little traitor?'));
        lines.push(sayLine('Mira', 'Brine leaps to the shelf — and the brass key comes clattering down!'));
      } else {
        lines.push(sayLine('Mira', PET_LINES[g.petCount % PET_LINES.length]));
        g.petCount += 1;
      }
      break;
    }
    case 'shelf': {
      if (g.dropped) {
        lines.push(sayLine('Mira', 'The key is gone from here — thanks to a cat with no respect for gravity.'));
      } else {
        lines.push(sayLine('Mira', 'The top shelf. Far too high — unless I grow six inches, or find a ladder with ambitions.'));
        lines.push(sayLine('Mira', 'Something brass glints up there, just out of reach.'));
      }
      break;
    }
    case 'key': {
      if (g.key) {
        // The key spot stays clickable while it lies on the floor; once it is
        // in the bag, clicking the empty floorboards says so instead of
        // replaying the pickup line.
        lines.push(sayLine('Mira', 'Already in the bag. Cold, heavy, and mine.'));
        break;
      }
      g.key = true;
      sfx = 'pickup';
      lines.push(sayLine('Mira', 'The brass key! Cold, heavy, and exactly where Brine left it. Good cat. Mostly.'));
      break;
    }
    case 'rug': {
      lines.push(sayLine('Mira', 'Grandmother’s rug. Every thread of it remembers her feet.'));
      break;
    }
    case 'stove': {
      lines.push(sayLine('Mira', 'The stove ticks as it cools. Its embers could light a candle —'));
      lines.push(sayLine('Mira', '— but the lantern has its own flint wheel. It only needs oil first.'));
      break;
    }
    case 'door': {
      if (g.door) {
        if (g.lit) {
          lines.push(sayLine('Mira', 'Up the stairs, lantern high. The beam finds the sea —'));
        } else {
          lines.push(sayLine('Mira', 'The stairs are open, but the lantern is dark. Light it first.'));
        }
      } else {
        sfx = 'rattle';
        lines.push(sayLine('Mira', 'Locked. The stair door only answers to the brass key, and the brass key is… somewhere.'));
      }
      break;
    }
    default:
      lines.push(sayLine('Mira', 'Nothing to do with that — for now.'));
  }
  return { lines, sfx };
}

/** The win check runs after every action: a lit lantern plus an open door wins. */
export function maybeWin(g) {
  if (!g.won && g.lit && g.door) {
    g.won = true;
    g.endedAt = Date.now();
    g.phase = 'win';
    return true;
  }
  return false;
}

/** Whole seconds since the title was dismissed, for the win screen's tally. */
export function secondsPlayed(g) {
  if (!g.beganAt) return 0;
  const end = g.endedAt || Date.now();
  return Math.max(0, Math.round((end - g.beganAt) / 1000));
}

/** The opening lines, spoken when the title is dismissed. */
export function openingLines() {
  return [
    sayLine('Mira', 'The Wren is due before midnight, and the great light is dark.'),
    sayLine('Mira', 'Oil, key, flame — in that order, if the attic cooperates.'),
  ];
}
