'use strict';
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* ---------- i18n и настройки ---------- */
const L = {
  ru: {
    search: 'Поиск', offline: 'Офлайн', settings: 'Настройки', go: 'Найти',
    ph: 'Трек или исполнитель…', empty: 'Найдите любимые треки', loading: 'Ищем…',
    none: 'Ничего не найдено', err: 'Поиск не удался. Проверьте соединение.',
    noOff: 'Скачанные треки появятся здесь', dl: 'Скачать', saved: 'Скачано',
    lang: 'Язык', accent: 'Акцентный цвет', theme: 'Тема', dark: 'Тёмная', light: 'Светлая',
    oled: 'OLED чёрная', storage: 'Память', used: 'Занято', tracks: 'Треков', mb: 'МБ',
    clear: 'Удалить все скачанные треки', confirm: 'Удалить все скачанные треки?',
    dlErr: 'Не удалось скачать трек',
  },
  en: {
    search: 'Search', offline: 'Offline', settings: 'Settings', go: 'Search',
    ph: 'Track or artist…', empty: 'Find your favorite tracks', loading: 'Searching…',
    none: 'Nothing found', err: 'Search failed. Check your connection.',
    noOff: 'Downloaded tracks will appear here', dl: 'Download', saved: 'Saved',
    lang: 'Language', accent: 'Accent color', theme: 'Theme', dark: 'Dark', light: 'Light',
    oled: 'OLED black', storage: 'Storage', used: 'Used', tracks: 'Tracks', mb: 'MB',
    clear: 'Delete all downloaded tracks', confirm: 'Delete all downloaded tracks?',
    dlErr: 'Could not download the track',
  },
};
const COLORS = ['#ff5500', '#8b5cf6', '#10b981', '#3b82f6', '#ec4899'];
const S = {
  lang: localStorage.getItem('lang') || (navigator.language.startsWith('ru') ? 'ru' : 'en'),
  accent: localStorage.getItem('accent') || COLORS[0],
  theme: localStorage.getItem('theme') || 'dark',
};
const t = (k) => L[S.lang][k];
const setPref = (k, v) => { S[k] = v; localStorage.setItem(k, v); applyAll(); };

/* ---------- утилиты ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const fmtMB = (b) => (b / 1048576).toFixed(1) + ' ' + t('mb');

/* ---------- офлайн-хранилище (IndexedDB через localforage) ---------- */
const metaDB = localforage.createInstance({ name: 'soundwave', storeName: 'meta' });
const blobDB = localforage.createInstance({ name: 'soundwave', storeName: 'blobs' });
const saved = new Map();   // id -> meta
const covers = new Map();  // id -> blob: URL обложки
const prog = new Map();    // id -> текст прогресса загрузки
const coverOf = (tr) => covers.get(tr.id) || tr.cover || '';

async function download(tr) {
  if (prog.has(tr.id)) return;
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
    const meta = { ...tr, size: audio.size + (cover ? cover.size : 0), added: Date.now() };
    await metaDB.setItem(String(tr.id), meta);
    saved.set(tr.id, meta);
    if (cover) covers.set(tr.id, URL.createObjectURL(cover));
  } catch (e) {
    alert(t('dlErr'));
  }
  prog.delete(tr.id);
  applyAll();
}

async function removeTrack(tr) {
  await blobDB.removeItem('a' + tr.id);
  await blobDB.removeItem('c' + tr.id);
  await metaDB.removeItem(String(tr.id));
  saved.delete(tr.id);
  const u = covers.get(tr.id);
  if (u) { URL.revokeObjectURL(u); covers.delete(tr.id); }
  applyAll();
}

async function clearAll() {
  if (!confirm(t('confirm'))) return;
  await metaDB.clear();
  await blobDB.clear();
  saved.clear();
  covers.forEach((u) => URL.revokeObjectURL(u));
  covers.clear();
  applyAll();
}

/* ---------- плеер ---------- */
const A = $('#audio');
const PLAY = 'M8 5v14l11-7z', PAUSE = 'M6 5h4v14H6zm8 0h4v14h-4z';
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
  setMedia(tr);
  updatePlayerUI();
}
const play = (list, i) => { queue = list; playAt(i); };
const next = () => queue.length && playAt((qi + 1) % queue.length);
const prev = () => (A.currentTime > 3 ? (A.currentTime = 0) : queue.length && playAt(qi > 0 ? qi - 1 : queue.length - 1));
const skip = (d) => { A.currentTime = Math.min(Math.max(0, A.currentTime + d), dur() || 1e9); };

function updatePlayerUI() {
  const tr = queue[qi];
  $('#player').classList.toggle('hidden', !tr);
  if (!tr) return;
  $('#pt').textContent = tr.title;
  $('#pa').textContent = tr.artist;
  $('#pc').src = coverOf(tr) || '/icon.svg';
  $('#pp').setAttribute('d', A.paused ? PLAY : PAUSE);
  $('#rep').classList.toggle('acc', A.loop);
  $$('.row').forEach((r) => r.classList.toggle('on', r.dataset.id == tr.id));
}

A.onplay = A.onpause = () => {
  updatePlayerUI();
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = A.paused ? 'paused' : 'playing';
};
A.ontimeupdate = () => {
  const d = dur();
  if (!drag) $('#seek').value = d ? (A.currentTime / d) * 1000 : 0;
  $('#cur').textContent = fmt(A.currentTime);
  $('#dur').textContent = fmt(d);
  try {
    if ('mediaSession' in navigator && isFinite(A.duration) && A.duration)
      navigator.mediaSession.setPositionState({ duration: A.duration, position: Math.min(A.currentTime, A.duration), playbackRate: A.playbackRate });
  } catch (_) {}
};
A.onended = () => { if (qi < queue.length - 1) playAt(qi + 1); };

$('#play').onclick = () => (A.paused ? A.play().catch(() => {}) : A.pause());
$('#prev').onclick = prev;
$('#next').onclick = next;
$('#back').onclick = () => skip(-10);
$('#fwd').onclick = () => skip(10);
$('#rep').onclick = () => { A.loop = !A.loop; updatePlayerUI(); };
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

/* ---------- списки ---------- */
const SS = { st: 'idle', list: [] }; // состояние поиска

function rowEl(tr, list, i, isOff) {
  const d = document.createElement('div');
  d.className = 'row' + (queue[qi]?.id === tr.id ? ' on' : '');
  d.dataset.id = tr.id;
  const isSaved = saved.has(tr.id);
  const label = isOff ? '✕' : isSaved ? '✓ ' + t('saved') : prog.get(tr.id) || '↓ ' + t('dl');
  d.innerHTML =
    `<img class="cov" src="${esc(coverOf(tr))}" alt="" loading="lazy" onerror="this.style.opacity=0">` +
    `<div class="min-w-0 flex-1"><div class="ttl truncate font-medium">${esc(tr.title)}</div>` +
    `<div class="truncate text-sm muted">${esc(tr.artist)} · ${fmt(tr.duration / 1000)}</div></div>` +
    `<button class="pill" data-dl="${tr.id}">${esc(label)}</button>`;
  d.onclick = () => play(list, i);
  d.querySelector('button').onclick = (e) => {
    e.stopPropagation();
    if (isOff) removeTrack(tr);
    else if (!isSaved) download(tr);
  };
  return d;
}

const hint = (k) => `<p class="p-8 text-center muted">${t(k)}</p>`;

function renderSearch() {
  const box = $('#res');
  box.innerHTML = '';
  if (SS.st !== 'ok') return void (box.innerHTML = hint({ idle: 'empty', load: 'loading', err: 'err' }[SS.st]));
  if (!SS.list.length) return void (box.innerHTML = hint('none'));
  SS.list.forEach((tr, i) => box.append(rowEl(tr, SS.list, i, false)));
}

function renderOffline() {
  const box = $('#off');
  box.innerHTML = '';
  const list = [...saved.values()].sort((a, b) => b.added - a.added);
  if (!list.length) return void (box.innerHTML = hint('noOff'));
  list.forEach((tr, i) => box.append(rowEl(tr, list, i, true)));
}

$('#sf').onsubmit = async (e) => {
  e.preventDefault();
  const q = $('#q').value.trim();
  if (!q) return;
  $('#q').blur();
  SS.st = 'load';
  renderSearch();
  try {
    const r = await fetch('/api/search?q=' + encodeURIComponent(q));
    if (!r.ok) throw new Error('search');
    SS.list = await r.json();
    SS.st = 'ok';
  } catch (_) {
    SS.st = 'err';
  }
  renderSearch();
};

/* ---------- вкладки и применение настроек ---------- */
function showTab(name) {
  ['search', 'offline', 'settings'].forEach((n) => $('#v-' + n).classList.toggle('hidden', n !== name));
  $$('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === name));
}
$$('.tab').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
$$('[data-lang]').forEach((b) => (b.onclick = () => setPref('lang', b.dataset.lang)));
$$('[data-theme-btn]').forEach((b) => (b.onclick = () => setPref('theme', b.dataset.themeBtn)));
$('#clear').onclick = clearAll;

function applyAll() {
  const h = document.documentElement;
  h.style.setProperty('--accent', S.accent);
  h.dataset.theme = S.theme;
  h.lang = S.lang;
  $('meta[name=theme-color]').content = { dark: '#0f0f10', light: '#f5f5f7', oled: '#000000' }[S.theme];
  $$('[data-i18n]').forEach((e) => (e.textContent = t(e.dataset.i18n)));
  $('#q').placeholder = t('ph');
  $$('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === S.lang));
  $$('[data-theme-btn]').forEach((b) => b.classList.toggle('active', b.dataset.themeBtn === S.theme));
  const box = $('#colors');
  box.innerHTML = '';
  COLORS.forEach((c) => {
    const b = document.createElement('button');
    b.className = 'w-10 h-10 rounded-full';
    b.style.background = c;
    b.setAttribute('aria-label', c);
    if (c === S.accent) b.style.boxShadow = '0 0 0 3px var(--bg),0 0 0 5px var(--text)';
    b.onclick = () => setPref('accent', c);
    box.append(b);
  });
  const used = [...saved.values()].reduce((s, m) => s + (m.size || 0), 0);
  $('#used').textContent = `${t('used')}: ${fmtMB(used)} · ${t('tracks')}: ${saved.size}`;
  renderSearch();
  renderOffline();
  updatePlayerUI();
}

/* ---------- старт ---------- */
(async () => {
  applyAll();
  try {
    for (const k of await metaDB.keys()) {
      const m = await metaDB.getItem(k);
      if (!m) continue;
      saved.set(m.id, m);
      const c = await blobDB.getItem('c' + m.id);
      if (c) covers.set(m.id, URL.createObjectURL(c));
    }
  } catch (_) {}
  applyAll();
  if (!navigator.onLine) showTab('offline');
  navigator.storage?.persist?.(); // просим браузер не вытеснять скачанные треки
})();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
                                    
