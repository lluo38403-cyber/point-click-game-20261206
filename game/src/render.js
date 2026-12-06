// render.js — 手绘阁楼：全部用 Canvas 2D 画，不用图片文件。
// 墙面纹理用种子随机预生成笔触，每笔单独设透明度，保证每次打开画面一致。

import { CANVAS_W, CANVAS_H, COLORS } from './config.js';
import { createRng } from './random.js';
import { availableHotspots } from './world.js';

// 墙面纹理：90 笔横向木纹，透明度逐笔不同（0.04–0.12）。
const WALL_STROKES = (() => {
  const rng = createRng(20261207);
  const strokes = [];
  for (let i = 0; i < 90; i++) {
    strokes.push({
      x: rng.range(0, CANVAS_W),
      y: rng.range(0, 470),
      len: rng.range(60, 260),
      alpha: rng.range(0.04, 0.12),
      w: rng.range(1, 3),
    });
  }
  return strokes;
})();

// 雨丝：24 条，位置固定、速度由时间驱动。
const RAIN = (() => {
  const rng = createRng(20261207);
  const drops = [];
  for (let i = 0; i < 24; i++) {
    drops.push({ x: rng.range(540, 740), y: rng.range(40, 240), len: rng.range(10, 22), speed: rng.range(120, 220) });
  }
  return drops;
})();

function drawRoom(ctx) {
  // 墙面
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(0, 0, CANVAS_W, 470);
  // 木纹：逐笔设透明度
  for (const s of WALL_STROKES) {
    ctx.strokeStyle = `rgba(0, 0, 0, ${s.alpha.toFixed(3)})`;
    ctx.lineWidth = s.w;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.len, s.y + 2);
    ctx.stroke();
  }
  // 墙裙
  ctx.fillStyle = COLORS.wallDark;
  ctx.fillRect(0, 440, CANVAS_W, 30);
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(0, 436, CANVAS_W, 4);
  // 地板
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, 470, CANVAS_W, 130);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = 490; y < CANVAS_H; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_W, y);
    ctx.stroke();
  }
  // 画像：灯塔旧照片
  ctx.save();
  ctx.fillStyle = '#1c1713';
  ctx.fillRect(180, 60, 90, 110);
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(188, 68, 74, 94);
  ctx.fillStyle = COLORS.duskSkyTop;
  ctx.fillRect(188, 68, 74, 60);
  ctx.fillStyle = COLORS.sea;
  ctx.fillRect(188, 128, 74, 34);
  ctx.fillStyle = '#e8dcc0';
  ctx.fillRect(218, 78, 14, 50);
  ctx.fillStyle = COLORS.warm;
  ctx.fillRect(216, 74, 18, 8);
  ctx.restore();
}

function drawWindow(ctx, state, time) {
  const cx = 640;
  const cy = 140;
  const r = 100;
  ctx.save();
  // 窗框
  ctx.fillStyle = COLORS.woodDark;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
  ctx.fill();
  // 窗内：圆形裁剪
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  // 暮色天空
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sky.addColorStop(0, COLORS.duskSkyTop);
  sky.addColorStop(0.6, '#8a5a6b');
  sky.addColorStop(1, COLORS.duskSkyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // 云
  ctx.fillStyle = 'rgba(60, 40, 70, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - 40, cy - 45, 55, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 45, cy - 60, 40, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // 大海
  ctx.fillStyle = COLORS.sea;
  ctx.fillRect(cx - r, cy + 30, r * 2, r);
  ctx.strokeStyle = 'rgba(255, 210, 138, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = cy + 45 + i * 14;
    const off = Math.sin(time / 900 + i * 1.7) * 8;
    ctx.beginPath();
    ctx.moveTo(cx - r, wy);
    ctx.quadraticCurveTo(cx + off, wy - 5, cx + r, wy);
    ctx.stroke();
  }
  // 雨丝
  ctx.strokeStyle = 'rgba(200, 210, 230, 0.4)';
  ctx.lineWidth = 1;
  for (const d of RAIN) {
    const dy = ((d.y + time * d.speed / 1000) % 200) + 40;
    ctx.beginPath();
    ctx.moveTo(d.x, dy);
    ctx.lineTo(d.x - 3, dy + d.len);
    ctx.stroke();
  }
  // 灯亮后：海面出现 Wren 号的小船与灯光
  if (state.lanternLit) {
    ctx.fillStyle = '#14100c';
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy + 62);
    ctx.lineTo(cx + 30, cy + 62);
    ctx.lineTo(cx + 18, cy + 74);
    ctx.lineTo(cx - 18, cy + 74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = COLORS.warm;
    ctx.beginPath();
    ctx.arc(cx, cy + 52, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // 窗棂
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawDoor(ctx, state) {
  const x = 1050;
  const y = 170;
  const w = 110;
  const h = 300;
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(x - 8, y - 8, w + 16, h + 8);
  if (state.doorOpen) {
    // 门洞：黑黑的楼梯间，透出暖光
    ctx.fillStyle = '#120d09';
    ctx.fillRect(x, y, w, h);
    const glow = ctx.createLinearGradient(x, y, x, y + h);
    glow.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x, y, w, h);
    // 半开的门板
    ctx.fillStyle = COLORS.wood;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 34, y + 8);
    ctx.lineTo(x + 34, y + h - 6);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = COLORS.wood;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COLORS.woodDark;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 12, y + 16, w - 24, 120);
    ctx.strokeRect(x + 12, y + 160, w - 24, 120);
    // 门把手与锁孔
    ctx.fillStyle = COLORS.brass;
    ctx.beginPath();
    ctx.arc(x + w - 18, y + 150, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241a14';
    ctx.beginPath();
    ctx.arc(x + w - 18, y + 178, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 门楣小牌：楼梯
  ctx.fillStyle = COLORS.brassDark;
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STAIRS', x + w / 2, y - 16);
}

function drawCupboard(ctx, state) {
  const x = 110;
  const y = 210;
  const w = 150;
  const h = 260;
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(x - 6, y - 6, w + 12, h + 6);
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = COLORS.woodDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.strokeRect(x + 10, y + 12, w / 2 - 20, h - 24);
  ctx.strokeRect(x + w / 2 + 10, y + 12, w / 2 - 20, h - 24);
  // 柜门半开：油被拿走后留一条缝
  if (state.hasOil) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(x + w / 2, y + 12, 14, h - 24);
  }
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath();
  ctx.arc(x + w / 2 - 8, y + h / 2, 5, 0, Math.PI * 2);
  ctx.arc(x + w / 2 + 8, y + h / 2, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShelf(ctx, state) {
  const x = 720;
  const y = 110;
  const w = 180;
  const h = 14;
  ctx.fillStyle = COLORS.woodLight;
  ctx.fillRect(x, y + 46, w, h);
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(x + 12, y + 60, 10, 22);
  ctx.fillRect(x + w - 22, y + 60, 10, 22);
  // 几本旧航海日志
  const bookColors = ['#7a3b2e', '#2e5a4a', '#4a3a6b'];
  bookColors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + 14 + i * 20, y + 14, 16, 32);
  });
  // 黄铜钥匙：没被拨下来时挂在架子上
  if (!state.keyDropped) {
    drawKeyShape(ctx, 800, y + 30, 1);
  }
}

function drawKeyShape(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = COLORS.brass;
  ctx.fillStyle = COLORS.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-8, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1, 0);
  ctx.lineTo(16, 0);
  ctx.stroke();
  ctx.fillRect(10, 0, 3, 7);
  ctx.fillRect(15, 0, 3, 5);
  ctx.restore();
}

function drawStove(ctx, state) {
  const x = 880;
  const y = 330;
  const w = 120;
  const h = 140;
  // 烟囱
  ctx.fillStyle = COLORS.stoveBlack;
  ctx.fillRect(x + w / 2 - 12, y - 120, 24, 120);
  // 炉身
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  // 炉门：透出火光
  ctx.fillStyle = '#120d09';
  ctx.beginPath();
  ctx.roundRect(x + 30, y + 55, 60, 55, 6);
  ctx.fill();
  const flick = 0.7 + Math.sin(Date.now() / 300) * 0.15;
  ctx.fillStyle = `rgba(255, 140, 50, ${flick.toFixed(2)})`;
  ctx.beginPath();
  ctx.roundRect(x + 36, y + 62, 48, 42, 4);
  ctx.fill();
  // 炉顶水壶
  ctx.fillStyle = COLORS.stoveBlack;
  ctx.beginPath();
  ctx.arc(x + w / 2, y - 6, 16, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(x + w / 2 - 16, y - 8, 32, 8);
}

function drawRug(ctx) {
  ctx.save();
  ctx.fillStyle = COLORS.rugRed;
  ctx.beginPath();
  ctx.ellipse(470, 505, 170, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.rugGold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(470, 505, 150, 30, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(217, 164, 65, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(470, 505, 90, 18, 0, 0, Math.PI * 2);
  ctx.stroke();
  // 流苏
  ctx.strokeStyle = COLORS.cream;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(470 + i * 18, 505 + 36);
    ctx.lineTo(470 + i * 18, 505 + 46);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCat(ctx, state) {
  const x = 470;
  const y = 488;
  ctx.save();
  ctx.translate(x, y);
  // 身体：蜷成一团
  ctx.fillStyle = COLORS.catGrey;
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // 头
  ctx.beginPath();
  ctx.arc(-34, -8, 15, 0, Math.PI * 2);
  ctx.fill();
  // 耳朵
  ctx.beginPath();
  ctx.moveTo(-46, -18);
  ctx.lineTo(-42, -30);
  ctx.lineTo(-36, -20);
  ctx.moveTo(-28, -20);
  ctx.lineTo(-24, -31);
  ctx.lineTo(-20, -18);
  ctx.fill();
  // 闭着的眼睛（睡着）
  ctx.strokeStyle = '#241a14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-38, -8, 4, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // 条纹
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 14 - 4, -18);
    ctx.lineTo(i * 14 + 2, -4);
    ctx.stroke();
  }
  // 尾巴：被抚摸过就翘起来
  ctx.strokeStyle = COLORS.catGrey;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(40, 4);
  if (state.catPetted) {
    ctx.quadraticCurveTo(58, -6, 52, -26);
  } else {
    ctx.quadraticCurveTo(58, 8, 48, 12);
  }
  ctx.stroke();
  ctx.restore();
}

function drawTableLantern(ctx, state, time) {
  // 小桌
  ctx.fillStyle = COLORS.wood;
  ctx.fillRect(300, 400, 140, 12);
  ctx.fillStyle = COLORS.woodDark;
  ctx.fillRect(310, 412, 10, 58);
  ctx.fillRect(420, 412, 10, 58);
  const x = 370;
  const y = 360;
  // 灯座与灯罩骨架
  ctx.fillStyle = COLORS.brassDark;
  ctx.fillRect(x - 20, y + 28, 40, 8);
  ctx.fillStyle = COLORS.brass;
  ctx.fillRect(x - 3, y - 38, 6, 10);
  ctx.beginPath();
  ctx.arc(x, y - 40, 8, Math.PI, 0);
  ctx.fill();
  // 玻璃罩
  ctx.fillStyle = state.lanternLit
    ? 'rgba(255, 210, 138, 0.85)'
    : 'rgba(180, 200, 210, 0.25)';
  ctx.beginPath();
  ctx.moveTo(x - 16, y + 28);
  ctx.lineTo(x - 10, y - 28);
  ctx.lineTo(x + 10, y - 28);
  ctx.lineTo(x + 16, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 2;
  ctx.stroke();
  // 火焰
  if (state.lanternLit) {
    const flick = Math.sin(time / 120) * 3;
    ctx.fillStyle = COLORS.warm;
    ctx.beginPath();
    ctx.ellipse(x + flick * 0.3, y + 6, 7, 14 + flick, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(x + flick * 0.3, y + 10, 3.5, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.lanternFueled) {
    // 加了油还没点：灯壶里有油面
    ctx.fillStyle = 'rgba(90, 60, 20, 0.7)';
    ctx.fillRect(x - 13, y + 18, 26, 8);
  }
}

function drawDroppedKey(ctx, state, time) {
  if (!state.keyDropped || state.keyTaken) return;
  const bob = Math.sin(time / 400) * 2;
  drawKeyShape(ctx, 810, 505 + bob, 1.1);
  // 未拾取时带一点微光，提示可点
  ctx.fillStyle = `rgba(255, 210, 138, ${0.25 + 0.2 * Math.sin(time / 300)})`;
  ctx.beginPath();
  ctx.arc(810, 505, 22, 0, Math.PI * 2);
  ctx.fill();
}

function drawMira(ctx, state) {
  const { x, y } = state.mira;
  const f = state.mira.face;
  const bob = state.mira.moving ? Math.sin(Date.now() / 130) * 2 : 0;
  ctx.save();
  ctx.translate(x, y);
  // 影子
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(f, 1);
  // 腿
  ctx.fillStyle = '#2b2320';
  ctx.fillRect(-10, -26 + bob, 8, 26);
  ctx.fillRect(2, -26 - bob, 8, 26);
  // 青色大衣
  ctx.fillStyle = COLORS.teal;
  ctx.beginPath();
  ctx.moveTo(-16, -78);
  ctx.lineTo(16, -78);
  ctx.lineTo(20, -24);
  ctx.lineTo(-20, -24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.tealDark;
  ctx.fillRect(-20, -28, 40, 6);
  // 手臂
  ctx.fillStyle = COLORS.teal;
  ctx.fillRect(-22, -74, 7, 34);
  ctx.fillRect(15, -74, 7, 34);
  // 红围巾
  ctx.fillStyle = COLORS.scarfRed;
  ctx.fillRect(-14, -82, 28, 9);
  ctx.beginPath();
  ctx.moveTo(8, -74);
  ctx.lineTo(20, -52 + bob * 2);
  ctx.lineTo(12, -50 + bob * 2);
  ctx.lineTo(4, -74);
  ctx.closePath();
  ctx.fill();
  // 头与头发
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -92, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath();
  ctx.arc(0, -95, 12, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -106, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 热点提示：提示开时，每个可用热点上方闪一颗小星。
function drawSparkles(ctx, state, time) {
  if (!state.hintsOn) return;
  const spots = {
    window: [640, 30],
    cupboard: [185, 190],
    shelf: [810, 92],
    lantern: [370, 300],
    cat: [470, 420],
    rug: [600, 500],
    stove: [940, 310],
    door: [1105, 150],
    droppedKey: [810, 470],
  };
  for (const h of availableHotspots(state)) {
    const p = spots[h.id];
    if (!p) continue;
    const tw = 0.45 + 0.4 * Math.sin(time / 350 + p[0]);
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.fillStyle = `rgba(255, 210, 138, ${tw.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.quadraticCurveTo(2, -2, 9, 0);
    ctx.quadraticCurveTo(2, 2, 0, 9);
    ctx.quadraticCurveTo(-2, 2, -9, 0);
    ctx.quadraticCurveTo(-2, -2, 0, -9);
    ctx.fill();
    ctx.restore();
  }
}

// 灯亮后的暖光氛围：灯周 radial 光晕 + 整屋暖色罩。
function drawWarmLight(ctx, state) {
  if (!state.lanternLit) return;
  const g = ctx.createRadialGradient(370, 360, 20, 370, 360, 420);
  g.addColorStop(0, 'rgba(255, 179, 71, 0.35)');
  g.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = 'rgba(255, 190, 110, 0.06)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // 胜利时：光束从圆窗射向大海
  if (state.won) {
    const beam = ctx.createLinearGradient(640, 140, 640, 260);
    beam.addColorStop(0, 'rgba(255, 220, 150, 0.5)');
    beam.addColorStop(1, 'rgba(255, 220, 150, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(600, 140);
    ctx.lineTo(680, 140);
    ctx.lineTo(740, 260);
    ctx.lineTo(540, 260);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawScene(ctx, state, time) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawRoom(ctx);
  drawWindow(ctx, state, time);
  drawDoor(ctx, state);
  drawCupboard(ctx, state);
  drawShelf(ctx, state);
  drawStove(ctx, state);
  drawRug(ctx);
  drawCat(ctx, state);
  drawTableLantern(ctx, state, time);
  drawDroppedKey(ctx, state, time);
  drawMira(ctx, state);
  drawSparkles(ctx, state, time);
  drawWarmLight(ctx, state);
}
