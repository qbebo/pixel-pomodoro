import { launch, check, eq, done, wait } from './lib.mjs';
const x = await launch({ settings: { sites: ['tiktok.com', 'facebook.com'] } });
const blocked = p => p.url().includes('blocked.html');
const cmd = (action, arg) => app.evaluate(m => chrome.runtime.sendMessage({ to: 'bg', ...m }), { action, arg });
const st = () => x.get('state');
const end = async () => { await x.set({ state: { ...(await st()), endAt: Date.now() + 200 } }); await wait(2600); };
await x.set({ seen: { parts: 1 } });
const app = await x.app();

// breaks without scrolling
await x.run('short', { mins: 5, gone: 1, sid: 1000 });
let p = await x.visit('https://www.youtube.com/shorts/abc');
await p.waitForURL(/blocked\.html/, { timeout: 8000 }).catch(() => {}); // a busy computer needs a moment
check('Shorts stay closed on a break', blocked(p));
check('the block page speaks about the break', (await p.textContent('#tag')).includes('on breaks too') && await p.isHidden('#allowBtn'));
check('TikTok stays closed on a break when you block it', blocked(await x.visit('https://www.tiktok.com/')));
check('the other sites open on a break', !blocked(await x.visit('https://www.facebook.com/groups/1')));
const idea = async n => { await x.run('short', { mins: 5, gone: 1, idea: n }); return (await app.isVisible('#idea')) && (await app.textContent('#idea')); };
const ideas = [await idea(0), await idea(1), await idea(2)];
check('each break suggests a stretch, a walk or water', /stretch/.test(ideas[0]) && /walk/.test(ideas[1]) && /water/.test(ideas[2]), ideas);
await x.setS({ calm: false });
check('turned off, Shorts open on a break', !blocked(await x.visit('https://www.youtube.com/shorts/abc')));
check('and the suggestion stays', await app.isVisible('#idea'));
await x.setS({ calm: true, parts: [] });
check('Shorts you never blocked stay open', !blocked(await x.visit('https://www.youtube.com/shorts/abc')));

// +5 minutes
await x.run('short', { mins: 5, gone: 1 });
await app.click('#more'); await wait(400);
eq('+5 makes the break 10 minutes', (await st()).duration, 600000);
check('only once per break', await app.isHidden('#more') && !(await cmd('more')).ok);
await x.run('focus', { gone: 5 });
await cmd('more'); await cmd('more');
eq('+5 works again and again in focus', (await st()).duration, 35 * 60000);
await x.run('focus', { mins: 180, gone: 1 });
check('up to the 3 hour limit', await app.isHidden('#more') && !(await cmd('more')).ok);
await x.stop();
check('no suggestion in focus', await app.isHidden('#idea'));
check('no +5 when nothing is running', await app.isHidden('#more'));

// keep going after a session
await x.set({ stats: {} });
await x.run('focus', { gone: 5 });
await end();
let s = await st(), t0 = Object.values(await x.get('stats'))[0];
eq('the session ended and counted', [s.phase, t0.n], ['short', 1]);
eq('the next break has the next suggestion', s.idea, 1);
check('it offers to keep going', (await app.textContent('#noticeT')).includes('zone'));
await app.click('#noticeActs button'); await wait(400);
s = await st();
eq('5 extra focus minutes run', [s.phase, s.extra, s.duration, s.status], ['focus', 'short', 300000, 'running']);
await end();
s = await st(); const t1 = Object.values(await x.get('stats'))[0];
eq('then the break that was waiting starts', [s.phase, s.extra, s.cycle], ['short', '', 1]);
eq('the extra time counts, without a second tomato', [t1.n, t1.ms - t0.ms], [1, 300000]);
check('it does not ask twice', await app.isHidden('#notice'));
await x.run('short', { mins: 5, gone: 3, doneAt: Date.now() - 121000 });
check('after 2 minutes the offer is over', !(await cmd('flow')).ok && await app.isHidden('#notice'));
await x.run('focus', { mins: 5, gone: 0, extra: 'long' });
await cmd('reset'); eq('reset during extra time goes back to the break', [(await st()).phase, (await st()).extra], ['long', '']);

// leaving the computer
const leave = (state, min) => x.bg(([s, m]) => self.__ppTest.leave(s, m * 60000), [state, min]);
const back = async () => { await x.bg(() => self.__ppTest.active()); await wait(500); };
await x.run('focus', { gone: 12, sid: 5 });
await leave('idle', 3); await back();
check('3 minutes away is ignored', !(await x.get('away')) && await app.isHidden('#notice'));
await leave('idle', 10); await back();
check('10 minutes away asks', (await app.textContent('#noticeT')).includes('10 min'), await app.textContent('#noticeT'));
check('the timer was not touched', (await st()).status === 'running');
let endAt = (await st()).endAt;
await app.click('#noticeActs button:nth-child(1)'); await wait(400);
check('"yes" changes nothing', (await st()).endAt === endAt && !(await x.get('away')));
await leave('locked', 10); await back();
await app.click('#noticeActs button:nth-child(2)'); await wait(500);
check('"no" puts the time back on the clock', Math.abs((await st()).endAt - endAt - 600000) < 3000, (await st()).endAt - endAt);
check('and the question is gone', await app.isHidden('#notice'));
await x.run('focus', { gone: 20, sid: 6 });
await leave('idle', 10);
const day = Object.keys(await x.get('stats'))[0], ms0 = (await x.get('stats'))[day].ms;
await end(); await back();
const ms1 = (await x.get('stats'))[day].ms;
await cmd('away', 'drop'); await wait(300);
const e = (await x.get('stats'))[day];
check('after the session, "no" takes the time out but keeps the tomato', ms1 > ms0 && Math.abs(ms1 - e.ms - 600000) < 5000 && e.n === 2, [ms0, ms1, e]);
await x.setS({ awayNote: false }); await x.run('focus', { gone: 12, sid: 7 });
await leave('idle', 10); await back();
check('turned off, it never asks', !(await x.get('away')));
// breathing
await x.run('short', { mins: 5, gone: 0, idea: 1 });
await app.bringToFront(); // a tab in the background isn't drawn
// How much of the window the sun takes, and how high the tea stands, read from the middle of each square.
const look = () => app.evaluate(() => {
  const cv = document.getElementById('art'), g = cv.getContext('2d'), k = cv.width / 58, rows = cv.height / k, d = g.getImageData(0, 0, cv.width, cv.height).data;
  const at = (x, y) => { const i = (Math.floor((y + 0.5) * k) * cv.width + Math.floor((x + 0.5) * k)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  let sun = 0, tea = 0;
  for (let y = 1; y < rows - 5; y++) for (let x = 26; x < 57; x++) { const [r, gr, b] = at(x, y); if (r > 245 && gr > 200 && b > 130) sun++; }
  for (let y = 11; y <= 19; y++) { const [r, , b] = at(41, rows - 26 + y); if (r > 190 && b < 110) tea++; }
  return { word: document.getElementById('breath').textContent, on: document.getElementById('rest').classList.contains('guiding'), pips: document.getElementById('pips').children.length, lit: document.querySelectorAll('#pips .on').length, sun, tea };
});
const seen = [];
for (let i = 0; i < 18; i++) { seen.push(await look()); await wait(500); }
// Only the first breath: on a slow computer the last looks can already be in the next one.
const nextIn = seen.findIndex((r, i) => i && r.word === 'Breathe in' && seen[i - 1].word === 'Breathe out');
if (nextIn > 0) seen.length = nextIn;
const inn = seen.filter(r => r.word === 'Breathe in'), out = seen.filter(r => r.word === 'Breathe out');
check('a running break guides you in and out', seen.every(r => r.on) && inn.length > 4 && out.length > 6, seen.map(r => r.word));
check('4 squares in, 6 out, one a second', inn.every(r => r.pips === 4) && out.every(r => r.pips === 6) && inn.at(-1).lit > inn[0].lit, seen.map(r => [r.lit, r.pips]));
const suns = seen.map(r => r.sun);
check('the sun grows as you breathe in and shrinks as you breathe out', Math.max(...suns) > 2 * Math.min(...suns) && inn.at(-1).sun > inn[0].sun && out.at(-1).sun < out[0].sun, suns);
await x.run('short', { mins: 5, gone: 2, idea: 3 }); await wait(700);
const early = await look();
check('after a minute it says what to do instead', !early.on && await app.isVisible('#again'));
const rest = []; for (let i = 0; i < 10; i++) { rest.push((await look()).sun); await wait(500); }
check('and the sun moves much less', Math.max(...rest) - Math.min(...rest) < 0.5 * (Math.max(...suns) - Math.min(...suns)), rest);
await app.click('#again'); await wait(200);
const again = await look();
check('Breathe again starts another minute', again.on && again.word === 'Breathe in' && again.lit === 1, again);
await x.run('short', { mins: 5, gone: 4.8, idea: 3 }); await wait(300);
check('the tea fills as the break passes', (await look()).tea - early.tea >= 3, [early.tea, (await look()).tea]);
check('no more breathing offer in the last seconds', await app.isHidden('#again'));

// the tomato talks, and does what it says
const say = () => app.textContent('#idea'), pic = () => app.evaluate(() => document.getElementById('art').toDataURL());
const said = []; for (const m of [1.1, 1.45, 1.8, 3, 4.75]) { await x.run('short', { mins: 5, gone: m, idea: 2 }); await wait(200); said.push(await say()); }
check('it has three things to say, then it is quiet until the end', new Set(said.slice(0, 3)).size === 3 && said[3] === said[2] && said[4].startsWith('Nice break'), said);
await x.run('short', { mins: 5, gone: 2, idea: 2 }); await wait(400);
const moves = new Set(); for (let i = 0; i < 5; i++) { moves.add(await pic()); await wait(500); }
check('it moves while it talks', moves.size > 2, moves.size);
await x.set({ state: { ...(await st()), status: 'paused', remaining: 170000 } }); await wait(900);
const held = await pic(); await wait(700); check('and stops with a pause', held === await pic());
await x.run('short', { mins: 5, gone: 2, idea: 2 }); await wait(300); const first = await say();
await app.click('#did'); await wait(200); const cheers = await say();
check('"Did it!" makes it happy', !cheers.includes('water') && cheers !== first && (await app.textContent('#did')) === 'Something else', cheers);
await app.click('#did'); await wait(200); const next = await say();
check('and it has another idea', next.includes('eyes') && (await app.textContent('#did')) === 'Did it!', next);
await x.run('focus', { gone: 1 }); await x.run('short', { mins: 5, gone: 1.1, idea: 1 }); await wait(200);
check('the next break starts fresh', (await say()).includes('walk'), await say());

// a break leaves the work behind
const parts = async () => [await app.isVisible('#taskBox'), await app.isVisible('#toGarden'), await app.textContent('#skipT')];
eq('the work field and the goal step aside on a break, and the button says what it does', await parts(), [false, false, 'End break']);
await app.click('#skip'); await wait(400);
eq('End break ends it', [(await st()).phase, (await st()).status], ['focus', 'idle']);
eq('and they are back for focus', await parts(), [true, true, 'Skip']);
await x.run('focus', { gone: 5 });
check('never during focus', await app.isHidden('#rest'));
check('no emoji in the suggestion', !/\p{Extended_Pictographic}/u.test(ideas.join('')));
const small = await x.app('timer', true); await x.run('short', { mins: 5, gone: 1 });
const tall = () => small.evaluate(() => { const v = document.getElementById('views'); return Math.max(0, v.scrollHeight - v.clientHeight); });
const heights = [await tall()]; await x.set({ state: { phase: 'short', status: 'idle', endAt: 0, remaining: 0, duration: 0, cycle: 0, task: '', idea: 0 } }); heights.push(await tall()); await x.run('short', { mins: 5, gone: 3 }); heights.push(await tall());
eq('the popup shows a break without scrolling', heights, [0, 0, 0]);
// in the popup every line stays on one line, so nothing jumps
await x.run('short', { mins: 5, gone: 2 }); await small.bringToFront();
const wraps = await small.evaluate(async () => { const { tList, t } = await import('/src/i18n.js'), p = document.getElementById('idea'), bad = [], acts = ['stretch', 'walk', 'water', 'eyes', 'snack', 'tea']; for (const L of ['en', 'ar']) for (const l of [...acts.flatMap(a => tList('say_' + a, L)), ...tList('sayDone', L), t('sayEnd', L), ...acts.map(a => t('breakPlan', L, { i: t('do_' + a, L) }))]) { p.textContent = l; if (p.offsetHeight > 36) bad.push(l); } return bad; });
eq('every line fits in the bubble', wraps, []);
await small.close();

// the suggestion when breaks are only picked, and where it sits
await x.stop();
const picked = [];
for (const b of ['short', 'long', 'short']) { await app.click(`#phases [data-p=${b}]`); await wait(300); picked.push(await app.textContent('#idea')); }
eq('picking a break brings another suggestion each time', new Set(picked).size, 3);
await app.bringToFront();
for (const lang of ['en', 'ar']) {
  await x.setS({ lang });
  for (const [w, h] of [[1366, 641], [1093, 512], [1920, 950], [1920, 1200]]) {
    await app.setViewportSize({ width: w, height: h }); await wait(250);
    const r = await app.evaluate(() => { const b = id => document.getElementById(id).getBoundingClientRect(); return { cup: b('art').toJSON(), idea: b('rest').toJSON(), quote: document.getElementById('quote').hidden, over: document.documentElement.scrollHeight - innerHeight }; });
    check(`${lang} ${w}x${h}: it is under the window, with no scrolling`, r.idea.top >= r.cup.bottom - 1 && Math.abs(r.idea.left + r.idea.width / 2 - r.cup.left - r.cup.width / 2) < 3 && r.quote && r.over <= 0, r);
  }
}
eq('no page errors', x.errors, []);
await x.close(); done();
