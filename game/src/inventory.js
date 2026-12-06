// The inventory strip: one file, one job. Two slots, drawn as little canvases with
// the same painted icons the scene uses, so the strip is part of the game, not a menu.
// Click a held item to select it (it lifts, gold-rimmed), click it again to put it down,
// then click a hotspot to use it there. Empty slots stay visible, labelled, honest.

import { ITEMS } from './config.js';

/** Paint a tiny icon for an item onto a 64x64 canvas. Oil can, brass key: both original. */
export function paintItemIcon(canvas, itemId) {
  const c = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  c.clearRect(0, 0, W, H);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (itemId === 'oil') {
    // A squat brass oil can: body, spout, handle, cap.
    c.fillStyle = '#c9973f';
    c.strokeStyle = '#6e4a15';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(16, 34);
    c.quadraticCurveTo(16, 22, 28, 20);
    c.lineTo(44, 20);
    c.quadraticCurveTo(50, 20, 50, 30);
    c.lineTo(50, 46);
    c.quadraticCurveTo(50, 52, 44, 52);
    c.lineTo(22, 52);
    c.quadraticCurveTo(16, 52, 16, 44);
    c.closePath();
    c.fill();
    c.stroke();
    // Spout, leaning up to the right.
    c.beginPath();
    c.moveTo(48, 28);
    c.lineTo(58, 14);
    c.lineTo(62, 17);
    c.lineTo(52, 32);
    c.closePath();
    c.fill();
    c.stroke();
    // Handle.
    c.beginPath();
    c.arc(14, 32, 9, Math.PI * 0.5, Math.PI * 1.5);
    c.stroke();
    // Cap + highlight.
    c.fillStyle = '#8a6524';
    c.fillRect(30, 14, 12, 7);
    c.strokeStyle = '#f7e3a1';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(22, 28);
    c.lineTo(22, 46);
    c.stroke();
  } else {
    // A brass key: round bow, long shaft, two teeth.
    c.strokeStyle = '#8a6524';
    c.fillStyle = '#c9973f';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(20, 32, 11, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.beginPath();
    c.arc(20, 32, 5, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(30, 32);
    c.lineTo(54, 32);
    c.stroke();
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(48, 32);
    c.lineTo(48, 42);
    c.moveTo(54, 32);
    c.lineTo(54, 40);
    c.stroke();
    c.strokeStyle = '#f7e3a1';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(14, 24);
    c.arc(20, 32, 11, Math.PI * 1.1, Math.PI * 1.4);
    c.stroke();
  }
}

/**
 * Build the strip. onSelect(itemId|null) fires on every click; the caller owns the rules.
 * refresh(state) repaints held/empty and the selection ring.
 */
export function createInventory(stripEl, onSelect) {
  const slots = {};
  for (const key of ['oil', 'key']) {
    const item = ITEMS[key];
    const slot = document.createElement('button');
    slot.className = 'slot';
    slot.type = 'button';
    slot.setAttribute('aria-label', item.name);
    const icon = document.createElement('canvas');
    icon.width = 64;
    icon.height = 64;
    icon.className = 'slot-icon';
    const label = document.createElement('span');
    label.className = 'slot-label';
    label.textContent = item.name;
    slot.append(icon, label);
    slot.addEventListener('click', (ev) => {
      ev.stopPropagation();
      onSelect(key);
    });
    stripEl.appendChild(slot);
    slots[key] = { slot, icon, label };
  }

  return {
    refresh(state) {
      for (const key of ['oil', 'key']) {
        const { slot, icon, label } = slots[key];
        const held = key === 'oil' ? state.hasOil : state.hasKey;
        const selected = state.selectedItem === key;
        slot.classList.toggle('held', held);
        slot.classList.toggle('selected', selected && held);
        slot.disabled = !held;
        label.textContent = held ? ITEMS[key].name : '— empty —';
        if (held) paintItemIcon(icon, key);
        else {
          const c = icon.getContext('2d');
          c.clearRect(0, 0, icon.width, icon.height);
          c.strokeStyle = 'rgba(247,227,161,0.25)';
          c.lineWidth = 2;
          c.setLineDash([4, 4]);
          c.strokeRect(10, 10, 44, 44);
          c.setLineDash([]);
        }
      }
    },
  };
}
