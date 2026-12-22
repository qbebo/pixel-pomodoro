// The Timer tab: the pixel tomato, the clock, the controls and today's goal.
import { timeLeft, progress, phaseDuration, isBlocking, isLocked, fmtClock, sumDays, streaks, todayKey, normDomain, coveredBy, PARTS, canAddTime, canFlow, breakAct, breath, breathTime, lookOf, weekStart, weekSum, recentTasks, dayTime } from './core.js';
import { t, localeOf, tList, fmtSpent, fmtPomos, fmtTime } from './i18n.js';
import { LOOK_ART, GOLDEN, FLAME, drawDigits, drawSprite, prep } from './sprites.js';
import { still, squares } from './motion.js';
import { drawBreak, drawFocus, drawHarvest, HARVEST, COLS, MIN_ROWS, MIN_FOCUS_ROWS, MAX_ROWS } from './scene.js';
import { pickQuote, isArabic } from './quotes.js';

let C, notice = null, flowTimer, flowClosed = 0, lastDigits = '', lastPhase = null, quote = null, quoteL = '', here = '', lastArt = '';

export function init(ctx) {
  C = ctx;
  const { $, send } = ctx;
  drawSprite(prep($('flame'), 14, 18), FLAME, 0, 0, 2);

  $('main').onclick = () => send(C.ST.status === 'running' ? 'pause' : 'start');
  // Leaving a focus session early may ask for a short wait first.
  // One wrong click is easy to take back.
  const leave = async action => {
    if (!(await ctx.wait())) return;
    const was = C.ST, r = await send(action, 'waited');
    if (was.status === 'idle' || !r || !r.ok) return;
    const said = t(was.phase !== 'focus' ? 'oBreakEnd' : action === 'skip' ? 'oSkip' : 'oReset1', C.L);
    ctx.toast(r.kept ? t('oKept', C.L, { a: said, h: fmtSpent(r.kept, C.L) }) : said, { fn: () => send('undo') });
  };
  $('reset').onclick = () => leave('reset');
  $('skip').onclick = () => leave('skip');
  $('more').onclick = () => send('more');
  // Another minute of breathing, whenever you want one.
  $('again').onclick = () => { roundAt = restGone(); draw(); };
  // You did what it suggested: the tomato is happy for you, and has another idea if you want one.
  $('did').onclick = () => {
    if (didAt) { more++; didAt = 0; actFrom = restGone(); } else { didAt = restGone(); praise++; }
    talk(); draw();
  };
  $('noticeX').onclick = () => { if (notice) notice.close(); };
  $('phases').onclick = e => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) send('phase', b.dataset.p); };
  $('toGarden').onclick = () => ctx.go('garden');

  // What you are working on: saved when you press Enter or leave the field.
  const task = $('task');
  const saveTask = () => { if (task.value.trim() !== (C.ST.task || '')) send('task', task.value); };
  task.addEventListener('change', saveTask);
  // The last few things you worked on, so you don't write them again.
  const box = $('recent');
  let picked = -1;
  const mark = i => {
    picked = i;
    [...box.children].forEach((o, j) => o.setAttribute('aria-selected', j === i));
    if (i < 0) task.removeAttribute('aria-activedescendant'); else task.setAttribute('aria-activedescendant', box.children[i].id);
  };
  const list = typed => {
    const has = typed.trim().toLowerCase(), all = recentTasks(C.STATS, C.X.recent, C.ST.task).filter(x => x.toLowerCase().includes(has) && x !== typed.trim());
    box.replaceChildren(...all.map((x, i) => Object.assign(document.createElement('div'), { id: 'recent' + i, role: 'option', textContent: x, dir: 'auto' })));
    box.hidden = !all.length; task.setAttribute('aria-expanded', !!all.length);
    mark(-1);
  };
  const shut = () => { box.hidden = true; task.setAttribute('aria-expanded', false); mark(-1); };
  const use = x => { task.value = x; saveTask(); task.blur(); };
  task.addEventListener('focus', () => list(''));
  task.addEventListener('input', () => list(task.value));
  task.addEventListener('blur', shut);
  box.addEventListener('pointerdown', e => { e.preventDefault(); const o = e.target.closest('[role=option]'); if (o) use(o.textContent); });
  task.addEventListener('keydown', e => {
    const n = box.hidden ? 0 : box.children.length;
    if (n && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); mark(e.key === 'ArrowDown' ? (picked + 1) % n : (picked <= 0 ? n : picked) - 1); }
    if (e.key === 'Enter') { e.preventDefault(); if (n && picked >= 0) use(box.children[picked].textContent); else { saveTask(); task.blur(); } }
    if (e.key === 'Escape') { task.value = C.ST.task || ''; task.blur(); }
  });
  // Remembered while the browser is open, so a harvest shows once and not again in every window.
  chrome.storage.session.get('reaped').then(r => { reaped = r.reaped || 0; });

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

// The window takes the room that is left, so nothing needs scrolling.
const hello = new URLSearchParams(location.search).has('welcome');
const wide = matchMedia('(min-width:900px)');
let cell = 6, digit = 5, rows = MIN_ROWS;
function fit() {
  const { $, full } = C, view = $('vTimer'), top = document.querySelector('.top').offsetHeight;
  if (full) {
    document.body.style.setProperty('--top', top + 'px');
    digit = wide.matches ? innerHeight < 560 ? 8 : innerHeight < 680 ? 10 : 12 : 8;
  }
  const css = getComputedStyle(view), pad = parseFloat(css.paddingTop) + parseFloat(css.paddingBottom), gap = parseFloat(css.rowGap) || 0;
  const high = e => !e.hidden && e.offsetHeight ? e.offsetHeight + gap : 0;
  // On a wide page the controls are next to the window, not above and below it.
  const used = full && wide.matches ? high($('notice')) + Math.max(high($('quote')), high($('rest')), high($('foot')))
    : [...view.children].filter(e => e.id !== 'stage').reduce((a, e) => a + high(e), 0);
  const room = (full ? innerHeight - top : $('views').clientHeight) - pad - used - 6, least = C.ST.phase === 'focus' ? MIN_FOCUS_ROWS : MIN_ROWS;
  // Whole screen pixels, so what is lost in width can still be used for height.
  const dpr = devicePixelRatio || 1;
  cell = Math.max(3, Math.floor(Math.min($('stage').clientWidth / COLS, room / least) * dpr) / dpr);
  rows = Math.max(least, Math.min(MAX_ROWS, Math.floor(room / cell)));
  $('rest').style.setProperty('--tail', -14 * cell + 'px'); // under the tomato, wherever the window ends up
  lastArt = lastDigits = '';
}

// One short note at a time at the top of the Timer tab, and never while you are focusing.
function pickNotice() {
  const { S, ST, STATS, X, L } = C, now = Date.now();
  // Right after installing: one line that says where to begin.
  if (hello && ST.status === 'idle' && !X.seen.hello) return {
    id: 'hello', text: t('helloT', L), close: () => C.seen('hello'),
    acts: [[t('helloBtn', L), () => { C.seen('hello'); C.go('settings'); document.querySelector('#snav [data-sec=block]').click(); }]]
  };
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
    const day = a.best.day.toLocaleDateString(localeOf(L), { weekday: 'long' });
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
  // Strict mode: when no button would work, say when it ends instead of showing three dead ones.
  $('strict').hidden = !(running && locked);
  $('vTimer').querySelector('.controls').hidden = running && locked;
  $('strictT').textContent = t('lockedUntil', L, { t: fmtTime(ST.endAt, L) });

  // A break is for resting: the work field and the goal step aside, and the buttons are quiet.
  const isFocus = ST.phase === 'focus';
  $('vTimer').classList.toggle('live', !idle);
  $('vTimer').classList.toggle('break', !isFocus);
  $('vTimer').classList.toggle('resting', !isFocus && !idle);
  $('skipT').textContent = $('skip').title = $('skip').ariaLabel = t(isFocus ? 'skip' : idle ? 'skipBreak' : 'endBreak', L);
  $('more').hidden = !canAddTime(S, ST);
  // On a break the lines under the window say how to rest, where the quote is during focus.
  $('rest').hidden = isFocus;
  if (isFocus || idle || from > restGone() + HARVEST + 1000) from = 0;
  if (isFocus || idle || roundAt > restGone() + 1000) roundAt = 0; // a new break starts from its own first breath
  if (isFocus || idle || Math.max(didAt, actFrom) > restGone() + 1000) didAt = actFrom = more = 0;
  $('chips').hidden = idle; // before the window is measured, because it takes room
  talk();
  $('task').placeholder = t('taskPh', L);
  $('quote').hidden = !ctx.full || !isFocus;
  $('label').textContent = ST.status === 'paused' ? t('paused', L) : running ? t(isFocus ? 'focusing' : 'onBreak', L) : t(isFocus ? 'hi_' + dayTime() : 'readyBreak', L);
  // Strict mode has its own line with the end time.
  if (running && !locked) $('label').textContent = t('untilT', L, { s: $('label').textContent, t: fmtTime(ST.endAt, L) });
  $('led').className = 'led' + (running ? ' on' : '');

  // One square per session until the long break.
  const done = ST.cycle % S.interval;
  squares($('dots'), S.interval, i => i < done || ST.phase === 'long' ? 'on' : i === done && isFocus && !idle ? 'now' : '');
  $('dots').classList.toggle('many', S.interval > 6);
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

  if (ctx.full && (!quote || lastPhase !== ST.phase || quoteL !== L)) {
    quoteL = L;
    quote = pickQuote(S, L, quote);
    const q = $('quote');
    q.textContent = '';
    q.dir = isArabic(quote.q) ? 'rtl' : 'ltr';
    q.append('“' + quote.q + '”');
    if (quote.a) { const s = document.createElement('small'); s.textContent = quote.a; q.append(s); }
  }
  lastPhase = ST.phase;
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
  if (!C.S || C.$('vTimer').hidden) return;
  const { $, S, ST } = C, now = Date.now(), txt = fmtClock(timeLeft(ST, S, now));
  const dur = ST.duration || phaseDuration(ST.phase, S), p = progress(ST, S, now);
  // Paused: the clouds take half a second to come over the sun, and to leave it.
  const cloudy = ST.status === 'paused' ? 1 : 0, clock = performance.now();
  cover = still.matches || !coverAt ? cloudy : cover + Math.sign(cloudy - cover) * Math.min(Math.abs(cloudy - cover), (clock - coverAt) / 600);
  coverAt = clock;
  const reap = harvest();
  $('rest').classList.toggle('reaping', !!reap);
  // While running, the newest squares ripen and the next one glows, so draw every frame.
  // Otherwise the picture doesn't change: draw it once, not 30 times a second.
  if (reap) drawReap(reap); else if (ST.phase !== 'focus') drawRest(dur, p);
  else {
    const look = lookOf(S, C.STATS, C.EARNED), moves = ST.status === 'running' && !still.matches, key = [ST.phase, ST.status, look, p.toFixed(4), cell, rows, cover, dayTime()].join();
    if (moves || key !== lastArt) drawFocus($('art'), { cell, rows, art: LOOK_ART[look], gone: p, duration: moves ? dur : 0, now: moves ? performance.now() : 0, cover, when: dayTime() });
    lastArt = key;
  }
  if (txt !== lastDigits) {
    $('time').setAttribute('aria-label', txt);
    drawDigits($('time'), txt, getComputedStyle(document.body).getPropertyValue('--text').trim() || '#F8F1E9', digit);
    lastDigits = txt;
    setTitle();
  }
}

// The harvest: the ripe tomato drops into today's basket, once, before the first breath of the break.
// If the page was closed or behind another tab, it still shows for two minutes after the session.
let reaped = null, reaping = null, cover = 0, coverAt = 0, from = 0;
function harvest() {
  const { ST } = C;
  if (ST.phase === 'focus' || !ST.doneAt || Date.now() - ST.doneAt > 120000) { reaping = null; return null; }
  if (reaped === null || document.hidden) return null;
  if (reaped !== ST.doneAt) {
    reaped = ST.doneAt; chrome.storage.session.set({ reaped });
    reaping = { t0: performance.now() };
    if (ST.status !== 'idle') from = restGone() + HARVEST;
  }
  if (!reaping) return null;
  const at = performance.now() - reaping.t0;
  if (at >= HARVEST) { reaping = null; lastArt = ''; return null; }
  return { at: still.matches ? 2600 : at };
}
function drawReap({ at }) {
  const { $, S, STATS, EARNED, L } = C, e = STATS[todayKey()] || {}, n = Math.max(1, e.n || 0), gold = e.golden ? (e.goal || S.goal) - 1 : -1;
  const shown = at < 1700 ? n - 1 : n, text = gold === n - 1 && shown === n ? t('hvGold', L) : shown ? t('hvN', L, { p: fmtPomos(shown, L) }) : '';
  if ($('yield').textContent !== text) $('yield').textContent = text;
  drawHarvest($('art'), { cell, rows, art: LOOK_ART[lookOf(S, STATS, EARNED)], golden: GOLDEN, n, gold, at, when: dayTime() });
  lastArt = '';
}

// The break: a minute of breathing with the sun in the window, then what to do away from the screen.
let roundAt = 0;
// The tomato talks: three short lines about what to do, then it is quiet, and a last one before the break ends.
const LINE = 20000, CHEER = 2200;
let didAt = 0, actFrom = 0, more = 0, praise = 0;
// How long ago the breathing ended. The breath of a very short break is shorter.
const actGone = dur => restGone() - Math.max(actFrom, roundAt || from) - (actFrom > (roundAt || from) ? 0 : breathTime(roundAt ? 150000 : dur));
function talk() {
  const { $, S, ST, L } = C;
  if (ST.phase === 'focus') return;
  const dur = ST.duration || phaseDuration(ST.phase, S), act = breakAct(ST, more), lines = tList('say_' + act, L), idle = ST.status === 'idle';
  const say = idle ? t('breakPlan', L, { i: t('do_' + act, L) })
    : didAt ? tList('sayDone', L)[praise % 4]
    : dur - restGone() < 25000 ? t('sayEnd', L)
    : lines[Math.min(lines.length - 1, Math.max(0, Math.floor(actGone(dur) / LINE)))];
  if ($('idea').textContent !== say) {
    // A small pop when it says something new. Not while it is out of sight, or when the page is first drawn.
    if ($('idea').textContent && !still.matches && !$('rest').classList.contains('guiding')) $('idea').animate([{ transform: 'scale(.94)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.34,1.4,.64,1)' });
    $('idea').textContent = say;
  }
  const label = t(didAt ? 'another' : 'didIt', L);
  if ($('did').textContent !== label) $('did').textContent = label;
}
const restGone = () => { const d = C.ST.duration || phaseDuration(C.ST.phase, C.S); return d - timeLeft(C.ST, C.S); };
function drawRest(dur, p) {
  const { $, ST, L } = C, idle = ST.status === 'idle', gone = restGone() - (roundAt || from);
  const a = breath(gone, roundAt ? 150000 : dur), guide = !idle && a.guide;
  $('rest').classList.toggle('guiding', guide);
  $('then').inert = guide;
  // Too late for another minute: they fade from view, but keep their place so the window doesn't jump.
  $('chips').style.visibility = dur - restGone() < 20000 ? 'hidden' : '';
  if (!guide) talk();
  if (guide) {
    const word = t(a.inn ? 'breathIn' : 'breathOut', L);
    if ($('breath').textContent !== word) $('breath').textContent = word;
    $('breath').style.opacity = a.show;
    squares($('pips'), a.of, i => i < a.second ? 'on' : '');
  }
  const air = idle ? 0.3 : still.matches ? 0.6 : a.air;
  // After the breathing it does what it says. Its clock is the break's own, so a pause stops it too.
  const since = didAt ? restGone() - didAt : 0, cheer = didAt && !still.matches ? since / CHEER : 0, at = idle ? 0 : still.matches ? 3000 : actGone(dur);
  const act = idle || guide ? '' : didAt || dur - restGone() < 25000 ? 'glad' : breakAct(ST, more), step = act && act !== 'glad' || cheer > 0 && cheer < 1 ? Math.floor(restGone() / 60) : 0;
  const look = lookOf(C.S, C.STATS, C.EARNED), key = [ST.phase, ST.status, look, p.toFixed(3), cell, rows, air.toFixed(3), cover, dayTime(), act, step].join();
  if (key === lastArt) return;
  lastArt = key;
  // With reduced motion, and before a break starts, the picture holds still.
  const hold = idle || still.matches;
  drawBreak($('art'), { cell, rows, phase: ST.phase, art: LOOK_ART[look], air, gone: p, out: hold ? 0.5 : a.out, show: hold ? 0.5 : a.inn ? 0 : guide ? a.show : a.show * 0.5, cover, when: dayTime(), act, at: Math.max(0, at), cheer });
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
