// Built-in pictures. Each scene is drawn with flat colors from its palette;
// the engine turns the drawing into numbered regions. Palette[0] is the background.
import { mulberry32 } from './engine.js';

const TAU = Math.PI * 2;

// Older browsers (Chrome before 99, e.g. on Android 11 phones without updates) have no
// ctx.roundRect: without it, drawing a scene throws and the whole gallery stays empty.
// Radii can be a number or a list (all corners / [top-left & bottom-right, others] / 4 corners).
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  const roundRect = function (x, y, w, h, r = 0) {
    const l = Array.isArray(r) ? r : [r];
    const [tl, tr, br, bl] = l.length === 1 ? [l[0], l[0], l[0], l[0]] : l.length === 2 ? [l[0], l[1], l[0], l[1]]
      : l.length === 3 ? [l[0], l[1], l[2], l[1]] : l;
    const m = Math.min(Math.abs(w), Math.abs(h)) / 2;
    const c = (v) => Math.min(Math.max(+v || 0, 0), m);
    const [a, b, d, e] = [c(tl), c(tr), c(br), c(bl)];
    this.moveTo(x + a, y);
    this.arcTo(x + w, y, x + w, y + h, b);
    this.arcTo(x + w, y + h, x, y + h, d);
    this.arcTo(x, y + h, x, y, e);
    this.arcTo(x, y, x + w, y, a);
    this.closePath();
  };
  CanvasRenderingContext2D.prototype.roundRect = roundRect;
  if (typeof OffscreenCanvasRenderingContext2D !== 'undefined') OffscreenCanvasRenderingContext2D.prototype.roundRect ||= roundRect;
  if (typeof Path2D !== 'undefined') Path2D.prototype.roundRect ||= roundRect;
}

function fill(ctx, color, d) {
  ctx.fillStyle = color;
  ctx.fill(typeof d === 'string' ? new Path2D(d) : d);
}
function circle(ctx, color, x, y, r) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function ellipse(ctx, color, x, y, rx, ry, rot = 0) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); ctx.fill();
}
function poly(ctx, color, pts) {
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath(); ctx.fill();
}
function rect(ctx, color, x, y, w, h) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
function star(ctx, color, x, y, r1, r2, n = 5, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1, a = rot + (i * Math.PI) / n;
    pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  poly(ctx, color, pts);
}
function petal(ctx, color, cx, cy, angle, r0, r1, width) {
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(r0, 0);
  ctx.quadraticCurveTo((r0 + r1) / 2, -width, r1, 0);
  ctx.quadraticCurveTo((r0 + r1) / 2, width, r0, 0);
  ctx.fill();
  ctx.restore();
}
function wave(ctx, color, y, amp, len, phase, bottom, w = 1000) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  for (let x = 0; x <= w; x += 10) ctx.lineTo(x, y + Math.sin(x / len * TAU + phase) * amp);
  ctx.lineTo(w, bottom); ctx.closePath(); ctx.fill();
}
function cloud(ctx, color, x, y, s) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 40 * s, 0, TAU);
  ctx.arc(x + 45 * s, y - 20 * s, 50 * s, 0, TAU);
  ctx.arc(x + 100 * s, y, 42 * s, 0, TAU);
  ctx.rect(x, y - 10 * s, 100 * s, 50 * s);
  ctx.fill();
}

// ---------------------------------------------------------------------------
const mandala = {
  id: 's-mandala', name: 'Lotus Mandala', w: 1000, h: 1000,
  palette: ['#f7efe2', '#2d3561', '#c05c7e', '#f3826f', '#ffb961', '#5fb6a8', '#a7d7c5', '#7b5ea7', '#f9d9a6', '#e8a0bf'],
  draw(ctx, P) {
    const c = 500;
    circle(ctx, P[1], c, c, 480);
    circle(ctx, P[8], c, c, 470);
    for (let i = 0; i < 24; i++) petal(ctx, P[i % 2 ? 2 : 7], c, c, (i / 24) * TAU, 330, 468, 50);
    circle(ctx, P[6], c, c, 360);
    for (let i = 0; i < 16; i++) petal(ctx, P[i % 2 ? 5 : 1], c, c, (i / 16) * TAU + TAU / 32, 200, 375, 60);
    circle(ctx, P[3], c, c, 245);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      circle(ctx, P[i % 2 ? 4 : 9], c + Math.cos(a) * 222, c + Math.sin(a) * 222, 17);
    }
    circle(ctx, P[8], c, c, 196);
    for (let i = 0; i < 12; i++) petal(ctx, P[i % 2 ? 3 : 2], c, c, (i / 12) * TAU, 40, 190, 52);
    for (let i = 0; i < 12; i++) petal(ctx, P[4], c, c, (i / 12) * TAU + TAU / 24, 60, 130, 22);
    circle(ctx, P[7], c, c, 70);
    star(ctx, P[4], c, c, 62, 34, 8);
    circle(ctx, P[1], c, c, 26);
    // corner ornaments
    for (const [x, y] of [[0, 0], [1000, 0], [0, 1000], [1000, 1000]]) {
      circle(ctx, P[5], x, y, 120);
      circle(ctx, P[6], x, y, 80);
      circle(ctx, P[2], x, y, 40);
    }
  },
};

const sunset = {
  id: 's-sunset', name: 'Mountain Sunset', w: 1000, h: 1000,
  palette: ['#fde2b8', '#fbc490', '#f79f79', '#e86a6a', '#b04a6b', '#6c3a6e', '#3e2a59', '#2a2147', '#ffe58a', '#ffd166', '#4a7c8c', '#2f5d6b', '#1d3f4d', '#163043'],
  draw(ctx, P) {
    rect(ctx, P[0], 0, 0, 1000, 160);
    rect(ctx, P[1], 0, 160, 1000, 110);
    rect(ctx, P[2], 0, 270, 1000, 110);
    rect(ctx, P[3], 0, 380, 1000, 120);
    circle(ctx, P[8], 600, 470, 130);
    circle(ctx, P[9], 600, 470, 95);
    cloud(ctx, P[1], 120, 130, 1.1);
    cloud(ctx, P[2], 700, 220, 0.9);
    cloud(ctx, P[0], 380, 300, 0.7);
    poly(ctx, P[4], [[0, 520], [160, 330], [260, 420], [420, 260], [560, 440], [640, 380], [800, 300], [1000, 470], [1000, 620], [0, 620]]);
    poly(ctx, P[0], [[420, 260], [470, 320], [440, 310], [410, 340], [380, 305]]);
    poly(ctx, P[0], [[800, 300], [850, 340], [820, 335], [790, 360], [760, 330]]);
    poly(ctx, P[5], [[0, 600], [120, 460], [230, 540], [370, 410], [520, 560], [700, 450], [860, 560], [1000, 500], [1000, 660], [0, 660]]);
    poly(ctx, P[6], [[0, 650], [180, 560], [320, 630], [480, 560], [650, 640], [820, 580], [1000, 640], [1000, 700], [0, 700]]);
    // lake
    rect(ctx, P[10], 0, 700, 1000, 300);
    rect(ctx, P[11], 0, 790, 1000, 90);
    rect(ctx, P[12], 0, 880, 1000, 120);
    // sun reflection
    for (let i = 0; i < 5; i++) {
      const y = 720 + i * 45, wdt = 150 - i * 22;
      rect(ctx, i % 2 ? P[9] : P[8], 600 - wdt / 2, y, wdt, 16);
    }
    // pines
    const pine = (x, base, h, col) => {
      for (let k = 0; k < 3; k++) {
        const top = base - h + k * h * 0.28, wdt = h * (0.22 + k * 0.1);
        poly(ctx, col, [[x, top], [x + wdt, top + h * 0.38], [x - wdt, top + h * 0.38]]);
      }
      rect(ctx, P[7], x - 8, base - h * 0.08, 16, h * 0.12);
    };
    pine(80, 760, 260, P[13]);
    pine(180, 740, 200, P[7]);
    pine(900, 770, 280, P[13]);
    pine(800, 745, 190, P[7]);
  },
};

const balloons = {
  id: 's-balloons', name: 'Balloon Festival', w: 1000, h: 1000,
  palette: ['#cfeefa', '#a8def0', '#ffffff', '#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#073b4c', '#f78c6b', '#9b5de5', '#8bc34a', '#5c9e3c', '#3b7a2f', '#8d6e63'],
  draw(ctx, P) {
    rect(ctx, P[1], 0, 0, 1000, 350);
    cloud(ctx, P[2], 80, 200, 1.2);
    cloud(ctx, P[2], 650, 120, 0.9);
    cloud(ctx, P[2], 520, 560, 1.1);
    const balloon = (x, y, r, cols) => {
      const n = cols.length;
      ctx.save();
      ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.15, 0, 0, TAU); ctx.clip();
      for (let i = 0; i < n; i++) {
        const x0 = x - r + (2 * r * i) / n;
        rect(ctx, cols[i], x0, y - r * 1.2, (2 * r) / n + 1, r * 2.4);
      }
      ctx.restore();
      ellipse(ctx, cols[0], x, y + r * 0.62, r * 0.5, r * 0.1);
      poly(ctx, P[13], [[x - r * 0.42, y + r * 1.02], [x + r * 0.42, y + r * 1.02], [x + r * 0.2, y + r * 1.4], [x - r * 0.2, y + r * 1.4]]);
      rect(ctx, P[7], x - r * 0.22, y + r * 1.4, r * 0.44, r * 0.3);
    };
    balloon(300, 330, 150, [P[3], P[4], P[3], P[4], P[3]]);
    balloon(740, 400, 115, [P[6], P[5], P[2], P[5], P[6]]);
    balloon(560, 160, 70, [P[9], P[8], P[9]]);
    balloon(130, 640, 60, [P[8], P[4], P[8]]);
    balloon(880, 150, 50, [P[5], P[3], P[5]]);
    wave(ctx, P[10], 760, 30, 900, 0, 1000);
    wave(ctx, P[11], 840, 35, 700, 2, 1000);
    wave(ctx, P[12], 920, 25, 600, 4, 1000);
  },
};

const reef = {
  id: 's-reef', name: 'Coral Reef', w: 1000, h: 1000,
  palette: ['#bfe9f2', '#8fd3e8', '#5bb7d6', '#2f8fbf', '#f4d58d', '#ff7f50', '#ff5e78', '#ffb703', '#fb8500', '#8338ec', '#3a86ff', '#2a9d8f', '#1f7a6d', '#ffffff', '#264653'],
  draw(ctx, P) {
    rect(ctx, P[0], 0, 0, 1000, 220);
    wave(ctx, P[1], 220, 15, 400, 0, 1000);
    wave(ctx, P[2], 450, 15, 500, 1, 1000);
    wave(ctx, P[3], 680, 15, 450, 2, 1000);
    wave(ctx, P[4], 860, 22, 520, 0, 1000);
    // seaweed
    const weed = (x, h, col) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - 18, 900);
      for (let y = 0; y <= h; y += 20) ctx.lineTo(x - 18 + Math.sin(y / 60) * 25, 900 - y);
      for (let y = h; y >= 0; y -= 20) ctx.lineTo(x + 18 + Math.sin(y / 60) * 25, 900 - y);
      ctx.fill();
    };
    weed(80, 420, P[11]); weed(150, 300, P[12]); weed(900, 460, P[11]); weed(830, 280, P[12]);
    // coral
    const coral = (x, col, s) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(x - 20 * s, 760, 40 * s, 140, 18 * s);
      ctx.roundRect(x - 80 * s, 700, 36 * s, 120, 18 * s);
      ctx.roundRect(x + 45 * s, 690, 36 * s, 120, 18 * s);
      ctx.roundRect(x - 80 * s, 790, 160 * s, 34 * s, 16 * s);
      ctx.fill();
    };
    coral(330, P[6], 1.2); coral(640, P[9], 1);
    circle(ctx, P[5], 480, 900, 70); circle(ctx, P[7], 480, 900, 40);
    // fish
    const fish = (x, y, s, body, stripe, flip) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
      poly(ctx, body, [[70, 0], [130, -45], [130, 45]]);
      ellipse(ctx, body, 0, 0, 95, 60);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 95, 60, 0, 0, TAU); ctx.clip();
      rect(ctx, stripe, -30, -70, 22, 140); rect(ctx, stripe, 25, -70, 22, 140);
      ctx.restore();
      poly(ctx, stripe, [[-10, -55], [40, -95], [50, -50]]);
      circle(ctx, P[13], -55, -12, 17); circle(ctx, P[14], -58, -12, 8);
      ctx.restore();
    };
    fish(320, 330, 1.3, P[8], P[13], false);
    fish(700, 520, 1, P[10], P[7], true);
    fish(220, 600, 0.8, P[6], P[7], true);
    fish(760, 230, 0.7, P[7], P[9], false);
    for (const [x, y, r] of [[520, 120, 22], [550, 70, 14], [600, 260, 18], [900, 640, 20], [930, 590, 12], [120, 180, 16]]) {
      circle(ctx, P[13], x, y, r); circle(ctx, P[1], x - r * 0.15, y + r * 0.15, r * 0.6);
    }
  },
};

const glass = {
  id: 's-glass', name: 'Stained Glass', w: 800, h: 1000,
  palette: ['#2b2d42', '#e63946', '#f1a208', '#ffd166', '#06d6a0', '#118ab2', '#7b2cbf', '#ef8354', '#90e0ef', '#c1fba4', '#f72585', '#4361ee'],
  draw(ctx, P) {
    const rnd = mulberry32(42);
    const sites = [];
    for (let i = 0; i < 70; i++) sites.push([rnd() * 800, rnd() * 1000]);
    sites.forEach((s, i) => {
      let cell = [[0, 0], [800, 0], [800, 1000], [0, 1000]];
      for (let j = 0; j < sites.length && cell.length; j++) {
        if (j === i) continue;
        const o = sites[j];
        const mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2;
        const nx = o[0] - s[0], ny = o[1] - s[1];
        const inside = (p) => (p[0] - mx) * nx + (p[1] - my) * ny <= 0;
        const out = [];
        for (let k = 0; k < cell.length; k++) {
          const a = cell[k], b = cell[(k + 1) % cell.length];
          const ia = inside(a), ib = inside(b);
          if (ia) out.push(a);
          if (ia !== ib) {
            const da = (a[0] - mx) * nx + (a[1] - my) * ny, db = (b[0] - mx) * nx + (b[1] - my) * ny;
            const t = da / (da - db);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
          }
        }
        cell = out;
      }
      // shrink toward center to leave dark "lead" lines
      const cx = cell.reduce((a, p) => a + p[0], 0) / cell.length;
      const cy = cell.reduce((a, p) => a + p[1], 0) / cell.length;
      const shrunk = cell.map(([x, y]) => {
        const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
        const k = Math.max(0, d - 9) / d;
        return [cx + dx * k, cy + dy * k];
      });
      poly(ctx, P[1 + Math.floor(rnd() * (P.length - 1))], shrunk);
    });
    // rose window
    circle(ctx, P[0], 400, 420, 210);
    circle(ctx, P[3], 400, 420, 196);
    for (let i = 0; i < 10; i++) petal(ctx, P[i % 2 ? 10 : 6], 400, 420, (i / 10) * TAU, 40, 190, 50);
    circle(ctx, P[0], 400, 420, 52);
    circle(ctx, P[8], 400, 420, 42);
  },
};

const lighthouse = {
  id: 's-lighthouse', name: 'Lighthouse Cove', w: 1000, h: 1000,
  palette: ['#1b2a4a', '#24375e', '#ffe9a8', '#fff6d5', '#f4f1ea', '#d62828', '#6b7280', '#4b5563', '#2a9d8f', '#1e6f8f', '#14506b', '#ffffff', '#f2c14e', '#3d405b'],
  draw(ctx, P) {
    rect(ctx, P[1], 0, 300, 1000, 350);
    circle(ctx, P[3], 830, 150, 70);
    circle(ctx, P[0], 860, 130, 62);
    for (const [x, y, s] of [[120, 120, 14], [300, 70, 10], [520, 160, 12], [680, 60, 9], [420, 260, 9], [80, 330, 10], [950, 300, 10]]) star(ctx, P[12], x, y, s * 1.8, s * 0.8);
    // beams
    poly(ctx, P[2], [[430, 270], [0, 120], [0, 300]]);
    poly(ctx, P[2], [[470, 270], [1000, 330], [1000, 470]]);
    // sea
    wave(ctx, P[8], 640, 12, 260, 0, 1000);
    wave(ctx, P[9], 720, 14, 300, 1.5, 1000);
    wave(ctx, P[10], 820, 14, 280, 3, 1000);
    // rocks
    poly(ctx, P[7], [[180, 1000], [230, 760], [340, 700], [560, 690], [700, 760], [780, 1000]]);
    poly(ctx, P[6], [[300, 1000], [330, 800], [430, 740], [520, 790], [560, 1000]]);
    poly(ctx, P[13], [[600, 1000], [640, 860], [720, 820], [800, 900], [830, 1000]]);
    // tower
    const tw = (y) => 60 + (y - 300) * 0.09;
    const band = (y0, y1, col) => poly(ctx, col, [[450 - tw(y0), y0], [450 + tw(y0), y0], [450 + tw(y1), y1], [450 - tw(y1), y1]]);
    band(300, 380, P[5]); band(380, 460, P[4]); band(460, 540, P[5]); band(540, 620, P[4]); band(620, 710, P[5]);
    rect(ctx, P[13], 360, 285, 180, 22);
    rect(ctx, P[3], 395, 210, 110, 75);
    rect(ctx, P[13], 395, 210, 14, 75); rect(ctx, P[13], 491, 210, 14, 75); rect(ctx, P[13], 443, 210, 14, 75);
    poly(ctx, P[5], [[380, 212], [520, 212], [450, 150]]);
    rect(ctx, P[13], 425, 640, 50, 70);
    rect(ctx, P[12], 433, 470, 34, 50);
  },
};

const butterfly = {
  id: 's-butterfly', name: 'Garden Butterfly', w: 1000, h: 1000,
  palette: ['#eaf4e4', '#cde6c1', '#8cc084', '#5f9f5a', '#ff9f1c', '#ffbf69', '#2ec4b6', '#cbf3f0', '#3d2c8d', '#e71d36', '#ffffff', '#fdd9e5', '#f78fb3', '#4a3426'],
  draw(ctx, P) {
    // flowers background
    for (const [x, y, r] of [[120, 130, 70], [880, 860, 80], [140, 880, 60], [880, 140, 55]]) {
      for (let i = 0; i < 6; i++) petal(ctx, P[12], x, y, (i / 6) * TAU, 0, r * 1.6, r * 0.6);
      circle(ctx, P[5], x, y, r * 0.4);
    }
    for (const [x, y, a] of [[300, 900, -0.4], [700, 120, 2.6], [60, 500, 0.3], [940, 520, 3.4]]) petal(ctx, P[2], x, y, a, 0, 180, 50);
    const wing = (sx) => {
      ctx.save(); ctx.translate(500, 500); ctx.scale(sx, 1);
      // upper wing
      fill(ctx, P[8], 'M10 -20 C 80 -330, 420 -360, 400 -150 C 390 -40, 200 20, 10 20 Z');
      fill(ctx, P[4], 'M40 -30 C 100 -280, 370 -310, 360 -160 C 350 -70, 190 -20, 40 0 Z');
      fill(ctx, P[5], 'M80 -50 C 130 -200, 280 -240, 280 -150 C 280 -90, 170 -60, 80 -30 Z');
      // lower wing
      fill(ctx, P[8], 'M10 10 C 200 20, 360 120, 300 280 C 240 400, 60 320, 10 60 Z');
      fill(ctx, P[6], 'M40 40 C 190 50, 310 130, 270 260 C 220 350, 90 290, 40 80 Z');
      fill(ctx, P[7], 'M80 80 C 170 90, 240 150, 220 220 C 190 280, 110 240, 80 120 Z');
      for (const [x, y, r] of [[330, -220, 26], [380, -120, 18], [270, -280, 18], [250, 320, 18], [300, 230, 15]]) circle(ctx, P[10], x, y, r);
      circle(ctx, P[9], 190, -150, 30);
      circle(ctx, P[9], 160, 170, 24);
      ctx.restore();
    };
    wing(1); wing(-1);
    ellipse(ctx, P[13], 500, 520, 26, 170);
    circle(ctx, P[13], 500, 330, 34);
    ctx.save(); ctx.strokeStyle = P[13]; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(490, 305); ctx.quadraticCurveTo(450, 220, 400, 200);
    ctx.moveTo(510, 305); ctx.quadraticCurveTo(550, 220, 600, 200); ctx.stroke(); ctx.restore();
    circle(ctx, P[13], 400, 200, 14); circle(ctx, P[13], 600, 200, 14);
  },
};

const cottage = {
  id: 's-cottage', name: 'Cozy Cottage', w: 1000, h: 1000,
  palette: ['#d7f0fb', '#ffffff', '#ffd23f', '#a7d676', '#7fb85b', '#4e8f3a', '#c97b4b', '#8a4f30', '#e85d4a', '#b23a2b', '#f6e3c3', '#8fd3f4', '#5a3e2b', '#f4a6b7', '#9a9a9a', '#6b6b6b'],
  draw(ctx, P) {
    circle(ctx, P[2], 860, 140, 80);
    cloud(ctx, P[1], 100, 150, 1); cloud(ctx, P[1], 520, 100, 0.8);
    wave(ctx, P[3], 560, 25, 1200, 0.5, 1000);
    wave(ctx, P[4], 740, 20, 900, 2, 1000);
    // trees
    const tree = (x, y, r, col) => {
      rect(ctx, P[12], x - 18, y, 36, 150);
      circle(ctx, col, x, y - r * 0.2, r);
      circle(ctx, col, x - r * 0.6, y + r * 0.2, r * 0.7);
      circle(ctx, col, x + r * 0.6, y + r * 0.2, r * 0.7);
    };
    tree(120, 470, 110, P[5]);
    tree(880, 520, 95, P[5]);
    // house
    rect(ctx, P[10], 280, 450, 440, 300);
    poly(ctx, P[8], [[250, 470], [500, 250], [750, 470]]);
    poly(ctx, P[9], [[250, 470], [500, 250], [520, 268], [290, 470]]);
    rect(ctx, P[7], 600, 270, 60, 120);
    rect(ctx, P[12], 590, 255, 80, 25);
    // door
    ctx.fillStyle = P[6]; ctx.beginPath(); ctx.roundRect(445, 570, 110, 180, [55, 55, 0, 0]); ctx.fill();
    circle(ctx, P[2], 530, 670, 9);
    // windows
    const win = (x, y) => {
      rect(ctx, P[7], x - 8, y - 8, 116, 116);
      rect(ctx, P[11], x, y, 100, 100);
      rect(ctx, P[1], x, y, 46, 46);
      rect(ctx, P[13], x - 14, y + 106, 128, 28);
    };
    win(320, 510); win(580, 510);
    circle(ctx, P[11], 500, 390, 45); rect(ctx, P[1], 475, 365, 22, 22);
    // path & fence
    poly(ctx, P[14], [[455, 750], [545, 750], [640, 1000], [360, 1000]]);
    poly(ctx, P[15], [[470, 820], [530, 820], [560, 900], [440, 900]]);
    for (let x = 20; x < 1000; x += 60) {
      if (x > 340 && x < 640) continue;
      poly(ctx, P[1], [[x, 860], [x + 15, 835], [x + 30, 860], [x + 30, 960], [x, 960]]);
    }
    rect(ctx, P[1], 0, 885, 350, 18); rect(ctx, P[1], 640, 885, 360, 18);
    for (const [x, y, c] of [[200, 790, 13], [260, 820, 8], [750, 800, 13], [820, 830, 8]]) {
      for (let i = 0; i < 5; i++) petal(ctx, P[c], x, y, (i / 5) * TAU, 0, 30, 14);
      circle(ctx, P[2], x, y, 9);
    }
  },
};

const sunflowers = {
  id: 's-sunflowers', name: 'Sunflowers', w: 800, h: 1000,
  palette: ['#cfe8ff', '#a6cfff', '#ffcf3f', '#f9a826', '#e07a1f', '#6b3e26', '#40261a', '#76b852', '#4d8f37', '#2f6b2a', '#3a7ca5', '#2c5d7c', '#e9e1d4'],
  draw(ctx, P) {
    rect(ctx, P[1], 0, 0, 800, 380);
    rect(ctx, P[12], 0, 700, 800, 300);
    // vase
    fill(ctx, P[10], 'M260 700 C 200 780, 220 920, 300 960 L 500 960 C 580 920, 600 780, 540 700 Z');
    rect(ctx, P[11], 225, 800, 350, 50);
    rect(ctx, P[11], 280, 680, 240, 40);
    // stems & leaves
    ctx.save(); ctx.strokeStyle = P[8]; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(400, 690); ctx.quadraticCurveTo(380, 450, 400, 300);
    ctx.moveTo(380, 690); ctx.quadraticCurveTo(250, 520, 200, 470);
    ctx.moveTo(420, 690); ctx.quadraticCurveTo(560, 560, 610, 500);
    ctx.stroke(); ctx.restore();
    petal(ctx, P[7], 390, 560, Math.PI * 1.1, 0, 170, 50);
    petal(ctx, P[9], 410, 600, -0.3, 0, 160, 45);
    petal(ctx, P[7], 300, 560, Math.PI * 1.3, 0, 120, 38);
    const flower = (x, y, r) => {
      for (let i = 0; i < 18; i++) petal(ctx, i % 2 ? P[2] : P[3], x, y, (i / 18) * TAU, r * 0.5, r * 1.65, r * 0.32);
      for (let i = 0; i < 18; i++) petal(ctx, P[4], x, y, (i / 18) * TAU + TAU / 36, r * 0.6, r * 1.15, r * 0.18);
      circle(ctx, P[6], x, y, r * 0.72);
      circle(ctx, P[5], x, y, r * 0.5);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU;
        circle(ctx, P[6], x + Math.cos(a) * r * 0.27, y + Math.sin(a) * r * 0.27, r * 0.08);
      }
    };
    flower(400, 260, 95);
    flower(190, 440, 75);
    flower(620, 470, 70);
  },
};

const nightcat = {
  id: 's-nightcat', name: 'Moonlit Cat', w: 1000, h: 1000,
  palette: ['#18183a', '#26265a', '#36367a', '#fff4c2', '#ffe08a', '#ffffff', '#1a1a1a', '#3b3b3b', '#a35d3d', '#7d4430', '#5e3524', '#ffd166', '#9ae6b4', '#f6a5c0'],
  draw(ctx, P) {
    circle(ctx, P[2], 680, 330, 330);
    circle(ctx, P[1], 680, 330, 250);
    circle(ctx, P[4], 680, 330, 170);
    circle(ctx, P[3], 680, 330, 150);
    circle(ctx, P[4], 630, 290, 26); circle(ctx, P[4], 730, 380, 34); circle(ctx, P[4], 700, 250, 16);
    for (const [x, y, s] of [[100, 100, 16], [250, 220, 11], [420, 80, 13], [90, 400, 10], [950, 80, 12], [930, 620, 10], [330, 420, 9]]) star(ctx, P[11], x, y, s * 1.8, s * 0.75);
    // roofs
    poly(ctx, P[9], [[0, 720], [380, 560], [760, 720], [760, 1000], [0, 1000]]);
    poly(ctx, P[8], [[0, 760], [380, 600], [760, 760], [760, 800], [380, 640], [0, 800]]);
    poly(ctx, P[10], [[600, 820], [820, 700], [1000, 790], [1000, 1000], [600, 1000]]);
    for (let i = 0; i < 4; i++) rect(ctx, P[8], 0, 840 + i * 40, 760, 18);
    rect(ctx, P[7], 160, 520, 80, 160);
    rect(ctx, P[6], 150, 505, 100, 25);
    rect(ctx, P[11], 820, 830, 90, 90); rect(ctx, P[10], 860, 830, 10, 90); rect(ctx, P[10], 820, 870, 90, 10);
    // cat
    const cx = 420, cy = 520;
    fill(ctx, P[6], `M${cx - 60} ${cy + 90} C ${cx - 90} ${cy - 20}, ${cx - 50} ${cy - 90}, ${cx} ${cy - 90} C ${cx + 50} ${cy - 90}, ${cx + 90} ${cy - 20}, ${cx + 60} ${cy + 90} Z`);
    circle(ctx, P[6], cx, cy - 120, 62);
    poly(ctx, P[6], [[cx - 58, cy - 145], [cx - 50, cy - 215], [cx - 10, cy - 172]]);
    poly(ctx, P[6], [[cx + 58, cy - 145], [cx + 50, cy - 215], [cx + 10, cy - 172]]);
    poly(ctx, P[13], [[cx - 48, cy - 160], [cx - 44, cy - 198], [cx - 22, cy - 172]]);
    poly(ctx, P[13], [[cx + 48, cy - 160], [cx + 44, cy - 198], [cx + 22, cy - 172]]);
    ellipse(ctx, P[12], cx - 24, cy - 125, 14, 11);
    ellipse(ctx, P[12], cx + 24, cy - 125, 14, 11);
    ellipse(ctx, P[6], cx - 24, cy - 125, 4, 10);
    ellipse(ctx, P[6], cx + 24, cy - 125, 4, 10);
    ctx.save(); ctx.strokeStyle = P[6]; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx + 50, cy + 80); ctx.bezierCurveTo(cx + 160, cy + 90, cx + 170, cy - 20, cx + 120, cy - 40); ctx.stroke(); ctx.restore();
  },
};

export const SCENES = [mandala, sunset, balloons, reef, butterfly, glass, lighthouse, cottage, sunflowers, nightcat];
