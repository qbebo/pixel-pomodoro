// Copied from src/scene.js by tools/build_site.mjs. Change it there, then run the tool.
// The window every screen looks out of.
//   focus: the real time of day, and your tomato on the vine ripens one square at a time,
//   harvest: the ripe tomato drops into the basket, once, when a session ends,
//   break: evening (night on a long break, or when it is night). The sun swells and sinks with your breath, and the tea fills,
//   coming back: sunrise, the tea is gone and the tomato is up.
// It is painted small, one dot for each square, and then enlarged, so every square stays sharp.
import { CUP, UNRIPE, isCrown } from './sprites.js';

export const COLS = 58, MIN_ROWS = 30, MIN_FOCUS_ROWS = 27, MAX_ROWS = 46;
const SILL = 4, TOMATO_X = 3, CUP_X = 32, SUN_X = 36, SUN_UP = 17, SUN_MIN = 6, SUN_MAX = 12;
const SKIES = {
  morning: { sky: ['#5E86AC', '#7FA3BC', '#A6C0C4', '#CDD0BE', '#EBD6B0', '#F8DFB2'], sun: '#FFE3A6', core: '#FFF6D8', far: '#6F9C8A', near: '#3C705E', at: [51, 14], cloud: '#FFF7E6' },
  day: { sky: ['#2A4F63', '#35657A', '#4A8291', '#72A3A2', '#A3C3AC', '#D8D6AE'], sun: '#FFF0BF', core: '#FFFBE6', far: '#4A8070', near: '#2B5B4E', at: [51, 7], cloud: '#CBD8D2' },
  evening: { sky: ['#3B4168', '#5F5278', '#90617B', '#C57D70', '#E8A56C', '#F6CE8A'], sun: '#FFC583', core: '#FFE7B8', far: '#5D4F68', near: '#343350', at: [51, 15], cloud: '#D9AFA2' },
  night: { sky: ['#0E1636', '#15204A', '#20305F', '#2F4671', '#44607E', '#5F7C8C'], sun: '#E9E2CB', core: '#FBF7E8', far: '#24405A', near: '#142640', at: [50, 8], cloud: '#5A6C8E', stars: true, moon: true },
  short: { sky: ['#16303C', '#1C4550', '#2A6463', '#4E9280', '#93BD90', '#E9C98A'], sun: '#FFD08A', core: '#FFE9BF', far: '#2B625A', near: '#143B38' },
  long: { sky: ['#0D1433', '#141E47', '#1F2E5C', '#304670', '#48627F', '#6A8391'], sun: '#E9E2CB', core: '#FBF7E8', far: '#23385A', near: '#121E3B', stars: true },
  back: { sky: ['#37334E', '#584763', '#875E71', '#BD7B78', '#E6A67F', '#F7D59A'], sun: '#FFDF9C', core: '#FFF3CF', far: '#5E5268', near: '#39384C' }
};
const WOOD = { frame: '#4B382D', light: '#80604A', sill: '#5F4738', dark: '#33251D' };
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const STARS = [[6, 4], [14, 8], [21, 3], [27, 10], [31, 5], [50, 4], [54, 11], [46, 2], [9, 13], [53, 18]];

// The notification pictures are drawn in the service worker, which has no page.
const make = (w, h) => globalThis.document ? Object.assign(document.createElement('canvas'), { width: w, height: h }) : new OffscreenCanvas(w, h);
const inside = v => Math.min(1, Math.max(0, v));
const skyOf = phase => SKIES[phase] || SKIES.short;
let small = null;
const backs = new Map();

// A sky that goes from dark to light in dithered bands. Also used by the garden.
export function paintSky(g, w, h, phase = 'day') {
  const { sky } = skyOf(phase);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const at = y / Math.max(1, h - 5) * (sky.length - 1), i = Math.floor(at);
    g.fillStyle = sky[Math.min(sky.length - 1, i + (at - i > (BAYER[y % 4][x % 4] + 0.5) / 16 ? 1 : 0))];
    g.fillRect(x, y, 1, 1);
  }
  if (skyOf(phase).stars) for (let x0 = 0; x0 < w; x0 += COLS) for (const [x, y] of STARS) { g.globalAlpha = y % 2 ? 0.5 : 0.85; g.fillStyle = '#F4EBD0'; g.fillRect(x0 + x, y, 1, 1); }
  g.globalAlpha = 1;
}

// The sky and the stars don't move, so they are painted once for each window.
function backdrop(rows, phase) {
  const key = phase + rows;
  if (!backs.has(key)) {
    if (backs.size > 12) backs.clear(); // resizing makes many sizes
    const c = make(COLS, rows), g = c.getContext('2d');
    paintSky(g, COLS, rows - SILL, phase);
    backs.set(key, c);
  }
  return backs.get(key);
}

export function hills(g, w, floor, phase = 'day') {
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
  g.globalAlpha = 1; g.imageSmoothingEnabled = false;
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
// `when`: morning, day, evening or night. `cover`: 0 to 1, how far the clouds have come over the sun while paused.
export function drawFocus(cv, { cell, rows, art, gone, duration = 0, now = 0, when = 'day', cover = 0 }) {
  scene(cv, cell, rows, when, (g, floor, look) => {
    const oy = hang(rows, floor);
    outside(g, rows, floor, look, when, cover);
    vine(g, floor, oy);
    ripening(g, art, oy, gone, duration, now);
    wood(g, rows, floor, [[4, 12], [VINE_X + 6, 13]]);
  });
}
const hang = (rows, floor) => floor - 23 - Math.min(3, Math.max(0, Math.floor((rows - 30) / 3)));

function outside(g, rows, floor, look, when, cover = 0) {
  const [x, y] = look.at;
  sun(g, look, x, y, 3.2);
  if (look.moon) bite(g, backdrop(rows, when), x + 1.7, y - 1.2, 2.9, x, y, 3.8);
  cloud(g, 40, 5, look); cloud(g, 13, Math.max(4, floor - 19), look);
  hills(g, COLS, floor, when);
  if (cover) clouds(g, x - 4, y, 1.1, cover, look, floor);
}

// A round piece of the empty sky over the moon leaves a crescent.
function bite(g, sky, cx, cy, r, mx, my, mr) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (Math.hypot(x - cx, y - cy) <= r && Math.hypot(x - mx, y - my) <= mr) g.drawImage(sky, x, y, 1, 1, x, y, 1, 1);
}

// Paused: clouds drift in from the right and the light goes down.
function clouds(g, cx, cy, size, cover, look, floor) {
  g.globalAlpha = 0.3 * cover; g.fillStyle = '#10151F'; g.fillRect(0, 0, COLS, floor);
  const dx = Math.round((1 - cover) * 30);
  for (const [oy, shade] of [[1, '#2B3442'], [0, look.cloud || '#A9B7B4']]) {
    g.globalAlpha = oy ? 0.45 : 1; g.fillStyle = shade;
    const lumps = [[-7, 1, 3], [-2.5, -1.5, 4.2], [3, -0.5, 3.6], [7.5, 1.4, 2.6]].map(l => l.map(v => v * size));
    const base = Math.round(cy + 3.6 * size);
    for (let y = Math.floor(cy - 7 * size); y <= base; y++) for (let x = Math.floor(cx - 11 * size); x <= cx + 11 * size; x++)
      if (lumps.some(([a, b, r]) => Math.hypot(x - cx - a, (y - cy - b) * (y > cy + b ? 0.8 : 1)) <= r)) {
        g.fillRect(x + dx, y + oy, 1, 1);
        // The lower side is in the shade, with a dithered edge.
        if (!oy && y - cy + (x + y) % 2 > 1.2 * size) { g.globalAlpha = 0.22; g.fillStyle = '#1D2A3A'; g.fillRect(x + dx, y, 1, 1); g.globalAlpha = 1; g.fillStyle = shade; }
      }
  }
  g.globalAlpha = 1;
}

function cloud(g, x, y, look) {
  g.globalAlpha = look.moon ? 0.4 : 0.34; g.fillStyle = look.moon ? look.cloud : '#F6F1DC';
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

/* ---------- the harvest ---------- */

export const HARVEST = 3400; // ms, from the ripe tomato on the vine to the start of the break
const MOST = 10; // a full basket
const pictures = new Map();
// A whole sprite at any size. At 8 squares it is a small tomato that keeps its colours.
function small24(g, art, x, y, size) {
  if (!pictures.has(art)) {
    const c = make(24, 24), p = c.getContext('2d');
    for (const { x, y, c: color, a } of art.px) { p.globalAlpha = a ?? 1; p.fillStyle = color; p.fillRect(x, y, 1, 1); }
    pictures.set(art, c);
  }
  g.imageSmoothingEnabled = size < 24; g.imageSmoothingQuality = 'high';
  g.drawImage(pictures.get(art), x, y, size, size);
}

// Where each tomato lies in the basket, from the bottom row up. `x`, `y`: the left end of the rim.
// Up to three of them lie in the middle.
const place = (x, y, i, all) => { const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, first = [0, 4, 7, 9][row]; return [x + 1 + Math.max(0, 4 - all) * 3 + row * 3 + (i - first) * 6, y - (all < 5 ? 6 : 5) - row * 4]; };

// `arts`: the tomatoes in it, oldest first. `over`: draws something behind the front of the basket.
export const BASKET_W = 28, BASKET_H = 9;
export function basket(g, x, y, arts, over, all = arts.length) {
  arts.forEach((a, i) => small24(g, a, ...place(x, y, i, all), 8));
  if (over) over();
  const bar = (c, a, b, w, h) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); };
  for (let j = 2; j < BASKET_H; j++) {
    const in_ = 1 + Math.floor((j - 2) / 3);
    for (let i = in_; i < BASKET_W - in_; i++) bar(j === BASKET_H - 1 ? '#6B4529' : ((i >> 1) + (j >> 1)) % 2 ? '#B97F4A' : '#94603A', i, j, 1, 1);
  }
  bar('#DBA76E', 0, 0, BASKET_W, 1); bar('#A87040', 0, 1, BASKET_W, 1);
}

// `n`: today's tomatoes with this one. `gold`: which of them is the golden one, or -1. `at`: ms since it began.
export function drawHarvest(cv, { cell, rows, art, golden, n, gold = -1, at, when = 'day' }) {
  const step = (from, len) => inside((at - from) / len);
  scene(cv, cell, rows, when, (g, floor, look) => {
    const oy = hang(rows, floor), shown = Math.min(n, MOST), first = n - shown, x = 25 + Math.round(34 * (1 - soft(step(150, 750)))), y = floor - BASKET_H;
    const artAt = i => first + i === gold ? golden : art, mine = artAt(shown - 1), arts = [...Array(shown)].map((_, i) => artAt(i));
    outside(g, rows, floor, look, when);
    vine(g, floor, oy);
    wood(g, rows, floor, [[4, 12], [x, BASKET_W]]);
    const [ex, ey] = place(x, y, shown - 1, shown), fly = soft(step(600, 900)), drop = step(1500, 220);
    const falling = () => {
      const size = Math.round((24 - 16 * fly) / 2) * 2, sway = at < 600 ? [0, 1, 0, -1][Math.floor(at / 100) % 4] : 0;
      const px = VINE_X + 12 + (ex + 4 - VINE_X - 12) * fly - size / 2 + sway, py = oy + 12 + (ey - oy - 12) * fly - 7 * Math.sin(Math.PI * fly) - size / 2 + 4 * drop * drop;
      small24(g, art, Math.round(px), Math.round(py), size);
      if (mine !== art) { g.globalAlpha = step(250, 500); small24(g, mine, Math.round(px), Math.round(py), size); g.globalAlpha = 1; }
    };
    if (drop >= 1) basket(g, x, y, arts);
    else if (drop > 0) basket(g, x, y, arts.slice(0, -1), falling, shown);
    else { basket(g, x, y, arts.slice(0, -1), null, shown); falling(); }
    const pop = step(1700, 700);
    if (pop > 0 && pop < 1) for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.3, r = 5 + 6 * soft(pop);
      g.globalAlpha = 1 - pop; g.fillStyle = mine === art ? '#FFF4DC' : '#FFD45E';
      g.fillRect(Math.round(ex + 4 + r * Math.cos(a)), Math.round(ey + 4 + r * Math.sin(a)), 1, 1);
    }
    // The light goes down, and the break begins.
    g.globalAlpha = 0.55 * step(HARVEST - 400, 400); g.fillStyle = '#12202A'; g.fillRect(1, 1, COLS - 2, floor - 1); g.globalAlpha = 1;
  });
}

/* ---------- breaks ---------- */

// `air`: 0 (breathed out) to 1 (full). `gone`: 0 to 1, how much of the break has passed.
// `out`: 0 to 1, how far the breath out has come. `show`: 0 to 1, how strongly the steam is seen.
// `act`: what the tomato does after the breathing (see PLAY), `at`: ms since it began,
// `cheer`: 0 to 1 while it jumps for joy because you did it.
export function drawBreak(cv, { cell, rows, phase, art, air, gone, out = 0, show = 0, when = 'day', cover = 0, act = '', at = 0, cheer = 0 }) {
  if (when === 'night') phase = 'long';
  scene(cv, cell, rows, phase, (g, floor, look) => {
    const oy = floor - 22, level = 1.5 + (ROWS - 1.5) * gone;
    sun(g, look, SUN_X, floor - SUN_UP, SUN_MIN + (SUN_MAX - SUN_MIN) * air);
    hills(g, COLS, floor, phase);
    if (cover) clouds(g, SUN_X + 2, floor - SUN_UP, 1.5, cover, { cloud: phase === 'long' ? '#5A6C8E' : '#7FA49A' }, floor);
    const stage = { g, art, floor, oy, up: air > 0.5 ? 1 : 0, tea: (l = level, o = out, s = show) => cup(g, oy, l, o, s) };
    if (cheer > 0 && cheer < 1) { wood(g, rows, floor, [[14, 15], [CUP_X + 4, 17]]); joy(stage, cheer); return; }
    const play = PLAY[act];
    wood(g, rows, floor, play ? play.shadow(at / 1000) : [[TOMATO_X + 5, 15], [CUP_X + 4, 17]]);
    if (play) play.draw(stage, at / 1000);
    else { tomato(g, art, oy, stage.up, act === 'glad' ? 'happy' : 'asleep'); stage.tea(); }
  });
}

/* ---------- what the tomato does on a break ---------- */

const soft = k => { k = inside(k); return k * k * (3 - 2 * k); };
const ARM = '#3F8A45', HAND = '#6CC46A';
// An arm is a piece of vine with a leaf for a hand. Points are in squares, from the tomato's corner.
function arm(g, x, y, pts) {
  g.fillStyle = ARM;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay))) || 1;
    for (let k = 0; k <= n; k++) g.fillRect(Math.round(x + ax + (bx - ax) * k / n), Math.round(y + ay + (by - ay) * k / n), 2, 2);
  }
  const [hx, hy] = pts.at(-1), a = Math.round(x + hx), b = Math.round(y + hy);
  g.fillStyle = HAND; g.fillRect(a - 1, b, 4, 2); g.fillRect(a, b - 1, 2, 4);
}
// Both arms, from hanging down (0) to straight up (1).
function arms(g, x, y, k, lean = 0) {
  arm(g, x, y, [[0, 14], [-3 + lean * 0.4, 16 - 7 * k], [-2 + lean, 19 - 18 * k]]);
  arm(g, x, y, [[22, 14], [25 + lean * 0.4, 16 - 7 * k], [24 + lean, 19 - 18 * k]]);
}
function sprite(g, rows, colors, x, y) {
  rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') { g.fillStyle = colors[c]; g.fillRect(x + i, y + j, 1, 1); } }));
}
// A green apple, before the first bite and after each one.
const APPLE = [
  ['.....kl...', '.....kll..', '..dddkddd.', '.dgwgggggd', 'dgwggggggd', 'dgwggggggd', 'dggggggggd', 'dgggggggGd', '.dggggGGd.', '..dddddd..'],
  ['.....kl...', '.....kll..', '..dddkddd.', '...cgggggd', '....cggggd', '....cggggd', '...cgggggd', '.dgggggGGd', '.dggggGGd.', '..dddddd..'],
  ['.....kl...', '.....kll..', '....dkddd.', '.....ggggd', '......cggd', '......cggd', '......cggd', '.....cgGGd', '...dggGGd.', '...ddddd..'],
  ['.....kl...', '.....kll..', '....dkdd..', '....gggg..', '.....cc...', '.....ck...', '.....cc...', '....gggG..', '...dgGGd..', '....ddd...']
], APPLE_C = { g: '#A9D25C', G: '#83B044', w: '#E4F5B4', d: '#47702B', c: '#FBF3D0', k: '#6B4529', l: '#5FAE5C' };
const TEAPOT = ['......kk......', '....bbbbbb....', 's..bBBBBBBb.hh', 'ss.BBBBBBBB..h', '.ssBBBBBBBB..h', '..sBBBBBBBB.hh', '...bBBBBBBb...', '....dddddd....'], TEAPOT_C = { b: '#8FC0D2', B: '#5F98AF', d: '#3E6C80', s: '#8FC0D2', h: '#3E6C80', k: '#3E6C80' };
const HEART = ['r.r', 'rrr', '.r.'];

// Each one repeats slowly, with a rest in between, so it invites you to get up and not to watch.
const X0 = 9, X1 = 5, still0 = x => () => [[x + 5, 15], [CUP_X + 4, 17]];
const PLAY = {
  stretch: {
    shadow: still0(X0),
    draw({ g, art, oy, tea }, t) {
      const p = t % 9, k = p < 7 ? soft(p / 1.6) : 1 - soft((p - 7) / 1.5), lean = p > 2 && p < 6.6 ? 3.4 * Math.sin((p - 2) / 4.6 * 2 * Math.PI) : 0;
      tea();
      arms(g, X0, oy, k, lean);
      tomato(g, art, oy, k > 0.6 ? 1 : 0, 'happy', { x: X0, lean });
    }
  },
  walk: {
    where(t) { const p = t % 17, k = p < 6 ? p / 6 : p < 8.5 ? 1 : p < 14.5 ? 1 - (p - 8.5) / 6 : 0; return { x: TOMATO_X + Math.round(27 * k), go: p < 6 ? 1 : p > 8.5 && p < 14.5 ? -1 : 0 }; },
    shadow(t) { return [[this.where(t).x + 5, 15], [CUP_X + 4, 17]]; },
    draw({ g, art, oy, floor, tea }, t) {
      const { x, go } = this.where(t), foot = go ? Math.floor(t * 4) % 2 : -1, bob = foot === 1 ? 1 : 0;
      tea();
      arms(g, x, oy - 2 - bob, 0.12 + (foot === 0 ? 0.1 : 0));
      g.fillStyle = ARM;
      g.fillRect(x + 7, floor - 2 - (foot === 0 ? 1 : 0), 4, 2); g.fillRect(x + 13, floor - 2 - (foot === 1 ? 1 : 0), 4, 2);
      tomato(g, art, oy - 2 - bob, 0, 'look', { x, look: go });
    }
  },
  water: {
    shadow: () => [[X1 + 5, 15], [32, 9]],
    draw({ g, art, oy, floor }, t) {
      const p = t % 10, sips = p < 7, level = sips ? 11 * (1 - p / 7) : 11 * soft((p - 8) / 1.6), gx = 32, top = floor - 14;
      tomato(g, art, oy, 0, sips ? 'sip' : 'happy', { x: X1 });
      const bar = (c, x, y, w, h, a = 1) => { g.globalAlpha = a; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
      bar('#F4EFE6', gx + 1, top, 8, 13, 0.26);
      const h = Math.round(level);
      if (h) { bar('#58A9D6', gx + 1, floor - 1 - h, 8, h); bar('#A9DDF2', gx + 1, floor - 1 - h, 8, 1); bar('#8CCBE8', gx + 2, floor - h, 1, Math.max(0, h - 2)); }
      for (let i = 0; i <= 11; i++) bar(i % 4 < 2 ? '#D8402F' : '#F6B7A8', gx + 5, floor - 3 - i, 1, 1);
      if (sips) for (let i = 0; i <= 10; i++) bar(i % 4 < 2 ? '#D8402F' : '#F6B7A8', gx + 5 - i, floor - 15 + Math.round(i * 0.95), 1, 1);
      else for (let i = 0; i < 4; i++) bar(i % 4 < 2 ? '#D8402F' : '#F6B7A8', gx + 5 + i, floor - 15 - (i > 1 ? 1 : 0), 1, 1);
      bar('#F1E8DD', gx, top, 1, 14); bar('#DCD2C6', gx + 9, top, 1, 14); bar('#DCD2C6', gx, floor - 1, 10, 1);
    }
  },
  eyes: {
    shadow: still0(TOMATO_X),
    draw({ g, art, oy, tea }, t) {
      const p = t % 13, x = Math.round(-6 + p * 6), y = 4 + Math.round(1.6 * Math.sin(p * 1.3)), flap = Math.floor(t * 4) % 2, blink = (p > 10.6 && p < 11) || (p > 11.6 && p < 12.4);
      g.fillStyle = '#EDE7D8';
      for (const [a, b] of flap ? [[0, 0], [1, 1], [2, 1], [3, 1], [4, 0], [2, 2]] : [[0, 2], [1, 1], [2, 1], [3, 1], [4, 2], [5, 1]]) if (x + a > 0 && x + a < COLS - 1) g.fillRect(x + a, y + b, 1, 1);
      tea();
      tomato(g, art, oy, 0, blink ? 'asleep' : 'look', { look: Math.max(-1, Math.min(1, (x - 15) / 12)), high: 1 });
    }
  },
  snack: {
    shadow: () => [[X1 + 5, 15]],
    draw({ g, art, oy, floor }, t) {
      const p = t % 12, bite = Math.min(3, Math.floor(p / 2.2)), near = p < 6.6 && p % 2.2 > 1.7, full = p > 9.4;
      const x = X1 + (near ? 1 : 0), by = floor - 16 - (near ? 1 : 0);
      if (!full) sprite(g, APPLE[bite], APPLE_C, 29 - (near ? 3 : 0), by);
      tomato(g, art, oy, 0, full ? 'happy' : near ? 'open' : bite && Math.floor(t * 3) % 2 ? 'chew' : 'awake', { x, lean: near ? 1.5 : 0 });
      arm(g, x, oy, full ? [[22, 14], [25, 16], [24, 19]] : [[21, 15], [26, 17], [29 - (near ? 3 : 0), 15 - (near ? 1 : 0)]]);
    }
  },
  tea: {
    shadow: still0(TOMATO_X),
    draw({ g, art, oy, floor, tea }, t) {
      const p = t % 13, inn = soft(p / 1.2) * (1 - soft((p - 4.6) / 1.2)), pours = p > 1.4 && p < 4.4, px = CUP_X + 9 + Math.round((1 - inn) * 26), py = floor - 25;
      if (pours) { g.fillStyle = '#DB842E'; g.fillRect(CUP_X + 9, py + 3, 1, 17); }
      tea(Math.max(4, 1.5 + 4 * soft((p - 1.4) / 3)), (t % 4) / 4, pours ? 0 : 0.9 * Math.sin(Math.PI * (t % 4) / 4));
      if (inn > 0) sprite(g, TEAPOT, TEAPOT_C, px, py);
      tomato(g, art, oy, 0, p > 6 && p < 11 ? 'asleep' : 'happy', { lean: p > 6 && p < 11 ? 2 * soft((p - 6) / 0.8) * (1 - soft((p - 10.2) / 0.8)) : 0 });
    }
  }
};

// Two jumps and some hearts.
function joy({ g, art, oy, tea }, k) {
  const hop = Math.round(6 * Math.abs(Math.sin(2 * Math.PI * k)));
  tea();
  arms(g, X0, oy - hop, 0.9);
  tomato(g, art, oy - hop, 0, 'happy', { x: X0 });
  for (const [x, wait] of [[3, 0.05], [37, 0.2], [20, 0.35]]) {
    const q = (k - wait) / 0.6;
    if (q <= 0 || q >= 1) continue;
    g.globalAlpha = Math.min(1, 3 * (1 - q));
    sprite(g, HEART, { r: '#FF8FA0' }, x + Math.round(1.4 * Math.sin(q * 9)), Math.round(oy + 2 - 12 * q));
    g.globalAlpha = 1;
  }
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
// `lean` tips it to one side; `look` moves the eyes, from -1 (left) to 1 (right), and `high` up.
function tomato(g, art, oy, up, face, { x: ox = TOMATO_X, lean = 0, look = 0, high = 0 } = {}) {
  const dark = art.px.find(p => p.edge).c, tip = y => Math.round(lean * (22 - y) / 14);
  const bar = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(ox + x + tip(y), oy + y, w, h); };
  for (const p of art.px) {
    if (p.y <= 12) { g.fillStyle = p.c; g.fillRect(ox + p.x + tip(p.y), oy + p.y - up, 1, p.y === 12 ? 1 + up : 1); }
    else bar(p.c, p.x, p.y, 1, 1);
  }
  const eyes = shape => { for (const x of [6, 14]) for (const [dx, y] of shape) bar(dark, x + dx, y, 1, 1); };
  if (face === 'asleep' || face === 'sip') {
    eyes([[0, 14], [1, 15], [2, 15], [3, 14]]);
    if (face === 'sip') bar(dark, 19, 16, 3, 2); else bar(dark, 11, 17, 2, 1);
  } else if (face === 'happy') {
    eyes([[0, 15], [1, 14], [2, 14], [3, 15]]);
    bar(dark, 9, 16, 1, 1); bar(dark, 10, 17, 4, 1); bar(dark, 14, 16, 1, 1);
  } else if (face === 'look') {
    for (const x of [6, 14]) { bar('#FFF7EA', x, 12, 4, 4); bar(dark, x + 1 + Math.round(look), 13 - high, 2, 2); }
    bar(dark, 11, 18, 2, 1);
  } else { // wide awake, and with a mouth that eats
    for (const x of [7, 14]) { bar(dark, x, 13, 3, 3); bar('#FFF7EA', x + 1, 13, 1, 1); }
    if (face === 'open') bar(dark, 10, 17, 4, 3);
    else if (face === 'chew') bar(dark, 11, 18, 3, 1);
    else { bar(dark, 10, 17, 4, 1); bar(dark, 11, 18, 2, 1); }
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

export const clock = (g, x0, y0, k = 1) => CLOCK.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { g.fillStyle = CLOCK_C[c]; g.fillRect(x0 + x * k, y0 + y * k, k, k); } }));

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
    clock(g, 27 + dx, floor - 9);
    if (on) { g.fillStyle = '#FFF7EA'; for (const [x, y] of [[25, -11], [26, -12], [36, -12], [37, -11], [31, -13]]) g.fillRect(x, floor + y, 1, 1); }
  });
}

export { skyOf, sun, bite, cloud };
