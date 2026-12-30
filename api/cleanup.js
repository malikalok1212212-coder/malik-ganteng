// Cron Vercel: hapus foto sementara di uploads/ (pengguna upload lalu pergi) dan bc/ (gambar broadcast developer) yang sudah lewat 2 jam.
// Juga menyapu status/ (foto/video Status) yang lebih dari 25 jam, dan membuat cadangan harian data Redis (api/_backup.js).
// Butuh env CRON_SECRET (Vercel otomatis mengirimnya sebagai Authorization: Bearer ...).
const AGE = 2 * 60 * 60 * 1000;
const AGE_STATUS = 25 * 60 * 60 * 1000; // status 24 jam: sisa file yang belum terhapus lewat aplikasi disapu di sini
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const s = process.env.CRON_SECRET;
  if (!s || req.headers.authorization !== 'Bearer ' + s) return res.status(401).json({ ok: false });
  const SB_URL = String(process.env.SUPABASE_URL || '').replace(/\/+$/, ''), SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '', SB_BUCKET = process.env.SUPABASE_BUCKET || 'uploads';
  let sbDeleted = 0;
  if (/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SB_URL) && SB_KEY) { // sapu video sementara di Supabase (lebih dari 2 jam)
    try {
      const h = { Authorization: 'Bearer ' + SB_KEY, apikey: SB_KEY, 'Content-Type': 'application/json' };
      const lr = await fetch(SB_URL + '/storage/v1/object/list/' + encodeURIComponent(SB_BUCKET), { method: 'POST', headers: h, body: JSON.stringify({ prefix: 'uploads', limit: 1000, offset: 0, sortBy: { column: 'created_at', order: 'asc' } }) });
      const items = await lr.json().catch(() => []);
      const names = (Array.isArray(items) ? items : []).filter((o) => o && o.name && o.created_at && Date.now() - new Date(o.created_at).getTime() > AGE).map((o) => 'uploads/' + o.name);
      for (let i = 0; i < names.length; i += 100) {
        const dr = await fetch(SB_URL + '/storage/v1/object/' + encodeURIComponent(SB_BUCKET), { method: 'DELETE', headers: h, body: JSON.stringify({ prefixes: names.slice(i, i + 100) }) });
        if (dr.ok) sbDeleted += Math.min(100, names.length - i);
      }
    } catch (e) {
      console.error('[cleanup] supabase', e && e.message);
    }
  }
  let blob;
  try {
    blob = require('@vercel/blob');
  } catch (e) {
    return res.status(sbDeleted ? 200 : 500).json({ ok: !!sbDeleted, deleted: sbDeleted });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(200).json({ ok: true, deleted: sbDeleted });
  let bk = null; // cadangan harian data Redis (api/_backup.js); gagal tidak boleh mengganggu pembersihan
  try {
    bk = await require('./_backup').run(blob);
  } catch (e) {
    bk = { ok: false };
    console.error('[backup]', e && e.message);
  }
  try {
    const old = [];
    let cursor;
    for (const prefix of ['uploads/', 'bc/', 'status/']) {
      const age = prefix === 'status/' ? AGE_STATUS : AGE;
      cursor = undefined;
      do {
        const r = await blob.list({ prefix, cursor, limit: 1000 });
        for (const b of r.blobs) if (Date.now() - new Date(b.uploadedAt).getTime() > age) old.push(b.url);
        cursor = r.hasMore ? r.cursor : undefined;
      } while (cursor);
    }
    for (let i = 0; i < old.length; i += 100) await blob.del(old.slice(i, i + 100));
    return res.status(200).json({ ok: true, deleted: old.length + sbDeleted, backup: bk });
  } catch (e) {
    console.error('[cleanup]', e && e.message);
    return res.status(500).json({ ok: false });
  }
};
