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
  block: true, strict: false, sites: DEFAULT_SITES,
  sound: true, volume: 0.6, notify: true,
  lang: 'auto', quoteLang: 'auto', myQuotes: [],
  overlay: false, overlayPos: 'br',
  wake: true, warn1: true, phone: false, ntfyTopic: '',
  wakeFor: 10, phoneEvery: 2, phoneMax: 3, ntfyServer: 'https://ntfy.sh',
  myLines: [], onlyMyLines: false
};

// Settings picked from a short list. Anything else falls back to the default.
// Access to websites, asked for only when the person turns on the timer on websites.
export const ALL_SITES = { origins: ['http://*/*', 'https://*/*'] };

export const CHOICES = { wakeFor: [5, 10, 15, 30], phoneEvery: [0, 1, 2, 3, 5, 10], phoneMax: [1, 2, 3, 5, 10] };

// The address alerts are sent to: the ntfy server, without a trailing slash.
export function ntfyBase(s) {
  try { const u = new URL(String(s.ntfyServer || '').trim()); if (/^https?:$/.test(u.protocol)) return u.origin + u.pathname.replace(/\/+$/, ''); } catch (e) {}
  return 'https://ntfy.sh';
}

export const LIMITS = { focus: [1, 180], short: [1, 60], long: [1, 90], interval: [2, 10], goal: [1, 24] };

export const DEFAULT_STATE = { phase: 'focus', status: 'idle', endAt: 0, remaining: 0, duration: 0, cycle: 0, task: '' };

export async function getAll() {
  const r = await chrome.storage.local.get(['settings', 'state', 'stats']);
  return {
    settings: { ...DEFAULT_SETTINGS, ...(r.settings || {}) },
    state: { ...DEFAULT_STATE, ...(r.state || {}) },
    stats: r.stats || {}
  };
}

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

// Sites are blocked for the whole focus session, paused or not, and open in breaks.
export const isBlocking = (s, st) => s.block && st.phase === 'focus' && st.status !== 'idle' && s.sites.length > 0;
export const isLocked = (s, st) => s.strict && st.phase === 'focus' && st.status !== 'idle';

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

export const goldenCount = stats => Object.values(stats).filter(e => e.golden).length;
