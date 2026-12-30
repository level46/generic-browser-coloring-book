// From picture to numbered areas, without a screen
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { buildPuzzle, mulberry32 } from '../src/engine.js';

/** An image from a function (x, y) => [r, g, b]. */
const image = (width, height, at) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set([...at(i % width, Math.floor(i / width)), 255], i * 4);
  return { width, height, data };
};
const RED = [220, 30, 40], BLUE = [30, 60, 200], WHITE = [255, 255, 255];
const disc = image(120, 90, (x, y) => (Math.hypot(x - 60, y - 45) < 25 ? RED : x < 20 ? BLUE : WHITE));
const rnd = mulberry32(3), photo = image(160, 120, (x, y) => [x * 1.5 + rnd() * 30, y * 2 + rnd() * 30, 128 + 90 * Math.sin(x / 17) + rnd() * 30]);

/** Every pixel belongs to exactly one area, each area hangs together, and its number stands inside it. */
function sound(p) {
  const seen = new Uint8Array(p.w * p.h);
  p.regions.forEach((R, r) => {
    assert.ok(R.size > 0 && R.color >= 0 && R.color < p.palette.length);
    assert.equal(p.labels[R.y * p.w + R.x], r, 'number outside its area');
    for (let k = R.start; k < R.start + R.size; k++) { assert.equal(p.labels[p.pixels[k]], r); seen[p.pixels[k]]++; }
    const todo = [p.pixels[R.start]], got = new Set(todo);
    while (todo.length) { const i = todo.pop(), x = i % p.w; for (const q of [x > 0 ? i - 1 : -1, x < p.w - 1 ? i + 1 : -1, i - p.w, i + p.w]) if (q >= 0 && q < seen.length && p.labels[q] === r && !got.has(q)) { got.add(q); todo.push(q); } }
    assert.equal(got.size, R.size, 'area in several pieces');
  });
  assert.ok(seen.every((n) => n === 1));
}

test('a flat drawing keeps its colors and shapes', () => {
  const p = buildPuzzle(disc); sound(p);
  assert.equal(p.regions.length, 3);
  assert.deepEqual([...p.palette].sort(), [RED, BLUE, WHITE].sort());
});
test('colors are numbered from dark to light', () => {
  const l = buildPuzzle(photo, { colors: 12 }).palette.map(([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b);
  for (let i = 1; i < l.length; i++) assert.ok(l[i] >= l[i - 1]);
});
test('a photo gets no more colors than asked for and no area too small to tap', () => {
  const p = buildPuzzle(photo, { colors: 10, minArea: 60, minRadius: 2 }); sound(p);
  assert.ok(p.palette.length <= 10 && p.regions.length > 5);
  const small = p.regions.filter((R) => R.size < 60).length; assert.ok(small <= p.regions.length * 0.05, `${small} of ${p.regions.length}`);
});
test('large areas are cut into connected pieces', () => {
  const p = buildPuzzle(disc, { splitArea: 900 }); sound(p);
  assert.ok(p.regions.length > 8); assert.equal(p.palette.length, 3);
});
test('the same picture always gives the same areas, or saved progress would not fit', () => {
  const a = buildPuzzle(photo, { colors: 12, splitArea: 500, seed: 11 }), b = buildPuzzle(photo, { colors: 12, splitArea: 500, seed: 11 });
  assert.deepEqual(a.labels, b.labels); assert.deepEqual(a.palette, b.palette);
});
