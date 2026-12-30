// Difficulty levels and the image -> puzzle step. Shared by the app and the Picture Studio.
import { buildPuzzle } from './engine.js';

/**
 * Difficulty levels. Tweak these numbers to taste:
 * - minRadius / minArea: areas thinner/smaller than this are merged into neighbours (bigger = easier)
 * - split: big areas are cut into pieces of ~1/split of the picture (0 = never; bigger = more pieces)
 * - img.size: working resolution for image files/photos (bigger = more detail)
 * Names and descriptions shown in the app live in i18n.js (lv0.name, lv0.desc, …).
 */
export const LEVELS = [
  { name: 'Relaxed', split: 0,
    scene: { minRadius: 6, minArea: 700 }, img: { size: 420, minRadius: 2.8, smooth: 2, areaDiv: 3000 } },
  { name: 'Balanced', split: 30,
    scene: { minRadius: 2.6, minArea: 80 }, img: { size: 560, minRadius: 2.0, smooth: 1, areaDiv: 6000 } },
  { name: 'Challenging', split: 90,
    scene: { minRadius: 1.8, minArea: 40 }, img: { size: 760, minRadius: 1.6, smooth: 0, areaDiv: 12000 } },
];

/** Turn a loaded image (photo, PNG, SVG…) into a puzzle at the given level, exactly as the app does. */
export function imagePuzzle(im, colors, lv) {
  const L = LEVELS[lv] || LEVELS[1];
  const iw = im.naturalWidth || im.width || 1000, ih = im.naturalHeight || im.height || 1000;
  const k = L.img.size / Math.max(iw, ih);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(iw * k); canvas.height = Math.round(ih * k);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
  const n = canvas.width * canvas.height;
  return buildPuzzle(ctx.getImageData(0, 0, canvas.width, canvas.height), {
    colors, minRadius: L.img.minRadius, smooth: L.img.smooth, seed: 11,
    minArea: Math.round(n / L.img.areaDiv),
    splitArea: L.split ? Math.round(n / L.split) : 0,
  });
}
