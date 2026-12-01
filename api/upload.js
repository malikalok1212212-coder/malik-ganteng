const { guard, clientIp, accessOk } = require('./_http');
const { put } = require('@vercel/blob');
const { getUser, loginRequired, isOwner } = require('./_auth');
const store = require('./_store');
const rate = require('./_rate');
const R = require('./_redis');
const crypto = require('crypto');

// Batas body fungsi Vercel adalah 4,5 MB. Browser mengecilkan foto besar sebelum dikirim ke sini.
const MAX = 4.4 * 1024 * 1024;

function sniff(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.length > 12 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png' };
  if (b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  // Video (dipakai SW HD): MP4/MOV punya 'ftyp' di byte 4-8, WebM/MKV diawali tanda EBML.
  if (b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp') return b.toString('ascii', 8, 10) === 'qt' ? { ext: 'mov', mime: 'video/quicktime', video: true } : { ext: 'mp4', mime: 'video/mp4', video: true };
  if (b.length > 12 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: 'webm', mime: 'video/webm', video: true };
  return null;
}

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const fail = (code, error) => res.status(code).json({ ok: false, error });

  if (req.method !== 'POST') return fail(405, 'Metode tidak diizinkan.');
  const purpose = String((req.headers || {})['x-upload-purpose'] || 'tool');
  const who = getUser(req);
  // Upload status adalah fitur akun, bukan tool ber-kode akses. Cookie login + same-origin + batas laju tetap wajib.
  if (purpose !== 'status' && !accessOk(req)) return fail(401, 'Kode akses salah atau belum diisi.');
  if ((loginRequired() || purpose === 'status') && !who) return fail(401, 'Masuk dulu untuk mengunggah.');
  if (who && !isOwner(who.email) && await store.isBanned(who.sub)) return fail(403, 'Akun kamu diblokir oleh developer.');
  const ip = clientIp(req);
  if (purpose === 'status') {
    if (!store.ready()) return fail(503, 'Penyimpanan status belum terhubung.');
    if (await rate.limited('statusupload', who.sub, 10, 3600)) return fail(429, 'Batas unggah status tercapai. Coba lagi nanti.');
  } else if (await rate.limited('upload', ip, 20, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return fail(500, 'Vercel Blob belum terhubung. Buat Blob store di tab Storage lalu connect ke project ini.');
  if (Number(req.headers['content-length'] || 0) > MAX) return fail(413, 'Ukuran file terlalu besar.');

  try {
    const chunks = []; let size = 0;
    for await (const c of req) {
      size += c.length;
      if (size > MAX) return fail(413, 'Ukuran file terlalu besar.');
      chunks.push(c);
    }
    const buf = Buffer.concat(chunks);
    const type = sniff(buf);
    if (!type) return fail(415, 'Format file tidak didukung. Gunakan JPG, PNG, WebP, atau video MP4, MOV, WebM.');
    const folder = purpose === 'status' ? 'status/' : 'uploads/';
    const blob = await put(folder + (type.video ? 'video.' : 'foto.') + type.ext, buf, { access: 'public', addRandomSuffix: true, contentType: type.mime });
    if (purpose === 'status') {
      // Bukti unggah sementara mengikat URL ke pemilik dan MIME hasil deteksi byte di server.
      const key = 'mt:social:upload:' + crypto.createHash('sha256').update(blob.url).digest('hex');
      const [saved] = await R.run([['SET', key, JSON.stringify({ sub: who.sub, kind: type.video ? 'video' : 'image', url: blob.url }), 'EX', 86400, 'NX']]);
      if (saved !== 'OK') { await require('@vercel/blob').del(blob.url).catch(() => {}); return fail(503, 'Gagal mengamankan unggahan status. Coba lagi.'); }
    }
    return res.status(200).json({ ok: true, url: blob.url });
  } catch (e) {
    return fail(500, 'Gagal menyimpan file sementara.');
  }
};
