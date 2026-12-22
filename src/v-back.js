// The come-back screen: opens when a break ends while you are away from the computer.
import { sumDays, streaks, todayKey, fmtClock } from './core.js';
import { t, wakeLines } from './i18n.js';
import { still, squares } from './motion.js';
import { TOMATO, drawSprite, drawDigits, prep } from './sprites.js';

const wide = matchMedia('(min-width:900px) and (max-height:1040px)');
let C, lineTimer = null, lineIdx = 0, lastAway = '';

export function init(ctx) {
  C = ctx;
  const { $, send } = ctx;
  $('imBack').onclick = async () => {
    $('imBack').disabled = true;
    $('vBack').querySelector('.wake').classList.add('jump');
    burst();
    send('back');
    setTimeout(() => { $('imBack').disabled = false; $('vBack').querySelector('.wake').classList.remove('jump'); ctx.go('timer'); }, 800);
  };
  $('snooze').onclick = async () => { await send('snooze'); ctx.go('timer'); };
  if (ctx.full) addEventListener('resize', () => { if (C.S && !$('vBack').hidden) paint(C); });
  setInterval(tick, 500);
}

export function paint(ctx) {
  const { $, S, ST, STATS, L } = ctx;
  // Nothing to come back from (no wake-up call): show the timer, not a made-up "away" clock.
  // While "I'm back" plays its little jump, the screen stays.
  if (!ctx.wake && !$('imBack').disabled) { ctx.go('timer'); return; }
  if (ctx.full) document.body.style.setProperty('--top', document.querySelector('.top').offsetHeight + 'px');
  const cell = !ctx.full ? 4 : wide.matches ? innerHeight < 600 ? 11 : 13 : 9;
  if ($('wakeArt').dataset.cell !== String(cell)) { drawSprite(prep($('wakeArt'), 24 * cell, 24 * cell), TOMATO, 0, 0, cell); $('wakeArt').dataset.cell = cell; }

  const focusRunning = ST.phase === 'focus' && ST.status === 'running';
  $('imBack').textContent = focusRunning ? t('wBackOnly', L) : t('wBack', L);
  $('wFocusOn').hidden = !focusRunning;
  // Snoozing is allowed once, and only while focus is waiting for you.
  $('snooze').hidden = !!ST.snoozed || ST.status !== 'idle' || ST.phase !== 'focus';

  const today = sumDays(STATS, 1), e = STATS[todayKey()] || {}, sk = streaks(STATS);
  $('wGbar').className = 'gbar big' + (e.golden ? ' gold' : '');
  squares($('wGbar'), S.goal, i => i < today.n ? 'on' : '');
  $('wGoal').textContent = e.golden ? t('wGoalDone', L) : t('goalOf', L, { n: today.n, m: S.goal }) + ' · ' + t('wGoalLeft', L, { n: Math.max(0, S.goal - today.n) });
  // The streak is only at risk if you had one going and today's goal isn't met yet.
  $('wRisk').hidden = !(sk.cur > 0 && !sk.todayMet);
  $('wRisk').textContent = t('wStreakRisk', L, { d: sk.cur });

  const lines = wakeLines(S, L);
  if (!lineTimer) { lineIdx = Math.floor(Math.random() * lines.length); showLine(); lineTimer = setInterval(showLine, 6000); }
  else $('wakeLine').textContent = lines[lineIdx % lines.length];
  lastAway = '';
  tick();
}

function showLine() {
  const el = C.$('wakeLine'), list = wakeLines(C.S, C.L);
  el.classList.add('fade');
  setTimeout(() => { lineIdx = (lineIdx + 1) % list.length; el.textContent = list[lineIdx]; el.classList.remove('fade'); }, 400);
}

// How long you have been away, counting up in pixel digits.
function tick() {
  if (!C || !C.S || C.$('vBack').hidden) return;
  const since = C.wake ? C.wake.since : Date.now();
  const txt = fmtClock(Date.now() - since + 999);
  if (txt !== lastAway) { C.$('awayTime').setAttribute('aria-label', txt); drawDigits(C.$('awayTime'), txt, '#FF5B4A', C.full ? 7 : 4); lastAway = txt; }
}

// A small burst of pixel confetti when you come back.
function burst() {
  if (still.matches) return;
  const cv = C.$('confetti'), W = innerWidth, H = innerHeight, g = prep(cv, W, H);
  const cols = ['#FF5B4A', '#FFC266', '#5ED3A8', '#F8F1E9', '#5DC86C'];
  const ps = Array.from({ length: 90 }, () => ({ x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 4, s: 3 + Math.random() * 5, c: cols[Math.floor(Math.random() * cols.length)] }));
  const t0 = performance.now();
  let last = t0;
  (function step(now) {
    const k = (now - t0) / 1000, d = Math.min(3, (now - last) / 16.7); // the same speed on every screen
    last = now;
    g.clearRect(0, 0, W, H);
    for (const p of ps) { p.x += p.vx * d; p.y += p.vy * d; p.vy += 0.55 * d; g.globalAlpha = Math.min(1, Math.max(0, 1 - k)); g.fillStyle = p.c; g.fillRect(p.x, p.y, p.s, p.s); }
    if (k < 1) requestAnimationFrame(step); else g.clearRect(0, 0, W, H);
  })(t0);
}
