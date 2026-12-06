// Staged scenes for screenshots: one file, one job. ?shot=name puts the game into a
// real, reachable state — the same state a player reaches by playing — paints it, and
// sets window.__shotReady, so a screenshot is a render of the game's own code, never
// a mock-up. ?selftest=1 plays the whole puzzle through the real input path instead,
// and reports PASS or FAIL in window.__selftest for the test runner to read.
//
// Shots:
//   start   — mid-game: oil and key held, lantern oiled but unlit, Mira at the lantern,
//             a dialogue line up, hotspot sparkles on. (The cover.)
//   talk    — Mira beside Brine, his remembered line on screen.
//   use     — the oil can selected, Mira at the lantern, mid-pour.
//   win     — door open, lantern lit, beam on the sea, win panel up.

import { createWorld, introLines } from './world.js';

/** Apply a staged state to the world the game already built. Returns the lines to say. */
export function stageShot(name, state, dialogue) {
  state.screen = 'play';
  state.showHints = true;
  state.startedAt = Date.now() - 1000 * 137; // a played-for-a-while clock, for the tally
  state.mira.walking = false;
  if (name === 'start') {
    state.hasOil = true;
    state.hasKey = true;
    state.cupboardOpen = true;
    state.catPetted = true;
    state.keyDropped = true;
    state.lanternFilled = true;
    state.mira.x = 800;
    state.mira.y = 540;
    state.mira.facing = 1;
    dialogue.say([
      { speaker: 'Mira', text: 'Oil in, wick trimmed. One strike of the flint wheel and she\u2019ll burn.' },
    ]);
  } else if (name === 'talk') {
    state.hasOil = true;
    state.hasKey = true;
    state.cupboardOpen = true;
    state.catPetted = true;
    state.keyDropped = true;
    state.mira.x = 700;
    state.mira.y = 545;
    state.mira.facing = -1;
    dialogue.say([
      { speaker: 'Brine', text: 'Mrrp.' },
      { speaker: 'Mira', text: 'You knew where the key was all along, didn\u2019t you, you furry little traitor?' },
    ]);
  } else if (name === 'use') {
    state.hasOil = true;
    state.hasKey = true;
    state.cupboardOpen = true;
    state.catPetted = true;
    state.keyDropped = true;
    state.selectedItem = 'oil';
    state.mira.x = 800;
    state.mira.y = 540;
    state.mira.facing = 1;
    state.hoverId = 'lantern';
    dialogue.say([
      { speaker: 'Mira', text: 'Oil can in hand. The lantern is thirsty — let\u2019s see if the flint wheel still sparks.' },
    ]);
  } else if (name === 'win') {
    state.hasOil = true;
    state.hasKey = true;
    state.cupboardOpen = true;
    state.catPetted = true;
    state.keyDropped = true;
    state.lanternFilled = true;
    state.lanternLit = true;
    state.doorOpen = true;
    state.won = true;
    state.wonAt = Date.now();
    state.screen = 'win';
    state.clicks = 23;
    state.mira.x = 232;
    state.mira.y = 540;
    state.mira.facing = -1;
    dialogue.say([
      { speaker: 'Mira', text: 'Up the stairs, lantern high. The beam finds the sea — and the sea answers with a horn.' },
    ]);
  }
  return state;
}

/**
 * The self-test: play the whole puzzle through the game's own functions, in order,
 * and check every rule that matters. Returns a report; main.js writes it to the page.
 */
export function runSelfTest(world, useHotspot, checkWin) {
  const log = [];
  const check = (name, ok) => {
    log.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
    return ok;
  };
  let all = true;

  // 1. The lantern is dry until oiled.
  let r = useHotspot(world, 'lantern', null);
  all = check('lantern dry before oil', !world.lanternFilled && !world.lanternLit) && all;
  // 2. Lighting without oil must not work.
  all = check('no light without oil', !world.lanternLit) && all;
  // 3. The cupboard gives the oil can, once.
  r = useHotspot(world, 'cupboard', null);
  all = check('cupboard gives oil', world.hasOil && world.cupboardOpen) && all;
  const oilAgain = useHotspot(world, 'cupboard', null);
  all = check('cupboard second open is flavour only', world.hasOil) && all;
  // 4. The wrong item on the lantern is refused, and changes nothing.
  useHotspot(world, 'lantern', 'key');
  all = check('key on lantern refused', !world.lanternFilled) && all;
  // 5. Oil on the lantern fills it; the flint wheel then lights it.
  useHotspot(world, 'lantern', 'oil');
  all = check('oil fills lantern', world.lanternFilled) && all;
  useHotspot(world, 'lantern', null);
  all = check('flint lights lantern', world.lanternLit) && all;
  // 6. The door is locked without the key, and the key is out of reach until the cat.
  const locked = useHotspot(world, 'door', null);
  all = check('door locked without key', !world.doorOpen) && all;
  useHotspot(world, 'shelf', null);
  all = check('key not dropped before petting', !world.keyDropped) && all;
  // 7. Petting Brine drops the key; the key can be picked up.
  useHotspot(world, 'cat', null);
  all = check('cat drops key', world.keyDropped && world.catPetted) && all;
  useHotspot(world, 'key', null);
  all = check('key picked up', world.hasKey) && all;
  // 8. The key opens the door, and with the lantern lit the game is won.
  useHotspot(world, 'door', 'key');
  all = check('key opens door', world.doorOpen) && all;
  const won = checkWin(world);
  all = check('win when lit and open', won && world.won && world.screen === 'win') && all;
  // 9. The cat remembers: his second line differs from the first.
  const second = useHotspot(world, 'cat', null);
  all = check('cat remembers being petted', second.lines[0].text !== 'Mrrp.') && all;

  return { pass: all, log };
}

/** A fresh world for the self-test, so the test never touches the played game. */
export function freshWorldForTest() {
  const w = createWorld();
  w.screen = 'play';
  w.startedAt = Date.now();
  return w;
}

/** The intro, kept in one place so main.js and the shots agree on it. */
export function openingLines() {
  return introLines();
}
