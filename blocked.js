import { getAll, timeLeft, progress, phaseDuration, isBlocking, matchesSite, fmtClock, hostOf, normDomain } from './src/core.js';
import { t, langOf, applyI18n } from './src/i18n.js';
import { TOMATO, CUP, drawArt, drawDigits } from './src/sprites.js';
import { pickQuote, isArabic } from './src/quotes.js';

const $ = id => document.getElementById(id);
const target = location.hash.slice(1);
const site = hostOf(target) || 'This site';
let S, ST, L, quote = null, lastDigits = '';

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
  ({ settings: S, state: ST } = await getAll());
  L = langOf(S);
  applyI18n(document, L);
  if (!quote) showQuote();
  paint();
}

function stillBlocked() {
  return isBlocking(S, ST) && matchesSite(target, S.sites.map(normDomain));
}

function paint() {
  document.body.dataset.phase = ST.phase;
  const locked = stillBlocked();
  $('lockedView').hidden = $('back').hidden = $('another').hidden = !locked;
  $('openView').hidden = $('open').hidden = locked;
  $('tag').textContent = locked ? t('blockedTag', L, { site }) : site;
  $('led').className = 'led' + (locked ? ' on' : '');
  $('open').textContent = t('openSite', L, { site });
  $('openTitle').textContent = ST.phase !== 'focus' && ST.status !== 'idle' ? t('breakTitle', L) : t('stoppedTitle', L);
  $('mini').hidden = ST.status === 'idle';
  $('left').textContent = ST.status === 'paused' && locked ? t('pausedFocus', L) : locked ? t('leftFocus', L) : t(ST.phase, L);
  lastDigits = '';
}

function frame() {
  if (S) {
    const now = Date.now();
    drawArt($('art'), ST.phase === 'focus' ? TOMATO : CUP, progress(ST, S, now), ST.duration || phaseDuration(ST.phase, S), { cell: 4 });
    const txt = fmtClock(timeLeft(ST, S, now));
    if (txt !== lastDigits) {
      $('time').setAttribute('aria-label', txt);
      drawDigits($('time'), txt, '#F8F1E9', 4);
      lastDigits = txt;
      document.title = stillBlocked() ? txt + ' · ' + t('appName', L) : site;
    }
  }
  requestAnimationFrame(frame);
}

$('another').onclick = showQuote;
$('open').onclick = () => { if (target) location.replace(target); };
$('back').onclick = async () => {
  // Go back to where you came from; if this tab has no history, close it.
  if (history.length > 1) { history.back(); setTimeout(() => window.close(), 400); }
  else { const tab = await chrome.tabs.getCurrent(); if (tab) chrome.tabs.remove(tab.id); }
};

chrome.storage.onChanged.addListener(refresh);
refresh().then(() => requestAnimationFrame(frame));
