import { launch, check, eq, done, wait } from './lib.mjs';
const x = await launch();
const blocked = p => p.url().includes('blocked.html');
const s0 = await x.get('settings');
eq('a new install closes Shorts and Reels and waits before leaving', [s0.parts, s0.wait], [['shorts', 'reels', 'watch'], true]);

await x.run();
let p = await x.visit('https://www.youtube.com/watch?v=lecture0001');
check('a lecture opens during focus', !blocked(p), p.url());
await p.evaluate(() => history.pushState({}, '', '/shorts/abc')); await wait(500);
check('clicking a Short inside YouTube is blocked', blocked(p), p.url());
eq('the block page names Shorts', (await p.textContent('#tag')).includes('YouTube Shorts'), true);
check('Shorts cannot be allowed', await p.isHidden('#allowBtn'));
await p.click('#back'); await wait(600);
check('back returns to the lecture', p.url().endsWith('/watch?v=lecture0001'), p.url());
p = await x.visit('https://www.youtube.com/shorts/abc');
check('a direct Shorts link is blocked', blocked(p), p.url());
await p.click('#back'); await wait(600);
check('with nothing to go back to, it opens YouTube home', p.url() === 'https://www.youtube.com/', p.url());
p = await x.visit('https://www.instagram.com/user/reel/1/');
check('Instagram stays blocked completely', blocked(p));

await x.run('short', { mins: 5, gone: 1 });
p = await x.visit('https://www.facebook.com/groups/77');
check('sites open on a break', !blocked(p));

// allowing a page from the block page
await x.setS({ sites: ['facebook.com', 'youtube.com'] });
await x.run();
p = await x.visit('https://www.youtube.com/watch?v=lecture0001&list=PLcourse01');
check('YouTube is blocked when added', blocked(p));
await p.click('#allowBtn');
eq('it asks: video or playlist', await p.locator('#pick label').count(), 2);
await p.click('#pick label:nth-of-type(2)');
await p.click('#pick .go button:first-child'); await wait(300);
check('the wait shows', await p.isVisible('.waitDlg'));
check('the leave button is off while waiting', await p.isDisabled('.waitDlg .btn'));
await p.keyboard.press('Enter'); await wait(200);
check('Enter keeps you focusing', !(await p.locator('.waitDlg').count()) && !(await x.get('settings')).allow);
await p.click('#pick .go button:first-child');
await p.waitForSelector('.waitDlg .btn:not(:disabled)', { timeout: 18000 });
await p.click('.waitDlg .btn'); await wait(1200);
check('after the wait the page opens', p.url().includes('list=PLcourse01') && !blocked(p), p.url());
p = await x.visit('https://www.youtube.com/watch?v=lecture0002&list=PLcourse01&index=2');
check('another video of the playlist opens', !blocked(p), p.url());
await p.evaluate(() => history.pushState({}, '', '/watch?v=funnycats01')); await wait(500);
check('a video outside it is blocked', blocked(p));
await p.click('#back'); await wait(600);
check('back returns to the playlist video', p.url().includes('lecture0002'), p.url());
const a = (await x.get('settings')).allow[0];
check('it is allowed for today only', a.k === 'list' && /^\d{4}-/.test(a.until), a);
check('it got a readable name', (a.t || '').startsWith('Lecture on'), a);

// on a break the block page suggests a rest, not the site
{
  const { sites } = await x.get('settings'); await x.setS({ sites: ['facebook.com'] }); await x.run();
  const q = await x.visit('https://www.facebook.com/groups/1'); await q.waitForURL(/blocked\.html/, { timeout: 8000 }).catch(() => {});
  check('focus: a quote', await q.isVisible('#bq') && await q.isHidden('#open'));
  await x.run('short', { mins: 5, gone: 1 }); await wait(400);
  check('break: what to do instead, and going back is the main button', await q.isVisible('#openTitle') && await q.isHidden('#bq') && await q.isHidden('#another') && (await q.getAttribute('#back', 'class')) === 'primary' && (await q.getAttribute('#open', 'class')) === 'btn');
  await x.stop(); await wait(300);
  check('stopped: the site can be opened', await q.isVisible('#open') && await q.isHidden('#mini') && await q.isHidden('#back'));
  await q.close(); await x.setS({ sites }); await x.run();
}

// strict mode
await x.setS({ strict: true });
p = await x.visit('https://www.facebook.com/groups/77');
await p.locator('#allowNo').waitFor({ timeout: 5000 }).catch(() => {}); // until the page has drawn itself
check('strict: no allow button', blocked(p) && await p.isHidden('#allowBtn') && await p.isVisible('#allowNo'));
await x.setS({ strict: false });

// reset and skip
const app = await x.app();
await app.click('#reset'); await wait(200);
check('reset asks for the wait', await app.isVisible('.waitDlg'));
await app.keyboard.press('Escape'); await wait(150);
eq('Escape keeps the session', (await x.get('state')).status, 'running');
const direct = await app.evaluate(() => chrome.runtime.sendMessage({ to: 'bg', action: 'skip' }));
eq('skip without the wait is refused', direct.ok, false);
await app.click('#skip');
await app.waitForSelector('.waitDlg .btn:not(:disabled)', { timeout: 18000 });
await app.click('.waitDlg .btn'); await wait(500);
eq('after the wait skip works', (await x.get('state')).phase, 'short');
await x.run('focus', { gone: 0.5 });
await app.click('#reset'); await wait(300);
eq('the first minute is free', (await x.get('state')).status, 'idle');
await x.run();
await app.click('#reset'); await wait(200);
await x.run('short', { mins: 5, gone: 0 }); await wait(600);
eq('the wait closes when the session ends', await app.locator('.waitDlg').count(), 0);

// settings
await x.run();
const st = await x.app('settings');
await st.click('#t_block');
await st.click('#blockRow .sw'); await wait(200);
check('turning blocking off waits', await st.isVisible('.waitDlg')); await st.keyboard.press('Escape');
await st.click('[data-part=reels] [data-l=open]'); await wait(200);
check('opening Reels waits', await st.isVisible('.waitDlg')); await st.keyboard.press('Escape');
await st.click('[data-part=watch] [data-l=short]'); await wait(200);
check('opening a blocked site waits', await st.isVisible('.waitDlg')); await st.keyboard.press('Escape');
await st.click('#leave [data-l=easy]'); await wait(200);
check('making leaving easier waits', await st.isVisible('.waitDlg')); await st.keyboard.press('Escape');
eq('nothing changed', await x.get('settings').then(s => [s.block, s.sites.length, s.parts.length, s.wait]), [true, 2, 3, true]);
await st.click('#leave [data-l=strict]'); await wait(300);
eq('making it stricter is instant', (await x.get('settings')).strict, true);
check('strict locks the choices', await st.isDisabled('#leave [data-l=easy]') && await st.isDisabled('#allowIn') && await st.isDisabled('[data-part=reels] [data-l=open]'));
await x.setS({ strict: false }); await x.stop();
await st.fill('#allowIn', 'https://youtube.com/'); await st.keyboard.press('Enter');
check('a home page is refused with a reason', await st.isVisible('#allowMsg'));
await st.fill('#allowIn', 'https://www.facebook.com/groups/77/'); await st.keyboard.press('Enter');
await st.click('#allowPick .go button:nth-child(2)'); await wait(300);
eq('added from settings, for good', await x.get('settings').then(s => s.allow.at(-1)), { k: 'page', until: '', v: 'facebook.com/groups/77' });

// people who already use it
await x.setS({ parts: [] }); await wait(200);
const t = await x.app('timer', true);
check('existing users see one note', await t.isVisible('#notice'));
await t.click('#noticeActs button'); await wait(300);
eq('the note turns it on', (await x.get('settings')).parts.length, 3);
check('and goes away', await t.isHidden('#notice'));
eq('no page errors', x.errors, []);
await x.close();
done();
