// Settings, timer state and blocking rules shared by every part of the extension.

export const DEFAULT_SITES = [
  'facebook.com', 'instagram.com', 'tiktok.com', 'x.com', 'twitter.com',
  'snapchat.com', 'reddit.com', 'pinterest.com', 'threads.net', 'threads.com'
];

// Offered as one-click additions in settings. YouTube is here, not in the defaults,
// because many people study with it.
export const SUGGESTED = [
  'youtube.com', 'netflix.com', 'twitch.tv', 'kick.com', 'discord.com', 'web.whatsapp.com',
  'web.telegram.org', 'messenger.com', 'linkedin.com', 'tumblr.com', '9gag.com',
  'primevideo.com', 'shahid.mbc.net', 'roblox.com', 'amazon.com', 'aliexpress.com', 'shein.com', 'temu.com'
];

export const DEFAULT_SETTINGS = {
  focus: 25, short: 5, long: 15, interval: 4, goal: 8,
  autoBreak: true, autoFocus: false,
  block: true, strict: false, wait: false, sites: DEFAULT_SITES,
  parts: [], allow: [],
  sound: true, volume: 0.6, notify: true,
  lang: 'auto', quoteLang: 'auto', myQuotes: [],
  overlay: false, overlayPos: 'br',
  wake: true, warn1: true, phone: false, ntfyTopic: '',
  wakeFor: 10, phoneEvery: 2, phoneMax: 3, ntfyServer: 'https://ntfy.sh',
  myLines: [], onlyMyLines: false,
  calm: false, awayNote: true, tone: 'classic',
  remind: false, remindAt: 1020, look: 'classic'
};

// What a new install starts with, on top of the defaults. People who already use the extension keep
// what they have, and turn these on themselves.
export const FRESH = { parts: ['shorts', 'reels', 'watch'], wait: true, calm: true };

// Settings picked from a short list. Anything else falls back to the default.
// Access to websites, asked for only when the person turns on the timer on websites.
export const ALL_SITES = { origins: ['http://*/*', 'https://*/*'] };

export const TONES = ['classic', 'bell', 'soft', 'wood'];
export const CHOICES = { tone: TONES, look: ['classic', 'yellow', 'zebra', 'purple', 'gold'], remindAt: [...Array(48)].map((_, i) => i * 30), wakeFor: [5, 10, 15, 30], phoneEvery: [0, 1, 2, 3, 5, 10], phoneMax: [1, 2, 3, 5, 10] };

// The address alerts are sent to: the ntfy server, without a trailing slash.
export function ntfyBase(s) {
  try { const u = new URL(String(s.ntfyServer || '').trim()); if (/^https?:$/.test(u.protocol)) return u.origin + u.pathname.replace(/\/+$/, ''); } catch (e) {}
  return 'https://ntfy.sh';
}

export const LIMITS = { focus: [1, 180], short: [1, 60], long: [1, 90], interval: [2, 10], goal: [1, 24] };

export const DEFAULT_STATE = { phase: 'focus', status: 'idle', endAt: 0, remaining: 0, duration: 0, cycle: 0, task: '' };

export async function getAll() {
  const r = await chrome.storage.local.get(['settings', 'state', 'stats', 'earned']);
  return {
    settings: { ...DEFAULT_SETTINGS, ...(r.settings || {}) },
    state: freshDay({ ...DEFAULT_STATE, ...(r.state || {}) }),
    stats: r.stats || {},
    earned: r.earned || {}
  };
}

// After a night the sessions start again from the first one, so the long break doesn't come too early.
// Not at midnight: someone studying past it keeps their place. `sid` is when the last phase began.
export const freshDay = (st, now = Date.now()) => st.status === 'idle' && st.sid && now - st.sid > 4 * 3600000 && todayKey(new Date(st.sid)) !== todayKey(new Date(now))
  ? { ...st, phase: 'focus', cycle: 0, extra: '', doneAt: 0, snoozed: false } : st;

export const phaseDuration = (p, s) => (p === 'focus' ? s.focus : p === 'short' ? s.short : s.long) * 60000;

export function timeLeft(st, s, now = Date.now()) {
  if (st.status === 'running') return Math.max(0, st.endAt - now);
  if (st.status === 'paused') return st.remaining;
  return phaseDuration(st.phase, s);
}

export function progress(st, s, now = Date.now()) {
  if (st.status === 'idle') return 0;
  const d = st.duration || phaseDuration(st.phase, s);
  return Math.min(1, Math.max(0, 1 - timeLeft(st, s, now) / d));
}

const inFocus = st => st.phase === 'focus' && st.status !== 'idle';
export const isLocked = (s, st) => s.strict && inFocus(st);

// Without strict mode, leaving a session early can ask for a short wait first.
// The first minute is free, for sessions started by mistake.
export const WAIT_SECONDS = 15;
export const needsWait = (s, st, now = Date.now()) => !!s.wait && !s.strict && inFocus(st)
  && (st.duration || phaseDuration('focus', s)) - timeLeft(st, s, now) >= 60000;

/* ---------- what is blocked ---------- */

const rx = v => v.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&');
const HOST = d => '^https?:\\/\\/([a-z0-9-]+\\.)*' + rx(d);
const END = '([\\/?#].*)?$';

// The endless short videos inside a site, blocked without the rest of it.
// The same patterns are used by the browser's own blocking rules, so they stay simple.
export const PARTS = {
  shorts: { site: 'youtube.com', name: 'YouTube Shorts', re: HOST('youtube.com') + '\\/shorts' + END },
  reels: { site: 'instagram.com', name: 'Instagram Reels', re: HOST('instagram.com') + '\\/([^\\/?#]+\\/)?reels?' + END },
  watch: { site: 'facebook.com', name: 'Facebook Reels', re: HOST('facebook.com') + '\\/(reels?|watch)' + END }
};

// The pages that can be allowed for a link: [] when it can't be allowed (a home page, Shorts, not a link).
// kinds: a YouTube video, a YouTube playlist, or a page and everything under it.
export function allowFor(raw) {
  let u;
  try { raw = String(raw || '').trim(); u = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : 'https://' + raw); } catch (e) { return []; }
  const d = normDomain(u.hostname);
  if (!/^https?:$/.test(u.protocol) || !d || Object.values(PARTS).some(p => new RegExp(p.re).test(u.href))) return [];
  const id = v => /^[\w-]{5,64}$/.test(v || '') ? v : '';
  if (d === 'youtu.be' || d === 'youtube.com' || d.endsWith('.youtube.com')) {
    const video = id(d === 'youtu.be' ? u.pathname.slice(1) : u.pathname === '/watch' ? u.searchParams.get('v') : (u.pathname.match(/^\/live\/([^/]+)/) || [])[1]);
    // Playlists that start with RD are endless mixes YouTube makes, not a course.
    const list = id(u.searchParams.get('list'));
    const out = [];
    if (video) out.push({ k: 'video', v: video });
    if (list && !list.startsWith('RD')) out.push({ k: 'list', v: list });
    if (out.length || !/^\/(@|c\/|channel\/)/.test(u.pathname)) return out;
  }
  const path = u.pathname.replace(/\/+$/, '');
  if (!path || path.length > 200) return [];
  // On addresses like /profile.php?id=5 the part after ? is the page.
  const q = /\.php$/.test(path) ? u.search.slice(0, 120) : '';
  return [{ k: 'page', v: d + path + q }];
}

export function allowRegex(a) {
  if (a.k === 'video') return '^https?:\\/\\/(([a-z0-9-]+\\.)*youtube\\.com\\/(watch\\?(.*&)?v=|live\\/)|youtu\\.be\\/)' + rx(a.v) + '([&?#\\/].*)?$';
  if (a.k === 'list') return HOST('youtube.com') + '\\/(watch|playlist)\\?(.*&)?list=' + rx(a.v) + '([&#].*)?$';
  return HOST(a.v) + (a.v.includes('?') ? '([&#].*)?$' : END);
}

export const liveAllow = (s, today = todayKey()) => (s.allow || []).filter(a => !a.until || a.until >= today);

// What is blocked right now: { sites, parts, allow }, or null when everything is open.
// Focus blocks for the whole session, paused or not.
export function blockRules(s, st) {
  if (!s.block || st.status === 'idle') return null;
  // On breaks only the endless feeds stay closed, and only on sites you chose to block.
  if (st.phase !== 'focus') {
    if (!s.calm) return null;
    const parts = Object.keys(PARTS).filter(p => s.parts.includes(p) || coveredBy(s.sites, PARTS[p].site));
    const sites = coveredBy(s.sites, 'tiktok.com') ? ['tiktok.com'] : [];
    return sites.length || parts.length ? { sites, parts, allow: [] } : null;
  }
  const sites = [...new Set(s.sites.map(normDomain).filter(Boolean))], parts = s.parts.filter(p => PARTS[p]);
  return sites.length || parts.length ? { sites, parts, allow: liveAllow(s) } : null;
}
export const isBlocking = (s, st) => !!blockRules(s, st);

// Why this address is blocked: { site } or { part }, or null when it is open.
export function blockHit(url, r) {
  if (!r || !/^https?:/.test(url || '') || r.allow.some(a => new RegExp(allowRegex(a)).test(url))) return null;
  if (matchesSite(url, r.sites)) return { site: hostOf(url) };
  const part = r.parts.find(p => new RegExp(PARTS[p].re).test(url));
  return part ? { part } : null;
}

// Do the new settings open something the old ones keep closed?
export const loosens = (a, b) => (a.block && !b.block) || (a.strict && !b.strict) || (a.wait && !b.wait && !b.strict)
  || a.sites.some(d => !coveredBy(b.sites, d)) || a.parts.some(p => !b.parts.includes(p))
  || liveAllow(b).some(x => !liveAllow(a).some(y => y.k === x.k && y.v === x.v));

export function normDomain(v) {
  v = String(v || '').trim().toLowerCase();
  if (!v) return '';
  try { if (!/^[a-z]+:\/\//.test(v)) v = 'https://' + v; v = new URL(v).hostname; } catch (e) { return ''; }
  v = v.replace(/^www\./, '').replace(/^m\./, '');
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v) ? v : '';
}

export function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
}

export function matchesSite(url, sites) {
  let h;
  try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) return false; h = u.hostname.toLowerCase(); } catch (e) { return false; }
  return sites.some(d => h === d || h.endsWith('.' + d));
}

export function todayKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function sumDays(stats, days) {
  let n = 0, ms = 0;
  for (let i = 0; i < days; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const e = stats[todayKey(d)];
    if (e) { n += e.n; ms += e.ms; }
  }
  return { n, ms };
}

export function sumAll(stats) {
  return Object.values(stats).reduce((a, e) => ({ n: a.n + e.n, ms: a.ms + e.ms }), { n: 0, ms: 0 });
}

export function fmtClock(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}

// Short time for the toolbar badge, which fits about four characters: 24:59, 9:59, 1h05.
export function fmtBadge(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  const p = n => String(n).padStart(2, '0');
  return h ? `${h}h${p(m)}` : `${m}:${p(s)}`;
}

// Is this domain already blocked, directly or through a parent domain? Returns the blocking entry.
export const coveredBy = (sites, d) => sites.find(x => d === x || d.endsWith('.' + x));

// A day counts toward the streak when its daily goal was reached (it earned a golden tomato).
// Today only breaks the streak once it is over, so an unfinished today still shows yesterday's run.
export function streaks(stats, now = new Date()) {
  const met = k => !!(stats[k] && stats[k].golden);
  let cur = 0;
  const d = new Date(now);
  if (!met(todayKey(d))) d.setDate(d.getDate() - 1);
  while (met(todayKey(d))) { cur++; d.setDate(d.getDate() - 1); }
  let best = 0, run = 0, prev = null;
  for (const k of Object.keys(stats).filter(met).sort()) {
    const t = new Date(k + 'T00:00:00');
    run = prev && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run); prev = t;
  }
  return { cur, best: Math.max(best, cur), todayMet: met(todayKey(now)) };
}

// The last few things you worked on. `recent` holds their order, because the browser saves the tasks of a day
// in the order of the alphabet. The history fills up the rest.
export function recentTasks(stats, recent = [], now = '', max = 4) {
  const all = Object.keys(stats).sort().reverse().flatMap(k => Object.keys(stats[k].tasks || {}));
  return [...new Set([...recent, ...all])].filter(x => x !== now).slice(0, max);
}

export const goldenCount = stats => Object.values(stats).filter(e => e.golden).length;

// Breathing on a break: 4 seconds in, 6 out, for a minute (less on very short breaks). Then the picture keeps
// a smaller, quieter breath of its own, so the rest of the break isn't spent looking at the screen.
export const BREATH_IN = 4, BREATH_OUT = 6;
export const breathTime = duration => Math.max(1, Math.floor(Math.min(60000, duration * 0.4) / 10000)) * 10000;
export function breath(gone, duration) {
  const at = Math.max(0, gone) % 10000, inn = at < BREATH_IN * 1000, t = inn ? at : at - BREATH_IN * 1000, len = (inn ? BREATH_IN : BREATH_OUT) * 1000;
  const wave = (1 - Math.cos(Math.PI * t / len)) / 2, air = inn ? wave : 1 - wave, guide = gone >= 0 && gone < breathTime(duration);
  return { guide, inn, air: guide ? air : air * 0.3, out: inn ? 0 : t / len, second: Math.floor(t / 1000) + 1, of: len / 1000, show: Math.min(1, t / 400, (len - t) / 400) };
}

// The time of day outside the window. The tests set their own hour.
export function dayTime(h = globalThis.__ppHour ?? new Date().getHours()) {
  return h < 5 || h >= 19 ? 'night' : h < 8 ? 'morning' : h < 17 ? 'day' : 'evening';
}

// What the tomato suggests on a break, a different thing each time. Long breaks have room for more, and their own turn.
export const ACTS = { short: ['stretch', 'walk', 'water', 'eyes', 'snack'], long: ['snack', 'tea', 'walk'] };
export const breakAct = (st, more = 0) => { const l = ACTS[st.phase] || ACTS.short; return l[(((st.phase === 'long' ? st.treat : st.idea) || 0) + more) % l.length]; };

/* ---------- a little more time ---------- */

export const MORE = 5 * 60000;
// +5 minutes: as often as you like while focusing, once per break.
export const canAddTime = (s, st) => st.status !== 'idle' && (st.phase === 'focus' ? st.duration + MORE <= LIMITS.focus[1] * 60000 : !st.snoozed);
// For two minutes after a session ends you can go back into it for 5 minutes, instead of losing the thread.
export const canFlow = (st, now = Date.now()) => st.phase !== 'focus' && !!st.doneAt && now - st.doneAt < 120000;

/* ---------- milestones and looks ---------- */

export const MILES = [
  ...[1, 10, 50, 100, 250, 500].map(v => ({ id: 't' + v, k: 'n', v })),
  ...[3, 7, 14, 30].map(v => ({ id: 's' + v, k: 'streak', v })),
  ...[1, 10].map(v => ({ id: 'g' + v, k: 'gold', v }))
];
// Each look of the tomato, and the milestone that unlocks it.
export const LOOKS = { classic: '', yellow: 't10', zebra: 's7', purple: 't100', gold: 's30' };

// `earned` remembers badges for good, because the history itself only goes back about a year.
export function milestones(stats, earned = {}) {
  const have = { n: sumAll(stats).n, streak: streaks(stats).best, gold: goldenCount(stats) };
  return MILES.map(m => ({ ...m, done: !!earned[m.id] || have[m.k] >= m.v, left: Math.max(0, m.v - have[m.k]) }));
}
export function openLooks(stats, earned) {
  const done = new Set(milestones(stats, earned).filter(m => m.done).map(m => m.id));
  return Object.keys(LOOKS).filter(l => !LOOKS[l] || done.has(LOOKS[l]));
}
export const lookOf = (s, stats, earned) => s.look !== 'classic' && openLooks(stats, earned).includes(s.look) ? s.look : 'classic';

/* ---------- weeks ---------- */

// The first day of the week where you live (0 is Sunday). Monday when the browser can't tell.
export function firstDay(locale) {
  try { const l = new Intl.Locale(locale || navigator.language), w = l.getWeekInfo ? l.getWeekInfo() : l.weekInfo; return w.firstDay % 7; } catch (e) { return 1; }
}
export function weekStart(d = new Date(), first = firstDay()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - (x.getDay() - first + 7) % 7);
  return x;
}
export function weekSum(stats, start) {
  const w = { n: 0, ms: 0, gold: 0, best: null };
  for (let i = 0; i < 7; i++) {
    const d = new Date(start); d.setDate(d.getDate() + i);
    const e = stats[todayKey(d)];
    if (!e) continue;
    w.n += e.n; w.ms += e.ms; if (e.golden) w.gold++;
    if (e.n && (!w.best || e.n > w.best.n)) w.best = { n: e.n, day: d };
  }
  return w;
}
