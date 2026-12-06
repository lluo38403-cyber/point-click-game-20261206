// Boot and the one loop: one file, one job. It wires the world, the painter, the input,
// the dialogue bar, the inventory strip and the sounds together, and advances Mira in
// fixed 1/60 s steps — walking first, acting the moment she arrives.
//
// ?seed is ignored (the paint seed is fixed); ?shot=start|talk|use|win stages a scene
// for a screenshot and sets window.__shotReady; ?selftest=1 plays the puzzle through
// and writes window.__selftest. The title screen waits for a click; the win screen
// tallies time and clicks and offers a fresh game.

import { FLOOR_BOTTOM, FLOOR_TOP, WALK_SPEED } from './config.js';
import { createWorld, checkWin, elapsedSeconds, introLines, useHotspot } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createDialogue } from './dialogue.js';
import { createInventory } from './inventory.js';
import { createAudio } from './audio.js';
import { freshWorldForTest, runSelfTest, stageShot } from './shots.js';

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

const state = createWorld();
const renderer = createRenderer(canvas);
const audio = createAudio();
const dialogue = createDialogue(speakerEl, dialogueText, dialogueBar, statusEl);
const inventory = createInventory(inventoryEl, (itemId) => selectItem(itemId));

/** The inventory strip and the hint line, kept honest after every change. */
function refreshChrome() {
  inventory.refresh(state);
  const muteBtn = document.getElementById('mute-btn');
  muteBtn.textContent = audio.muted ? '🔇 Sound off' : '🔊 Sound on';
  muteBtn.setAttribute('aria-pressed', String(!audio.muted));
  document.getElementById('hints-btn').textContent = state.showHints ? '✦ Hints on' : '✦ Hints off';
}

/** Pick an item up, or put it back down. Only held items can be picked. */
function selectItem(itemId) {
  if (itemId === 'oil' && !state.hasOil) return;
  if (itemId === 'key' && !state.hasKey) return;
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  audio.play('click');
  refreshChrome();
}

/** Show a one-line hint above the dialogue bar for a few seconds. */
function showHint(text) {
  hintEl.textContent = text;
  hintEl.classList.add('show');
  state.hintUntil = performance.now() + 4000;
}

/** Run one action's outcome: sounds, lines, the win check, the chrome. */
function applyAction(result) {
  audio.play(result.sfx);
  if (result.lines.length > 0) dialogue.say(result.lines);
  state.selectedItem = null;
  if (checkWin(state)) {
    audio.play('win');
    showWin();
  }
  refreshChrome();
}

/** Mira walks to (x, y); when she arrives, `then` fires (a use, or nothing). */
function walkTo(x, y, then) {
  state.walkTarget = { x, y: Math.max(FLOOR_TOP, Math.min(FLOOR_BOTTOM, y)), then };
  state.mira.walking = true;
  state.mira.facing = x >= state.mira.x ? 1 : -1;
}

const input = createInput(canvas, state, {
  onHover: () => {},
  onWalkTo: (x, y, then) => {
    audio.unlock();
    walkTo(x, y, then);
  },
  onSelectItem: (itemId) => selectItem(itemId),
  onHelp: () => helpEl.classList.toggle('hidden'),
  onMute: () => {
    audio.toggleMute();
    refreshChrome();
  },
});

// ---- overlays ---------------------------------------------------------------------
function showWin() {
  const secs = elapsedSeconds(state);
  const mins = Math.floor(secs / 60);
  const rest = secs % 60;
  winTitle.textContent = 'The beam is lit — the Wren is safe!';
  winStats.textContent = `Mira lit the lantern and opened the stairs in ${mins}:${String(rest).padStart(2, '0')} ` +
    `and ${state.clicks} clicks, with a little help from a cat.`;
  winEl.classList.remove('hidden');
}

function dismissTitle() {
  if (state.screen !== 'title') return;
  audio.unlock();
  audio.play('pickup');
  state.screen = 'play';
  state.startedAt = Date.now();
  titleEl.classList.add('hidden');
  dialogue.say(introLines());
  showHint('Click the floor to walk. Click something shiny to use it.');
  refreshChrome();
}

titleEl.addEventListener('click', dismissTitle);
document.getElementById('begin-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  dismissTitle();
});
document.getElementById('again-btn').addEventListener('click', () => {
  window.location.search = '';
});
document.getElementById('help-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  audio.unlock();
  helpEl.classList.toggle('hidden');
});
document.getElementById('close-help').addEventListener('click', () => helpEl.classList.add('hidden'));
document.getElementById('hints-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  state.showHints = !state.showHints;
  refreshChrome();
});
document.getElementById('mute-btn').addEventListener('click', (ev) => {
  ev.stopPropagation();
  audio.unlock();
  audio.toggleMute();
  refreshChrome();
});
dialogueBar.addEventListener('click', () => dialogue.poke());

// ---- the loop ------------------------------------------------------------------------
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function step(dt) {
  // Walking: ease toward the target; arrive, then act at once.
  if (state.walkTarget) {
    const m = state.mira;
    const dx = state.walkTarget.x - m.x;
    const dy = state.walkTarget.y - m.y;
    const dist = Math.hypot(dx, dy);
    const move = WALK_SPEED * dt;
    if (dist <= Math.max(move, 6)) {
      m.x = state.walkTarget.x;
      m.y = state.walkTarget.y;
      m.walking = false;
      const then = state.walkTarget.then;
      state.walkTarget = null;
      if (then && then.type === 'use') {
        applyAction(useHotspot(state, then.id, then.item ?? null));
      }
    } else {
      m.x += (dx / dist) * move;
      m.y += (dy / dist) * move;
      m.facing = dx >= 0 ? 1 : -1;
      m.walking = true;
    }
  }
  if (state.hintUntil && performance.now() > state.hintUntil) {
    hintEl.classList.remove('show');
    state.hintUntil = 0;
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
  dialogue.update(now);
  renderer.draw(state, now, { frozen: Boolean(shotName) });
  if (!shotName && !selftest) requestAnimationFrame(frame);
}

// ---- staged shots and the self-test -----------------------------------------------------
if (selftest) {
  const report = runSelfTest(freshWorldForTest(), useHotspot, checkWin);
  window.__selftest = report;
  document.title = report.pass ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  const pre = document.createElement('pre');
  pre.id = 'selftest';
  pre.textContent = report.log.join('\n');
  document.body.appendChild(pre);
  renderer.draw(state, 1200, { frozen: true });
} else if (shotName) {
  // A staged scene is already playing: the title never shows in a screenshot.
  titleEl.classList.add('hidden');
  helpEl.classList.add('hidden');
  stageShot(shotName, state, dialogue);
  if (shotName === 'win') showWin();
  refreshChrome();
  // Paint twice (fonts, layout), fast-forward the typewriter to the last queued
  // line, and announce readiness for the screenshot.
  renderer.draw(state, 1200, { frozen: true });
  requestAnimationFrame(() => {
    for (let i = 0; i < 400; i += 1) dialogue.update(1200 + i * 100);
    renderer.draw(state, 1200, { frozen: true });
    window.__shotReady = true;
  });
} else {
  refreshChrome();
  requestAnimationFrame(frame);
}
