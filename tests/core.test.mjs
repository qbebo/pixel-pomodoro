import { check, eq, done } from './lib.mjs';
import { t, fmtPomos } from '../src/i18n.js';
import { allowFor, allowRegex, blockHit, blockRules, needsWait, breath, restPic, loosens, DEFAULT_SETTINGS } from '../src/core.js';
const kinds = u => allowFor(u).map(a => a.k + ':' + a.v);
eq('video link', kinds('https://www.youtube.com/watch?v=abcDEF12345&t=5s'), ['video:abcDEF12345']);
eq('video in a playlist offers both', kinds('youtube.com/watch?v=abcDEF12345&list=PLxyz_123'), ['video:abcDEF12345', 'list:PLxyz_123']);
eq('endless mixes are not a playlist', kinds('https://youtube.com/watch?v=abcDEF12345&list=RDabcDEF12345'), ['video:abcDEF12345']);
eq('short link', kinds('https://youtu.be/abcDEF12345?si=1'), ['video:abcDEF12345']);
eq('group page', kinds('https://www.facebook.com/groups/123/'), ['page:facebook.com/groups/123']);
eq('php page keeps its id', kinds('https://facebook.com/profile.php?id=5'), ['page:facebook.com/profile.php?id=5']);
for (const u of ['', 'hello world', 'https://youtube.com/', 'https://youtube.com/shorts/abc12', 'https://instagram.com/reel/abc', 'https://youtube.com/feed/subscriptions', 'https://youtube.com/results?search_query=x', 'chrome://settings', 'javascript:alert(1)', 'https://facebook.com']) eq('refused: ' + (u || '(empty)'), kinds(u), []);

const S = { ...DEFAULT_SETTINGS, sites: ['facebook.com'], parts: ['shorts', 'reels', 'watch'] }, ST = { phase: 'focus', status: 'running', duration: 15e5, endAt: Date.now() + 6e5 };
const hit = (u, s = S) => blockHit(u, blockRules(s, ST));
for (const u of ['https://www.youtube.com/shorts/x', 'https://m.youtube.com/shorts', 'https://www.instagram.com/reels/', 'https://www.instagram.com/reel/a/', 'https://www.instagram.com/someone/reel/a/']) check('blocked part: ' + u, hit(u) && hit(u).part);
for (const u of ['https://www.youtube.com/', 'https://www.youtube.com/watch?v=shorts', 'https://www.youtube.com/shortsfilm', 'https://www.youtube.com/results?search_query=/shorts/', 'https://www.instagram.com/reelsome', 'https://notyoutube.com/shorts/x', 'https://www.instagram.com/direct/inbox']) check('open: ' + u, !hit(u));
const with_ = u => ({ ...S, sites: ['facebook.com', 'youtube.com'], allow: [allowFor(u)[0]] });
const v = with_('https://youtube.com/watch?v=abcDEF12345');
check('allowed video opens', !hit('https://www.youtube.com/watch?app=desktop&v=abcDEF12345&t=9#c', v));
check('another video stays blocked', hit('https://www.youtube.com/watch?v=zzzDEF12345', v));
check('a longer id stays blocked', hit('https://www.youtube.com/watch?v=abcDEF123456', v));
check('ids are case sensitive', hit('https://www.youtube.com/watch?v=ABCDEF12345', v));
const g = with_('https://facebook.com/groups/12');
check('group and its posts open', !hit('https://www.facebook.com/groups/12/posts/9', g) && !hit('https://m.facebook.com/groups/12?x=1', g));
check('another group stays blocked', hit('https://www.facebook.com/groups/123', g));
check('an old "today" page is closed', hit('https://www.facebook.com/groups/12', { ...g, allow: [{ ...g.allow[0], until: '2020-01-01' }] }));
check('an address inside another address does not open', hit('https://www.facebook.com/x?u=https://facebook.com/groups/12', g));

const w = { ...S, wait: true };
check('wait after the first minute', needsWait(w, ST));
check('no wait in the first minute', !needsWait(w, { ...ST, endAt: Date.now() + 15e5 - 30000 }));
check('no wait on a break, when idle, or in strict mode', !needsWait(w, { ...ST, phase: 'short' }) && !needsWait(w, { ...ST, status: 'idle' }) && !needsWait({ ...w, strict: true }, ST));
check('loosens: removing a site', loosens(S, { ...S, sites: [] }));
check('loosens: a parent site is not looser', !loosens({ ...S, sites: ['m.x.com'] }, { ...S, sites: ['x.com'] }));
check('loosens: allowing a page', loosens(S, { ...S, allow: g.allow }) && !loosens(g, { ...g, allow: [] }));
check('loosens: strict to wait', loosens({ ...S, strict: true }, { ...S, wait: true }) && !loosens(w, { ...S, strict: true }));
for (const a of [...v.allow, ...g.allow]) check('regex under the browser limit', allowRegex(a).length < 500);
// breathing on a break
eq('4 seconds in, 6 out', [0, 2000, 4000, 7000, 9999].map(g => { const a = breath(g, 3e5); return [a.inn, Math.round(a.air * 10) / 10, a.second, a.of]; }), [[true, 0, 1, 4], [true, 0.5, 3, 4], [false, 1, 1, 6], [false, 0.5, 4, 6], [false, 0, 6, 6]]);
eq('the guide lasts a minute, or whole breaths of a very short break', [breath(59000, 3e5).guide, breath(60000, 3e5).guide, breath(19000, 6e4).guide, breath(20000, 6e4).guide], [true, false, true, false]);

const pics = Array.from({ length: 60 }, (_, idea) => restPic({ idea }));
check('each two breaks have one tomato and one glass', pics.every((p, i) => i % 2 || p !== pics[i + 1]));
check('in no fixed order, and the same break keeps its picture', new Set(pics.filter((_, i) => i % 2 === 0)).size === 2 && restPic({ idea: 7 }) === pics[7] && restPic({}) === pics[0]);

// words that change with the number
eq('one day, two days', [t('left_streak', 'en', { n: 1 }), t('left_streak', 'en', { n: 2 })], ['1 day to go', '2 days to go']);
eq('Arabic days', [1, 2, 5, 12].map(n => t('left_streak', 'ar', { n })), ['باقي يوم واحد', 'باقي يومان', 'باقي 5 أيام', 'باقي 12 يومًا']);
eq('Arabic tomatoes', [0, 1, 2, 3, 11, 100].map(n => fmtPomos(n, 'ar')), ['0 طماطم', 'طماطمة واحدة', 'طماطمتان', '3 طماطم', '11 طماطمة', '100 طماطمة']);
done();
