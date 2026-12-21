// The Garden tab: every tomato you have grown, a 6-month calendar and your recent days.
import { todayKey, sumAll, streaks, goldenCount } from './core.js';
import { t, fmtSpent, fmtPomos } from './i18n.js';
import { TOMATO, GOLDEN, FLAME, drawSprite, prep } from './sprites.js';

const WEEKS = 26;
let C, showAll = false;

const dateOf = k => new Date(k + 'T00:00:00');
const fmtDate = (d, o) => d.toLocaleDateString(C.L === 'ar' ? 'ar-EG' : undefined, o);

export function init(ctx) {
  C = ctx;
  const { $ } = ctx;
  drawSprite(prep($('icT'), 12, 12), TOMATO, 0, 0, 0.5);
  drawSprite(prep($('icG'), 12, 12), GOLDEN, 0, 0, 0.5);
  drawSprite(prep($('icF'), 7, 9), FLAME, 0, 0, 1);
  drawSprite(prep($('icB'), 7, 9), FLAME, 0, 0, 1);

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
  $('gGbar').className = 'gbar big' + (te.golden ? ' gold' : '');
  $('gGbar').innerHTML = Array.from({ length: S.goal }, (_, i) => `<i class="${i < te.n ? 'on' : ''}"></i>`).join('');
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
    else drawSprite(gg, i === goldAt ? GOLDEN : TOMATO, 0, 0, px, true);
    if (i === goldAt && !te.golden) cv.title = t('gGoldTip', L);
    basket.append(cv);
  }

  paintCalendar(k);
  paintRows();
}

function paintCalendar(todayK) {
  const { $, S, STATS, esc } = C;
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
  const keys = allKeys.slice(0, showAll ? 365 : 10);
  const rows = $('rows');
  if (!keys.length) {
    rows.innerHTML = `<div class="emptybox"><canvas id="sprout" aria-hidden="true"></canvas><b>${esc(t('gEmptyT', L))}</b><span>${esc(t('gEmptyB', L))}</span></div>`;
    drawSprite(prep($('sprout'), 72, 72), TOMATO, 0, 0, 3, true);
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
    b.textContent = t('gShowMore', L, { n: Math.min(allKeys.length, 365) - keys.length });
    b.onclick = () => { showAll = true; paintRows(); };
    rows.append(b);
  }
}
