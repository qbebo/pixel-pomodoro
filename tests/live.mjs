// Tries the blocking on the real YouTube, Instagram and Facebook, in a browser you already have.
// It opens its own window with an empty temporary profile, so your own profile, sign-ins and history are not
// touched, and it signs in nowhere. Needs only Node 22 or newer:
//   node tests/live.mjs "C:\Program Files\BraveSoftware\Brave-Browser\Application\brave.exe"
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..');
const exe = process.argv[2], extra = process.argv.slice(3);
if (!exe || !fs.existsSync(exe)) { console.log('Give the path of a Chromium browser (Brave, Edge or Chrome).'); process.exit(2); }
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-live-')), shots = path.join(dir, 'shots');
fs.mkdirSync(shots);
const wait = ms => new Promise(r => setTimeout(r, ms));

// The browser is driven through a private pipe, so no debugging port is opened on the computer.
const br = spawn(exe, ['--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--user-data-dir=' + path.join(dir, 'profile'),
  '--no-first-run', '--no-default-browser-check', '--mute-audio', '--window-size=1200,850', ...extra, 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
let n = 0, buf = Buffer.alloc(0);
const waiting = new Map();
br.stdio[4].on('data', d => {
  buf = Buffer.concat([buf, d]);
  for (let i; (i = buf.indexOf(0)) >= 0; buf = buf.subarray(i + 1)) {
    const m = JSON.parse(buf.subarray(0, i).toString()), w = waiting.get(m.id);
    if (w) { waiting.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); }
  }
});
br.on('exit', code => { if (!done) { console.log('FAIL  the browser closed by itself (' + code + ')'); process.exit(1); } });
let done = false;
const cdp = (method, params = {}, sessionId) => new Promise((ok, no) => {
  const id = ++n; waiting.set(id, [ok, no]);
  setTimeout(() => { if (waiting.delete(id)) no(new Error(method + ' timed out')); }, 40000).unref();
  br.stdio[3].write(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }) + '\0');
});

async function tab(url) {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const p = {
    // Pages move while we ask, so a lost page is asked again.
    async run(code, tries = 4) {
      for (;;) {
        try {
          const r = await cdp('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true, userGesture: true }, sessionId);
          if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
          return r.result.value;
        } catch (e) { if (!--tries) throw e; await wait(700); }
      }
    },
    url: async () => (await cdp('Target.getTargetInfo', { targetId })).targetInfo.url,
    async go(u, ms = 5000) { await cdp('Page.navigate', { url: u }, sessionId).catch(() => {}); await wait(ms); return p.url(); },
    // Waits until the test passes or the time is up.
    async until(test, ms = 15000) { for (const end = Date.now() + ms; Date.now() < end; await wait(300)) { const v = await test().catch(() => null); if (v) return v; } return null; },
    async shot(name) { await cdp('Target.activateTarget', { targetId }); const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 70 }, sessionId).catch(() => null); if (r) fs.writeFileSync(path.join(shots, name + '.jpg'), Buffer.from(r.data, 'base64')); },
    close: () => cdp('Target.closeTarget', { targetId })
  };
  if (url) await p.go(url, 1500);
  return p;
}

let bad = 0;
const log = (mark, name, more) => console.log(mark.padEnd(5) + name + (more ? '  -> ' + more : ''));
const check = (name, ok, more) => { if (!ok) bad++; log(ok ? 'ok' : 'FAIL', name, more); };
const skip = (name, why) => log('skip', name, why);
const isBlock = u => u.includes('/blocked.html');
const step = async (name, fn) => { console.log('\n' + name); try { await fn(); } catch (e) { check(name + ' ran to the end', false, e.message); } };

try {
  const { product } = await cdp('Browser.getVersion');
  const { id } = await cdp('Extensions.loadUnpacked', { path: ROOT });
  console.log(product + ', extension ' + JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'))).version);
  await wait(2000);
  const app = await tab(`chrome-extension://${id}/app.html?full=1#timer`);
  const setS = async patch => { await app.run(`chrome.storage.local.get('settings').then(r => chrome.storage.local.set({ settings: { ...r.settings, ...${JSON.stringify(patch)} } }))`); await wait(500); };
  const getS = () => app.run(`chrome.storage.local.get('settings').then(r => r.settings)`);
  const focus = async () => { await app.run(`chrome.storage.local.set({ state: { phase: 'focus', status: 'running', duration: 1500000, endAt: Date.now() + 1200000, remaining: 0, cycle: 0, task: '' } })`); await wait(500); };
  await setS({ lang: 'en', sites: [] }); // only the parts, so the rest of each site can be checked
  await focus();
  const p = await tab();

  await step('YouTube: only Shorts are closed', async () => {
    const lecture = 'https://www.youtube.com/watch?v=jNQXAC9IVRw';
    let u = await p.go(lecture);
    check('a normal video opens', !isBlock(u) && u.includes('watch?v='), u);
    console.log('     title: ' + await p.run('document.title'));
    await p.shot('youtube-video');
    // Search results show Shorts, and the button in the side bar is always there.
    await p.go('https://www.youtube.com/results?search_query=calculus+shorts', 4000);
    const from = await p.until(async () => { const x = await p.url(); return x.includes('/results') && x; }) || await p.url(); // the page can still be on its way
    // A real Shorts link on the page, clicked the way YouTube itself handles it.
    const link = await p.until(() => p.run(`(() => { const a = [...document.querySelectorAll('a[href^="/shorts/"], ytd-guide-entry-renderer a[title="Shorts"], ytd-mini-guide-entry-renderer a[title="Shorts"]')].find(a => a.offsetParent); return a ? (a.scrollIntoView({ block: 'center' }), a.click(), a.getAttribute('href') || 'the Shorts button') : ''; })()`), 25000);
    if (!link) skip('clicking a Short inside YouTube', 'no Shorts link on this page');
    else {
      u = await p.until(async () => { const x = await p.url(); return isBlock(x) && x; }, 10000);
      check('clicking a Short inside YouTube is blocked (' + link + ')', !!u, u || await p.url());
      await p.shot('youtube-short-blocked');
      if (u) {
        await p.run(`document.getElementById('back').click()`); await wait(4000);
        check('"Back to work" returns to the page you were on', (await p.url()) === from, await p.url());
      }
    }
    u = await p.go('https://www.youtube.com/shorts/', 3000);
    check('the Shorts page typed directly is blocked', isBlock(u), u);
    u = await p.go('https://m.youtube.com/shorts/abcdefghijk', 3000);
    check('Shorts on the mobile address is blocked', isBlock(u), u);
    u = await p.go('https://www.youtube.com/results?search_query=calculus+lecture');
    check('search still works', !isBlock(u), u);
  });

  await step('YouTube closed, one playlist allowed', async () => {
    await setS({ sites: ['youtube.com'] });
    // MIT 18.01 Single Variable Calculus, a public playlist.
    const list = 'PL590CCC2BC5AF3BC1', course = 'https://www.youtube.com/playlist?list=' + list;
    let u = await p.go(course, 3000);
    check('the playlist is blocked at first', isBlock(u), u);
    await p.run(`document.getElementById('allowBtn').click()`); await wait(300);
    await p.run(`document.querySelector('#pick .go button').click()`); await wait(400);
    check('it asks you to wait', await p.run(`!!document.querySelector('.waitDlg .btn:disabled')`));
    await p.shot('wait');
    const t0 = Date.now();
    await p.until(() => p.run(`!!document.querySelector('.waitDlg .btn:not(:disabled)')`), 20000);
    check('the wait is about 15 seconds', Math.abs(Date.now() - t0 - 14600) < 2500, Math.round((Date.now() - t0) / 1000) + ' s');
    await p.run(`document.querySelector('.waitDlg .btn').click()`); await wait(6000);
    u = await p.url();
    check('then the playlist opens', !isBlock(u) && u.includes(list), u);
    await p.shot('playlist-allowed');
    check('it is saved with its real name', !!(await getS()).allow?.[0]?.t, JSON.stringify((await getS()).allow));
    const inList = await p.until(() => p.run(`(() => { const a = document.querySelector('a[href*="/watch?"][href*="list=${list}"]'); return a ? (a.click(), a.getAttribute('href')) : ''; })()`), 12000);
    if (!inList) skip('a video of the playlist', 'YouTube did not show the videos');
    else {
      await wait(6000); u = await p.url();
      check('a video of the playlist opens from the page', !isBlock(u) && u.includes('watch'), u);
      // A suggested video outside the course.
      const out = await p.until(() => p.run(`(() => { const a = [...document.querySelectorAll('#related a[href^="/watch?"], ytd-watch-next-secondary-results-renderer a[href^="/watch?"]')].find(a => a.offsetParent && !a.href.includes('${list}')); return a ? (a.click(), a.getAttribute('href')) : ''; })()`), 15000);
      if (!out) skip('a suggested video', 'YouTube showed none');
      else check('a suggested video outside it is blocked', !!(await p.until(async () => isBlock(await p.url()), 10000)), await p.url());
    }
    u = await p.go('https://www.youtube.com/', 3000);
    check('the home page stays blocked', isBlock(u), u);
    await setS({ sites: [], allow: [] });
  });

  for (const [name, home, closed] of [
    ['Instagram', 'https://www.instagram.com/', ['https://www.instagram.com/reels/', 'https://www.instagram.com/reel/C1234567890/']],
    ['Facebook', 'https://www.facebook.com/', ['https://www.facebook.com/reel/', 'https://www.facebook.com/watch/']]
  ]) await step(name + ': only Reels are closed (signed out)', async () => {
    let u = await p.go(home);
    check('the site opens', !isBlock(u) && u.startsWith('http'), u);
    console.log('     title: ' + await p.run('document.title'));
    await p.shot(name.toLowerCase());
    for (const c of closed) { u = await p.go(c, 2500); check(new URL(c).pathname + ' is blocked', isBlock(u), u); }
    skip('moving from a post to a Reel inside the site', 'needs a signed-in account');
  });

  await step('Leaving a session early', async () => {
    await app.run(`document.getElementById('reset').click()`); await wait(500);
    check('Reset asks you to wait', await app.run(`!!document.querySelector('.waitDlg')`));
    await app.run(`document.querySelector('.waitDlg').dispatchEvent(new Event('cancel', { cancelable: true }))`); await wait(500);
    check('the session is still running', (await app.run(`chrome.storage.local.get('state').then(r => r.state.status)`)) === 'running');
    await app.run(`chrome.storage.local.set({ state: { phase: 'short', status: 'running', duration: 300000, endAt: Date.now() + 290000, remaining: 0, cycle: 1, task: '' } })`); await wait(600);
    let u = await p.go('https://www.youtube.com/shorts/', 3000);
    check('Shorts stay closed on a break', isBlock(u), u);
    await setS({ calm: false });
    u = await p.go('https://www.youtube.com/shorts/', 4000);
    check('with "Breaks without scrolling" off, they open', !isBlock(u), u);
  });
} catch (e) { bad++; console.log('FAIL  could not run  -> ' + e.message); }

console.log(`\n${bad ? bad + ' failed' : 'Everything that could be checked passed'}. Screenshots: ${shots}`);
done = true;
await cdp('Browser.close').catch(() => {});
await wait(1500);
fs.rmSync(path.join(dir, 'profile'), { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
process.exit(bad ? 1 : 0);
