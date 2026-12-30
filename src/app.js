import { buildPuzzle, lum } from './engine.js';
import { Painter, renderState } from './painter.js';
import { SCENES } from './scenes.js';
import { progress, userPics } from './storage.js';
import { t, nameOf, setLang, getLang, applyStatic } from './i18n.js';
import { LEVELS, imagePuzzle } from './levels.js';

const lvName = (i) => t(`lv${i}.name`);

const $ = (s) => document.querySelector(s);
const els = {
  gallery: $('#gallery'), paint: $('#paint'), grid: $('#grid'), empty: $('#empty'),
  canvas: $('#canvas'), palette: $('#palette'), loading: $('#loading'),
  progBar: $('#progBar'), progText: $('#progText'), toast: $('#toast'),
  done: $('#done'), replay: $('#replay'), create: $('#create'),
};

const puzzleCache = new Map();
const sceneThumbs = new Map();
let tab = 'library';
let painter = null;
let current = null; // { id, name, puzzle }
let saveTimer = 0;

// ---------------- helpers ----------------
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

function toast(msg, ms = 1800) {
  els.toast.textContent = msg;
  els.toast.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { els.toast.hidden = true; }, ms);
}

function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

function drawScene(scene, maxDim) {
  const k = maxDim / Math.max(scene.w, scene.h);
  const c = document.createElement('canvas');
  c.width = Math.round(scene.w * k);
  c.height = Math.round(scene.h * k);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.scale(k, k);
  ctx.fillStyle = scene.palette[0];
  ctx.fillRect(0, 0, scene.w, scene.h);
  scene.draw(ctx, scene.palette);
  return c;
}


let libraryFiles = null; // the pictures in pictures/, listed in pictures.json
async function getLibraryFiles() {
  if (!libraryFiles) {
    try {
      const r = await fetch('pictures/pictures.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      libraryFiles = (await r.json()).filter((x) => x && x.id && x.file).map((x) => ({
        id: 'f-' + x.id, names: { en: x.name || x.id, de: x.name_de }, src: 'pictures/' + x.file, colors: x.colors || 16,
      }));
    } catch { return []; } // not reachable: the drawn pictures are still there, and the next visit asks again
  }
  return libraryFiles;
}

async function findSource(id) {
  const scene = SCENES.find((s) => s.id === id);
  if (scene) return { scene, name: scene.name };
  const file = (await getLibraryFiles()).find((f) => f.id === id);
  if (file) return file;
  const pic = await userPics.get(id);
  if (pic) return pic;
  throw new Error('Picture not found');
}

function getPuzzle(id, lv) {
  const key = id + '|' + lv;
  if (!puzzleCache.has(key)) {
    const p = buildEntry(id, lv);
    p.catch(() => puzzleCache.delete(key));
    puzzleCache.set(key, p);
  }
  return puzzleCache.get(key);
}

async function buildEntry(id, lv) {
  const L = LEVELS[lv] || LEVELS[1];
  const src = await findSource(id);
  let puzzle;
  if (src.scene) {
    const canvas = drawScene(src.scene, 1000);
    await nextFrame();
    const n = canvas.width * canvas.height;
    const data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    puzzle = buildPuzzle(data, { palette: src.scene.palette, ...L.scene, splitArea: L.split ? Math.round(n / L.split) : 0 });
  } else {
    const im = await loadImage(src.src);
    await nextFrame();
    puzzle = imagePuzzle(im, src.colors, lv);
  }
  return { id, src, puzzle, lv };
}

// ---------------- difficulty picker ----------------
let levelDone = null;
function cancelLevel() { levelDone?.(null); }

function chooseLevel(id, name) {
  cancelLevel();
  const token = {};
  chooseLevel.token = token;
  const sheet = $('#level');
  $('#levelName').textContent = name;
  let def = 1;
  try { def = +(localStorage.getItem('gbcb:lv') ?? 1); } catch { /* ignore */ }
  const box = $('#levelList');
  box.replaceChildren(...LEVELS.map((L, i) => {
    const b = document.createElement('button');
    b.className = 'lvl' + (i === def ? ' on' : '');
    b.innerHTML = `<b></b><span></span><small></small>`;
    b.querySelector('b').textContent = lvName(i);
    b.querySelector('span').textContent = t(`lv${i}.desc`);
    b.querySelector('small').textContent = t('level.counting');
    b.dataset.lv = i;
    return b;
  }));
  sheet.hidden = false;
  // fill in area counts in the background (also pre-builds the puzzle)
  (async () => {
    for (let i = 0; i < LEVELS.length; i++) {
      try {
        const e = await getPuzzle(id, i);
        if (chooseLevel.token !== token) return;
        const s = box.querySelector(`[data-lv="${i}"] small`);
        if (s) s.textContent = t('level.count', { a: e.puzzle.regions.length, c: e.puzzle.palette.length });
      } catch { /* shown on open */ }
    }
  })();
  return new Promise((resolve) => {
    const done = (v) => {
      if (chooseLevel.token === token) { sheet.hidden = true; box.onclick = null; $('#levelCancel').onclick = null; levelDone = null; }
      resolve(v);
    };
    levelDone = done;
    box.onclick = (e) => {
      const b = e.target.closest('.lvl');
      if (!b) return;
      try { localStorage.setItem('gbcb:lv', b.dataset.lv); } catch { /* ignore */ }
      done(+b.dataset.lv);
    };
    $('#levelCancel').onclick = () => done(null);
  });
}

// ---------------- gallery ----------------
function sceneThumb(scene) {
  if (!sceneThumbs.has(scene.id)) sceneThumbs.set(scene.id, drawScene(scene, 320).toDataURL('image/png'));
  return sceneThumbs.get(scene.id);
}

function card({ id, name, img, fresh, pct, done, onMore }) {
  const b = document.createElement('div');
  b.className = 'card';
  b.role = 'button';
  b.tabIndex = 0;
  b.innerHTML = `
    <img alt="" loading="lazy" class="${fresh ? 'fresh' : ''}">
    ${pct > 0 && !done ? `<div class="pbar"><i style="width:${pct}%"></i></div>` : ''}
    ${done ? '<div class="badge">✓</div>' : ''}
    <div class="meta"><span></span><em>${done ? t('card.done') : pct > 0 ? pct + '%' : ''}</em></div>`;
  b.querySelector('img').src = img;
  b.querySelector('.meta span').textContent = name;
  if (onMore) {
    const m = document.createElement('button');
    m.className = 'more';
    m.ariaLabel = t('aria.options');
    // Drawn rather than the ⋯ character, which sits off-center in iOS fonts.
    m.innerHTML = '<svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>';
    m.onclick = (e) => { e.stopPropagation(); onMore(); };
    b.append(m);
  }
  const open = () => { location.hash = '#/p/' + encodeURIComponent(id); };
  b.onclick = open;
  b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
  return b;
}

function progressInfo(id) {
  const p = progress.get(id);
  if (!p) return { pct: 0, done: false, started: false };
  return { pct: p.n ? Math.floor((p.order.length / p.n) * 100) : 0, done: !!p.done, started: true, lv: p.lv };
}

async function renderGallery() {
  const items = [];
  const scenes = [
    ...(await getLibraryFiles()).map((f) => ({ ...f, name: nameOf(f) })),
    ...SCENES.map((s) => ({ id: s.id, name: nameOf({ scene: s }), scene: s })),
  ];
  const mine = (await userPics.list()).map((p) => ({ id: p.id, name: nameOf(p), src: p.src, user: true }));
  const all = [...scenes, ...mine];
  let list;
  if (tab === 'library') list = scenes;
  else if (tab === 'mine') list = mine;
  else list = all.filter((x) => progressInfo(x.id).done);

  for (const x of list) {
    const info = progressInfo(x.id);
    const saved = progress.thumb(x.id);
    let img = saved || x.src;
    // One picture that can't be drawn must not take the whole gallery with it.
    if (!img && x.scene) try { img = sceneThumb(x.scene); } catch (e) { console.error(e); continue; }
    items.push(card({
      id: x.id, name: x.name, img, fresh: !saved, pct: info.pct, done: info.done,
      onMore: (info.started || x.user) ? () => moreMenu(x, info) : null,
    }));
  }
  els.grid.replaceChildren(...items);
  els.empty.hidden = items.length > 0;
  els.empty.textContent = t(tab === 'mine' ? 'empty.mine' : 'empty.done');
}

/** In-app dialog (browser confirm() popups are blocked in some browsers/web views). */
function ask(title, message, options) {
  return new Promise((resolve) => {
    const sheet = $('#ask');
    $('#askTitle').textContent = title;
    $('#askMsg').textContent = message || '';
    $('#askMsg').hidden = !message;
    const finish = (v) => { sheet.hidden = true; sheet.onclick = null; resolve(v); };
    $('#askBtns').replaceChildren(...[...options, { label: t('cancel'), value: null }].map((o) => {
      const b = document.createElement('button');
      b.className = 'btn ' + (o.kind || '');
      b.textContent = o.label;
      if (o.value === null) b.dataset.close = '';
      b.onclick = () => finish(o.value);
      return b;
    }));
    sheet.onclick = (e) => { if (e.target === sheet) finish(null); };
    sheet.hidden = false;
  });
}

async function moreMenu(x, info) {
  const opts = [];
  if (info.started) opts.push({ label: t(info.done ? 'menu.again' : 'menu.restart'), value: 'reset', kind: 'primary' });
  if (x.user) opts.push({ label: t('menu.delete'), value: 'delete', kind: 'danger' });
  const lv = info.lv != null && LEVELS[info.lv] ? lvName(info.lv) : '';
  const status = info.done ? t('status.done', { lv }) : info.started ? t('status.progress', { pct: info.pct, lv }) : '';
  const choice = await ask(x.name, status, opts);
  if (choice === 'reset') {
    if (info.pct > 0 && !(await ask(t('restart.title'), t('restart.msg'),
      [{ label: t('restart.ok'), value: true, kind: 'danger' }]))) return;
    progress.clear(x.id);
    renderGallery();
    return;
  }
  if (choice === 'delete') {
    if (!(await ask(t('delete.title', { name: x.name }), t('delete.msg'),
      [{ label: t('delete.ok'), value: true, kind: 'danger' }]))) return;
    progress.clear(x.id);
    for (const k of [...puzzleCache.keys()]) if (k.startsWith(x.id + '|')) puzzleCache.delete(k);
    await userPics.del(x.id);
    renderGallery();
  }
}

document.querySelectorAll('.tab[data-tab]').forEach((t) => {
  t.onclick = () => {
    document.querySelectorAll('.tab[data-tab]').forEach((o) => o.classList.toggle('active', o === t));
    tab = t.dataset.tab;
    renderGallery();
  };
});

// ---------------- painting ----------------
function buildPalette() {
  const { palette } = current.puzzle;
  els.palette.replaceChildren(...palette.map((c, i) => {
    const b = document.createElement('button');
    b.className = 'sw';
    b.dataset.c = i;
    b.style.setProperty('--c', `rgb(${c})`);
    b.style.setProperty('--fg', lum(c) > 165 ? '#10182e' : '#fff');
    b.innerHTML = `<i>${i + 1}</i>`;
    b.ariaLabel = t('aria.color', { n: i + 1 });
    b.onclick = () => selectColor(i);
    return b;
  }));
  updatePalette();
}

function updatePalette() {
  const p = painter;
  els.palette.querySelectorAll('.sw').forEach((b) => {
    const c = +b.dataset.c;
    const pct = 100 - (p.remaining[c] / p.total[c]) * 100;
    b.style.setProperty('--p', pct.toFixed(1));
    b.classList.toggle('done', p.remaining[c] === 0);
    b.classList.toggle('sel', c === p.selected);
  });
  const pct = Math.floor(p.progress * 100);
  els.progBar.style.width = p.progress * 100 + '%';
  els.progText.textContent = pct + '%';
}

function selectColor(c) {
  painter.select(c);
  updatePalette();
  const b = els.palette.querySelector(`[data-c="${c}"]`);
  b?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

function nextColor(from) {
  const n = painter.remaining.length;
  for (let k = 1; k <= n; k++) {
    const c = (from + k) % n;
    if (painter.remaining[c] > 0) return c;
  }
  return -1;
}

function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 400);
}

function saveNow() {
  clearTimeout(saveTimer);
  if (!painter || !current) return;
  progress.set(current.id, { order: painter.order, n: current.puzzle.regions.length, lv: current.lv, done: painter.complete });
}

function saveThumb() {
  if (!painter || !current || painter.order.length === 0) return;
  const c = renderState(current.puzzle, painter.filled, 320);
  progress.setThumb(current.id, c.toDataURL('image/jpeg', 0.82));
}

async function openPicture(id) {
  els.gallery.hidden = true;
  els.paint.hidden = false;
  els.loading.hidden = false;
  els.palette.replaceChildren();
  painter?.destroy();
  painter = null;
  current = null;
  $('#levelBtn').textContent = '';
  els.canvas.getContext('2d').reset?.();
  await nextFrame();
  const here = () => location.hash === '#/p/' + encodeURIComponent(id);
  const saved = progress.get(id);
  let lv = saved?.lv;
  try {
    if (lv == null) {
      const src = await findSource(id);
      lv = await chooseLevel(id, nameOf(src));
      if (lv == null) { if (here()) location.hash = ''; return; }
      if (!here()) return;
    }
    if (!here()) return;
    current = await getPuzzle(id, lv);
  } catch (e) {
    console.error(e);
    toast(t('toast.openFail'));
    location.hash = '';
    return;
  }
  if (!here()) return; // navigated away meanwhile
  const order = saved && saved.lv === lv && saved.n === current.puzzle.regions.length ? saved.order : [];
  if (!order.length) progress.set(id, { order: [], n: current.puzzle.regions.length, lv, done: false });
  painter?.destroy();
  painter = new Painter(els.canvas, current.puzzle, {
    order,
    onFill: () => { updatePalette(); saveSoon(); },
    onColorDone: (c) => {
      navigator.vibrate?.([8, 40, 8]);
      const n = nextColor(c);
      const me = painter;
      setTimeout(() => { if (painter !== me) return; if (n >= 0) selectColor(n); updatePalette(); }, 250);
    },
    onComplete: () => { saveNow(); saveThumb(); showDone(); },
  });
  painter.onWrong = (c) => {
    const b = els.palette.querySelector(`[data-c="${c}"]`);
    if (!b) return;
    b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge');
  };
  els.loading.hidden = true;
  $('#levelBtn').textContent = lvName(lv);
  buildPalette();
  const first = nextColor(-1);
  if (first >= 0) selectColor(first);
  else showDone();
}

function closePicture() {
  cancelLevel();
  if (painter) { saveNow(); saveThumb(); painter.destroy(); painter = null; }
  current = null;
  els.done.hidden = true;
  els.paint.hidden = true;
  els.gallery.hidden = false;
  renderGallery();
}

$('#backBtn').onclick = () => { location.hash = ''; };
$('#levelBtn').onclick = async () => {
  if (!current || !painter) return;
  const { id, lv: oldLv } = current;
  const name = nameOf(current.src);
  const started = painter.order.length > 0;
  const lv = await chooseLevel(id, name);
  if (lv == null || lv === oldLv) return;
  if (started && !(await ask(t('switch.title', { lv: lvName(lv) }), t('switch.msg', { name }),
    [{ label: t('switch.ok'), value: true, kind: 'danger' }]))) return;
  painter.destroy(); painter = null; current = null;
  progress.clear(id);
  progress.set(id, { order: [], n: 0, lv, done: false });
  openPicture(id);
};
$('#fitBtn').onclick = () => painter?.fit(true);
$('#hintBtn').onclick = () => {
  if (!painter) return;
  if (painter.selected < 0 || !painter.hint()) toast(t('toast.pickColor'));
};

// ---------------- finished ----------------
let replayRaf = 0;
function playReplay() {
  cancelAnimationFrame(replayRaf);
  const { puzzle } = current;
  const order = painter ? painter.order.slice() : (progress.get(current.id)?.order || []);
  const { w, h, regions, pixels, palette } = puzzle;
  const cv = els.replay;
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const startCanvas = renderState(puzzle, new Uint8Array(regions.length), 0, { lines: true });
  ctx.drawImage(startCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const total = order.length;
  const dur = Math.min(6000, Math.max(2500, total * 6));
  const t0 = performance.now();
  let k = 0;
  const step = (now) => {
    const target = Math.min(total, Math.ceil(((now - t0) / dur) * total));
    for (; k < target; k++) {
      const R = regions[order[k]];
      const c = palette[R.color];
      for (let j = R.start, e = R.start + R.size; j < e; j++) {
        const o = pixels[j] * 4;
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2];
      }
    }
    ctx.putImageData(img, 0, 0);
    if (k < total) replayRaf = requestAnimationFrame(step);
  };
  replayRaf = requestAnimationFrame(step);
}

function showDone() {
  els.done.hidden = false;
  confetti();
  playReplay();
}

$('#replayBtn').onclick = playReplay;
$('#doneBtn').onclick = () => { els.done.hidden = true; location.hash = ''; };
$('#saveBtn').onclick = () => {
  const { puzzle } = current;
  const name = nameOf(current.src);
  const src = renderState(puzzle, new Uint8Array(puzzle.regions.length).fill(1), 0);
  const k = Math.max(1, Math.round(1600 / Math.max(puzzle.w, puzzle.h)));
  const out = document.createElement('canvas');
  out.width = puzzle.w * k; out.height = puzzle.h * k;
  const o = out.getContext('2d');
  o.imageSmoothingQuality = 'high';
  o.drawImage(src, 0, 0, out.width, out.height);
  out.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (name || 'picture').replace(/[^\p{L}\p{N}\- ]+/gu, '').trim() + '.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
};

function confetti() {
  const c = document.createElement('canvas');
  c.className = 'confetti';
  document.body.append(c);
  const dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  const cols = current.puzzle.palette.map((p) => `rgb(${p})`);
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * 120, y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
    r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.4,
    s: 5 + Math.random() * 6, c: cols[(Math.random() * cols.length) | 0],
  }));
  const t0 = performance.now();
  const tick = (now) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (now - t0 < 3000) requestAnimationFrame(tick); else c.remove();
  };
  requestAnimationFrame(tick);
}

// ---------------- create from photo ----------------
const create = { src: null };
$('#fileInput').onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const url = URL.createObjectURL(f);
    const im = await loadImage(url);
    URL.revokeObjectURL(url);
    const k = Math.min(1, 1024 / Math.max(im.width, im.height));
    const c = document.createElement('canvas');
    c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(im, 0, 0, c.width, c.height);
    create.src = c.toDataURL('image/jpeg', 0.88);
    $('#createPreview').src = create.src;
    $('#createName').value = f.name.replace(/\.[^.]+$/, '').slice(0, 40) || t('create.default');
    els.create.hidden = false;
  } catch {
    toast(t('toast.readFail'));
  }
};
$('#createColors').oninput = (e) => { $('#colorsVal').textContent = e.target.value; };
$('#createCancel').onclick = () => { els.create.hidden = true; };
$('#createOk').onclick = async () => {
  const pic = {
    id: 'u-' + Date.now().toString(36),
    name: $('#createName').value.trim() || t('create.default'),
    created: Date.now(),
    src: create.src,
    colors: +$('#createColors').value,
  };
  try {
    await userPics.put(pic);
  } catch {
    toast(t('toast.saveFail'));
    return;
  }
  els.create.hidden = true;
  location.hash = '#/p/' + encodeURIComponent(pic.id);
};

// ---------------- routing ----------------
function route() {
  const m = location.hash.match(/^#\/p\/(.+)$/);
  if (m) openPicture(decodeURIComponent(m[1]));
  else if (!els.paint.hidden || current) closePicture();
  else renderGallery();
}
document.querySelectorAll('[data-lang]').forEach((b) => {
  b.onclick = () => { if (b.dataset.lang !== getLang()) { setLang(b.dataset.lang); renderGallery(); } };
});
applyStatic();
addEventListener('hashchange', route);
addEventListener('pagehide', () => { saveNow(); saveThumb(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { saveNow(); saveThumb(); } });
route();

// shadow under the sticky gallery header once the pictures scroll beneath it
const gTop = document.getElementById('gTop');
const markStuck = () => gTop.classList.toggle('stuck', window.scrollY > 4);
window.addEventListener('scroll', markStuck, { passive: true });
markStuck();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ---------------- dialogs with the keyboard ----------------
// While a dialog is open the page behind it cannot be reached; Esc closes it, and the focus goes back to where it was.
let before = null;
new MutationObserver(() => {
  const top = [...document.querySelectorAll('.overlay:not([hidden])')].pop();
  for (const v of [els.gallery, els.paint]) v.inert = !!top;
  if (top && !top.contains(document.activeElement)) {
    before ??= document.activeElement;
    (top.querySelector('.on, .primary') || top.querySelector('button'))?.focus({ preventScroll: true });
  } else if (!top && before) { before.isConnected && before.focus({ preventScroll: true }); before = null; }
}).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const top = [...document.querySelectorAll('.overlay:not([hidden])')].pop();
  if (top) top.querySelector('[data-close]')?.click();
  else if (!els.paint.hidden) location.hash = '';
});

// Handy for debugging in the console: coloring.painter
window.coloring = { get painter() { return painter; }, getPuzzle, LEVELS };
