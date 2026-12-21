// Draws the toolbar icon: the tomato (or the cup on breaks) filling in with the timer.
// Pixels are box-filtered down from a large drawing so the small icon stays smooth.
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const GHOST = hex('#8C807A');

function render(art, filled, cell, size, dim) {
  const big = 24 * cell, f = big / size, px = new Float64Array(big * big * 4);
  art.px.forEach((p, i) => {
    const on = i < filled;
    const [r, g, b] = on ? hex(p.c) : GHOST;
    const a = on ? (p.a ?? 1) * (dim ? 0.55 : 1) : p.edge ? 0.38 : 0.13;
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      const k = ((p.y * cell + y) * big + p.x * cell + x) * 4;
      px[k] = r; px[k + 1] = g; px[k + 2] = b; px[k + 3] = a * 255;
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
  const filled = progress >= 1 ? art.px.length : Math.floor(progress * art.px.length);
  return { filled, imageData: { 16: render(art, filled, 2, 16, dim), 32: render(art, filled, 4, 32, dim) } };
}
