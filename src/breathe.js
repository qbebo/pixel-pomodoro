// The break picture: a window to look out of. Your tomato rests on the sill next to a glass of tea.
// Each part tells one thing: the sun swells and sinks with your breath, and the tea fills as the break passes.
// Short breaks look at an evening, long breaks at a night.
// It is painted small, one dot for each square, and then enlarged, so every square stays sharp.
import { CUP } from './sprites.js';

export const COLS = 58, MIN_ROWS = 30, MAX_ROWS = 46;
const SILL = 4, TOMATO_X = 3, CUP_X = 32, SUN_X = 36, SUN_UP = 17, SUN_MIN = 6, SUN_MAX = 12;
const SKIES = {
  short: { sky: ['#16303C', '#1C4550', '#2A6463', '#4E9280', '#93BD90', '#E9C98A'], sun: '#FFD08A', core: '#FFE9BF', far: '#2B625A', near: '#143B38' },
  long: { sky: ['#0D1433', '#141E47', '#1F2E5C', '#304670', '#48627F', '#6A8391'], sun: '#E9E2CB', core: '#FBF7E8', far: '#23385A', near: '#121E3B', stars: true }
};
const WOOD = { frame: '#4B382D', light: '#80604A', sill: '#5F4738', dark: '#33251D' };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const STARS = [[6, 4], [14, 8], [21, 3], [27, 10], [31, 5], [50, 4], [54, 11], [46, 2], [9, 13], [53, 18]];

const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const inside = v => Math.min(1, Math.max(0, v));
let small = null, back = null, backKey = '';

// Sky, stars and hills don't move, so they are painted once.
function paintBack(rows, phase) {
  const look = SKIES[phase] || SKIES.short, floor = rows - SILL, dot = (g, x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
  const g = (back = make(COLS, rows)).getContext('2d');
  for (let y = 0; y < floor; y++) for (let x = 0; x < COLS; x++) {
    const at = y / (floor - 5) * (look.sky.length - 1), i = Math.floor(at);
    dot(g, x, y, look.sky[Math.min(look.sky.length - 1, i + (at - i > (BAYER[y % 4][x % 4] + 0.5) / 16 ? 1 : 0))]);
  }
  if (look.stars) for (const [x, y] of STARS) { g.globalAlpha = y % 2 ? 0.5 : 0.85; dot(g, x, y, '#F4EBD0'); }
  g.globalAlpha = 1;
}

function hills(g, look, floor) {
  for (let x = 0; x < COLS; x++) {
    const far = Math.round(7 + 2.6 * Math.sin(x / 7 + 1.2) + 1.2 * Math.sin(x / 3.1)), near = Math.round(4 + 1.8 * Math.sin(x / 9 + 4));
    g.fillStyle = look.far; g.fillRect(x, floor - far, 1, far);
    g.fillStyle = look.near; g.fillRect(x, floor - near, 1, near);
  }
}

// `cell`: how wide one square is on the page. `rows`: how tall the window is, in squares.
// `air`: 0 (breathed out) to 1 (full). `gone`: 0 to 1, how much of the break has passed.
// `out`: 0 to 1, how far the breath out has come. `show`: 0 to 1, how strongly the steam is seen.
export function drawBreak(cv, { cell, rows, phase, art, air, gone, out = 0, show = 0 }) {
  const dpr = globalThis.devicePixelRatio || 1, px = Math.max(1, Math.floor(cell * dpr)), W = COLS * px, H = rows * px;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cv.style.width = W / dpr + 'px'; cv.style.height = H / dpr + 'px';
  if (!small || small.height !== rows) small = make(COLS, rows);
  if (backKey !== phase + rows) { paintBack(rows, phase); backKey = phase + rows; }

  const g = small.getContext('2d'), look = SKIES[phase] || SKIES.short, floor = rows - SILL;
  g.globalAlpha = 1;
  g.drawImage(back, 0, 0);
  sun(g, look, floor - SUN_UP, SUN_MIN + (SUN_MAX - SUN_MIN) * air);
  hills(g, look, floor);
  wood(g, rows, floor);
  tomato(g, art, floor - 22, air);
  cup(g, floor - 22, gone, out, show);

  const big = cv.getContext('2d');
  big.imageSmoothingEnabled = false;
  big.clearRect(0, 0, W, H);
  big.drawImage(small, 0, 0, W, H);
}

// Squares at the edge fade in and out, so the sun grows smoothly without leaving the grid.
function sun(g, look, cy, r) {
  const far = Math.ceil(r + 5);
  for (let y = Math.floor(cy) - far; y <= cy + far; y++) for (let x = SUN_X - far; x <= SUN_X + far; x++) {
    const d = Math.hypot(x - SUN_X, y - cy), body = inside(r - d + 0.5);
    if (body < 1) { g.globalAlpha = 0.3 * inside((r + 4.5 - d) / 4.5); g.fillStyle = look.sun; g.fillRect(x, y, 1, 1); }
    if (body > 0) { g.globalAlpha = body; g.fillStyle = d < r * 0.62 ? look.core : look.sun; g.fillRect(x, y, 1, 1); }
  }
  g.globalAlpha = 1;
}

function wood(g, rows, floor) {
  const bar = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  bar(WOOD.frame, 0, 0, COLS, 1); bar(WOOD.frame, 0, 0, 1, floor); bar(WOOD.frame, COLS - 1, 0, 1, floor);
  bar(WOOD.light, 0, floor, COLS, 1); bar(WOOD.sill, 0, floor + 1, COLS, 2); bar(WOOD.dark, 0, rows - 1, COLS, 1);
  // What stands on the sill leaves a shadow on it.
  bar(WOOD.dark, TOMATO_X + 5, floor + 1, 15, 1); bar(WOOD.dark, CUP_X + 4, floor + 1, 17, 1);
  for (const [x, y] of [[0, 0], [COLS - 1, 0], [0, rows - 1], [COLS - 1, rows - 1]]) g.clearRect(x, y, 1, 1);
}

// The tomato in the look you chose, eyes closed. Its top rises by one square with a full breath.
function tomato(g, art, oy, air) {
  const up = air > 0.5 ? 1 : 0, dark = art.px.find(p => p.edge).c;
  for (const p of art.px) {
    g.fillStyle = p.c;
    if (p.y <= 12) g.fillRect(TOMATO_X + p.x, oy + p.y - up, 1, p.y === 12 ? 1 + up : 1);
    else g.fillRect(TOMATO_X + p.x, oy + p.y, 1, 1);
  }
  g.fillStyle = dark;
  for (const x of [6, 14]) for (const [dx, dy] of [[0, 14], [1, 15], [2, 15], [3, 14]]) g.fillRect(TOMATO_X + x + dx, oy + dy, 1, 1);
  g.fillRect(TOMATO_X + 11, oy + 17, 2, 1);
}

// The glass of tea, with steam that rises as you breathe out.
const LAST = 19, ROWS = 9;
function cup(g, oy, gone, out, show) {
  const level = 1.5 + (ROWS - 1.5) * gone, top = Math.ceil(level) - 1;
  const put = (p, c, a) => { if (a > 0) { g.globalAlpha = a; g.fillStyle = c; g.fillRect(CUP_X + p.x, oy + p.y, 1, 1); } };
  // Clear glass: a light sheen, so it stands out from the hills and the sky.
  g.globalAlpha = 0.26; g.fillStyle = '#F4EFE6'; g.fillRect(CUP_X + 5, oy + 8, 12, 12);
  for (const p of CUP.px) {
    if (p.a) { // one soft cloud that climbs and thins out
      const at = out * 9 - (6 - p.y);
      put(p, '#FFFFFF', 0.7 * show * inside(at) * inside((6 - at) / 3));
    } else if (p.y >= 11 && p.y <= LAST && p.x >= 5 && p.x <= 16) {
      const row = LAST - p.y;
      put(p, row === top ? '#F3B260' : p.y < 13 ? p.x >= 14 ? '#B5621F' : p.x === 6 ? '#F0A050' : '#DB842E' : p.c, inside(level - row));
    } else put(p, p.c === '#B9AC9F' ? '#DCD2C6' : p.c, 1);
  }
  g.globalAlpha = 1;
}
