import { getAll, timeLeft, progress, phaseDuration, blockRules, blockHit, isLocked, allowFor, fmtClock, hostOf, PARTS, lookOf, breakAct, dayTime } from './src/core.js';
import { t, tList, langOf, applyI18n } from './src/i18n.js';
import { LOOK_ART, drawDigits } from './src/sprites.js';
import { drawFocus, drawBreak, COLS } from './src/scene.js';
import { allowPicker, addAllow } from './src/allow.js';
import { askWait } from './src/wait.js';
import { ready, still } from './src/motion.js';
import { pickQuote, isArabic } from './src/quotes.js';

const $ = id => document.getElementById(id);
const target = location.hash.slice(1);
const found = allowFor(target);
let site = hostOf(target) || 'This site';
let S, ST, L, look = 'classic', quote = null, lastDigits = '';

function showQuote() {
  quote = pickQuote(S, L, quote);
  const bq = $('bq');
  bq.style.animation = 'none'; void bq.offsetWidth; bq.style.animation = '';
  $('q').textContent = quote.q;
  $('q').className = isArabic(quote.q) ? 'ar' : '';
  bq.dir = isArabic(quote.q) ? 'rtl' : 'ltr';
  $('a').textContent = quote.a;
  $('a').hidden = !quote.a;
}

async function refresh() {
  const all = await getAll();
  ({ settings: S, state: ST } = all);
  look = lookOf(S, all.stats, all.earned);
  // Another language: another quote, and the choices are written again.
  if (L !== langOf(S)) { L = langOf(S); quote = null; $('pick').hidden = true; }
  applyI18n(document, L);
  if (!quote) showQuote();
  paint();
}

const stillBlocked = () => blockHit(target, blockRules(S, ST));

function paint() {
  document.body.dataset.phase = ST.phase;
  const locked = stillBlocked();
  if (locked && locked.part) site = PARTS[locked.part].name;
  const onBreak = ST.phase !== 'focus' && ST.status !== 'idle';
  // Quotes are for focus. On a break it says what to do instead, and never pushes you into the site.
  $('bq').hidden = $('another').hidden = !locked || onBreak;
  $('openTitle').hidden = locked && !onBreak;
  $('open').hidden = locked;
  $('back').hidden = !locked && !onBreak;
  $('open').className = onBreak ? 'btn' : 'primary';
  $('back').textContent = t(onBreak ? 'goBack' : 'backToWork', L);
  $('allowBtn').hidden = !locked || onBreak || !found.length || isLocked(S, ST) || !$('pick').hidden;
  $('allowNo').hidden = !locked || onBreak || !found.length || !isLocked(S, ST);
  if (!locked || isLocked(S, ST)) $('pick').hidden = true;
  $('tag').textContent = locked ? t(onBreak ? 'breakTag' : 'blockedTag', L, { site }) : onBreak ? t('breakTitle', L) : site;
  $('led').className = 'led' + (locked ? ' on' : '');
  $('open').textContent = t('openSite', L, { site });
  $('openTitle').textContent = onBreak ? tList('say_' + breakAct(ST), L)[0] : t('stoppedTitle', L);
  $('mini').hidden = ST.status === 'idle';
  $('left').textContent = ST.status === 'paused' && locked && !onBreak ? t('pausedFocus', L) : locked ? t(onBreak ? 'leftBreak' : 'leftFocus', L) : t(ST.phase, L);
  lastDigits = '';
}

let drawn = 0;
function frame(at) {
  if (S && at - drawn > 30) {
    drawn = at;
    const now = Date.now();
    const cell = Math.min(7, (innerWidth - 48) / COLS), opt = { cell, rows: innerWidth > 860 ? 40 : 30, art: LOOK_ART[look], gone: progress(ST, S, now), when: dayTime(), cover: ST.status === 'paused' ? 1 : 0 }, clock = still.matches || ST.status === 'paused' ? 0 : performance.now();
    if (ST.phase === 'focus') drawFocus($('art'), { ...opt, now: ST.status === 'running' ? clock : 0, duration: still.matches ? 0 : ST.duration || phaseDuration('focus', S) });
    else { const k = (1 - Math.cos(clock / 1600)) / 2; drawBreak($('art'), { ...opt, phase: ST.phase, air: 0.3 * k, out: (clock % 10000) / 10000, show: 0.6 * Math.sin(Math.PI * (clock % 10000) / 10000), act: breakAct(ST), at: still.matches || ST.status === 'paused' ? 3000 : clock }); }
    const txt = fmtClock(timeLeft(ST, S, now));
    if (txt !== lastDigits) {
      $('time').setAttribute('aria-label', txt);
      drawDigits($('time'), txt, '#F1E8DF', 7);
      lastDigits = txt;
      document.title = stillBlocked() ? txt + ' · ' + t('appName', L) : site;
    }
  }
  requestAnimationFrame(frame);
}

$('another').onclick = showQuote;
$('open').onclick = () => { if (target) location.replace(target); };
$('allowBtn').onclick = () => {
  $('allowBtn').hidden = true;
  $('pick').hidden = false;
  allowPicker($('pick'), found, L, async a => {
    if (!(await askWait(() => ({ S, ST, L })))) return;
    S = { ...S, allow: addAllow(S, a) };
    await chrome.storage.local.set({ settings: S });
    // The tab opens once the browser's rules know about the new page.
    await chrome.runtime.sendMessage({ to: 'bg', action: 'sync' });
    location.replace(target);
  });
};
$('back').onclick = async () => {
  // The last page that was open here, like the lecture you clicked a Short from.
  const { url } = await chrome.runtime.sendMessage({ to: 'bg', action: 'lastPage' }) || {};
  if (url) { location.replace(url); return; }
  const hit = stillBlocked();
  if (hit && hit.part) { location.replace('https://www.' + PARTS[hit.part].site + '/'); return; }
  // Go back to where you came from; if this tab has no history, close it.
  if (history.length > 1) { history.back(); setTimeout(() => window.close(), 400); }
  else { const tab = await chrome.tabs.getCurrent(); if (tab) chrome.tabs.remove(tab.id); }
};

chrome.storage.onChanged.addListener(refresh);
refresh().then(() => { requestAnimationFrame(frame); ready(); });
