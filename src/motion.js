// Small helpers that keep the interface moving calmly: selections slide, rows unfold, squares fill in.
export const still = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.22,1,.36,1)';

// The highlight behind the chosen button slides to the next one instead of jumping.
export function slider(box) {
  let first = true;
  const place = move => {
    const on = box.querySelector('[aria-selected=true],[aria-checked=true]');
    // Nothing chosen (the come-back screen is not a tab): the highlight fades out where it is.
    if (!on) { box.style.setProperty('--so', 0); first = true; return; }
    if (!on.offsetWidth) { first = true; return; } // not on screen: it is placed when it shows
    const jump = first || !move;
    first = false;
    if (jump) box.classList.add('jump');
    for (const [k, v] of [['--sx', on.offsetLeft], ['--sy', on.offsetTop], ['--sw', on.offsetWidth], ['--sh', on.offsetHeight]]) box.style.setProperty(k, v + 'px');
    box.style.setProperty('--so', 1);
    if (jump) { void box.offsetWidth; box.classList.remove('jump'); }
  };
  box.classList.add('slides');
  new MutationObserver(() => place(true)).observe(box, { subtree: true, attributes: true, attributeFilter: ['aria-selected', 'aria-checked'] });
  const sizes = new ResizeObserver(() => place(false));
  sizes.observe(box);
  box.querySelectorAll('button').forEach(b => sizes.observe(b));
  // Another language can turn the page around without changing any size.
  new MutationObserver(() => place(false)).observe(document.documentElement, { attributes: true, attributeFilter: ['dir', 'lang'] });
}

// Shows or hides a row by opening it up, so what is below it glides instead of jumping.
const folds = new WeakMap(), known = new WeakSet();
export function fold(el, show) {
  if (!known.has(el)) { known.add(el); el.hidden = !show; return; } // the first time only sets it
  const was = folds.has(el) ? folds.get(el).show : !el.hidden;
  if (was === show) return;
  const old = folds.get(el), from = el.offsetHeight;
  if (old) old.anim.cancel();
  folds.delete(el);
  el.hidden = false;
  if (!el.offsetParent || still.matches || document.body.classList.contains('boot')) { el.hidden = !show; return; }
  const c = getComputedStyle(el), open = { height: el.offsetHeight + 'px', opacity: 1, paddingTop: c.paddingTop, paddingBottom: c.paddingBottom, marginTop: c.marginTop, marginBottom: c.marginBottom };
  const shut = { height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', marginTop: '0px', marginBottom: '0px' };
  if (old) (show ? shut : open).height = from + 'px';
  el.style.overflow = 'clip';
  const anim = el.animate(show ? [shut, open] : [open, shut], { duration: show ? 240 : 180, easing: EASE });
  folds.set(el, { show, anim });
  anim.onfinish = () => { folds.delete(el); el.style.overflow = ''; el.hidden = !show; };
}

// A row of small squares, kept in place so a new one fades to its colour instead of being redrawn.
export function squares(box, n, cls) {
  while (box.children.length > n) box.lastChild.remove();
  while (box.children.length < n) box.append(document.createElement('i'));
  [...box.children].forEach((el, i) => { const c = cls(i); if (el.className !== c) el.className = c; });
}

// Only touches the page when the content really changed, so icons don't flicker and focus isn't lost.
const last = new WeakMap();
export function setHTML(el, html) {
  if (last.get(el) === html) return false;
  last.set(el, html);
  el.innerHTML = html;
  return true;
}

// Pages start hidden and without transitions; they fade in once everything is in its place.
export function ready() {
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('boot')));
}
