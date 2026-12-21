// Allowing one page on a blocked site: what to allow, and for how long.
import { todayKey, liveAllow } from './core.js';
import { t } from './i18n.js';

const KIND = { video: 'kVideo', list: 'kList', page: 'kPage' };

// Shows the choices for a link inside `box`, then calls `done` with the page to allow.
export function allowPicker(box, found, L, done) {
  box.hidden = false;
  box.innerHTML = '<b></b><div class="what"></div><div class="go"><button type="button" class="btn sm solid"></button><button type="button" class="btn sm"></button></div>';
  box.querySelector('b').textContent = found.length > 1 ? t('allowWhat', L) : t(KIND[found[0].k], L);
  if (found.length > 1) box.querySelector('.what').append(...found.map((a, i) => {
    const l = document.createElement('label'), r = document.createElement('input');
    r.type = 'radio'; r.name = 'allowKind'; r.value = i; r.checked = !i;
    l.append(r, t(KIND[a.k], L));
    return l;
  }));
  const picked = () => found[Number((box.querySelector('input:checked') || { value: 0 }).value)];
  const [today, always] = box.querySelectorAll('.go button');
  today.textContent = t('forToday', L); always.textContent = t('forAlways', L);
  today.onclick = () => done({ ...picked(), until: todayKey() });
  always.onclick = () => done({ ...picked(), until: '' });
  (box.querySelector('input') || today).focus();
}

// The list with this page in it once. Pages from earlier days are dropped here.
export const addAllow = (s, a) => [...liveAllow(s).filter(x => x.k !== a.k || x.v !== a.v), a].slice(-100);

export const allowName = (a, L) => a.k === 'page' ? a.t || a.v
  : a.k === 'list' ? a.t ? t('nameListT', L, { t: a.t }) : t('nameList', L, { v: a.v })
  : a.t || t('nameVideo', L, { v: a.v });
