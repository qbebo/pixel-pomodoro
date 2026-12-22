// Makes the store images again from the extension itself, in English and Arabic: node tools/store_images.mjs
// Needs what the tests need (Playwright and openssl). Look at every picture before you upload it.
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { launch, wait, ROOT } from '../tests/lib.mjs';
import { todayKey, weekStart } from '../src/core.js';

const OUT = path.join(ROOT, 'store', 'images'), ONLY = process.argv[2]; // a part of a name makes only those

const WORDS = {
  en: {
    task: 'Biology, chapter 4', until: '10:40 AM', evening: '6:20 PM', phone: ["Break's over. Come back!", 'One more tomato. Just one.'], day: 'Saturday',
    s1: ['A tomato that ripens while you focus', 'Short sessions, real breaks, and a tomato that ripens pixel by pixel.'],
    s2: ['Distracting sites stay closed', 'Facebook, Instagram, TikTok and more close while you focus, and open again on your break.'],
    s3: ['Breaks with a friend', 'Your tomato talks to you and shows you what to do: stretch, drink water, take a walk.'],
    s4: ['A garden that grows with you', 'A plant for each day, a tomato for each session. Reach your goal for a golden one.'],
    s5: ['Drifted off? It calls you back', 'A come-back screen, a chime that gets louder, and an alert on your phone if you want one.'],
    name: 'Pixel Pomodoro', small: 'Focus. Rest. Grow.', wide: 'A focus timer with a tomato that ripens as you work and keeps you company on breaks.'
  },
  ar: {
    task: 'أحياء، الفصل الرابع', until: '10:40 ص', evening: '6:20 م', phone: ['انتهت الاستراحة. عُد الآن!', 'طماطمة واحدة أخرى فقط. واحدة.'], day: 'السبت',
    s1: ['طماطمة تنضج وأنت تركّز', 'جلسات قصيرة، واستراحات حقيقية، وطماطمة تنضج بيكسلًا بعد بيكسل.'],
    s2: ['المواقع المشتّتة تبقى مغلقة', 'فيسبوك وإنستجرام وتيك توك وغيرها تُغلق وقت التركيز، وتُفتح في الاستراحة.'],
    s3: ['استراحة مع صديق', 'طماطمتك تكلّمك وتريك ماذا تفعل: تمدّد، أو اشرب الماء، أو تمشَّ قليلًا.'],
    s4: ['حديقة تكبر معك', 'نبتة لكل يوم، وطماطمة لكل جلسة. حقّق هدفك لتربح الطماطمة الذهبية.'],
    s5: ['غفوت في الاستراحة؟ سيناديك', 'شاشة عودة، ونغمة يعلو صوتها، وتنبيه على هاتفك إن أردت.'],
    name: 'بيكسل بومودورو', small: 'ركّز. استرح. ازرع.', wide: 'مؤقت تركيز فيه طماطمة تنضج كلما عملت، وتؤنسك في الاستراحة.'
  }
};

// A few golden days in a row, and a history that looks like a person's.
const stats = {};
for (let i = 0; i < 180; i++) {
  const d = new Date(); d.setDate(d.getDate() - i);
  const n = i === 0 ? 5 : i <= 5 ? 8 + (i * 2) % 3 : (i * 7) % 11;
  if (n) stats[todayKey(d)] = { n, ms: n * 25 * 60000, ...(n >= 8 ? { golden: true, goal: 8 } : {}) };
}

// The pages are put together on a small local server, where the drawing code can be opened up for the backgrounds.
const inside = 'tomato, arms, cup, sun, vine, ripening, skyOf, SKIES';
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (q.url === '/') { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/ui.css"><body></body>'); return; }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return; }
  r.setHeader('content-type', f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'image/png');
  r.end(f.endsWith('scene.js') ? fs.readFileSync(f, 'utf8') + `\nexport { ${inside} };` : fs.readFileSync(f));
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));

const CSS = `
*{box-sizing:border-box}html,body{margin:0;padding:0;height:auto;min-height:0;overflow:hidden;background:#000}
.pic{position:relative;overflow:hidden;color:#FFF6E9;font-family:var(--display)}
.pic>canvas.bg{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}
.pic h1{margin:0;font-weight:700;letter-spacing:-.02em;line-height:1.1;text-wrap:balance}
.pic p{margin:0;font-weight:500;line-height:1.45;text-wrap:balance;color:#F3E9DC}
[dir=rtl] .pic,[dir=rtl] .pic h1{font-family:var(--arabic);letter-spacing:0}[dir=rtl] .pic h1{line-height:1.3}
.side{position:absolute;inset-inline-start:76px;top:104px;width:500px}
.side h1{font-size:58px}.side p{font-size:23px;margin-top:22px}
.top{position:absolute;inset-inline:120px;top:50px;text-align:center}
.top h1{font-size:50px}.top p{font-size:21px;margin-top:12px}
.app{position:absolute;border-radius:20px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,236,220,.16),0 34px 70px -18px rgba(0,0,0,.75)}
.app img{display:block;width:100%}
.win{position:absolute;left:50%;transform:translateX(-50%);bottom:40px;border-radius:14px 14px 0 0;overflow:hidden;background:#1D1512;box-shadow:0 0 0 1px rgba(255,236,220,.16),0 30px 70px -16px rgba(0,0,0,.75)}
.bar{display:flex;align-items:center;gap:7px;height:34px;padding:0 14px;direction:ltr}
.bar i{width:10px;height:10px;border-radius:50%;background:#4A3B35}
.bar span{margin-inline-start:12px;padding:4px 14px;border-radius:8px;background:#0F0A09;color:#BBAEA3;font:500 12.5px "Segoe UI",sans-serif;min-width:270px}
.win img{display:block}
.phone{position:absolute;bottom:40px;width:226px;height:430px;border-radius:34px 34px 0 0;background:linear-gradient(#2B2540,#171326);border:7px solid #0C0A0F;border-bottom:0;box-shadow:0 30px 60px -16px rgba(0,0,0,.8);padding:44px 12px;text-align:center}
.phone b.t{display:block;font:300 54px/1 "Segoe UI",sans-serif;margin:4px 0 26px}.phone small{font-size:14px;color:#D9D0E4}
.note{display:flex;gap:10px;text-align:start;padding:12px;border-radius:16px;background:rgba(255,255,255,.13);font-size:13.5px;line-height:1.35}
.note img{width:32px;height:32px;flex:none;border-radius:8px}.note b{display:block}.note span span{color:#DDD5E6}.note em{font-style:normal;font-size:11.5px;color:#B9AFC9;display:block}
.brand{position:absolute;inset-inline-start:var(--x);top:var(--y);width:var(--w)}
`;

// The browser with the extension sends every address to the test server, so the pictures get a browser of their own.
const studio = await createRequire(import.meta.url)('playwright').chromium.launch({ channel: 'chromium', headless: true });
const x = await launch({ stats }); await x.set({ seen: { parts: 1, ...Object.fromEntries([0, 1, 6].map(d => ['recap' + todayKey(weekStart(new Date(), d)), 1])) } }); // no notes in the pictures
const url = b => 'data:image/png;base64,' + b.toString('base64');
// A page of the extension at twice the size, so it stays sharp when it is made larger.
async function grab(p, w, h) {
  await p.setViewportSize({ width: w, height: h });
  const c = await x.ctx.newCDPSession(p);
  await c.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: false });
  await p.bringToFront(); await wait(500);
  const b = await p.screenshot({ scale: 'device' }); await c.detach();
  return url(b);
}
const hour = (p, h) => p.evaluate(h => { globalThis.__ppHour = h; document.dispatchEvent(new Event('visibilitychange')); }, h);

for (const L of ['en', 'ar']) {
  const T = WORDS[L];
  await x.setS({ lang: L, look: 'classic', strict: false, wait: false }); await x.set({ stats });
  // The clock in the pictures follows the picture, not the hour the script runs at.
  const at = (p, time = T.until) => p.evaluate(v => { const l = document.getElementById('label'); l.textContent = l.textContent.replace(/\d+:\d+\s\S+$/, v); }, time);
  const pop = await x.app('timer', true), shots = {};
  await x.run('focus', { gone: 14.6, cycle: 2, task: T.task }); await wait(400); await at(pop); shots.focus = await grab(pop, 380, 600);
  const say = async (idea, gone) => { await x.run('short', { mins: 5, gone, idea, cycle: 3 }); await wait(500); await at(pop, T.evening); return grab(pop, 380, 600); };
  await hour(pop, 18); shots.stretch = await say(0, 1 + 2.4 / 60); shots.water = await say(2, 1 + 2.2 / 60);
  await x.run('focus', { gone: 14.6, cycle: 2 });
  const b = await x.visit('https://www.instagram.com/'); await hour(b, 23);
  await b.evaluate(ar => { document.getElementById('q').textContent = ar ? 'فتحت هذه الصفحة بحكم العادة. أغلقها بقرارك.' : 'You opened this tab out of habit. Close it on purpose.'; document.getElementById('a').hidden = true; }, L === 'ar');
  shots.block = await grab(b, 1180, 590); await b.close();
  const g = await x.app('garden'); await g.setViewportSize({ width: 1100, height: 620 }); await wait(300);
  await g.click('#beds button:nth-last-child(3)'); await g.mouse.move(0, 0); shots.garden = await grab(g, 1100, 550);
  await x.set({ wake: { since: Date.now() - 191000, n: 1, pushes: 1, quiet: true, last: Date.now() }, state: { phase: 'focus', status: 'idle', endAt: 0, remaining: 0, duration: 0, cycle: 3, task: '' } });
  await g.evaluate(() => { location.hash = 'back'; }); await wait(400); shots.back = await grab(g, 1100, 560); await g.close(); await pop.close();
  await x.bg(() => chrome.storage.local.remove('wake'));

  const app = (img, w, side, bottom, more = '') => `<div class="app" style="width:${w}px;inset-inline-end:${side}px;bottom:${bottom}px;${more}"><img src="${img}"></div>`;
  const win = (img, w, name, dx = 0) => `<div class="win" style="width:${w}px;margin-left:${dx}px"><div class="bar"><i></i><i></i><i></i><span>${name}</span></div><img style="width:${w}px" src="${img}"></div>`;
  const side = k => `<div class="side"><h1>${T[k][0]}</h1><p>${T[k][1]}</p></div>`, top = k => `<div class="top"><h1>${T[k][0]}</h1><p>${T[k][1]}</p></div>`;
  const rtl = L === 'ar', brand = (x, y, w, h, p, text) => `<div class="brand" style="--x:${x}px;--y:${y}px;--w:${w}px"><h1 style="font-size:${h}px">${T.name}</h1><p style="font-size:${p}px;margin-top:${Math.round(p * 0.55)}px">${text}</p></div>`;
  const PICS = [
    [`screenshot-1-${L}`, 1280, 800, 'day', side('s1') + app(shots.focus, 440, 90, 40), { hero: 9, basket: 41, side: true }],
    [`screenshot-2-${L}`, 1280, 800, 'night', top('s2') + win(shots.block, 1040, 'instagram.com')],
    [`screenshot-3-${L}`, 1280, 800, 'evening', side('s3') + app(shots.water, 330, 56, 150) + app(shots.stretch, 400, 280, 40), { hero: 7, cup: 33, side: true }],
    [`screenshot-4-${L}`, 1280, 800, 'short', top('s4') + win(shots.garden, 1040, 'Pixel Pomodoro')],
    [`screenshot-5-${L}`, 1280, 800, 'back', top('s5') + win(shots.back, 930, 'Pixel Pomodoro', rtl ? 130 : -130) + `<div class="phone" style="inset-inline-end:52px"><small>${T.day}</small><b class="t">4:12</b><div class="note"><img src="/icons/128.png"><span><em>ntfy</em><b>${T.phone[0]}</b><span>${T.phone[1]}</span></span></div></div>`],
    [`promo-small-440x280-${L}`, 440, 280, 'evening', brand(rtl ? 26 : 226, 44, 196, rtl ? 36 : 38, 17, T.small), { hero: 3, cell: 5, nosun: true }],
    [`promo-marquee-1400x560-${L}`, 1400, 560, 'evening', brand(rtl ? 90 : 690, 118, 610, rtl ? 72 : 78, 27, T.wide), { hero: 6, cell: 10, basket: 36 }]
  ];
  for (const [name, w, h, sky, html, extra] of PICS) {
    if (ONLY && !name.includes(ONLY)) continue;
    const p = await studio.newPage({ viewport: { width: w, height: h } });
    await p.goto(`http://127.0.0.1:${srv.address().port}/`);
    await p.evaluate(async ({ css, html, w, h, sky, rtl, extra }) => {
      document.documentElement.dir = rtl ? 'rtl' : 'ltr';
      document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
      document.body.innerHTML = `<div class="pic" style="width:${w}px;height:${h}px"><canvas class="bg"></canvas>${html}</div>`;
      const s = await import('/src/scene.js'), { LOOK_ART } = await import('/src/sprites.js'), cell = extra.cell || 8, W = Math.ceil(w / cell), H = Math.ceil(h / cell);
      const c = document.querySelector('.bg'); c.width = W; c.height = H;
      const g = c.getContext('2d'), floor = H - 5, look = s.skyOf(sky);
      s.SKIES.night.stars = false; // a star behind the words looks like a dot of an Arabic letter
      s.paintSky(g, W, Math.round(floor * 1.4), sky);
      if (sky === 'night') for (const [a, b] of [[3, 5], [9, 12], [5, 21], [12, 3], [1, 33], [6, 45]]) for (const v of [a, W - 1 - a]) { g.globalAlpha = b % 2 ? 0.85 : 0.5; g.fillStyle = '#F4EBD0'; g.fillRect(v, b, 1, 1); }
      g.globalAlpha = 1;
      const own = extra.hero !== undefined && !extra.side; // the promo tiles: the tomato is the picture
      if (!extra.nosun) s.sun(g, look, own ? extra.hero + 34 : rtl ? 14 : W - 14, own ? floor - 13 : 34, own ? 8 : 9);
      s.hills(g, W, floor, sky);
      for (const [color, y, n] of [['#80604A', 0, 1], ['#5F4738', 1, 3], ['#33251D', 4, 1]]) { g.fillStyle = color; g.fillRect(0, floor + y, W, n); }
      if (extra.hero !== undefined) {
        // On the pictures with an app window it stands under the words, on the side where they are.
        const from = (v, w) => extra.side && rtl ? W - v - w : v, oy = floor - 22, ox = from(extra.hero, 24);
        s.arms(g, ox, oy, 0.95, 1.5); s.tomato(g, LOOK_ART.classic, oy, 1, 'happy', { x: ox, lean: 1.5 });
        if (extra.basket !== undefined) s.basket(g, from(extra.basket, 28), floor - s.BASKET_H, Array(8).fill(LOOK_ART.classic));
        if (extra.cup !== undefined) { g.save(); g.translate(from(extra.cup, 24) - 32, 0); s.cup(g, oy, 6, 0.6, 0.8); g.restore(); }
      }
      await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode()));
    }, { css: CSS, html, w, h, sky, rtl, extra: extra || {} });
    await wait(150);
    await p.screenshot({ path: path.join(OUT, name + '.png'), clip: { x: 0, y: 0, width: w, height: h } });
    await p.close(); console.log(name);
  }
}
console.log('errors', x.errors); srv.close(); await studio.close(); await x.close();
