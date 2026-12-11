'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ---------- иконки ---------- */
const IC = {
  play: 'M8 5v14l11-7z',
  pause: 'M6 5h4v14H6zm8 0h4v14h-4z',
  prev: 'M6 6h2v12H6zm3.5 6 8.5 6V6z',
  next: 'M16 6h2v12h-2zM6 18l8.5-6L6 6z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z',
  home: 'M12 3 2 12h3v8h5v-6h4v6h5v-8h3z',
  compass: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm3.5 6.5-2 5-5 2 2-5z',
  library: 'M4 4h4v16H4zm6 0h4v16h-4zm6.2 2.3 3.9-1 3.4 13.4-3.9 1z',
  user: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z',
  search: 'M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
  menu: 'M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z',
  plus: 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z',
  more: 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  music: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3z',
  dl: 'M5 20h14v-2H5zM19 9h-4V3H9v6H5l7 7z',
  check: 'M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z',
  up: 'M7.4 15.4 12 10.8l4.6 4.6L18 14l-6-6-6 6z',
  down: 'M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z',
  back: 'M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z',
};
const ic = (n) => `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${IC[n]}"/></svg>`;

/* ---------- i18n и настройки ---------- */
const L = {
  ru: {
    home: 'Главная', explore: 'Обзор', library: 'Библиотека', profile: 'Профиль', ph: 'Поиск музыки…',
    heroA: 'Слушай любимую', heroB: 'музыку', heroSub: 'Открывай. Сохраняй. Наслаждайся.', heroBtn: 'Начать слушать',
    recs: 'Рекомендации', seeAll: 'Смотреть все', recPop: 'Популярное', recHits: 'Хиты недели', recMood: 'Для настроения', recSub: 'Подборка SoundCloud',
    playlists: 'Плейлисты', downloads: 'Загрузки', newPl: 'Создать плейлист', plName: 'Название плейлиста',
    recent: 'Недавно прослушанные', noRecent: 'Здесь появятся треки, которые вы слушали',
    empty: 'Найдите любимые треки', loading: 'Ищем…', none: 'Ничего не найдено', err: 'Поиск не удался. Проверьте соединение.',
    noDl: 'Скачанные треки появятся здесь', emptyPl: 'В плейлисте пока нет треков. Добавьте их через меню ⋮ у любого трека.',
    addPl: 'Добавить в плейлист', dl: 'Скачать', rmDl: 'Удалить из загрузок', rmPl: 'Убрать из плейлиста',
    rename: 'Переименовать', delPl: 'Удалить плейлист', delAsk: 'Удалить плейлист «%»?', yesDel: 'Да, удалить',
    playAll: 'Слушать', added: 'Добавлено в', already: 'Уже в этом плейлисте', created: 'Плейлист создан',
    ok: 'Готово', cancel: 'Отмена',
    lang: 'Язык', accent: 'Акцентный цвет', theme: 'Тема', dark: 'Тёмная', light: 'Светлая', oled: 'OLED чёрная',
    storage: 'Память', used: 'Занято', tracks: 'Треков', mb: 'МБ', clear: 'Удалить все скачанные треки', again: 'Нажмите ещё раз',
    dlErr: 'Не удалось скачать трек', playErr: 'Не удалось воспроизвести трек',
    authTitle: 'Войти в SoundWave', authSub: 'Введите почту, мы пришлём код. Плейлисты будут на всех ваших устройствах.',
    email: 'Электронная почта', getCode: 'Получить код', codeSent: 'Код отправлен на', signIn: 'Войти',
    skip: 'Продолжить без входа', changeEmail: 'Другая почта', resend: 'Отправить ещё раз', resent: 'Код отправлен снова',
    login: 'Войти по почте', logout: 'Выйти', logoutAsk: 'Выйти из аккаунта?', signedIn: 'Вы вошли', account: 'Аккаунт',
    devMode: 'SMTP не настроен: код смотрите в консоли сервера',
    eEmail: 'Проверьте адрес почты', eWait: 'Подождите минуту перед повторной отправкой', eMany: 'Слишком много попыток. Попробуйте позже',
    eMail: 'Не удалось отправить письмо. Проверьте настройки почты на сервере', eCode: 'Неверный код', eExp: 'Код истёк. Запросите новый', eNet: 'Нет связи с сервером',
  },
  en: {
    home: 'Home', explore: 'Explore', library: 'Library', profile: 'Profile', ph: 'Search music…',
    heroA: 'Listen to your', heroB: 'music', heroSub: 'Discover. Save. Enjoy.', heroBtn: 'Start listening',
    recs: 'Recommended', seeAll: 'See all', recPop: 'Popular', recHits: 'Weekly hits', recMood: 'For your mood', recSub: 'SoundCloud picks',
    playlists: 'Playlists', downloads: 'Downloads', newPl: 'Create playlist', plName: 'Playlist name',
    recent: 'Recently played', noRecent: 'Tracks you listen to will appear here',
    empty: 'Find your favorite tracks', loading: 'Searching…', none: 'Nothing found', err: 'Search failed. Check your connection.',
    noDl: 'Downloaded tracks will appear here', emptyPl: 'This playlist is empty. Add tracks from the ⋮ menu on any track.',
    addPl: 'Add to playlist', dl: 'Download', rmDl: 'Remove from downloads', rmPl: 'Remove from playlist',
    rename: 'Rename', delPl: 'Delete playlist', delAsk: 'Delete playlist “%”?', yesDel: 'Yes, delete',
    playAll: 'Play', added: 'Added to', already: 'Already in this playlist', created: 'Playlist created',
    ok: 'Done', cancel: 'Cancel',
    lang: 'Language', accent: 'Accent color', theme: 'Theme', dark: 'Dark', light: 'Light', oled: 'OLED black',
    storage: 'Storage', used: 'Used', tracks: 'Tracks', mb: 'MB', clear: 'Delete all downloaded tracks', again: 'Tap again to confirm',
    dlErr: 'Could not download the track', playErr: 'Could not play the track',
    authTitle: 'Sign in to SoundWave', authSub: 'Enter your email and we will send a code. Your playlists will follow you across devices.',
    email: 'Email', getCode: 'Get code', codeSent: 'Code sent to', signIn: 'Sign in',
    skip: 'Continue without signing in', changeEmail: 'Change email', resend: 'Resend code', resent: 'Code sent again',
    login: 'Sign in with email', logout: 'Sign out', logoutAsk: 'Sign out?', signedIn: 'Signed in', account: 'Account',
    devMode: 'SMTP is not set up: check the server console for the code',
    eEmail: 'Check the email address', eWait: 'Wait a minute before requesting again', eMany: 'Too many attempts. Try later',
    eMail: 'Could not send the email. Check the server mail settings', eCode: 'Wrong code', eExp: 'Code expired. Request a new one', eNet: 'Cannot reach the server',
  },
};
const COLORS = ['#ff5500', '#8b5cf6', '#10b981', '#3b82f6', '#ec4899'];
const S = {
  lang: localStorage.getItem('lang') || (navigator.language.startsWith('ru') ? 'ru' : 'en'),
  accent: localStorage.getItem('accent') || '#8b5cf6',
  theme: localStorage.getItem('theme') || 'dark',
};
const t = (k) => L[S.lang][k];
const setPref = (k, v) => { S[k] = v; localStorage.setItem(k, v); applyAll(); };

/* ---------- утилиты ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtMB = (b) => (b / 1048576).toFixed(1) + ' ' + t('mb');
const cnt = (n) => {
  if (S.lang === 'en') return n + (n === 1 ? ' track' : ' tracks');
  const a = n % 10, b = n % 100;
  return n + (a === 1 && b !== 11 ? ' трек' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? ' трека' : ' треков');
};
const hint = (k) => `<p class="hint">${t(k)}</p>`;
const slim = (x) => ({ id: x.id, title: x.title, artist: x.artist, cover: x.cover, duration: x.duration, url: x.url });

let toastTimer;
function toast(msg) {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.style.cssText = 'position:fixed;left:50%;bottom:170px;transform:translateX(-50%);max-width:90%;padding:10px 16px;border-radius:999px;background:var(--panel);color:var(--text);border:1px solid var(--line);font-size:14px;z-index:80;transition:opacity .2s;pointer-events:none;text-align:center';
    document.body.append(el);
  }
  el.textContent = msg;
  el.style.opacity = 1;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.style.opacity = 0), 2800);
}

/* ---------- всплывающие листы (вместо системных alert/confirm/prompt) ---------- */
let sheetFns = [];
const ov = () => $('#ov');
const closeOv = () => { ov().classList.add('hidden'); ov().innerHTML = ''; };
function sheet(title, items) {
  sheetFns = items.map((i) => i.fn);
  ov().innerHTML =
    `<div class="scrim" data-act="close"></div><div class="sheet"><div class="grab"></div>` +
    (title ? `<div class="stitle ell">${esc(title)}</div>` : '') +
    items.map((it, i) => `<button class="sitem${it.danger ? ' danger' : ''}" data-act="sheetfn" data-i="${i}">${esc(it.t)}</button>`).join('') +
    `</div>`;
  ov().classList.remove('hidden');
}
function ask(title, val, ok) {
  ov().innerHTML =
    `<div class="scrim" data-act="close"></div><form class="sheet" id="askf"><div class="grab"></div><div class="stitle">${esc(title)}</div>` +
    `<input id="askin" class="field" maxlength="60" value="${esc(val)}">` +
    `<div class="btns"><button type="button" class="pill" data-act="close">${t('cancel')}</button><button class="cta">${t('ok')}</button></div></form>`;
  ov().classList.remove('hidden');
  $('#askf').onsubmit = (e) => { e.preventDefault(); const v = $('#askin').value.trim(); if (!v) return; closeOv(); ok(v); };
  setTimeout(() => $('#askin')?.focus(), 60);
}

/* ---------- хранилище (IndexedDB через localforage) ---------- */
const metaDB = localforage.createInstance({ name: 'soundwave', storeName: 'meta' });
const blobDB = localforage.createInstance({ name: 'soundwave', storeName: 'blobs' });
const plDB = localforage.createInstance({ name: 'soundwave', storeName: 'lists' });
const saved = new Map();   // id -> meta скачанного трека
const covers = new Map();  // id -> blob: URL обложки
const prog = new Map();    // id -> текст прогресса
const T = new Map();       // реестр треков, показанных на экране
const coverOf = (tr) => covers.get(tr.id) || tr.cover || '';
const dlList = () => [...saved.values()].sort((a, b) => b.added - a.added);

let PL = []; // плейлисты в порядке создания: PL[0] — самый первый
let pushT;
const savePL = () => {
  plDB.setItem('playlists', PL).catch(() => {});
  if (token) { localStorage.setItem('dirty', '1'); clearTimeout(pushT); pushT = setTimeout(() => pushPL().catch(() => {}), 800); }
};
const findPL = (id) => PL.find((p) => p.id === id);

let recents = [];
try { recents = JSON.parse(localStorage.getItem('recents') || '[]'); } catch (_) {}
function pushRecent(tr) {
  recents = [slim(tr), ...recents.filter((x) => x.id !== tr.id)].slice(0, 20);
  localStorage.setItem('recents', JSON.stringify(recents));
}

/* ---------- скачивание ---------- */
async function download(tr) {
  if (prog.has(tr.id) || saved.has(tr.id)) return;
  const setP = (s) => { prog.set(tr.id, s); $$(`[data-dl="${tr.id}"]`).forEach((b) => (b.textContent = s)); };
  setP('0%');
  try {
    const r = await fetch('/api/stream?url=' + encodeURIComponent(tr.url));
    if (!r.ok) throw new Error('stream');
    const total = +r.headers.get('content-length') || 0;
    const reader = r.body.getReader();
    const chunks = [];
    let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      got += value.length;
      setP(total ? Math.round((got / total) * 100) + '%' : fmtMB(got));
    }
    const audio = new Blob(chunks, { type: 'audio/mpeg' });
    let cover = null;
    if (tr.cover) {
      try { const c = await fetch('/api/cover?u=' + encodeURIComponent(tr.cover)); if (c.ok) cover = await c.blob(); } catch (_) {}
    }
    await blobDB.setItem('a' + tr.id, audio);
    if (cover) await blobDB.setItem('c' + tr.id, cover);
    const meta = { ...slim(tr), size: audio.size + (cover ? cover.size : 0), added: Date.now() };
    await metaDB.setItem(String(tr.id), meta);
    saved.set(tr.id, meta);
    if (cover) covers.set(tr.id, URL.createObjectURL(cover));
  } catch (e) {
    toast(t('dlErr'));
  }
  prog.delete(tr.id);
  render();
}

async function removeTrack(tr) {
  await blobDB.removeItem('a' + tr.id);
  await blobDB.removeItem('c' + tr.id);
  await metaDB.removeItem(String(tr.id));
  saved.delete(tr.id);
  const u = covers.get(tr.id);
  if (u) { URL.revokeObjectURL(u); covers.delete(tr.id); }
  render();
}

let armed = false;
async function clearAll(btn) {
  if (!armed) {
    armed = true;
    btn.textContent = t('again');
    setTimeout(() => { armed = false; btn.textContent = t('clear'); }, 3000);
    return;
  }
  armed = false;
  await metaDB.clear();
  await blobDB.clear();
  saved.clear();
  covers.forEach((u) => URL.revokeObjectURL(u));
  covers.clear();
  render();
}

/* ---------- плейлисты ---------- */
function createPL(name, tr) {
  const p = { id: Date.now().toString(36), name, tracks: tr ? [slim(tr)] : [] };
  PL.push(p);
  savePL();
  render();
  toast(t('created'));
}
function addToPL(pid, tr) {
  const p = findPL(pid);
  if (!p) return;
  if (p.tracks.some((x) => x.id === tr.id)) return toast(t('already'));
  p.tracks.push(slim(tr));
  savePL();
  render();
  toast(`${t('added')} «${p.name}»`);
}
function pickPL(tr) {
  sheet(t('addPl'), [
    ...PL.map((p) => ({ t: `${p.name} · ${cnt(p.tracks.length)}`, fn: () => addToPL(p.id, tr) })),
    { t: '+ ' + t('newPl'), fn: () => ask(t('plName'), '', (n) => createPL(n, tr)) },
  ]);
}
function movePL(pid, i, d) {
  const p = findPL(pid), j = i + d;
  if (!p || j < 0 || j >= p.tracks.length) return;
  const curId = queue[qi]?.id;
  [p.tracks[i], p.tracks[j]] = [p.tracks[j], p.tracks[i]];
  if (queue === p.tracks) qi = queue.findIndex((x) => x.id === curId);
  savePL();
  render();
}
function plMenu(pid) {
  const p = findPL(pid);
  if (!p) return;
  sheet(p.name, [
    { t: t('rename'), fn: () => ask(t('plName'), p.name, (n) => { p.name = n; savePL(); render(); }) },
    {
      t: t('delPl'), danger: 1,
      fn: () => sheet(t('delAsk').replace('%', p.name), [
        { t: t('yesDel'), danger: 1, fn: () => { PL = PL.filter((x) => x.id !== pid); if (lib.open === pid) lib.open = null; savePL(); render(); } },
      ]),
    },
  ]);
}
function trackMenu(id, ctx) {
  const tr = T.get(+id);
  if (!tr) return;
  const items = [{ t: t('addPl'), fn: () => pickPL(tr) }];
  items.push(saved.has(tr.id) ? { t: t('rmDl'), fn: () => removeTrack(tr) } : { t: t('dl'), fn: () => download(tr) });
  if (ctx.startsWith('pl:')) {
    items.push({
      t: t('rmPl'), danger: 1,
      fn: () => { const p = findPL(ctx.slice(3)); if (p) { p.tracks = p.tracks.filter((x) => x.id !== tr.id); savePL(); render(); } },
    });
  }
  sheet(tr.title, items);
}
function playPL(pid) {
  const p = findPL(pid);
  if (p && p.tracks.length) play(p.tracks, 0);
}
function startFirst() { // «Начать слушать» — самый первый созданный плейлист
  const p = PL[0];
  if (!p) return ask(t('plName'), '', (n) => createPL(n));
  if (!p.tracks.length) { toast(t('emptyPl')); lib.sub = 'playlists'; lib.open = p.id; renderLibrary(); return showTab('library'); }
  playPL(p.id);
}

/* ---------- плеер ---------- */
const A = $('#audio');
let queue = [], qi = -1, curURL = null, tok = 0, drag = false;
const dur = () => (isFinite(A.duration) && A.duration ? A.duration : (queue[qi]?.duration || 0) / 1000);

async function playAt(i) {
  const tr = queue[i];
  if (!tr) return;
  qi = i;
  const my = ++tok;
  if (curURL) { URL.revokeObjectURL(curURL); curURL = null; }
  let src = null;
  if (saved.has(tr.id)) {
    const b = await blobDB.getItem('a' + tr.id);
    if (my !== tok) return;
    if (b) src = curURL = URL.createObjectURL(b);
  }
  A.src = src || '/api/stream?url=' + encodeURIComponent(tr.url);
  A.play().catch(() => {});
  pushRecent(tr);
  setMedia(tr);
  renderHome();
  updatePlayerUI();
}
const play = (list, i) => { queue = list; playAt(i); };
const next = () => queue.length && playAt((qi + 1) % queue.length);
const prev = () => (A.currentTime > 3 ? (A.currentTime = 0) : queue.length && playAt(qi > 0 ? qi - 1 : queue.length - 1));
const skip = (d) => { A.currentTime = Math.min(Math.max(0, A.currentTime + d), dur() || 1e9); };

function updatePlayerUI() {
  const tr = queue[qi];
  $('#mini').classList.toggle('hidden', !tr);
  const pi = ic(A.paused ? 'play' : 'pause');
  $$('[data-pp]').forEach((e) => (e.innerHTML = pi));
  $$('[data-rep]').forEach((e) => e.classList.toggle('on', A.loop));
  if (!tr) return $('#np').classList.add('hidden');
  const c = coverOf(tr) || '/icon-192.png';
  $('#pc').src = c;
  $('#npc').src = c;
  $('#pt').textContent = $('#npt').textContent = tr.title;
  $('#pa').textContent = $('#npa').textContent = tr.artist;
  $$('.row').forEach((r) => r.classList.toggle('on', r.dataset.id == tr.id));
}

A.onplay = A.onpause = () => {
  updatePlayerUI();
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = A.paused ? 'paused' : 'playing';
};
A.ontimeupdate = () => {
  const d = dur();
  if (!drag) $('#seek').value = d ? (A.currentTime / d) * 1000 : 0;
  $('#mbar').style.width = d ? (A.currentTime / d) * 100 + '%' : '0';
  $('#cur').textContent = fmt(A.currentTime);
  $('#dur').textContent = fmt(d);
  try {
    if ('mediaSession' in navigator && isFinite(A.duration) && A.duration)
      navigator.mediaSession.setPositionState({ duration: A.duration, position: Math.min(A.currentTime, A.duration), playbackRate: A.playbackRate });
  } catch (_) {}
};
A.onended = () => { if (qi < queue.length - 1) playAt(qi + 1); };
A.onerror = () => { if (A.getAttribute('src')) toast(t('playErr')); };
$('#seek').oninput = (e) => { drag = true; $('#cur').textContent = fmt((e.target.value / 1000) * dur()); };
$('#seek').onchange = (e) => { A.currentTime = (e.target.value / 1000) * dur(); drag = false; };

/* ---------- Media Session (экран блокировки) ---------- */
function setMedia(tr) {
  if (!('mediaSession' in navigator)) return;
  const c = coverOf(tr);
  navigator.mediaSession.metadata = new MediaMetadata({
    title: tr.title,
    artist: tr.artist,
    artwork: c ? [{ src: new URL(c, location.href).href, sizes: '300x300' }] : [],
  });
}
if ('mediaSession' in navigator) {
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (_) {} };
  h('play', () => A.play());
  h('pause', () => A.pause());
  h('previoustrack', prev);
  h('nexttrack', next);
  h('seekbackward', () => skip(-10));
  h('seekforward', () => skip(10));
  h('seekto', (e) => { A.currentTime = e.seekTime; });
}

/* ---------- отрисовка ---------- */
const cover = (tr, cls = 'cov') => {
  const c = coverOf(tr);
  return c ? `<img class="${cls}" src="${esc(c)}" alt="" loading="lazy" onerror="this.style.opacity=0">` : `<div class="${cls} ph">${ic('music')}</div>`;
};
const listOf = (k) =>
  k === 'search' ? SS.list : k === 'recent' ? recents : k === 'dl' ? dlList() : k.startsWith('pl:') ? findPL(k.slice(3))?.tracks || [] : [];

function trow(tr, key, i, pl) {
  T.set(tr.id, tr);
  const sv = saved.has(tr.id);
  const dl = pl ? '' : `<button class="ib sm${sv ? ' on' : ''}" data-act="dl" data-id="${tr.id}" data-dl="${tr.id}">${sv ? ic('check') : prog.get(tr.id) || ic('dl')}</button>`;
  const mv = pl
    ? `<button class="ib sm" data-act="mv" data-pid="${pl}" data-i="${i}" data-d="-1">${ic('up')}</button><button class="ib sm" data-act="mv" data-pid="${pl}" data-i="${i}" data-d="1">${ic('down')}</button>`
    : '';
  return (
    `<div class="row${queue[qi]?.id === tr.id ? ' on' : ''}" data-act="play" data-list="${esc(key)}" data-i="${i}" data-id="${tr.id}">` +
    `${cover(tr)}<div class="grow"><div class="ttl ell">${esc(tr.title)}</div><div class="sub ell">${esc(tr.artist)} · ${fmt(tr.duration / 1000)}</div></div>` +
    `${mv}${dl}<button class="ib sm" data-act="menu" data-id="${tr.id}" data-ctx="${esc(key)}">${ic('more')}</button></div>`
  );
}

const WAVE = (() => {
  const h = [16, 26, 20, 34, 48, 30, 62, 44, 78, 52, 90, 60, 72, 46, 58, 34, 44, 26, 34, 20];
  return `<svg class="wave" viewBox="0 0 200 100" preserveAspectRatio="xMaxYMax meet">${h
    .map((v, i) => `<rect x="${i * 10}" y="${100 - v}" width="5" height="${v}" rx="2.5" fill="var(--accent)" opacity