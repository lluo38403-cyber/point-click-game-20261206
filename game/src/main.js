// main.js — 游戏入口模块。
// 启动、每秒 60 步的固定步进循环（先走路、再执行动作）、遮罩按钮接线。
// 调试地址参数：?selftest=1 跑自检并在标题显示通过/失败；
// ?shot=<场景名> 直接摆拍该场景（opening / dialogue / use / win）。

import { CANVAS_W, CANVAS_H, WALK_SPEED, INTERACT_RADIUS } from './config.js';
import { createGame, interact, availableHotspots, openingLines, elapsedSeconds } from './world.js';
import { drawScene } from './render.js';
import { hitHotspot, clampPoint, bindKeyboard } from './input.js';
import { DialogueBox } from './dialogue.js';
import { renderInventory, selectSlot } from './inventory.js';
import { play, setMuted, ensureAudio } from './audio.js';
import { stageShot, runSelftest } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const state = createGame();
window.__game = state; // 调试用：控制台可直接看状态

const dialogueBox = new DialogueBox(
  document.getElementById('speaker'),
  document.getElementById('line')
);
const inventoryBar = document.getElementById('inventory');
const statusEl = document.getElementById('status');
const titleOverlay = document.getElementById('titleOverlay');
const helpOverlay = document.getElementById('helpOverlay');
const winOverlay = document.getElementById('winOverlay');

let lastInventorySig = '';
let lastStatusSecond = -1;
let winShown = false;

function inventorySignature() {
  return `${state.inventory.join(',')}|${state.selected || ''}`;
}

function refreshInventory() {
  const sig = inventorySignature();
  if (sig === lastInventorySig) return;
  lastInventorySig = sig;
  renderInventory(inventoryBar, state, (index) => {
    selectSlot(state, index);
    refreshInventory();
  });
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function showWin() {
  if (winShown) return;
  winShown = true;
  document.getElementById('winTime').textContent = formatTime(elapsedSeconds(state));
  document.getElementById('winClicks').textContent = String(state.clicks);
  winOverlay.hidden = false;
  play('win');
}

function hideOverlays() {
  titleOverlay.hidden = true;
  helpOverlay.hidden = true;
}

function startGame() {
  if (state.started) return;
  ensureAudio();
  hideOverlays();
  state.started = true;
  state.startedAt = Date.now();
  openingLines(state);
  // 让画布拿到键盘焦点，数字键选物品立刻生效。
  canvas.tabIndex = 0;
  canvas.focus();
}

// 走到走近点后执行的动作：按结果播不同的音效。
function doAction(hotspotId) {
  const wasLit = state.lanternLit;
  const wasOpen = state.doorOpen;
  const hadOil = state.hasOil;
  const hadKey = state.hasKey;
  const result = interact(state, hotspotId);
  if (hotspotId === 'cupboard' && !hadOil && state.hasOil) play('pickup');
  else if (hotspotId === 'cat' && state.catPetted) play('meow');
  else if (hotspotId === 'droppedKey' && !hadKey && state.hasKey) play('pickup');
  else if (hotspotId === 'lantern' && !wasLit && state.lanternLit) play('light');
  else if (hotspotId === 'door' && !wasOpen && state.doorOpen) play('door');
  else if (result && result.ok === false) play('refuse');
  refreshInventory();
  if (state.won) showWin();
}

// 固定步进：先走路，走到了再执行挂起的动作。
function stepMove(dt) {
  const m = state.mira;
  const dx = m.tx - m.x;
  const dy = m.ty - m.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 3) {
    m.x = m.tx;
    m.y = m.ty;
    m.moving = false;
    if (state.pendingAction) {
      const action = state.pendingAction;
      state.pendingAction = null;
      doAction(action);
    }
    return;
  }
  const nx = (dx / dist) * WALK_SPEED * dt;
  const ny = (dy / dist) * WALK_SPEED * dt;
  m.x += Math.abs(nx) > Math.abs(dx) ? dx : nx;
  m.y += Math.abs(ny) > Math.abs(dy) ? dy : ny;
  m.face = dx >= 0 ? 1 : -1;
  m.moving = true;
  m.stepTimer += dt;
  if (m.stepTimer > 0.38) {
    m.stepTimer = 0;
    play('footstep');
  }
}

// 画布点按：点中热点先走过去再互动；点地板只走路。
canvas.addEventListener('pointerdown', (e) => {
  if (!state.started || state.won) return;
  ensureAudio();
  state.clicks += 1;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) * canvas.width) / rect.width;
  const y = ((e.clientY - rect.top) * canvas.height) / rect.height;
  const hot = hitHotspot(x, y, availableHotspots(state));
  if (hot) {
    state.mira.tx = hot.walkX;
    state.mira.ty = hot.walkY;
    state.pendingAction = hot.id;
    // 已经站在走近点附近：不用等走路，直接互动。
    const d = Math.hypot(hot.walkX - state.mira.x, hot.walkY - state.mira.y);
    if (d <= INTERACT_RADIUS) {
      state.mira.x = hot.walkX;
      state.mira.y = hot.walkY;
      state.pendingAction = null;
      doAction(hot.id);
    }
  } else {
    const p = clampPoint(x, y);
    state.mira.tx = p.x;
    state.mira.ty = p.y;
    state.pendingAction = null;
  }
});

// 点对话栏快进台词。
document.getElementById('dialogue').addEventListener('click', () => {
  dialogueBox.skip();
});

// 顶部栏：提示开关、静音、帮助。
document.getElementById('hintToggle').addEventListener('change', (e) => {
  state.hintsOn = e.target.checked;
});
const muteBtn = document.getElementById('muteBtn');
function toggleMute() {
  setMuted(!state.muted);
  state.muted = !state.muted;
  muteBtn.textContent = state.muted ? '取消静音' : '静音';
  muteBtn.setAttribute('aria-pressed', String(state.muted));
}
muteBtn.addEventListener('click', toggleMute);
document.getElementById('helpBtn').addEventListener('click', () => {
  helpOverlay.hidden = false;
});
document.getElementById('closeHelpBtn').addEventListener('click', () => {
  helpOverlay.hidden = true;
});
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('againBtn').addEventListener('click', () => {
  window.location.reload();
});

// 键盘：数字 1/2 选物品，Esc 先关帮助、否则放下物品，
// H 开关帮助，M 静音，回车/空格在标题屏开始。
bindKeyboard({
  selectSlot(index) {
    if (!state.started) return;
    selectSlot(state, index);
    refreshInventory();
  },
  escape() {
    if (!helpOverlay.hidden) {
      helpOverlay.hidden = true;
      return;
    }
    if (state.selected) {
      state.selected = null;
      refreshInventory();
    }
  },
  toggleHelp() {
    helpOverlay.hidden = !helpOverlay.hidden;
  },
  toggleMute() {
    toggleMute();
  },
  confirm() {
    if (!state.started) startGame();
  },
});

// 主循环：固定步进 1/60 秒走路 + 每帧渲染；对话用真实帧间隔推进。
const STEP = 1 / 60;
let lastTime = performance.now();
let accumulator = 0;
function frame(now) {
  const frameDt = Math.min(0.1, (now - lastTime) / 1000); // 切后台回来不跳变
  lastTime = now;
  if (state.started && !state.won) {
    accumulator += frameDt;
    while (accumulator >= STEP) {
      stepMove(STEP);
      accumulator -= STEP;
    }
  }
  dialogueBox.pump(state);
  dialogueBox.update(frameDt);
  refreshInventory();
  const sec = elapsedSeconds(state);
  if (sec !== lastStatusSecond) {
    lastStatusSecond = sec;
    statusEl.textContent = state.started
      ? `已用 ${formatTime(sec)} · 点击 ${state.clicks} 次 · 点物品与 Mira 互动，H 打开帮助，M 静音`
      : '点“开始”进入阁楼。';
  }
  drawScene(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// 调试地址参数：?selftest=1 / ?shot=<场景名>
const params = new URLSearchParams(window.location.search);
if (params.get('selftest') === '1') {
  const result = runSelftest();
  const passed = result.results.filter((r) => r.ok).length;
  const total = result.results.length;
  const el = document.getElementById('selftestResult');
  el.textContent = result.pass
    ? `自检通过 ${passed}/${total}`
    : `自检失败 ${passed}/${total}`;
  el.hidden = false;
  window.__selftest = result;
  document.title = result.pass ? '自检通过 · The Last Lantern' : '自检失败 · The Last Lantern';
}
const shotName = params.get('shot');
if (shotName) {
  if (stageShot(state, shotName)) {
    hideOverlays();
    state.started = true;
    if (state.startedAt === 0) state.startedAt = Date.now();
    if (state.won) showWin();
  }
}
