const { guard, clientIp, accessOk } = require('./_http');
const { put } = require('@vercel/blob');
const crypto = require('crypto');
let bclient = null; try { bclient = require('@vercel/blob/client'); } catch (e) { /* SDK client tidak tersedia */ }
const { getUser, loginRequired, isOwner } = require('./_auth');
const store = require('./_store');
const rate = require('./_rate');

// Batas body fungsi Vercel adalah 4,5 MB. Browser mengecilkan foto besar sebelum dikirim ke sini.
const MAX = 4.4 * 1024 * 1024;
// Video besar dikirim langsung dari browser ke Vercel Blob (tidak lewat fungsi), batas ukuran dikunci di token.
const MAX_BIG = 100 * 1024 * 1024;
// Supabase Storage (opsional, lebih cepat bila project dibuat di region Singapore). Bila env terisi, dipakai lebih dulu; bila tidak, Vercel Blob.
const SB_URL = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SB_BUCKET = process.env.SUPABASE_BUCKET || 'uploads';
const SB_OK = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SB_URL) && !!SB_KEY;
const BIG = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'image/gif': 'gif' };

function sniff(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.length > 12 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  // Audio kecil (<= 4 MB) boleh lewat jalur biasa, tanpa token: MP3 (ID3 atau frame sync), WAV, OGG, dan M4A (ftyp berisi merek M4A/M4B).
  if (b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp' && /^M4[AB] $/.test(b.toString('ascii', 8, 12))) return { ext: 'm4a', mime: 'audio/mp4', audio: true };
  if (b.length > 12 && b.slice(0, 3).toString() === 'ID3') return { ext: 'mp3', mime: 'audio/mpeg', audio: true };
  if (b.length > 12 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0) return { ext: 'mp3', mime: 'audio/mpeg', audio: true };
  if (b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WAVE') return { ext: 'wav', mime: 'audio/wav', audio: true };
  if (b.length > 12 && b.slice(0, 4).toString() === 'OggS') return { ext: 'ogg', mime: 'audio/ogg', audio: true };
  // Video: MP4/MOV punya 'ftyp' di byte 4-8, WebM/MKV diawali tanda EBML.
  if (b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp') return b.toString('ascii', 8, 10) === 'qt' ? { ext: 'mov', mime: 'video/quicktime', video: true } : { ext: 'mp4', mime: 'video/mp4', video: true };
  if (b.length > 12 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: 'webm', mime: 'video/webm', video: true };
  return null;
}

module.exports = async (req, res) => {
  if (req.query && req.query.sty) return require('./_sty')(req, res); // Story Clean: ?sty=new (browser) / ?sty=get (bot)
  if (req.query && req.query.stc) return require('./_stc')(req, res); // Stiker Suara: ?stc=new (browser) / ?stc=get (bot), lihat api/_stc.js
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const fail = (code, error) => res.status(code).json({ ok: false, error });

  if (req.method !== 'POST') return fail(405, 'Metode tidak diizinkan.');
  if (!accessOk(req))
    return fail(401, 'Kode akses salah atau belum diisi.');
  if (loginRequired() && !getUser(req))
    return fail(401, 'Masuk dulu untuk memakai tool ini.');
  const who = getUser(req);
  if (who && !isOwner(who.email) && await store.isBanned(who.sub)) return fail(403, 'Akun kamu diblokir oleh developer.');
  const ip = clientIp(req);
  // Batas per akun (IP bersama seperti kantor/warnet tidak saling menghalangi); batas IP longgar tetap ada sebagai pengaman.
  const rk = who ? 'u' + who.sub : ip;
  const isPart = String((req.query && req.query.part) || '') === '1'; // video besar dipotong 4 MB per bagian (Story Clean)
  if (isPart) {
    if (await rate.limited('uploadpart-ip', ip, 300, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
    if (await rate.limited('uploadpart', rk, 150, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
  } else {
    if (await rate.limited('upload-ip', ip, 60, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
    if (await rate.limited('upload', rk, 20, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
  }
  const wantToken = String((req.query && req.query.a) || '') === 'token';
  if (!process.env.BLOB_READ_WRITE_TOKEN && !(wantToken && SB_OK))
    return fail(500, 'Penyimpanan belum terhubung. Isi env Supabase (SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY) atau buat Blob store di tab Storage lalu connect ke project ini.');
  if (String((req.query && req.query.a) || '') === 'token') {
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    const type = String(b.type || ''), size = Number(b.size) || 0;
    if (!BIG[type]) return fail(415, 'Format tidak didukung. Gunakan video MP4, MOV, WebM, GIF atau audio MP3, M4A, WAV.');
    if (size <= 0) return fail(400, 'File kosong.');
    if (size > MAX_BIG) return fail(413, 'Video terlalu besar (maksimal ' + Math.round(MAX_BIG / 1048576) + ' MB).');
    if (await rate.limited('uploadbig', rk, 10, 3600)) return fail(429, 'Terlalu banyak unggahan. Coba lagi nanti.');
    const t0 = Date.now();
    if (SB_OK) { // Supabase: server membuat signed upload URL sekali pakai, browser PUT langsung ke Supabase
      try {
        const name = 'uploads/video-' + crypto.randomBytes(8).toString('hex') + '.' + BIG[type];
        const r = await fetch(SB_URL + '/storage/v1/object/upload/sign/' + encodeURIComponent(SB_BUCKET) + '/' + name, { method: 'POST', headers: { Authorization: 'Bearer ' + SB_KEY, apikey: SB_KEY, 'Content-Type': 'application/json' }, body: '{}' });
        const j = await r.json().catch(() => ({}));
        const tk = /[?&]token=([^&]+)/.exec(String(j.url || ''));
        if (r.ok && tk) {
          const base = SB_URL + '/storage/v1/object/';
          console.info('[upload] sign supabase', Date.now() - t0, 'ms', size, 'bytes');
          return res.status(200).json({ ok: true, provider: 'supabase', uploadUrl: base + 'upload/sign/' + encodeURIComponent(SB_BUCKET) + '/' + name + '?token=' + tk[1], publicUrl: base + 'public/' + encodeURIComponent(SB_BUCKET) + '/' + name, max: MAX_BIG });
        }
        console.error('[upload] supabase sign gagal', r.status, JSON.stringify(j).slice(0, 200));
      } catch (e) { console.error('[upload] supabase', e && e.message); }
      if (!process.env.BLOB_READ_WRITE_TOKEN) return fail(500, 'Supabase belum bisa dipakai. Cek env dan nama bucket (harus ada dan public).');
    }
    if (!bclient) return fail(500, 'Unggahan besar belum tersedia di server ini.');
    try {
      const pathname = 'uploads/' + (type.startsWith('audio/') ? 'audio' : 'video') + '-' + crypto.randomBytes(8).toString('hex') + '.' + BIG[type];
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      const out = await bclient.handleUpload({
        request: req,
        body: { type: 'blob.generate-client-token', payload: { pathname, callbackUrl: 'https://' + host + '/api/upload', clientPayload: null, multipart: true } },
        onBeforeGenerateToken: async () => ({ allowedContentTypes: [type], maximumSizeInBytes: size, addRandomSuffix: false, validUntil: Date.now() + 15 * 60e3 }),
        onUploadCompleted: async () => {}
      });
      if (!out || !out.clientToken) return fail(500, 'Gagal menyiapkan unggahan.');
      return res.status(200).json({ ok: true, clientToken: out.clientToken, pathname, max: MAX_BIG });
    } catch (e) { return fail(500, 'Gagal menyiapkan unggahan.'); }
  }
  if (Number(req.headers['content-length'] || 0) > MAX) return fail(413, 'Ukuran file terlalu besar.');

  try {
    const chunks = []; let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX) return fail(413, 'Ukuran file terlalu besar.');
      chunks.push(c);
    }
    const buf = Buffer.concat(chunks);
    if (isPart) { // bagian video: isinya potongan tengah file, jadi hanya bagian pertama yang dicek formatnya
      const i = Number(req.query.i), n = Number(req.query.n);
      if (!Number.isInteger(i) || !Number.isInteger(n) || n < 1 || n > 60 || i < 0 || i >= n) return fail(400, 'Bagian video tidak valid.');
      if (!buf.length) return fail(400, 'Bagian video kosong.');
      if (i === 0) { const t0 = sniff(buf); if (!t0 || !t0.video) return fail(415, 'Format video tidak didukung. Gunakan MP4, MOV, atau WebM.'); }
      const part = await put('uploads/part.bin', buf, { access: 'public', addRandomSuffix: true, contentType: 'application/octet-stream' });
      return res.status(200).json({ ok: true, url: part.url });
    }
    const type = sniff(buf);
    if (!type) return fail(415, 'Format file tidak didukung. Gunakan JPG, PNG, WebP, video MP4, MOV, WebM, atau audio MP3, M4A, WAV.');
    const blob = await put('uploads/' + (type.video ? 'video.' : type.audio ? 'audio.' : 'foto.') + type.ext, buf, { access: 'public', addRandomSuffix: true, contentType: type.mime });
    return res.status(200).json({ ok: true, url: blob.url });
  } catch (e) {
    return fail(500, 'Gagal menyimpan file sementara.');
  }
};
module.exports.sniff = sniff;
