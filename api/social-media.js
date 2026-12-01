// Proxy media status agar file hanya dapat dibuka pengguna yang memiliki sesi Malik Tools.
const { guard } = require('./_http');
const { getUser, isOwner } = require('./_auth');
const store = require('./_store');
const R = require('./_redis');
const rate = require('./_rate');

const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm']);
const fail = (res, code, message) => res.status(code).json({ ok: false, error: message });

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'private, max-age=60');
  res.setHeader('Vary', 'Cookie');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'Metode tidak diizinkan.');
  const me = getUser(req);
  if (!me) return fail(res, 401, 'Masuk dulu untuk melihat media status.');
  if (!store.ready()) return fail(res, 503, 'Penyimpanan status belum terhubung.');
  try {
    const rec = await store.getUser(me.sub);
    if (rec && rec.banned && !isOwner(me.email)) return fail(res, 403, 'Akun kamu diblokir oleh developer.');
    if (await rate.limited('social-media', me.sub, 180, 60)) return fail(res, 429, 'Terlalu banyak permintaan media.');
    const id = String(req.query && req.query.id || '').slice(0, 80);
    if (!/^[a-z0-9]+$/.test(id)) return fail(res, 404, 'Media status tidak ditemukan.');
    const [raw] = await R.run([['HGET', 'mt:social:status:data', id]]);
    let status; try { status = JSON.parse(raw); } catch (e) { status = null; }
    if (!status || !status.media || Number(status.expiresAt) <= Date.now()) return fail(res, 404, 'Media status sudah tidak tersedia.');
    let url;
    try { url = new URL(status.media); } catch (e) { return fail(res, 404, 'Media status tidak valid.'); }
    if (url.protocol !== 'https:' || !/\.blob\.vercel-storage\.com$/i.test(url.hostname) || !url.pathname.includes('/status/')) return fail(res, 404, 'Media status tidak valid.');
    const headers = {};
    const range = String(req.headers && req.headers.range || '');
    if (/^bytes=\d*-\d*$/.test(range)) headers.Range = range;
    const upstream = await fetch(url.toString(), { method: req.method, headers, redirect: 'error', signal: AbortSignal.timeout(12000) });
    if (![200, 206].includes(upstream.status)) return fail(res, 502, 'Media status tidak dapat dimuat.');
    const type = String(upstream.headers.get('content-type') || '').split(';')[0].toLowerCase();
    if (!allowed.has(type)) return fail(res, 415, 'Jenis media status tidak didukung.');
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Disposition', 'inline; filename="status-media"');
    res.setHeader('Accept-Ranges', upstream.headers.get('accept-ranges') || 'bytes');
    for (const name of ['content-length', 'content-range']) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    if (req.method === 'HEAD') return res.status(upstream.status).end();
    const data = Buffer.from(await upstream.arrayBuffer());
    if (data.length > 4.5 * 1024 * 1024) return fail(res, 413, 'Media status melebihi batas ukuran.');
    res.setHeader('Content-Length', String(data.length));
    return res.status(upstream.status).end(data);
  } catch (e) {
    console.error('[social-media]', e && e.message);
    return fail(res, 502, 'Gagal mengambil media status.');
  }
};
