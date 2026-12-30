import { lum } from './engine.js';

const LINE = [150, 156, 166];
const HI_A = [168, 178, 196];
const HI_B = [196, 204, 218];

/** Interactive coloring canvas. */
export class Painter {
  constructor(canvas, puzzle, { order = [], onFill, onColorDone, onComplete } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.p = puzzle;
    this.onFill = onFill;
    this.onColorDone = onColorDone;
    this.onComplete = onComplete;
    const { w, h, regions, palette } = puzzle;

    this.filled = new Uint8Array(regions.length);
    this.order = [];
    this.remaining = new Int32Array(palette.length);
    this.total = new Int32Array(palette.length);
    for (const R of regions) { this.remaining[R.color]++; this.total[R.color]++; }
    for (const r of order) {
      if (r >= 0 && r < regions.length && !this.filled[r]) {
        this.filled[r] = 1; this.order.push(r); this.remaining[regions[r].color]--;
      }
    }
    this.selected = -1;
    this.anims = new Map(); // region -> {x,y,t0,maxR}

    // per-pixel unfilled gray
    this.gray = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const c = palette[regions[puzzle.labels[i]].color];
      this.gray[i] = Math.round(212 + lum(c) * 0.13);
    }

    this.base = document.createElement('canvas');
    this.base.width = w; this.base.height = h;
    this.bctx = this.base.getContext('2d');
    this.img = this.bctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) this.paintPixel(i, performance.now());
    this.bctx.putImageData(this.img, 0, 0);

    this.scale = 1; this.tx = 0; this.ty = 0;
    this.pointers = new Map();
    this.dirty = true;
    this.resize();
    this.fit();
    this.bind();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    for (const [el, ev, fn, o] of this.listeners) el.removeEventListener(ev, fn, o);
  }

  get progress() { return this.order.length / this.p.regions.length; }
  get complete() { return this.order.length === this.p.regions.length; }

  // ---------- pixel rendering ----------
  isFilledAt(i, now) {
    const r = this.p.labels[i];
    if (!this.filled[r]) return false;
    const a = this.anims.get(r);
    if (!a) return true;
    const x = i % this.p.w, y = (i / this.p.w) | 0;
    const rad = a.maxR * Math.min(1, (now - a.t0) / a.dur);
    return (x - a.x) ** 2 + (y - a.y) ** 2 <= rad * rad;
  }

  paintPixel(i, now) {
    const { w, h, labels, regions, palette } = this.p;
    const d = this.img.data;
    const o = i * 4;
    const l = labels[i];
    const x = i % w, y = (i / w) | 0;
    const f = this.isFilledAt(i, now);
    let edge = false;
    // A border line is drawn if this pixel touches a different region on the right/bottom
    // and at least one side of that border is still uncolored.
    if (x < w - 1 && labels[i + 1] !== l && !(f && this.isFilledAt(i + 1, now))) edge = true;
    else if (y < h - 1 && labels[i + w] !== l && !(f && this.isFilledAt(i + w, now))) edge = true;
    let c;
    if (edge) c = LINE;
    else if (f) c = palette[regions[l].color];
    else if (regions[l].color === this.selected) c = ((x >> 2) + (y >> 2)) & 1 ? HI_A : HI_B;
    else { const g = this.gray[i]; d[o] = g; d[o + 1] = g; d[o + 2] = g; d[o + 3] = 255; return; }
    d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
  }

  repaintRegions(list, now = performance.now()) {
    const { w, h, regions, pixels } = this.p;
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (const r of list) {
      const R = regions[r];
      for (let k = R.start, e = R.start + R.size; k < e; k++) {
        const i = pixels[k];
        this.paintPixel(i, now);
        if (i % w > 0) this.paintPixel(i - 1, now);
        if (i >= w) this.paintPixel(i - w, now);
      }
      x0 = Math.min(x0, R.x0 - 1); y0 = Math.min(y0, R.y0 - 1);
      x1 = Math.max(x1, R.x1); y1 = Math.max(y1, R.y1);
    }
    if (x1 < x0) return;
    x0 = Math.max(0, x0); y0 = Math.max(0, y0);
    this.bctx.putImageData(this.img, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    this.dirty = true;
  }

  regionsOfColor(c) {
    const out = [];
    this.p.regions.forEach((R, i) => { if (R.color === c) out.push(i); });
    return out;
  }

  select(c) {
    if (c === this.selected) return;
    const prev = this.selected;
    this.selected = c;
    const list = [];
    this.p.regions.forEach((R, i) => { if (!this.filled[i] && (R.color === c || R.color === prev)) list.push(i); });
    this.repaintRegions(list);
  }

  // ---------- filling ----------
  fill(r, px, py) {
    if (this.filled[r]) return false;
    const R = this.p.regions[r];
    if (R.color !== this.selected) return false;
    this.filled[r] = 1;
    this.order.push(r);
    this.remaining[R.color]--;
    const maxR = Math.hypot(Math.max(px - R.x0, R.x1 - px), Math.max(py - R.y0, R.y1 - py)) + 1;
    this.anims.set(r, { x: px, y: py, t0: performance.now(), dur: Math.min(450, 160 + maxR * 4), maxR });
    this.onFill?.(r);
    if (this.remaining[R.color] === 0) this.onColorDone?.(R.color);
    if (this.complete) setTimeout(() => this.onComplete?.(), 600);
    return true;
  }

  regionAtScreen(sx, sy) {
    const x = Math.floor((sx - this.tx) / this.scale);
    const y = Math.floor((sy - this.ty) / this.scale);
    if (x < 0 || y < 0 || x >= this.p.w || y >= this.p.h) return null;
    return { r: this.p.labels[y * this.p.w + x], x, y };
  }

  tapAt(sx, sy) {
    const hit = this.regionAtScreen(sx, sy);
    if (!hit) return;
    if (!this.filled[hit.r] && this.p.regions[hit.r].color !== this.selected) {
      this.onWrong?.(this.p.regions[hit.r].color);
      return;
    }
    this.fill(hit.r, hit.x, hit.y);
  }

  // ---------- view ----------
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.vw = rect.width; this.vh = rect.height; this.dpr = dpr;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    this.dirty = true;
  }

  get fitScale() { return Math.min(this.vw / this.p.w, this.vh / this.p.h) * 0.94; }
  get maxScale() { return Math.max(this.fitScale * 2, 36); }

  fit(animate = false) {
    const s = this.fitScale;
    const tx = (this.vw - this.p.w * s) / 2, ty = (this.vh - this.p.h * s) / 2;
    if (animate) this.animateView(s, tx, ty); else { this.scale = s; this.tx = tx; this.ty = ty; this.dirty = true; }
  }

  clampView() {
    const s = this.scale;
    const pw = this.p.w * s, ph = this.p.h * s;
    const mx = this.vw * 0.5, my = this.vh * 0.5;
    this.tx = Math.min(Math.max(this.tx, mx - pw), this.vw - mx);
    this.ty = Math.min(Math.max(this.ty, my - ph), this.vh - my);
    if (pw < this.vw) this.tx = Math.min(Math.max(this.tx, 0), this.vw - pw);
    if (ph < this.vh) this.ty = Math.min(Math.max(this.ty, 0), this.vh - ph);
  }

  zoomAt(sx, sy, factor) {
    const s = Math.min(this.maxScale, Math.max(this.fitScale * 0.9, this.scale * factor));
    const k = s / this.scale;
    this.tx = sx - (sx - this.tx) * k;
    this.ty = sy - (sy - this.ty) * k;
    this.scale = s;
    this.clampView();
    this.dirty = true;
  }

  animateView(s, tx, ty, dur = 450) {
    const from = { s: this.scale, tx: this.tx, ty: this.ty };
    const t0 = performance.now();
    this.viewAnim = (now) => {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - (1 - t) ** 3;
      this.scale = from.s + (s - from.s) * e;
      this.tx = from.tx + (tx - from.tx) * e;
      this.ty = from.ty + (ty - from.ty) * e;
      this.dirty = true;
      if (t >= 1) this.viewAnim = null;
    };
  }

  /** Zoom to an uncolored region of the selected color. Returns false if none. */
  hint() {
    const { regions } = this.p;
    let best = -1;
    for (let i = 0; i < regions.length; i++) {
      if (this.filled[i] || regions[i].color !== this.selected) continue;
      if (best < 0 || regions[i].rad > regions[best].rad) best = i;
    }
    if (best < 0) return false;
    const R = regions[best];
    const s = Math.min(this.maxScale, Math.max(this.scale, 22 / Math.max(R.rad, 1)));
    this.animateView(s, this.vw / 2 - (R.x + 0.5) * s, this.vh / 2 - (R.y + 0.5) * s);
    this.pulse = { r: best, t0: performance.now() + 300 };
    return true;
  }

  // ---------- input ----------
  bind() {
    this.listeners = [];
    const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); this.listeners.push([el, ev, fn, o]); };
    const c = this.canvas;
    const pos = (e) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

    on(c, 'pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      const [x, y] = pos(e);
      this.pointers.set(e.pointerId, { x, y, sx: x, sy: y, t: performance.now() });
      this.viewAnim = null;
      if (this.pointers.size === 1) {
        this.gesture = { moved: false, painting: false };
        clearTimeout(this.holdTimer);
        this.holdTimer = setTimeout(() => {
          if (this.gesture && !this.gesture.moved && this.pointers.size === 1) {
            this.gesture.painting = true;
            navigator.vibrate?.(10);
            this.tapAt(x, y);
          }
        }, 320);
      } else {
        clearTimeout(this.holdTimer);
        if (this.gesture) { this.gesture.moved = true; this.gesture.painting = false; }
        const pts = [...this.pointers.values()];
        this.pinch = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), mx: (pts[0].x + pts[1].x) / 2, my: (pts[0].y + pts[1].y) / 2 };
      }
    });

    on(c, 'pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const [x, y] = pos(e);
      const dx = x - p.x, dy = y - p.y;
      p.x = x; p.y = y;
      if (this.pointers.size === 1) {
        if (this.gesture.painting) { this.tapAt(x, y); return; }
        if (!this.gesture.moved && Math.hypot(x - p.sx, y - p.sy) > 7) { this.gesture.moved = true; clearTimeout(this.holdTimer); }
        if (this.gesture.moved) { this.tx += dx; this.ty += dy; this.clampView(); this.dirty = true; }
      } else if (this.pointers.size === 2 && this.pinch) {
        const pts = [...this.pointers.values()];
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const mx = (pts[0].x + pts[1].x) / 2, my = (pts[0].y + pts[1].y) / 2;
        this.tx += mx - this.pinch.mx; this.ty += my - this.pinch.my;
        this.zoomAt(mx, my, d / (this.pinch.d || d));
        this.pinch = { d, mx, my };
      }
    });

    const up = (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      this.pointers.delete(e.pointerId);
      clearTimeout(this.holdTimer);
      if (this.pointers.size === 0) {
        if (this.gesture && !this.gesture.moved && !this.gesture.painting && e.type === 'pointerup') this.tapAt(p.x, p.y);
        this.gesture = null;
        this.pinch = null;
      } else if (this.pointers.size === 1) {
        this.pinch = null;
      }
    };
    on(c, 'pointerup', up);
    on(c, 'pointercancel', up);

    on(c, 'wheel', (e) => {
      e.preventDefault();
      const [x, y] = pos(e);
      if (e.ctrlKey || Math.abs(e.deltaX) < 1 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50) {
        this.zoomAt(x, y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0025)));
      } else {
        this.tx -= e.deltaX; this.ty -= e.deltaY; this.clampView(); this.dirty = true;
      }
    }, { passive: false });

    on(c, 'dblclick', (e) => { const [x, y] = pos(e); this.zoomAt(x, y, 2); });

    this.ro = new ResizeObserver(() => {
      const oldFit = this.fitScale;
      const wasFit = Math.abs(this.scale - oldFit) < 1e-6;
      this.resize();
      if (wasFit || this.scale < this.fitScale) this.fit(); else this.clampView();
    });
    this.ro.observe(c);
  }

  // ---------- frame ----------
  loop(now) {
    this.raf = requestAnimationFrame(this.loop);
    this.viewAnim?.(now);
    if (this.anims.size) {
      const done = [];
      for (const [r, a] of this.anims) if (now - a.t0 >= a.dur) done.push(r);
      this.repaintRegions([...this.anims.keys()], now);
      for (const r of done) this.anims.delete(r);
      if (done.length) this.repaintRegions(done, now);
    }
    if (this.pulse) this.dirty = true;
    if (!this.dirty) return;
    this.dirty = false;
    this.draw(now);
  }

  draw(now) {
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.vw, this.vh);
    ctx.save();
    ctx.translate(this.tx, this.ty);
    ctx.scale(this.scale, this.scale);
    ctx.imageSmoothingEnabled = this.scale * dpr < 5;
    ctx.imageSmoothingQuality = 'high';
    ctx.shadowColor = 'rgba(6,10,22,.5)';
    ctx.shadowBlur = 18 / this.scale;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, this.p.w, this.p.h);
    ctx.shadowColor = 'transparent';
    ctx.drawImage(this.base, 0, 0);
    ctx.restore();

    // numbers
    const s = this.scale;
    const { regions } = this.p;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const vx0 = -this.tx / s, vy0 = -this.ty / s, vx1 = (this.vw - this.tx) / s, vy1 = (this.vh - this.ty) / s;
    for (let r = 0; r < regions.length; r++) {
      if (this.filled[r]) continue;
      const R = regions[r];
      const sr = R.rad * s;
      if (sr < 5.5) continue;
      if (R.x < vx0 - R.rad || R.x > vx1 + R.rad || R.y < vy0 - R.rad || R.y > vy1 + R.rad) continue;
      const label = String(R.color + 1);
      const fs = Math.min(sr * (label.length > 1 ? 1.05 : 1.35), 34);
      if (fs < 7) continue;
      const sel = R.color === this.selected;
      ctx.font = `${sel ? 700 : 500} ${fs}px ui-rounded, system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.fillStyle = sel ? '#1f2a44' : '#6b7280';
      ctx.fillText(label, this.tx + (R.x + 0.5) * s, this.ty + (R.y + 0.5) * s + fs * 0.04);
    }

    if (this.pulse) {
      const t = (now - this.pulse.t0) / 1400;
      if (t > 1) this.pulse = null;
      else if (t > 0) {
        const R = regions[this.pulse.r];
        ctx.strokeStyle = `rgba(229,49,107,${1 - t})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(this.tx + (R.x + 0.5) * s, this.ty + (R.y + 0.5) * s, 12 + t * 40, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

/** Render a puzzle state (filled colored, rest light gray) to a canvas of given max size. */
export function renderState(puzzle, filledSet, size, { lines = false } = {}) {
  const { w, h, labels, regions, palette } = puzzle;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let i = 0; i < w * h; i++) {
    const l = labels[i];
    const o = i * 4;
    let col;
    if (filledSet[l]) col = palette[regions[l].color];
    else {
      const g = Math.round(212 + lum(palette[regions[l].color]) * 0.13);
      col = [g, g, g];
    }
    if (lines && !filledSet[l]) {
      const x = i % w;
      if ((x < w - 1 && labels[i + 1] !== l) || (i + w < w * h && labels[i + w] !== l)) col = LINE;
    }
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (!size) return c;
  const k = size / Math.max(w, h);
  const out = document.createElement('canvas');
  out.width = Math.round(w * k); out.height = Math.round(h * k);
  const o2 = out.getContext('2d');
  o2.imageSmoothingQuality = 'high';
  o2.drawImage(c, 0, 0, out.width, out.height);
  return out;
}
