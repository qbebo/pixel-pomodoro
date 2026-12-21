import { launch, check, eq, done, wait } from './lib.mjs';
import { todayKey, milestones, openLooks, weekStart, weekSum } from '../src/core.js';
const day = (ago, n = 1, golden = false) => { const d = new Date(); d.setDate(d.getDate() - ago); return [todayKey(d), { n, ms: n * 15e5, ...(golden ? { golden: true, goal: 8 } : {}) }]; };
const from = list => Object.fromEntries(list);

const ids = (s, e) => milestones(s, e).filter(m => m.done).map(m => m.id);
eq('a new garden has no badges', ids({}), []);
eq('history from before the update counts', ids(from([day(1, 8, true), day(2, 8, true), day(3, 8, true)])), ['t1', 't10', 's3', 'g1']);
eq('badges stay after the history is gone', ids({}, { t100: 1 }), ['t100']);
eq('looks open with their badges', openLooks({}, { t100: 1, s7: 1 }), ['classic', 'zebra', 'purple']);
eq('week starts on Saturday in Egypt', todayKey(weekStart(new Date(2026, 11, 21), 6)), '2026-12-19');
eq('week starts on Monday elsewhere', todayKey(weekStart(new Date(2026, 11, 21), 1)), '2026-12-21');

const x = await launch({ stats: from([day(1, 9)]) });
const notes = () => x.bg(() => new Promise(r => chrome.notifications.getAll(r)));
const clear = () => x.bg(async () => { for (const k of Object.keys(await new Promise(r => chrome.notifications.getAll(r)))) chrome.notifications.clear(k); });
const app = await x.app('garden');
check('the garden shows 12 badges and 5 looks', await app.locator('.mile').count() === 12 && await app.locator('.look').count() === 5);
eq('one is earned', await app.locator('.mile.on').count(), 1);
await app.locator('[data-look=yellow]').click({ force: true }); await wait(300);
check('a locked look cannot be picked', (await x.get('settings')).look !== 'yellow');

// the 10th tomato
await x.run('focus', { gone: 5 });
await x.set({ state: { ...(await x.get('state')), endAt: Date.now() + 200 } }); await wait(2600);
check('the 10th tomato is saved for good', !!(await x.get('earned')).t10, await x.get('earned'));
eq('the badge adds no notification of its own', Object.keys(await notes()), ['pp-phase']);
const timer = await x.app('timer');
await timer.click('#noticeX'); await wait(300);
for (let i = 0; i < 2 && !(await timer.textContent('#noticeT')).includes('look'); i++) { await timer.click('#noticeX'); await wait(300); }
check('the new look is offered', (await timer.textContent('#noticeT')).includes('Sunny yellow'), await timer.textContent('#noticeT'));
await timer.click('#noticeActs button'); await wait(400);
eq('one click puts it on', (await x.get('settings')).look, 'yellow');
check('the garden marks it', await app.getAttribute('[data-look=yellow]', 'aria-checked') === 'true');
await x.run('focus'); await wait(300);
check('nothing shows during focus', await timer.isHidden('#notice'));

// last week
await x.stop();
const w = weekStart(new Date(), await timer.evaluate(async () => (await import('./src/core.js')).firstDay()));
const at = n => { const d = new Date(w); d.setDate(d.getDate() - n); return todayKey(d); };
await x.set({ stats: { [at(2)]: { n: 6, ms: 9e6, golden: true }, [at(3)]: { n: 2, ms: 3e6 }, [at(9)]: { n: 3, ms: 45e5 } }, seen: {} });
const text = await timer.textContent('#noticeT');
check('last week in one line', text.includes('8 ') && text.includes('Golden days: 1') && text.includes('5 more'), text);
await timer.click('#noticeActs button'); await wait(300);
check('it shows once', !(await timer.textContent('#noticeT')).includes('Last week') || await timer.isHidden('#notice'));

// daily reminder
const today = todayKey(), mins = new Date().getHours() * 60 + new Date().getMinutes();
const remind = async (patch, state) => { await clear(); await x.bg(([a, b]) => chrome.storage.local.set({ settings: a, ...(b ? { state: b } : {}) }), [{ ...(await x.get('settings')), remind: true, ...patch }, state]); await wait(500); await x.bg(() => chrome.storage.local.remove('reminded')); await x.bg(() => self.__ppTest.remind()); await wait(400); return 'pp-remind' in await notes(); };
const recent = Math.max(0, mins - 1);
check('it reminds at the hour', await remind({ remindAt: recent }));
await clear(); await x.bg(() => self.__ppTest.remind()); await wait(300);
check('once a day', !('pp-remind' in await notes()));
await x.set({ stats: { [today]: { n: 1, ms: 15e5 } } });
check('not on a day that has a tomato', !(await remind({ remindAt: recent })));
await x.set({ stats: {} }); await x.run();
check('not during a session', !(await remind({ remindAt: recent })));
await x.stop();
if (mins > 125) check('not when it is over 2 hours late', !(await remind({ remindAt: mins - 125 })));
await clear(); await x.setS({ remind: false }); await x.setS({ remind: true, remindAt: recent }); await wait(400);
check('turning it on after the hour starts tomorrow', !('pp-remind' in await notes()));
const al = await x.bg(() => chrome.alarms.get('remind'));
check('the next one is set', al && al.scheduledTime > Date.now());
await x.run(); check('starting a session keeps it', !!(await x.bg(() => chrome.alarms.get('remind')))); await x.stop();
await x.setS({ remind: false }); check('turning it off removes it', !(await x.bg(() => chrome.alarms.get('remind'))));

// settings, sound and backup
await x.set({ earned: { t1: 5, t10: 6, s7: 7 }, stats: from([day(1, 9)]) });
const set = await x.app('settings');
await set.click('#t_alerts');
await set.selectOption('#tone', 'bell'); await wait(300);
eq('the sound is saved', (await x.get('settings')).tone, 'bell');
await set.click('#t_general');
const [dl] = await Promise.all([set.waitForEvent('download'), set.click('#exportBtn')]);
const file = await dl.path();
await x.set({ earned: {}, stats: {} });
await set.setInputFiles('#importFile', file).catch(async () => set.setInputFiles('input[type=file]', file)); await wait(300);
await set.click('#dlgYes'); await wait(500);
eq('a backup brings the badges back', Object.keys(await x.get('earned')).sort(), ['s7', 't1', 't10']);
eq('no page errors', x.errors, []);
await x.close(); done();
