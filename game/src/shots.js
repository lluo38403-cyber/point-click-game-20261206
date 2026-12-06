// Staged scenes for screenshots: one file, one job. ?shot=name puts the game into
// a real, reachable state — the same state a player reaches by playing — paints
// it, and sets window.__shotReady, so a screenshot is a render of the game's own
// code, never a mock-up. ?selftest=1 plays the whole puzzle through the real
// rules instead, and reports PASS or FAIL in window.__selftest for the runner.
//
// Shots:
//   start   — mid-game: oil and key held, lantern oiled but unlit, Mira at the
//             lantern, a dialogue line up, hotspot sparkles on. (The cover.)
//   talk    — Mira beside Brine, his remembered line on screen.
//   use     — the oil can selected, Mira at the lantern, mid-pour.
//   win     — door open, lantern lit, beam on the sea, win panel up.

import { newGame, openingLines } from './world.js';

/** Shared groundwork every staged scene starts from: mid-game, hints on. */
function baseScene(g, talker) {
  g.phase = 'play';
  g.hints = true;
  g.beganAt = Date.now() - 1000 * 137; // a played-for-a-while clock, for the tally
  g.mira.moving = false;
  void talker;
}

/** One setup function per shot name. Each mutates the game in place. */
const SCENES = {
  start(g, talker) {
    baseScene(g, talker);
    g.oil = true;
    g.key = true;
    g.cupboard = true;
    g.petted = true;
    g.dropped = true;
    g.filled = true;
    g.mira.x = 800;
    g.mira.y = 540;
    g.mira.dir = 1;
    talker.say([
      { speaker: 'Mira', text: 'Oil in, wick trimmed. One strike of the flint wheel and she’ll burn.' },
    ]);
  },
  talk(g, talker) {
    baseScene(g, talker);
    g.oil = true;
    g.key = true;
    g.cupboard = true;
    g.petted = true;
    g.dropped = true;
    g.mira.x = 700;
    g.mira.y = 545;
    g.mira.dir = -1;
    g.hover = 'cat';
    talker.say([
      { speaker: 'Brine', text: 'Mrrp.' },
      { speaker: 'Mira', text: 'You knew where the key was all along, didn’t you, you furry little traitor?' },
    ]);
  },
  use(g, talker) {
    baseScene(g, talker);
    g.oil = true;
    g.key = true;
    g.cupboard = true;
    g.petted = true;
    g.dropped = true;
    g.chosen = 'oil';
    g.mira.x = 800;
    g.mira.y = 540;
    g.mira.dir = 1;
    g.hover = 'lantern';
    talker.say([
      { speaker: 'Mira', text: 'Oil can in hand. The lantern is thirsty — let’s see if the flint wheel still sparks.' },
    ]);
  },
  win(g, talker) {
    baseScene(g, talker);
    g.oil = true;
    g.key = true;
    g.cupboard = true;
    g.petted = true;
    g.dropped = true;
    g.filled = true;
    g.lit = true;
    g.door = true;
    g.won = true;
    g.endedAt = Date.now();
    g.phase = 'win';
    g.taps = 23;
    g.mira.x = 232;
    g.mira.y = 540;
    g.mira.dir = -1;
    talker.say([
      { speaker: 'Mira', text: 'Up the stairs, lantern high. The beam finds the sea — and the sea answers with a horn.' },
    ]);
  },
};

/** Apply a staged scene to the game the page already built. Returns false (and
 * warns) for an unknown shot name instead of staging a half-empty scene. */
export function stageScene(name, g, talker) {
  const setup = SCENES[name];
  if (!setup) {
    console.warn(`unknown shot: ${name}`);
    return false;
  }
  setup(g, talker);
  return true;
}

/**
 * The self-test: play the whole puzzle through the game's own rules, in order,
 * and check every rule that matters. Returns a report; main.js writes it to
 * the page.
 */
export function runSelfTest(g, applyUse, maybeWin) {
  const log = [];
  let all = true;
  const check = (name, ok) => {
    log.push(`${ok ? 'PASS' : 'FAIL'} ${name}`);
    all = all && ok;
    return ok;
  };

  // 1. The lantern is dry until oiled; lighting without oil must not work.
  applyUse(g, 'lantern', null);
  check('lantern dry before oil', !g.filled && !g.lit);
  check('no light without oil', !g.lit);
  // 2. The cupboard gives the oil can, once.
  applyUse(g, 'cupboard', null);
  check('cupboard gives oil', g.oil && g.cupboard);
  applyUse(g, 'cupboard', null);
  check('cupboard second open is flavour only', g.oil);
  // 3. The wrong item on the lantern is refused, and changes nothing.
  applyUse(g, 'lantern', 'key');
  check('key on lantern refused', !g.filled);
  // 4. Oil on the lantern fills it; the flint wheel then lights it.
  applyUse(g, 'lantern', 'oil');
  check('oil fills lantern', g.filled);
  applyUse(g, 'lantern', null);
  check('flint lights lantern', g.lit);
  // 5. The door is locked without the key, and the key is out of reach until the cat.
  applyUse(g, 'door', null);
  check('door locked without key', !g.door);
  applyUse(g, 'shelf', null);
  check('key not dropped before petting', !g.dropped);
  // 6. Petting Brine drops the key; the key can be picked up.
  applyUse(g, 'cat', null);
  check('cat drops key', g.dropped && g.petted);
  applyUse(g, 'key', null);
  check('key picked up', g.key);
  // 7. The key opens the door, and with the lantern lit the game is won.
  applyUse(g, 'door', 'key');
  check('key opens door', g.door);
  const won = maybeWin(g);
  check('win when lit and open', won && g.won && g.phase === 'win');
  // 8. The cat remembers: his second line differs from the first.
  const second = applyUse(g, 'cat', null);
  check('cat remembers being petted', second.lines[0].text !== 'Mrrp.');

  return { pass: all, log };
}

/** A fresh game for the self-test, so the test never touches the played game. */
export function freshTestGame() {
  const g = newGame();
  g.phase = 'play';
  g.beganAt = Date.now();
  return g;
}

/** The intro, kept in one place so main.js and the shots agree on it. */
export function openingLinesAgain() {
  return openingLines();
}
