// Procedural picture generators for the Picture Studio. Each returns a flat-color SVG (1000×1000),
// which the app turns into a color-by-number puzzle. Same style + palette + seed = same picture.

export function rng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  next.range = (lo, hi) => lo + next() * (hi - lo);
  return next;
}

export const PALETTES = [
  { id: 'sunset', en: 'Sunset', de: 'Sonnenuntergang', colors: ['#fff1d6', '#ffd6a5', '#ffb38a', '#ff8c7a', '#e86a8a', '#b5578f', '#6d4c8f', '#3d3b6e', '#f9c74f', '#2a2d54'] },
  { id: 'ocean', en: 'Ocean', de: 'Ozean', colors: ['#e0fbfc', '#c2dfe3', '#98c1d9', '#9db4c0', '#3d5a80', '#5c6b73', '#293241', '#ee6c4d', '#f4d35e', '#2a9d8f'] },
  { id: 'forest', en: 'Forest', de: 'Wald', colors: ['#f1faee', '#f2e8cf', '#d8e2dc', '#a7c957', '#6a994e', '#386641', '#283618', '#dda15e', '#bc6c25', '#bc4749'] },
  { id: 'candy', en: 'Candy', de: 'Bonbon', colors: ['#fff0f6', '#ffd6e8', '#ffc8dd', '#ffafcc', '#ff8fab', '#bde0fe', '#a2d2ff', '#cdb4db', '#8e7dbe', '#5e548e'] },
  { id: 'autumn', en: 'Autumn', de: 'Herbst', colors: ['#fefae0', '#faedcd', '#e9c46a', '#f4a261', '#e76f51', '#d62828', '#9c6644', '#7f5539', '#606c38', '#283618'] },
  { id: 'nordic', en: 'Nordic', de: 'Nordisch', colors: ['#f8f9fa', '#e9ecef', '#cad2c5', '#ced4da', '#adb5bd', '#84a98c', '#52796f', '#354f52', '#2f3e46', '#e07a5f'] },
  { id: 'retro', en: 'Retro', de: 'Retro', colors: ['#fdf0d5', '#f4d58d', '#e9c46a', '#f2a65a', '#ec7357', '#c0392b', '#8ab17d', '#2a9d8f', '#264653', '#1d3557'] },
  { id: 'jewel', en: 'Jewel', de: 'Edelstein', colors: ['#f8f7ff', '#ffd60a', '#ffc300', '#ef476f', '#e63946', '#9d4edd', '#5a189a', '#06d6a0', '#118ab2', '#073b4c'] },
];

const TAU = Math.PI * 2;
const f = (n) => Math.round(n * 10) / 10;
const lum = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
};
const byLum = (cols) => [...cols].sort((a, b) => lum(b) - lum(a)); // light -> dark
const polar = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
const svgDoc = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">\n${body}\n</svg>\n`;
const poly = (pts, fill) => `<path d="M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z" fill="${fill}"/>`;
const circle = (x, y, r, fill) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}"/>`;

/** Pick a color different from the ones listed in `avoid`. */
function pickOther(r, cols, avoid = []) {
  const ok = cols.filter((c) => !avoid.includes(c));
  return r.pick(ok.length ? ok : cols);
}

function petalPath(cx, cy, a, r0, r1, w) {
  const d = [Math.cos(a), Math.sin(a)], n = [-Math.sin(a), Math.cos(a)];
  const m = (r0 + r1) / 2;
  const P = (r, k) => [cx + d[0] * r + n[0] * k, cy + d[1] * r + n[1] * k];
  const [x0, y0] = P(r0, 0), [x1, y1] = P(r1, 0), [qa, qb] = P(m, w), [qc, qd] = P(m, -w);
  return `M${f(x0)} ${f(y0)}Q${f(qa)} ${f(qb)} ${f(x1)} ${f(y1)}Q${f(qc)} ${f(qd)} ${f(x0)} ${f(y0)}Z`;
}

// ---------------------------------------------------------------------------
function mandala(r, cols) {
  const c = 500;
  const n = r.pick([6, 8, 10, 12, 16]);
  const bg = byLum(cols)[0];
  const out = [`<rect width="1000" height="1000" fill="${bg}"/>`];
  // corner ornaments
  const cc = pickOther(r, cols, [bg]);
  const cc2 = pickOther(r, cols, [bg, cc]);
  for (const [x, y] of [[0, 0], [1000, 0], [0, 1000], [1000, 1000]]) {
    out.push(circle(x, y, 150, cc), circle(x, y, 95, cc2), circle(x, y, 45, cc));
  }
  let radius = 480;
  let under = pickOther(r, cols, [bg, cc]);
  out.push(circle(c, c, radius, under));
  while (radius > 70) {
    const kind = r.pick(['petals', 'petals', 'dots', 'star', 'scallop', 'double']);
    const next = radius * r.range(0.68, 0.8);
    const col = pickOther(r, cols, [under]);
    const k = r.pick([1, 2]) * n;
    const off = r() < 0.5 ? 0 : Math.PI / k;
    if (kind === 'petals' || kind === 'double') {
      const w = Math.min(((radius * Math.PI) / k) * 0.75, (radius - next) * 0.9);
      for (let i = 0; i < k; i++) out.push(`<path d="${petalPath(c, c, (i / k) * TAU + off, next * 0.92, radius - 6, w)}" fill="${col}"/>`);
      if (kind === 'double') {
        const col2 = pickOther(r, cols, [col, under]);
        for (let i = 0; i < k; i++) out.push(`<path d="${petalPath(c, c, (i / k) * TAU + off, next, radius * 0.86, w * 0.45)}" fill="${col2}"/>`);
      }
    } else if (kind === 'dots') {
      const rr = (radius + next) / 2, dr = Math.min((radius - next) * 0.38, ((rr * Math.PI) / k) * 0.7);
      for (let i = 0; i < k; i++) out.push(circle(...polar(c, c, rr, (i / k) * TAU + off), dr, col));
    } else if (kind === 'star') {
      const pts = [];
      for (let i = 0; i < k * 2; i++) pts.push(polar(c, c, i % 2 ? next * 0.95 : radius - 8, (i / (k * 2)) * TAU + off));
      out.push(poly(pts, col));
    } else {
      const rr = radius - (radius - next) * 0.4, dr = ((rr * Math.PI) / k) * 0.95;
      for (let i = 0; i < k; i++) out.push(circle(...polar(c, c, rr, (i / k) * TAU + off), dr, col));
    }
    under = pickOther(r, cols, [col]);
    out.push(circle(c, c, next, under));
    radius = next;
  }
  const centre = pickOther(r, cols, [under]);
  const pts = [];
  for (let i = 0; i < n * 2; i++) pts.push(polar(c, c, i % 2 ? radius * 0.5 : radius * 0.92, (i / (n * 2)) * TAU));
  out.push(poly(pts, centre), circle(c, c, radius * 0.32, pickOther(r, cols, [centre])));
  return out.join('\n');
}

// ---------------------------------------------------------------------------
function voronoiCells(r, count, w, h) {
  const sites = Array.from({ length: count }, () => [r() * w, r() * h]);
  return sites.map((s, i) => {
    let cell = [[0, 0], [w, 0], [w, h], [0, h]];
    for (let j = 0; j < sites.length && cell.length; j++) {
      if (j === i) continue;
      const o = sites[j];
      const mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2, nx = o[0] - s[0], ny = o[1] - s[1];
      const side = (p) => (p[0] - mx) * nx + (p[1] - my) * ny;
      const out = [];
      for (let k = 0; k < cell.length; k++) {
        const a = cell[k], b = cell[(k + 1) % cell.length];
        const da = side(a), db = side(b);
        if (da <= 0) out.push(a);
        if ((da <= 0) !== (db <= 0)) {
          const t = da / (da - db);
          out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        }
      }
      cell = out;
    }
    return cell;
  });
}

function shrink(cell, gap) {
  const cx = cell.reduce((a, p) => a + p[0], 0) / cell.length;
  const cy = cell.reduce((a, p) => a + p[1], 0) / cell.length;
  return cell.map(([x, y]) => {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
    const k = Math.max(0, d - gap) / d;
    return [cx + dx * k, cy + dy * k];
  });
}

function stainedGlass(r, cols) {
  const sorted = byLum(cols);
  const lead = sorted[sorted.length - 1];
  const glass = sorted.slice(0, -1);
  const out = [`<rect width="1000" height="1000" fill="${lead}"/>`];
  for (const cell of voronoiCells(r, r.int(45, 85), 1000, 1000)) {
    if (cell.length > 2) out.push(poly(shrink(cell, 7), r.pick(glass)));
  }
  if (r() < 0.6) {
    const n = r.pick([8, 10, 12]);
    const rad = r.int(170, 240);
    const cx = 500, cy = r.pick([500, 420]);
    out.push(circle(cx, cy, rad + 14, lead), circle(cx, cy, rad, r.pick(glass)));
    const pc = r.pick(glass), pc2 = pickOther(r, glass, [pc]);
    for (let i = 0; i < n; i++) out.push(`<path d="${petalPath(cx, cy, (i / n) * TAU, rad * 0.25, rad * 0.95, rad * 0.24)}" fill="${i % 2 ? pc : pc2}"/>`);
    out.push(circle(cx, cy, rad * 0.25, lead), circle(cx, cy, rad * 0.19, r.pick(glass)));
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------
function kaleidoscope(r, cols) {
  const n = r.pick([6, 8, 12]);
  const wedge = TAU / n;
  const bg = byLum(cols)[0];
  const base = pickOther(r, cols, [bg]);
  const shapes = [];
  const count = r.int(10, 18);
  for (let i = 0; i < count; i++) {
    const rr = r.range(60, 470), a = r.range(0, wedge);
    const [x, y] = polar(0, 0, rr, a);
    const col = pickOther(r, cols, [base]);
    const kind = r.pick(['circle', 'tri', 'petal', 'diamond']);
    const s = r.range(25, 85) * (0.5 + rr / 470);
    if (kind === 'circle') shapes.push(circle(x, y, s * 0.7, col));
    else if (kind === 'tri') {
      const t = r.range(0, TAU);
      shapes.push(poly([0, 1, 2].map((k) => polar(x, y, s, t + (k * TAU) / 3)), col));
    } else if (kind === 'diamond') {
      const t = r.range(0, TAU);
      shapes.push(poly([polar(x, y, s, t), polar(x, y, s * 0.5, t + TAU / 4), polar(x, y, s, t + TAU / 2), polar(x, y, s * 0.5, t + (3 * TAU) / 4)], col));
    } else shapes.push(`<path d="${petalPath(0, 0, a, Math.max(0, rr - s), rr + s, s * 0.45)}" fill="${col}"/>`);
  }
  const wedgePath = `M0 0L${f(Math.cos(0) * 700)} 0A700 700 0 0 1 ${f(Math.cos(wedge) * 700)} ${f(Math.sin(wedge) * 700)}Z`;
  const out = [
    `<rect width="1000" height="1000" fill="${bg}"/>`,
    `<defs><clipPath id="w"><path d="${wedgePath}"/></clipPath></defs>`,
    circle(500, 500, 485, base),
    `<clipPath id="disc"><circle cx="500" cy="500" r="485"/></clipPath>`,
    '<g clip-path="url(#disc)">',
  ];
  for (let k = 0; k < n; k++) {
    const flip = k % 2 ? ` scale(1 -1) rotate(${f((-wedge * 180) / Math.PI)})` : '';
    out.push(`<g transform="translate(500 500) rotate(${f((k * wedge * 180) / Math.PI)})${flip}"><g clip-path="url(#w)">${shapes.join('')}</g></g>`);
  }
  out.push('</g>');
  const hub = pickOther(r, cols, [base]);
  out.push(circle(500, 500, r.range(40, 70), hub));
  return out.join('\n');
}

// ---------------------------------------------------------------------------
function ridge(r, y0, rough, steps = 26) {
  const pts = [];
  let y = y0;
  for (let i = 0; i <= steps; i++) {
    y += r.range(-rough, rough);
    y = Math.min(Math.max(y, y0 - rough * 3), y0 + rough * 2);
    pts.push([(i / steps) * 1000, y]);
  }
  return pts;
}

function landscape(r, cols) {
  const s = byLum(cols);
  const out = [];
  // sky bands, light at the top
  const bands = r.int(3, 4);
  const horizon = r.int(520, 620);
  for (let i = 0; i < bands; i++) out.push(`<rect y="${f((i * horizon) / bands)}" width="1000" height="${f(horizon / bands + 2)}" fill="${s[i]}"/>`);
  // sun / moon with halo
  const sx = r.int(180, 820), sy = r.int(220, horizon - 120), sr = r.int(60, 100);
  out.push(circle(sx, sy, sr * 1.45, s[Math.min(bands, s.length - 1)]), circle(sx, sy, sr, r.pick([s[0], cols.find((c) => lum(c) > 170 && lum(c) < 235) || s[1]])));
  // clouds
  for (let i = 0; i < r.int(1, 3); i++) {
    const cx = r.int(80, 820), cy = r.int(80, horizon - 250), k = r.range(0.7, 1.3);
    out.push(`<path d="M${cx} ${cy}a${f(40 * k)} ${f(40 * k)} 0 0 1 ${f(60 * k)} -${f(30 * k)}a${f(55 * k)} ${f(55 * k)} 0 0 1 ${f(100 * k)} 10a${f(40 * k)} ${f(40 * k)} 0 0 1 ${f(20 * k)} ${f(70 * k)}H${cx}a${f(30 * k)} ${f(30 * k)} 0 0 1 0 -${f(50 * k)}z" fill="${s[0]}"/>`);
  }
  // mountain layers: far = lighter, near = darker
  const layers = r.int(3, 5);
  const mid = s.slice(bands, s.length);
  for (let i = 0; i < layers; i++) {
    const y0 = horizon - 220 + i * 70 + r.int(-20, 20);
    const pts = ridge(r, y0, 55 - i * 8, r.int(10, 24));
    const col = mid[Math.min(mid.length - 1, Math.round((i / Math.max(1, layers - 1)) * (mid.length - 2)))];
    out.push(poly([[0, 1000], ...pts, [1000, 1000]], col));
    if (i === 0 && r() < 0.7) { // snow caps on the far range
      for (const [x, y] of pts) if (y < y0 - 60) out.push(poly([[x - 26, y + 34], [x, y], [x + 26, y + 34]], s[0]));
    }
  }
  // lake or meadow in front
  const front = s[s.length - 1];
  if (r() < 0.5) {
    const ly = r.int(780, 840);
    out.push(`<rect y="${ly}" width="1000" height="${1000 - ly}" fill="${s[1]}"/>`);
    for (let i = 0; i < 4; i++) {
      const w = 220 - i * 40;
      out.push(`<rect x="${f(sx - w / 2)}" y="${ly + 22 + i * 38}" width="${f(w)}" height="14" fill="${s[Math.min(bands, s.length - 2)]}"/>`);
    }
  } else {
    out.push(poly([[0, 1000], ...ridge(r, r.int(840, 880), 18, 12), [1000, 1000]], front));
  }
  // pine trees
  const trees = r.int(0, 5);
  for (let i = 0; i < trees; i++) {
    const x = r.pick([r.int(30, 260), r.int(740, 970)]), base = r.int(860, 960), h = r.int(140, 260);
    const col = r.pick(s.slice(-3));
    for (let k = 0; k < 3; k++) {
      const top = base - h + k * h * 0.28, w = h * (0.2 + k * 0.1);
      out.push(poly([[x, top], [x + w, top + h * 0.38], [x - w, top + h * 0.38]], col));
    }
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------
function tiles(r, cols) {
  const n = r.pick([4, 5, 6, 7]);
  const size = 1000 / n;
  const out = [`<rect width="1000" height="1000" fill="${byLum(cols)[0]}"/>`];
  for (let gy = 0; gy < n; gy++) {
    for (let gx = 0; gx < n; gx++) {
      const x = gx * size, y = gy * size;
      const a = r.pick(cols), b = pickOther(r, cols, [a]), c = pickOther(r, cols, [a, b]);
      out.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(size + 1)}" height="${f(size + 1)}" fill="${a}"/>`);
      const kind = r.pick(['quarter', 'quarter2', 'tri', 'circle', 'half', 'rings']);
      const rot = r.int(0, 3) * 90;
      const g = (body) => out.push(`<g transform="translate(${f(x + size / 2)} ${f(y + size / 2)}) rotate(${rot}) translate(${f(-size / 2)} ${f(-size / 2)})">${body}</g>`);
      const S = f(size);
      if (kind === 'quarter') g(`<path d="M0 0H${S}A${S} ${S} 0 0 1 0 ${S}Z" fill="${b}"/>`);
      else if (kind === 'quarter2') g(`<path d="M0 0H${f(size * 0.6)}A${f(size * 0.6)} ${f(size * 0.6)} 0 0 1 0 ${f(size * 0.6)}Z" fill="${b}"/><path d="M${S} ${S}H${f(size * 0.4)}A${f(size * 0.6)} ${f(size * 0.6)} 0 0 1 ${S} ${f(size * 0.4)}Z" fill="${c}"/>`);
      else if (kind === 'tri') g(`<path d="M0 0H${S}V${S}Z" fill="${b}"/>`);
      else if (kind === 'circle') g(`<circle cx="${f(size / 2)}" cy="${f(size / 2)}" r="${f(size * 0.36)}" fill="${b}"/><circle cx="${f(size / 2)}" cy="${f(size / 2)}" r="${f(size * 0.16)}" fill="${c}"/>`);
      else if (kind === 'half') g(`<path d="M0 ${S}A${f(size / 2)} ${f(size / 2)} 0 0 1 ${S} ${S}Z" fill="${b}"/>`);
      else g(`<path d="M0 ${S}V${f(size * 0.2)}A${f(size * 0.8)} ${f(size * 0.8)} 0 0 1 ${f(size * 0.8)} ${S}Z" fill="${b}"/><path d="M0 ${S}V${f(size * 0.55)}A${f(size * 0.45)} ${f(size * 0.45)} 0 0 1 ${f(size * 0.45)} ${S}Z" fill="${c}"/>`);
    }
  }
  return out.join('\n');
}

// ---------------------------------------------------------------------------
export const STYLES = [
  { id: 'mandala', en: 'Mandala', de: 'Mandala', fn: mandala },
  { id: 'glass', en: 'Stained Glass', de: 'Buntglas', fn: stainedGlass },
  { id: 'kaleido', en: 'Kaleidoscope', de: 'Kaleidoskop', fn: kaleidoscope },
  { id: 'landscape', en: 'Landscape', de: 'Landschaft', fn: landscape },
  { id: 'tiles', en: 'Tiles', de: 'Kacheln', fn: tiles },
];

/** Generate one picture. Returns { svg, colors, name: {en, de} }. */
export function generate(styleId, paletteId, seed) {
  const style = STYLES.find((s) => s.id === styleId) || STYLES[0];
  const pal = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];
  const r = rng(seed * 7919 + style.id.length * 131 + pal.id.length);
  const svg = svgDoc(style.fn(r, pal.colors));
  const used = new Set(svg.match(/#[0-9a-f]{6}/gi).map((c) => c.toLowerCase()));
  const tag = String(seed % 1000).padStart(3, '0');
  return {
    svg,
    colors: used.size,
    name: { en: `${style.en} · ${pal.en} ${tag}`, de: `${style.de} · ${pal.de} ${tag}` },
  };
}
