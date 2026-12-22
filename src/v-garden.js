// The Garden tab: every tomato you have grown, a 6-month calendar and your recent days.
import { todayKey, sumAll, streaks, goldenCount, milestones, openLooks, lookOf, LOOKS, weekStart, weekSum, dayTime } from './core.js';
import { t, localeOf, fmtSpent, fmtPomos } from './i18n.js';
import { setHTML, still } from './motion.js';
import { LOOK_ART, TOMATO, GOLDEN, UNRIPE, FLAME, drawSprite, prep } from './sprites.js';
import { drawGarden, gardenCols, flutter, plantTop, PLOT, BADGES } from './garden-art.js';

let C, WEEKS = 26, shownDays = 7, allMiles = false;

const dateOf = k => new Date(k + 'T00:00:00');
const fmtDate = (d, o) => d.toLocaleDateString(localeOf(C.L), o);

export function init(ctx) {
  C = ctx;
  const { $ } = ctx;
  WEEKS = ctx.full ? 26 : 13; shownDays = ctx.full ? 7 : 4; // the popup shows less, so nothing is cut off
  // A click on a plant, or on the day under it, shows that day. A second click closes it.
  const show = k => { pickedDay = pickedDay === k ? '' : k; paintDay(); };
  $('beds').onclick = e => { const b = e.target.closest('[data-k]'); if (b) show(b.dataset.k); };
  $('bed').onclick = e => {
    const x = e.clientX, b = [...$('beds').children].find(b => { const r = b.getBoundingClientRect(); return x >= r.left && x < r.right; });
    if (b) show(b.dataset.k);
  };
  requestAnimationFrame(fly);
  $('allMiles').onclick = () => { allMiles = true; paintMiles(); };
  if (ctx.full) addEventListener('resize', () => { if (C.S && !$('vGarden').hidden) paintBed(); });
  drawSprite(prep($('icT'), 12, 12), TOMATO, 0, 0, 0.5);
  drawSprite(prep($('icG'), 12, 12), GOLDEN, 0, 0, 0.5);
  drawSprite(prep($('icF'), 7, 9), FLAME, 0, 0, 1);
  drawSprite(prep($('icB'), 7, 9), FLAME, 0, 0, 1);

  $('looks').onclick = e => {
    const b = e.target.closest('[data-look]');
    if (b && b.getAttribute('aria-disabled') !== 'true' && b.dataset.look !== C.S.look) C.save({ look: b.dataset.look });
  };

  // Calendar hover
  const tip = $('tip');
  $('weeks').addEventListener('mousemove', ev => {
    const c = ev.target.closest('.c[data-k]');
    if (!c || c.classList.contains('fut')) { tip.style.opacity = 0; return; }
    const e = C.STATS[c.dataset.k] || { n: 0, ms: 0 };
    tip.innerHTML = `<b>${C.esc(fmtDate(dateOf(c.dataset.k), { weekday: 'long', day: 'numeric', month: 'long' }))}</b><span>${C.esc(e.n ? fmtPomos(e.n, C.L) + ' · ' + fmtSpent(e.ms, C.L) : t('gNone', C.L))}</span>${e.golden ? `<div class="gm">★ ${C.esc(t('gGoalMet', C.L))}</div>` : ''}`;
    const r = c.getBoundingClientRect();
    tip.style.opacity = 1;
    const tw = tip.offsetWidth;
    tip.style.left = Math.min(innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2)) + 'px';
    tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
  });
  $('weeks').addEventListener('mouseleave', () => { tip.style.opacity = 0; });
}

// A row of tomatoes: one per finished session, the one that reached the goal is golden.
function drawRow(cv, e, cell, max) {
  const n = Math.min(e.n, max), size = 24 * cell, gap = 3;
  const g = prep(cv, Math.max(1, n * (size + gap) - gap), size);
  const goldAt = e.golden ? (e.goal || C.S.goal) - 1 : -1;
  for (let i = 0; i < n; i++) drawSprite(g, i === goldAt ? GOLDEN : TOMATO, i * (size + gap), 0, cell);
}

export function paint(ctx) {
  const { $, S, STATS, L } = ctx;
  const all = sumAll(STATS), sk = streaks(STATS), k = todayKey(), te = STATS[k] || { n: 0, ms: 0 };

  $('tTotal').textContent = all.n; $('tTotalU').textContent = fmtSpent(all.ms, L) + ' ' + t('focused', L);
  $('tGold').textContent = goldenCount(STATS);
  // The big number is the count of days; the line under it says what to do or what it means.
  $('tStreak').textContent = sk.cur; $('tStreakU').textContent = !sk.cur ? t('gStart', L) : sk.todayMet ? t('gMetToday', L) : t('gKeep', L);
  $('tBest').textContent = sk.best; $('tBestU').textContent = sk.best ? t('gRecord', L) : t('gStart', L);

  // Today
  const left = Math.max(0, S.goal - te.n);
  $('todayBig').textContent = te.golden ? t('gTodayDone', L) : t('goalOf', L, { n: te.n, m: S.goal });
  $('todaySub').textContent = te.golden ? fmtPomos(te.n, L) + ' · ' + fmtSpent(te.ms, L) : t('gLeft', L, { n: left });
  $('goalNote').textContent = t('gGoalNote', L, { n: S.goal });
  const basket = $('basket'), slots = Math.max(S.goal, te.n);
  // Tomatoes shrink to fit one row when they can, and never grow past their normal size.
  const room = (basket.clientWidth || (ctx.full ? 800 : 316)) - 4 * (slots - 1);
  const px = Math.max(1, Math.min(ctx.full ? 2 : 1.5, Math.floor(room / slots / 24 * 4) / 4)), sz = 24 * px;
  basket.innerHTML = '';
  const goldAt = te.golden ? (te.goal || S.goal) - 1 : S.goal - 1;
  for (let i = 0; i < slots; i++) {
    const cv = document.createElement('canvas'), gg = prep(cv, sz, sz);
    cv.setAttribute('aria-hidden', 'true');
    if (i < te.n) drawSprite(gg, i === goldAt && te.golden ? GOLDEN : TOMATO, 0, 0, px);
    else { cv.className = 'wait'; drawSprite(gg, i === goldAt ? GOLDEN : UNRIPE, 0, 0, px); } // still green
    if (i === goldAt && !te.golden) cv.title = t('gGoldTip', L);
    basket.append(cv);
  }

  const w0 = weekStart(), w1 = new Date(w0); w1.setDate(w1.getDate() - 7);
  $('weekLine').textContent = t('gWeek', L, { a: fmtPomos(weekSum(STATS, w0).n, L), b: fmtPomos(weekSum(STATS, w1).n, L) });

  paintBed();
  paintMiles();
  paintCalendar(k);
  paintRows();
}

// The bed at the top: a plant for each of the last days, with a tomato for each session.
let bed = null, pickedDay = '', flown = 0;
function paintBed() {
  const { $, S, STATS, L, esc, full } = C, count = full && innerWidth >= 700 ? 14 : 7;
  const days = [...Array(count)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - (count - 1 - i)); return { d, n: 0, ...STATS[todayKey(d)] }; });
  const room = $('bed').parentElement.clientWidth || 352, dpr = devicePixelRatio || 1, cell = Math.max(2, Math.floor(room / gardenCols(count) * dpr) / dpr);
  // In Arabic the newest day is on the left, like the names under the plants.
  const plants = days.map(e => ({ n: e.n, golden: e.golden, goal: e.goal || S.goal })), W = Math.max(gardenCols(count), Math.floor(room / cell)), rtl = L === 'ar';
  const base = drawGarden($('bed'), rtl ? plants.reverse() : plants, cell, W, dayTime()), today = days[count - 1];
  bed = { base, cell, x: Math.floor((W - count * PLOT) / 2) + (rtl ? 0 : count - 1) * PLOT + 6, top: plantTop(today.n), visit: !!today.golden };
  if (bed.visit) flutter($('bed'), base, cell, 0, bed.x, bed.top);
  $('bedDays').textContent = t('gDays', L, { n: count });
  $('bed').setAttribute('aria-label', t('gDays', L, { n: count }));
  $('bed').title = t('gPick', L);
  $('beds').style.width = count * PLOT * cell + 'px';
  const long = d => fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }), focused = document.activeElement.dataset.k;
  if (setHTML($('beds'), days.map((e, i) => `<button type="button" data-k="${todayKey(e.d)}"${i === count - 1 ? ' class="now"' : ''} aria-label="${esc(long(e.d))}: ${esc(e.n ? fmtPomos(e.n, L) : t('gNone', L))}"><b${e.golden ? ' class="gold"' : ''}>${e.n}</b>${esc(fmtDate(e.d, { weekday: L === 'ar' && !full ? 'narrow' : 'short' }))}</button>`).join('')) && focused) $('beds').querySelector(`[data-k="${focused}"]`)?.focus();
  paintDay();
}

// The day of the plant you clicked: its tomatoes, its time and what you worked on.
function paintDay() {
  const { $, STATS, L, esc } = C, on = $('beds').querySelector(`[data-k="${pickedDay}"]`), e = STATS[pickedDay] || { n: 0, ms: 0 };
  for (const b of $('beds').children) b.setAttribute('aria-pressed', b === on);
  $('bedDay').hidden = !on;
  if (!on) { pickedDay = ''; return; }
  const tasks = Object.entries(e.tasks || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
  setHTML($('bedDay'), `<b>${esc(fmtDate(dateOf(pickedDay), { weekday: 'long', day: 'numeric', month: 'long' }))}</b><span>${esc([e.n ? fmtPomos(e.n, L) : t('gNone', L), e.ms >= 60000 ? fmtSpent(e.ms, L) : ''].filter(Boolean).join(' · '))}${e.golden ? ` · <i>★ ${esc(t('gStar', L))}</i>` : ''}</span>`
    + (tasks.length ? `<div class="tasks">${tasks.map(([n, c]) => `<span dir="auto">${esc(n)}${c > 1 ? `<b>×${c}</b>` : ''}</span>`).join('')}</div>` : ''));
}

// The butterfly needs few pictures a second, and only while you look at the garden.
let flyFrom = 0;
function fly(now) {
  if (bed && bed.visit && !still.matches && C.S && !C.$('vGarden').hidden) {
    if (now - flown > 1000) flyFrom = now;
    if (now - flown > 90) { flown = now; flutter(C.$('bed'), bed.base, bed.cell, now - flyFrom, bed.x, bed.top); }
  }
  requestAnimationFrame(fly);
}

// Badges, and the looks they unlock.
function paintMiles() {
  const { $, S, STATS, EARNED, L, esc } = C;
  const list = milestones(STATS, EARNED), next = list.filter(m => !m.done).slice(0, 3);
  // The popup shows the next three, or the last three when you have them all.
  const few = !C.full && !allMiles, now = next.length === 3 ? next : list.slice(-3);
  $('allMiles').hidden = !few;
  $('milesN').textContent = t('gMilesN', L, { n: list.filter(m => m.done).length, m: list.length });
  $('miles').innerHTML = list.map(m => `<div class="mile${m.done ? ' on' : ''}"${few && !now.includes(m) ? ' hidden' : ''}><canvas aria-hidden="true"></canvas><b>${esc(t('mile_' + m.id, L))}</b><small>${esc(m.done ? t('gEarned', L) : t('left_' + m.k, L, { n: m.left }))}</small></div>`).join('');
  $('miles').querySelectorAll('canvas').forEach((cv, i) => {
    drawSprite(prep(cv, 48, 48), BADGES[list[i].id], 0, 0, 3, !list[i].done);
  });
  const open = openLooks(STATS, EARNED), cur = lookOf(S, STATS, EARNED);
  const focused = document.activeElement.dataset.look;
  setHTML($('looks'), Object.keys(LOOKS).map(l => {
    const ok = open.includes(l);
    return `<button class="look" role="radio" data-look="${l}" aria-checked="${l === cur}" aria-disabled="${!ok}"><canvas aria-hidden="true"></canvas><b>${esc(t('look_' + l, L))}</b><small>${esc(l === cur ? t('lookOn', L) : ok ? t('lookPick', L) : t('mile_' + LOOKS[l], L))}</small></button>`;
  }).join(''));
  if (focused) $('looks').querySelector(`[data-look="${focused}"]`).focus(); // picking a look with the keyboard keeps your place
  $('looks').querySelectorAll('canvas').forEach((cv, i) => { const l = Object.keys(LOOKS)[i]; drawSprite(prep(cv, 48, 48), LOOK_ART[l], 0, 0, 2, !open.includes(l)); });
}

function paintCalendar(todayK) {
  const { $, S, STATS, esc, L } = C;
  $('calT').textContent = t(WEEKS === 26 ? 'gCalendar' : 'gCalendar3', L);
  const today = dateOf(todayK);
  const start = new Date(today); start.setDate(start.getDate() - start.getDay() - (WEEKS - 1) * 7);
  const names = [...Array(7)].map((_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return i % 2 ? fmtDate(d, { weekday: 'short' }) : ''; });
  $('dayNames').innerHTML = names.map(n => `<span>${esc(n)}</span>`).join('');

  let html = '', lastMonth = -1;
  for (let w = 0; w < WEEKS; w++) {
    const first = new Date(start); first.setDate(first.getDate() + w * 7);
    const m = first.getMonth();
    // A month that only has a week or two at the start is left unnamed, so labels never touch.
    const later = new Date(first); later.setDate(later.getDate() + 14);
    const room = w + 2 >= WEEKS || later.getMonth() === m;
    html += `<span class="mo">${m !== lastMonth && room ? esc(fmtDate(first, { month: 'short' })) : ''}</span>`;
    lastMonth = m;
    for (let d = 0; d < 7; d++) {
      const day = new Date(first); day.setDate(day.getDate() + d);
      const key = todayKey(day), e = STATS[key];
      let cls = 'c';
      if (day > today) cls += ' fut';
      else if (e && e.golden) cls += ' g';
      else if (e && e.n) { const r = e.n / S.goal; cls += r < 0.34 ? ' l1' : r < 0.67 ? ' l2' : ' l3'; }
      if (key === todayK) cls += ' today';
      html += `<i class="${cls}" data-k="${key}"></i>`;
    }
  }
  $('weeks').innerHTML = html;
  // Show the latest weeks first.
  requestAnimationFrame(() => { $('cal').scrollLeft = C.L === 'ar' ? -1e5 : 1e5; });
}

function paintRows() {
  const { $, STATS, L, esc } = C;
  const allKeys = Object.keys(STATS).filter(k => STATS[k].n > 0).sort().reverse();
  const keys = allKeys.slice(0, shownDays);
  const rows = $('rows');
  if (!keys.length) {
    rows.innerHTML = `<div class="emptybox"><canvas id="sprout" aria-hidden="true"></canvas><b>${esc(t('gEmptyT', L))}</b><span>${esc(t('gEmptyB', L))}</span></div>`;
    drawSprite(prep($('sprout'), 64, 64), BADGES.t1, 0, 0, 4);
    return;
  }
  rows.innerHTML = '';
  const max = C.full ? 16 : 11;
  for (const k of keys) {
    const e = STATS[k], d = dateOf(k);
    const row = document.createElement('div');
    row.className = 'dayrow';
    const tasks = Object.entries(e.tasks || {}).sort((a, b) => b[1] - a[1]).slice(0, 6);
    row.innerHTML = `<span class="d">${esc(k === todayKey() ? t('today', L) : fmtDate(d, { weekday: 'long' }))}<small>${esc(fmtDate(d, { day: 'numeric', month: 'short', year: 'numeric' }))}</small></span>`
      + `<span class="row2" aria-hidden="true"><canvas></canvas>${e.n > max ? `<span class="more">+${e.n - max}</span>` : ''}</span>`
      + `<span class="n"><b>${esc(fmtPomos(e.n, L))}</b> · ${esc(fmtSpent(e.ms, L))}</span>`
      + (tasks.length ? `<span class="tasks" title="${esc(t('gTasks', L))}">${tasks.map(([n, c]) => `<span dir="auto">${esc(n)}${c > 1 ? `<b>×${c}</b>` : ''}</span>`).join('')}</span>` : '');
    drawRow(row.querySelector('canvas'), e, 1, max);
    rows.append(row);
  }
  if (allKeys.length > keys.length) {
    const b = document.createElement('button');
    b.className = 'btn sm'; b.style.cssText = 'margin-top:14px;align-self:center';
    b.textContent = t('gShowMore', L, { n: Math.min(14, allKeys.length - keys.length) });
    b.onclick = () => { shownDays += 14; paintRows(); };
    rows.append(b);
  }
}
