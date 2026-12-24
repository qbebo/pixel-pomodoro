// Gets the home page (docs/) ready after a change to the drawings: node tools/build_site.mjs
// The page is served from docs/ alone, so it needs its own copy of the extension's drawing code.
// If Playwright is there (as for the tests), it also draws the Arabic headings of index.html again (after a change to
// their words, in .sr) and makes the two pictures: the tomato that shows before the live one is ready, and the preview
// that chat apps show for the link.
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = path.join(ROOT, 'docs', 'site');
// The page also uses these small pieces of the scene on their own.
const MORE = { 'scene.js': '\nexport { skyOf, sun, bite, cloud };\n' };

export function copies() {
  return ['scene.js', 'sprites.js', 'garden-art.js'].map(f => [path.join(SITE, 'art', f),
    `// Copied from src/${f} by tools/build_site.mjs. Change it there, then run the tool.\n` + fs.readFileSync(path.join(ROOT, 'src', f), 'utf8').replace(/\r\n/g, '\n') + (MORE[f] || '')]);
}

async function pictures(chromium) {
  const TYPE = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', png: 'image/png', webp: 'image/webp' };
  const srv = http.createServer((q, r) => {
    let f = path.join(ROOT, 'docs', decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (f.endsWith(path.sep)) f = path.join(f, 'index.html');
    if (!f.startsWith(path.join(ROOT, 'docs')) || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return; }
    r.setHeader('content-type', TYPE[f.split('.').pop()] || 'application/octet-stream'); r.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await page.goto(`http://127.0.0.1:${srv.address().port}/`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
  // The headings, word by word. The browser joins the letters, and every square of the font becomes 20 by 20 units.
  const file = path.join(ROOT, 'docs', 'index.html'); let html = fs.readFileSync(file, 'utf8');
  const parts = /(<span class="sr">)(.*?)(<\/span><span class="ink" aria-hidden="true">)(.*?)(<\/span><\/)/g, drawn = {};
  for (const [, , words] of html.matchAll(parts)) for (const w of words.split(/ |<br>/).filter(Boolean)) drawn[w] = '';
  await page.evaluate(async () => { for (const f of ['ar', 'la']) document.fonts.add(await new FontFace('Ink', `url(site/fonts/handjet-${f}.woff2)`, { weight: '100 900', unicodeRange: f === 'ar' ? 'U+0600-06FF' : 'U+0020-00FF' }).load()); });
  for (const w in drawn) drawn[w] = await page.evaluate(w => {
    const X = 30, Y = 200, W = 2000, H = 300, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d', { willReadFrequently: true });
    g.font = '800 170px Ink'; g.direction = 'rtl'; g.textAlign = 'left'; const wide = Math.round(g.measureText(w).width); g.fillText(w, X, Y);
    const px = g.getImageData(0, 0, W, H).data, bit = new Uint8Array(W * H).map((_, i) => px[i * 4 + 3] > 127), part = new Int32Array(W * H), dot = [false];
    // Every piece that holds together gets a number. The small ones are the dots of the letters, one or two in a row.
    for (let i = 0; i < W * H; i++) if (bit[i] && !part[i]) {
      const id = dot.length, todo = [i]; let x0 = W, x1 = 0, y0 = H, y1 = 0; part[i] = id;
      while (todo.length) { const k = todo.pop(), x = k % W, y = (k - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const n of [k - 1, k + 1, k - W, k + W]) if (bit[n] && !part[n]) { part[n] = id; todo.push(n); } }
      dot.push(x1 - x0 < 45 && y1 - y0 < 25);
    }
    // The font leaves a thin crack between two joined letters: close it. Dots get a little smaller, so they stay apart from their letter.
    const out = bit.slice(), letter = k => part[k] && !dot[part[k]];
    for (let k = 3 * W; k < W * (H - 3); k++) {
      if (!bit[k] && letter(k - 1)) { let n = 1; while (n < 4 && !bit[k + n]) n++; if (n < 4 && letter(k + n)) out.fill(1, k, k + n); }
      if (dot[part[k]] && !(bit[k - 2] && bit[k + 2] && bit[k - 3 * W] && bit[k + 3 * W])) out[k] = 0;
    }
    const on = (x, y) => out[y * W + x], open = new Map(); let d = '';
    // Runs that are the same on the next row grow into one block. The line starts 145 units above the letters' feet.
    for (let y = 0; y < H; y++) {
      const row = new Set(); for (let x = 0; x < W - 1; x++) if (on(x, y)) { let n = 1; while (on(x + n, y)) n++; row.add(x + ',' + n); x += n; }
      for (const [k, y0] of open) if (!row.has(k)) { const [x, n] = k.split(',').map(Number); d += `M${x - X} ${y0 - Y + 145}h${n}v${y - y0}h-${n}z`; open.delete(k); }
      for (const k of row) if (!open.has(k)) open.set(k, y);
    }
    return `<svg viewBox="0 0 ${wide} 180" style="width:${+(wide / 170).toFixed(4)}em"><path d="${d}"/></svg>`;
  }, w.replace('&nbsp;', '\u00a0'));
  html = html.replace(parts, (_, a, words, b, old, c) => a + words + b + words.split(/( |<br>)/).map(w => drawn[w] ?? w).join('') + c);
  fs.writeFileSync(file, html); await page.reload(); await page.waitForTimeout(400);
  // The same tomato as on the page, standing still, drawn at any size and as ripe as we like.
  const tomato = (w, h, ripe, keep) => page.evaluate(async ([w, h, ripe, keep]) => {
    const { makeTomato } = await import('/site/tomato.js'), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = makeTomato(c);
    t.still(true); t.act('hello'); t.ripe(ripe); t.draw(0.01); t.draw(0.02);
    if (!keep) return c.toDataURL('image/webp', 0.86);
    const img = new Image(); img.src = c.toDataURL(); await img.decode(); const at = document.querySelector('#top .spot'); at.replaceChildren(img); img.style.cssText = 'visibility:visible;top:3%'; document.querySelector('#tom').remove();
  }, [w, h, ripe, keep]);
  fs.writeFileSync(path.join(SITE, 'tomato.webp'), Buffer.from((await tomato(800, 600, 0, false)).split(',')[1], 'base64'));
  // The preview is the top of the page without the parts you can press.
  await page.addStyleTag({ content: '#get1,#dock,#top .say{display:none!important}.hero{min-height:630px!important}.hero .in{padding-top:44px!important}.brand{margin-bottom:64px!important}h1{font-size:102px!important}.lead{font-size:29px!important;color:#FFF6E9!important}.hero .stage{--tom:600px!important;padding:0!important}' });
  await page.setViewportSize({ width: 1201, height: 630 }); await page.waitForTimeout(500); await page.setViewportSize({ width: 1200, height: 630 }); await page.waitForTimeout(500);
  await tomato(1200, 900, 0.62, true); await page.screenshot({ path: path.join(SITE, 'preview.png') });
  await browser.close(); srv.close();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(path.join(SITE, 'art'), { recursive: true });
  for (const [to, text] of copies()) fs.writeFileSync(to, text);
  fs.copyFileSync(path.join(ROOT, 'icons', '128.png'), path.join(SITE, 'icon.png'));
  console.log('drawing code copied');
  let pw = null; try { pw = createRequire(import.meta.url)('playwright'); } catch { console.log('no Playwright, so the two pictures stay as they are'); }
  if (pw) { await pictures(pw.chromium); console.log('pictures made: docs/site/tomato.webp and docs/site/preview.png'); }
}
