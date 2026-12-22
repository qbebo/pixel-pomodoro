// A small picture for each kind of notification: the window, with what the note is about on the sill.
import { TOMATO, GOLDEN, UNRIPE, CUP, isCrown } from './sprites.js';
import { paintSky, basket, clock } from './scene.js';
import { BADGES } from './garden-art.js';

const SIZE = 32, FLOOR = 28;
const sprite = (g, px, x, y, k = 1) => { for (const p of px) { g.globalAlpha = p.a ?? 1; g.fillStyle = p.c; g.fillRect(x + p.x * k, y + p.y * k, k, k); } g.globalAlpha = 1; };
const KINDS = {
  done: ['day', g => basket(g, 2, FLOOR - 9, Array(7).fill(TOMATO))],
  goal: ['evening', g => sprite(g, GOLDEN.px, 4, FLOOR - 23)],
  clock: ['back', g => clock(g, 8, FLOOR - 19, 2)],
  tea: ['short', g => sprite(g, CUP.px, 5, FLOOR - 23)],
  // You left in the middle of a session: the tomato is only half ripe.
  away: ['day', g => { sprite(g, UNRIPE.px, 4, FLOOR - 23); sprite(g, TOMATO.px.filter(p => p.y > 14 && !isCrown(p)), 4, FLOOR - 23); }],
  sprout: ['morning', g => sprite(g, BADGES.t1.px, 1, FLOOR - 28, 2)]
};
const made = new Map();

export async function noteIcon(kind) {
  if (made.has(kind)) return made.get(kind);
  try {
    const [sky, paint] = KINDS[kind], c = new OffscreenCanvas(SIZE, SIZE), g = c.getContext('2d');
    paintSky(g, SIZE, FLOOR, sky);
    paint(g);
    for (const [color, y, h] of [['#80604A', FLOOR, 1], ['#5F4738', FLOOR + 1, 2], ['#33251D', FLOOR + 3, 1]]) { g.fillStyle = color; g.fillRect(0, y, SIZE, h); }
    for (const x of [0, SIZE - 1]) for (const y of [0, SIZE - 1]) g.clearRect(x, y, 1, 1);
    const big = new OffscreenCanvas(SIZE * 6, SIZE * 6), b = big.getContext('2d');
    b.imageSmoothingEnabled = false; b.drawImage(c, 0, 0, SIZE * 6, SIZE * 6);
    const bytes = new Uint8Array(await (await big.convertToBlob()).arrayBuffer());
    made.set(kind, 'data:image/png;base64,' + btoa(bytes.reduce((s, v) => s + String.fromCharCode(v), '')));
    return made.get(kind);
  } catch (e) { return 'icons/128.png'; } // the normal icon, so a note is never lost
}
