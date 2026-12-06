// Input: one file, one job. The mouse (and the keyboard, for the same verbs) drives
// everything: hover names a hotspot and bends the cursor, a click walks Mira there and
// then the action answers at once — never a wait, never a walk to nowhere.
//
// Clicking a hotspot queues {type:'use', id} at its stand point; clicking the floor
// queues a plain walk. Using a selected inventory item on a hotspot hands the item
// along, so the same click both walks and uses.

import { FLOOR_BOTTOM, FLOOR_TOP, HOTSPOTS, VIEW_H, VIEW_W } from './config.js';
import { visibleHotspots } from './world.js';

/** Point-in-shape for every hotspot kind, in logical canvas pixels. */
export function hotspotAt(state, x, y) {
  for (const h of visibleHotspots(state)) {
    if (h.kind === 'circle') {
      const dx = x - h.x;
      const dy = y - h.y;
      if (dx * dx + dy * dy <= h.r * h.r) return h;
    } else if (h.kind === 'rect') {
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    } else if (h.kind === 'ellipse') {
      const dx = (x - h.x) / h.rx;
      const dy = (y - h.y) / h.ry;
      if (dx * dx + dy * dy <= 1) return h;
    }
  }
  return null;
}

/** Where Mira may stand: the floor band, clamped, so a click on the wall still walks. */
export function clampWalkPoint(x, y) {
  return {
    x: Math.max(60, Math.min(VIEW_W - 60, x)),
    y: Math.max(FLOOR_TOP, Math.min(FLOOR_BOTTOM, y)),
  };
}

/**
 * Wire the canvas and the keyboard. Callbacks the owner supplies:
 *   onHover(hotspot|null), onWalkTo(x, y, then), onUse(id, itemId)
 * Returns { setCursor } so the renderer can keep the tooltip honest.
 */
export function createInput(canvas, state, hooks) {
  const tooltip = document.getElementById('tooltip');

  function toLogical(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((ev.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }

  function moveTooltip(ev, text) {
    tooltip.style.display = 'block';
    tooltip.textContent = text;
    tooltip.style.left = `${ev.clientX + 14}px`;
    tooltip.style.top = `${ev.clientY - 10}px`;
  }

  canvas.addEventListener('mousemove', (ev) => {
    if (state.screen !== 'play') {
      tooltip.style.display = 'none';
      return;
    }
    const p = toLogical(ev);
    const hit = hotspotAt(state, p.x, p.y);
    state.hoverId = hit ? hit.id : null;
    hooks.onHover(hit);
    if (hit) {
      canvas.style.cursor = state.selectedItem ? 'copy' : 'pointer';
      moveTooltip(ev, state.selectedItem ? `Use ${state.selectedItem === 'oil' ? 'oil can' : 'brass key'} on ${hit.label}` : hit.label);
    } else {
      canvas.style.cursor = 'default';
      tooltip.style.display = 'none';
    }
  });

  canvas.addEventListener('mouseleave', () => {
    state.hoverId = null;
    tooltip.style.display = 'none';
    hooks.onHover(null);
  });

  canvas.addEventListener('click', (ev) => {
    if (state.screen !== 'play') return;
    state.clicks += 1;
    const p = toLogical(ev);
    const hit = hotspotAt(state, p.x, p.y);
    if (hit) {
      // Walk to the stand point, then use it (with the selected item, if any).
      hooks.onWalkTo(hit.standX, hit.standY, { type: 'use', id: hit.id, item: state.selectedItem });
      return;
    }
    const w = clampWalkPoint(p.x, p.y);
    hooks.onWalkTo(w.x, w.y, null);
  });

  // Keyboard mirrors the mouse: 1/2 pick an item, Esc puts it down, H opens help.
  document.addEventListener('keydown', (ev) => {
    if (state.screen !== 'play') return;
    if (ev.key === '1' && state.hasOil) hooks.onSelectItem('oil');
    else if (ev.key === '2' && state.hasKey) hooks.onSelectItem('key');
    else if (ev.key === 'Escape') hooks.onSelectItem(null);
    else if (ev.key === 'h' || ev.key === 'H') hooks.onHelp();
    else if (ev.key === 'm' || ev.key === 'M') hooks.onMute();
  });

  return {
    hotspotAt: (x, y) => hotspotAt(state, x, y),
  };
}

/** Keep the hotspot list import used by the module graph (and the docs) honest. */
export const _HOTSPOT_COUNT = HOTSPOTS.length;
