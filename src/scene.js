// The window every screen looks out of. The time of day says what is going on:
//   focus: daylight, and your tomato on the vine ripens one square at a time,
//   break: evening (night on a long break). The sun swells and sinks with your breath, and the tea fills,
//   coming back: sunrise, the tea is gone and the tomato is up.
// It is painted small, one dot for each square, and then enlarged, so every square stays sharp.
import { CUP, UNRIPE, isCrown } from './sprites.js';

export const COLS = 58, MIN_ROWS = 30, MIN_FOCUS_ROWS = 27, MAX_ROWS = 46;
const SILL = 4, TOMATO_X = 3, CUP_X = 32, SUN_X = 36, SUN_UP = 17, SUN_MIN = 6, SUN_MAX = 12;
const SKIES = {
  focus: { sky: ['#2A4F63', '#35657A', '#4A8291', '#72A3A2', '#A3C3AC', '#D8D6AE'], sun: '#FFF0BF', core: '#FFFBE6', far: '#4A8070', near: '#2B5B4E' },
  short: { sky: ['#16303C', '#1C4550', '#2A6463', '#4E9280', '#93BD90', '#E9C98A'], sun: '#FFD08A', core: '#FFE9BF', far: '#2B625A', near: '#143B38' },
  long: { sky: ['#0D1433', '#141E47', '#1F2E5C', '#304670', '#48627F', '#6A8391'], sun: '#E9E2CB', core: '#FBF7E8', far: '#23385A', near: '#121E3B', stars: true },
  back: { sky: ['#37334E', '#584763', '#875E71', '#BD7B78', '#E6A67F', '#F7D59A'], sun: '#FFDF9C', core: '#FFF3CF', far: '#5E5268', near: '#39384C' }
};
const WOOD = { frame: '#4B382D', light: '#80604A', sill: '#5F4738', dark: '#33251D' };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const STARS = [[6, 4], [14, 8], [21, 3], [27, 10], [31, 5], [50, 4], [54, 11], [46, 2], [9, 13], [53, 18]];

const make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const inside = v => Math.min(1, Math.max(0, v));
const skyOf = phase => SKIES[phase] || SKIES.short;
let small = null;
const backs = new Map();

// A sky that goes from dark to light in dithered bands. Also used by the garden.
export function paintSky(g, w, h, phase = 'focus') {
  const { sky } = skyOf(phase);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = y / Math.max(1, h - 5) * (sky.length - 1), i = Math.floor(at);
    g.fillStyle = sky[Math.min(sky.length - 1, i + (at - i > (BAYER[y % 4][x % 4] + 0.5) / 16 ? 1 : 0))];
    g.fillRect(x, y, 1, 1);
  }
}

// The sky and the stars don't move, so they are painted once for each window.
function backdrop(rows, phase) {
  const key = phase + rows;
  if (!backs.has(key)) {
    if (backs.size > 12) backs.clear(); // resizing makes many sizes
    const c = make(COLS, rows), g = c.getContext('2d');
    paintSky(g, COLS, rows - SILL, phase);
    if (skyOf(phase).stars) for (const [x, y] of STARS) { g.globalAlpha = y % 2 ? 0.5 : 0.85; g.fillStyle = '#F4EBD0'; g.fillRect(x, y, 1, 1); }
    backs.set(key, c);
  }
  return backs.get(key);
}

export function hills(g, w, floor, phase = 'focus') {
  const look = skyOf(phase);
  for (let x = 0; x < w; x++) {
    const far = Math.round(7 + 2.6 * Math.sin(x / 7 + 1.2) + 1.2 * Math.sin(x / 3.1)), near = Math.round(4 + 1.8 * Math.sin(x / 9 + 4));
    g.fillStyle = look.far; g.fillRect(x, floor - far, 1, far);
    g.fillStyle = look.near; g.fillRect(x, floor - near, 1, near);
  }
}

// Every picture starts on the small canvas and ends enlarged on the page.
// `cell`: how wide one square is on the page. `rows`: how tall the window is, in squares.
function scene(cv, cell, rows, phase, paint) {
  if (!small || small.height !== rows) small = make(COLS, rows);
  const g = small.getContext('2d');
  g.globalAlpha = 1;
  g.drawImage(backdrop(rows, phase), 0, 0);
  paint(g, rows - SILL, skyOf(phase));
  enlarge(cv, small, cell);
}

export function enlarge(cv, from, cell) {
  const dpr = globalThis.devicePixelRatio || 1, px = Math.max(1, Math.floor(cell * dpr + 0.01)), W = from.width * px, H = from.height * px;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cv.style.width = W / dpr + 'px'; cv.style.height = H / dpr + 'px';
  const big = cv.getContext('2d');
  big.imageSmoothingEnabled = false;
  big.clearRect(0, 0, W, H);
  big.drawImage(from, 0, 0, W, H);
}

/* ---------- focus ---------- */

const RIPEN = 900, VINE = '#3F7D43', VINE2 = '#2C5F35', VINE_X = 23;
const POT = ['#8E4A33', '#B9643F', '#D4825A'];

// `gone`: 0 to 1, how much of the session has passed. `now`: a clock for the glow, or 0 to hold still.
export function drawFocus(cv, { cell, rows, art, gone, duration = 0, now = 0 }) {
  scene(cv, cell, rows, 'focus', (g, floor, look) => {
    const oy = floor - 23 - Math.min(3, Math.max(0, Math.floor((rows - 30) / 3)));
    sun(g, look, 51, 7, 3.2);
    cloud(g, 40, 5); cloud(g, 13, Math.max(4, floor - 19));
    hills(g, COLS, floor, 'focus');
    vine(g, floor, oy);
    ripening(g, art, oy, gone, duration, now);
    wood(g, rows, floor, [[4, 12], [VINE_X + 6, 13]]);
  });
}

function cloud(g, x, y) {
  g.globalAlpha = 0.34; g.fillStyle = '#F6F1DC';
  for (const [dx, dy, w] of [[2, 0, 4], [0, 1, 9], [1, 2, 10]]) g.fillRect(x + dx, y + dy, w, 1);
  g.globalAlpha = 1;
}

const LEAF = ['..aa.', '.abba', 'abba.', '.aa..'];
export function leaf(g, x, y, flip) {
  LEAF.forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '.') return;
    g.fillStyle = c === 'a' ? VINE2 : '#5FAE5C';
    g.fillRect(x + (flip ? 4 - i : i), y + j, 1, 1);
  }));
}

// A pot with a stake. The vine climbs it and leans over to carry the tomato.
function vine(g, floor, oy) {
  const x0 = 10, x1 = VINE_X + 11;
  const bar = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  bar('#8A6B4E', x0 + 1, 2, 1, floor - 10);
  bar(VINE, x0, oy + 2, 1, floor - 9 - oy);
  for (let x = x0; x <= x1; x++) bar(VINE, x, Math.round(oy + 2 - 3 * Math.sin(Math.PI * (x - x0) / (x1 - x0))), 1, 1);
  for (let y = oy + 5, i = 0; y < floor - 11; y += 5, i++) leaf(g, i % 2 ? x0 + 2 : x0 - 5, y, !(i % 2));
  leaf(g, x0 + 5, oy + 1, false); leaf(g, x0 - 5, oy, true);
  bar(POT[1], 4, floor - 9, 13, 2); bar(POT[2], 4, floor - 9, 13, 1);
  bar(POT[1], 5, floor - 7, 11, 7); bar(POT[2], 6, floor - 6, 2, 5); bar(POT[0], 13, floor - 7, 3, 7); bar(POT[0], 5, floor - 7, 11, 1);
}

// Green at first; the squares ripen from the bottom up, each with a short soft flash.
function ripening(g, art, oy, gone, duration, now) {
  const body = art.px.filter(p => !isCrown(p)), N = body.length, done = gone >= 1 ? N : Math.floor(gone * N);
  const put = (p, c, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(VINE_X + p.x, oy + p.y, 1, 1); };
  UNRIPE.px.forEach(p => put(p, p.c)); // the crown is green from start to end
  for (let i = 0; i < done; i++) {
    const since = (gone - (i + 1) / N) * duration, k = duration ? inside(since / RIPEN) : 1;
    put(body[i], body[i].c, k < 1 ? 0.3 + 0.7 * k : 1);
    if (k < 1) put(body[i], '#FFF4DC', 0.6 * (1 - k));
  }
  // The next square warms up, so you can see the timer is alive.
  if (now && done < N && gone > 0) put(body[done], body[done].c, 0.3 + 0.25 * Math.sin(now / 640));
  g.globalAlpha = 1;
}

/* ---------- breaks ---------- */

// `air`: 0 (breathed out) to 1 (full). `gone`: 0 to 1, how much of the break has passed.
// `out`: 0 to 1, how far the breath out has come. `show`: 0 to 1, how strongly the steam is seen.
export function drawBreak(cv, { cell, rows, phase, art, air, gone, out = 0, show = 0 }) {
  scene(cv, cell, rows, phase, (g, floor, look) => {
    sun(g, look, SUN_X, floor - SUN_UP, SUN_MIN + (SUN_MAX - SUN_MIN) * air);
    hills(g, COLS, floor, phase);
    wood(g, rows, floor, [[TOMATO_X + 5, 15], [CUP_X + 4, 17]]);
    tomato(g, art, floor - 22, air > 0.5 ? 1 : 0, 'asleep');
    cup(g, floor - 22, 1.5 + (ROWS - 1.5) * gone, out, show);
  });
}

// Squares at the edge fade in and out, so the sun grows smoothly without leaving the grid.
function sun(g, look, cx, cy, r) {
  const far = Math.ceil(r + 5);
  for (let y = Math.floor(cy) - far; y <= cy + far; y++) for (let x = cx - far; x <= cx + far; x++) {
    const d = Math.hypot(x - cx, y - cy), body = inside(r - d + 0.5);
    if (body < 1) { g.globalAlpha = 0.3 * inside((r + 4.5 - d) / 4.5); g.fillStyle = look.sun; g.fillRect(x, y, 1, 1); }
    if (body > 0) { g.globalAlpha = body; g.fillStyle = d < r * 0.62 ? look.core : look.sun; g.fillRect(x, y, 1, 1); }
  }
  g.globalAlpha = 1;
}

// The frame and the sill. `on`: what stands on the sill leaves a shadow on it, [from, width].
function wood(g, rows, floor, on = []) {
  const bar = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  bar(WOOD.frame, 0, 0, COLS, 1); bar(WOOD.frame, 0, 0, 1, floor); bar(WOOD.frame, COLS - 1, 0, 1, floor);
  bar(WOOD.light, 0, floor, COLS, 1); bar(WOOD.sill, 0, floor + 1, COLS, 2); bar(WOOD.dark, 0, rows - 1, COLS, 1);
  for (const [x, w] of on) bar(WOOD.dark, x, floor + 1, w, 1);
  for (const [x, y] of [[0, 0], [COLS - 1, 0], [0, rows - 1], [COLS - 1, rows - 1]]) g.clearRect(x, y, 1, 1);
}

// The tomato in the look you chose. With `up`, its top stands one square higher, as after a deep breath.
function tomato(g, art, oy, up, face) {
  const dark = art.px.find(p => p.edge).c, bar = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(TOMATO_X + x, oy + y, w, h); };
  for (const p of art.px) {
    if (p.y <= 12) bar(p.c, p.x, p.y - up, 1, p.y === 12 ? 1 + up : 1);
    else bar(p.c, p.x, p.y, 1, 1);
  }
  if (face === 'asleep') {
    for (const x of [6, 14]) for (const [dx, dy] of [[0, 14], [1, 15], [2, 15], [3, 14]]) bar(dark, x + dx, dy, 1, 1);
    bar(dark, 11, 17, 2, 1);
  } else { // wide awake
    for (const x of [7, 14]) { bar(dark, x, 13, 3, 3); bar('#FFF7EA', x + 1, 13, 1, 1); }
    bar(dark, 10, 17, 4, 1); bar(dark, 11, 18, 2, 1);
  }
}

// The glass of tea, with steam that rises as you breathe out. `level`: how many of its 9 rows are full.
const LAST = 19, ROWS = 9;
function cup(g, oy, level, out = 0, show = 0) {
  const top = Math.ceil(level) - 1;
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

/* ---------- coming back ---------- */

// A small alarm clock between the tomato and the glass. `shake`: -1, 0 or 1 squares.
const CLOCK = ['.rr..rr.', 'rrrrrrrr', '.rwwwwr.', 'rwwkwwwr', 'rwwkwwwr', 'rwwkkkwr', 'rwwwwwwr', '.rwwwwr.', '..rrrr..', '.r....r.'];
const CLOCK_C = { r: '#E0A23C', w: '#FFF7EA', k: '#3B2A22' };

// `ring`: the clock shakes and rings. `hop`: 0 to 1, the tomato jumps when you press "I'm back".
export function drawBack(cv, { cell, rows, art, now = 0, ring = true, hop = 0 }) {
  scene(cv, cell, rows, 'back', (g, floor, look) => {
    sun(g, look, 42, floor - 9, 9);
    hills(g, COLS, floor, 'back');
    wood(g, rows, floor, [[TOMATO_X + 5, 15], [28, 7], [CUP_X + 6, 16]]);
    tomato(g, art, floor - 22 - Math.round(5 * Math.sin(Math.PI * inside(hop))), 0, 'awake');
    g.save(); g.translate(2, 0); cup(g, floor - 22, 0); g.restore();
    // It rings for one second and rests for two.
    const on = ring && now && now % 3000 < 1000, dx = on ? Math.floor(now / 90) % 2 ? 1 : 0 : 0;
    CLOCK.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { g.fillStyle = CLOCK_C[c]; g.fillRect(27 + x + dx, floor - 9 + y, 1, 1); } }));
    if (on) { g.fillStyle = '#FFF7EA'; for (const [x, y] of [[25, -11], [26, -12], [36, -12], [37, -11], [31, -13]]) g.fillRect(x, floor + y, 1, 1); }
  });
}
