(() => {
'use strict';
const $ = s => document.querySelector(s), T = window.TRACKS, B = window.BEATS, X = window.TEKSTY, au = new Audio(); au.preload = 'none';
const mmss = s => (s / 60 | 0) + ':' + String(s % 60 | 0).padStart(2, '0');
const el = (t, p, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const key = b => b.k.replace(/([a-g]#?)\s*(m)/, '$1 $2'), big = n => `foto/b/${n}.webp`;
/* цели Метрики (счётчик есть только на nozomifile.ru) */
const goal = (n, p) => { try { window.ym?.(114755635, 'reachGoal', n, p); } catch {} };
const A = window.RYADY.flat(), id = i => T[i].f.replace(/.*\/|\..*/g, '');
const fname = n => ('nozomi file - ' + n).replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim() + '.wav';
/* одна очередь: треки, потом биты */
const Q = [...T.map((t, i) => ({ f: t.f, n: t.t, k: t.k, x: X[i], w: t.w })),
           ...B.map((b, j) => ({ f: b.f, n: `${b.bpm} bpm, ${key(b)}` }))];
const rows = [];
/* видео к треку: начало названия → файл в video/ */
const VID = { 'вены уходят': 'video/veny.mp4' }, vid = i => i < T.length && VID[Object.keys(VID).find(k => Q[i].n.toLowerCase().startsWith(k))];
let cur = -1, start = Math.max(0, T.findIndex(t => /^вены уходят/i.test(t.t)));

/* списки */
T.forEach((t, i) => {
  const g = el('button', { className: 'g', onclick: () => play(i, null, 'список') }, el('i', { textContent: t.d.split('-').reverse().join('.') }), el('span', { textContent: t.t }));
  const act = el('span', { className: 'act' });
  if (vid(i)) act.append(el('button', { className: 'tb vb', textContent: 'видео', onclick: () => film(i) }));
  if (X[i]) act.append(el('button', { className: 'tb', textContent: 'текст', onclick: () => text(i) }));
  if (t.w) act.append(el('a', { className: 'tb wb' + (X[i] ? ' wt' : ''), textContent: 'wav', href: t.w, download: fname(t.t), ariaLabel: 'скачать wav: ' + t.t }));
  const r = rows[i] = el('div', { className: 'r' }, g, act, el('i', { textContent: mmss(t.s) }));
  r.onmouseenter = g.onfocus = () => cover(i);
  $('#t').append(r);
});
B.forEach((b, j) => {
  const i = T.length + j;
  $('#b').append(rows[i] = el('div', { className: 'r' }, el('button', { className: 'g', onclick: () => play(i, null, 'биты') }, el('i', { textContent: b.bpm + ' bpm' }), el('span', { textContent: key(b) })), el('i', { textContent: mmss(b.dur) }),
    el('a', { textContent: 'купить, 1000 ₽', onclick: () => goal('buy_beat', { бит: `${b.bpm} bpm, ${key(b)}` }), target: '_blank', rel: 'noopener', href: 'https://t.me/nozomifile?text=' + encodeURIComponent(`Привет! Хочу купить бит «${key(b)}, ${b.bpm} bpm» за 1000 ₽.`) })));
});
const cover = i => { if (Q[i].k) $('#cv').src = Q[i].k; };
$('#t').onmouseleave = () => cover(cur >= 0 && Q[cur].k ? cur : 0); cover(0);

/* плеер */
function play(i, at, from) {
  i = (i + Q.length) % Q.length;
  if (i === cur && at == null) return void (au.paused ? (wake(), au.play()) : au.pause());
  window.__introKill?.(); document.body.classList.add('on'); F.pause();
  if (i !== cur) {
    cur = i; au.src = Q[i].f; heard = 0; last = null;
    if (from) goal(i < T.length ? 'play_track' : 'play_beat', { [from]: Q[i].n });
    rows.forEach((r, k) => r.classList.toggle('c', k === i)); cover(i); say('');
    $('#pp').hidden = $('#sk').hidden = false; $('#pt').hidden = !Q[i].x;
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: Q[i].n, artist: 'nozomi file', artwork: Q[i].k ? [{ src: Q[i].k, sizes: '500x500' }] : [] });
      navigator.mediaSession.setActionHandler('nexttrack', () => play(cur + 1)); navigator.mediaSession.setActionHandler('previoustrack', () => play(cur - 1));
    }
  }
  if (at) { const go = () => { au.currentTime = at; }; au.readyState ? go() : au.addEventListener('loadedmetadata', go, { once: true }); }
  bass(); au.play().catch(() => {}); state();
}
/* логотип дышит от баса: те же фильтр, порог и размах, что на nozomifile.ru */
let ac, an, buf, peak = 1e-4, env = 0, on = false;
const M = [...document.querySelectorAll('.lg i')], calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function bass() {
  if (calm) return;
  if (!ac) try {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const src = ac.createMediaElementSource(au), lp = ac.createBiquadFilter();
    src.connect(ac.destination); lp.type = 'lowpass'; lp.frequency.value = 150; lp.Q.value = .7;
    an = ac.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(1024); src.connect(lp); lp.connect(an);
  } catch { return; }
  if (ac.state !== 'running') ac.resume();
  if (an) peak = 1e-4;
  run();
}
/* айфон усыпляет звук после звонка или блокировки: будим при каждом «играть» */
function wake() { if (ac && ac.state !== 'running') ac.resume().catch(() => {}); }
let heard = 0, last = null; /* сколько секунд трека реально прослушано, перемотка не считается */
const run = window.__introBeat = () => { if (!on && !calm) { on = true; requestAnimationFrame(beat); } };
function beat() {
  let e = 0;
  if (!au.paused && an || window.__introE != null) {
    let r = window.__introE;
    if (!au.paused && an) { an.getFloatTimeDomainData(buf); let q = 0; for (const x of buf) q += x * x; r = Math.sqrt(q / buf.length) / Math.max(.02, au.volume); }
    peak = Math.max(peak * .9993, r, 1e-4); e = Math.max(0, (r / peak - .35) / .65); }
  env = e > env ? e : env * .86;
  const c = env * env, z = c > .08 ? c : 0, j = n => ((Math.random() - .5) * n * z).toFixed(2), tr = `translate(${j(10)}px,${j(10)}px) scale(${(1 + c * .06).toFixed(4)})`;
  M.forEach(m => { m.style.transform = tr; m.style.filter = c > .02 ? `blur(${(c * 12).toFixed(1)}px)` : ''; m.style.opacity = (.15 + c * .2).toFixed(3); });
  window.__bass = c;
  if (au.paused && window.__introE == null && c < .001) { on = false; return; }
  requestAnimationFrame(beat);
}
const say = t => { const v = t || (cur < 0 ? '' : Q[cur].n); if ($('#w').textContent !== v) { $('#w').textContent = v; $('#str').textContent = cur < 0 ? '' : v; } };
au.addEventListener('timeupdate', () => {
  const t = au.currentTime, d = au.duration || 1, x = cur >= 0 && Q[cur].x;
  if (last != null && t > last && t - last < 1.5) { const was = heard; heard += t - last; if (was < 30 && heard >= 30 && cur < T.length) goal('listen_30s', { трек: Q[cur].n }); }
  last = t;
  $('#tm').textContent = mmss(t); $('#sk').value = t / d * 1000; $('#sk').style.setProperty('--p', t / d * 100 + '%');
  let line = '';
  if (x && !x.b) { const k = x.l.findLastIndex(l => l[0] <= t + .1), L = x.l[k]; if (L && t < L[1] + 1) line = L[2]; }
  say(line);
});
au.addEventListener('ended', () => play(cur + 1));
function state() { $('#pp').textContent = au.paused ? 'играть' : 'пауза'; $('#txp').textContent = cur === tx && !au.paused ? 'пауза' : 'включить'; }
['play', 'pause'].forEach(e => au.addEventListener(e, state)); au.addEventListener('play', () => { F.pause(); wake(); });
$('#go').onclick = () => play(cur < 0 ? start : cur, null, 'фото'); $('#pp').onclick = () => play(cur);
$('#w').onclick = () => { if (cur < 0) return play(start); shut(); rows[cur].scrollIntoView({ block: 'center' }); };
$('#pt').onclick = () => text(cur);
$('#sk').oninput = e => { if (au.duration) { au.currentTime = e.target.value / 1000 * au.duration; } };

/* окна поверх сайта: «назад» и Esc закрывают, музыка не прерывается */
const WIN = ['#tx', '#vw', '#fi', '#kn'];
let tx = -1, back = null, pushed = false;
function open(w, hash) {
  const was = WIN.some(q => !$(q).hidden);
  if (!was) back = document.activeElement;
  WIN.forEach(q => { $(q).hidden = q !== w; }); document.body.classList.add('op');
  if (!was && hash !== false) { history.pushState({ o: 1 }, '', hash || undefined); pushed = true; } else if (hash) history.replaceState(history.state, '', hash);
}
function hide() { if (WIN.every(q => $(q).hidden)) return; WIN.forEach(q => { $(q).hidden = true; }); tx = -1; if (F.src) { F.pause(); F.removeAttribute('src'); F.load(); } pushed = false; document.body.classList.remove('op'); back?.focus?.({ preventScroll: true }); }
function shut() { if (WIN.every(q => $(q).hidden)) return; const p = pushed; hide(); p ? history.back() : history.replaceState(null, '', location.pathname); }
addEventListener('popstate', hide);
document.querySelectorAll('.x').forEach(b => b.onclick = shut);

/* видео: своё окно и своя полоса (пауза, перемотка, громкость). Грузится только по нажатию, музыка сайта на это время на паузе */
const F = $('#fiv'); let fi = -1;
function film(i) {
  window.__introKill?.(); au.pause(); open('#fi'); fi = i; want = 0;
  $('#fin').textContent = Q[i].n; F.src = vid(i); F.play().catch(() => {}); tick(); $('#fip').focus({ preventScroll: true });
}
const tick = () => {
  const d = F.duration || 0, t = F.currentTime, p = d ? t / d : 0;
  $('#fit').replaceChildren(mmss(t), el('i', { textContent: ' / ' + mmss(d) })); $('#fis').value = p * 1000; $('#fis').style.setProperty('--p', p * 100 + '%');
  $('#fip').textContent = F.ended ? 'ещё раз' : F.paused ? 'играть' : 'пауза';
}, flip = () => { if (F.paused) { au.pause(); F.play().catch(() => {}); } else F.pause(); },
  /* одна громкость на треки и видео, сайт её помнит */
  loud = v => { au.volume = F.volume = v = Math.min(1, Math.max(0, v)); ['#vl', '#fil'].forEach(q => { $(q).value = v * 100; $(q).style.setProperty('--p', v * 100 + '%'); }); try { localStorage.setItem('gromkost', v); } catch (e) {} },
  seek = t => { if (F.duration) F.currentTime = Math.min(F.duration, Math.max(0, t)); };
['timeupdate', 'seeking', 'play', 'pause', 'ended', 'loadedmetadata'].forEach(e => F.addEventListener(e, tick));
F.onclick = $('#fip').onclick = flip;
let want = 0; /* перемотали раньше, чем ролик загрузился: перейдём туда, как только сможем */
$('#fis').oninput = e => { const p = e.target.value / 1000; F.duration ? seek(p * F.duration) : want = p; };
F.addEventListener('loadedmetadata', () => { if (want) seek(want * F.duration); want = 0; });
$('#vl').oninput = $('#fil').oninput = e => loud(e.target.value / 100);
let mem = 1; try { mem = parseFloat(localStorage.getItem('gromkost') ?? 1); } catch (e) {}
F.volume = .5; if (F.volume !== .5) $('#vo').hidden = $('#fio').hidden = true; /* айфон не даёт сайтам менять громкость, там её меняют кнопками */
loud(mem >= 0 ? mem || .5 : 1);
$('#fia').onclick = () => { const i = fi; shut(); i === cur ? au.play() : play(i); };

function text(i, hash) {
  if (!Q[i].x) return;
  open('#tx', hash === false ? false : '#' + id(i)); tx = i;
  $('#txt').textContent = Q[i].n; $('#txi').src = Q[i].k;
  const dl = $('#txd');
  if (Q[i].w) { dl.hidden = false; dl.href = Q[i].w; dl.download = fname(Q[i].n); }
  else { dl.hidden = true; dl.removeAttribute('href'); }
  const L = Q[i].x.l;
  $('#txw').replaceChildren(...L.map((l, k) => { const p = el('p', { className: k && l[0] - L[k - 1][1] > 4 ? 'gap' : '', textContent: l[2] }); return p; }));
  $('#txs').scrollTop = 0; $('#txs').focus({ preventScroll: true }); state();
}
$('#txp').onclick = () => play(tx, null, 'текст');
/* архив */
let v = 0;
window.RYADY.forEach(R => R.forEach((n, j) => {
  const k = A.indexOf(n);
  $('#arhiv').append(el('button', { className: 'n' + R.length + (j ? '' : ' p'), ariaLabel: 'снимок ' + (k + 1), onclick: () => view(k) }, el('img', { src: R.length === 1 ? big(n) : `foto/m/${n}.webp`, alt: '', loading: 'lazy' })));
}));
function view(k) {
  v = (k + A.length) % A.length; if ($('#vw').hidden) open('#vw');
  $('#vwi').src = big(A[v]); new Image().src = big(A[(v + 1) % A.length]);
}
$('#vwa').onclick = () => view(v - 1); $('#vwd').onclick = () => view(v + 1);
let sx = 0; $('#vw').addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
$('#vw').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 45) { e.preventDefault(); view(v + (d < 0 ? 1 : -1)); } });

addEventListener('keydown', e => {
  if (e.key === 'Escape') shut();
  if (!$('#vw').hidden && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); view(v + (e.key === 'ArrowRight' ? 1 : -1)); }
  if (!$('#fi').hidden) { /* видео: пробел, стрелки влево-вправо по 5 с, вверх-вниз громкость */
    const k = { ' ': () => e.target.closest('.x,#fia') ? 0 : (flip(), 1), ArrowLeft: () => (seek(F.currentTime - 5), 1), ArrowRight: () => (seek(F.currentTime + 5), 1), ArrowUp: () => (loud(F.volume + .1), 1), ArrowDown: () => (loud(F.volume - .1), 1) }[e.key];
    if (k && k()) e.preventDefault(); return;
  }
  if (e.key === ' ' && !e.target.closest('button,a,input')) { e.preventDefault(); play(cur < 0 ? start : cur); }
});

/* верхняя полоса чёрная над списками, прозрачная над снимками */
const lists = [...document.querySelectorAll('.l')];
function tone() { $('#top').style.background = lists.some(s => { const r = s.getBoundingClientRect(); return r.top < 50 && r.bottom > 50; }) ? '#000' : ''; }
$('#top a').onclick = e => { e.preventDefault(); scrollTo(0, 0); };
addEventListener('scroll', tone, { passive: true }); addEventListener('resize', tone); tone();

/* книга записок */
const WALL = '/wall', p2 = n => String(n).padStart(2, '0');
const fmtAt = s => { const d = new Date(s * 1000); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
let notesList = null, notesBusy = false;
function drawNotes(arr) {
  if (!arr.length) return void $('#knl').replaceChildren(el('p', { className: 'nre', textContent: 'пока пусто' }));
  $('#knl').replaceChildren(...[...arr].reverse().map(x => el('div', { className: 'nr' }, el('i', { textContent: fmtAt(x.at) }), el('span', { textContent: x.t }))));
}
async function loadNotes() {
  if (notesList === null) $('#knl').replaceChildren(el('p', { className: 'nre', textContent: 'загрузка...' }));
  try {
    const r = await fetch(WALL, { cache: 'no-store' });
    if (!r.ok) throw 0;
    notesList = await r.json(); drawNotes(notesList);
  } catch { $('#kne').textContent = 'не удалось загрузить'; if (notesList === null) $('#knl').replaceChildren(); }
}
function notes(hash) {
  open('#kn', hash === false ? false : '#zapiski');
  $('#kne').textContent = ''; $('#kns').scrollTop = 0; $('#kns').focus({ preventScroll: true });
  loadNotes();
}
function updKnc() {
  const v = $('#kni').value, left = 80 - v.length;
  $('#knc').textContent = left; $('#knc').classList.toggle('lo', left <= 10);
  $('#knf').classList.toggle('ok', v.trim().length > 0); $('#kne').textContent = '';
}
$('#nb').onclick = () => notes();
$('#kni').oninput = updKnc;
$('#knf').onsubmit = async e => {
  e.preventDefault();
  const t = $('#kni').value.trim();
  if (!t || notesBusy) return;
  notesBusy = true; $('#kno').disabled = true; $('#kne').textContent = '';
  try {
    const r = await fetch(WALL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return void ($('#kne').textContent = d.msg || 'не получилось отправить');
    $('#kni').value = ''; updKnc();
    notesList = [...(notesList || []), d]; drawNotes(notesList);
  } catch { $('#kne').textContent = 'не получилось отправить'; }
  finally { notesBusy = false; $('#kno').disabled = false; }
};

/* ссылка на трек: site/#t85 */
const h = T.findIndex((_, i) => '#' + id(i) === location.hash);
if (h >= 0) { start = h; text(h, false); }
else if (location.hash === '#zapiski') notes(false);
/* телефон: под заглавным фото строка трека, нажатие включает его; дальше на её месте идёт текст песни */
$('#str').append(el('button', { className: 'st', onclick: () => play(start, null, 'строка') }, el('span', { textContent: Q[start].n }), el('i', { textContent: mmss(T[start].s) })));
document.querySelectorAll('a[href="https://t.me/nozomifilediary"]').forEach(a => a.addEventListener('click', () => goal('channel')));
if (window.__introE != null) run();
window.__s = { au, play, text, view, notes, get cur() { return cur; } };
})();
