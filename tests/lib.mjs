// Runs the real extension in Chromium. Every website is answered by a small local server, so the tests
// need no internet and never touch the real sites.
// Needs Playwright and openssl. Run all: node tests/run.mjs   One file: node tests/run.mjs blocking
import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import https from 'https';
import fs from 'fs';
import os from 'os';
import path from 'path';

const { chromium } = createRequire(import.meta.url)('playwright');
export const ROOT = path.resolve(import.meta.dirname, '..');
export const wait = ms => new Promise(r => setTimeout(r, ms));

export async function launch({ settings, lang = 'en', stats } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=test', '-keyout', dir + '/k.pem', '-out', dir + '/c.pem'], { stdio: 'ignore' });
  const srv = https.createServer({ key: fs.readFileSync(dir + '/k.pem'), cert: fs.readFileSync(dir + '/c.pem') }, (q, r) => {
    r.setHeader('content-type', 'text/html');
    r.end(`<title>Lecture on ${q.headers.host} - YouTube</title><h1>${q.url.replace(/[<&]/g, '')}</h1>`);
  });
  await new Promise(r => srv.listen(0, r));
  const ctx = await chromium.launchPersistentContext(dir + '/profile', {
    channel: 'chromium', headless: true, viewport: { width: 1100, height: 800 }, locale: lang === 'ar' ? 'ar-EG' : 'en-US',
    args: [`--disable-extensions-except=${ROOT}`, `--load-extension=${ROOT}`, `--host-resolver-rules=MAP * 127.0.0.1:${srv.address().port}`, '--ignore-certificate-errors', '--no-proxy-server']
  });
  await ctx.addInitScript(() => { globalThis.__ppHour = 12; }); // noon outside the window, whenever the tests run
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const id = sw.url().split('/')[2];
  const errors = [];
  ctx.on('page', p => p.on('pageerror', e => errors.push(p.url() + ' ' + e.message)));
  const bg = (fn, arg) => sw.evaluate(fn, arg);
  const get = async k => (await bg(k => chrome.storage.local.get(k), k))[k];
  // The first install saves its settings and opens the welcome page. On a busy computer that takes a while.
  for (let i = 0; i < 100 && !(await get('settings') && ctx.pages().some(p => p.url().includes('welcome'))); i++) await wait(100);
  await wait(300);
  const set = async o => { await bg(o => chrome.storage.local.set(o), o); await wait(250); };
  const setS = async patch => set({ settings: { ...(await get('settings')), ...patch } });
  if (settings) await setS({ lang, ...settings }); else await setS({ lang });
  if (stats) await set({ stats });
  const app = async (view = 'timer', popup = false) => {
    const p = await ctx.newPage();
    if (popup) await p.setViewportSize({ width: 380, height: 600 });
    await p.goto(`chrome-extension://${id}/app.html${popup ? '' : '?full=1'}#${view}`);
    await wait(250);
    return p;
  };
  // Puts the timer in a running phase, with `gone` minutes already behind it.
  const run = async (phase = 'focus', { mins = 25, gone = 5, ...more } = {}) => set({ state: { phase, status: 'running', duration: mins * 60000, endAt: Date.now() + (mins - gone) * 60000, remaining: 0, cycle: 0, task: '', ...more } });
  const stop = async () => set({ state: { phase: 'focus', status: 'idle', endAt: 0, remaining: 0, duration: 0, cycle: 0, task: '' } });
  const visit = async (url, p) => { p = p || await ctx.newPage(); await p.goto(url).catch(() => {}); await wait(450); for (let i = 0; i < 50 && /^(about:blank|chrome-error:)/.test(p.url()); i++) await wait(100); return p; }; // a stopped page takes a moment to reach the block screen
  const close = async () => { await ctx.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); };
  return { ctx, sw, id, bg, get, set, setS, app, run, stop, visit, close, errors };
}

let pass = 0, fail = 0;
export function check(name, ok, extra) {
  if (ok) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : '  -> ' + JSON.stringify(extra))); }
}
export const eq = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), { got, want });
export const done = () => { console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0); };
