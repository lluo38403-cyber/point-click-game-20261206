// input.js — 鼠标与键盘。
// 命中判定三种形状；键盘用 e.code 区分（Digit1 / Digit2 / KeyH / KeyM），
// 不用 e.key，避免输入法与大小写干扰。

import { CANVAS_W, CANVAS_H, FLOOR_Y } from './config.js';

// 客户端坐标换算成画布坐标（画布可能被 CSS 缩放）。
// 画布尚未布局（宽高为 0）时返回原点，防除零。
export function toCanvasCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
  return {
    x: ((clientX - rect.left) * canvas.width) / rect.width,
    y: ((clientY - rect.top) * canvas.height) / rect.height,
  };
}

// 从后往前测：后画的（上层）热点优先命中。
export function hitHotspot(x, y, hotspots) {
  for (let i = hotspots.length - 1; i >= 0; i--) {
    const h = hotspots[i];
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

// 点地板走路：限制在地板带内，别让 Mira 走进墙里。
export function clampPoint(x, y) {
  return {
    x: Math.min(Math.max(x, 30), CANVAS_W - 30),
    y: Math.min(Math.max(y, FLOOR_Y - 10), CANVAS_H - 24),
  };
}

// handlers: { selectSlot(index), escape(), toggleHelp(), toggleMute(), confirm() }
export function bindKeyboard(handlers) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return; // 按住不放只触发一次
    switch (e.code) {
      case 'Digit1':
        handlers.selectSlot(0);
        break;
      case 'Digit2':
        handlers.selectSlot(1);
        break;
      case 'Escape':
        handlers.escape();
        break;
      case 'KeyH':
        handlers.toggleHelp();
        break;
      case 'KeyM':
        handlers.toggleMute();
        break;
      case 'Enter':
      case 'Space':
        e.preventDefault();
        handlers.confirm();
        break;
      default:
        break;
    }
  });
}

// 画布点按：返回画布坐标，交给主模块决定是走路还是互动。
export function bindPointer(canvas, onTap) {
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const p = toCanvasCoords(canvas, e.clientX, e.clientY);
    onTap(p.x, p.y);
  });
}
