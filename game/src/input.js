// Input: one file, one job. The mouse (and the keyboard, for the same verbs)
// drives everything: hover names a spot and bends the cursor, a click walks Mira
// there and then the action answers at once — never a wait, never a walk to
// nowhere.
//
// Clicking a spot queues {kind:'use', id} at its approach point; clicking the
// floor queues a plain walk. Using a chosen inventory item on a spot hands the
// item along, so the same click both walks and uses.

import { FLOOR_Y0, FLOOR_Y1, SPOTS, STAGE_H, STAGE_W } from './config.js';
import { usableSpots } from './world.js';

/** Point-in-shape for every spot kind, in logical stage pixels. */
export function spotAt(g, x, y) {
  for (const s of usableSpots(g)) {
    if (s.shape === 'disc') {
      const dx = x - s.cx;
      const dy = y - s.cy;
      if (dx * dx + dy * dy <= s.r * s.r) return s;
    } else if (s.shape === 'box') {
      if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return s;
    } else if (s.shape === 'oval') {
      const dx = (x - s.cx) / s.rx;
      const dy = (y - s.cy) / s.ry;
      if (dx * dx + dy * dy <= 1) return s;
    }
  }
  return null;
}

/** Where Mira may stand: the floor band, clamped, so a click on the wall still walks. */
export function clampStep(x, y) {
  return {
    x: Math.max(60, Math.min(STAGE_W - 60, x)),
    y: Math.max(FLOOR_Y0, Math.min(FLOOR_Y1, y)),
  };
}

const ITEM_LABELS = { oil: 'oil can', key: 'brass key' };

/**
 * Wire the canvas and the keyboard. Hooks the owner supplies:
 *   onHover(spot|null), onWalkTo(x, y, then), onPick(item|null),
 *   onHelp(), onMute()
 */
export function bindInput(canvas, g, hooks) {
  const tip = document.getElementById('tooltip');

  function toStage(ev) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - box.left) / box.width) * STAGE_W,
      y: ((ev.clientY - box.top) / box.height) * STAGE_H,
    };
  }

  function showTip(ev, text) {
    tip.style.display = 'block';
    tip.textContent = text;
    tip.style.left = `${ev.clientX + 14}px`;
    tip.style.top = `${ev.clientY - 10}px`;
  }

  canvas.addEventListener('mousemove', (ev) => {
    if (g.phase !== 'play') {
      tip.style.display = 'none';
      return;
    }
    const p = toStage(ev);
    const hit = spotAt(g, p.x, p.y);
    g.hover = hit ? hit.id : null;
    hooks.onHover(hit);
    if (hit) {
      canvas.style.cursor = g.chosen ? 'copy' : 'pointer';
      const label = g.chosen ? `Use ${ITEM_LABELS[g.chosen]} on ${hit.name}` : hit.name;
      showTip(ev, label);
    } else {
      canvas.style.cursor = 'default';
      tip.style.display = 'none';
    }
  });

  canvas.addEventListener('mouseleave', () => {
    g.hover = null;
    tip.style.display = 'none';
    hooks.onHover(null);
  });

  canvas.addEventListener('click', (ev) => {
    if (g.phase !== 'play') return;
    g.taps += 1;
    const p = toStage(ev);
    const hit = spotAt(g, p.x, p.y);
    if (hit) {
      // Walk to the approach point, then use it (with the chosen item, if any).
      hooks.onWalkTo(hit.approach.x, hit.approach.y, { kind: 'use', id: hit.id, item: g.chosen });
      return;
    }
    const w = clampStep(p.x, p.y);
    hooks.onWalkTo(w.x, w.y, null);
  });

  // Keyboard mirrors the mouse: 1/2 pick an item, Esc puts it down, H helps, M mutes.
  // Esc also closes the help panel first when it is open, instead of dropping
  // the item underneath it.
  document.addEventListener('keydown', (ev) => {
    if (g.phase !== 'play') return;
    const helpEl = document.getElementById('help');
    if (ev.key === 'Escape' && helpEl && !helpEl.classList.contains('hidden')) {
      hooks.onHelp();
      return;
    }
    if (ev.code === 'Digit1' && g.oil) hooks.onPick('oil');
    else if (ev.code === 'Digit2' && g.key) hooks.onPick('key');
    else if (ev.key === 'Escape') hooks.onPick(null);
    else if (ev.code === 'KeyH') hooks.onHelp();
    else if (ev.code === 'KeyM') hooks.onMute();
  });

  return {
    spotAt: (x, y) => spotAt(g, x, y),
  };
}

/** Keep the spot table import honest for readers of the module graph. */
export const SPOT_TOTAL = SPOTS.length;
