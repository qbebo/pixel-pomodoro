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
check('Shorts stay closed on a break', blocked(p));
check('the block page speaks about the break', (await p.textContent('#tag')).includes('on breaks too') && await p.isHidden('#allowBtn'));
check('TikTok stays closed on a break when you block it', blocked(await x.visit('https://www.tiktok.com/')));
check('the other sites open on a break', !blocked(await x.visit('https://www.facebook.com/groups/1')));
const idea = async n => { await x.run('short', { mins: 5, gone: 1, idea: n }); return (await app.isVisible('#idea')) && (await app.textContent('#idea')); };
const ideas = [await idea(0), await idea(1), await idea(2)];
check('each break suggests a stretch, a walk or water', /Stretch/.test(ideas[0]) && /Walk/.test(ideas[1]) && /water/.test(ideas[2]), ideas);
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
const look = () => app.evaluate(() => {
  const cv = document.getElementById('art'), g = cv.getContext('2d'), w = cv.width, mid = Math.floor(w * 0.6), d = g.getImageData(0, mid, w, 1).data, ring = Math.ceil(w / 36) + 1;
  let wide = 0; for (let i = ring; i < w - ring; i++) if (d[i * 4 + 3] > 128) wide++;
  return { word: document.getElementById('breath').textContent, on: document.getElementById('rest').classList.contains('guiding'), pips: document.getElementById('pips').children.length, lit: document.querySelectorAll('#pips .on').length, wide: wide / w };
});
const seen = [];
for (let i = 0; i < 18; i++) { seen.push(await look()); await wait(500); }
const inn = seen.filter(r => r.word === 'Breathe in'), out = seen.filter(r => r.word === 'Breathe out');
check('a running break guides you in and out', seen.every(r => r.on) && inn.length > 4 && out.length > 6, seen.map(r => r.word));
check('4 squares in, 6 out, one a second', inn.every(r => r.pips === 4) && out.every(r => r.pips === 6) && inn.at(-1).lit > inn[0].lit, seen.map(r => [r.lit, r.pips]));
const widths = seen.map(r => r.wide);
check('the tomato fills up and empties', Math.max(...widths) - Math.min(...widths) > 0.15 && inn.at(-1).wide > inn[0].wide && out.at(-1).wide < out[0].wide, widths);
await x.run('short', { mins: 5, gone: 2, idea: 1 }); await wait(700);
check('after a minute it says what to do instead', !(await look()).on && await app.isVisible('#again'));
const rest = []; for (let i = 0; i < 10; i++) { rest.push((await look()).wide); await wait(500); }
check('and the tomato breathes much less', Math.max(...rest) - Math.min(...rest) < 0.12, rest);
await app.click('#again'); await wait(200);
const again = await look();
check('Breathe again starts another minute', again.on && again.word === 'Breathe in' && again.lit === 1, again);
// the other picture: the glass of tea
await x.run('short', { mins: 5, gone: 0, idea: 0 });
const glass = () => app.evaluate(() => {
  const cv = document.getElementById('art'), g = cv.getContext('2d'), k = cv.width / 32, at = (x, y) => g.getImageData(Math.floor((x + 4.5) * k), Math.floor((y + 3.5) * k), 1, 1).data;
  let tea = 0; for (let y = 11; y <= 19; y++) { const [r, , b, a] = at(9, y); if (a > 128 && r - b > 80) tea++; }
  return { word: document.getElementById('breath').textContent, tea, steam: at(12, 4)[3] > 40 };
});
const sips = []; for (let i = 0; i < 18; i++) { sips.push(await glass()); await wait(500); }
const sIn = sips.filter(r => r.word === 'Breathe in'), sOut = sips.filter(r => r.word === 'Breathe out');
check('the glass fills as you breathe in and empties as you breathe out', sIn.at(-1).tea - sIn[0].tea >= 4 && sOut[0].tea - sOut.at(-1).tea >= 3, sips);
check('and the steam goes up only on the way out', sOut.some(r => r.steam) && !sIn.some(r => r.steam), sips);
await x.run('focus', { gone: 5 });
check('never during focus', await app.isHidden('#rest'));
check('no emoji in the suggestion', !/\p{Extended_Pictographic}/u.test(ideas.join('')));
const small = await x.app('timer', true); await x.run('short', { mins: 5, gone: 1 });
const tall = () => small.evaluate(() => { const v = document.getElementById('views'); return Math.max(0, v.scrollHeight - v.clientHeight); });
const heights = [await tall()]; await x.set({ state: { phase: 'short', status: 'idle', endAt: 0, remaining: 0, duration: 0, cycle: 0, task: '', idea: 0 } }); heights.push(await tall()); await x.run('short', { mins: 5, gone: 3 }); heights.push(await tall());
eq('the popup shows a break without scrolling', heights, [0, 0, 0]);
await small.close();

// the suggestion when breaks are only picked, and where it sits
await x.stop();
const picked = [];
for (const b of ['short', 'long', 'short']) { await app.click(`#phases [data-p=${b}]`); await wait(300); picked.push(await app.textContent('#idea')); }
eq('picking a break brings another suggestion each time', new Set(picked).size, 3);
for (const lang of ['en', 'ar']) {
  await x.setS({ lang });
  for (const [w, h] of [[1366, 641], [1093, 512], [1920, 950], [1920, 1200]]) {
    await app.setViewportSize({ width: w, height: h }); await wait(250);
    const r = await app.evaluate(() => { const b = id => document.getElementById(id).getBoundingClientRect(); return { cup: b('art').toJSON(), idea: b('rest').toJSON(), quote: document.getElementById('quote').hidden, over: document.documentElement.scrollHeight - innerHeight }; });
    check(`${lang} ${w}x${h}: it is under the tomato, with no scrolling`, r.idea.top >= r.cup.bottom - 1 && Math.abs(r.idea.left + r.idea.width / 2 - r.cup.left - r.cup.width / 2) < 3 && r.quote && r.over <= 0, r);
  }
}
eq('no page errors', x.errors, []);
await x.close(); done();
