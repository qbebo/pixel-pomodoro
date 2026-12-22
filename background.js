import { getAll, phaseDuration, timeLeft, progress, blockRules, blockHit, allowRegex, isLocked, needsWait, PARTS, FRESH, normDomain, matchesSite, todayKey, streaks, milestones, openLooks, lookOf, LOOKS, canAddTime, canFlow, breakAct, MORE, fmtBadge, ntfyBase, ALL_SITES } from './src/core.js';
import { t, tList, langOf, wakeLines } from './src/i18n.js';
import { LOOK_ART, CUP } from './src/sprites.js';
import { iconFor } from './src/icon.js';
import { noteIcon } from './src/notes.js';

const BLOCKED = chrome.runtime.getURL('blocked.html');
const APP = chrome.runtime.getURL('app.html');

// One change at a time, so two quick clicks never fight over the state.
let chain = Promise.resolve();
const queue = fn => (chain = chain.then(fn, fn));

// The latest settings and state, kept for the once-a-second badge update.
let cache = null;

/* ---------- coming back from breaks ---------- */
// `wake` in storage is set when a break ends while you are away from the computer:
// { since, n (chimes so far), pushes (phone alerts sent), quiet (you came back, or it gave up) }.
let idleOverride = null;
self.__ppTest = { idle: v => { idleOverride = v; }, leave: (s, ago) => onLeave(s, ago), remind: () => queue(remindCheck), icon: noteIcon }; // lets the automated tests pretend you are away
const awayNow = async () => (idleOverride || await chrome.idle.queryState(60)) !== 'active';
const pick = list => list[Math.floor(Math.random() * list.length)];

// Sends an alert to the ntfy app on your phone. Only the alert text leaves the computer.
async function phone(s, title, message, priority = 4) {
  if (!s.phone || !s.ntfyTopic) return false;
  try {
    const r = await fetch(ntfyBase(s) + '/', { method: 'POST', body: JSON.stringify({ topic: s.ntfyTopic, title, message, priority, tags: ['tomato'] }) });
    return r.ok;
  } catch (e) { return false; }
}

async function setState(state) { await chrome.storage.local.set({ state }); }

// The next suggestion, for the kind of break that comes.
const turn = (st, to) => ({ idea: (st.idea || 0) + (to === 'short' ? 1 : 0), treat: (st.treat || 0) + (to === 'long' ? 1 : 0) });

function next(state, s, completed, now) {
  let { phase, cycle } = state;
  let to;
  if (state.extra) to = state.extra; // the 5 extra minutes are over: on to the break that was waiting
  else if (phase === 'focus') {
    if (completed) cycle++;
    to = completed && cycle > 0 && cycle % s.interval === 0 ? 'long' : 'short';
  } else {
    if (phase === 'long') cycle = 0;
    to = 'focus';
  }
  const auto = to === 'focus' ? s.autoFocus : s.autoBreak;
  const duration = phaseDuration(to, s);
  return { ...state, extra: '', ...turn(state, phase === 'focus' && !state.extra ? to : ''), sid: now, doneAt: phase === 'focus' && completed && !state.extra ? now : 0, phase: to, cycle, duration, remaining: 0, status: auto ? 'running' : 'idle', endAt: auto ? now + duration : 0, snoozed: to === 'focus' ? !!state.snoozed : false };
}

// The order of your last tasks, for the list under the work field.
async function rememberTask(task) {
  if (!task) return;
  const { recent = [] } = await chrome.storage.local.get('recent');
  await chrome.storage.local.set({ recent: [task, ...recent.filter(x => x !== task)].slice(0, 8) });
}

// Leaving a session early keeps its minutes as focus time, from the first full one. It is not a tomato.
async function keepMinutes(st, s, now) {
  const ms = (st.duration || phaseDuration('focus', s)) - timeLeft(st, s, now);
  if (st.phase !== 'focus' || st.status === 'idle' || ms < 60000) return 0;
  const { stats } = await getAll(), k = todayKey(), e = stats[k] || { n: 0, ms: 0 };
  e.ms += ms; stats[k] = e;
  await chrome.storage.local.set({ stats });
  await rememberTask(st.task);
  return ms;
}

// For a moment after Skip, Reset or End break you can go back to exactly where you were.
const UNDO = 30000;
async function undoLeave(st, now) {
  const { undo: u } = await chrome.storage.session.get('undo');
  if (!u || u.sid !== st.sid || now - u.at > UNDO) return false;
  await chrome.storage.session.remove('undo');
  if (u.ms) {
    const { stats } = await getAll(), e = stats[u.day];
    if (e) { e.ms = Math.max(0, e.ms - u.ms); if (!e.n && !e.ms) delete stats[u.day]; await chrome.storage.local.set({ stats }); }
  }
  await setState(u.state.status === 'running' ? { ...u.state, endAt: now + u.left } : u.state);
  return true;
}

async function command(action, arg) {
  const { settings: s, state: st } = await getAll();
  const now = Date.now();
  const locked = isLocked(s, st);
  let n = { ...st };

  if (action === 'toggle') action = st.status === 'running' ? 'pause' : 'start';

  if (action === 'back') action = st.status === 'idle' && st.phase === 'focus' ? 'start' : 'none';
  if (action === 'none') return true;
  if (action === 'undo') return undoLeave(st, now);
  if (action === 'snooze') {
    if (st.snoozed || st.status !== 'idle' || st.phase !== 'focus') return false;
    const d = 5 * 60000;
    await setState({ ...st, phase: 'short', status: 'running', duration: d, endAt: now + d, remaining: 0, snoozed: true });
    return true;
  }

  if (action === 'start') {
    if (st.phase === 'focus') n.snoozed = false;
    if (st.status === 'idle') { n.sid = now; n.doneAt = 0; n.duration = phaseDuration(st.phase, s); n.endAt = now + n.duration; n.status = 'running'; }
    else if (st.status === 'paused') { n.endAt = now + st.remaining; n.status = 'running'; }
    else return false;
  } else if (action === 'pause') {
    if (locked || st.status !== 'running') return false;
    n.remaining = Math.max(0, st.endAt - now); n.status = 'paused';
  } else if (action === 'reset') {
    if (locked || (needsWait(s, st, now) && arg !== 'waited')) return false;
    n = { ...st, sid: now, phase: st.extra || st.phase, extra: '', doneAt: 0, status: 'idle', endAt: 0, remaining: 0, duration: 0 };
  } else if (action === 'more') {
    if (!canAddTime(s, st)) return false;
    n.duration += MORE;
    if (st.status === 'running') n.endAt += MORE; else n.remaining += MORE;
    if (st.phase !== 'focus') n.snoozed = true;
  } else if (action === 'flow') {
    if (!canFlow(st, now)) return false;
    n = { ...st, phase: 'focus', extra: st.phase, status: 'running', sid: now, doneAt: 0, duration: MORE, endAt: now + MORE, remaining: 0 };
  } else if (action === 'skip') {
    if (locked || (needsWait(s, st, now) && arg !== 'waited')) return false;
    n = next(st, s, false, now);
  } else if (action === 'phase') {
    if (st.status !== 'idle' || !['focus', 'short', 'long'].includes(arg)) return false;
    // Picking a break by hand brings the next suggestion too.
    if (arg !== st.phase) Object.assign(n, turn(st, arg));
    n.phase = arg;
  } else if (action === 'task') {
    n.task = String(arg || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (n.task === st.task) return true;
  } else return false;

  if (['skip', 'reset'].includes(action) && st.status !== 'idle') {
    const ms = await keepMinutes(st, s, now);
    await setState(n);
    await chrome.storage.session.set({ undo: { state: st, left: timeLeft(st, s, now), sid: n.sid, at: now, ms, day: todayKey(new Date(now)) } });
    return { kept: ms };
  }
  await setState(n);
  return true;
}

// Called when the clock reaches zero.
async function finishPhase() {
  const { settings: s, state: st, stats, earned } = await getAll();
  const now = Date.now();
  if (st.status !== 'running' || st.endAt > now + 1500) return;

  let goalHit = false, badges = [];
  if (st.phase === 'focus' && st.extra) {
    // Extra minutes count as focus time, not as another tomato.
    const k = todayKey(), e = stats[k] || { n: 0, ms: 0 };
    e.ms += st.duration; stats[k] = e;
    await chrome.storage.local.set({ stats });
  } else if (st.phase === 'focus') {
    const k = todayKey(), e = stats[k] || { n: 0, ms: 0 };
    const before = new Set(milestones(stats, earned).filter(m => m.done).map(m => m.id));
    e.n++; e.ms += st.duration || phaseDuration('focus', s);
    if (st.task) { e.tasks = e.tasks || {}; e.tasks[st.task] = (e.tasks[st.task] || 0) + 1; }
    if (!e.golden && e.n >= s.goal) { e.golden = true; e.goal = s.goal; goalHit = true; }
    stats[k] = e;
    // Keep about a year of history.
    const keys = Object.keys(stats).sort();
    while (keys.length > 400) delete stats[keys.shift()];
    const all = milestones(stats, earned).filter(m => m.done);
    badges = all.filter(m => !before.has(m.id));
    for (const m of all) earned[m.id] = earned[m.id] || now;
    const look = Object.keys(LOOKS).filter(l => badges.some(m => m.id === LOOKS[l])).pop();
    await chrome.storage.local.set({ stats, earned, ...(look ? { newLook: { look } } : {}) });
  }

  if (st.phase === 'focus') await rememberTask(st.task);

  let n = next(st, s, true, now);
  // A break ended while you were away: wait for you instead of counting focus you are not doing,
  // and start the wake-up call.
  if (st.phase !== 'focus' && s.wake && await awayNow()) {
    n = { ...n, status: 'idle', endAt: 0 };
    await chrome.storage.local.set({ state: n, wake: { since: now, n: 0, pushes: 1, quiet: false, last: now } });
    wakeUp(s);
    return;
  }
  await setState(n);
  alertUser(st, n, s, goalHit ? streaks(stats).cur : 0, badges);
}

async function wakeUp(s) {
  const L = langOf(s);
  note('pp-wake', 'clock', { title: t('wT', L), message: pick(wakeLines(s, L)), priority: 2, requireInteraction: true });
  if (s.sound) chime('wake', Math.max(0.4, s.volume));
  phone(s, t('wT', L), pick(wakeLines(s, L)), 5);
  openApp('back', true);
}

async function alertUser(ended, n, s, goalStreak, badges = []) {
  const L = langOf(s);
  // A new badge, and an idea for the break, are extra words in the note you already get. They never get their own.
  const badge = badges.length ? ' ' + t('nBadge', L, { b: t('mile_' + badges[badges.length - 1].id, L) }) : '';
  const idea = n.phase !== 'focus' ? ' ' + tList('say_' + breakAct(n), L)[0] : '';
  const buttons = canFlow(n) ? [{ title: t('flowBtn', L) }] : [];
  const task = ended.phase === 'focus' && ended.task ? ended.task + ' · ' : '';
  if (goalStreak) {
    if (s.notify) notify('goal', t('nGoalT', L), task + t(goalStreak > 1 ? 'nGoalStreak' : 'nGoalB', L, { n: s.goal, d: goalStreak }) + badge + idea, buttons);
    if (s.sound) chime('goal', s.volume);
    return;
  }
  if (s.notify) {
    const wasFocus = ended.phase === 'focus', m = Math.round(n.duration / 60000);
    const title = wasFocus ? t('nFocusT', L) : t('nBreakT', L);
    const body = wasFocus
      ? (n.status === 'running' ? t('nFocusAuto', L, { m }) : t('nFocusB', L, { m }))
      : (n.status === 'running' ? t('nBreakAuto', L) : t('nBreakB', L));
    notify(wasFocus ? 'done' : 'clock', title, task + body + badge + idea, buttons);
  }
  if (s.sound) chime(ended.phase === 'focus' ? 'focus' : 'break', s.volume);
}

// One timer notification at a time: a new one replaces the old one instead of piling up.
const note = async (id, kind, more) => chrome.notifications.create(id, { type: 'basic', iconUrl: await noteIcon(kind), ...more });
const notify = (kind, title, message, buttons = []) => note('pp-phase', kind, { title, message, priority: 2, buttons });

/* ---------- the hidden page: chime and the one-second beat ---------- */

let creating = null;
async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  creating = creating || chrome.offscreen.createDocument({
    url: 'offscreen.html', reasons: ['AUDIO_PLAYBACK', 'WORKERS'],
    justification: 'Plays the timer chime and runs a one-second clock for the toolbar countdown.'
  }).finally(() => { creating = null; });
  await creating;
}

async function chime(kind, volume, tone) {
  tone = tone || (cache || await getAll()).settings.tone;
  try { await ensureOffscreen(); await chrome.runtime.sendMessage({ to: 'offscreen', kind, volume, tone }); } catch (e) {}
}

async function setTicking(on) {
  try {
    if (on) await ensureOffscreen();
    else if (!(await chrome.offscreen.hasDocument())) return;
    await chrome.runtime.sendMessage({ to: 'offscreen', tick: on });
  } catch (e) {}
}

/* ---------- toolbar badge and icon ---------- */

let lastBadge = null, lastIcon = null;

function paintLive(s, st) {
  const now = Date.now(), L = langOf(s), live = st.status !== 'idle';
  const text = live ? fmtBadge(timeLeft(st, s, now)) : '';
  const paused = st.status === 'paused';
  const key = text + '|' + st.phase + '|' + st.status;
  if (key !== lastBadge) {
    lastBadge = key;
    chrome.action.setBadgeText({ text });
    const focus = st.phase === 'focus';
    chrome.action.setBadgeBackgroundColor({ color: paused ? '#6E625A' : focus ? '#E2392C' : '#2DB385' });
    chrome.action.setBadgeTextColor?.({ color: '#FFFFFF' });
    const phase = t(st.phase, L);
    chrome.action.setTitle({ title: live
      ? (st.task ? st.task + ' · ' : '') + (paused ? t('paused', L) + ' · ' : '') + t('tipLeft', L, { p: phase, t: text })
      : t('appName', L) });
  }
  // The icon ripens with the timer, like the big tomato.
  if (!live) {
    if (lastIcon !== 'rest') { lastIcon = 'rest'; chrome.action.setIcon({ path: { 16: 'icons/16.png', 32: 'icons/32.png', 48: 'icons/48.png' } }).catch(() => {}); }
    return;
  }
  const look = cache ? lookOf(s, cache.stats, cache.earned) : 'classic';
  const art = st.phase === 'focus' ? LOOK_ART[look] : CUP;
  const p = progress(st, s, now);
  const filled = Math.floor(p * art.px.length);
  const ikey = st.phase + filled + st.status + look;
  if (ikey !== lastIcon) {
    lastIcon = ikey;
    chrome.action.setIcon({ imageData: iconFor(art, p, paused) }).catch(() => {});
  }
}

let warnedFor = null;

async function onTick() {
  if (!cache) { cache = await getAll(); cache.wake = (await chrome.storage.local.get('wake')).wake || null; }
  const { settings: s, state: st, wake } = cache, now = Date.now(), L = langOf(s);
  if (st.status === 'running' && st.endAt <= now) { queue(finishPhase); return; }
  paintLive(s, st);

  // One minute before a break ends: time to get up.
  const left = st.endAt - now;
  if (s.warn1 && st.status === 'running' && st.phase !== 'focus' && st.duration > 90000 && left <= 60000 && left > 1000) {
    if (warnedFor === null) warnedFor = (await chrome.storage.session.get('warnedFor')).warnedFor || 0;
    if (warnedFor !== st.endAt) {
      warnedFor = st.endAt; chrome.storage.session.set({ warnedFor });
      if (s.notify) note('pp-warn', 'tea', { title: t('nWarnT', L), message: t('nWarnB', L), priority: 2 });
      if (s.sound) chime('warn', s.volume);
      phone(s, t('nWarnT', L), t('nWarnB', L), 4);
    }
  }

  // The wake-up call: the chime repeats every 15 seconds and gets louder for as long as you chose,
  // and the phone rings again on your schedule, until you are back at the computer.
  if (wake && !wake.quiet) {
    const away = now - wake.since;
    const chiming = away <= (s.wakeFor || 10) * 60000;
    const every = s.phone && s.ntfyTopic ? (s.phoneEvery || 0) * 60000 : 0;
    const morePhone = every > 0 && wake.pushes - 1 < (s.phoneMax || 3);
    if (!chiming && !morePhone) { cache.wake = { ...wake, quiet: true }; chrome.storage.local.set({ wake: cache.wake }); }
    else {
      let w = wake;
      if (chiming && now - w.last >= 15000) {
        w = { ...w, last: now, n: w.n + 1 };
        if (s.sound) chime('wake', Math.min(1, Math.max(0.4, s.volume) + w.n * 0.08));
      }
      if (morePhone && away >= w.pushes * every) {
        const lastCall = w.pushes === (s.phoneMax || 3);
        w = { ...w, pushes: w.pushes + 1 };
        phone(s, t(lastCall ? 'wStill2' : 'wStill', L), pick(wakeLines(s, L)), 5);
      }
      if (w !== wake) { cache.wake = w; chrome.storage.local.set({ wake: w }); }
    }
  }
  if (st.status !== 'running' && !(cache.wake && !cache.wake.quiet)) setTicking(false);
}

// Turns blocking, the badge and the timers on or off to match the current state.
async function sync() {
  const all = await getAll(), { settings: s, state: st } = all;
  all.wake = (await chrome.storage.local.get('wake')).wake || null;
  cache = all;
  const rules = blockRules(s, st);
  const old = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: old.map(r => r.id), addRules: netRules(rules) });

  for (const tab of await chrome.tabs.query({})) {
    if (rules && blockHit(tab.url, rules)) chrome.tabs.update(tab.id, { url: BLOCKED + '#' + tab.url }).catch(() => {});
    else remember(tab.id, tab.url, s);
  }

  // Only the timer's own alarms: the daily reminder keeps its own.
  await Promise.all([chrome.alarms.clear('phase'), chrome.alarms.clear('badge')]);
  if (st.status === 'running') {
    // The beat from the hidden page ends the phase on the second. The alarms are a backup
    // in case the browser shuts that page down.
    chrome.alarms.create('phase', { when: Math.max(st.endAt, Date.now() + 1000) });
    chrome.alarms.create('badge', { periodInMinutes: 0.5 });
  }
  paintLive(s, st);
  await setTicking(st.status === 'running' || !!(all.wake && !all.wake.quiet));
}

/* ---------- blocked sites ---------- */

// The browser's own rules, which stop a page before it loads. Allowed pages win over blocked sites.
function netRules(r) {
  if (!r) return [];
  const main = { resourceTypes: ['main_frame'] }, rules = [];
  const add = (type, priority, condition) => rules.push({ id: rules.length + 1, priority, action: { type }, condition: { ...condition, ...main } });
  if (r.sites.length) add('block', 1, { requestDomains: r.sites });
  for (const p of r.parts) add('block', 1, { regexFilter: PARTS[p].re });
  for (const a of r.allow) add('allow', 2, { regexFilter: allowRegex(a), isUrlFilterCaseSensitive: true });
  return rules;
}

// The last open page of each tab, on sites that are only partly closed, so "Back to work" returns to the
// lecture and not to the Short that was just blocked. Kept in memory only, never saved to disk.
let last = null;
const lastPages = async () => last = last || (await chrome.storage.session.get('last')).last || {};
async function remember(id, url, s) {
  if (!/^https?:/.test(url || '') || !matchesSite(url, [...Object.values(PARTS).map(p => p.site), ...s.sites])) return;
  const all = await lastPages();
  if (all[id] !== url) { all[id] = url; chrome.storage.session.set({ last: all }); }
}
chrome.tabs.onRemoved.addListener(async id => {
  const all = await lastPages();
  if (all[id]) { delete all[id]; chrome.storage.session.set({ last: all }); }
});

// The rules above stop a page from loading. Here the tab is sent to the block page with its quote. This also
// catches moves inside a page (from a video to a Short), which never reach the network.
// It needs only the tabs permission, not access to the sites themselves.
chrome.tabs.onUpdated.addListener(async (id, info, tab) => {
  const { settings: s, state: st } = cache || await getAll();
  if (info.title) nameAllowed(tab.url, info.title, s);
  const url = info.url || (info.status === 'loading' ? tab.url : '');
  if (!url || !/^https?:/.test(url)) return;
  if (blockHit(url, blockRules(s, st))) chrome.tabs.update(id, { url: BLOCKED + '#' + url }).catch(() => {});
  else remember(id, url, s);
});

// An allowed page gets its real title the first time it opens, so the list in settings is readable.
function nameAllowed(url, title, s) {
  title = title.replace(/^\(\d+\) /, '').replace(/ - YouTube$/, '').trim();
  if (!title || title === 'YouTube' || /^[\w.-]+\/|^https?:/.test(title)) return;
  if (!s.allow.some(a => !a.t && new RegExp(allowRegex(a)).test(url))) return;
  queue(async () => {
    const { settings } = await getAll();
    settings.allow = settings.allow.map(a => !a.t && new RegExp(allowRegex(a)).test(url) ? { ...a, t: title.slice(0, 80) } : a);
    await chrome.storage.local.set({ settings });
  });
}

/* ---------- the timer on websites ---------- */
// It runs only after the person turns it on and allows access to websites.
async function syncOverlay() {
  const { settings: s } = await getAll();
  const want = s.overlay && await chrome.permissions.contains(ALL_SITES);
  const has = (await chrome.scripting.getRegisteredContentScripts({ ids: ['overlay'] })).length > 0;
  if (want && !has) {
    await chrome.scripting.registerContentScripts([{ id: 'overlay', matches: ALL_SITES.origins, js: ['overlay.js'], runAt: 'document_idle', persistAcrossSessions: true }]);
    injectOverlay();
  } else if (!want && has) await chrome.scripting.unregisterContentScripts({ ids: ['overlay'] });
}
chrome.permissions.onAdded.addListener(() => queue(syncOverlay));
chrome.permissions.onRemoved.addListener(() => queue(syncOverlay));

/* ---------- opening the app ---------- */

async function openApp(view = 'timer', loud = false) {
  const url = APP + '?full=1#' + view;
  const [tab] = await chrome.tabs.query({ url: APP + '*' });
  let win;
  if (tab) {
    await chrome.tabs.update(tab.id, { active: true, url });
    win = tab.windowId;
  } else {
    // Open it in a normal browser window; with none open (Brave running in the background), make one.
    const wins = await chrome.windows.getAll({ windowTypes: ['normal'] });
    const target = wins.find(w => w.focused) || wins[0];
    if (target) win = (await chrome.tabs.create({ windowId: target.id, url, active: true })).windowId;
    else { await chrome.windows.create({ url, focused: true, state: 'maximized' }); return; }
  }
  // Bring the window to the front, even when it was minimised, and flash it in the taskbar.
  try {
    const w = await chrome.windows.get(win);
    if (w.state === 'minimized') await chrome.windows.update(win, { state: loud ? 'maximized' : 'normal' });
    await chrome.windows.update(win, { focused: true, drawAttention: loud });
  } catch (e) {}
}

/* ---------- events ---------- */

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.to !== 'bg') return;
  if (msg.action === 'tick') { onTick(); return; }
  if (msg.action === 'chime') { chime('focus', Number(msg.arg.volume) || 0.6, msg.arg.tone).then(() => reply({ ok: true })); return true; }
  if (msg.action === 'phoneTest') {
    getAll().then(({ settings: s }) => phone({ ...s, phone: true }, t('appName', langOf(s)), t('pTestMsg', langOf(s)), 4)).then(ok => reply({ ok }));
    return true;
  }
  if (msg.action === 'away') { queue(() => answerAway(msg.arg)).then(() => reply({ ok: true })); return true; }
  if (msg.action === 'sync') { queue(sync).then(() => reply({ ok: true })); return true; }
  if (msg.action === 'lastPage') {
    Promise.all([lastPages(), getAll()]).then(([all, { settings: s, state: st }]) => {
      const url = sender.tab && all[sender.tab.id];
      reply({ url: url && !blockHit(url, blockRules(s, st)) ? url : '' });
    });
    return true;
  }
  if (msg.action === 'open') { openApp(msg.arg).then(() => reply({ ok: true })); return true; }
  // Reply only after blocking matches the new state, so a site opened right after is handled correctly.
  queue(async () => {
    const ok = await command(msg.action, msg.arg);
    // Any real move (start, back, snooze, reset...) ends the wake-up call.
    if (ok && !['task', 'more'].includes(msg.action)) { await chrome.storage.local.remove('wake'); chrome.notifications.clear('pp-wake'); }
    // Once you start or skip ahead, the old "time's up" notes are done with.
    if (ok && ['start', 'skip', 'back', 'snooze', 'flow'].includes(msg.action)) { chrome.notifications.clear('pp-phase'); chrome.notifications.clear('pp-warn'); }
    if (ok) await sync();
    return ok;
  }).then(ok => reply({ ok: !!ok, kept: (ok && ok.kept) || 0 }));
  return true;
});

// Back at the computer: the chime stops, the come-back screen stays until you press a button.
chrome.idle.setDetectionInterval(60);
function onBack() {
  queue(async () => {
    const { wake } = await chrome.storage.local.get('wake');
    if (wake && !wake.quiet) { await chrome.storage.local.set({ wake: { ...wake, quiet: true } }); await sync(); }
    await askAway();
  });
}
chrome.idle.onStateChanged.addListener(state => { if (state === 'active') onBack(); else onLeave(state); });

/* ---------- away during focus ---------- */
// If you leave the computer in the middle of a session, it asks when you are back whether that time was
// study. It never pauses or changes anything by itself. `away` in storage: { since, ends, sid, gone, day }.
const AWAY_MIN = 5 * 60000;

function onLeave(state, ago = state === 'idle' ? 60000 : 0) {
  return queue(async () => {
    const { settings: s, state: st } = await getAll(), { away } = await chrome.storage.local.get('away');
    if (!s.awayNote || st.phase !== 'focus' || st.status !== 'running' || (away && !away.gone && away.sid === st.sid)) return;
    // Sound is playing and the screen isn't locked: you are watching a lecture, not away.
    if (state !== 'locked' && (await chrome.tabs.query({ audible: true })).length) return;
    const since = Date.now() - ago;
    await chrome.storage.local.set({ away: { since, ends: st.endAt, sid: st.sid, day: todayKey(new Date(since)) } });
  });
}

async function askAway() {
  const { away } = await chrome.storage.local.get('away');
  if (!away || away.gone) return;
  const gone = Math.min(Date.now(), away.ends) - away.since;
  if (gone < AWAY_MIN) { await chrome.storage.local.remove('away'); return; }
  await chrome.storage.local.set({ away: { ...away, gone } });
  const { settings: s } = await getAll(), L = langOf(s);
  if (s.notify) note('pp-away', 'away', {
    silent: true, title: t('awT', L, { m: Math.round(gone / 60000) }), message: t('awB', L),
    buttons: [{ title: t('awYes', L) }, { title: t('awNo', L) }]
  });
}

// 'drop': you weren't studying, so the time goes back on the clock, or out of today's total if the session is over.
async function answerAway(what) {
  const { away } = await chrome.storage.local.get('away');
  chrome.notifications.clear('pp-away');
  await chrome.storage.local.remove('away');
  if (what !== 'drop' || !away || !away.gone) return;
  const { state: st, stats } = await getAll();
  if (st.phase === 'focus' && st.status !== 'idle' && st.sid === away.sid) {
    await setState(st.status === 'running' ? { ...st, endAt: st.endAt + away.gone } : { ...st, remaining: st.remaining + away.gone });
    await sync();
  } else if (stats[away.day]) {
    stats[away.day].ms = Math.max(0, stats[away.day].ms - away.gone);
    await chrome.storage.local.set({ stats });
  }
}

/* ---------- daily reminder ---------- */
// One silent note at the time you chose, only on days with no tomato yet, and never while a session is on.
async function remindCheck() {
  const { settings: s, state: st, stats } = await getAll();
  if (!s.remind) { chrome.alarms.clear('remind'); return; }
  const now = Date.now(), at = d => { const x = new Date(now); x.setDate(x.getDate() + d); x.setHours(0, s.remindAt, 0, 0); return x.getTime(); };
  const today = todayKey(), { reminded } = await chrome.storage.local.get('reminded');
  if (now >= at(0) && reminded !== today) {
    await chrome.storage.local.set({ reminded: today });
    // More than 2 hours late, because the computer was off: skip today.
    if (now - at(0) < 2 * 3600000 && st.status === 'idle' && !(stats[today] && stats[today].n)) {
      const L = langOf(s);
      await note('pp-remind', 'sprout', { silent: true, title: t('appName', L), message: pick(tList('rmL', L)) });
    }
  }
  chrome.alarms.create('remind', { when: at(0) > now ? at(0) : at(1) });
}
// Turning it on, or moving it to an hour that has passed, starts tomorrow and not right now.
async function remindChanged() {
  const { settings: s } = await getAll(), d = new Date();
  if (d.getHours() * 60 + d.getMinutes() >= s.remindAt) await chrome.storage.local.set({ reminded: todayKey() });
  else await chrome.storage.local.remove('reminded');
  await remindCheck();
}
self.__ppTest.active = onBack;

chrome.commands.onCommand.addListener(name => {
  if (name === 'toggle-timer') queue(async () => { if (await command('toggle')) { chrome.notifications.clear('pp-phase'); chrome.notifications.clear('pp-warn'); await sync(); } });
});

chrome.storage.onChanged.addListener((c, area) => {
  if (area !== 'local') return;
  if (c.wake && cache) cache.wake = c.wake.newValue || null;
  if (c.state || c.settings) queue(sync);
  if (c.settings && (c.settings.oldValue || {}).overlay !== (c.settings.newValue || {}).overlay) queue(syncOverlay);
  const was = (c.settings && c.settings.oldValue) || {}, is = (c.settings && c.settings.newValue) || {};
  if (c.settings && (was.remind !== is.remind || was.remindAt !== is.remindAt)) queue(remindChanged);
  if (c.settings) queue(async () => {
    const { settings: s, stats } = await getAll(), k = todayKey(), e = stats[k];
    if (e && !e.golden && e.n >= s.goal) { e.golden = true; e.goal = s.goal; await chrome.storage.local.set({ stats }); }
  });
});

chrome.alarms.onAlarm.addListener(a => {
  queue(async () => {
    if (a.name === 'remind') { await remindCheck(); return; }
    const { state } = await getAll();
    if (state.status === 'running' && state.endAt <= Date.now()) await finishPhase();
    else if (a.name === 'badge') await sync();
  });
});

chrome.notifications.onButtonClicked.addListener((id, i) => {
  chrome.notifications.clear(id);
  if (id === 'pp-away') queue(() => answerAway(i === 1 ? 'drop' : 'keep'));
  if (id === 'pp-phase') queue(async () => { if (await command('flow')) await sync(); });
});
chrome.notifications.onClicked.addListener(id => {
  openApp(id === 'pp-wake' ? 'back' : 'timer');
  chrome.notifications.clear(id);
});

// If the computer slept through the end of a phase, finish it on wake.
async function boot() {
  const { state } = await getAll();
  if (state.status === 'running' && state.endAt <= Date.now()) await finishPhase();
  await sync();
  await syncOverlay();
  await remindCheck();
}
chrome.runtime.onStartup.addListener(() => queue(boot));
// Tabs that were open before the extension was installed or updated get the corner timer too,
// without having to reload them.
async function injectOverlay() {
  for (const tab of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })) {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['overlay.js'] }).catch(() => {});
  }
}

chrome.runtime.onInstalled.addListener(e => {
  if (e.reason === 'install') queue(async () => {
    const { settings } = await chrome.storage.local.get('settings');
    if (!settings) await chrome.storage.local.set({ settings: FRESH });
  });
  // Coming from a version without looks: point at the best one already earned, once.
  if (e.reason === 'update' && /^1\.[0-3]\./.test(e.previousVersion || '')) queue(async () => {
    const { stats, earned } = await getAll(), look = openLooks(stats, earned).pop();
    if (look !== 'classic') await chrome.storage.local.set({ newLook: { look } });
  });
  queue(boot);
  if (e.reason === 'install') chrome.tabs.create({ url: APP + '?full=1&welcome=1#timer' });
});
