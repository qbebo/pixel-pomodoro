// Draws the toolbar icon. The tomato is green and ripens with the timer; on breaks the glass fills with tea.
// The whole shape is always solid, so it is easy to see on a light and on a dark toolbar.
// Pixels are box-filtered down from a large drawing so the small icon stays smooth.
import { CUP, UNRIPE } from './sprites.js';

const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const GLASS = hex('#93857A'), EMPTY = hex('#C9BFB5');
const isTea = p => p.y >= 11 && p.y <= 19 && p.x >= 5 && p.x <= 16;

function render(art, progress, cell, size, dim) {
  const big = 24 * cell, f = big / size, px = new Float64Array(big * big * 4);
  const filled = Math.floor(progress * art.px.length), level = progress * 9;
  art.px.forEach((p, i) => {
    if (p.a) return; // steam is too thin to see at this size
    let c, a = 1;
    if (art === CUP) { if (!isTea(p)) c = GLASS; else if (19 - p.y < level) c = hex(p.c); else { c = EMPTY; a = 0.45; } }
    else c = hex(i < filled ? p.c : UNRIPE.px[i].c);
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const k = ((p.y * cell + y) * big + p.x * cell + x) * 4;
      px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2]; px[k + 3] = a * (dim ? 0.55 : 1) * 255;
    }
  });
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let a = 0, r = 0, g = 0, b = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) {
      const k = ((y * f + j) * big + x * f + i) * 4, al = px[k + 3];
      a += al; r += px[k] * al; g += px[k + 1] * al; b += px[k + 2] * al;
    }
    const q = (y * size + x) * 4;
    if (a) { out[q] = r / a; out[q + 1] = g / a; out[q + 2] = b / a; }
    out[q + 3] = a / (f * f);
  }
  return new ImageData(out, size, size);
}

export function iconFor(art, progress, dim = false) {
  return { 16: render(art, progress, 2, 16, dim), 32: render(art, progress, 4, 32, dim) };
}
