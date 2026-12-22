// A small timer in the corner of websites while a session runs.
// It lives in a closed shadow root so pages can't restyle it, and it never blocks clicks around it.
(() => {
  // Skip if a working copy is already here. After the extension is updated, the old copy stops
  // working, and this new one replaces its leftover box.
  if (window.top !== window || (window.__ppOverlay && window.__ppOverlay())) return;
  window.__ppOverlay = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  document.querySelectorAll('pixel-pomodoro-timer').forEach(e => e.remove());

  const TXT = {
    en: { focus: 'Focus', short: 'Short break', long: 'Long break', paused: 'Paused', pause: 'Pause', resume: 'Resume', hide: 'Hide until the next session', open: 'Open Pixel Pomodoro', locked: 'Strict mode: finish this session first' },
    ar: { focus: 'تركيز', short: 'استراحة قصيرة', long: 'استراحة طويلة', paused: 'متوقف مؤقتًا', pause: 'إيقاف مؤقت', resume: 'استئناف', hide: 'إخفاء حتى الجلسة التالية', open: 'افتح بيكسل بومودورو', locked: 'الوضع الصارم: أنهِ هذه الجلسة أولًا' }
  };
  // It only runs once the timer on websites was turned on, so 'on' is its default.
  const DEF = { focus: 25, short: 5, long: 15, overlay: true, overlayPos: 'br', strict: false, lang: 'auto' };
  let S = DEF, ST = { status: 'idle' }, host, root, el, timer, hiddenKey = null, alive = true;

  const lang = () => S.lang === 'en' || S.lang === 'ar' ? S.lang : (navigator.language || 'en').toLowerCase().startsWith('ar') ? 'ar' : 'en';
  const left = () => ST.status === 'running' ? Math.max(0, ST.endAt - Date.now()) : ST.status === 'paused' ? ST.remaining : 0;
  const fmt = ms => { const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60, p = n => String(n).padStart(2, '0'); return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`; };
  const phaseKey = () => ST.phase + ':' + (ST.endAt || ST.remaining) + ':' + ST.duration;
  const send = action => { try { return chrome.runtime.sendMessage({ to: 'bg', action }).catch(stop); } catch (e) { stop(); } };

  // If the extension is reloaded or removed, this old copy quietly goes away.
  function stop() { alive = false; clearInterval(timer); host && host.remove(); }

  function build() {
    host = document.createElement('pixel-pomodoro-timer');
    host.style.cssText = 'all:initial;position:fixed;z-index:2147483646;';
    root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = `<style>
      @media (prefers-reduced-motion:reduce){*{transition-property:opacity!important;animation:none!important}}
      :host{all:initial}
      .w{display:flex;align-items:center;gap:8px;height:36px;animation:in .3s ease-out;padding:0 6px 0 10px;border-radius:12px;background:rgba(22,15,13,.9);color:#F1E8DF;
        font:600 13px/1 "Segoe UI",-apple-system,BlinkMacSystemFont,Roboto,"Noto Sans","Geeza Pro","Noto Sans Arabic",system-ui,sans-serif;box-shadow:0 10px 30px -8px rgba(0,0,0,.55),0 0 0 1px rgba(255,236,220,.12);
        backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);user-select:none;opacity:.92;transition:opacity .2s}
      .w:hover,.w:focus-within{opacity:1}
      @keyframes in{from{opacity:0;transform:translateY(4px)}}
      .w.rtl{direction:rtl;padding:0 10px 0 6px}
      .d{width:9px;height:9px;border-radius:2px;background:var(--c);flex:none;transition:background .6s}
      .w.paused .d{opacity:.5}
      .t{font:700 14px/1 ui-monospace,"Cascadia Mono",Consolas,"SF Mono",Menlo,"Roboto Mono","Noto Sans Mono",monospace;letter-spacing:.02em;cursor:pointer;direction:ltr}
      .p{color:#BBAEA3;font-weight:600;font-size:12px;line-height:1.6;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer}
      .bs{display:flex;max-width:0;margin-inline-start:-8px;opacity:0;overflow:hidden;transition:max-width .24s cubic-bezier(.22,1,.36,1),margin .24s cubic-bezier(.22,1,.36,1),opacity .2s}
      .w:hover .bs,.w:focus-within .bs{max-width:52px;margin-inline-start:0;opacity:1}
      .b{display:inline-flex;flex:none;width:24px;height:24px;border:0;border-radius:7px;background:transparent;color:#BBAEA3;cursor:pointer;padding:0;align-items:center;justify-content:center}
      .b:hover:not(:disabled){background:rgba(255,238,224,.1);color:#fff}
      .b:disabled{opacity:.35;cursor:not-allowed}
      .b svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
      .b:focus-visible,.t:focus-visible{outline:2px solid var(--c);outline-offset:-2px}
    </style>
    <div class="w" part="w"><i class="d"></i><span class="t" tabindex="0" role="button"></span><span class="p"></span>
      <span class="bs"><button class="b" data-a="toggle"></button><button class="b" data-a="hide"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button></span></div>`;
    el = root.querySelector('.w');
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-a]');
      if (b && b.dataset.a === 'toggle') { send('toggle'); return; }
      if (b && b.dataset.a === 'hide') { hiddenKey = phaseKey(); render(); return; }
      if (e.target.closest('.t,.p')) send('open');
    });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest('.t')) send('open'); });
    (document.body || document.documentElement).append(host);
  }

  function place() {
    const p = S.overlayPos || 'br', s = host.style;
    s.top = p[0] === 't' ? '14px' : 'auto'; s.bottom = p[0] === 'b' ? '14px' : 'auto';
    s.left = p[1] === 'l' ? '14px' : 'auto'; s.right = p[1] === 'r' ? '14px' : 'auto';
  }

  function render() {
    if (!alive) return;
    const show = S.overlay !== false && ST.status && ST.status !== 'idle' && hiddenKey !== phaseKey() && !document.fullscreenElement;
    if (!show) { if (host) host.style.display = 'none'; clearInterval(timer); timer = null; return; }
    if (!host || !host.isConnected) build();
    host.style.display = 'block';
    place();
    const L = TXT[lang()], focus = ST.phase === 'focus', paused = ST.status === 'paused';
    const locked = S.strict && focus;
    el.classList.toggle('rtl', lang() === 'ar');
    el.classList.toggle('paused', paused);
    el.style.setProperty('--c', paused ? '#887B71' : focus ? '#FF5B4A' : '#5ED3A8');
    root.querySelector('.p').textContent = paused ? L.paused : ST.task || L[ST.phase] || '';
    root.querySelector('.t').title = root.querySelector('.p').title = L.open;
    const tg = root.querySelector('[data-a=toggle]');
    tg.disabled = locked && !paused;
    tg.title = tg.ariaLabel = tg.disabled ? L.locked : paused ? L.resume : L.pause;
    tg.innerHTML = paused ? '<svg viewBox="0 0 24 24"><path d="m7 4 13 8-13 8V4Z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';
    const hb = root.querySelector('[data-a=hide]'); hb.title = hb.ariaLabel = L.hide;
    tick();
    if (!timer && ST.status === 'running') timer = setInterval(tick, 500);
    if (ST.status !== 'running') { clearInterval(timer); timer = null; }
  }

  function tick() {
    if (!el) return;
    if (!window.__ppOverlay || !(() => { try { return !!chrome.runtime.id; } catch (e) { return false; } })()) { stop(); return; }
    root.querySelector('.t').textContent = fmt(left());
  }

  try {
    chrome.storage.local.get(['settings', 'state'], r => {
      if (chrome.runtime.lastError) return;
      S = { ...DEF, ...(r.settings || {}) }; ST = { status: 'idle', ...(r.state || {}) };
      render();
    });
    chrome.storage.onChanged.addListener((c, area) => {
      if (area !== 'local' || !alive) return;
      if (c.settings) S = { ...DEF, ...(c.settings.newValue || {}) };
      if (c.state) ST = { status: 'idle', ...(c.state.newValue || {}) };
      if (c.settings || c.state) render();
    });
  } catch (e) { return; }
  document.addEventListener('fullscreenchange', render);
})();
