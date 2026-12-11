const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const API = 'https://api-v2.soundcloud.com';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

/* ---------- client_id: парсим со страниц SoundCloud ---------- */
let clientId = null;
let clientIdAt = 0;

async function getClientId(force = false) {
  if (clientId && !force && Date.now() - clientIdAt < 6 * 3600e3) return clientId;
  const html = (await axios.get('https://soundcloud.com', { headers: { 'User-Agent': UA } })).data;
  const scripts = [...html.matchAll(/<script[^>]+src="(https:\/\/[^"]+\.js)"/g)]
    .map((m) => m[1])
    .reverse(); // client_id обычно в последних бандлах
  for (const src of scripts) {
    try {
      const js = (await axios.get(src, { headers: { 'User-Agent': UA } })).data;
      const m = String(js).match(/client_id\s*[:=]\s*"([a-zA-Z0-9]{32})"/);
      if (m) {
        clientId = m[1];
        clientIdAt = Date.now();
        console.log('client_id обновлён');
        return clientId;
      }
    } catch (_) {}
  }
  throw new Error('client_id не найден');
}

async function sc(url, params = {}, retry = true) {
  const id = await getClientId();
  try {
    const r = await axios.get(url, {
      params: { ...params, client_id: id },
      headers: { 'User-Agent': UA },
    });
    return r.data;
  } catch (e) {
    if (retry && [401, 403].includes(e.response?.status)) {
      await getClientId(true);
      return sc(url, params, false);
    }
    throw e;
  }
}

/* ---------- API ---------- */
app.get('/api/search', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json([]);
  try {
    const d = await sc(`${API}/search/tracks`, { q, limit: 30 });
    res.json(
      d.collection
        .filter((t) => t.permalink_url)
        .map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.user?.username || '',
          cover: (t.artwork_url || t.user?.avatar_url || '').replace('-large', '-t300x300'),
          duration: t.duration,
          url: t.permalink_url,
        }))
    );
  } catch (e) {
    console.error('search:', e.message);
    res.status(502).json({ error: 'search failed' });
  }
});

const srcCache = new Map(); // track url -> { src, exp }

async function resolveStream(url) {
  const c = srcCache.get(url);
  if (c && c.exp > Date.now()) return c.src;
  const track = await sc(`${API}/resolve`, { url });
  const tc = track.media?.transcodings?.find((x) => x.format?.protocol === 'progressive');
  if (!tc) throw new Error('нет progressive-потока (только HLS)');
  const r = await sc(tc.url, { track_authorization: track.track_authorization });
  srcCache.set(url, { src: r.url, exp: Date.now() + 10 * 60e3 });
  return r.url;
}

app.get('/api/stream', async (req, res) => {
  const url = String(req.query.url || '');
  if (!/^https:\/\/(www\.|m\.|on\.)?soundcloud\.com\//.test(url)) return res.status(400).end();
  try {
    const src = await resolveStream(url);
    const headers = { 'User-Agent': UA };
    if (req.headers.range) headers.Range = req.headers.range; // перемотка
    const r = await axios.get(src, {
      responseType: 'stream',
      headers,
      validateStatus: (s) => s < 400,
    });
    res.status(r.status); // 200 или 206
    for (const h of ['content-type', 'content-length', 'content-range']) {
      if (r.headers[h]) res.setHeader(h, r.headers[h]);
    }
    res.setHeader('Accept-Ranges', 'bytes');
    r.data.pipe(res);
    res.on('close', () => r.data.destroy());
  } catch (e) {
    console.error('stream:', e.message);
    srcCache.delete(url);
    if (!res.headersSent) res.status(502).json({ error: 'stream failed' });
  }
});

// Прокси обложек (для сохранения в IndexedDB без проблем с CORS)
app.get('/api/cover', async (req, res) => {
  try {
    const u = new URL(String(req.query.u));
    if (u.protocol !== 'https:' || !/(^|\.)sndcdn\.com$/.test(u.hostname)) return res.status(400).end();
    const r = await axios.get(u.href, { responseType: 'stream', headers: { 'User-Agent': UA } });
    res.setHeader('Content-Type', r.headers['content-type'] || 'image/jpeg');
    r.data.pipe(res);
  } catch (_) {
    res.status(502).end();
  }
});

/* ---------- статика ---------- */
app.use(express.static(path.join(__dirname, 'public')));

app.listen(PORT, '0.0.0.0', () => console.log(`SoundWave: http://localhost:${PORT}`));
        
