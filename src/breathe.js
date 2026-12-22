// The two break pictures. Each break gets one of them (`restPic` in core.js).
// The tomato: an unripe tomato with its eyes closed that fills up like a pair of lungs.
// It swells on a fixed grid of squares, so each square at its edge fades in and out instead of jumping.
// The ring around it is as far as a full breath goes, and it lights up as the break passes.
import { TOMATO, CUP } from './sprites.js';

const N = 36, MID = N / 2, EMPTY = 20, FULL = 30;
const UNRIPE = { '#5E1519': '#1D5A48', '#FFE6DC': '#F0FFF6', '#FF9C86': '#B4EFD3', '#8E1F1E': '#2A7A60', '#CB3530': '#43A47F', '#F24B3D': '#63C69D' };
const LEAF = '#22684A', FACE = '#17483A';
const CUP_N = 32;
let body = null, tiny = null;
const rings = {};

function build() {
  const make = n => Object.assign(document.createElement('canvas'), { width: n, height: n });
  // Four times larger than needed, so shrinking it gives clean squares.
  body = make(96); tiny = make(N);
  const g = body.getContext('2d');
  for (const p of TOMATO.px) { g.fillStyle = UNRIPE[p.c] || LEAF; g.fillRect(p.x * 4, p.y * 4, 4, 4); }
  for (const n of [N, CUP_N]) rings[n] = circle(n);
}

function circle(n) {
  const ring = [], r = n / 2 - 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - n / 2, dy = y + 0.5 - n / 2;
    if (Math.abs(Math.hypot(dx, dy) - r) < 0.5) ring.push({ x, y, a: (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI) });
  }
  return ring.sort((p, q) => p.a - q.a);
}

const inside = v => Math.min(1, Math.max(0, v));

// `air`: 0 (breathed out) to 1 (full). `gone`: 0 to 1, how much of the break has passed.
// `out`: 0 to 1, how far the breath out has come. `show`: 0 to 1, how strongly the mouth and the steam are seen.
export function drawBreath(cv, size, pic, { air, gone, out = 0, show = 0 }) {
  if (!body) build();
  const n = pic === 'cup' ? CUP_N : N, ring = rings[n];
  const dpr = globalThis.devicePixelRatio || 1, px = Math.floor(size * dpr / n), W = px * n;
  if (cv.width !== W || cv.height !== W) cv.width = cv.height = W;
  cv.style.width = cv.style.height = W / dpr + 'px';
  const g = cv.getContext('2d'), lit = gone * ring.length;
  g.clearRect(0, 0, W, W);
  if (pic === 'cup') cup(g, px, air, out, show); else tomato(g, W, air, show);
  const line = Math.max(1, Math.round(px * 0.12));
  ring.forEach((p, i) => {
    g.fillStyle = `rgba(94,211,168,${0.13 + 0.62 * inside(lit - i)})`;
    g.fillRect(p.x * px + line, p.y * px + line, px - 2 * line, px - 2 * line);
  });
}

function tomato(g, W, air, open) {
  const s = tiny.getContext('2d'), d = EMPTY + (FULL - EMPTY) * air;
  s.clearRect(0, 0, N, N);
  s.imageSmoothingEnabled = true; s.imageSmoothingQuality = 'high';
  s.drawImage(body, MID - d / 2, MID - 0.5 - d / 2, d, d);
  // The face stays still while the cheeks fill: closed eyes, and a mouth that opens to breathe out.
  s.fillStyle = FACE;
  for (const x of [11, 21]) { s.fillRect(x, 19, 1, 1); s.fillRect(x + 1, 20, 2, 1); s.fillRect(x + 3, 19, 1, 1); }
  s.fillRect(17, 23, 2, 1);
  if (open) { s.globalAlpha = open; s.fillRect(17, 24, 2, 1); s.globalAlpha = 1; }
  g.imageSmoothingEnabled = false;
  g.drawImage(tiny, 0, 0, W, W);
}

// The glass of tea: it fills as you breathe in, and lets its steam go as you breathe out.
const LAST = 19, ROWS = 9;
function cup(g, px, air, out, show) {
  const level = 2.5 + (ROWS - 2.5) * air, top = Math.ceil(level) - 1;
  const put = (p, c, a) => { if (a > 0) { g.globalAlpha = a; g.fillStyle = c; g.fillRect((p.x + 4) * px, (p.y + 3) * px, px, px); } };
  for (const p of CUP.px) {
    if (p.a) { // steam: one soft cloud that climbs and thins out
      const at = out * 9 - (6 - p.y);
      put(p, '#F1E8DF', 0.6 * show * inside(at) * inside((6 - at) / 3));
    } else if (p.y >= 11 && p.y <= LAST && p.x >= 5 && p.x <= 16) {
      const row = LAST - p.y;
      put(p, '#FFF0E4', 0.05);
      put(p, row === top ? '#F3B260' : p.y < 13 ? p.x >= 14 ? '#B5621F' : p.x === 6 ? '#F0A050' : '#DB842E' : p.c, inside(level - row));
    } else put(p, p.c, 0.85);
  }
  g.globalAlpha = 1;
}
