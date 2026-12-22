// Pixel art for the timer: a tomato for focus and a cup of tea for breaks.
// Each sprite is a list of pixels in the order they fill in, bottom to top.

function rng(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
// Rows fill from the bottom up; inside a row the pixels land in a random order.
const fillOrder = (list, seed) => { const r = rng(seed); return list.map(p => ({ p, k: p.y + r() * 0.95 })).sort((a, b) => b.k - a.k).map(o => o.p); };

const CROWN = [
  '.....ss.....',
  '.....sS.....',
  '..gg.SS.gg..',
  '.gGGgSSgGGg.',
  'gGGgGGGGgGGg',
  '.g..gGGg..g.',
  '.....gg.....'
];
const CROWN_C = { g: '#2C7A3B', G: '#5DC86C', s: '#5A3A21', S: '#8A6139' };

export function buildTomato() {
  const W = 24, H = 24, cx = 11.5, cy = 14.1, rx = 11.1, ry = 8.9, k = 2.15;
  // A slightly squared circle: wider than tall, like a real tomato.
  const inside = (x, y) => Math.abs((x - cx) / rx) ** k + Math.abs((y - cy) / ry) ** k <= 1;
  const bayer = [[0, 2], [3, 1]];
  const map = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    const nx = (x - cx) / rx, ny = (y - cy) / ry;
    const d = (bayer[y % 2][x % 2] + 0.5) / 4 * 0.14 - 0.07; // ordered dither between tones
    const hd = Math.hypot(nx + 0.42, ny + 0.45), sh = nx * 0.45 + ny * 0.8;
    let c;
    if (edge) c = '#5E1519';
    else if (hd < 0.13) c = '#FFE6DC';
    else if (hd < 0.29 + d) c = '#FF9C86';
    else if (sh > 0.8 + d) c = '#8E1F1E';
    else if (sh > 0.42 + d) c = '#CB3530';
    else c = '#F24B3D';
    map.set(x + ',' + y, { x, y, c, edge });
  }
  const crown = [];
  CROWN.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    const x = 6 + i, y = j + 1;
    map.delete(x + ',' + y);
    crown.push({ x, y, c: CROWN_C[ch], edge: ch === 'g' || ch === 's' });
  }));
  return { w: W, h: H, px: [...fillOrder([...map.values()], 7), ...fillOrder(crown, 3)] };
}

export function buildCup() {
  const m = new Map();
  const put = (x, y, c, o = {}) => m.set(x + ',' + y, { x, y, c, edge: false, ...o });
  const GLASS = '#F1E8DD', GLASS2 = '#B9AC9F';
  for (let x = 3; x <= 20; x++) put(x, 22, '#5E4F47', { edge: true });          // saucer
  for (let x = 5; x <= 18; x++) put(x, 21, '#8F7D71');
  for (let x = 5; x <= 16; x++) put(x, 20, GLASS2, { edge: true });             // base
  for (let y = 8; y <= 19; y++) { put(4, y, GLASS, { edge: true }); put(17, y, GLASS2, { edge: true }); }
  put(3, 8, GLASS, { edge: true }); put(18, 8, GLASS2, { edge: true });         // lip
  for (let y = 11; y <= 19; y++) for (let x = 5; x <= 16; x++) {               // tea
    let c = x >= 14 ? '#B5621F' : x === 6 ? '#F0A050' : '#DB842E';
    if (y === 11) c = (x + y) % 2 ? '#F9C887' : '#F3B260';
    if (y >= 17 && x >= 12) c = '#A3561B';
    put(x, y, c);
  }
  put(8, 11, '#5DC86C'); put(9, 11, '#2C7A3B'); put(9, 12, '#5DC86C');         // mint leaf
  [[18, 11], [19, 11], [20, 12], [20, 13], [20, 14], [20, 15], [19, 16], [18, 16]].forEach(([x, y]) => put(x, y, GLASS2, { edge: true }));
  const steam = [];
  [[8, 6], [9, 5], [8, 4], [9, 3], [12, 6], [11, 5], [12, 4], [11, 3], [12, 2], [11, 1], [15, 6], [16, 5], [15, 4], [16, 3]]
    .forEach(([x, y]) => steam.push({ x, y, c: '#FFFFFF', a: 0.55, edge: false }));
  return { w: 24, h: 24, px: [...fillOrder([...m.values()], 11), ...fillOrder(steam, 5)] };
}

export const TOMATO = buildTomato();
export const CUP = buildCup();

const POP = 420; // ms a new pixel takes to land

// Draws a sprite with `progress` (0 to 1) of its pixels filled in.
// With `breath` (0 to 1) the steam of the cup rises and sinks with it.
export function drawArt(cv, art, progress, durationMs, { cell = 8, ghost = true, now = performance.now(), breath = null } = {}) {
  const dpr = globalThis.devicePixelRatio || 1, W = art.w * cell, H = art.h * cell;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const N = art.px.length, filled = progress >= 1 ? N : Math.floor(progress * N);

  if (ghost) for (let i = filled; i < N; i++) {
    const p = art.px[i];
    g.fillStyle = p.edge ? 'rgba(255,240,228,.10)' : 'rgba(255,240,228,.03)';
    g.fillRect(p.x * cell + 0.5, p.y * cell + 0.5, cell - 1, cell - 1);
  }

  if (breath !== null) for (const p of art.px) if (p.a) {
    g.globalAlpha = 0.5 * Math.min(1, Math.max(0, breath * 7 - (6 - p.y)));
    g.fillStyle = p.c;
    g.fillRect(p.x * cell + 0.5, p.y * cell + 0.5, cell - 1, cell - 1);
    g.globalAlpha = 1;
  }

  for (let i = 0; i < filled; i++) {
    const p = art.px[i];
    if (breath !== null && p.a) continue;
    const since = (progress - (i + 1) / N) * durationMs;
    let s = 1, flash = 0;
    if (since >= 0 && since < POP) {
      const k = since / POP;
      s = k < 0.55 ? 0.3 + (k / 0.55) * 0.95 : 1.25 - ((k - 0.55) / 0.45) * 0.25;
      flash = 1 - k;
    }
    const sz = cell * s, ox = p.x * cell + (cell - sz) / 2, oy = p.y * cell + (cell - sz) / 2;
    g.globalAlpha = p.a ?? 1;
    g.fillStyle = p.c;
    g.fillRect(ox, oy, sz, sz);
    if (flash) { g.globalAlpha = flash * 0.7; g.fillStyle = '#FFFFFF'; g.fillRect(ox, oy, sz, sz); }
    g.globalAlpha = 1;
  }

  // The next pixel glows softly so you can see the timer is alive.
  if (filled < N && progress > 0 && !(breath !== null && art.px[filled].a)) {
    const p = art.px[filled];
    g.globalAlpha = 0.25 + 0.25 * (breath ?? (0.5 + 0.5 * Math.sin(now / 640)));
    g.fillStyle = p.c;
    g.fillRect(p.x * cell, p.y * cell, cell, cell);
    g.globalAlpha = 1;
  }
}

// A 5 by 7 pixel font for the clock.
const FONT = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0']
};

export function drawDigits(cv, text, color, cell = 6) {
  const glyphs = [...text].map(ch => FONT[ch] || FONT[0]);
  const cols = glyphs.reduce((a, gl) => a + gl[0].length, 0) + glyphs.length - 1;
  const dpr = globalThis.devicePixelRatio || 1, W = cols * cell, H = 7 * cell;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  let x0 = 0;
  for (const gl of glyphs) {
    gl.forEach((row, y) => [...row].forEach((b, x) => {
      if (b === '1') {
        g.fillStyle = color; g.fillRect((x0 + x) * cell, y * cell, cell - 0.6, cell - 0.6);
      } else {
        g.fillStyle = 'rgba(255,240,228,.04)'; g.fillRect((x0 + x) * cell, y * cell, cell - 0.6, cell - 0.6);
      }
    }));
    x0 += gl[0].length + 1;
  }
}

// The golden tomato you earn on days you reach your goal.
const GOLD_MAP = { '#5E1519': '#6E4510', '#FFE6DC': '#FFF8DC', '#FF9C86': '#FFE38F', '#8E1F1E': '#A8690F', '#CB3530': '#DFA226', '#F24B3D': '#FFC53D' };
export const GOLDEN = { w: 24, h: 24, px: TOMATO.px.map(p => ({ ...p, c: GOLD_MAP[p.c] || p.c })) };

// The looks you unlock: the same tomato in other colours. Zebra also has darker stripes.
const LOOK_MAPS = {
  yellow: { '#5E1519': '#7A4A08', '#FFE6DC': '#FFFDF0', '#FF9C86': '#FFF0A0', '#8E1F1E': '#C27A0C', '#CB3530': '#EFAE1E', '#F24B3D': '#FFD83A' },
  zebra: { '#5E1519': '#1F3D14', '#FFE6DC': '#F6FFE0', '#FF9C86': '#CDEB8B', '#8E1F1E': '#3E6B1F', '#CB3530': '#6FA332', '#F24B3D': '#98CC48' },
  purple: { '#5E1519': '#2A1230', '#FFE6DC': '#F6E3FF', '#FF9C86': '#C98BD6', '#8E1F1E': '#45194F', '#CB3530': '#6E2C7C', '#F24B3D': '#8F3FA0' }
};
const STRIPE = { '#CDEB8B': '#8DBB46', '#3E6B1F': '#264A12', '#6FA332': '#3F6E1E', '#98CC48': '#4F8426' };
const recolour = (map, stripes) => ({ w: 24, h: 24, px: TOMATO.px.map(p => {
  let c = map[p.c] || p.c;
  if (stripes && map[p.c] && STRIPE[c] && (p.x + (p.y % 5 === 2 ? 1 : 0)) % 5 < 2) c = STRIPE[c];
  return { ...p, c };
}) });
export const LOOK_ART = { classic: TOMATO, yellow: recolour(LOOK_MAPS.yellow), zebra: recolour(LOOK_MAPS.zebra, true), purple: recolour(LOOK_MAPS.purple), gold: GOLDEN };

// A small pixel flame for the streak.
const FLAME_ROWS = ['...r...', '..rr...', '..rYr..', '.rYYr.r', '.rYWYrr', 'rYWWWYr', 'rYWWWYr', '.rYWYr.', '..rrr..'];
const FLAME_C = { r: '#FF5B4A', Y: '#FFC266', W: '#FFF1C9' };
export const FLAME = { w: 7, h: 9, px: FLAME_ROWS.flatMap((row, y) => [...row].map((ch, x) => ch === '.' ? null : { x, y, c: FLAME_C[ch] })).filter(Boolean) };

// Draws a finished sprite at (ox, oy) on a 2D context. `dim` draws it as a faint outline.
export function drawSprite(g, art, ox, oy, cell, dim = false) {
  // Edges land on whole screen pixels, so no thin lines show between the squares.
  const k = globalThis.devicePixelRatio || 1, snap = v => Math.round(v * k) / k;
  for (const p of art.px) {
    g.globalAlpha = dim ? (p.edge ? 0.14 : 0.05) : (p.a ?? 1);
    g.fillStyle = dim ? '#FFF0E4' : p.c;
    const x = snap(ox + p.x * cell), y = snap(oy + p.y * cell);
    g.fillRect(x, y, snap(ox + (p.x + 1) * cell) - x, snap(oy + (p.y + 1) * cell) - y);
  }
  g.globalAlpha = 1;
}

// Sizes a canvas for crisp pixels and returns its context.
export function prep(cv, W, H) {
  const dpr = globalThis.devicePixelRatio || 1;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false;
  return g;
}
