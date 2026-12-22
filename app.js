// One page for everything: the Timer, your Garden and Settings, as tabs.
// It runs as the toolbar popup, and as a full page with ?full=1.
import { getAll } from './src/core.js';
import { t, langOf, applyI18n } from './src/i18n.js';
import { TOMATO, drawSprite, prep } from './src/sprites.js';
import { askWait } from './src/wait.js';
import { slider, ready } from './src/motion.js';
import * as timer from './src/v-timer.js';
import * as garden from './src/v-garden.js';
import * as settings from './src/v-settings.js';
import * as back from './src/v-back.js';

const VIEWS = { timer, garden, settings, back };
const TABS = ['timer', 'garden', 'settings'];
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const full = new URLSearchParams(location.search).has('full');
if (full) document.body.classList.add('full');

let view = null, toastTimer;
const ctx = { full, $, esc, send, save, toast, ask, go, wait: () => askWait(() => ctx), seen, X: {}, S: null, ST: null, STATS: null, L: 'en' };

function send(action, arg) { return chrome.runtime.sendMessage({ to: 'bg', action, arg }); }

async function save(patch, { toast: show = true, undo = null } = {}) {
  ctx.S = { ...ctx.S, ...patch };
  await chrome.storage.local.set({ settings: ctx.S });
  if (show) toast(undo ? undo.label : t('saved', ctx.L), undo);
}

function toast(text, undo) {
  const el = $('toast');
  $('toastT').textContent = text;
  $('toastBtn').hidden = !undo;
  if (undo) { $('toastBtn').textContent = t('undo', ctx.L); $('toastBtn').onclick = () => { undo.fn(); el.classList.remove('show'); }; }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), undo ? 5000 : 1600);
}

function ask(title, body, yes) {
  return new Promise(res => {
    const d = $('dlg');
    $('dlgT').textContent = title; $('dlgB').textContent = body; $('dlgYes').textContent = yes;
    const done = v => { d.close(); res(v); };
    $('dlgYes').onclick = () => done(true);
    $('dlgNo').onclick = () => done(false);
    d.oncancel = e => { e.preventDefault(); done(false); };
    d.showModal();
    $('dlgNo').focus();
  });
}

function go(v) {
  if (!VIEWS[v]) v = 'timer';
  if (v === view) return;
  view = v;
  document.querySelectorAll('.view').forEach(el => { el.hidden = el.dataset.v !== v; });
  document.querySelectorAll('#tabs [data-v]').forEach(b => { const on = b.dataset.v === v; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  if (location.hash !== '#' + v) history.replaceState(null, '', location.pathname + location.search + '#' + v);
  $('views').scrollTop = 0;
  if (full) scrollTo(0, 0);
  $('tip').style.opacity = 0;
  if (ctx.S) VIEWS[v].paint(ctx);
}

// One-time notes on the Timer tab that you closed or used, so they never come back.
async function seen(key) {
  ctx.X.seen = { ...ctx.X.seen, [key]: Date.now() };
  await chrome.storage.local.set({ seen: ctx.X.seen });
}

async function load() {
  const d = await getAll();
  ctx.X = { seen: {}, ...(await chrome.storage.local.get(['wake', 'seen', 'away', 'newLook', 'recent'])) };
  ctx.wake = ctx.X.wake || null;
  ctx.S = d.settings; ctx.ST = d.state; ctx.STATS = d.stats; ctx.EARNED = d.earned; ctx.L = langOf(ctx.S);
  applyI18n(document, ctx.L);
  document.body.dataset.phase = ctx.ST.phase;
}

async function refresh() { await load(); VIEWS[view].paint(ctx); }

/* ---------- navigation ---------- */

$('tabs').onclick = e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); };
$('tabs').onkeydown = e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const order = TABS, rtl = document.documentElement.dir === 'rtl';
  const step = (e.key === 'ArrowRight') !== rtl ? 1 : -1;
  go(order[(order.indexOf(view) + step + order.length) % order.length]);
  document.querySelector(`#tabs [data-v="${view}"]`).focus();
};
addEventListener('hashchange', () => go(location.hash.slice(1)));

// The popup opens the full page; if one is open already, it is reused.
$('expand').onclick = async () => {
  const url = chrome.runtime.getURL('app.html?full=1#' + view);
  const [tab] = await chrome.tabs.query({ url: chrome.runtime.getURL('app.html') + '*' });
  if (tab) { await chrome.tabs.update(tab.id, { active: true, url }); chrome.windows.update(tab.windowId, { focused: true }); }
  else await chrome.tabs.create({ url });
  window.close();
};

// Space starts or pauses, unless you are typing or on a button.
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || !['timer', 'back'].includes(view) || e.target.closest('input,textarea,select,button,dialog')) return;
  e.preventDefault(); $(view === 'back' ? 'imBack' : 'main').click();
});

const onScroll = () => $('views').closest('.app').querySelector('.top').classList.toggle('scrolled', (full ? scrollY : $('views').scrollTop) > 4);
$('views').addEventListener('scroll', onScroll, { passive: true });
addEventListener('scroll', onScroll, { passive: true });

// Back to a tab that was left open: the day, the sky and the numbers may have changed.
document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx.S) refresh(); });

/* ---------- start ---------- */

drawSprite(prep($('logo'), 24, 24), TOMATO, 0, 0, 1);
chrome.storage.onChanged.addListener((c, area) => { if (area === 'local') refresh(); });
await load();
for (const b of document.querySelectorAll('#tabs,#snav')) slider(b);
for (const v of Object.values(VIEWS)) v.init(ctx);
// While a wake-up call is on, the popup opens on the come-back screen.
go(location.hash.slice(1) || (ctx.wake ? 'back' : 'timer'));
document.querySelectorAll('.seg').forEach(slider);
ready();
