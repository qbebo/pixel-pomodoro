// The Settings tab.
import { MILES, DEFAULT_SETTINGS, LIMITS, CHOICES, TONES, SUGGESTED, ALL_SITES, normDomain, isLocked, coveredBy, todayKey, ntfyBase, FRESH, PARTS, allowFor, liveAllow, loosens } from './core.js';
import { t } from './i18n.js';
import { fold, setHTML } from './motion.js';
import { allowPicker, addAllow, allowName } from './allow.js';

const X = '<svg class="i" style="width:14px;height:14px" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const PLUS = '<svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
const STEP_LBL = { focus: 'sFocusLen', short: 'sShortLen', long: 'sLongLen', interval: 'sInterval', goal: 'sGoal' };

let C, sec = 'timer', lastAdded = null, allSuggested = false, commands = [], sitesOK = false;

// The three sites that can be closed whole, or only for their short videos.
const LOGO = {
  shorts: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="5" fill="#F03"/><path d="m10 8.5 6 3.5-6 3.5z" fill="#fff"/></svg>',
  reels: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="#D6336C"/><g fill="none" stroke="#fff" stroke-width="1.8"><rect x="6" y="6" width="12" height="12" rx="3.6"/><circle cx="12" cy="12" r="2.9"/></g><circle cx="15.7" cy="8.3" r="1" fill="#fff"/></svg>',
  watch: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="#1877F2"/><path d="M13.2 22v-7.6h2.6l.4-3h-3V9.5c0-.9.3-1.5 1.5-1.5h1.6V5.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.5v3h2.6V22z" fill="#fff"/></svg>'
};
const LEVELS = ['open', 'short', 'block'];
const NAMES = { shorts: 'YouTube', reels: 'Instagram', watch: 'Facebook' };
const BIG = Object.values(PARTS).map(p => p.site);

// A site's own icon when the browser knows it, or its first letter. The browser answers with the same grey globe
// for every site it hasn't seen, so an icon equal to the one of a made-up address is left out.
const icons = new Map();
const favUrl = d => `${chrome.runtime.getURL('_favicon/')}?pageUrl=${encodeURIComponent('https://' + d)}&size=32`;
const bytes = d => fetch(favUrl(d)).then(r => r.arrayBuffer()).then(b => String.fromCharCode(...new Uint8Array(b))).catch(() => '');
let globe = null;
const fav = d => `<span class="fi" data-fi="${d}">${icons.get(d) ? `<img src="${favUrl(d)}" alt="">` : d[0]}</span>`;
async function findIcons() {
  globe = globe || bytes('no-such-site.invalid');
  const none = await globe;
  for (const el of document.querySelectorAll('[data-fi]')) {
    const d = el.dataset.fi;
    if (icons.has(d)) continue;
    const b = await bytes(d);
    icons.set(d, !!b && b !== none);
    if (icons.get(d)) document.querySelectorAll(`[data-fi="${d}"]`).forEach(x => { x.innerHTML = `<img src="${favUrl(d)}" alt="">`; });
  }
}
const covered = d => coveredBy(C.S.sites, d);

export function init(ctx) {
  C = ctx;
  const { $, save, toast, ask } = ctx;
  const q = new URLSearchParams(location.search);
  if (q.has('welcome') && !sessionStorage.getItem('welcomeClosed')) $('welcome').hidden = false;
  $('welcomeX').onclick = () => { $('welcome').hidden = true; sessionStorage.setItem('welcomeClosed', '1'); };
  $('welcomeGo').onclick = () => { $('welcome').hidden = true; sessionStorage.setItem('welcomeClosed', '1'); ctx.go('timer'); };
  // On a first install, show the setup steps from the top.
  if (!$('welcome').hidden) $('vSettings').scrollTop = 0;

  /* sections */
  const saved = sessionStorage.getItem('section');
  openSection(q.get('at') === 'backup' ? 'general' : document.querySelector(`#snav [data-sec="${saved}"]`) ? saved : 'timer');
  $('snav').onclick = e => { const b = e.target.closest('[data-sec]'); if (b) openSection(b.dataset.sec, true); };
  $('snav').onkeydown = e => arrows(e, $('snav'), b => { b.click(); b.focus(); });

  /* number steppers */
  document.querySelectorAll('.step').forEach(st => {
    st.innerHTML = '<button type="button" data-d="-1">−</button><input inputmode="numeric" autocomplete="off"><button type="button" data-d="1">+</button>';
    const k = st.dataset.k, [lo, hi] = LIMITS[k], inp = st.querySelector('input');
    const set = v => {
      v = Math.round(Number(v));
      if (!Number.isFinite(v)) v = C.S[k];
      v = Math.min(hi, Math.max(lo, v));
      inp.value = v;
      if (v !== C.S[k]) save({ [k]: v }); else paintStep(st);
    };
    // Focus moves to the next multiple of 5 once it is 5 minutes or more; below that, by 1.
    st.querySelectorAll('button').forEach(b => b.onclick = () => {
      const d = Number(b.dataset.d), cur = C.S[k];
      let v = cur + d;
      if (k === 'focus' && d > 0 && cur >= 5) v = Math.floor(cur / 5) * 5 + 5;
      if (k === 'focus' && d < 0 && cur > 5) v = Math.ceil(cur / 5) * 5 - 5;
      set(v);
    });
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/[^\d]/g, '').slice(0, 3); });
    inp.addEventListener('change', () => { if (inp.value !== '') set(inp.value); });
    inp.addEventListener('blur', () => { if (inp.value === '') inp.value = C.S[k]; });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp') { e.preventDefault(); set(C.S[k] + 1); }
      if (e.key === 'ArrowDown') { e.preventDefault(); set(C.S[k] - 1); }
      if (e.key === 'Enter') { e.preventDefault(); inp.blur(); }
    });
  });

  /* Switches. During a focus session, a change that opens sites waits a little first (or, in strict mode,
     until the session ends). */
  document.querySelectorAll('[data-s]').forEach(el => el.onchange = async () => {
    if (el.id === 'blockSw' && !el.checked) {
      el.checked = true;
      if (!isLocked(C.S, C.ST) && await ctx.wait()) save({ block: false });
      return;
    }
    // The timer on websites needs access to websites. The browser asks, right after the click.
    if (el.id === 'overlaySw') {
      if (!el.checked) { save({ overlay: false }); return; }
      chrome.permissions.request(ALL_SITES).then(ok => {
        sitesOK = ok;
        if (ok) save({ overlay: true }); else { el.checked = false; toast(t('oOverlayNo', C.L)); }
      }).catch(() => { el.checked = false; toast(t('oOverlayNo', C.L)); });
      return;
    }
    // Phone alerts need a private topic name; make one the first time.
    if (el.id === 'phoneSw' && el.checked && !C.S.ntfyTopic) { save({ phone: true, ntfyTopic: newTopic() }); return; }
    save({ [el.dataset.s]: el.checked });
  });

  /* how easy it is to leave a session */
  $('leave').onclick = async e => {
    const b = e.target.closest('[data-l]');
    if (!b || b.disabled) return;
    const next = { strict: b.dataset.l === 'strict', wait: b.dataset.l === 'wait' };
    if (next.strict === C.S.strict && next.wait === C.S.wait) return;
    if (loosens(C.S, { ...C.S, ...next }) && !(await ctx.wait())) return;
    save(next);
  };
  $('leave').onkeydown = e => arrows(e, $('leave'), b => b.focus());

  /* YouTube, Instagram and Facebook: open, without the short videos, or blocked */
  $('parts').innerHTML = Object.keys(PARTS).map(p => `<div class="row site"><span class="lbl" id="site_${p}">${LOGO[p]}<span>${NAMES[p]}</span></span><span class="seg" role="radiogroup" aria-labelledby="site_${p}" data-part="${p}">${LEVELS.map(l => `<button type="button" role="radio" data-l="${l}"></button>`).join('')}</span></div>`).join('');
  $('parts').onclick = async e => {
    const b = e.target.closest('[data-l]');
    if (!b || b.disabled) return;
    const p = b.closest('[data-part]').dataset.part, next = atLevel(p, b.dataset.l);
    if (b.dataset.l === levelOf(p)) return;
    if (loosens(C.S, { ...C.S, ...next }) && !(await ctx.wait())) return;
    save(next);
  };
  $('parts').onkeydown = e => { const g = e.target.closest('.seg'); if (g) arrows(e, g, b => b.focus()); };

  /* pages allowed on blocked sites */
  const allowMsg = (text, kind) => { const m = $('allowMsg'); m.hidden = !text; m.textContent = text || ''; m.className = 'msg ' + (kind || ''); };
  const closePick = () => { $('allowPick').hidden = true; $('allowPick').innerHTML = ''; };
  $('allowIn').oninput = () => { allowMsg(''); closePick(); };
  $('allowForm').onsubmit = e => {
    e.preventDefault();
    if (isLocked(C.S, C.ST)) return;
    if (!$('allowIn').value.trim()) { $('allowIn').focus(); return; }
    const found = allowFor($('allowIn').value);
    if (!found.length) { closePick(); allowMsg(t('sAllowBad', C.L), 'err'); return; }
    allowMsg('');
    allowPicker($('allowPick'), found, C.L, async a => {
      if (!(await ctx.wait())) return;
      closePick(); $('allowIn').value = '';
      save({ allow: addAllow(C.S, a) });
    });
  };

  /* sites */
  $('addForm').onsubmit = e => {
    e.preventDefault();
    if (!$('addIn').value.trim()) { $('addIn').focus(); return; }
    if (addSite($('addIn').value)) $('addIn').value = '';
  };
  $('addIn').oninput = () => setMsg('');
  $('vSettings').addEventListener('click', async e => {
    const rma = e.target.closest('[data-rma]');
    if (rma) save({ allow: C.S.allow.filter(a => a.k + a.v !== rma.dataset.rma) });
    const rm = e.target.closest('[data-rm]'), add = e.target.closest('[data-add]'), rmq = e.target.closest('[data-rmq]');
    if (rm && !isLocked(C.S, C.ST)) {
      const d = rm.dataset.rm;
      if (!(await ctx.wait())) return;
      const before = C.S.sites;
      save({ sites: before.filter(x => x !== d) }, { undo: { label: t('oRemoved', C.L, { d }), fn: () => save({ sites: before }, { toast: false }) } });
    }
    if (add) addSite(add.dataset.add);
    if (e.target.closest('#suggestAll')) { allSuggested = true; paint(C); }
    const rml = e.target.closest('[data-rml]');
    if (rml) {
      const before = C.S.myLines;
      save({ myLines: before.filter((_, i) => i !== +rml.dataset.rml) }, { undo: { label: t('oLineRemoved', C.L), fn: () => save({ myLines: before }, { toast: false }) } });
    }
    if (rmq) {
      const before = C.S.myQuotes;
      save({ myQuotes: before.filter((_, i) => i !== +rmq.dataset.rmq) }, { undo: { label: t('oQuoteRemoved', C.L), fn: () => save({ myQuotes: before }, { toast: false }) } });
    }
  });

  /* sound */
  $('vol').oninput = () => $('vol').style.setProperty('--v', $('vol').value * 100 + '%');
  $('vol').onchange = () => save({ volume: Number($('vol').value) });
  $('test').onclick = () => chrome.runtime.sendMessage({ to: 'bg', action: 'chime', arg: { volume: Number($('vol').value), tone: C.S.tone } });
  $('tone').onchange = () => { save({ tone: $('tone').value }); chrome.runtime.sendMessage({ to: 'bg', action: 'chime', arg: { volume: C.S.volume, tone: $('tone').value } }); };

  /* phone alerts */
  $('topicCopy').onclick = async () => { try { await navigator.clipboard.writeText(C.S.ntfyTopic); toast(t('pCopied', C.L)); } catch (e) {} };
  $('topicNew').onclick = () => save({ ntfyTopic: newTopic() });
  $('phoneTest').onclick = async () => {
    $('phoneTest').disabled = true;
    const r = await ctx.send('phoneTest');
    $('phoneTest').disabled = false;
    toast(r && r.ok ? t('pSent', C.L) : t('pFail', C.L));
  };

  /* how long the wake-up call lasts, and how often the phone rings again */
  document.querySelectorAll('select[data-n]').forEach(el => el.onchange = () => save({ [el.dataset.n]: Number(el.value) }));
  $('serverForm').onsubmit = e => {
    e.preventDefault();
    const v = $('serverIn').value.trim() || 'https://ntfy.sh';
    let ok = false;
    try { ok = /^https?:$/.test(new URL(v).protocol) && /^https?:\/\//i.test(v); } catch (x) {}
    const m = $('serverMsg');
    if (!ok) { m.hidden = false; m.className = 'msg err'; m.textContent = t('pServerBad', C.L); return; }
    m.hidden = true;
    const base = ntfyBase({ ntfyServer: v }), old = ntfyBase(C.S);
    const done = () => {
      // Access to an old server of yours is no longer needed.
      if (old !== base && old !== 'https://ntfy.sh') chrome.permissions.remove({ origins: [new URL(old).origin + '/*'] }).catch(() => {});
      save({ ntfyServer: base }, { toast: false });
      toast(t('pServerOk', C.L));
    };
    if (base === 'https://ntfy.sh') { done(); return; }
    // Your own server: the browser asks once to allow sending to it.
    chrome.permissions.request({ origins: [new URL(base).origin + '/*'] }).then(ok => {
      if (ok) done(); else { m.hidden = false; m.className = 'msg err'; m.textContent = t('pServerPerm', C.L); }
    }).catch(() => { m.hidden = false; m.className = 'msg err'; m.textContent = t('pServerPerm', C.L); });
  };
  $('serverIn').oninput = () => { $('serverMsg').hidden = true; };

  /* your come-back messages */
  $('lineIn').oninput = () => { $('lineAdd').disabled = !$('lineIn').value.trim(); };
  $('lineForm').onsubmit = e => {
    e.preventDefault();
    const v = $('lineIn').value.replace(/\s+/g, ' ').trim();
    if (!v) { $('lineIn').focus(); return; }
    if (C.S.myLines.includes(v)) { toast(t('oLineDup', C.L)); return; }
    save({ myLines: [...C.S.myLines, v].slice(-50) });
    $('lineIn').value = ''; $('lineAdd').disabled = true; $('lineIn').focus();
  };

  /* timer on websites */
  $('overlayPos').onchange = () => save({ overlayPos: $('overlayPos').value });

  /* quotes */
  $('qIn').oninput = paintQCount;
  $('qlang').onchange = () => save({ quoteLang: $('qlang').value });
  $('qForm').onsubmit = e => {
    e.preventDefault();
    const q = $('qIn').value.trim().replace(/^["“”']+|["“”']+$/g, '').trim(), a = $('aIn').value.trim();
    if (!q) { $('qIn').focus(); return; }
    if (C.S.myQuotes.some(x => x.q === q)) { toast(t('oQuoteDup', C.L)); return; }
    save({ myQuotes: [...C.S.myQuotes, { q, a }] });
    $('qIn').value = $('aIn').value = '';
    paintQCount();
    $('qIn').focus();
  };

  /* is access to websites allowed? (for the timer on websites) */
  const checkSites = () => chrome.permissions.contains(ALL_SITES).then(ok => { sitesOK = ok; if (C.S) paint(C); });
  checkSites();
  chrome.permissions.onAdded.addListener(checkSites);
  chrome.permissions.onRemoved.addListener(checkSites);

  /* shortcuts */
  const loadKeys = () => chrome.commands.getAll().then(c => { commands = c; if (C.S) paintKeys(); });
  loadKeys();
  addEventListener('focus', loadKeys);
  $('keysChange').onclick = () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });

  /* general */
  $('lang').onchange = () => save({ lang: $('lang').value });
  $('clearStats').onclick = async () => {
    if (await ask(t('sResetStats', C.L), t('confirmStats', C.L), t('oClear', C.L))) { await chrome.storage.local.remove(['earned', 'newLook', 'away']); await chrome.storage.local.set({ stats: {}, settings: { ...C.S, look: 'classic' } }); toast(t('oCleared', C.L)); }
  };
  $('resetAll').onclick = async () => {
    if (!(await ask(t('sResetAll', C.L), t('confirmAll', C.L), t('oReset', C.L)))) return;
    // Your quotes and language stay. A running strict session keeps its locks.
    const fresh = { ...DEFAULT_SETTINGS, ...FRESH };
    const keep = { look: C.S.look, myQuotes: C.S.myQuotes, myLines: C.S.myLines, lang: C.S.lang, ntfyTopic: C.S.ntfyTopic, ntfyServer: C.S.ntfyServer };
    if (isLocked(C.S, C.ST)) Object.assign(keep, { sites: [...new Set([...DEFAULT_SETTINGS.sites, ...C.S.sites])], block: true, strict: true, parts: Object.keys(PARTS), allow: C.S.allow });
    const next = { ...fresh, ...keep };
    if (loosens(C.S, next) && !(await ctx.wait())) return;
    await chrome.storage.local.set({ settings: next });
    toast(t('oResetDone', C.L));
  };

  /* backup */
  $('exportBtn').onclick = async () => {
    const { settings = {}, stats = {}, earned = {} } = await chrome.storage.local.get(['settings', 'stats', 'earned']);
    const blob = new Blob([JSON.stringify({ app: 'pixel-pomodoro', version: 1, saved: new Date().toISOString(), settings, stats, earned }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `pixel-pomodoro-backup-${todayKey()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(t('expDone', C.L));
  };
  // A file picker closes the popup, so restoring happens in the full page.
  $('importBtn').onclick = () => {
    if (!ctx.full) { chrome.tabs.create({ url: chrome.runtime.getURL('app.html?full=1&at=backup#settings') }); window.close(); return; }
    $('importFile').click();
  };
  $('importFile').onchange = async () => {
    const f = $('importFile').files[0];
    $('importFile').value = '';
    if (!f) return;
    let data;
    try { data = cleanBackup(JSON.parse(await f.text())); } catch (e) { data = null; }
    if (!data) { toast(t('impBad', C.L)); return; }
    if (!(await ask(t('impAsk', C.L), t('impBody', C.L), t('impYes', C.L)))) return;
    const { stats = {}, earned = {} } = await chrome.storage.local.get(['stats', 'earned']);
    Object.assign(earned, data.earned);
    for (const [k, e] of Object.entries(data.stats)) if (!stats[k] || e.n > stats[k].n) stats[k] = e;
    let settings = { ...DEFAULT_SETTINGS, ...data.settings };
    if (isLocked(C.S, C.ST)) settings = { ...settings, block: true, strict: true, sites: [...new Set([...C.S.sites, ...settings.sites])], parts: [...new Set([...C.S.parts, ...settings.parts])], allow: C.S.allow };
    if (loosens(C.S, settings) && !(await ctx.wait())) return;
    await chrome.storage.local.set({ settings, stats, earned });
    toast(t('impDone', C.L));
  };
  if (q.get('at') === 'backup') setTimeout(() => {
    const r = $('importBtn').closest('.card');
    r.scrollIntoView({ block: 'center' });
    r.animate([{ background: 'rgba(255,194,102,.12)' }, { background: 'transparent' }], { duration: 1800 });
  }, 300);
}

// Arrow keys move between choices that sit side by side, the way they look on the screen.
function arrows(e, box, pick) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const all = [...box.querySelectorAll('button:not(:disabled)')], dir = document.documentElement.dir === 'rtl' && /Left|Right/.test(e.key) ? -step : step;
  if (all.length) pick(all[(all.indexOf(document.activeElement) + dir + all.length) % all.length]);
}

function openSection(v, byHand) {
  sec = v;
  document.querySelectorAll('.panel').forEach(p => { p.hidden = p.dataset.sec !== v; });
  document.querySelectorAll('#snav button').forEach(b => { const on = b.dataset.sec === v; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  if (!byHand) return;
  sessionStorage.setItem('section', v);
  C.$('views').scrollTop = 0;
  if (C.full) scrollTo(0, 0);
}

const levelOf = (p, s = C.S) => coveredBy(s.sites, PARTS[p].site) ? 'block' : s.parts.includes(p) ? 'short' : 'open';
function atLevel(p, level) {
  const { site } = PARTS[p], { sites, parts } = C.S;
  if (level === 'block') return { sites: [...sites.filter(d => !d.endsWith('.' + site)), site] };
  return { sites: sites.filter(d => !coveredBy([d], site)), parts: level === 'short' ? [...parts.filter(x => x !== p), p] : parts.filter(x => x !== p) };
}

// A long random topic name, so nobody can guess it and read or send your alerts.
function newTopic() {
  const a = 'abcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(14));
  return 'pixel-pomodoro-' + [...r].map(x => a[x % a.length]).join('');
}

// Keeps only known settings with the right types, so a bad file can't break the app.
function cleanBackup(raw) {
  if (!raw || raw.app !== 'pixel-pomodoro' || typeof raw.settings !== 'object' || typeof raw.stats !== 'object') return null;
  const s = {};
  for (const [k, def] of Object.entries(DEFAULT_SETTINGS)) {
    const v = raw.settings[k];
    if (v === undefined) continue;
    if (LIMITS[k]) { if (Number.isFinite(v)) s[k] = Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], Math.round(v))); }
    else if (k === 'sites') { if (Array.isArray(v)) s.sites = [...new Set(v.map(normDomain).filter(Boolean))].slice(0, 500); }
    else if (k === 'parts') { if (Array.isArray(v)) s.parts = Object.keys(PARTS).filter(p => v.includes(p)); }
    else if (k === 'allow') { if (Array.isArray(v)) s.allow = v.map(cleanAllow).filter(Boolean).slice(0, 100); }
    else if (k === 'myQuotes') { if (Array.isArray(v)) s.myQuotes = v.filter(x => x && typeof x.q === 'string' && x.q.trim()).slice(0, 200).map(x => ({ q: x.q.slice(0, 240), a: typeof x.a === 'string' ? x.a.slice(0, 60) : '' })); }
    else if (CHOICES[k]) { if (CHOICES[k].includes(v)) s[k] = v; }
    else if (k === 'myLines') { if (Array.isArray(v)) s.myLines = [...new Set(v.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 140)))].slice(0, 50); }
    else if (k === 'ntfyServer') { if (typeof v === 'string') s.ntfyServer = ntfyBase({ ntfyServer: v }); }
    else if (k === 'volume') { if (Number.isFinite(v)) s.volume = Math.min(1, Math.max(0, v)); }
    else if (typeof v === typeof def) s[k] = v;
  }
  const stats = {};
  for (const [k, e] of Object.entries(raw.stats)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !e || !Number.isFinite(e.n) || !Number.isFinite(e.ms) || e.n < 0) continue;
    const x = { n: Math.round(e.n), ms: Math.max(0, e.ms) };
    if (e.golden) { x.golden = true; if (Number.isFinite(e.goal)) x.goal = e.goal; }
    if (e.tasks && typeof e.tasks === 'object') x.tasks = Object.fromEntries(Object.entries(e.tasks).filter(([n, c]) => typeof n === 'string' && Number.isFinite(c)).slice(0, 50).map(([n, c]) => [n.slice(0, 60), c]));
    stats[k] = x;
  }
  const earned = {};
  for (const m of MILES) if (raw.earned && Number.isFinite(raw.earned[m.id])) earned[m.id] = raw.earned[m.id];
  return { settings: s, stats, earned };
}

// An allowed page from a backup is read again from its address, so it can't hold anything unexpected.
function cleanAllow(a) {
  if (!a || typeof a.v !== 'string' || !['video', 'list', 'page'].includes(a.k)) return null;
  const url = a.k === 'video' ? 'https://youtube.com/watch?v=' + a.v : a.k === 'list' ? 'https://youtube.com/playlist?list=' + a.v : 'https://' + a.v;
  const ok = allowFor(url).find(x => x.k === a.k && x.v === a.v);
  return ok && { ...ok, until: /^\d{4}-\d{2}-\d{2}$/.test(a.until) ? a.until : '', t: typeof a.t === 'string' ? a.t.slice(0, 80) : '' };
}

// Fills a dropdown in the current language and selects the saved value.
function fillSelect(el, values, label, cur) {
  const html = values.map(v => `<option value="${v}">${C.esc(label(v))}</option>`).join('');
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  el.value = String(values.includes(cur) ? cur : values[0]);
}

function setMsg(text, kind) { const m = C.$('addMsg'); m.hidden = !text; m.textContent = text || ''; m.className = 'msg ' + (kind || ''); }

function addSite(raw) {
  const d = normDomain(raw);
  if (!d) { setMsg(t('sBadSite', C.L), 'err'); return false; }
  const c = covered(d);
  if (c) { setMsg(c === d ? t('oAlready', C.L, { d }) : t('oCovered', C.L, { d, c }), 'info'); return true; }
  // Adding a parent domain replaces the subdomains it now covers.
  lastAdded = d;
  // These have their own row above, so say where it went.
  if (BIG.includes(d)) setMsg(t('oBigAdded', C.L, { d: NAMES[Object.keys(PARTS).find(p => PARTS[p].site === d)] }), 'info'); else setMsg('');
  C.save({ sites: [...C.S.sites.filter(x => !x.endsWith('.' + d)), d] });
  return true;
}

function paintStep(st) {
  const { S, L } = C, k = st.dataset.k, [lo, hi] = LIMITS[k], inp = st.querySelector('input'), [minus, plus] = st.querySelectorAll('button');
  if (document.activeElement !== inp) inp.value = S[k];
  minus.disabled = S[k] <= lo; plus.disabled = S[k] >= hi;
  const name = t(STEP_LBL[k], L);
  inp.setAttribute('aria-label', name);
  minus.setAttribute('aria-label', name + ' −'); plus.setAttribute('aria-label', name + ' +');
}

function paintQCount() {
  const n = C.$('qIn').value.trim().length;
  C.$('qAdd').disabled = n === 0;
  C.$('qCount').textContent = n ? `${n} / 240` : '';
}

function paintKeys() {
  const { $, L, esc } = C;
  const name = { _execute_action: 'kOpen', 'toggle-timer': 'kToggle' };
  setHTML($('keys'), commands.filter(c => name[c.name]).map(c =>
    `<div class="key"><span>${esc(t(name[c.name], L))}</span>${c.shortcut ? `<kbd>${esc(c.shortcut)}</kbd>` : `<kbd class="none">${esc(t('kNotSet', L))}</kbd>`}</div>`).join('')
    + `<div class="key"><span>${esc(t('kSpace', L))}</span><kbd>${esc(t('kSpaceKey', L))}</kbd></div>`);
}

export function paint(ctx) {
  const { $, S, ST, L, esc } = ctx;
  const locked = isLocked(S, ST);

  document.querySelectorAll('.step').forEach(paintStep);
  $('applyNote').hidden = ST.status === 'idle';
  document.querySelectorAll('[data-s]').forEach(el => { el.checked = !!S[el.dataset.s]; });

  $('lockNote').hidden = !locked;
  $('blockSw').disabled = locked && S.block;
  $('blockRow').classList.toggle('off', locked && S.block);
  const level = S.strict ? 'strict' : S.wait ? 'wait' : 'easy';
  $('leave').querySelectorAll('button').forEach(b => { const on = b.dataset.l === level; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; b.disabled = locked; });
  $('leaveHint').textContent = t({ easy: 'lEasyHint', wait: 'lWaitHint', strict: 'sStrictHint' }[level], L);

  $('blockOnly').classList.toggle('off', !S.block);
  $('parts').querySelectorAll('.seg').forEach(g => {
    const p = g.dataset.part, now = levelOf(p);
    g.querySelectorAll('button').forEach(b => {
      const l = b.dataset.l, on = l === now;
      b.textContent = t(l === 'short' ? (p === 'shorts' ? 'lvShorts' : 'lvReels') : l === 'open' ? 'lvOpen' : 'lvBlock', L);
      b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1;
      b.disabled = locked && !on && loosens(S, { ...S, ...atLevel(p, l) });
    });
  });
  const allowed = liveAllow(S);
  setHTML($('allow'), allowed.length
    ? allowed.map(a => `<div class="qi"><p dir="auto">${esc(allowName(a, L))}<small>${esc(t(a.until ? 'untilToday' : 'untilAlways', L))}</small></p><button class="ic" data-rma="${esc(a.k + a.v)}" aria-label="${esc(t('remove', L))}" title="${esc(t('remove', L))}">${X}</button></div>`).join('')
    : `<span class="empty">${esc(t('oNoAllow', L))}</span>`);
  $('allowIn').disabled = $('allowForm').querySelector('button').disabled = locked;

  const others = S.sites.filter(d => !BIG.includes(d));
  $('siteCount').textContent = others.length || '';
  setHTML($('sites'), others.length
    ? others.map(d => `<span class="chip${d === lastAdded ? ' new' : ''}">${fav(d)}<span>${esc(d)}</span>${locked ? '' : `<button class="x" data-rm="${esc(d)}" aria-label="${esc(t('remove', L) + ' ' + d)}" title="${esc(t('remove', L))}">${X}</button>`}</span>`).join('')
    : `<span class="empty">${esc(t('none', L))}</span>`);
  lastAdded = null;
  const left = SUGGESTED.filter(d => !covered(d) && !BIG.includes(d)), shown = allSuggested ? left : left.slice(0, 6);
  setHTML($('suggest'), left.length
    ? shown.map(d => `<button class="chip add" data-add="${esc(d)}">${PLUS}${esc(d)}</button>`).join('') + (left.length > shown.length ? `<button class="chip add" id="suggestAll">${esc(t('sSuggestAll', L, { n: left.length - shown.length }))}</button>` : '')
    : `<span class="empty">${esc(t('oAllAdded', L))}</span>`);
  findIcons();

  $('vol').value = S.volume; $('vol').style.setProperty('--v', S.volume * 100 + '%');
  fold($('volRow'), S.sound); fold($('toneRow'), S.sound); // choices of a switch that is off stay out of the way

  fillSelect($('tone'), TONES, v => t('tone_' + v, L), S.tone);
  fillSelect($('remindAt'), CHOICES.remindAt, m => new Date(2020, 0, 1, 0, m).toLocaleTimeString(L === 'ar' ? 'ar-EG-u-nu-latn' : undefined, { hour: 'numeric', minute: '2-digit' }), S.remindAt);
  fold($('remindRow'), S.remind);

  fold($('phoneSetup'), S.phone); fold($('phoneMore'), S.phone);
  $('topic').textContent = S.ntfyTopic;
  fillSelect($('wakeFor'), CHOICES.wakeFor, n => t('nMin', L, { n }), S.wakeFor);
  fillSelect($('phoneEvery'), CHOICES.phoneEvery, n => n === 0 ? t('pNever', L) : n === 1 ? t('pEvery1', L) : t('pEvery', L, { n }), S.phoneEvery);
  fillSelect($('phoneMax'), CHOICES.phoneMax, n => n === 1 ? t('pTimes1', L) : t('pTimes', L, { n }), S.phoneMax);
  fold($('wakeForRow'), S.wake);
  $('phoneMax').disabled = !S.phoneEvery;
  if (document.activeElement !== $('serverIn')) $('serverIn').value = ntfyBase(S) === 'https://ntfy.sh' ? '' : ntfyBase(S);
  setHTML($('myLines'), S.myLines.length
    ? S.myLines.map((l, i) => `<div class="qi"><p dir="auto">${esc(l)}</p><button class="ic" data-rml="${i}" aria-label="${esc(t('remove', L))}" title="${esc(t('remove', L))}">${X}</button></div>`).join('')
    : `<span class="empty">${esc(t('oNoLines', L))}</span>`);
  fold($('onlyMineRow'), !!S.myLines.length);

  const overlayOn = S.overlay && sitesOK;
  $('overlaySw').checked = overlayOn;
  $('overlayAsk').hidden = sitesOK;
  $('overlayPos').value = S.overlayPos;
  fold($('posRow'), overlayOn);

  $('qlang').value = S.quoteLang; $('lang').value = S.lang;
  setHTML($('myq'), S.myQuotes.length
    ? S.myQuotes.map((q, i) => `<div class="qi"><p dir="auto">${esc(q.q)}${q.a ? `<small>— ${esc(q.a)}</small>` : ''}</p><button class="ic" data-rmq="${i}" aria-label="${esc(t('remove', L))}" title="${esc(t('remove', L))}">${X}</button></div>`).join('')
    : `<span class="empty">${esc(t('oNoQuotes', L))}</span>`);
  paintQCount();
  paintKeys();
}
