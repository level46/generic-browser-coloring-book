// Studio, texts, offline copy, and that nothing talks to another server
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { STYLES, PALETTES, generate } from '../src/generators.js'; import { DICT } from '../src/i18n.js'; import { SCENES } from '../src/scenes.js';
const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8'), src = readdirSync(new URL('src/', root)), pages = ['index.html', 'color.html', 'studio.html'];

test('every style works in every set of colors, the same each time', () => {
  for (const s of STYLES) for (const p of PALETTES) for (const seed of [1, 305, 999999]) {
    const a = generate(s.id, p.id, seed);
    assert.equal(a.svg, generate(s.id, p.id, seed).svg);
    assert.doesNotMatch(a.svg, /NaN|undefined|Infinity/);
    assert.ok(a.colors >= 3 && a.colors <= 30, `${s.id} ${p.id} ${seed}: ${a.colors} colors`);
    for (const c of a.svg.match(/#[0-9a-f]{6}/gi)) assert.ok(p.colors.includes(c.toLowerCase()), c);
  }
  assert.notEqual(generate('mandala', 'sunset', 1).svg, generate('mandala', 'sunset', 2).svg);
});
test('both languages have the same texts, and all that are used exist', () => {
  const plain = (d) => Object.keys(d).filter((k) => !k.startsWith('scene.')).sort();
  assert.deepEqual(plain(DICT.en), plain(DICT.de));
  for (const s of SCENES) assert.ok(DICT.de['scene.' + s.id], s.id);
  const used = [...pages.flatMap((f) => [...read(f).matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)]), ...src.flatMap((f) => [...read('src/' + f).matchAll(/\bt\('([\w.]+)'/g)])].map((m) => m[1]).filter((k) => !k.endsWith('.'));
  assert.ok(used.length > 60); for (const k of used) assert.ok(DICT.en[k], k);
});
test('the offline copy has every file of the app', () => {
  const sw = read('sw.js');
  for (const f of src) assert.ok(sw.includes(`'./src/${f}'`), f);
  for (const m of sw.matchAll(/'\.\/([\w./-]+\.\w+)'/g)) assert.ok(existsSync(new URL(m[1], root)), m[1]);
});
test('files the pages and the library name are there', () => {
  for (const p of JSON.parse(read('pictures/pictures.json'))) assert.ok(p.id && p.name && existsSync(new URL('pictures/' + p.file, root)), p.id);
  for (const f of pages) for (const m of read(f).matchAll(/(?:src|href)="([^"#:]+)"/g)) assert.ok(existsSync(new URL(m[1], root)), `${f}: ${m[1]}`);
  for (const i of JSON.parse(read('manifest.webmanifest')).icons) assert.ok(existsSync(new URL(i.src, root)), i.src);
});
test('the app asks no other server for anything', () => {
  for (const f of [...pages, 'style.css', 'sw.js', ...src.map((f) => 'src/' + f)]) assert.deepEqual((read(f).match(/https?:\/\/[^\s"'`)]+/g) || []).filter((u) => u !== 'http://www.w3.org/2000/svg'), [], f);
});
