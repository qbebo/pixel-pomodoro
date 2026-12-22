// The harvest, undo, kept minutes, recent tasks, the window's light, the living garden and the notification pictures.
import { launch, check, eq, done, wait } from './lib.mjs';
import { todayKey } from '../src/core.js';
const x = await launch({ settings: { wait: false, sites: ['facebook.com'] } });
const st = () => x.get('state'), k = todayKey(), day = async () => (await x.get('stats') || {})[k] || null;
const cmd = (action, arg) => app.evaluate(m => chrome.runtime.sendMessage({ to: 'bg', ...m }), { action, arg });
await x.set({ seen: { parts: 1 } });
const app = await x.app();
const near = (a, b, d = 3000) => Math.abs(a - b) < d, MIN = 60000;

// leaving early keeps the minutes, and can be taken back
await x.run('focus', { gone: 14, sid: 5, cycle: 2, task: 'Math' });
const before = await st();
await app.click('#skip'); await wait(500);
let e = await day();
check('skipping keeps the minutes, not a tomato', e.n === 0 && near(e.ms, 14 * MIN), e);
check('it says so, with Undo', (await app.textContent('#toastT')) === 'Session skipped, 14m kept' && await app.isVisible('#toastBtn'), await app.textContent('#toastT'));
eq('the break began', (await st()).phase, 'short');
await app.click('#toastBtn'); await wait(500);
let s = await st();
check('Undo goes back to the same session', s.phase === 'focus' && s.status === 'running' && s.sid === 5 && s.cycle === 2 && s.task === 'Math' && near(s.endAt, before.endAt), s);
eq('and takes the minutes out again', await day(), null);
check('Undo works once', !(await cmd('undo')).ok);
await x.set({ stats: { [k]: { n: 2, ms: 50 * MIN } } });
await x.run('focus', { gone: 6, sid: 6 }); await app.click('#reset'); await wait(400);
e = await day(); check('Reset keeps them too', e.n === 2 && near(e.ms, 56 * MIN), e);
await cmd('start'); check('starting something new closes the way back', !(await cmd('undo')).ok);
await x.run('focus', { gone: 0.5, sid: 7 }); await app.click('#reset'); await wait(400);
check('half a minute is not kept', near((await day()).ms, 56 * MIN) && (await app.textContent('#toastT')) === 'Session reset');
await x.run('focus', { gone: 9, sid: 8 }); await x.set({ state: { ...(await st()), status: 'paused', remaining: 16 * MIN } });
await app.click('#reset'); await wait(300); await app.click('#toastBtn'); await wait(400);
eq('a paused session comes back paused', [(await st()).status, (await st()).remaining], ['paused', 16 * MIN]);
await x.run('short', { mins: 5, gone: 2, sid: 9 }); await app.click('#skip'); await wait(300); await app.click('#toastBtn'); await wait(400);
s = await st(); check('a break can come back too', s.phase === 'short' && s.status === 'running' && near(s.endAt - Date.now(), 3 * MIN), s);
await x.setS({ strict: true }); await x.run('focus', { gone: 5, sid: 10 });
check('strict mode still cannot be left', !(await cmd('skip')).ok && !(await cmd('reset')).ok && !(await cmd('undo')).ok);
await x.setS({ strict: false });

// the end time
await x.run('focus', { gone: 5 });
const clock = await app.evaluate(async () => { const { state } = await chrome.storage.local.get('state'); return new Date(state.endAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); });
eq('it says when the session ends', await app.textContent('#label'), 'Focusing until ' + clock);
await x.set({ state: { ...(await st()), status: 'paused', remaining: MIN } }); eq('not while paused', await app.textContent('#label'), 'Paused');

// the light outside, and the clouds
await app.bringToFront();
const pic = () => app.evaluate(() => document.getElementById('art').toDataURL());
await wait(900); const cloudy = await pic(); await wait(400);
check('a paused window holds still', cloudy === await pic());
await x.stop(); await wait(300); const views = [];
for (const h of [6, 12, 18, 23]) { await app.evaluate(h => { globalThis.__ppHour = h; document.dispatchEvent(new Event('visibilitychange')); }, h); await wait(300); views.push(await pic()); }
eq('morning, day, evening and night look different', new Set(views).size, 4);
await app.evaluate(() => { globalThis.__ppHour = 12; });
const sunny = () => app.evaluate(() => { const cv = document.getElementById('art'), q = cv.width / 58, d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let y = 1; y < 16; y++) for (let x = 44; x < 57; x++) { const i = (Math.floor((y + 0.5) * q) * cv.width + Math.floor((x + 0.5) * q)) * 4; if (d[i] > 245 && d[i + 1] > 235) n++; } return n; });
await x.run('focus', { gone: 5 }); await wait(900); const sun = await sunny();
await x.set({ state: { ...(await st()), status: 'paused', remaining: 20 * MIN } }); await wait(900);
check('clouds cover the sun while paused', sun > 10 && await sunny() < 3, [sun, await sunny()]);

// the harvest
const text = () => app.evaluate(() => document.getElementById('rest').classList.contains('reaping') ? document.getElementById('yield').textContent : null);
const finish = async stats => { await x.set({ stats: { [k]: stats } }); await x.run('focus', { gone: 5, sid: Date.now() }); await x.set({ state: { ...(await st()), endAt: Date.now() + 100 } }); const said = []; for (let i = 0; i < 70; i++) { const now = await text(); if (now !== null && now !== said.at(-1)) said.push(now); if (said.length && now === null) break; await wait(100); } return said; };
eq('a finished session drops into the basket', await finish({ n: 5, ms: 1 }), ['5 tomatoes today', '6 tomatoes today']);
check('then the first breath begins', await app.evaluate(() => document.getElementById('rest').classList.contains('guiding')) && (await app.textContent('#breath')) === 'Breathe in');
const other = await x.app(); await wait(300);
check('it shows once, not again in the next window', !(await other.evaluate(() => document.getElementById('rest').classList.contains('reaping')))); await other.close(); await app.bringToFront();
eq('the one that reaches the goal is golden', (await finish({ n: 7, ms: 1 })).at(-1), 'Goal reached: a golden tomato!');
await x.run('focus', { gone: 5 }); await app.click('#skip'); await wait(300);
check('a skipped session has no harvest', await text() === null);
await x.run('focus', { gone: 5 }); await wait(300); check('and nothing of it shows during focus', await app.isHidden('#rest'));

// recent tasks
await x.stop(); await x.set({ stats: { [k]: { n: 3, ms: 1, tasks: { Math: 2, Biology: 1 } }, '2026-01-02': { n: 1, ms: 1, tasks: { Essay: 1 } } }, recent: [] });
for (const task of ['Math', 'Biology']) { await x.run('focus', { gone: 5, sid: Date.now(), task }); await cmd('reset'); } await x.stop(); await wait(300);
const names = () => app.locator('#recent [role=option]').allTextContents();
await app.click('#task'); eq('the field offers the last tasks', await names(), ['Biology', 'Math', 'Essay']);
await app.click('#recent [role=option]:nth-child(2)'); await wait(300);
check('one click picks it', (await st()).task === 'Math' && await app.isHidden('#recent'));
await app.click('#task'); eq('the current one is left out', await names(), ['Biology', 'Essay']);
await app.fill('#task', 'es'); eq('typing narrows it down', await names(), ['Essay']);
await app.keyboard.press('ArrowDown'); await app.keyboard.press('Enter'); await wait(300);
eq('the keyboard works too', (await st()).task, 'Essay');
await app.fill('#task', 'New one'); await app.keyboard.press('Enter'); await wait(300); eq('and so does your own', (await st()).task, 'New one');

// another language, another quote
await x.set({ stats: {} }); await x.setS({ lang: 'ar' }); await wait(300);
check('the quote follows the language', /[\u0600-\u06FF]/.test(await app.textContent('#quote'))); await x.setS({ lang: 'en' });

// the living garden
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return todayKey(d); };
await x.set({ stats: { [k]: { n: 1, ms: 25 * MIN }, [ago(2)]: { n: 8, ms: 200 * MIN, golden: true, goal: 8, tasks: { Math: 3 } } } });
const g = await x.app('garden', true); await g.bringToFront();
check('no day is open at first', await g.isHidden('#bedDay'));
await g.click(`#beds [data-k="${ago(2)}"]`);
const told = await g.textContent('#bedDay'); check('a day shows its tomatoes, time, goal and tasks', ['8 tomatoes', '3h 20m', 'Goal reached', 'Math', '×3'].every(w => told.includes(w)), told);
await g.click(`#beds [data-k="${ago(2)}"]`); check('a second click closes it', await g.isHidden('#bedDay'));
const reds = () => g.evaluate(() => { const cv = document.getElementById('bed'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data, w = cv.width, r = cv.getBoundingClientRect(); return [...document.querySelectorAll('#beds button')].map(b => { const q = b.getBoundingClientRect(), a = Math.round((q.left - r.left) / r.width * w), z = Math.round((q.right - r.left) / r.width * w); let n = 0; for (let y = 0; y < cv.height; y += 2) for (let x = a; x < z; x += 2) { const i = (y * w + x) * 4; if (d[i] > 225 && d[i + 1] < 90 && d[i + 2] < 80) n++; } return n > 0; }); });
const want = [false, false, false, false, true, false, true];
eq('each plant stands over its own day', await reds(), want);
await x.setS({ lang: 'ar' }); await wait(300); eq('in Arabic too', await reds(), want); await x.setS({ lang: 'en' }); await wait(300);
const box = await g.locator(`#beds [data-k="${ago(2)}"]`).boundingBox(), bed = await g.locator('#bed').boundingBox();
await g.mouse.click(box.x + box.width / 2, bed.y + bed.height / 2); check('clicking the plant itself works', (await g.textContent('#bedDay')).includes('8 tomatoes'));
const shot = () => g.evaluate(() => document.getElementById('bed').toDataURL());
let a = await shot(); await wait(1200); check('the garden holds still on a normal day', a === await shot());
await x.set({ stats: { [k]: { n: 8, ms: 1, golden: true, goal: 8 } } }); await wait(300);
const wings = new Set(); for (let i = 0; i < 8; i++) { wings.add(await shot()); await wait(300); } // at rest it opens and closes its wings
check('a butterfly comes when the goal is reached', wings.size > 1);

// notifications
const icons = await x.bg(async () => { const o = []; for (const n of ['done', 'goal', 'clock', 'tea', 'away', 'sprout']) o.push(await self.__ppTest.icon(n)); return o; });
check('every kind of note has its own picture', new Set(icons).size === 6 && icons.every(i => i.startsWith('data:image/png')));
const notes = () => x.bg(async () => Object.keys(await new Promise(r => chrome.notifications.getAll(r))));
await x.run('focus', { gone: 5, sid: 77 }); await x.set({ state: { ...(await st()), endAt: Date.now() + 100 } }); await wait(2500);
check('and the browser accepts it', (await notes()).includes('pp-phase'), await notes());
// an Arabic browser with the app in English
const mixed = await x.ctx.newPage(); await mixed.addInitScript(() => Object.defineProperty(navigator, 'language', { get: () => 'ar-EG' }));
await x.run('focus', { gone: 5 }); await mixed.goto(`chrome-extension://${x.id}/app.html?full=1#timer`); await wait(300);
check('times are in the language of the app', /^Focusing until \d{1,2}:\d\d [AP]M$/.test(await mixed.textContent('#label')), await mixed.textContent('#label'));
eq('no page errors', x.errors, []);
await x.close(); done();
