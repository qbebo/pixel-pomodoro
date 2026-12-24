// The home page: windows one under the other, a tomato that falls from one to the next and ripens on the way,
// and small working copies of what the extension does. The pictures come from the extension's own drawing code (art/).
import { drawFocus, drawHarvest, drawBreak, drawBack, HARVEST, COLS, basket, BASKET_W, BASKET_H, skyOf, sun, bite, cloud } from './art/scene.js';
import { drawGarden, flutter, plantTop, gardenCols, PLOT } from './art/garden-art.js';
import { TOMATO, GOLDEN, drawDigits } from './art/sprites.js';
import { makeTomato } from './tomato.js';

const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, two = n => String(n).padStart(2, '0');
const rand = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const root = document.documentElement, house = $('#house'), on = root.dataset.on, quiet = matchMedia('(prefers-reduced-motion:reduce)');
const cellSize = () => parseFloat(getComputedStyle(root).getPropertyValue('--cell')) || 6, dpr = () => devicePixelRatio || 1;
const ROWS = 30, CREAM = '#F1E8DF', MINT = '#5ED3A8';
const fitCell = box => Math.max(3, Math.floor(box / COLS * dpr()) / dpr()); // the widest square that still lands on whole pixels

/* ---------- the sky behind each window ---------- */

const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
// Where the sun or the moon is and how big, on a phone and on a laptop.
const SUN = { top: [[0.2, 0.5, 8], [0.1, 0.36, 9]], session: [[0.9, 0.12, 8], [0.05, 0.5, 9]], block: [[0.12, 0.2, 7], [0.05, 0.6, 8]], rest: [[0.88, 0.06, 6], [0.07, 0.17, 7]], get: [[0.2, 0.45, 8], [0.08, 0.38, 9]] };
const ink = c => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | n & 0xff00 | n >> 16) >>> 0; }, painted = new Map();
function paintView(room) {
  const cv = $('.view', room); if (!cv || !room.clientWidth) return;
  const deep = room.classList.contains('soil') ? 160 : 0, cell = cellSize(), W = Math.ceil(room.clientWidth / cell), H = Math.ceil(room.clientHeight / cell) + deep, g = cv.getContext('2d'), wide = innerWidth >= 900;
  const box = room.getBoundingClientRect(), words = ($('.words', room) || room).getBoundingClientRect(), key = [W, H, cell, Math.round(words.bottom - box.top), Math.round(words.left - box.left)].join();
  if (painted.get(room) === key) return; painted.set(room, key);
  cv.width = W; cv.height = H; cv.style.width = W * cell + 'px'; cv.style.height = H * cell + 'px'; cv.classList.add('on');
  const dot = (c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  if (deep) {
    for (let y = 0; y < 14; y++) for (let x = 0; x < W; x++) if (y / 14 < (BAYER[y % 4][x % 4] + 0.5) / 16) dot('#4A3024', x, y);
    for (let i = 0; i < W * H / 420; i++) { const x = Math.floor(rand(i, 1) * W), y = 16 + Math.floor(rand(i, 2) * (H - 20)), w = 2 + Math.floor(rand(i, 3) * 3); dot(rand(i, 4) > 0.5 ? '#452E23' : '#2F1D15', x, y, w, 2); dot('#4E362A', x, y, w - 1, 1); }
    return;
  }
  // Flat behind the words, so their dots stay clear. On a phone the colours start below them;
  // on a laptop the light comes up on the side of the picture and stays low on the side of the words.
  const look = skyOf(room.dataset.sky), n = look.sky.length - 1, tones = look.sky.map(ink), all = g.createImageData(W, H), px = new Uint32Array(all.data.buffer);
  const floor = H - Math.round((($('.sill', room)?.offsetHeight || 0) + ($('footer', room)?.offsetHeight || 0)) / cell), left = (words.left - box.left) / cell;
  const under = (words.bottom - box.top) / cell, from = clamp(Math.ceil(under) + 2, Math.round(H * 0.3), floor - (wide ? 9 : 40)), low = floor - 6 - from;
  const side = x => { const k = wide ? clamp((x - left * 0.36) / (left * 0.64 + 3)) : 0; return k * k * (3 - 2 * k); }, tall = wide ? floor * 0.82 : low;
  for (let x = 0; x < W; x++) {
    const s = side(x), high = mix(tall, low, s), most = mix(1, clamp(low / 40, 0.12, 0.7), s) * n;
    for (let y = Math.floor(floor - 6 - high); y < floor; y++) { const at = clamp(1 - (floor - 6 - y) / high) * most, i = Math.floor(at); if (y >= 0) px[y * W + x] = tones[Math.min(n, i + (at - i > (BAYER[y % 4][x % 4] + 0.5) / 16 ? 1 : 0))]; }
  }
  g.putImageData(all, 0, 0);
  if (look.stars) for (let i = 0; i < W * H / 260; i++) { const x = Math.floor(rand(i, 5) * (wide ? left - 4 : W)), y = Math.floor(mix(wide ? 3 : from, floor - 24, rand(i, 6))); g.globalAlpha = i % 3 ? 0.4 : 0.8; dot('#F4EBD0', x, y); g.globalAlpha = 1; }
  const [sx, sy, sr] = SUN[room.id][wide ? 1 : 0], cx = Math.round(W * sx), cy = Math.round(wide ? floor * sy : mix(from, floor, sy));
  const before = Object.assign(document.createElement('canvas'), { width: W, height: H }); before.getContext('2d').drawImage(cv, 0, 0);
  sun(g, look, cx, cy, sr); if (look.moon) bite(g, before, cx + sr * 0.45, cy - sr * 0.35, sr * 0.82, cx, cy, sr + 0.6);
  if (!look.stars) for (const [x, y] of wide ? [[0.36, 0.2], [0.02, 0.62]] : [[0.62, 0.3], [0.05, 0.42]]) cloud(g, Math.round(W * x), Math.round(wide ? floor * y : mix(from, floor, y)), look);
  const s = room.offsetTop / 97;
  for (let x = 0; x < W; x++) { const k = wide ? mix(1.25, clamp((floor - under - 1.5) / 19.5, 0.1, 0.7), side(x)) : 1, far = Math.round(k * (13 + 4.5 * Math.sin(x / 15 + s) + 2 * Math.sin(x / 6.3 + s))), near = Math.round(k * (6.5 + 3 * Math.sin(x / 19 + 4 + s) + 1.1 * Math.sin(x / 7))); dot(look.far, x, floor - far, 1, far); dot(look.near, x, floor - near, 1, near); }
}

/* ---------- the rooms, and the tomato that visits them ---------- */

const rooms = $$('.room').filter(el => $('.spot', el)).map(el => ({ el, id: el.id, spot: $('.spot', el), stage: $('.stage', el), bubble: $('.say', el), now: [el.dataset.pose], light: el.dataset.light || el.dataset.sky }));
const byId = Object.fromEntries(rooms.map(r => [r.id, r]));
const tom = $('#tom'), paper = $('canvas', tom);
let T3 = makeTomato(paper), base = 300, at = null, fly = null, here = -1, poke = 0, boost = 0;

function say(id, text) {
  const b = byId[id].bubble; if (b.textContent === text) return;
  b.textContent = text; if (!quiet.matches && b.closest('.here')) b.animate([{ transform: 'scale(.82)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  hug(b); if (T3 && rooms[here]?.id === id) T3.say(clamp(text.length / 15, 0.7, 2.6));
}
// A bubble as wide as its longest line.
function hug(b) {
  b.style.width = ''; const k = b.getBoundingClientRect().width / b.offsetWidth || 1, r = document.createRange(); r.selectNodeContents(b);
  const pad = parseFloat(getComputedStyle(b).paddingLeft) * 2; b.style.width = Math.ceil(Math.max(...[...r.getClientRects()].map(c => c.width)) / k + pad) + 1 + 'px';
}
const act = (id, pose, more) => { byId[id].now = [pose, more]; if (T3 && rooms[here]?.id === id && !fly) T3.act(pose, more); };
const beside = (below, next) => innerWidth >= 900 ? next : below; // the window is under it on a phone and next to it on a laptop
const hop = (id, k = 0.24) => { if (T3 && rooms[here]?.id === id && !fly && !quiet.matches) { T3.hit(k); fly = { hop: 34, t0: performance.now(), len: 380 }; } };

const seat = r => { const a = r.spot.getBoundingClientRect(), b = house.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.bottom - b.top, w: a.width }; };
function put(p) { const k = p.w / base; tom.style.transform = `translate3d(${(p.x - base / 2).toFixed(1)}px,${(p.y - base * 0.75 + base * 0.03 * k).toFixed(1)}px,0) scale(${k.toFixed(4)})`; }
function sizeTom() { base = Math.round(Math.max(...rooms.map(r => r.spot.offsetWidth))); tom.style.width = base + 'px'; tom.style.height = base * 0.75 + 'px'; sharp(at ? at.w : base); }
// Drawn at the size you see it, so the cubes stay crisp in the small windows too.
function sharp(w) { const d = dpr() < 1.5 ? 1.5 : Math.min(2, dpr()), W = Math.round(w * d); if (paper.width !== W) { paper.width = W; paper.height = Math.round(W * 0.75); } }

function visit(i, now) {
  if (i === here || !T3) return;
  const r = rooms[i], first = here < 0, down = i > here; rooms[here]?.stage.classList.remove('here'); here = i; boost = 0;
  const to = seat(r), top = -house.getBoundingClientRect().top; T3.light(r.light);
  if (first || quiet.matches) { at = to; fly = null; sharp(at.w); put(at); landed(first); return; }
  sharp(Math.max(at.w, to.w));
  // Down: it falls in from above. Up: it jumps back.
  const from = { ...at }; if (down) from.y = Math.max(from.y, top - 10); else from.y = Math.min(from.y, top + innerHeight + to.w * 0.7); from.x = mix(from.x, to.x, Math.abs(from.y - at.y) > innerHeight * 0.6 ? 0.9 : 0.25);
  fly = { from, to, down, t0: now, len: clamp(330 + Math.abs(to.y - from.y) * 0.42, 420, 760) }; T3.act('fall');
}
function landed(soft) {
  const r = rooms[here]; r.stage.classList.add('here'); if (soft) T3.still(true); T3.act(...r.now); T3.still(quiet.matches); if (!soft) T3.hit(0.34);
  T3.say(clamp(r.bubble.textContent.length / 15, 0.7, 2.4));
}
function travel(now) {
  if (!fly) return;
  const k = clamp((now - fly.t0) / fly.len);
  if (fly.hop) { put({ ...at, y: at.y - fly.hop * at.w / 330 * 4 * k * (1 - k) }); if (k >= 1) { fly = null; put(at); T3.hit(0.2); } return; }
  const e = fly.down ? k * k * (1.15 - 0.15 * k) : 1 - (1 - k) ** 3 * (1 - 1.7 * k), side = 1 - (1 - k) ** 2;
  at = { x: mix(fly.from.x, fly.to.x, side), y: mix(fly.from.y, fly.to.y, e), w: mix(fly.from.w, fly.to.w, side) }; put(at);
  if (k >= 1) { fly = null; at = seat(rooms[here]); sharp(at.w); put(at); landed(); }
}

// Which window it should be in: the last one whose sill you can see.
let story = 0;
function scrolled(now) {
  const h = innerHeight, line = h * (innerWidth >= 900 ? 1.12 : 0.97); let i = 0;
  rooms.forEach((r, n) => { if (n && r.spot.getBoundingClientRect().bottom < line) i = n; });
  visit(i, now);
  const end = byId.get.el.offsetTop - h * 0.35; story = clamp(scrollY / Math.max(1, end));
  if (T3) T3.ripe(Math.max(story, boost));
  const left = Math.round(1500 * (1 - story) / 5) * 5; clockText(`${two(Math.floor(left / 60))}:${two(left % 60)}`);
}
let clockWas = '', drew = 0; function clockText(s) { if (s !== clockWas) { clockWas = s; drawDigits($('#clock'), s, story >= 1 ? MINT : CREAM, 3); } }

// The result of a tap can be under the edge of a phone: bring it up, but keep what was tapped in sight.
function reveal(what, tapped) {
  const over = what.getBoundingClientRect().bottom - innerHeight + (innerWidth < 900 && dock.classList.contains('on') ? dock.offsetHeight + 18 : 8), room = tapped.getBoundingClientRect().top - 14;
  if (over > 8 && room > 30) scrollBy({ top: Math.min(over, room), behavior: quiet.matches ? 'instant' : 'smooth' });
}

/* ---------- one button: a session in ten seconds ---------- */

const session = (() => {
  const cv = $('#art1'), time = $('#time1'), btn = $('#start'), lbl = $('#lbl1'), pop = $('#pop1'), badge = $('#badge'), LEN = 10000;
  let st = 'idle', from = 0, spent = 0, n = 0, cell = 4, shown = '', cover = 0, half = false, old = true;
  const digits = (s, c = CREAM) => { if (s + c === shown) return; shown = s + c; drawDigits(time, s, c, 4); time.setAttribute('aria-label', s); badge.textContent = Math.ceil(parseInt(s, 10) + (s.endsWith('00') ? 0 : 0.5)); };
  const until = () => new Date(Date.now() + 1500000).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
  btn.onclick = () => {
    const now = performance.now(); old = true;
    if (st === 'run') { st = 'pause'; spent += now - from; btn.textContent = 'استئناف'; say('session', 'واقفة مستنياك.'); act('session', 'ask'); return; }
    if (st !== 'pause') { spent = 0; half = false; }
    st = 'run'; from = now; btn.textContent = 'إيقاف مؤقت'; lbl.textContent = 'وقت التركيز حتى ' + until(); pop.classList.add('on');
    say('session', 'ذاكر إنت، وأنا بعدّ.'); act('session', beside('down', 'lookL'));
  };
  return {
    fit() { cell = fitCell(pop.clientWidth - 24); shown = ''; old = true; }, get busy() { return st === 'run' || st === 'drop' || old || cover > 0; },
    tick(now, dt) {
      const gone = clamp((spent + (st === 'run' ? now - from : 0)) / LEN); boost = rooms[here]?.id !== 'session' ? 0 : st === 'drop' || st === 'done' ? 1 : gone; cover = clamp(cover + (st === 'pause' ? 2 : -2) * Math.min(dt, 0.1));
      if (st === 'run' && gone > 0.5 && !half) { half = true; say('session', 'نصّها عدّى! وبستوي.'); act('session', beside('down', 'lookL'), { joy: 0.5, browY: 0.5 }); }
      if (st === 'run' && gone >= 1) { st = 'drop'; from = now; n++; lbl.textContent = 'خلصت. خد راحة 5 دقايق'; pop.classList.remove('on'); btn.textContent = 'جلسة كمان'; say('session', n > 1 ? `دي رقم ${n}. إنت جامد!` : 'خلصت! أول طماطمة في السلة.'); act('session', 'cheer'); hop('session'); setTimeout(() => { if (st !== 'run') act('session', 'calm', { smile: 1 }); }, 2600); }
      if (st === 'drop' || st === 'done') {
        const t = Math.min(now - from, HARVEST - 700); drawHarvest(cv, { cell, rows: ROWS, art: TOMATO, golden: GOLDEN, n, at: st === 'done' ? HARVEST - 700 : t, when: 'evening' }); digits('05:00', MINT); if (t >= HARVEST - 700) st = 'done';
      } else {
        drawFocus(cv, { cell, rows: ROWS, art: TOMATO, gone, duration: LEN, now: st === 'run' ? now : 0, when: 'evening', cover }); const left = Math.ceil(1500 * (1 - gone)); digits(`${two(Math.floor(left / 60))}:${two(left % 60)}`);
      }
      old = false;
    }
  };
})();

/* ---------- the sites that pull you ---------- */

const sites = (() => {
  const win = $('#win2'), cv = $('#art2'), time = $('#time2'), keys = $$('[data-site]'), NAME = { 'youtube.com/shorts': 'YouTube Shorts' };
  const WORDS = { 'instagram.com': 'لأ! لسه فاضل 12 دقيقة.', 'tiktok.com': 'ولا ده كمان.', 'youtube.com/shorts': 'الشرح مفتوح. الـ Shorts لأ.' };
  let left = 744, was = 0, cell = 3, shown = '', wait = 0, old = true;
  function open(site) {
    keys.forEach(b => { b.setAttribute('aria-pressed', b.dataset.site === site); if (b.dataset.site === site) reveal(win, b); }); clearTimeout(wait);
    $('#addr2').textContent = site || 'المذاكرة / الفصل الرابع'; $('#addr2').dir = site ? 'ltr' : 'rtl'; old = true;
    if (!site) { win.dataset.show = 'work'; say('block', 'شاطر. كمّل.'); act('block', 'kind'); return; }
    if (site.endsWith('watch')) { win.dataset.show = 'lesson'; say('block', 'ده شرح. اتفضل.'); act('block', 'kind'); return; }
    win.dataset.show = 'work'; $('#tag2').textContent = (NAME[site] || site) + ' محظور وقت التركيز'; act('block', 'stop'); say('block', WORDS[site]);
    wait = setTimeout(() => { win.dataset.show = 'blocked'; setTimeout(() => { if (win.dataset.show === 'blocked') hop('block', 0.3); }, quiet.matches ? 0 : 380); }, 160);
  }
  keys.forEach(b => { b.onclick = () => open(b.dataset.site); }); $('#back2').onclick = () => open('');
  return {
    fit() { cell = Math.min(4.5, fitCell(Math.min(win.clientWidth - 60, 262))); shown = ''; old = true; board(); }, get busy() { return win.dataset.show === 'blocked' || old; },
    tick(now) {
      if (now - was > 1000) { left = left > 1 ? left - 1 : 744; was = now; } old = false;
      drawFocus(cv, { cell, rows: 27, art: TOMATO, gone: 1 - left / 1500, duration: 0, now, when: 'night' });
      const s = `${two(Math.floor(left / 60))}:${two(left % 60)}`; if (s !== shown) { shown = s; drawDigits(time, s, CREAM, 4); $('#badge2').textContent = Math.ceil(left / 60); }
    }
  };
})();

// The lesson that stays open: a blackboard with a plant cell on it.
function board() {
  const cv = $('#board'), g = cv.getContext('2d'); cv.width = 92; cv.height = 50; const bar = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  bar('#7B5A3C', 0, 0, 92, 50); bar('#23493E', 2, 2, 88, 44); bar('#2C574A', 2, 2, 88, 1);
  const ring = (cx, cy, rx, ry, c, full) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = (x / rx) ** 2 + (y / ry) ** 2; if (d <= 1 && (full || d > 0.8)) bar(c, cx + x, cy + y, 1, 1); } };
  ring(26, 24, 19, 14, '#DDEBE2'); ring(26, 24, 15, 11, '#3B6B58', true); ring(31, 25, 5, 5, '#F0B8A8', true); ring(31, 25, 2, 2, '#C9705E', true); for (const [x, y] of [[17, 19], [20, 28], [36, 17], [25, 16]]) ring(x, y, 2, 1, '#93C97B', true);
  for (const [y, w] of [[12, 26], [18, 32], [24, 22], [30, 29]]) bar('#DDEBE2', 86 - w, y, w, 2); bar('#F6DE6A', 64, 36, 22, 2);
  bar('#0B0807', 0, 46, 92, 4); bar('#5A4A42', 3, 47, 86, 1); bar('#E2392C', 55, 47, 34, 1);
}

/* ---------- the break ---------- */

const rest = (() => {
  const cv = $('#art3'), line = $('#line3'), time = $('#time3'), small = $('#small3'), did = $('#did'), nap = $('#nap'), keys = $$('[data-act]');
  const THERE = { water: 'حان وقت الماء. بالهناء!', stretch: 'هيا نتمدّد! ارفع ذراعيك معي.', walk: 'هيا نتمشّى قليلًا.', eyes: 'أرح عينيك. انظر إلى شيء بعيد.' };
  const HERE = { water: 'كوباية كاملة، مش بُق!', stretch: 'ارفع إيدك زيي!', walk: 'لحد الباب وارجع.', eyes: 'بص لحاجة بعيدة، مش الشاشة.' };
  let what = 'water', from = 0, st = 'act', cell = 4, left = 237, was = 0, shown = '', glad = 0, away = 0, hopAt = 0, ctx = null, rings = 0, next = 0, old = true;
  const digits = (s, c) => { if (s + c !== shown) { shown = s + c; drawDigits(time, s, c, 4); } };
  function choose(a) { what = a; st = 'act'; from = performance.now(); glad = 0; keys.forEach(b => b.setAttribute('aria-pressed', b.dataset.act === a)); line.textContent = THERE[a]; small.textContent = 'متبقية في استراحتك'; did.textContent = 'فعلتها!'; did.className = 'ext mint'; $('#win3 .pin b').className = 'mint'; say('rest', HERE[a]); act('rest', a === 'stretch' ? 'cheer' : a === 'eyes' ? 'look' : 'calm', { smile: 1 }); }
  keys.forEach(b => { b.onclick = () => { nap.setAttribute('aria-pressed', false); choose(b.dataset.act); reveal($('#win3'), b); }; });
  // The same alarm as in the extension: three quick beeps, twice.
  function beep(v) {
    if (!ctx) return; const t0 = ctx.currentTime + 0.05;
    [0, 1, 2, 4, 5, 6].forEach(i => { const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * 0.17; o.type = 'square'; o.frequency.value = 1318.5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14 * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.14); });
  }
  nap.onclick = () => {
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } catch (e) { ctx = null; }
    st = 'nap'; from = performance.now(); keys.forEach(b => b.setAttribute('aria-pressed', false)); nap.setAttribute('aria-pressed', true); reveal($('#win3'), nap); line.textContent = 'بعد ساعة…'; small.textContent = ''; say('rest', 'ششش… نايم.'); act('rest', 'sleepy'); did.style.visibility = 'hidden';
  };
  did.onclick = () => {
    if (st === 'ring') { st = 'up'; hopAt = performance.now(); say('rest', 'أهو صحي! يلا نكمّل.'); act('rest', 'cheer'); hop('rest'); nap.setAttribute('aria-pressed', false); setTimeout(() => { if (st === 'up') choose('stretch'); }, 1300); return; }
    glad = performance.now(); line.textContent = 'أحسنت!'; say('rest', 'عاش!'); act('rest', 'cheer'); hop('rest'); setTimeout(() => { if (st === 'act' && glad) { line.textContent = THERE[what]; act('rest', what === 'stretch' ? 'cheer' : 'calm', { smile: 1 }); } }, 1500);
  };
  return {
    fit() { cell = fitCell(Math.min($('#shut3').clientWidth - 28, 348)); shown = ''; old = true; }, busy: true,
    tick(now) {
      const since = now - from;
      if (now - was > 1000) { was = now; left = left > 1 ? left - 1 : 237; away++; }
      if (st === 'nap' && since > 1700) { st = 'ring'; away = 3600; rings = 0; next = now; line.textContent = 'انتهت الاستراحة!'; small.textContent = 'أنت بعيد منذ'; did.textContent = 'عدت. ابدأ التركيز'; did.className = 'ext'; did.style.visibility = ''; say('rest', 'اصحى! البريك خلص!'); }
      if (st === 'ring' && rings < 3 && now >= next) { beep([0.22, 0.42, 0.7][rings]); rings++; next = now + 3000; act('rest', 'call'); if (T3) { T3.hit(0.12 + rings * 0.07); T3.say(1.2); } if (rings === 3) setTimeout(() => { if (st === 'ring') say('rest', 'مش هسكت غير لما ترجع.'); }, 1600); }
      if (st === 'ring' || st === 'up') { drawBack(cv, { cell, rows: ROWS, art: TOMATO, now, ring: st === 'ring', hop: hopAt ? clamp((now - hopAt) / 600) : 0 }); digits(`${two(Math.floor(away / 60))}:${two(away % 60)}`, '#FF7A6B'); }
      else {
        hopAt = 0; const k = glad ? (now - glad) / 1500 : 0; if (k >= 1) glad = 0;
        drawBreak(cv, { cell, rows: ROWS, phase: 'short', art: TOMATO, air: 0.35, gone: 0.35, act: st === 'nap' ? '' : what, at: since, cheer: k < 1 ? k : 0, cover: st === 'nap' ? clamp(since / 900) : 0 }); const s = st === 'nap' ? Math.round(left * clamp(1 - since / 1300)) : left; digits(`${two(Math.floor(s / 60))}:${two(s % 60)}`, MINT);
        if (st === 'act' && T3 && rooms[here]?.id === 'rest' && !fly && !glad && !quiet.matches) { const t = since / 1000; if (what === 'stretch') T3.set({ rz: 0.16 * Math.sin(t * 1.4) }); if (what === 'walk') T3.set({ rz: 0.09 * Math.sin(t * 7), y: 0.05 * Math.abs(Math.sin(t * 7)), ry: 0.5 * Math.sin(t * 0.9) }); if (what === 'eyes') T3.set({ px: Math.sin(t * 0.8) > 0 ? 1 : -1, ry: 0.35 * Math.sign(Math.sin(t * 0.8)) }); }
      }
    }
  };
})();

/* ---------- the garden ---------- */

const garden = (() => {
  const cv = $('#plants'), range = $('#goal'), DAYS = 7; let days = Array(DAYS).fill(0), cell = 5, W = 88, pic = null, step = 0, old = true, grown = false, flew = 0;
  const hours = m => { const h = Math.floor(m / 60), r = m % 60, H = h === 0 ? '' : h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? h + ' ساعات' : h + ' ساعة'; return [H, r ? (r > 10 || r < 3 ? r + ' دقيقة' : r + ' دقايق') : ''].filter(Boolean).join(' و'); };
  function words() { const n = +range.value, all = n * DAYS; $('#goalN').textContent = n; range.style.setProperty('--k', (n - 1) / 9 * 100 + '%'); $('#sum').firstChild.textContent = `بعد أسبوع: ${all} ${all <= 10 ? 'طماطم' : 'طماطمة'}`; $('#sum').lastChild.textContent = `يعني ${hours(all * 25)} مذاكرة`; }
  range.oninput = () => { words(); old = true; const n = +range.value; if (n >= 8) say('garden', 'ده هدف جامد! على مهلك.'); else if (n <= 2) say('garden', 'بداية حلوة. المهم كل يوم.'); else say('garden', 'اليوم اللي تحقق فيه هدفك، بيطلّع لك واحدة دهبية.'); };
  range.onchange = () => reveal(cv, range); words();
  return {
    fit() {
      const w = innerWidth, wide = w >= 900, room = byId.garden.el, sign = $('.sign', room).getBoundingClientRect(); let lift = 0;
      cell = Math.max(3, Math.floor(Math.min(w / gardenCols(DAYS), wide ? (w < 1200 ? 6 : 8) : 6) * dpr()) / dpr()); W = Math.ceil(room.clientWidth / cell);
      const start = () => Math.floor((W - DAYS * PLOT) / 2);
      // On a laptop the plants grow next to the sign, right under the slider, so you see them move.
      if (wide) {
        const more = Math.max(4, Math.ceil((sign.right + 8) / cell) - start()); cv.style.marginTop = '0px';
        if ((start() + more + DAYS * PLOT) * cell < w) { W += more * 2; lift = clamp($('.in', room).getBoundingClientRect().bottom - $('.words', room).getBoundingClientRect().bottom - 34, 0, cell * 24); }
      }
      cv.style.marginTop = -lift + 'px'; room.style.setProperty('--g', cell + 'px'); room.style.setProperty('--post', cell * 35 - lift + 'px'); old = true;
      // The posts of the sign go down between two plants.
      $$('.post', room).forEach((p, i) => { const want = (sign.left + sign.width * (i ? 0.84 : 0.16)) / cell, k = Math.round((want - start()) / PLOT); p.style.left = (start() + k * PLOT - 1) * cell - sign.left + 'px'; });
    },
    tick(now) {
      if (byId.garden.el.getBoundingClientRect().bottom < innerHeight * 1.35) grown = true;
      const goal = +range.value;
      if (grown && now - step > 55) { step = now; for (let i = 0; i < DAYS; i++) if (days[i] !== goal) { days[i] += Math.sign(goal - days[i]); old = true; if (i % 2 === 0 || days[i] === goal) break; } }
      if (old || !pic) { old = false; pic = drawGarden(cv, days.map(n => ({ n, golden: n === goal && n > 0, goal })), cell, W, 'back'); }
      if (grown && !quiet.matches && days[DAYS - 1] === goal && now - flew > 90) { flew = now; flutter(cv, pic, cell, now, Math.floor((W - DAYS * PLOT) / 2) + (DAYS - 1) * PLOT + 6, plantTop(goal)); }
    }
  };
})();

/* ---------- the basket it ends in ---------- */

function paintBasket() {
  const cv = $('#basket'), cell = Math.round(byId.get.spot.offsetWidth * 0.0235), g = cv.getContext('2d'); cv.parentElement.style.setProperty('--b', cell + 'px'); cv.width = BASKET_W; cv.height = BASKET_H; basket(g, 0, 0, []); cv.style.width = BASKET_W * cell + 'px'; cv.style.height = BASKET_H * cell + 'px';
}

/* ---------- to the laptop ---------- */

const STORE = $('#get1 .go').href.split('?')[0], TEXT = `نزّل بيكسل بومودورو على اللابتوب 🍅\n${STORE}?utm_source=phone`, sheet = $('#send');
// The store lets a phone add an extension to the laptop (same Google account on both). That needs a real browser:
// inside Instagram or TikTok nobody is signed in to Google, so there the message to yourself comes first.
const inside = /Instagram|FBAN|FBAV|FB_IAB|Messenger|musical_ly|Bytedance|TikTok|trill|Snapchat|; wv\)/i.test(navigator.userAgent) || (/iPhone|iPad/.test(navigator.userAgent) && !/Safari\//.test(navigator.userAgent));
if (inside) { $('#ways [data-way=store]').remove(); $('#ways .how').remove(); $('#ways [data-way=whatsapp]').className = 'go'; }
sheet.append($('#ways').cloneNode(true)); sheet.lastElementChild.removeAttribute('id');
// What to say when they come back from the store or from WhatsApp.
let back = null; const onReturn = f => { back = f; };
document.addEventListener('visibilitychange', () => { if (!document.hidden && back) { back(); back = null; } });
async function copy() {
  try { await navigator.clipboard.writeText(`${STORE}?utm_source=phone`); return true; } catch (e) {
    const t = Object.assign(document.createElement('textarea'), { value: `${STORE}?utm_source=phone`, readOnly: true }); t.style.cssText = 'position:fixed;top:0;opacity:0'; (sheet.open ? sheet : document.body).append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}
$$('[data-way]').forEach(b => {
  const note = $('.done', b.parentElement), way = b.dataset.way, tell = s => { if (note) note.textContent = s; };
  if (way === 'store') { b.target = '_blank'; b.addEventListener('click', () => onReturn(() => tell('افتح كروم على اللابتوب، ولو سألك دوس «تفعيل الإضافة».'))); }
  if (way === 'whatsapp') { b.href = 'https://wa.me/?text=' + encodeURIComponent(TEXT); b.addEventListener('click', () => onReturn(() => tell('وصل؟ افتح واتساب على اللابتوب ودوس على اللينك.'))); }
  if (way === 'share' && !navigator.share) { $('use', b).setAttribute('href', '#i-mail'); b.lastChild.textContent = 'إيميل'; b.onclick = () => { location.href = `mailto:?subject=${encodeURIComponent('بيكسل بومودورو')}&body=${encodeURIComponent(TEXT)}`; }; }
  else if (way === 'share') { b.onclick = () => navigator.share({ title: 'بيكسل بومودورو', text: 'نزّل بيكسل بومودورو على اللابتوب 🍅', url: `${STORE}?utm_source=phone` }).then(() => tell('اتبعت. افتحه من اللابتوب.'), () => {}); }
  if (way === 'copy') b.onclick = async () => { tell(await copy() ? 'اتنسخ. ابعته لنفسك في أي شات.' : 'ماقدرتش أنسخه. جرّب واتساب.'); };
});
// On a phone the button opens the ways to send it. On a laptop it is a plain link to the store.
$$('[data-get]').forEach(a => a.addEventListener('click', e => {
  if (on === 'phone' && sheet.showModal) { e.preventDefault(); sheet.showModal(); }
  else if (on !== 'laptop') { e.preventDefault(); $('#get').scrollIntoView(); }
  else { a.target = '_blank'; onReturn(() => { say(rooms[Math.max(0, here)].id, 'نزّلتني؟ دوس على علامة البازل فوق وثبّتني.'); }); }
}));
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close(); });
if (/Edg\//.test(navigator.userAgent)) {
  [$('#get1 .laptop'), $('#dock .laptop'), $('#get2 .go')].forEach(el => { el.textContent = el.textContent.replace('لكروم', 'لـ Edge'); });
  $('.steps span').textContent = 'دوس الزرار الأزرق في صفحة المتجر ووافق.';
}
// The timer in the corner is there when no other button is.
const dock = $('#dock'), near = new Set(['get1']), other = new IntersectionObserver(list => { list.forEach(e => (e.isIntersecting ? near.add(e.target.id) : near.delete(e.target.id))); dock.classList.toggle('on', !near.size); dock.inert = !!near.size; }, { rootMargin: '0px 0px -8% 0px' });
other.observe($('#get1')); other.observe($('#get'));

/* ---------- touching it ---------- */

// The first bubble asks for a tap. The answers send people down the page.
const TICKLE = ['هههه! انزل لتحت، وأنا هستوي.', 'إيدك عن الطماطم.', 'روح ذاكر!', 'لسه ماستويتش.', 'قلت لك انزل لتحت.'], first = $('#top .say');
first.textContent = 'دوس عليّا!'; first.classList.add('tap');
const tapped = () => {
  first.classList.remove('tap'); if (!T3) { say('top', TICKLE[poke++ % TICKLE.length]); return; }
  if (fly) return; const r = rooms[here]; T3.act(poke % 2 ? 'sly' : 'cheer'); hop(r.id, 0.4); say(r.id, story >= 1 ? 'استويت خلاص. يلا بينا!' : TICKLE[poke % TICKLE.length]); poke++; setTimeout(() => { if (rooms[here] === r && !fly) T3.act(...r.now); }, 1400);
};
$('button', tom).onclick = first.onclick = $('#top .spot').onclick = tapped;
addEventListener('pointermove', e => { if (!T3 || !at || e.pointerType === 'touch') return; const b = house.getBoundingClientRect(); T3.eyes(clamp((e.clientX - b.left - at.x) / 380, -1, 1), clamp((at.y + b.top - at.w * 0.36 - e.clientY) / 300, -1, 1)); }, { passive: true });
addEventListener('pointerdown', e => { if (!T3 || !at) return; const b = house.getBoundingClientRect(); T3.eyes(clamp((e.clientX - b.left - at.x) / 160, -1, 1), clamp((at.y + b.top - at.w * 0.36 - e.clientY) / 160, -1, 1)); }, { passive: true });

/* ---------- keeping it all going ---------- */

const demos = [[byId.session.el, session], [byId.block.el, sites], [byId.rest.el, rest], [byId.garden.el, garden]], seen = new Map();
const eye = new IntersectionObserver(l => l.forEach(e => seen.set(e.target, e.isIntersecting)), { rootMargin: '20% 0px' }); demos.forEach(([el]) => eye.observe(el));

const soon = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 700 }) : f => setTimeout(f, 60);
let width = 0, drawn = 0, drawnAt = 0, seenAt = -1, stale = true, posed = 0;
const STAND = { session: ['down', 'show'], garden: ['down', 'showR'] };
function layout() {
  for (const id in STAND) if (STAND[id].includes(byId[id].now[0])) act(id, beside(...STAND[id]));
  rooms.forEach(r => hug(r.bubble)); sizeTom(); demos.forEach(([, d]) => d.fit()); paintBasket(); $$('.room').forEach((r, i) => (i && !painted.has(r) ? soon(() => paintView(r)) : paintView(r))); stale = true;
  if (here >= 0 && T3 && !fly) { at = seat(rooms[here]); sharp(at.w); put(at); }
}
let later = 0; const again = () => { clearTimeout(later); later = setTimeout(layout, 120); };
addEventListener('resize', () => { stale = true; if (innerWidth !== width) { width = innerWidth; again(); } });
new ResizeObserver(() => { stale = true; posed = 0; }).observe(house); // a question that opens moves everything under it

function frame(now) {
  if (fly || T3?.busy || scrollY !== seenAt) requestAnimationFrame(frame); else setTimeout(requestAnimationFrame, 22, frame); // when all is calm, a slower beat saves the battery
  if (stale || scrollY !== seenAt || boost) { stale = false; seenAt = scrollY; scrolled(now); }
  travel(now);
  if (T3?.pose === 'hello' && !quiet.matches) T3.set({ rr: -0.35 + 0.34 * Math.sin(now / 125) * clamp(2 - now % 6000 / 1100) }); // it waves, then rests
  if (T3 && !fly && here >= 0 && now - posed > 90) { posed = now; const s = seat(rooms[here]); if (s.x !== at.x || s.y !== at.y || s.w !== at.w) { at = s; sharp(at.w); put(at); } }
  if (now - drawn > 38) { for (const [el, d] of demos) if (seen.get(el) && d.busy !== false) d.tick(now, (now - drawn) / 1000); drawn = now; } // pixels need no more than 25 pictures a second
  // It is drawn only when it is on the screen: 60 times a second when it moves, 25 when it just breathes.
  if (T3 && at && (now - drew > (fly || T3.busy ? 14 : 38) || paper.width !== drawnAt)) { const y = at.y - scrollY + house.offsetTop; if (y > -20 && y - at.w < innerHeight) { T3.draw(now / 1000); drawnAt = paper.width; drew = now; } }
}
// Without 3D a picture of it stands in every window.
function flat() { T3 = fly = null; root.classList.remove('alive'); const img = $('#top .spot img'); rooms.forEach(r => { r.stage.classList.add('here'); if (!$('img', r.spot)) r.spot.append(img.cloneNode()); }); }
if (T3) { root.classList.add('alive'); T3.still(quiet.matches); quiet.addEventListener('change', () => T3?.still(quiet.matches)); paper.addEventListener('webglcontextlost', flat); } else flat();
width = innerWidth;
layout(); demos.forEach(([, d]) => d.tick(performance.now(), 0));
document.fonts.ready.then(layout); addEventListener('load', layout);
requestAnimationFrame(frame);
