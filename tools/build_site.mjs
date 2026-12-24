// Gets the home page (docs/) ready after a change to the drawings: node tools/build_site.mjs
// The page is served from docs/ alone, so it needs its own copy of the extension's drawing code.
// If Playwright is there (as for the tests), it also makes the two pictures again:
// the tomato that shows before the live one is ready, and the preview that chat apps show for the link.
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
