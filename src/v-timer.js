// The Timer tab: the pixel tomato, the clock, the controls and today's goal.
import { timeLeft, progress, phaseDuration, isBlocking, isLocked, fmtClock, sumDays, streaks, todayKey, normDomain, coveredBy, PARTS, canAddTime, canFlow, breakIdea, breath, lookOf, weekStart, weekSum } from './core.js';
import { t, tList, fmtSpent, fmtPomos } from './i18n.js';
import { LOOK_ART, FLAME, drawArt, drawDigits, drawSprite, prep } from './sprites.js';
import { still, squares } from './motion.js';
import { drawBreak, COLS, MIN_ROWS, MAX_ROWS } from './breathe.js';
import { pickQuote, isArabic } from './quotes.js';

let C, notice = null, flowTimer, flowClosed = 0, lastDigits = '', lastPhase = null, wasRunning = false, quote = null, here = '', lastArt = '';

export function init(ctx) {
  C = ctx;
  const { $, send } = ctx;
  drawSprite(prep($('flame'), 14, 18), FLAME, 0, 0, 2);

  $('main').onclick = () => send(C.ST.status === 'running' ? 'pause' : 'start');
  // Leaving a focus session early may ask for a short wait first.
  $('reset').onclick = async () => { if (await ctx.wait()) send('reset', 'waited'); };
  $('skip').onclick = async () => { if (await ctx.wait()) send('skip', 'waited'); };
  $('more').onclick = () => send('more');
  // Another minute of breathing, whenever you want one.
  $('again').onclick = () => { roundAt = restGone(); draw(); };
  $('noticeX').onclick = () => { if (notice) notice.close(); };
  $('phases').onclick = e => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) send('phase', b.dataset.p); };
  $('toGarden').onclick = () => ctx.go('garden');

  // What you are working on: saved when you press Enter or leave the field.
  const task = $('task');
  const saveTask = () => { if (task.value.trim() !== (C.ST.task || '')) send('task', task.value); };
  task.addEventListener('change', saveTask);
  task.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); saveTask(); task.blur(); }
    if (e.key === 'Escape') { task.value = C.ST.task || ''; task.blur(); }
  });

  // One click to block the site you were on when you opened the popup.
  if (!ctx.full) chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
    try { const u = new URL(tab && tab.url); if (/^https?:$/.test(u.protocol)) here = normDomain(u.hostname); } catch (e) {}
    if (C.S) paint(C);
  });
  $('blockThis').onclick = () => {
    const d = here, before = C.S.sites;
    if (!d || coveredBy(before, d)) return;
    C.save({ sites: [...before.filter(x => !x.endsWith('.' + d)), d] }, { undo: { label: t('oAdded', C.L, { d }), fn: () => C.save({ sites: before }, { toast: false }) } });
  };

  if (ctx.full) addEventListener('resize', () => { if (C.S && !$('vTimer').hidden) { fit(); draw(); } });
  requestAnimationFrame(frame);
}

// On the full page the tomato and the digits take the room that is left, so nothing needs scrolling.
const wide = matchMedia('(min-width:900px) and (max-height:1040px)');
let cell = 6, digit = 5, rows = MIN_ROWS;
function fit() {
  if (!C.full) { if (C.ST.phase === 'focus') cell = 6; else fitBreak(); return; }
  const { $ } = C, view = $('vTimer'), top = document.querySelector('.top').offsetHeight;
  document.body.style.setProperty('--top', top + 'px');
  const size = (room, max) => Math.max(5, Math.min(max, Math.floor(room / 24)));
  digit = wide.matches ? innerHeight < 560 ? 8 : innerHeight < 680 ? 10 : 12 : innerHeight > 1040 ? 10 : 8;
  if (C.ST.phase !== 'focus') fitBreak();
  else if (wide.matches) {
    const notice = $('notice').hidden ? 0 : $('notice').offsetHeight + 14;
    cell = size(innerHeight - top - notice - Math.max($('quote').offsetHeight, $('rest').offsetHeight, $('foot').offsetHeight) - 60, 17);
  } else {
    // One column: what everything else needs, measured without the tomato.
    const gap = parseFloat(getComputedStyle(view).rowGap) || 0, rest = [...view.children].filter(e => !e.hidden && e.id !== 'stage');
    cell = size(innerHeight - top - 48 - rest.reduce((a, e) => a + e.offsetHeight + gap, 0), 18);
  }
  lastArt = lastDigits = '';
}

// The break window is as wide as its column and takes the height that is left.
function fitBreak() {
  const { $ } = C, view = $('vTimer'), others = [...view.children].filter(e => !e.hidden && e.id !== 'stage' && e.offsetHeight);
  const css = getComputedStyle(view), pad = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom), gap = parseFloat(css.rowGap) || 0;
  const all = C.full ? innerHeight - document.querySelector('.top').offsetHeight : $('views').clientHeight;
  const beside = C.full && wide.matches; // the controls are next to the window, not above and below it
  const used = beside ? ($('notice').hidden ? 0 : $('notice').offsetHeight + gap) + Math.max($('rest').offsetHeight, $('foot').offsetHeight) + gap
    : others.reduce((a, e) => a + e.offsetHeight + gap, 0);
  const room = all - pad - used - 2;
  // Whole screen pixels, so what is lost in width can still be used for height.
  const dpr = devicePixelRatio || 1;
  cell = Math.max(3, Math.floor(Math.min($('stage').clientWidth / COLS, room / MIN_ROWS) * dpr) / dpr);
  rows = Math.max(MIN_ROWS, Math.min(MAX_ROWS, Math.floor(room / cell)));
}

// One short note at a time at the top of the Timer tab, and never while you are focusing.
function pickNotice() {
  const { S, ST, STATS, X, L } = C, now = Date.now();
  if (X.away && X.away.gone && now - X.away.since < 12 * 3600000) return {
    id: 'away', text: t('awCard', L, { m: Math.round(X.away.gone / 60000) }),
    acts: [[t('awYes', L), () => C.send('away', 'keep')], [t('awNo', L), () => C.send('away', 'drop')]],
    close: () => C.send('away', 'keep')
  };
  if (ST.phase === 'focus' && ST.status !== 'idle') return null;
  if (canFlow(ST, now) && flowClosed !== ST.sid) {
    clearTimeout(flowTimer);
    flowTimer = setTimeout(() => paint(C), ST.doneAt + 120500 - now);
    return { id: 'flow' + ST.sid, text: t('flowT', L), acts: [[t('flowBtn', L), () => C.send('flow')]], close: () => { flowClosed = ST.sid; paint(C); } };
  }
  // Last week in one line, on the first days of a new week.
  const week = weekStart(), wk = 'recap' + todayKey(week), prev = new Date(week), prev2 = new Date(week);
  prev.setDate(prev.getDate() - 7); prev2.setDate(prev2.getDate() - 14);
  const a = weekSum(STATS, prev), b = weekSum(STATS, prev2);
  if (a.n && !X.seen[wk] && now - (X.seen['shown' + wk] || now) < 2 * 864e5) {
    if (!X.seen['shown' + wk]) C.seen('shown' + wk);
    const day = a.best.day.toLocaleDateString(L === 'ar' ? 'ar-EG-u-nu-latn' : undefined, { weekday: 'long' });
    return {
      id: wk, close: () => C.seen(wk), acts: [[t('gotIt', L), () => C.seen(wk)]],
      text: [t('rcT', L, { p: fmtPomos(a.n, L), h: fmtSpent(a.ms, L) }), a.gold ? t('rcGold', L, { n: a.gold }) : '', t('rcBest', L, { d: day, n: a.best.n }), b.n && a.n > b.n ? t('rcUp', L, { n: a.n - b.n }) : ''].filter(Boolean).join(' ')
    };
  }
  const nl = X.newLook;
  if (nl && LOOK_ART[nl.look] && S.look !== nl.look && now - (nl.shown || now) < 864e5) {
    if (!nl.shown) { nl.shown = now; chrome.storage.local.set({ newLook: nl }); }
    const off = () => chrome.storage.local.remove('newLook');
    return { id: 'look' + nl.look, text: t('ntLook', L, { l: t('look_' + nl.look, L) }), acts: [[t('ntTry', L), () => { off(); C.save({ look: nl.look }); }]], close: off };
  }
  if (S.block && !S.parts.length && !X.seen.parts) return {
    id: 'parts', text: t('ntParts', L),
    acts: [[t('ntPartsOn', L), () => { C.seen('parts'); C.save({ parts: Object.keys(PARTS) }); }]],
    close: () => C.seen('parts')
  };
  return null;
}

function paintNotice() {
  const { $, L } = C, n = pickNotice(), key = n ? n.id + L + n.text : '';
  notice = n;
  $('notice').hidden = !n;
  if (!n || $('notice').dataset.key === key) return;
  $('notice').dataset.key = key;
  $('noticeT').textContent = n.text;
  $('noticeActs').replaceChildren(...n.acts.map(([label], i) => {
    const b = document.createElement('button');
    b.className = 'btn sm' + (i ? '' : ' solid'); b.textContent = label;
    b.onclick = () => notice && notice.acts[i][1]();
    return b;
  }));
}

export function paint(ctx) {
  const { $, S, ST, STATS, L } = ctx;
  const idle = ST.status === 'idle', running = ST.status === 'running', locked = isLocked(S, ST);

  paintNotice();
  const order = ['focus', 'short', 'long'];
  $('phases').style.setProperty('--i', order.indexOf(ST.phase));
  $('phases').querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.p === ST.phase); b.disabled = !idle; });

  $('main').textContent = running ? t('pause', L) : ST.status === 'paused' ? t('resume', L) : t('start', L);
  $('main').disabled = running && locked;
  $('reset').disabled = locked || idle;
  $('skip').disabled = locked;
  $('strict').hidden = !locked;

  // A break is for resting: the work field and the goal step aside, and the buttons are quiet.
  const isFocus = ST.phase === 'focus';
  $('vTimer').classList.toggle('break', !isFocus);
  $('vTimer').classList.toggle('resting', !isFocus && !idle);
  $('skipT').hidden = isFocus;
  $('skipT').textContent = t(idle ? 'skipBreak' : 'endBreak', L);
  $('skip').title = $('skip').ariaLabel = isFocus ? t('skip', L) : $('skipT').textContent;
  $('more').hidden = !canAddTime(S, ST);
  // On a break the lines under the window say how to rest, where the quote is during focus.
  $('rest').hidden = isFocus;
  if (isFocus || idle || roundAt > restGone() + 1000) roundAt = 0; // a new break starts from its own first breath
  $('again').hidden = idle; // before the window is measured, because it takes room
  const i = breakIdea(ST, tList('ideas', L));
  $('idea').textContent = idle ? t('breakPlan', L, { i: L === 'en' ? i[0].toLowerCase() + i.slice(1) : i }) : i;
  $('task').placeholder = t('taskPh', L);
  $('quote').hidden = !ctx.full || !isFocus;
  $('label').textContent = ST.status === 'paused' ? t('paused', L) : running ? t(isFocus ? 'focusing' : 'onBreak', L) : t(isFocus ? 'readyFocus' : 'readyBreak', L);
  $('led').className = 'led' + (running ? ' on' : '');

  // One square per session until the long break.
  const done = ST.cycle % S.interval;
  squares($('dots'), S.interval, i => i < done || ST.phase === 'long' ? 'on' : i === done && isFocus && !idle ? 'now' : '');
  $('dots').title = t('session', L, { n: Math.min(done + 1, S.interval), m: S.interval });

  const task = $('task');
  if (document.activeElement !== task) task.value = ST.task || '';
  $('taskBox').classList.toggle('set', !!ST.task);

  const today = sumDays(STATS, 1), golden = !!(STATS[todayKey()] && STATS[todayKey()].golden);
  $('todayN').textContent = golden ? t('goalDone', L) : t('goalOf', L, { n: today.n, m: S.goal });
  $('todayT').textContent = t('today', L) + ' · ' + fmtSpent(today.ms, L);
  $('gbar').className = 'gbar' + (golden ? ' gold' : '');
  squares($('gbar'), S.goal, i => i < today.n ? 'on' : '');
  const sk = streaks(STATS);
  $('streak').className = 'streak' + (sk.cur ? '' : ' zero');
  $('streakN').textContent = sk.cur;
  $('streak').title = t('streakTip', L, { d: sk.cur });

  const blocking = isBlocking(S, ST);
  $('blk').textContent = !S.block ? t('blockingOff', L) : blocking && !isFocus ? t('breakCalm', L) : blocking ? S.sites.length ? t('blockingOn', L, { n: S.sites.length }) : t('blockingParts', L) : !isFocus && !idle ? t('breakOpen', L) : t('blockingIdle', L);
  $('blkLed').className = 'led' + (blocking ? ' on' : '');
  const canBlock = here && !coveredBy(S.sites, here);
  $('blockThis').hidden = !canBlock;
  if (canBlock) { $('blockThis').textContent = '+ ' + t('blockThis', L, { d: here }); $('blockThis').title = t('blockThis', L, { d: here }); }

  if (ctx.full && (!quote || lastPhase !== ST.phase)) {
    quote = pickQuote(S, L, quote);
    const q = $('quote');
    q.textContent = '';
    q.dir = isArabic(quote.q) ? 'rtl' : 'ltr';
    q.append('“' + quote.q + '”');
    if (quote.a) { const s = document.createElement('small'); s.textContent = quote.a; q.append(s); }
  }
  if (lastPhase && lastPhase !== ST.phase && wasRunning) {
    $('stage').classList.remove('done'); void $('stage').offsetWidth; $('stage').classList.add('done');
  }
  lastPhase = ST.phase; wasRunning = running;
  lastDigits = ''; lastArt = '';
  fit();
  draw(); // right away, so the layout never waits for the next animation frame
}

// 30 pictures a second are plenty for slow pixels, and half the work for the battery.
let drawn = 0;
function frame(now) {
  if (now - drawn > 30) { drawn = now; draw(); }
  requestAnimationFrame(frame);
}

function draw() {
  if (C.S) {
    const { $, S, ST, L } = C, now = Date.now();
    const txt = fmtClock(timeLeft(ST, S, now));
    if (!$('vTimer').hidden) {
      const dur = ST.duration || phaseDuration(ST.phase, S), p = progress(ST, S, now);
      // While running, the newest pixels pop in and the next one glows, so draw every frame.
      // Otherwise the picture doesn't change: draw it once, not 60 times a second.
      const key = ST.phase + ST.status + p.toFixed(4) + cell;
      if (ST.phase !== 'focus') drawRest(dur, p);
      else if ((ST.status === 'running' && !still.matches) || key !== lastArt) {
        drawArt($('art'), LOOK_ART[lookOf(S, C.STATS, C.EARNED)], p, dur, { cell, now: still.matches ? 0 : performance.now() });
        $('stage').style.setProperty('--p', p.toFixed(3));
        lastArt = key;
      }
      if (txt !== lastDigits) {
        $('time').setAttribute('aria-label', txt);
        drawDigits($('time'), txt, getComputedStyle(document.body).getPropertyValue('--text').trim() || '#F8F1E9', digit);
        lastDigits = txt;
        setTitle();
      }
    }
  }
}

// The break: a minute of breathing with the sun in the window, then what to do away from the screen.
let roundAt = 0;
const restGone = () => { const d = C.ST.duration || phaseDuration(C.ST.phase, C.S); return d - timeLeft(C.ST, C.S); };
function drawRest(dur, p) {
  const { $, ST, L } = C, idle = ST.status === 'idle', gone = restGone() - roundAt;
  const a = breath(gone, roundAt ? 150000 : dur), guide = !idle && a.guide;
  $('rest').classList.toggle('guiding', guide);
  $('then').inert = guide;
  // Too late for another minute: it fades from view, but keeps its place so the window doesn't jump.
  $('again').style.visibility = dur - restGone() < 20000 ? 'hidden' : '';
  if (guide) {
    const word = t(a.inn ? 'breathIn' : 'breathOut', L);
    if ($('breath').textContent !== word) $('breath').textContent = word;
    $('breath').style.opacity = a.show;
    squares($('pips'), a.of, i => i < a.second ? 'on' : '');
  }
  const air = idle ? 0.3 : still.matches ? 0.6 : a.air;
  const look = lookOf(C.S, C.STATS, C.EARNED), key = [ST.phase, ST.status, look, p.toFixed(3), cell, rows, air.toFixed(3)].join();
  if (key === lastArt) return;
  lastArt = key;
  // With reduced motion, and before a break starts, the picture holds still.
  const hold = idle || still.matches;
  drawBreak($('art'), { cell, rows, phase: ST.phase, art: LOOK_ART[look], air, gone: p, out: hold ? 0.5 : a.out, show: hold ? 0.5 : a.inn ? 0 : guide ? a.show : a.show * 0.5 });
  $('stage').style.setProperty('--p', p.toFixed(3));
}

// The tab title counts down too, so you can see it from other tabs. A timer keeps it
// going while this tab is in the background, where animation frames stop.
function setTitle() {
  if (!C.S) return;
  const { S, ST, L } = C;
  const title = ST.status === 'idle' ? t('appName', L) : fmtClock(timeLeft(ST, S)) + ' · ' + (ST.task || t(ST.phase, L));
  if (document.title !== title) document.title = title;
}
setInterval(setTitle, 1000);
