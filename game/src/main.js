// Boot and the one loop: one file, one job. It wires the world, the painter, the
// input, the dialogue bar, the inventory strip and the sounds together, and
// advances Mira in fixed 1/60 s steps — walking first, acting the moment she
// arrives.
//
// ?shot=start|talk|use|win stages a scene for a screenshot and sets
// window.__shotReady; ?selftest=1 plays the puzzle through and writes
// window.__selftest. The title screen waits for a click; the win screen tallies
// time and clicks and offers a fresh game.

import { FLOOR_Y0, FLOOR_Y1, HINT_MS, WALK_PX_S } from './config.js';
import { applyUse, maybeWin, newGame, openingLines, secondsPlayed } from './world.js';
import { createPainter } from './render.js';
import { bindInput } from './input.js';
import { createTalker } from './dialogue.js';
import { createStrip } from './inventory.js';
import { createSfx } from './audio.js';
import { freshTestGame, runSelfTest, stageScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const titleEl = document.getElementById('title');
const winEl = document.getElementById('win');
const helpEl = document.getElementById('help');
const dialogueBar = document.getElementById('dialogue');
const speakerEl = document.getElementById('speaker');
const dialogueText = document.getElementById('dialogue-text');
const hintEl = document.getElementById('hint');
const inventoryEl = document.getElementById('inventory');
const winStats = document.getElementById('win-stats');
const winTitle = document.getElementById('win-title');

const g = newGame();
const painter = createPainter(canvas);
const sfx = createSfx();
const talker = createTalker(speakerEl, dialogueText, dialogueBar, statusEl);
const strip = createStrip(inventoryEl, (item) => pickItem(item));

/** The inventory strip and the top-bar labels, kept honest after every change. */
function refreshChrome() {
  strip.refresh(g);
  const muteBtn = document.getElementById('mute-btn');
  muteBtn.textContent = sfx.muted ? '🔇 Sound off' : '🔊 Sound on';
  muteBtn.setAttribute('aria-pressed', String(!sfx.muted));
  document.getElementById('hints-btn').textContent = g.hints ? '✦ Hints on' : '✦ Hints off';
}

/** Pick an item up, or put it back down. Only held items can be picked. */
function pickItem(item) {
  if (item === 'oil' && !g.oil) return;
  if (item === 'key' && !g.key) return;
  if (item === null) {
    if (g.chosen === null) return;
    g.chosen = null;
  } else {
    g.chosen = g.chosen === item ? null : item;
  }
  sfx.play('click');
  refreshChrome();
}

/** Show a one-line hint above the dialogue bar for a few seconds. */
function showTip(text) {
  hintEl.textContent = text;
  hintEl.classList.add('show');
  g.tipUntil = performance.now() + HINT_MS;
}

/** Run one action's outcome: sounds, lines, the win check, the chrome. */
function resolveAction(result) {
  sfx.play(result.sfx);
  if (result.lines.length > 0) talker.say(result.lines);
  g.chosen = null;
  if (maybeWin(g)) {
    sfx.play('win');
    showWinPanel();
  }
  refreshChrome();
}

/** Mira walks to (x, y); when she arrives, `then` fires (a use, or nothing). */
function walkTo(x, y, then) {
  g.destination = {
    x,
    y: Math.max(FLOOR_Y0, Math.min(FLOOR_Y1, y)),
    then,
  };
  g.mira.moving = true;
  g.mira.dir = x >= g.mira.x ? 1 : -1;
}

bindInput(canvas, g, {
  onHover: () => {},
  onWalkTo: (x, y, then) => {
    sfx.unlock();
    walkTo(x, y, then);
  },
  onPick: (item) => pickItem(item),
  onHelp: () => helpEl.classList.toggle('hidden'),
  onMute: () => {
    sfx.toggleMute();
    refreshChrome();
  },
});

// ---- overlays ---------------------------------------------------------------------
function showWinPanel() {
  const secs = secondsPlayed(g);
  const mins = Math.floor(secs / 60);
  const rest = secs % 60;
  winTitle.textContent = 'The beam is lit — the Wren is safe!';
  winStats.textContent = `Mira lit the lantern and opened the stairs in ${mins}:${String(rest).padStart(2, '0')} ` +
    `and ${g.taps} clicks, with a little help from a cat.`;
  winEl.classList.remove('hidden');
}

function dismissTitle() {
  if (g.phase !== 'title') return;
  sfx.unlock();
  sfx.play('pickup');
  g.phase = 'play';
  g.beganAt = Date.now();
  titleEl.classList.add('hidden');
  talker.say(openingLines());
  showTip('Click the floor to walk. Click something shiny to use it.');
  refreshChrome();
}

titleEl.addEventListener('click', dismissTitle);
document.getElementById('begin-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  dismissTitle();
});
// Enter or Space on the title screen starts the game too, for keyboard players.
document.addEventListener('keydown', (ev) => {
  if (g.phase !== 'title') return;
  if (ev.key === 'Enter' || ev.key === ' ') {
    ev.preventDefault();
    dismissTitle();
  }
});
document.getElementById('again-btn').addEventListener('click', () => {
  window.location.search = '';
});
document.getElementById('help-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  sfx.unlock();
  helpEl.classList.toggle('hidden');
});
document.getElementById('close-help').addEventListener('click', () => helpEl.classList.add('hidden'));
document.getElementById('hints-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  g.hints = !g.hints;
  refreshChrome();
});
document.getElementById('mute-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  sfx.unlock();
  sfx.toggleMute();
  refreshChrome();
});
dialogueBar.addEventListener('click', () => talker.poke());

// ---- the loop ------------------------------------------------------------------------
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function step(dt) {
  // Walking: ease toward the destination; arrive, then act at once.
  if (g.destination) {
    const m = g.mira;
    const dx = g.destination.x - m.x;
    const dy = g.destination.y - m.y;
    const dist = Math.hypot(dx, dy);
    const move = WALK_PX_S * dt;
    if (dist <= Math.max(move, 6)) {
      m.x = g.destination.x;
      m.y = g.destination.y;
      m.moving = false;
      const then = g.destination.then;
      g.destination = null;
      if (then && then.kind === 'use') {
        resolveAction(applyUse(g, then.id, then.item ?? null));
      }
    } else {
      m.x += (dx / dist) * move;
      m.y += (dy / dist) * move;
      m.dir = dx >= 0 ? 1 : -1;
      m.moving = true;
    }
  }
  if (g.tipUntil && performance.now() > g.tipUntil) {
    hintEl.classList.remove('show');
    g.tipUntil = 0;
  }
}

function frame(now) {
  const dtMs = Math.min(250, now - last);
  last = now;
  acc += dtMs / 1000;
  while (acc >= STEP) {
    step(STEP);
    acc -= STEP;
  }
  talker.update(now);
  painter.paint(g, now, { frozen: Boolean(shotName) });
  if (!shotName && !selftest) requestAnimationFrame(frame);
}

// ---- staged shots and the self-test -----------------------------------------------------
if (selftest) {
  const report = runSelfTest(freshTestGame(), applyUse, maybeWin);
  window.__selftest = report;
  document.title = report.pass ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = report.log.join('\n');
  document.body.appendChild(pre);
  painter.paint(g, 1200, { frozen: true });
} else if (shotName) {
  // A staged scene is already playing: the title never shows in a screenshot.
  titleEl.classList.add('hidden');
  helpEl.classList.add('hidden');
  stageScene(shotName, g, talker);
  if (shotName === 'win') showWinPanel();
  refreshChrome();
  // Paint twice (fonts, layout), fast-forward the typewriter to the last queued
  // line, and announce readiness for the screenshot.
  painter.paint(g, 1200, { frozen: true });
  requestAnimationFrame(() => {
    for (let i = 0; i < 400; i += 1) talker.update(1200 + i * 100);
    painter.paint(g, 1200, { frozen: true });
    window.__shotReady = true;
  });
} else {
  refreshChrome();
  requestAnimationFrame(frame);
}
