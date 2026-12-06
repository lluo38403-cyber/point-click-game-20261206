// The Last Lantern: the world — what is true, what the player has, and what happens.
// One file, one job: every rule of the little puzzle lives here as plain data and small
// pure-ish functions, so the renderer and the input code never decide the story themselves.
//
// The puzzle, in one line: oil the lantern, light it with its own flint wheel, and open
// the stair door with the brass key — but the key is on the high shelf, and only the cat
// can reach it. Brine remembers being petted, and says so.

import { HOTSPOTS } from './config.js';

/** Fresh state for a new game. Nothing here is read from storage: every run starts alike. */
export function createWorld() {
  return {
    screen: 'title', // title | play | win
    mira: { x: 500, y: 540, facing: 1, walking: false, bob: 0 },
    walkTarget: null, // {x, y, then: {type, id} | null}
    pendingAction: null, // action queued while Mira walks to its stand point
    hasOil: false,
    hasKey: false,
    keyDropped: false,
    cupboardOpen: false,
    lanternFilled: false,
    lanternLit: false,
    doorOpen: false,
    catPetted: false,
    catLinesUsed: 0,
    won: false,
    clicks: 0,
    startedAt: 0, // ms, set when the title is dismissed
    wonAt: 0,
    hoverId: null,
    selectedItem: null, // 'oil' | 'key' | null
    showHints: true, // sparkle markers over usable hotspots
    hint: '',
    hintUntil: 0,
  };
}

/** Hotspots the player can actually click right now (the key hides until Brine drops it). */
export function visibleHotspots(state) {
  return HOTSPOTS.filter((h) => !h.hiddenUntil || state[h.hiddenUntil]);
}

/** The two inventory slots, in order, with what each one holds right now. */
export function inventorySlots(state) {
  return [
    { item: 'oil', held: state.hasOil },
    { item: 'key', held: state.hasKey },
  ];
}

/** One dialogue line: who says it, and the words. The cat speaks in captions. */
export function line(speaker, text) {
  return { speaker, text };
}

/** Brine's remembered lines: he cycles them, and never repeats the first one. */
const CAT_LINES = [
  'Brine purrs like a tiny engine, then pretends he did you no favour at all.',
  'Brine has decided the rug is his, the attic is his, and you are his.',
  'Brine blinks slowly at you. In cat, that is a sonnet.',
];

/**
 * What happens when Mira reaches a hotspot and uses it (or uses a selected item on it).
 * Returns { lines, sfx, state } where lines go to the dialogue bar and sfx names a sound.
 * Using an item on the wrong thing is always a gentle refusal, never a dead end.
 */
export function useHotspot(state, id, itemId) {
  const say = [];
  let sfx = 'click';

  // --- Using an inventory item on a hotspot -------------------------------------
  if (itemId === 'oil') {
    if (id === 'lantern') {
      if (state.lanternFilled) {
        say.push(line('Mira', 'Already full to the brim. The wick is drinking it in.'));
      } else {
        state.lanternFilled = true;
        sfx = 'pour';
        say.push(line('Mira', 'Oil in, wick trimmed. One strike of the flint wheel and she\u2019ll burn.'));
      }
      return { lines: say, sfx };
    }
    say.push(line('Mira', 'Oil belongs in the lantern, not on that. The attic has standards.'));
    return { lines: say, sfx: 'deny' };
  }
  if (itemId === 'key') {
    if (id === 'door') {
      if (state.doorOpen) {
        say.push(line('Mira', 'Already open — the stairs are waiting.'));
      } else {
        state.doorOpen = true;
        sfx = 'creak';
        say.push(line('Mira', 'The brass key turns like it was made for this door. Because it was.'));
        if (!state.lanternLit) {
          say.push(line('Mira', 'But the lantern is still dark. Light first — the Wren needs the beam, not just an open door.'));
        }
      }
      return { lines: say, sfx };
    }
    say.push(line('Mira', 'That key opens one door in this house, and this isn\u2019t it.'));
    return { lines: say, sfx: 'deny' };
  }

  // --- Plain clicks ---------------------------------------------------------------
  switch (id) {
    case 'lantern': {
      if (state.lanternLit) {
        say.push(line('Mira', 'There she burns — warm as a hearth, bright as a promise. Now the door.'));
      } else if (state.lanternFilled) {
        state.lanternLit = true;
        sfx = 'strike';
        say.push(line('Mira', 'The flint wheel catches — and the storm lantern wakes up, gold as sunrise.'));
        say.push(line('Mira', 'The beam is ready. Now the door, before the Wren reaches the rocks.'));
      } else {
        say.push(line('Mira', 'The storm lantern. Bone dry — the wick hasn\u2019t tasted oil in a month.'));
        say.push(line('Mira', 'Grandmother kept the oil in the cupboard. If the mice left any.'));
      }
      break;
    }
    case 'window': {
      if (state.lanternLit) {
        say.push(line('Mira', 'The beam cuts the dark like a knife through butter. The Wren will see us now.'));
      } else {
        say.push(line('Mira', 'The sea is black as ink. Somewhere out there, the Wren is feeling for the shore.'));
      }
      break;
    }
    case 'cupboard': {
      if (!state.cupboardOpen) {
        state.cupboardOpen = true;
        state.hasOil = true;
        sfx = 'pickup';
        say.push(line('Mira', 'There — Grandmother\u2019s oil can, behind the jam pots. Still half full.'));
        say.push(line('Mira', 'Oil can in the bag. The lantern is thirsty.'));
      } else {
        say.push(line('Mira', 'Empty but for dust and one very smug mouse.'));
      }
      break;
    }
    case 'cat': {
      if (!state.catPetted) {
        state.catPetted = true;
        state.keyDropped = true;
        sfx = 'purr';
        say.push(line('Brine', 'Mrrp.'));
        say.push(line('Mira', 'You knew where the key was all along, didn\u2019t you, you furry little traitor?'));
        say.push(line('Mira', 'Brine leaps to the shelf — and the brass key comes clattering down!'));
      } else {
        say.push(line('Mira', CAT_LINES[state.catLinesUsed % CAT_LINES.length]));
        state.catLinesUsed += 1;
      }
      break;
    }
    case 'shelf': {
      if (state.keyDropped) {
        say.push(line('Mira', 'The key is gone from here — thanks to a cat with no respect for gravity.'));
      } else {
        say.push(line('Mira', 'The top shelf. Far too high — unless I grow six inches, or find a ladder with ambitions.'));
        say.push(line('Mira', 'Something brass glints up there, just out of reach.'));
      }
      break;
    }
    case 'key': {
      state.hasKey = true;
      sfx = 'pickup';
      say.push(line('Mira', 'The brass key! Cold, heavy, and exactly where Brine left it. Good cat. Mostly.'));
      break;
    }
    case 'rug': {
      say.push(line('Mira', 'Grandmother\u2019s rug. Every thread of it remembers her feet.'));
      break;
    }
    case 'stove': {
      say.push(line('Mira', 'The stove ticks as it cools. Its embers could light a candle —'));
      say.push(line('Mira', '— but the lantern has its own flint wheel. It only needs oil first.'));
      break;
    }
    case 'door': {
      if (state.doorOpen) {
        if (state.lanternLit) {
          say.push(line('Mira', 'Up the stairs, lantern high. The beam finds the sea —'));
        } else {
          say.push(line('Mira', 'The stairs are open, but the lantern is dark. Light it first.'));
        }
      } else {
        sfx = 'rattle';
        say.push(line('Mira', 'Locked. The stair door only answers to the brass key, and the brass key is\u2026 somewhere.'));
      }
      break;
    }
    default:
      say.push(line('Mira', 'Nothing to do with that — for now.'));
  }
  return { lines: say, sfx };
}

/** The win check runs after every action: lit lantern plus open door means the ship is safe. */
export function checkWin(state) {
  if (!state.won && state.lanternLit && state.doorOpen) {
    state.won = true;
    state.wonAt = Date.now();
    state.screen = 'win';
    return true;
  }
  return false;
}

/** Seconds since the title was dismissed, for the win screen's tally. */
export function elapsedSeconds(state) {
  if (!state.startedAt) return 0;
  const end = state.wonAt || Date.now();
  return Math.max(0, Math.round((end - state.startedAt) / 1000));
}

/** The opening lines, spoken when the title is dismissed. */
export function introLines() {
  return [
    line('Mira', 'The Wren is due before midnight, and the great light is dark.'),
    line('Mira', 'Oil, key, flame — in that order, if the attic cooperates.'),
  ];
}
