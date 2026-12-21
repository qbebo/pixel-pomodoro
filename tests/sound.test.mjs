// Plays every alert sound into a buffer and checks that it can be heard and doesn't distort.
import fs from 'fs';
import { launch, check, eq, done, ROOT } from './lib.mjs';
const src = fs.readFileSync(ROOT + '/offscreen.js', 'utf8').split('chrome.runtime.onMessage')[0].replace('let ctx, worker;', 'let ctx = oc;');
const x = await launch(), p = await x.visit('https://example.com/');
for (const tone of ['classic', 'bell', 'soft', 'wood']) for (const kind of ['focus', 'break', 'goal']) {
  const peak = await p.evaluate(async ([src, kind, tone]) => {
    const oc = new OfflineAudioContext(1, 44100 * 4, 44100);
    new Function('oc', 'kind', 'tone', src + '\nplay(kind, 1, tone);')(oc, kind, tone);
    return (await oc.startRendering()).getChannelData(0).reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  }, [src, kind, tone]);
  check(`${tone}, ${kind}`, peak > 0.05 && peak <= 1, peak);
}
await x.close(); done();
