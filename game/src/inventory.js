// inventory.js — 两格物品栏与手绘图标。
// 图标用小 Canvas 现画（油壶、黄铜钥匙），不用图片文件。
// 物品槽是 <button>，键盘可聚焦，悬停显示提示文字（title 属性）。

import { ITEMS } from './config.js';

export function drawOilIcon(ctx, size) {
  const s = size / 56;
  ctx.save();
  ctx.scale(s, s);
  ctx.clearRect(0, 0, 56, 56);
  // 壶身
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.ellipse(28, 34, 16, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // 壶嘴
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.moveTo(40, 26);
  ctx.lineTo(50, 18);
  ctx.lineTo(50, 26);
  ctx.lineTo(42, 32);
  ctx.closePath();
  ctx.fill();
  // 壶把
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(13, 30, 8, Math.PI * 0.5, Math.PI * 1.6);
  ctx.stroke();
  // 壶盖与高光
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(24, 14, 9, 6);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.ellipse(23, 28, 4, 7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawKeyIcon(ctx, size) {
  const s = size / 56;
  ctx.save();
  ctx.scale(s, s);
  ctx.clearRect(0, 0, 56, 56);
  ctx.strokeStyle = '#d9a441';
  ctx.fillStyle = '#d9a441';
  ctx.lineWidth = 4;
  // 钥匙环
  ctx.beginPath();
  ctx.arc(16, 28, 9, 0, Math.PI * 2);
  ctx.stroke();
  // 钥匙杆
  ctx.beginPath();
  ctx.moveTo(25, 28);
  ctx.lineTo(46, 28);
  ctx.stroke();
  // 齿
  ctx.fillRect(38, 28, 4, 8);
  ctx.fillRect(44, 28, 4, 6);
  ctx.restore();
}

// 重建物品栏 DOM；选中格加 .selected，空格显示“空”。
export function renderInventory(barEl, state, onSelect) {
  barEl.innerHTML = '';
  for (let i = 0; i < 2; i++) {
    const id = state.inventory[i];
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.dataset.index = String(i);
    slot.className = 'slot' + (id && state.selected === id ? ' selected' : '');
    slot.setAttribute('aria-label', id ? ITEMS[id].name : `物品槽 ${i + 1}（空）`);
    if (!id) slot.disabled = true; // 空格子不可点，也不会抢键盘焦点
    if (id) {
      const icon = document.createElement('canvas');
      icon.width = 56;
      icon.height = 56;
      const ictx = icon.getContext('2d');
      if (id === 'oil') drawOilIcon(ictx, 56);
      else if (id === 'key') drawKeyIcon(ictx, 56);
      slot.appendChild(icon);
      const label = document.createElement('span');
      label.className = 'slot-label';
      label.textContent = ITEMS[id].name;
      slot.appendChild(label);
      slot.title = ITEMS[id].hint;
    } else {
      slot.title = '空';
      const label = document.createElement('span');
      label.className = 'slot-label empty';
      label.textContent = '空';
      slot.appendChild(label);
    }
    slot.addEventListener('click', () => onSelect(i));
    barEl.appendChild(slot);
  }
}

// 选物品：再点一次放下；空格子点不中。
export function selectSlot(state, index) {
  const id = state.inventory[index];
  if (!id) return false;
  state.selected = state.selected === id ? null : id;
  return true;
}
