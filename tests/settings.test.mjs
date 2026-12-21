// Uses every control in Settings the way a person does, and checks that it is saved, still there after a
// reload, and that the timer page fits on the screen.
import { launch, check, eq, done, wait } from './lib.mjs';
const x = await launch({ settings: { sites: ['facebook.com', 'instagram.com', 'x.com'] } });
const S = () => x.get('settings');
let p = await x.app('settings');
const open = s => p.click('#t_' + s);

for (const s of ['timer', 'block', 'breaks', 'alerts', 'quotes', 'general']) { await open(s); eq('only one section shows: ' + s, await p.locator('.panel:visible').count(), 1); }

// every switch, both ways
const where = { timer: ['autoBreak', 'autoFocus', 'awayNote'], breaks: ['calm', 'warn1', 'wake', 'phone'], alerts: ['sound', 'notify', 'remind'], block: ['block'] };
for (const [sec, keys] of Object.entries(where)) {
  await open(sec);
  for (const k of keys) {
    const a = await p.isChecked(`[data-s=${k}]`), sw = p.locator('.sw', { has: p.locator(`[data-s=${k}]`) });
    await sw.click(); await wait(150); const b = (await S())[k];
    await sw.click(); await wait(150); const c = (await S())[k];
    check('switch: ' + k, b === !a && c === a, [a, b, c]);
  }
}
// number steppers
await open('timer');
for (const [k, want] of [['focus', 30], ['short', 6], ['long', 16], ['interval', 5], ['goal', 9]]) { await p.click(`.step[data-k=${k}] button:last-child`); await wait(120); eq('number: ' + k, (await S())[k], want); }
await p.fill('.step[data-k=focus] input', '999'); await p.keyboard.press('Enter'); await wait(150);
eq('a number too big stops at the limit', (await S()).focus, 180);

// the three big sites
await open('block');
const lv = async (part, l) => { await p.click(`[data-part=${part}] [data-l=${l}]`); await wait(150); const s = await S(); return [s.sites.join(), s.parts.join()]; };
eq('Facebook: no Reels', await lv('watch', 'short'), ['instagram.com,x.com', 'shorts,reels,watch']);
eq('Instagram: open', await lv('reels', 'open'), ['x.com', 'shorts,watch']);
eq('YouTube: blocked', (await lv('shorts', 'block'))[0], 'x.com,youtube.com');
await x.run();
const blocked = async u => { const t = await x.visit(u); const b = t.url().includes('blocked.html'); await t.close(); return b; };
eq('and the browser follows', [await blocked('https://www.facebook.com/groups/1'), await blocked('https://www.facebook.com/reel/1'), await blocked('https://www.instagram.com/reels/'), await blocked('https://www.youtube.com/')], [false, true, false, true]);
await x.stop();
await p.fill('#addIn', 'facebook.com'); await p.keyboard.press('Enter'); await wait(150);
check('typing one of them points to its row', await p.isVisible('#addMsg') && await p.getAttribute('[data-part=watch] [data-l=block]', 'aria-checked') === 'true');
await p.fill('#addIn', 'https://www.example.com/page'); await p.keyboard.press('Enter'); await wait(150);
check('a site is added from any address', (await S()).sites.includes('example.com'));
await p.click('[data-rm="example.com"]'); await wait(150); check('and removed', !(await S()).sites.includes('example.com'));
await p.click('#toastBtn'); await wait(150); check('and brought back with undo', (await S()).sites.includes('example.com'));
await p.click('#suggestAll'); await p.click('[data-add="temu.com"]'); await wait(150); check('a suggestion is added', (await S()).sites.includes('temu.com'));
for (const l of ['easy', 'strict', 'wait']) await p.click(`#leave [data-l=${l}]`), await wait(120), eq('leaving early: ' + l, [(await S()).strict, (await S()).wait], [l === 'strict', l === 'wait']);

// lists
const pick = async (sec, sel, v, k) => { await open(sec); await p.selectOption(sel, String(v)); await wait(150); eq('list: ' + k, String((await S())[k]), String(v)); };
await x.setS({ remind: true, phone: true, ntfyTopic: 'pixel-test' });
await pick('breaks', '#wakeFor', 30, 'wakeFor'); await pick('breaks', '#phoneEvery', 5, 'phoneEvery'); await pick('breaks', '#phoneMax', 10, 'phoneMax');
await pick('alerts', '#tone', 'wood', 'tone'); await pick('alerts', '#remindAt', 600, 'remindAt'); await pick('quotes', '#qlang', 'both', 'quoteLang');
await open('alerts'); await p.fill('#vol', '0.3'); await wait(150); eq('volume', (await S()).volume, 0.3);
await x.setS({ sound: false }); check('sound choices hide when sound is off', await p.isHidden('#volRow') && await p.isHidden('#toneRow')); await x.setS({ sound: true });

// your own words
await open('breaks'); await p.fill('#lineIn', 'Get up!'); await p.click('#lineAdd'); await wait(150); eq('your message', (await S()).myLines, ['Get up!']);
await p.locator('.sw', { has: p.locator('[data-s=onlyMyLines]') }).click(); await wait(150); eq('only my messages', (await S()).onlyMyLines, true);
await p.click('#topicNew'); await wait(150); check('a new phone topic', /^pixel-pomodoro-\w{14}$/.test((await S()).ntfyTopic));
await open('quotes'); await p.fill('#qIn', 'Keep going'); await p.fill('#aIn', 'Me'); await p.click('#qAdd'); await wait(150); eq('your quote', (await S()).myQuotes, [{ a: 'Me', q: 'Keep going' }]);

// language, reload, reset
await pick('general', '#lang', 'ar', 'lang');
eq('the page turns to Arabic', await p.getAttribute('html', 'dir'), 'rtl');
const before = await S(); await p.reload(); await wait(400);
check('a reload keeps the open section', await p.isVisible('#p_general'));
eq('and every setting', await S(), before);
await p.click('#resetAll'); await p.click('#dlgYes'); await wait(300);
const r = await S(); eq('reset brings the defaults back and keeps your words', [r.focus, r.tone, r.myLines, r.lang], [25, 'classic', ['Get up!'], 'ar']);
await x.set({ stats: { '2026-01-01': { n: 3, ms: 1 } } }); await p.click('#clearStats'); await p.click('#dlgYes'); await wait(300); eq('clear progress', await x.get('stats'), {});

// nothing sticks out sideways, in both languages and both sizes
for (const lang of ['en', 'ar']) for (const pop of [true, false]) {
  await x.setS({ lang, phone: true, ntfyTopic: 'pixel-pomodoro-abcdefghijkmnp', remind: true });
  const q = await x.app('settings', pop), bad = [];
  for (const s of ['timer', 'block', 'breaks', 'alerts', 'quotes', 'general']) { await q.click('#t_' + s); if (await q.evaluate(() => { const v = document.getElementById('views'); return v.scrollWidth > v.clientWidth + 1 || [...document.querySelectorAll('.panel:not([hidden]) .seg button,.snav button,.panel:not([hidden]) .btn')].some(b => b.scrollWidth > b.clientWidth + 1); })) bad.push(s); }
  eq(`fits sideways: ${lang}, ${pop ? 'popup' : 'full page'}`, bad, []);
  await q.close();
}
// the full-page timer on one screen
const t = await x.app('timer'), over = [];
for (const lang of ['en', 'ar']) for (const phase of ['focus', 'short']) {
  await x.setS({ lang }); await x.run(phase, { mins: 5, gone: 1, doneAt: Date.now() });
  for (const [width, height] of [[1366, 768], [1366, 641], [1536, 730], [1280, 580], [1093, 512], [1920, 950], [1920, 1080], [2560, 1300], [800, 900]]) {
    await t.setViewportSize({ width, height }); await wait(120);
    const o = await t.evaluate(() => document.documentElement.scrollHeight - innerHeight); if (o > 0) over.push([lang, phase, width, height, o]);
  }
}
await t.setViewportSize({ width: 1366, height: 641 });
for (const lang of ['en', 'ar']) { await x.setS({ lang }); await wait(200); check('timer on the left, tomato on the right: ' + lang, await t.evaluate(() => document.getElementById('main').getBoundingClientRect().right < document.getElementById('art').getBoundingClientRect().left)); }
eq('the timer page needs no scrolling', over, []);
eq('no page errors', x.errors, []);
await x.close(); done();
