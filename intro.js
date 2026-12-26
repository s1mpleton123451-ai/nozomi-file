/* Загрузка «Проснуться в 2020» с nozomifile.ru: трек t55 с 16,0 с, дроп на 19,0 с, ещё 2 с, логотип вырастает ровно до логотипа сайта и остаётся на месте: фото наезжает на него снизу, как обычный следующий экран. Под списками тот же логотип на том же месте.
   Бас берётся из intro-env.json (50 кадров/с). Клик после открытия плавно гасит музыку, включённый трек гасит сразу.
   На телефонах выключено (решение Никиты 29.11), проверить там: ?intro */
(() => {
  'use strict';
  const L = document.getElementById('loader'), H = document.documentElement;
  const phone = matchMedia('(pointer: coarse)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  if ((phone && !/[?&]intro\b/.test(location.search)) || /^#(t\d+|zapiski)$/.test(location.hash) || matchMedia('(prefers-reduced-motion: reduce)').matches) return L.remove();
  H.classList.add('intro');
  const $ = s => L.querySelector(s), spam = $('.spam'), disc = $('.disc'), ink = $('.ink'), bar = $('.bar i'), hint = $('.hint');
  spam.textContent = 'у меня больше нет сил '.repeat(Math.ceil(innerWidth * innerHeight / 1150 * 1.35));
  const START = 16, PRE = 3, POST = 2, GROW = 1000, BASE = .2;
  let ENV = null, FPS = 50;
  fetch('intro-env.json').then(r => r.json()).then(j => { ENV = j.v; FPS = j.fps; }).catch(() => {});
  const envAt = s => ENV ? (ENV[Math.max(0, Math.min(ENV.length - 1, Math.round(s * FPS)))] || 0) / 99 : 0;
  const au = new Audio('tracks/t55.m4a'); au.preload = 'auto'; au.volume = BASE;
  let t0 = performance.now(), playing = false, asking = false, fading = false, dropped = false, open = false, morph = 0;
  const tl = () => (performance.now() - t0) / 1000, synced = () => playing && !au.paused && au.currentTime >= START - .3;
  const an = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(.5)', offset: PRE / (PRE + POST) }, { transform: 'scaleX(1)' }], { duration: (PRE + POST) * 1000, fill: 'forwards' });

  /* звук: если браузер не разрешил, включится от первого касания, в такт */
  const tryPlay = () => {
    if (playing || asking || fading) return; asking = true;
    const want = () => START + Math.max(0, tl());
    if (au.readyState) au.currentTime = want();
    au.play().then(() => {
      asking = false; if (fading) return au.pause(); playing = true;
      const fix = () => { if (Math.abs(au.currentTime - want()) > .4) au.currentTime = want(); };
      au.readyState ? fix() : au.addEventListener('loadedmetadata', fix, { once: true });
      L.classList.remove('mute'); hint.textContent = dropped ? 'nozomi file' : 'проснуться в 2020'; window.__introBeat?.();
    }).catch(() => { asking = false; if (!morph) { L.classList.add('mute'); hint.textContent = 'нажми на экран'; } });
  };
  au.addEventListener('loadedmetadata', tryPlay, { once: true }); tryPlay();
  const EV = ['pointerdown', 'click', 'keydown'], early = () => { if (morph && playing) finish(); else tryPlay(); };
  EV.forEach(e => addEventListener(e, early, { capture: true, passive: true }));
  const fade = () => {
    if (fading) return; fading = true; const v = au.volume, s = performance.now();
    (function f() { const k = Math.min(1, (performance.now() - s) / 700); au.volume = v * (1 - k * k * (3 - 2 * k)); k < 1 ? requestAnimationFrame(f) : kill(); })();
  };
  const kill = window.__introKill = () => { fading = true; playing = false; window.__introE = null; au.pause(); };

  /* логотип: та же формула, что у большого логотипа под басом; размах пропорционален размеру */
  let pk = 1e-4, en = 0;
  const big = () => disc.offsetWidth, small = Math.min(innerWidth * .52, 240), s0 = small / big(), io = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function frame() {
    if (!L.isConnected) return;
    if (synced() && !morph) { const lag = tl() - (au.currentTime - START); if (Math.abs(lag) > .08) { t0 += lag * 1000; an.currentTime = Math.max(0, tl() * 1000); } }
    const t = tl(), rms = envAt(START + t + .02);
    if (!dropped && t >= PRE) { dropped = true; L.classList.add('drop'); if (playing) hint.textContent = 'nozomi file'; }
    if (!morph && t >= PRE + POST) grow();
    pk = Math.max(pk * .9993, rms, 1e-4); const e = Math.max(0, (rms / pk - .35) / .65); en = e > en ? e : en * .86;
    const q = morph ? io(Math.min(1, (performance.now() - morph) / GROW)) : 0, k = s0 + (1 - s0) * q, c = dropped ? en * en : 0, z = c > .08 ? c : 0, j = () => (Math.random() - .5) * 5 * z * k;
    disc.style.transform = `translate(${j().toFixed(2)}px,${(j() - 34 * (1 - q)).toFixed(2)}px) scale(${(k * (1 + c * .04)).toFixed(4)})`;
    disc.style.filter = c > .02 ? `blur(${(c * 16).toFixed(1)}px)` : '';
    ink.style.opacity = (.15 + c * .2).toFixed(3);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function grow() {
    morph = performance.now(); L.classList.add('morph'); L.classList.remove('mute');
    setTimeout(finish, GROW + 350);
  }
  function finish() {
    if (open) return; open = true; H.classList.remove('intro'); L.style.pointerEvents = 'none';
    EV.forEach(e => removeEventListener(e, early, { capture: true }));
    const o = { duration: 1200, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'both' }, go = document.getElementById('go');
    const up = go && go.animate([{ transform: 'translateY(100svh)' }, { transform: 'none' }], o);
    L.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], o).onfinish = () => { L.remove(); up && up.cancel(); };
    setTimeout(() => ['click', 'keydown'].forEach(e => addEventListener(e, fade, { capture: true, once: true })), 300);
  }
  /* пока музыка играет, большой логотип под списком дрожит под неё */
  au.addEventListener('ended', () => { playing = false; window.__introE = null; });
  (function bg() { if (fading) return; if (playing && !au.paused) window.__introE = envAt(au.currentTime + .02) * au.volume / BASE; requestAnimationFrame(bg); })();
  /* медленная сеть: трек не загрузился за 2,5 с, открываем сайт сразу */
  setTimeout(() => { if (!morph && !synced() && au.readyState < 3) { kill(); morph = performance.now(); finish(); } }, 2500);
})();
