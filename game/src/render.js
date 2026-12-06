// The painter: one file, one job. Everything the eye sees is drawn here on one
// canvas, by hand, from the palette in config.js — no image files, no fetched
// fonts, no library. The grain, the plank joints and the dust speckles are baked
// once from a fixed seed, so the same scene paints the same pixels every run
// and the screenshots stay stable.
//
// The scene, left to right: the stair door, the little stove, the round window
// over the sea, the rug with Brine asleep on it, the table with the storm
// lantern, the cupboard and the high shelf. Mira walks the floor band in front
// of it all.

import { COLORS as C, FLOOR_Y0, FLOOR_Y1, STAGE_H, STAGE_W } from './config.js';
import { between, makeRandom, PAINT_SEED, whole } from './random.js';
import { usableSpots } from './world.js';

/** Bake the painted texture once: plank joints, wall grain, dust speckles. */
function bakeTexture() {
  const rng = makeRandom(PAINT_SEED);
  const joints = [];
  for (let y = FLOOR_Y0 + 8; y < STAGE_H; y += 26) {
    joints.push({
      y,
      cuts: [between(rng, 80, 420), between(rng, 520, 900), between(rng, 980, 1220)],
    });
  }
  const grain = [];
  for (let i = 0; i < 90; i += 1) {
    grain.push({
      x: between(rng, 0, STAGE_W),
      y: between(rng, 0, 430),
      len: between(rng, 18, 70),
      a: between(rng, 0.03, 0.09),
    });
  }
  const dust = [];
  for (let i = 0; i < 130; i += 1) {
    dust.push({
      x: between(rng, 0, STAGE_W),
      y: between(rng, 0, STAGE_H),
      r: between(rng, 0.6, 1.8),
      a: between(rng, 0.04, 0.12),
    });
  }
  return { joints, grain, dust };
}

export function createPainter(canvas) {
  const ctx = canvas.getContext('2d');
  const tex = bakeTexture();

  // ---- little drawing helpers ------------------------------------------------
  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function oval(cx, cy, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  }
  function disc(cx, cy, r) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }
  function seg(x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // ---- the room: plaster, beams, floor ---------------------------------------
  function paintRoom() {
    const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y0);
    wall.addColorStop(0, C.plasterLight);
    wall.addColorStop(1, C.plaster);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, STAGE_W, FLOOR_Y0 + 2);
    // Two upright beams and the crossbeam overhead.
    ctx.fillStyle = C.timber;
    ctx.fillRect(0, 0, 26, FLOOR_Y0);
    ctx.fillRect(STAGE_W - 26, 0, 26, FLOOR_Y0);
    ctx.fillRect(0, 0, STAGE_W, 22);
    // Faint grain strokes on the plaster, each with its own faint alpha.
    for (const gr of tex.grain) {
      ctx.globalAlpha = gr.a;
      ctx.fillStyle = '#000';
      ctx.fillRect(gr.x, gr.y, gr.len, 1.4);
    }
    ctx.globalAlpha = 1;
    // Floor planks with joints, then a soft top-to-bottom shade.
    ctx.fillStyle = C.floorWood;
    ctx.fillRect(0, FLOOR_Y0, STAGE_W, STAGE_H - FLOOR_Y0);
    for (const p of tex.joints) {
      ctx.strokeStyle = C.floorShade;
      ctx.lineWidth = 2;
      seg(0, p.y, STAGE_W, p.y);
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      for (const j of p.cuts) seg(j, p.y, j, p.y + 24);
    }
    const shade = ctx.createLinearGradient(0, FLOOR_Y0, 0, STAGE_H);
    shade.addColorStop(0, 'rgba(255,220,160,0.10)');
    shade.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, FLOOR_Y0, STAGE_W, STAGE_H - FLOOR_Y0);
  }

  // ---- a framed picture of the lighthouse, for the bare wall -------------------
  function paintPortrait() {
    const x = 862;
    const y = 108;
    const w = 96;
    const h = 118;
    ctx.fillStyle = '#3a2412';
    rrect(x - 6, y - 6, w + 12, h + 12, 6);
    ctx.fill();
    ctx.fillStyle = C.brass;
    ctx.fillRect(x - 6, y - 6, w + 12, 4);
    // Inside: dusk sky, a little tower, and its beam.
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#3a4a72');
    sky.addColorStop(0.6, '#c97a4a');
    sky.addColorStop(1, C.seaDeep);
    ctx.fillStyle = sky;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f4ead0';
    disc(x + 70, y + 20, 7);
    ctx.fill();
    // The tower and its red cap.
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(x + 40, y + 34, 14, 62);
    ctx.fillStyle = C.rugWine;
    ctx.fillRect(x + 36, y + 30, 22, 8);
    // Two beams of light from the lamp room.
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
    // The sea at the bottom of the picture.
    ctx.fillStyle = C.seaDeep;
    ctx.fillRect(x, y + 78, w, h - 78);
    ctx.strokeStyle = C.seaGlint;
    ctx.lineWidth = 1.5;
    seg(x + 8, y + 88, x + 40, y + 88);
    seg(x + 56, y + 100, x + 88, y + 100);
  }

  // ---- the round window over the sea -------------------------------------------
  function paintWindow(g, t) {
    const cx = 640;
    const cy = 168;
    const r = 102;
    ctx.save();
    disc(cx, cy, r);
    ctx.clip();
    // Dusk sky: indigo at the top, ember orange at the horizon.
    const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    sky.addColorStop(0, C.duskTop);
    sky.addColorStop(0.62, '#7a5a78');
    sky.addColorStop(0.8, C.duskLow);
    sky.addColorStop(1, C.seaDeep);
    ctx.fillStyle = sky;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // The moon, and its soft road on the water.
    ctx.fillStyle = '#f4ead0';
    disc(cx + 52, cy - 58, 15);
    ctx.fill();
    const road = ctx.createLinearGradient(0, cy - 42, 0, cy + 40);
    road.addColorStop(0, 'rgba(244,234,208,0.28)');
    road.addColorStop(1, 'rgba(244,234,208,0)');
    ctx.fillStyle = road;
    ctx.fillRect(cx + 47, cy - 42, 10, 82);
    // The sea, with slow wave strokes.
    ctx.fillStyle = C.seaDeep;
    ctx.fillRect(cx - r, cy + 34, r * 2, r);
    ctx.strokeStyle = C.seaGlint;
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
    // The Wren, out on the water: hull, mast, one small sail — and, once the
    // lantern is lit, her answering lamp.
    const sx = cx - 48;
    const sy = cy + 58;
    ctx.fillStyle = '#141a26';
    ctx.beginPath();
    ctx.moveTo(sx - 26, sy);
    ctx.lineTo(sx + 26, sy);
    ctx.lineTo(sx + 18, sy + 10);
    ctx.lineTo(sx - 18, sy + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(sx - 2, sy - 34, 3, 34);
    ctx.beginPath();
    ctx.moveTo(sx + 2, sy - 32);
    ctx.lineTo(sx + 22, sy - 8);
    ctx.lineTo(sx + 2, sy - 8);
    ctx.closePath();
    ctx.fill();
    if (g.lit) {
      ctx.fillStyle = '#ffe9a8';
      disc(sx, sy - 38, 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,233,168,0.5)';
      disc(sx, sy - 38, 10);
      ctx.fill();
      // The beam sweeps out from the window across the sea.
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
    // Frame, mullions, and a brass ring.
    ctx.strokeStyle = C.timber;
    ctx.lineWidth = 12;
    disc(cx, cy, r + 4);
    ctx.stroke();
    ctx.strokeStyle = '#3a2412';
    ctx.lineWidth = 5;
    seg(cx - r, cy, cx + r, cy);
    seg(cx, cy - r, cx, cy + r);
    ctx.strokeStyle = C.brass;
    ctx.lineWidth = 3;
    disc(cx, cy, r + 10);
    ctx.stroke();
  }

  // ---- the stair door ------------------------------------------------------------
  function paintDoor(g) {
    const x = 66;
    const y = 176;
    const w = 146;
    const h = 254;
    ctx.fillStyle = '#3a2412';
    rrect(x - 6, y - 6, w + 12, h + 12, 18);
    ctx.fill();
    if (g.door) {
      // Ajar: warm stair light and the dark steps beyond.
      ctx.fillStyle = '#241608';
      rrect(x, y, w, h, 12);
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
      rrect(x, y, w, h, 12);
      ctx.fill();
      ctx.strokeStyle = C.floorShade;
      ctx.lineWidth = 2;
      for (let i = 1; i < 4; i += 1) seg(x + (w / 4) * i, y + 8, x + (w / 4) * i, y + h - 8);
      seg(x + 8, y + h / 2, x + w - 8, y + h / 2);
      // Brass knob and keyhole.
      ctx.fillStyle = C.brass;
      disc(x + w - 26, y + h / 2 + 14, 9);
      ctx.fill();
      ctx.fillStyle = '#241608';
      disc(x + w - 26, y + h / 2 + 44, 4);
      ctx.fill();
      ctx.fillRect(x + w - 28, y + h / 2 + 44, 4, 8);
    }
    // A small painted sign above the door: stairs, up.
    ctx.fillStyle = '#e8d9b0';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('TO THE LIGHT', x + w / 2, y - 16);
  }

  // ---- the little stove ------------------------------------------------------------
  function paintStove(t) {
    const x = 272;
    const y = 322;
    ctx.fillStyle = '#2c2c30';
    rrect(x, y, 118, 108, 8);
    ctx.fill();
    ctx.fillStyle = '#3a3a40';
    rrect(x + 8, y + 8, 102, 60, 6);
    ctx.fill();
    // Embers behind the little grate, breathing slowly.
    const glow = 0.55 + Math.sin(t / 500) * 0.2;
    ctx.fillStyle = `rgba(255,122,47,${glow})`;
    rrect(x + 18, y + 22, 82, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#1c1c20';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) seg(x + 18, y + 30 + i * 8, x + 100, y + 30 + i * 8);
    // Chimney pipe and feet.
    ctx.fillStyle = '#2c2c30';
    ctx.fillRect(x + 44, y - 58, 30, 58);
    ctx.fillStyle = '#3a3a40';
    ctx.fillRect(x + 40, y - 66, 38, 10);
    ctx.fillStyle = '#1c1c20';
    ctx.fillRect(x + 18, y + 84, 82, 10);
  }

  // ---- the high shelf ---------------------------------------------------------------
  function paintShelf(g) {
    const x = 986;
    const y = 74;
    ctx.fillStyle = C.timber;
    ctx.fillRect(x, y + 44, 208, 12);
    // Jars, books, and — until Brine intervenes — the brass key.
    const jars = ['#7a4a6b', '#4a6b7a', '#6b7a4a'];
    jars.forEach((c, i) => {
      ctx.fillStyle = c;
      rrect(x + 14 + i * 46, y + 8, 30, 36, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x + 18 + i * 46, y + 12, 5, 28);
    });
    ctx.fillStyle = C.plaster;
    for (let i = 0; i < 3; i += 1) ctx.fillRect(x + 150 + i * 16, y + 12, 12, 32);
    if (!g.dropped) {
      // The key glints on the shelf, just out of reach.
      ctx.save();
      ctx.translate(x + 178, y + 30);
      ctx.rotate(0.5);
      ctx.strokeStyle = C.brass;
      ctx.lineWidth = 4;
      seg(0, 0, 26, 0);
      disc(-6, 0, 8);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,240,180,0.9)';
      disc(x + 178, y + 26, 3);
      ctx.fill();
    }
  }

  // ---- the cupboard -------------------------------------------------------------------
  function paintCupboard(g) {
    const x = 1036;
    const y = 168;
    const w = 178;
    const h = 262;
    ctx.fillStyle = '#5d3a1e';
    rrect(x - 4, y - 4, w + 8, h + 8, 10);
    ctx.fill();
    ctx.fillStyle = '#7a5230';
    rrect(x, y, w, h, 8);
    ctx.fill();
    // Jam pots on top.
    const pots = ['#a8442f', '#4a6b3a', '#b07a2a'];
    pots.forEach((c, i) => {
      ctx.fillStyle = c;
      rrect(x + 18 + i * 56, y - 26, 34, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#e8d9b0';
      ctx.fillRect(x + 24 + i * 56, y - 30, 22, 6);
    });
    if (g.cupboard) {
      ctx.fillStyle = '#2c1c0e';
      rrect(x + 10, y + 10, w - 20, h - 20, 6);
      ctx.fill();
      // Shelves inside, and one very smug mouse.
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(x + 14, y + 120, w - 28, 8);
      ctx.fillRect(x + 14, y + 220, w - 28, 8);
      ctx.fillStyle = '#8a8a8a';
      oval(x + w - 46, y + h - 46, 14, 10);
      ctx.fill();
      disc(x + w - 34, y + h - 54, 7);
      ctx.fill();
      disc(x + w - 38, y + h - 62, 4);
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
      ctx.strokeStyle = C.floorShade;
      ctx.lineWidth = 2;
      seg(x + w / 2, y + 10, x + w / 2, y + h - 10);
      ctx.fillStyle = C.brass;
      disc(x + w / 2 - 14, y + h / 2, 6);
      ctx.fill();
      disc(x + w / 2 + 14, y + h / 2, 6);
      ctx.fill();
    }
  }

  // ---- the rug and the cat ---------------------------------------------------------------
  function paintRug() {
    oval(640, 516, 212, 42);
    ctx.fillStyle = C.rugWine;
    ctx.fill();
    oval(640, 516, 182, 32);
    ctx.fillStyle = C.rugGold;
    ctx.fill();
    oval(640, 516, 150, 24);
    ctx.fillStyle = C.rugWine;
    ctx.fill();
    ctx.strokeStyle = C.rugGold;
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(640 + Math.cos(a) * 60, 516 + Math.sin(a) * 10);
      ctx.lineTo(640 + Math.cos(a) * 140, 516 + Math.sin(a) * 22);
      ctx.stroke();
    }
  }

  function paintCat(g, t) {
    const x = 612;
    const y = 508;
    const tail = Math.sin(t / 700) * 6;
    ctx.fillStyle = C.catFur;
    // Tail, curled around the loaf.
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 8);
    ctx.quadraticCurveTo(x - 52, y + 16 + tail, x - 30, y + 20);
    ctx.quadraticCurveTo(x - 44, y + 12, x - 34, y + 8);
    ctx.fill();
    // Body: a loaf, asleep until petted.
    oval(x, y + 6, 42, 24);
    ctx.fill();
    ctx.fillStyle = C.catShade;
    disc(x + 30, y - 8, 17);
    ctx.fill();
    // Ears.
    ctx.fillStyle = C.catFur;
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
    ctx.strokeStyle = C.catShade;
    ctx.lineWidth = 2;
    seg(x - 22, y - 4, x - 22, y + 8);
    seg(x - 8, y - 8, x - 8, y + 6);
    seg(x + 6, y - 8, x + 6, y + 6);
    ctx.beginPath();
    ctx.arc(x + 34, y - 10, 4, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    if (g.petted) {
      // Awake now: one green eye open, watching you.
      ctx.fillStyle = '#7ac74f';
      disc(x + 34, y - 10, 2.5);
      ctx.fill();
    }
  }

  // ---- the table and the storm lantern -----------------------------------------------------
  function paintTableLantern(g, t) {
    const tx = 760;
    const ty = 372;
    // Table: top, legs, and a drawer with a brass pull.
    ctx.fillStyle = '#5d3a1e';
    ctx.fillRect(tx - 14, ty + 58, 14, 96);
    ctx.fillRect(tx + 128, ty + 58, 14, 96);
    ctx.fillStyle = '#7a5230';
    rrect(tx - 24, ty + 44, 196, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#6e4526';
    ctx.fillRect(tx + 8, ty + 62, 156, 34);
    ctx.fillStyle = C.brass;
    disc(tx + 86, ty + 79, 6);
    ctx.fill();
    // A book and a mug keep the lantern company.
    ctx.fillStyle = '#4a3a6b';
    ctx.fillRect(tx + 118, ty + 22, 44, 22);
    ctx.fillStyle = '#e8d9b0';
    ctx.fillRect(tx + 118, ty + 22, 44, 5);
    ctx.fillStyle = '#a8442f';
    rrect(tx + 8, ty + 18, 26, 26, 5);
    ctx.fill();
    // The lantern itself, standing on the table.
    const lx = 822;
    const ly = 380;
    const flick = g.lit ? Math.sin(t / 130) * 2 + Math.sin(t / 47) * 1.2 : 0;
    if (g.lit) {
      const glow = ctx.createRadialGradient(lx, ly, 8, lx, ly, 150);
      glow.addColorStop(0, 'rgba(255,214,120,0.5)');
      glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow;
      disc(lx, ly, 150);
      ctx.fill();
    }
    ctx.strokeStyle = C.brassShade;
    ctx.fillStyle = C.brass;
    ctx.lineWidth = 3;
    // Base, frame, glass, cap, handle.
    rrect(lx - 26, ly + 26, 52, 12, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(lx - 20, ly + 26);
    ctx.lineTo(lx - 14, ly - 22);
    ctx.lineTo(lx + 14, ly - 22);
    ctx.lineTo(lx + 20, ly + 26);
    ctx.closePath();
    ctx.fillStyle = g.lit ? '#ffe9a8' : 'rgba(200,210,220,0.55)';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly - 22, 14, Math.PI, 0);
    ctx.fillStyle = C.brass;
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lx, ly - 34, 12, Math.PI, 0);
    ctx.stroke();
    // The flame, when lit — and the wick, when it is not.
    if (g.lit) {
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
      seg(lx - 2, ly + 26, lx + 2, ly + 14);
    }
    // The flint wheel on its side, for the player who reads closely.
    ctx.fillStyle = C.brassShade;
    disc(lx + 24, ly + 8, 6);
    ctx.fill();
  }

  // ---- the dropped key -----------------------------------------------------------------------
  function paintDroppedKey(g, t) {
    if (!g.dropped || g.key) return;
    const x = 1012;
    const y = 470 + Math.sin(t / 600) * 1.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.4);
    ctx.strokeStyle = C.brassShade;
    ctx.fillStyle = C.brass;
    ctx.lineWidth = 3;
    disc(-10, 0, 9);
    ctx.fill();
    ctx.stroke();
    seg(0, 0, 22, 0);
    seg(17, 0, 17, 8);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,240,180,0.85)';
    disc(x - 10, y - 4, 2.5);
    ctx.fill();
  }

  // ---- Mira --------------------------------------------------------------------------------------
  function paintMira(g, t) {
    const m = g.mira;
    const x = m.x;
    const feet = m.y;
    const bob = m.moving ? Math.abs(Math.sin(t / 110)) * 3 : Math.sin(t / 900) * 1.2;
    const top = feet - 108 + bob;
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(m.dir, 1);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    oval(0, feet + 2, 30, 7);
    ctx.fill();
    // Legs: two steps when walking, still when standing.
    const step = m.moving ? Math.sin(t / 110) * 10 : 0;
    ctx.strokeStyle = '#2c2620';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    seg(-6, feet - 34, -6 + step, feet);
    seg(6, feet - 34, 6 - step, feet);
    // Coat: teal, flared, with a brass button line.
    ctx.fillStyle = C.coat;
    ctx.beginPath();
    ctx.moveTo(-16, feet - 38);
    ctx.quadraticCurveTo(-20, top + 52, -13, top + 30);
    ctx.lineTo(13, top + 30);
    ctx.quadraticCurveTo(20, top + 52, 16, feet - 38);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = C.coatShade;
    ctx.fillRect(-13, top + 34, 26, 4);
    // Arms: one swings when walking.
    ctx.strokeStyle = C.coat;
    ctx.lineWidth = 8;
    seg(-14, top + 38, -18, top + 62 + (m.moving ? step * 0.6 : 0));
    seg(14, top + 38, 18, top + 62 - (m.moving ? step * 0.6 : 0));
    // The red scarf, fluttering.
    ctx.fillStyle = C.scarfRed;
    ctx.fillRect(-12, top + 22, 24, 10);
    ctx.beginPath();
    ctx.moveTo(-10, top + 28);
    ctx.quadraticCurveTo(-26 - Math.sin(t / 300) * 4, top + 34, -24, top + 44);
    ctx.lineTo(-8, top + 38);
    ctx.closePath();
    ctx.fill();
    // Head, hair bun, and a face that reads at a glance.
    ctx.fillStyle = C.skinTone;
    disc(0, top + 12, 13);
    ctx.fill();
    ctx.fillStyle = C.hairDark;
    ctx.beginPath();
    ctx.arc(0, top + 8, 13, Math.PI, 0);
    ctx.fill();
    disc(0, top - 4, 6);
    ctx.fill();
    ctx.fillStyle = '#241608';
    disc(5, top + 11, 1.8);
    ctx.fill();
    ctx.strokeStyle = '#8a4a2a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(5, top + 17, 3, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // ---- hotspot affordances -------------------------------------------------------------------------
  function paintSpots(g, t) {
    if (!g.hints && !g.hover) return;
    for (const s of usableSpots(g)) {
      const hovered = g.hover === s.id;
      if (!g.hints && !hovered) continue;
      const pulse = 0.55 + Math.sin(t / 350) * 0.25;
      const cx = s.shape === 'box' ? s.x + s.w / 2 : s.cx;
      const cy = s.shape === 'box' ? s.y + s.h / 2 : s.cy;
      // A small four-point sparkle above the thing, so it reads as usable.
      const sx = s.shape === 'box' ? s.x + s.w - 8 : s.cx + (s.r ?? 30) * 0.6;
      const sy = s.shape === 'box' ? s.y + 6 : s.cy - (s.r ?? 30) * 0.7;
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
        if (s.shape === 'disc') {
          disc(s.cx, s.cy, s.r + 6);
          ctx.stroke();
        } else if (s.shape === 'box') {
          rrect(s.x - 6, s.y - 6, s.w + 12, s.h + 12, 10);
          ctx.stroke();
        } else {
          oval(s.cx, s.cy, s.rx + 8, s.ry + 8);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // The label, right where the eye already is.
        ctx.font = 'bold 15px Georgia, serif';
        const w = ctx.measureText(s.name).width + 18;
        const lx = Math.max(8, Math.min(STAGE_W - w - 8, cx - w / 2));
        const ly = Math.max(8, cy - (s.r ?? s.h / 2 ?? 40) - 34);
        ctx.fillStyle = 'rgba(16,22,35,0.88)';
        rrect(lx, ly, w, 26, 8);
        ctx.fill();
        ctx.fillStyle = C.lampGlass;
        ctx.textAlign = 'center';
        ctx.fillText(s.name, lx + w / 2, ly + 18);
      }
    }
  }

  // ---- the frame ---------------------------------------------------------------------------------------
  function paint(g, now, opts = {}) {
    const t = opts.frozen ? 1200 : now;
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    paintRoom();
    paintPortrait();
    paintWindow(g, t);
    paintDoor(g);
    paintStove(t);
    paintShelf(g);
    paintCupboard(g);
    paintRug();
    paintTableLantern(g, t);
    paintDroppedKey(g, t);
    paintCat(g, t);
    paintMira(g, t);
    // Warm lamplight over everything, once the lantern burns.
    if (g.lit) {
      const warm = ctx.createRadialGradient(822, 380, 40, 822, 380, 620);
      warm.addColorStop(0, 'rgba(255,200,110,0.20)');
      warm.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = warm;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    }
    paintSpots(g, t);
    // Dust speckles and the vignette: the painted finish.
    ctx.fillStyle = 'rgba(255,240,200,0.5)';
    for (const s of tex.dust) {
      ctx.globalAlpha = s.a;
      disc(s.x, s.y, s.r);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const vig = ctx.createRadialGradient(640, 300, 260, 640, 300, 760);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(10,8,6,0.35)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }

  return { paint };
}
