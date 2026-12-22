// The break picture: an unripe tomato with its eyes closed that fills up like a pair of lungs.
// It swells on a fixed grid of squares, so each square at its edge fades in and out instead of jumping.
// The ring around it is as far as a full breath goes, and it lights up as the break passes.
import { TOMATO } from './sprites.js';

const N = 36, MID = N / 2, EMPTY = 20, FULL = 30;
const UNRIPE = { '#5E1519': '#1D5A48', '#FFE6DC': '#F0FFF6', '#FF9C86': '#B4EFD3', '#8E1F1E': '#2A7A60', '#CB3530': '#43A47F', '#F24B3D': '#63C69D' };
const LEAF = '#22684A', FACE = '#17483A';
let body = null, tiny = null, ring = null;

function build() {
  const make = n => Object.assign(document.createElement('canvas'), { width: n, height: n });
  // Four times larger than needed, so shrinking it gives clean squares.
  body = make(96); tiny = make(N);
  const g = body.getContext('2d');
  for (const p of TOMATO.px) { g.fillStyle = UNRIPE[p.c] || LEAF; g.fillRect(p.x * 4, p.y * 4, 4, 4); }
  ring = [];
  const r = MID - 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = x + 0.5 - MID, dy = y + 0.5 - MID;
    if (Math.abs(Math.hypot(dx, dy) - r) < 0.5) ring.push({ x, y, a: (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI) });
  }
  ring.sort((p, q) => p.a - q.a);
}

// `open`: 0 to 1, the mouth. `air`: 0 (breathed out) to 1 (full). `gone`: 0 to 1, how much of the break has passed.
export function drawBreath(cv, size, air, gone, open = 0) {
  if (!body) build();
  const dpr = globalThis.devicePixelRatio || 1, px = Math.floor(size * dpr / N), W = px * N;
  if (cv.width !== W || cv.height !== W) cv.width = cv.height = W;
  cv.style.width = cv.style.height = W / dpr + 'px';

  const s = tiny.getContext('2d'), d = EMPTY + (FULL - EMPTY) * air;
  s.clearRect(0, 0, N, N);
  s.imageSmoothingEnabled = true; s.imageSmoothingQuality = 'high';
  s.drawImage(body, MID - d / 2, MID - 0.5 - d / 2, d, d);
  // The face stays still while the cheeks fill: closed eyes, and a mouth that opens to breathe out.
  s.fillStyle = FACE;
  for (const x of [11, 21]) { s.fillRect(x, 19, 1, 1); s.fillRect(x + 1, 20, 2, 1); s.fillRect(x + 3, 19, 1, 1); }
  s.fillRect(17, 23, 2, 1);
  if (open) { s.globalAlpha = open; s.fillRect(17, 24, 2, 1); s.globalAlpha = 1; }

  const g = cv.getContext('2d'), lit = gone * ring.length;
  g.clearRect(0, 0, W, W);
  g.imageSmoothingEnabled = false;
  g.drawImage(tiny, 0, 0, W, W);
  const line = Math.max(1, Math.round(px * 0.12));
  ring.forEach((p, i) => {
    g.fillStyle = `rgba(94,211,168,${0.13 + 0.62 * Math.min(1, Math.max(0, lit - i))})`;
    g.fillRect(p.x * px + line, p.y * px + line, px - 2 * line, px - 2 * line);
  });
}
