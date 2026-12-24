// Copied from src/garden-art.js by tools/build_site.mjs. Change it there, then run the tool.
// The garden picture and the badges.
import { paintSky, hills, leaf, enlarge } from './scene.js';

/* ---------- the bed: one plant for each day, one tomato for each session ---------- */

export const PLOT = 12;
const EDGE = 2, MOST = 10, SOIL = 7, GARDEN_ROWS = 42;
export const gardenCols = days => days * PLOT + 2 * EDGE;

// `days`: [{ n, golden, goal }], oldest first. `W`: how many squares wide; what is left over goes to both sides.
// Gives back the picture in its small size, so the butterfly can be drawn over it again and again.
export function drawGarden(cv, days, cell, W = gardenCols(days.length), when = 'day') {
  const H = GARDEN_ROWS, floor = H - SOIL, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
  const bar = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  paintSky(g, W, floor, when);
  hills(g, W, floor, when);
  // A low fence behind the plants.
  for (let x = 1; x < W; x += 6) { bar('#6E5644', x, floor - 7, 2, 7); bar('#8C7059', x, floor - 7, 1, 7); }
  bar('#7B614D', 0, floor - 5, W, 1); bar('#7B614D', 0, floor - 2, W, 1);
  bar('#4A3024', 0, floor, W, SOIL); bar('#6B4733', 0, floor, W, 1);
  for (let x = 0; x < W; x++) if ((x * 7) % 5 < 2) { bar('#3B261C', x, floor + 2 + (x * 3) % 4, 1, 1); }
  days.forEach((d, i) => plant(g, Math.floor((W - days.length * PLOT) / 2) + i * PLOT, floor, d));
  for (const [x, y] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) g.clearRect(x, y, 1, 1);
  enlarge(cv, c, cell);
  return c;
}

// The butterfly that comes on a day you reach your goal. It flies over the garden and rests on today's plant.
const WINGS = { open: ['yo.oy', 'yobof', '.fbf.', '..b..'], shut: ['..y..', '..bo.', '..bf.', '..b..'] };
const WING_C = { y: '#FFE08A', o: '#FFB23E', f: '#F2804A', b: '#3B2A22' };
export function flutter(cv, base, cell, at, plantX, plantTop) {
  const c = Object.assign(document.createElement('canvas'), { width: base.width, height: base.height }), g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  // 12 seconds in the air, 5 on the plant. `at` 0 is resting.
  const t = (at / 1000) % 17, air = t < 5 ? 0 : Math.min(1, (t - 5) / 2, (17 - t) / 2), s = (t - 5) * 0.52;
  const x = plantX - 2 + air * ((base.width * 0.42) * Math.sin(s * 2) * (plantX > base.width / 2 ? -1 : 1) - (plantX - base.width / 2) * 0.5 * Math.sin(s)), y = plantTop - 3 + air * (6 + 4 * Math.sin(s * 5) - plantTop + 3);
  const flap = air ? Math.floor(at / 130) % 2 : Math.floor(at / 900) % 2 && at;
  (flap ? WINGS.shut : WINGS.open).forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = WING_C[ch]; g.fillRect(Math.round(Math.min(base.width - 6, Math.max(1, x))) + i, Math.round(Math.max(1, y)) + j, 1, 1); } }));
  enlarge(cv, c, cell);
}
// The top of a plant, in squares from the top of the picture.
export const plantTop = n => GARDEN_ROWS - SOIL - (n ? 7 + Math.ceil(Math.min(n, MOST) / 2) * 5 : 4);

function plant(g, x, floor, { n, golden, goal }) {
  const bar = (color, a, b, w, h) => { g.fillStyle = color; g.fillRect(a, b, w, h); }, mid = x + 6;
  bar('#7E563E', x + 3, floor - 1, 7, 1);
  if (!n) { bar('#5FAE5C', mid, floor - 3, 1, 2); bar('#5FAE5C', mid - 1, floor - 4, 1, 1); bar('#5FAE5C', mid + 1, floor - 4, 1, 1); return; }
  const shown = Math.min(n, MOST), pairs = Math.ceil(shown / 2), tall = 5 + pairs * 5;
  bar('#A58562', mid + 1, floor - tall - 1, 1, tall);
  bar('#3F7D43', mid, floor - tall, 1, tall - 1);
  leaf(g, mid - 5, floor - tall - 2, true); leaf(g, mid + 1, floor - tall - 2, false);
  // The one that reached the goal is golden, even when the plant is too small to show them all.
  const gold = golden ? Math.min(goal || shown, shown) - 1 : -1;
  for (let i = 0; i < shown; i++) fruit(g, i % 2 ? mid + 2 : mid - 4, floor - 6 - 5 * Math.floor(i / 2) - (i % 2 ? 1 : 0), i === gold);
}

// A tomato of 4 by 4 squares.
function fruit(g, x, y, gold) {
  const [a, b, c] = gold ? ['#FFC53D', '#DFA226', '#FFF3B8'] : ['#F24B3D', '#B92D28', '#FFB4A4'];
  const bar = (color, i, j, w, h) => { g.fillStyle = color; g.fillRect(x + i, y + j, w, h); };
  bar('#2C7A3B', 1, 0, 2, 1); bar(a, 0, 1, 4, 2); bar(b, 3, 1, 1, 2); bar(b, 0, 3, 4, 1); bar(c, 0, 1, 1, 1);
}

/* ---------- badges: a picture for each ---------- */

const C = {
  r: '#F24B3D', R: '#B92D28', p: '#FFB4A4', g: '#5FAE5C', G: '#2C7A3B', w: '#C48A55', W: '#8A5A36', k: '#4A3024', o: '#D4825A', O: '#9A5236',
  y: '#FFC53D', Y: '#C98A1B', l: '#FFF3B8', f: '#FF7A3C', F: '#E23D2C', s: '#B9C7CC', S: '#75868E', b: '#8FC4D6', B: '#4E8AA0', c: '#F1E8DD'
};
const ART = {
  // a sprout, a bowl, a plant, a crate, a greenhouse, a full cart
  t1: ['................', '................', '................', '....ggg.........', '...gGggg..ggg...', '...ggGGg.ggGgg..', '....gggGgGGgg...', '........GGg.....', '.......G........', '.......G........', '.......G........', '.....kkkkkk.....', '....kWkkkWkk....', '...kkkkWkkkkk...', '................', '................'],
  t10: ['................', '................', '.......GG.......', '......prrr......', '......rrrR......', '...GG..rR.GG....', '..prrr.GGprrr...', '..rrrRprrrrrR...', '..rrrRrrrRrrR...', '.cccccccccccccc.', '.scccccccccccS..', '..scccccccccS...', '...scccccccS....', '....SSSSSSS.....', '................', '................'],
  t50: ['.......g........', '.....gGGGg......', '...prr.G.gg.....', '...rrR.Gprr.....', '..gggG.GrrR.....', '...prrGGGggg....', '...rrR.Gprr.....', '....ggGGrrR.....', '.......G........', '...oooooooooo...', '...OOOOOOOOOO...', '....oooooooO....', '....oooooooO....', '....oooooooO....', '.....OOOOOO.....', '................'],
  t100: ['................', '................', '....GG...GG.....', '...prrr.prrr.GG.', '.GGrrrRGrrrRprr.', 'prrrrRprrrRrrrR.', 'rrrRrrrrRrrrrRR.', 'wwwwwwwwwwwwwwww', 'wWWWWWWWWWWWWWWw', 'wwwwwwwwwwwwwwww', 'wkkkkkkkkkkkkkkw', 'wwwwwwwwwwwwwwww', 'wWWWWWWWWWWWWWWw', 'wwwwwwwwwwwwwwww', '................', '................'],
  t250: ['................', '.......cc.......', '.....ccbbcc.....', '...ccbbccbbcc...', '.ccbbbbccbbbbcc.', 'cbbbbbbccbbbbbbc', 'cccccccccccccccc', 'cbbgbbbccbbbgbbc', 'cbgGgbbccbbgGgbc', 'cbrGbrbccbrbGrbc', 'cbbGrbbccbbrGbbc', 'cbrGbbbccbbbGrbc', 'cooooobccboooooc', 'cOOOOObccbOOOOOc', 'cccccccccccccccc', '................'],
  t500: ['................', '......GG........', '.....prrr.GG....', '..GG.rrrRprrr...', '.prrrGGrRrrrR...', '.rrrprrrrGGrR...', 'rrrRrrrRprrrrR..', 'rrrrrrRrrrrRrrR.', 'BBBBBBBBBBBBBBBW', '.BbbbbbbbbbbBB.W', '..BbbbbbbbbB..WW', '...BBBBBBBB..W..', '....SSS....W....', '...SsssS..W.....', '...SsssS.W......', '....SSS.........'],
  // a match, a candle, a campfire, the sun
  s3: ['................', '.......F........', '......Ff........', '......fyF.......', '.....FyyfF......', '.....FylyF......', '.....FyllF......', '......FyF.......', '.......R........', '.......w........', '.......wW.......', '.......wW.......', '.......wW.......', '.......wW.......', '.......wW.......', '................'],
  s7: ['.......F........', '......FfF.......', '......fyf.......', '.....Fylyf......', '......fyf.......', '.......k........', '.....cccccc.....', '.....clcccs.....', '.....clcccs.....', '.....clcccs.....', '.....clcccs.....', '.....clcccs.....', '...YYYYYYYYYY...', '...yyyyyyyyyY.YY', '....YYYYYYYYYY.Y', '................'],
  s14: ['.......F........', '.......fF.......', '...F..Fff..F....', '....FFfyfF.F....', '...FffyyffFF....', '..FffyyyyffF....', '..FfyylyyyfF....', '..FfyllllyfF....', '..FfyllllyfF....', '...FfylllyF.....', '..W.FfyyfF..W...', '.wwWWWffWWWWww..', '..kWWwwwwWWWk...', '.wwWWWWWWWWWww..', '.kkk.......kkk..', '................'],
  s30: ['.......y........', '..y....y....y...', '...y.......y....', '.....fyyyf......', '....fyyyyyf.....', '...fyllyyyyf....', '...yllyyyyyy....', 'yy.yllyyyyyy.yy.', '...yyyyyyyyy....', '...fyyyyyyyf....', '....fyyyyyf.....', '.....fyyyf......', '...y.......y....', '..y....y....y...', '.......y........', '................'],
  // a gold medal, a crown
  g1: ['..BBB.....bbb...', '...BBB...bbb....', '....BBB.bbb.....', '.....BBbbb......', '......Bbb.......', '.....YYYYY......', '....YyyyyyY.....', '...YyylyyyyY....', '...YylyyyyyY....', '...YyyyyyyyY....', '...YyyyyyyyY....', '...YyyyyyyyY....', '....YyyyyyY.....', '.....YYYYY......', '................', '................'],
  g10: ['................', '................', '.y.....yy.....y.', 'yly...yllY...ylY', '.y.....yY.....Y.', '.yy...yyyY...yY.', '.yly..ylyY..ylY.', '.yyyyyylyyYyyyY.', '.ylyyyylyyyyyyY.', '.ylyyyyyyyyyyyY.', '.YYYYYYYYYYYYYY.', '.yrryybbyyggyyY.', '.yRryyBbyyGgyyY.', '.YYYYYYYYYYYYYY.', '................', '................']
};
// The same shape as the other sprites, so `drawSprite` can draw it, also as a dim outline.
export const BADGES = Object.fromEntries(Object.entries(ART).map(([id, rows]) => [id, {
  w: 16, h: 16, px: rows.flatMap((row, y) => [...row].map((ch, x) => ch === '.' ? null : { x, y, c: C[ch], edge: true })).filter(Boolean)
}]));
