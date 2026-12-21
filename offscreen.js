// A hidden page that plays the 8-bit chime and keeps the toolbar countdown ticking.
let ctx, worker;

// The chime: no sound files, the notes are made here.
function play(kind, volume) {
  ctx = ctx || new AudioContext();
  // wake: an alarm-clock triple beep; warn: two soft notes.
  if (kind === 'wake') return beeps([1318.5, 1318.5, 1318.5, 0, 1318.5, 1318.5, 1318.5], volume, 'square', 0.09, 0.08);
  if (kind === 'warn') return beeps([659.25, 880], volume * 0.7, 'triangle', 0.22, 0.05);
  const notes = kind === 'goal' ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5] : kind === 'focus' ? [523.25, 659.25, 783.99, 1046.5] : [783.99, 659.25, 523.25, 659.25];
  const t0 = ctx.currentTime + 0.05;
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = i === notes.length - 1 ? 'triangle' : 'square';
    o.frequency.value = f;
    const t = t0 + i * 0.13, len = i === notes.length - 1 ? 0.6 : 0.12;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12 * volume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + len + 0.05);
  });
}

function beeps(freqs, volume, type, len, gap) {
  ctx = ctx || new AudioContext();
  const t0 = ctx.currentTime + 0.05;
  freqs.forEach((f, i) => {
    if (!f) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * (len + gap);
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14 * volume, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05);
  });
}

chrome.runtime.onMessage.addListener(m => {
  if (m.to !== 'offscreen') return;
  if (m.kind) play(m.kind, m.volume ?? 0.6);
  if (m.tick === true && !worker) {
    worker = new Worker('tick-worker.js');
    worker.onmessage = () => chrome.runtime.sendMessage({ to: 'bg', action: 'tick' }).catch(() => {});
  }
  if (m.tick === false && worker) { worker.terminate(); worker = null; }
});
