// The short wait before a session is broken early: 15 seconds to change your mind.
import { timeLeft, needsWait, fmtClock, WAIT_SECONDS } from './core.js';
import { t } from './i18n.js';
import { drawDigits } from './sprites.js';

let open = null;

// Resolves to true when it is fine to go on: at once when no wait is needed, or after the wait.
// `get` returns the latest { S, ST, L }, because the session can end while the wait is on screen.
export function askWait(get) {
  if (!needsWait(get().S, get().ST)) return Promise.resolve(true);
  if (open) return Promise.resolve(false);
  const { L } = get();
  const d = open = document.createElement('dialog');
  d.className = 'waitDlg';
  d.innerHTML = '<h3></h3><canvas role="timer" aria-live="off"></canvas><small></small><p></p><div class="bar"><i></i></div><button class="primary"></button><button class="btn" disabled></button>';
  const q = s => d.querySelector(s), keep = q('.primary'), leave = q('.btn'), end = Date.now() + WAIT_SECONDS * 1000;
  q('h3').textContent = t('waitT', L); q('small').textContent = t('leftFocus', L); q('p').textContent = t('waitB', L);
  keep.textContent = t('waitKeep', L);
  q('.bar i').style.animationDuration = WAIT_SECONDS + 's';
  document.body.append(d);
  return new Promise(res => {
    let timer;
    const done = v => { clearInterval(timer); d.close(); setTimeout(() => d.remove(), 160); open = null; res(v); };
    const tick = () => {
      const { S, ST } = get(), left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      // The session ended while you were deciding: there is nothing left to break.
      if (!needsWait(S, ST)) { done(false); return; }
      const txt = fmtClock(timeLeft(ST, S));
      if (q('canvas').getAttribute('aria-label') !== txt) { q('canvas').setAttribute('aria-label', txt); drawDigits(q('canvas'), txt, '#F1E8DF', 5); }
      leave.disabled = left > 0;
      leave.textContent = left ? t('waitIn', L, { n: left }) : t('waitLeave', L);
    };
    keep.onclick = () => done(false);
    leave.onclick = () => done(true);
    d.oncancel = e => { e.preventDefault(); done(false); };
    d.showModal();
    keep.focus();
    timer = setInterval(tick, 250);
    tick();
  });
}
