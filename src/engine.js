// Turns any image into a color-by-number puzzle:
// quantize -> smooth -> connected regions -> drop tiny/thin regions -> label positions.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

function kmeans(data, n, k, seed) {
  const rnd = mulberry32(seed);
  const step = Math.max(1, Math.floor(n / 24000));
  const samples = [];
  for (let i = 0; i < n; i += step) {
    const o = i * 4;
    if (data[o + 3] < 128) continue;
    samples.push([data[o], data[o + 1], data[o + 2]]);
  }
  if (!samples.length) samples.push([255, 255, 255]);
  // k-means++ init
  const centers = [samples[Math.floor(rnd() * samples.length)].slice()];
  const d2 = new Float64Array(samples.length).fill(Infinity);
  while (centers.length < k) {
    const c = centers[centers.length - 1];
    let sum = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const d = (s[0] - c[0]) ** 2 + (s[1] - c[1]) ** 2 + (s[2] - c[2]) ** 2;
      if (d < d2[i]) d2[i] = d;
      sum += d2[i];
    }
    if (sum === 0) break;
    let t = rnd() * sum;
    let pick = 0;
    for (let i = 0; i < samples.length; i++) {
      t -= d2[i];
      if (t <= 0) { pick = i; break; }
    }
    centers.push(samples[pick].slice());
  }
  const assign = new Int32Array(samples.length);
  for (let iter = 0; iter < 14; iter++) {
    const acc = centers.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let best = 0, bd = Infinity;
      for (let j = 0; j < centers.length; j++) {
        const c = centers[j];
        const d = (s[0] - c[0]) ** 2 + (s[1] - c[1]) ** 2 + (s[2] - c[2]) ** 2;
        if (d < bd) { bd = d; best = j; }
      }
      assign[i] = best;
      const a = acc[best];
      a[0] += s[0]; a[1] += s[1]; a[2] += s[2]; a[3]++;
    }
    for (let j = 0; j < centers.length; j++) {
      const a = acc[j];
      if (a[3]) centers[j] = [a[0] / a[3], a[1] / a[3], a[2] / a[3]];
    }
  }
  return centers.map((c) => c.map(Math.round));
}

function nearestIndices(data, n, pal) {
  const idx = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    let r = data[o], g = data[o + 1], b = data[o + 2];
    if (data[o + 3] < 128) { r = g = b = 255; }
    let best = 0, bd = Infinity;
    for (let j = 0; j < pal.length; j++) {
      const c = pal[j];
      // weighted RGB distance (cheap perceptual approximation)
      const dr = r - c[0], dg = g - c[1], db = b - c[2];
      const d = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
      if (d < bd) { bd = d; best = j; }
    }
    idx[i] = best;
  }
  return idx;
}

function modeFilter(idx, w, h, k) {
  const out = new Uint8Array(idx.length);
  const counts = new Uint8Array(k);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const cur = idx[i];
      let best = cur, bc = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const v = idx[yy * w + xx];
          counts[v]++;
        }
      }
      bc = counts[cur];
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const v = idx[yy * w + xx];
          if (counts[v] > bc) { bc = counts[v]; best = v; }
          counts[v] = 0;
        }
      }
      counts[cur] = 0;
      out[i] = best;
    }
  }
  return out;
}

function components(idx, w, h) {
  const n = w * h;
  const labels = new Int32Array(n).fill(-1);
  const stack = new Int32Array(n);
  let count = 0;
  for (let s = 0; s < n; s++) {
    if (labels[s] !== -1) continue;
    const c = idx[s];
    let sp = 0;
    stack[sp++] = s;
    labels[s] = count;
    while (sp) {
      const p = stack[--sp];
      const x = p % w;
      if (x > 0 && labels[p - 1] === -1 && idx[p - 1] === c) { labels[p - 1] = count; stack[sp++] = p - 1; }
      if (x < w - 1 && labels[p + 1] === -1 && idx[p + 1] === c) { labels[p + 1] = count; stack[sp++] = p + 1; }
      if (p >= w && labels[p - w] === -1 && idx[p - w] === c) { labels[p - w] = count; stack[sp++] = p - w; }
      if (p < n - w && labels[p + w] === -1 && idx[p + w] === c) { labels[p + w] = count; stack[sp++] = p + w; }
    }
    count++;
  }
  return { labels, count };
}

// Chamfer distance (in pixels) to the nearest region border.
function distanceTransform(labels, w, h) {
  const n = w * h;
  const d = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const l = labels[i];
      const border = x === 0 || y === 0 || x === w - 1 || y === h - 1 ||
        labels[i - 1] !== l || labels[i + 1] !== l || labels[i - w] !== l || labels[i + w] !== l;
      d[i] = border ? 1 : 1e9;
    }
  }
  const D = Math.SQRT2;
  for (let y = 1; y < h; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let v = d[i];
      v = Math.min(v, d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + D, d[i - w + 1] + D);
      d[i] = v;
    }
  }
  for (let y = h - 2; y >= 0; y--) {
    for (let x = w - 2; x >= 1; x--) {
      const i = y * w + x;
      let v = d[i];
      v = Math.min(v, d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + D, d[i + w - 1] + D);
      d[i] = v;
    }
  }
  return d;
}

function regrow(idx, w, h, bad) {
  const n = w * h;
  const queue = new Int32Array(n);
  let qh = 0, qt = 0;
  for (let i = 0; i < n; i++) {
    if (bad[i]) continue;
    const x = i % w;
    if ((x > 0 && bad[i - 1]) || (x < w - 1 && bad[i + 1]) || (i >= w && bad[i - w]) || (i < n - w && bad[i + w])) {
      queue[qt++] = i;
    }
  }
  while (qh < qt) {
    const p = queue[qh++];
    const x = p % w;
    const c = idx[p];
    const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < n - w ? p + w : -1];
    for (const q of nb) {
      if (q >= 0 && bad[q]) { bad[q] = 0; idx[q] = c; queue[qt++] = q; }
    }
  }
}

/**
 * Flat illustrations (SVG, clip art, pixel art) have few exact colors.
 * If so, use those colors exactly instead of approximating them with k-means.
 */
function flatPalette(data, n) {
  const step = Math.max(1, Math.floor(n / 60000));
  const counts = new Map();
  let total = 0;
  for (let i = 0; i < n; i += step) {
    const o = i * 4;
    const key = data[o + 3] < 128 ? 0xffffff : (data[o] << 16) | (data[o + 1] << 8) | data[o + 2];
    counts.set(key, (counts.get(key) || 0) + 1);
    total++;
  }
  const major = [...counts].filter(([, c]) => c / total >= 0.002).sort((a, b) => b[1] - a[1]);
  const covered = major.reduce((s, [, c]) => s + c, 0) / total;
  if (major.length < 2 || major.length > 40 || covered < 0.93) return null;
  return major.map(([k]) => [(k >> 16) & 255, (k >> 8) & 255, k & 255]);
}

/**
 * Cut regions bigger than `maxArea` into compact pieces of the same color
 * (more areas to tap = harder). Pieces grow from seeds inside the region, so each stays connected.
 */
function splitLarge(comp, w, h, maxArea, rnd) {
  const { labels } = comp;
  const n = w * h;
  const size = new Int32Array(comp.count);
  for (let i = 0; i < n; i++) size[labels[i]]++;
  const big = [];
  for (let r = 0; r < comp.count; r++) if (size[r] > maxArea * 1.4) big.push(r);
  if (!big.length) return;
  const lists = new Map(big.map((r) => [r, new Int32Array(size[r])]));
  const fillAt = new Map(big.map((r) => [r, 0]));
  for (let i = 0; i < n; i++) {
    const L = lists.get(labels[i]);
    if (L) { const k = fillAt.get(labels[i]); L[k] = i; fillAt.set(labels[i], k + 1); }
  }
  const queue = new Int32Array(n);
  for (const r of big) {
    const px = lists.get(r);
    const k = Math.round(px.length / maxArea);
    // k-means on pixel coordinates (sampled) to place compact seeds
    const sample = [];
    const st = Math.max(1, Math.floor(px.length / 4000));
    for (let j = 0; j < px.length; j += st) sample.push(px[j]);
    let cs = Array.from({ length: k }, () => {
      const p = sample[Math.floor(rnd() * sample.length)];
      return [p % w, (p / w) | 0];
    });
    for (let it = 0; it < 8; it++) {
      const acc = cs.map(() => [0, 0, 0]);
      for (const p of sample) {
        const x = p % w, y = (p / w) | 0;
        let b = 0, bd = Infinity;
        for (let c = 0; c < cs.length; c++) {
          const d = (x - cs[c][0]) ** 2 + (y - cs[c][1]) ** 2;
          if (d < bd) { bd = d; b = c; }
        }
        acc[b][0] += x; acc[b][1] += y; acc[b][2]++;
      }
      cs = cs.map((c, i) => (acc[i][2] ? [acc[i][0] / acc[i][2], acc[i][1] / acc[i][2]] : c));
    }
    // snap seeds onto region pixels, then grow all pieces at once (BFS)
    for (const p of px) labels[p] = -2;
    let qh = 0, qt = 0;
    cs.forEach(([cx, cy], ci) => {
      let best = -1, bd = Infinity;
      for (const p of sample) {
        const d = (p % w - cx) ** 2 + (((p / w) | 0) - cy) ** 2;
        if (d < bd && labels[p] === -2) { bd = d; best = p; }
      }
      if (best < 0) return;
      labels[best] = ci === 0 ? r : comp.count++;
      queue[qt++] = best;
    });
    while (qh < qt) {
      const p = queue[qh++];
      const x = p % w;
      const l = labels[p];
      if (x > 0 && labels[p - 1] === -2) { labels[p - 1] = l; queue[qt++] = p - 1; }
      if (x < w - 1 && labels[p + 1] === -2) { labels[p + 1] = l; queue[qt++] = p + 1; }
      if (p >= w && labels[p - w] === -2) { labels[p - w] = l; queue[qt++] = p - w; }
      if (p < n - w && labels[p + w] === -2) { labels[p + w] = l; queue[qt++] = p + w; }
    }
  }
}

/**
 * Build a puzzle from ImageData.
 * opts.palette: array of hex colors (exact palette, e.g. for vector scenes); otherwise k-means with opts.colors.
 */
export function buildPuzzle(img, opts = {}) {
  const { width: w, height: h, data } = img;
  const n = w * h;
  const minRadius = opts.minRadius ?? 1.6;
  const minArea = opts.minArea ?? Math.max(24, Math.round(n / 9000));
  let pal = opts.palette ? opts.palette.map(hexToRgb)
    : flatPalette(data, n) || kmeans(data, n, opts.colors ?? 16, opts.seed ?? 7);

  let idx = nearestIndices(data, n, pal);
  idx = modeFilter(idx, w, h, pal.length);
  for (let s = 0; s < Number(opts.smooth || 0); s++) idx = modeFilter(idx, w, h, pal.length);

  let comp, dist;
  for (let iter = 0; iter < 4; iter++) {
    comp = components(idx, w, h);
    dist = distanceTransform(comp.labels, w, h);
    const size = new Int32Array(comp.count);
    const maxD = new Float32Array(comp.count);
    for (let i = 0; i < n; i++) {
      const l = comp.labels[i];
      size[l]++;
      if (dist[i] > maxD[l]) maxD[l] = dist[i];
    }
    const badRegion = new Uint8Array(comp.count);
    let any = false, good = 0;
    for (let r = 0; r < comp.count; r++) {
      if (size[r] < minArea || maxD[r] < minRadius) { badRegion[r] = 1; any = true; } else good++;
    }
    if (!any || good === 0) break;
    const bad = new Uint8Array(n);
    for (let i = 0; i < n; i++) bad[i] = badRegion[comp.labels[i]];
    regrow(idx, w, h, bad);
  }
  comp = components(idx, w, h);
  if (opts.splitArea) splitLarge(comp, w, h, opts.splitArea, mulberry32(opts.seed ?? 7));
  dist = distanceTransform(comp.labels, w, h);
  const { labels, count } = comp;

  // Palette: keep only used colors, number them dark -> light.
  const used = new Uint8Array(pal.length);
  const regionColorOld = new Int32Array(count);
  for (let i = 0; i < n; i++) { used[idx[i]] = 1; regionColorOld[labels[i]] = idx[i]; }
  const order = pal.map((c, i) => i).filter((i) => used[i]).sort((a, b) => lum(pal[a]) - lum(pal[b]));
  const remap = new Int32Array(pal.length).fill(-1);
  order.forEach((old, ni) => { remap[old] = ni; });
  const palette = order.map((i) => pal[i]);

  const regions = new Array(count);
  for (let r = 0; r < count; r++) {
    regions[r] = { color: remap[regionColorOld[r]], size: 0, x: 0, y: 0, rad: 0, x0: w, y0: h, x1: 0, y1: 0, start: 0 };
  }
  for (let i = 0; i < n; i++) {
    const R = regions[labels[i]];
    const x = i % w, y = (i / w) | 0;
    R.size++;
    if (dist[i] > R.rad) { R.rad = dist[i]; R.x = x; R.y = y; }
    if (x < R.x0) R.x0 = x;
    if (x > R.x1) R.x1 = x;
    if (y < R.y0) R.y0 = y;
    if (y > R.y1) R.y1 = y;
  }
  // pixel lists (counting sort)
  let off = 0;
  for (const R of regions) { R.start = off; off += R.size; }
  const pixels = new Int32Array(n);
  const fillPos = regions.map((R) => R.start);
  for (let i = 0; i < n; i++) pixels[fillPos[labels[i]]++] = i;

  return { w, h, labels, regions, pixels, palette };
}
