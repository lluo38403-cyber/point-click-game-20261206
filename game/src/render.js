// The painter: one file, one job. Everything the eye sees is drawn here on one canvas,
// by hand, from the palette in config.js — no image files, no fonts fetched, no library.
// The grain, the plank lines and the speckles are precomputed once from a fixed seed,
// so the same scene paints the same pixels on every run, and the screenshots are stable.
//
// The scene, left to right: the stair door, the little stove, the round window over the
// sea, the rug with Brine asleep on it, the table with the storm lantern, the cupboard
// and the high shelf. Mira walks the floor band in front of it all.

import { FLOOR_BOTTOM, FLOOR_TOP, PALETTE as P, VIEW_H, VIEW_W } from './config.js';
import { createRandom, PAINT_SEED, range } from './random.js';
import { visibleHotspots } from './world.js';

/** Precompute the painted texture once: planks, grain strokes, dust speckles. */
function bakeTexture() {
  const rng = createRandom(PAINT_SEED);
  const planks = [];
  for (let y = FLOOR_TOP + 8; y < VIEW_H; y += 26) {
    planks.push({ y, joints: [range(rng, 80, 420), range(rng, 520, 900), range(rng, 980, 1220)] });
  }
  const grain = [];
  for (let i = 0; i < 90; i += 1) {
    grain.push({
      x: range(rng, 0, VIEW_W), y: range(rng, 0, 430),
      len: range(rng, 18, 70), a: range(rng, 0.03, 0.09),
    });
  }
  const speckles = [];
  for (let i = 0; i < 130; i += 1) {
    speckles.push({ x: range(rng, 0, VIEW_W), y: range(rng, 0, VIEW_H), r: range(rng, 0.6, 1.8), a: range(rng, 0.04, 0.12) });
  }
  return { planks, grain, speckles };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const tex = bakeTexture();

  // ---- small helpers ---------------------------------------------------------
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ellipse(cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }
  function line(x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // ---- the room --------------------------------------------------------------
  function drawRoom(state, t) {
    // Plaster wall, warmer near the floor, cooler up high.
    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_TOP);
    wall.addColorStop(0, P.wallLight);
    wall.addColorStop(1, P.wall);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, VIEW_W, FLOOR_TOP + 2);
    // Wooden beams: two uprights and the crossbeam.
    ctx.fillStyle = P.beam;
    ctx.fillRect(0, 0, 26, FLOOR_TOP);
    ctx.fillRect(VIEW_W - 26, 0, 26, FLOOR_TOP);
    ctx.fillRect(0, 0, VIEW_W, 22);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (const g of tex.grain) {
      ctx.fillRect(g.x, g.y, g.len, 1.4);
    }
    // Floor planks with joints and grain.
    ctx.fillStyle = P.floor;
    ctx.fillRect(0, FLOOR_TOP, VIEW_W, VIEW_H - FLOOR_TOP);
    for (const p of tex.planks) {
      ctx.strokeStyle = P.floorDark;
      ctx.lineWidth = 2;
      line(0, p.y, VIEW_W, p.y);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      for (const j of p.joints) line(j, p.y, j, p.y + 24);
    }
    const plankShade = ctx.createLinearGradient(0, FLOOR_TOP, 0, VIEW_H);
    plankShade.addColorStop(0, 'rgba(255,220,160,0.10)');
    plankShade.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = plankShade;
    ctx.fillRect(0, FLOOR_TOP, VIEW_W, VIEW_H - FLOOR_TOP);
  }

  // ---- a framed picture of the lighthouse, for the bare wall ---------------------
  function drawPicture() {
    const x = 862;
    const y = 108;
    const w = 96;
    const h = 118;
    ctx.fillStyle = '#3a2412';
    rr(x - 6, y - 6, w + 12, h + 12, 6);
    ctx.fill();
    ctx.fillStyle = P.brass;
    ctx.fillRect(x - 6, y - 6, w + 12, 4);
    // Inside: dusk sea, a little tower, and its light.
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#3a4a72');
    sky.addColorStop(0.6, '#c97a4a');
    sky.addColorStop(1, '#1d2f4a');
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f4ead0';
    ctx.beginPath();
    ctx.arc(x + 70, y + 20, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(x + 40, y + 34, 14, 62);
    ctx.fillStyle = '#8e3b2f';
    ctx.fillRect(x + 36, y + 30, 22, 8);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(x + 47, y + 30);
    ctx.lineTo(x + 14, y + 18);
    ctx.lineTo(x + 14, y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 47, y + 30);
    ctx.lineTo(x + 82, y + 18);
    ctx.lineTo(x + 82, y + 42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1d2f4a';
    ctx.fillRect(x, y + 78, w, h - 78);
    ctx.strokeStyle = '#2f4a6b';
    ctx.lineWidth = 1.5;
    line(x + 8, y + 88, x + 40, y + 88);
    line(x + 56, y + 100, x + 88, y + 100);
  }

  // ---- the round window --------------------------------------------------------
  function drawWindow(state, t) {
    const cx = 640;
    const cy = 168;
    const r = 102;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    // Dusk sky: indigo at the top, ember orange at the horizon.
    const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    sky.addColorStop(0, P.skyDusk);
    sky.addColorStop(0.62, '#7a5a78');
    sky.addColorStop(0.8, P.skyHorizon);
    sky.addColorStop(1, P.sea);
    ctx.fillStyle = sky;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // The moon, and its soft road on the water.
    ctx.fillStyle = '#f4ead0';
    ctx.beginPath();
    ctx.arc(cx + 52, cy - 58, 15, 0, Math.PI * 2);
    ctx.fill();
    const road = ctx.createLinearGradient(0, cy - 42, 0, cy + 40);
    road.addColorStop(0, 'rgba(244,234,208,0.28)');
    road.addColorStop(1, 'rgba(244,234,208,0)');
    ctx.fillStyle = road;
    ctx.fillRect(cx + 47, cy - 42, 10, 82);
    // The sea, with slow wave strokes.
    ctx.fillStyle = P.sea;
    ctx.fillRect(cx - r, cy + 34, r * 2, r);
    ctx.strokeStyle = P.seaLight;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const wy = cy + 52 + i * 14;
      const wob = Math.sin(t / 900 + i * 1.7) * 4;
      ctx.beginPath();
      ctx.moveTo(cx - 90, wy);
      ctx.quadraticCurveTo(cx - 30 + wob, wy - 5, cx + 30, wy);
      ctx.quadraticCurveTo(cx + 70 - wob, wy + 5, cx + 95, wy);
      ctx.stroke();
    }
    // The Wren, out on the water: hull, mast, one small sail, and — once the
    // lantern is lit — her answering lamp.
    const shipX = cx - 48;
    const shipY = cy + 58;
    ctx.fillStyle = '#141a26';
    ctx.beginPath();
    ctx.moveTo(shipX - 26, shipY);
    ctx.lineTo(shipX + 26, shipY);
    ctx.lineTo(shipX + 18, shipY + 10);
    ctx.lineTo(shipX - 18, shipY + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(shipX - 2, shipY - 34, 3, 34);
    ctx.beginPath();
    ctx.moveTo(shipX + 2, shipY - 32);
    ctx.lineTo(shipX + 22, shipY - 8);
    ctx.lineTo(shipX + 2, shipY - 8);
    ctx.closePath();
    ctx.fill();
    if (state.lanternLit) {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(shipX, shipY - 38, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,233,168,0.5)';
      ctx.beginPath();
      ctx.arc(shipX, shipY - 38, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // When the lantern burns, its beam sweeps the sea from the window.
    if (state.lanternLit) {
      const beam = ctx.createLinearGradient(cx - r, cy, cx + r, cy + 60);
      beam.addColorStop(0, 'rgba(255,230,160,0.55)');
      beam.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(cx - 20, cy - 10);
      ctx.lineTo(cx + r, cy + 30);
      ctx.lineTo(cx + r, cy + 80);
      ctx.lineTo(cx - 20, cy + 26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Frame and mullions.
    ctx.strokeStyle = P.beam;
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 5;
    line(cx - r, cy, cx + r, cy);
    line(cx, cy - r, cx, cy + r);
    ctx.strokeStyle = P.brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ---- the stair door ----------------------------------------------------------
  function drawDoor(state) {
    const x = 66;
    const y = 176;
    const w = 146;
    const h = 254;
    ctx.fillStyle = '#3a2412';
    rr(x - 6, y - 6, w + 12, h + 12, 18);
    ctx.fill();
    if (state.doorOpen) {
      // Ajar: warm stair light and the dark steps beyond.
      ctx.fillStyle = '#241608';
      rr(x, y, w, h, 12);
      ctx.fill();
      const glow = ctx.createLinearGradient(x, y, x, y + h);
      glow.addColorStop(0, 'rgba(255,210,130,0.85)');
      glow.addColorStop(1, 'rgba(255,210,130,0.05)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(x + 18, y + 8);
      ctx.lineTo(x + w - 40, y + 8);
      ctx.lineTo(x + w - 8, y + h - 8);
      ctx.lineTo(x + 8, y + h - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2c1c0e';
      for (let i = 0; i < 4; i += 1) ctx.fillRect(x + 14 + i * 6, y + h - 30 - i * 34, w - 40, 8);
    } else {
      ctx.fillStyle = '#6e4a26';
      rr(x, y, w, h, 12);
      ctx.fill();
      ctx.strokeStyle = '#4a3018';
      ctx.lineWidth = 2;
      for (let i = 1; i < 4; i += 1) line(x + (w / 4) * i, y + 8, x + (w / 4) * i, y + h - 8);
      line(x + 8, y + h / 2, x + w - 8, y + h / 2);
      // Brass knob and keyhole.
      ctx.fillStyle = P.brass;
      ctx.beginPath();
      ctx.arc(x + w - 26, y + h / 2 + 14, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#241608';
      ctx.beginPath();
      ctx.arc(x + w - 26, y + h / 2 + 44, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x + w - 28, y + h / 2 + 44, 4, 8);
    }
    // A small painted sign above the door: stairs, up.
    ctx.fillStyle = '#e8d9b0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TO THE LIGHT', x + w / 2, y - 16);
  }

  // ---- the cupboard ------------------------------------------------------------
  function drawCupboard(state) {
    const x = 1036;
    const y = 168;
    const w = 178;
    const h = 262;
    ctx.fillStyle = '#5d3a1e';
    rr(x - 4, y - 4, w + 8, h + 8, 10);
    ctx.fill();
    ctx.fillStyle = '#7a5230';
    rr(x, y, w, h, 8);
    ctx.fill();
    // Jam pots on top.
    const pots = ['#a8442f', '#4a6b3a', '#b07a2a'];
    pots.forEach((c, i) => {
      ctx.fillStyle = c;
      rr(x + 18 + i * 56, y - 26, 34, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#e8d9b0';
      ctx.fillRect(x + 24 + i * 56, y - 30, 22, 6);
    });
    if (state.cupboardOpen) {
      ctx.fillStyle = '#2c1c0e';
      rr(x + 10, y + 10, w - 20, h - 20, 6);
      ctx.fill();
      // Shelves inside, and one very smug mouse.
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x + 14, y + 120, w - 28, 8);
      ctx.fillRect(x + 14, y + 220, w - 28, 8);
      ctx.fillStyle = '#8a8a8a';
      ellipse(x + w - 46, y + h - 46, 14, 10);
      ctx.beginPath();
      ctx.arc(x + w - 34, y + h - 54, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + w - 38, y + h - 62, 4, 0, Math.PI * 2);
      ctx.fill();
      // Doors swung open: two thin panels, turned slightly outward.
      ctx.fillStyle = '#6e4526';
      ctx.save();
      ctx.translate(x + 10, y + 10);
      ctx.rotate(-0.12);
      ctx.fillRect(0, 0, 14, h - 20);
      ctx.restore();
      ctx.save();
      ctx.translate(x + w - 10, y + 10);
      ctx.rotate(0.12);
      ctx.fillRect(-14, 0, 14, h - 20);
      ctx.restore();
    } else {
      ctx.strokeStyle = '#4a3018';
      ctx.lineWidth = 2;
      line(x + w / 2, y + 10, x + w / 2, y + h - 10);
      ctx.fillStyle = P.brass;
      ctx.beginPath();
      ctx.arc(x + w / 2 - 14, y + h / 2, 6, 0, Math.PI * 2);
      ctx.arc(x + w / 2 + 14, y + h / 2, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- the high shelf ------------------------------------------------------------
  function drawShelf(state) {
    const x = 986;
    const y = 74;
    ctx.fillStyle = P.beam;
    ctx.fillRect(x, y + 44, 208, 12);
    // Jars, books, and — until Brine intervenes — the brass key.
    const jars = ['#7a4a6b', '#4a6b7a', '#6b7a4a'];
    jars.forEach((c, i) => {
      ctx.fillStyle = c;
      rr(x + 14 + i * 46, y + 8, 30, 36, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 18 + i * 46, y + 12, 5, 28);
    });
    ctx.fillStyle = '#8a6a4e';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 150 + i * 16, y + 12, 12, 32);
    if (!state.keyDropped) {
      // The key glints on the shelf, just out of reach.
      ctx.save();
      ctx.translate(x + 178, y + 30);
      ctx.rotate(0.5);
      ctx.strokeStyle = P.brass;
      ctx.lineWidth = 4;
      line(0, 0, 26, 0);
      ctx.beginPath();
      ctx.arc(-6, 0, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,240,180,0.9)';
      ctx.beginPath();
      ctx.arc(x + 178, y + 26, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- the stove -----------------------------------------------------------------
  function drawStove(state, t) {
    const x = 272;
    const y = 322;
    ctx.fillStyle = '#2c2c30';
    rr(x, y, 118, 108, 8);
    ctx.fill();
    ctx.fillStyle = '#3a3a40';
    rr(x + 8, y + 8, 102, 60, 6);
    ctx.fill();
    // Embers behind the little grate, breathing slowly.
    const glow = 0.55 + Math.sin(t / 500) * 0.2;
    ctx.fillStyle = `rgba(255,122,47,${glow})`;
    rr(x + 18, y + 22, 82, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#1c1c20';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) line(x + 18, y + 30 + i * 8, x + 100, y + 30 + i * 8);
    ctx.fillStyle = '#2c2c30';
    ctx.fillRect(x + 44, y - 58, 30, 58);
    ctx.fillStyle = '#3a3a40';
    ctx.fillRect(x + 40, y - 66, 38, 10);
    ctx.fillStyle = '#1c1c20';
    ctx.fillRect(x + 18, y + 84, 82, 10);
  }

  // ---- the rug and the cat ---------------------------------------------------------
  function drawRug() {
    ellipse(640, 516, 212, 42);
    ctx.fillStyle = P.rugRed;
    ctx.fill();
    ellipse(640, 516, 182, 32);
    ctx.fillStyle = P.rugGold;
    ctx.fill();
    ellipse(640, 516, 150, 24);
    ctx.fillStyle = P.rugRed;
    ctx.fill();
    ctx.strokeStyle = P.rugGold;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(640 + Math.cos(a) * 60, 516 + Math.sin(a) * 10);
      ctx.lineTo(640 + Math.cos(a) * 140, 516 + Math.sin(a) * 22);
      ctx.stroke();
    }
  }

  function drawCat(state, t) {
    const x = 612;
    const y = 508;
    const tail = Math.sin(t / 700) * 6;
    ctx.fillStyle = P.catGrey;
    // Tail, curled around the loaf.
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 8);
    ctx.quadraticCurveTo(x - 52, y + 16 + tail, x - 30, y + 20);
    ctx.quadraticCurveTo(x - 44, y + 12, x - 34, y + 8);
    ctx.fill();
    // Body: a loaf, asleep until petted.
    ellipse(x, y + 6, 42, 24);
    ctx.fill();
    ctx.fillStyle = P.catDark;
    ctx.beginPath();
    ctx.arc(x + 30, y - 8, 17, 0, Math.PI * 2);
    ctx.fill();
    // Ears.
    ctx.fillStyle = P.catGrey;
    ctx.beginPath();
    ctx.moveTo(x + 18, y - 18);
    ctx.lineTo(x + 22, y - 32);
    ctx.lineTo(x + 28, y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 34, y - 20);
    ctx.lineTo(x + 40, y - 32);
    ctx.lineTo(x + 44, y - 18);
    ctx.closePath();
    ctx.fill();
    // Stripes and a closed, content eye.
    ctx.strokeStyle = P.catDark;
    ctx.lineWidth = 2;
    line(x - 22, y - 4, x - 22, y + 8);
    line(x - 8, y - 8, x - 8, y + 6);
    line(x + 6, y - 8, x + 6, y + 6);
    ctx.beginPath();
    ctx.arc(x + 34, y - 10, 4, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    if (state.catPetted) {
      // Awake now: one green eye open, watching you.
      ctx.fillStyle = '#7ac74f';
      ctx.beginPath();
      ctx.arc(x + 34, y - 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- the table and the storm lantern ---------------------------------------------
  function drawTableAndLantern(state, t) {
    const tx = 760;
    const ty = 372;
    // Table: top, legs, and a drawer with a brass pull.
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(tx - 14, ty + 58, 14, 96);
    ctx.fillRect(tx + 128, ty + 58, 14, 96);
    ctx.fillStyle = '#7a5230';
    rr(tx - 24, ty + 44, 196, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#6e4526';
    ctx.fillRect(tx + 8, ty + 62, 156, 34);
    ctx.fillStyle = P.brass;
    ctx.beginPath();
    ctx.arc(tx + 86, ty + 79, 6, 0, Math.PI * 2);
    ctx.fill();
    // A book and a mug keep the lantern company.
    ctx.fillStyle = '#4a3a6b';
    ctx.fillRect(tx + 118, ty + 22, 44, 22);
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(tx + 118, ty + 22, 44, 5);
    ctx.fillStyle = '#a8442f';
    rr(tx + 8, ty + 18, 26, 26, 5);
    ctx.fill();
    // The lantern itself, standing on the table.
    const lx = 822;
    const ly = 380;
    const flick = state.lanternLit ? Math.sin(t / 130) * 2 + Math.sin(t / 47) * 1.2 : 0;
    if (state.lanternLit) {
      const glow = ctx.createRadialGradient(lx, ly, 8, lx, ly, 150);
      glow.addColorStop(0, 'rgba(255,214,120,0.5)');
      glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 150, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = P.brassDark;
    ctx.fillStyle = P.brass;
    ctx.lineWidth = 3;
    // Base, frame, glass, cap, handle.
    rr(lx - 26, ly + 26, 52, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - 20, ly + 26);
    ctx.lineTo(lx - 14, ly - 22);
    ctx.lineTo(lx + 14, ly - 22);
    ctx.lineTo(lx + 20, ly + 26);
    ctx.closePath();
    ctx.fillStyle = state.lanternLit ? '#ffe9a8' : 'rgba(200,210,220,0.55)';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly - 22, 14, Math.PI, 0);
    ctx.fillStyle = P.brass;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly - 34, 12, Math.PI, 0);
    ctx.stroke();
    // The flame, when lit — and the wick, when it is not.
    if (state.lanternLit) {
      ctx.fillStyle = '#ff9a2f';
      ctx.beginPath();
      ctx.moveTo(lx, ly + 22);
      ctx.quadraticCurveTo(lx - 9 + flick, ly + 2, lx + flick * 0.5, ly - 16 + flick);
      ctx.quadraticCurveTo(lx + 9 + flick, ly + 2, lx, ly + 22);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.moveTo(lx, ly + 20);
      ctx.quadraticCurveTo(lx - 4, ly + 8, lx, ly - 4);
      ctx.quadraticCurveTo(lx + 4, ly + 8, lx, ly + 20);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#2c1c0e';
      ctx.lineWidth = 3;
      line(lx - 2, ly + 26, lx + 2, ly + 14);
    }
    // The flint wheel on its side, for the player who reads closely.
    ctx.fillStyle = P.brassDark;
    ctx.beginPath();
    ctx.arc(lx + 24, ly + 8, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- the dropped key ---------------------------------------------------------------
  function drawDroppedKey(state, t) {
    if (!state.keyDropped || state.hasKey) return;
    const x = 1012;
    const y = 470 + Math.sin(t / 600) * 1.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.4);
    ctx.strokeStyle = P.brassDark;
    ctx.fillStyle = P.brass;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-10, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    line(0, 0, 22, 0);
    line(17, 0, 17, 8);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,240,180,0.85)';
    ctx.beginPath();
    ctx.arc(x - 10, y - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- Mira --------------------------------------------------------------------------
  function drawMira(state, t) {
    const m = state.mira;
    const x = m.x;
    const feet = m.y;
    const bob = m.walking ? Math.abs(Math.sin(t / 110)) * 3 : Math.sin(t / 900) * 1.2;
    const top = feet - 108 + bob;
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(m.facing, 1);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ellipse(0, feet + 2, 30, 7);
    ctx.fill();
    // Legs: two steps when walking, still when standing.
    const step = m.walking ? Math.sin(t / 110) * 10 : 0;
    ctx.strokeStyle = '#2c2620';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    line(-6, feet - 34, -6 + step, feet);
    line(6, feet - 34, 6 - step, feet);
    // Coat: teal, flared, with a brass button line.
    ctx.fillStyle = P.teal;
    ctx.beginPath();
    ctx.moveTo(-16, feet - 38);
    ctx.quadraticCurveTo(-20, top + 52, -13, top + 30);
    ctx.lineTo(13, top + 30);
    ctx.quadraticCurveTo(20, top + 52, 16, feet - 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = P.tealDark;
    ctx.fillRect(-13, top + 34, 26, 4);
    // Arms: one swings when walking.
    ctx.strokeStyle = P.teal;
    ctx.lineWidth = 8;
    line(-14, top + 38, -18, top + 62 + (m.walking ? step * 0.6 : 0));
    line(14, top + 38, 18, top + 62 - (m.walking ? step * 0.6 : 0));
    // The red scarf, fluttering.
    ctx.fillStyle = P.scarf;
    ctx.fillRect(-12, top + 22, 24, 10);
    ctx.beginPath();
    ctx.moveTo(-10, top + 28);
    ctx.quadraticCurveTo(-26 - Math.sin(t / 300) * 4, top + 34, -24, top + 44);
    ctx.lineTo(-8, top + 38);
    ctx.closePath();
    ctx.fill();
    // Head, hair bun, and a face that reads at a glance.
    ctx.fillStyle = P.skin;
    ctx.beginPath();
    ctx.arc(0, top + 12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = P.hair;
    ctx.beginPath();
    ctx.arc(0, top + 8, 13, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, top - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241608';
    ctx.beginPath();
    ctx.arc(5, top + 11, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a4a2a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(5, top + 17, 3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // ---- hotspot affordances --------------------------------------------------------------
  function drawHotspots(state, t) {
    if (!state.showHints && !state.hoverId) return;
    for (const h of visibleHotspots(state)) {
      const hovered = state.hoverId === h.id;
      if (!state.showHints && !hovered) continue;
      const pulse = 0.55 + Math.sin(t / 350) * 0.25;
      const cx = h.kind === 'rect' ? h.x + h.w / 2 : h.x;
      const cy = h.kind === 'rect' ? h.y + h.h / 2 : h.y;
      // A small four-point sparkle above the thing, so it reads as usable.
      const sx = h.kind === 'rect' ? h.x + h.w - 8 : h.x + (h.r ?? 30) * 0.6;
      const sy = h.kind === 'rect' ? h.y + 6 : h.y - (h.r ?? 30) * 0.7;
      ctx.fillStyle = `rgba(255,240,180,${hovered ? 1 : pulse})`;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7);
      ctx.quadraticCurveTo(sx, sy, sx + 7, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy + 7);
      ctx.quadraticCurveTo(sx, sy, sx - 7, sy);
      ctx.quadraticCurveTo(sx, sy, sx, sy - 7);
      ctx.fill();
      if (hovered) {
        ctx.strokeStyle = 'rgba(255,240,180,0.9)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        if (h.kind === 'circle') {
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.r + 6, 0, Math.PI * 2);
          ctx.stroke();
        } else if (h.kind === 'rect') {
          rr(h.x - 6, h.y - 6, h.w + 12, h.h + 12, 10);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.ellipse(h.x, h.y, h.rx + 8, h.ry + 8, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // The label, right where the eye already is.
        ctx.font = 'bold 15px Georgia, serif';
        const label = h.label;
        const w = ctx.measureText(label).width + 18;
        const lx = Math.max(8, Math.min(VIEW_W - w - 8, cx - w / 2));
        const ly = Math.max(8, cy - (h.r ?? h.h / 2 ?? 40) - 34);
        ctx.fillStyle = 'rgba(16,22,35,0.88)';
        rr(lx, ly, w, 26, 8);
        ctx.fill();
        ctx.fillStyle = '#f7e3a1';
        ctx.textAlign = 'center';
        ctx.fillText(label, lx + w / 2, ly + 18);
      }
    }
  }

  // ---- the frame -------------------------------------------------------------------------
  function draw(state, now, opts = {}) {
    const t = opts.frozen ? 1200 : now;
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    drawRoom(state, t);
    drawPicture();
    drawWindow(state, t);
    drawDoor(state);
    drawStove(state, t);
    drawShelf(state);
    drawCupboard(state);
    drawRug();
    drawTableAndLantern(state, t);
    drawDroppedKey(state, t);
    drawCat(state, t);
    drawMira(state, t);
    // Warm lamplight over everything, once the lantern burns.
    if (state.lanternLit) {
      const warm = ctx.createRadialGradient(822, 380, 40, 822, 380, 620);
      warm.addColorStop(0, 'rgba(255,200,110,0.20)');
      warm.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    drawHotspots(state, t);
    // Dust speckles and the vignette: the painted finish.
    ctx.fillStyle = 'rgba(255,240,200,0.5)';
    for (const s of tex.speckles) {
      ctx.globalAlpha = s.a;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const vig = ctx.createRadialGradient(640, 300, 260, 640, 300, 760);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10,8,6,0.35)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  return { draw };
}
