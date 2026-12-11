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
    .reverse();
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

/* ---------- поиск ---------- */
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

/* ---------- стрим: progressive (прокси) или HLS (склеиваем в MP3 на сервере) ---------- */
const cache = new Map(); // track url -> { kind:'direct'|'buf', src|buf, type, exp }

async function hlsBuffer(m3u8) {
  const pl = (await axios.get(m3u8, { headers: { 'User-Agent': UA }, responseType: 'text' })).data;
  const segs = String(pl)
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => new URL(l, m3u8).href);
  if (!segs.length) throw new Error('пустой HLS-плейлист');
  const parts = [];
  for (let i = 0; i < segs.length; i += 6) {
    const batch = await Promise.all(
      segs.slice(i, i + 6).map((s) =>
        axios.get(s, { responseType: 'arraybuffer', headers: { 'User-Agent': UA } }).then((r) => Buffer.from(r.data))
      )
    );
    parts.push(...batch);
  }
  return Buffer.concat(parts);
}

async function resolveStream(url) {
  const c = cache.get(url);
  if (c && c.exp > Date.now()) return c;
  const track = await sc(`${API}/resolve`, { url });
  const tcs = track.media?.transcodings || [];
  const pick =
    tcs.find((x) => x.format?.protocol === 'progressive') ||
    tcs.find((x) => x.format?.protocol === 'hls' && /audio\/mpeg/.test(x.format.mime_type)) ||
    tcs.find((x) => x.format?.protocol === 'hls');
  if (!pick) throw new Error('у трека нет доступных аудиопотоков (policy: ' + track.policy + ')');
  const r = await sc(pick.url, { track_authorization: track.track_authorization });
  let entry;
  if (pick.format.protocol === 'progressive') {
    entry = { kind: 'direct', src: r.url };
  } else {
    entry = {
      kind: 'buf',
      buf: await hlsBuffer(r.url),
      type: (pick.format.mime_type || 'audio/mpeg').split(';')[0],
    };
  }
  entry.exp = Date.now() + 10 * 60e3;
  cache.set(url, entry);
  while (cache.size > 8) cache.delete(cache.keys().next().value);
  return entry;
}

function sendBuf(req, res, buf, type) {
  res.setHeader('Content-Type', type);
  res.setHeader('Accept-Ranges', 'bytes');
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  if (!m) {
    res.setHeader('Content-Length', buf.length);
    return res.end(buf);
  }
  const start = m[1] === '' ? Math.max(0, buf.length - +m[2]) : +m[1];
  const end = m[1] === '' || m[2] === '' ? buf.length - 1 : Math.min(+m[2], buf.length - 1);
  if (start > end || start >= buf.length) {
    res.status(416).setHeader('Content-Range', `bytes */${buf.length}`);
    return res.end();
  }
  res.status(206);
  res.setHeader('Content-Range', `bytes ${start}-${end}/${buf.length}`);
  res.setHeader('Content-Length', end - start + 1);
  res.end(buf.subarray(start, end + 1));
}

app.get('/api/stream', async (req, res) => {
  const url = String(req.query.url || '');
  if (!/^https:\/\/(www\.|m\.|on\.)?soundcloud\.com\//.test(url)) return res.status(400).end();
  try {
    const entry = await resolveStream(url);
    if (entry.kind === 'buf') return sendBuf(req, res, entry.buf, entry.type);

    const headers = { 'User-Agent': UA };
    if (req.headers.range) headers.Range = req.headers.range; // перемотка
    const r = await axios.get(entry.src, {
      responseType: 'stream',
      headers,
      validateStatus: (s) => s < 400,
    });
    res.status(r.status);
    for (const h of ['content-type', 'content-length', 'content-range']) {
      if (r.headers[h]) res.setHeader(h, r.headers[h]);
    }
    res.setHeader('Accept-Ranges', 'bytes');
    r.data.pipe(res);
    res.on('close', () => r.data.destroy());
  } catch (e) {
    console.error('stream:', url, '->', e.message);
    cache.delete(url);
    if (!res.headersSent) res.status(502).json({ error: 'stream failed', message: e.message });
  }
});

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
