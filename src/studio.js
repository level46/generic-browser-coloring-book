// The Picture Studio: draws new pictures by rule (generators.js) and keeps them on this device, next to the photos.
import { STYLES, PALETTES, generate } from './generators.js';
import { imagePuzzle, LEVELS } from './levels.js';
import { renderState } from './painter.js';
import { userPics } from './storage.js';
import { t, getLang, setLang, applyStatic } from './i18n.js';

const $ = (s) => document.querySelector(s);
const MAX = 999999;
const store = {
  get: (k, d) => { try { return localStorage.getItem('gbcb:studio.' + k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('gbcb:studio.' + k, v); } catch { /* ignore */ } },
};
const state = { style: store.get('style', 'mandala'), palette: store.get('palette', 'sunset'), seed: Math.floor(Math.random() * 999) + 1, current: null, kept: null };
let token = 0;

const label = (x) => x[getLang()] || x.en;
const dataUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { el.hidden = true; }, 2600);
}

function buildControls() {
  $('#styles').replaceChildren(...STYLES.map((s) => {
    const b = document.createElement('button');
    b.className = 'chip'; b.dataset.id = s.id; b.textContent = label(s);
    b.onclick = () => { state.style = s.id; store.set('style', s.id); update(); };
    return b;
  }));
  $('#palettes').replaceChildren(...PALETTES.map((p) => {
    const b = document.createElement('button');
    b.dataset.id = p.id;
    b.innerHTML = `<span></span><i class="strip">${p.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</i>`;
    b.querySelector('span').textContent = label(p);
    b.onclick = () => { state.palette = p.id; store.set('palette', p.id); update(); };
    return b;
  }));
}

const seed = (n) => { state.seed = Math.max(1, Math.min(MAX, Math.round(n) || 1)); update(); };
$('#seed').onchange = () => seed(+$('#seed').value);
$('#prev').onclick = () => seed(state.seed - 1);
$('#next').onclick = () => seed(state.seed + 1);
$('#dice').onclick = () => seed(Math.random() * MAX);

function update() {
  for (const [box, id] of [['#styles', state.style], ['#palettes', state.palette]]) {
    for (const b of $(box).children) { b.classList.toggle('on', b.dataset.id === id); b.setAttribute('aria-pressed', b.dataset.id === id); }
  }
  $('#seed').value = state.seed;
  state.current = generate(state.style, state.palette, state.seed);
  state.kept = null;
  $('#picture').src = dataUrl(state.current.svg);
  $('#name').value = label(state.current.name);
  analyze();
}

// the same rules as in the app, so the numbers are the ones you get
async function analyze() {
  const my = ++token, cur = state.current, chips = [];
  const show = () => $('#counts').replaceChildren(...chips.map((c) => Object.assign(document.createElement('span'), { textContent: c })));
  $('#puzzleTitle').textContent = t('studio.puzzle', { lv: t('lv1.name') });
  $('#counts').textContent = t('studio.counting');
  try {
    const im = new Image();
    im.src = dataUrl(cur.svg);
    await im.decode();
    let used = 0;
    for (let lv = 0; lv < LEVELS.length; lv++) {
      await new Promise((r) => setTimeout(r, 0));
      if (my !== token) return;
      const puzzle = imagePuzzle(im, cur.colors, lv);
      chips.push(t('studio.areas', { lv: t(`lv${lv}.name`), n: puzzle.regions.length }));
      if (lv !== 1) continue;
      const c = renderState(puzzle, new Uint8Array(puzzle.regions.length), 0, { lines: true }), out = $('#puzzle');
      out.width = c.width; out.height = c.height;
      out.getContext('2d').drawImage(c, 0, 0);
      used = puzzle.palette.length;
    }
    chips.push(t('studio.colors', { n: used }));
    if (my === token) show();
  } catch (e) {
    console.error(e);
    if (my === token) $('#counts').textContent = t('studio.bad');
  }
}

/** Puts the picture into "My pictures" and gives its id; pressing twice does not keep it twice. */
async function keep() {
  const cur = state.current, typed = $('#name').value.trim(), own = typed && typed !== label(cur.name);
  const id = state.kept || 'u-' + Date.now().toString(36);
  const pic = { id, created: Date.now(), src: dataUrl(cur.svg), colors: cur.colors, name: typed || cur.name.en };
  if (!own) pic.names = cur.name; // its own name follows the language of the app
  try { await userPics.put(pic); } catch { toast(t('toast.saveFail')); return null; }
  if (cur === state.current) state.kept = id;
  return id;
}
$('#keep').onclick = async () => { if (await keep()) toast(t('studio.kept')); };
$('#start').onclick = async () => { const id = await keep(); if (id) location.href = 'color.html#/p/' + encodeURIComponent(id); };

document.querySelectorAll('[data-lang]').forEach((b) => {
  b.onclick = () => { if (b.dataset.lang !== getLang()) { setLang(b.dataset.lang); buildControls(); update(); } };
});
applyStatic();
buildControls();
update();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
