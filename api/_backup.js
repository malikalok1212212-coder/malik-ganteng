// Cadangan harian data penting di Redis (akun, koin, daftar tool developer, pesanan, kode redeem) ke Vercel Blob.
// Isi dikompres lalu dienkripsi AES-256-GCM (kunci dari BACKUP_KEY, bila kosong dari SESSION_SECRET), jadi berkas Blob tidak terbaca tanpa kunci.
// Dijalankan oleh cron api/cleanup.js (sekali sehari). Simpan 7 cadangan terakhir. Pemulihan: node scripts/restore-backup.js.
// Tidak dicadangkan (sementara atau besar, bisa dibangun ulang): chat, presence, statistik, rate limit, cache, DM, status 24 jam.
const crypto = require('crypto'), zlib = require('zlib');
const R = require('./_redis');
const HASHES = ['mt:state:users', 'mt:state:tools', 'mt:acc:users', 'mt:acc:email', 'mt:pay:orders', 'mt:redeem:codes', 'mt:redeem:used'];
const STRINGS = ['mt:state:announce', 'mt:prov:am'];
const KEEP = 7, MAGIC = Buffer.from('MTB1');
const secret = () => process.env.BACKUP_KEY || process.env.SESSION_SECRET || '';
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);

async function snapshot(now = Date.now()) {
  const res = await R.run([...HASHES.map((k) => ['HGETALL', k]), ...STRINGS.map((k) => ['GET', k])]);
  const out = { v: 1, at: now, hashes: {}, strings: {} };
  HASHES.forEach((k, i) => {
    const a = res[i] || [], o = {};
    for (let j = 0; j + 1 < a.length; j += 2) o[a[j]] = a[j + 1];
    out.hashes[k] = o;
  });
  STRINGS.forEach((k, i) => {
    const v = res[HASHES.length + i];
    if (v != null) out.strings[k] = v;
  });
  return out;
}
function key32(sec) {
  return Buffer.from(crypto.hkdfSync('sha256', sec, 'mt-backup-salt', 'mt-backup-v1', 32));
}
function seal(obj, sec = secret()) {
  if (!sec) throw new Error('BACKUP_KEY atau SESSION_SECRET belum diisi');
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key32(sec), iv);
  const enc = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(JSON.stringify(obj)))), c.final()]);
  return Buffer.concat([MAGIC, iv, c.getAuthTag(), enc]);
}
function open(buf, sec = secret()) {
  if (!sec) throw new Error('kunci kosong');
  if (buf.length < 33 || !buf.subarray(0, 4).equals(MAGIC)) throw new Error('bukan berkas cadangan Malik Tools');
  const d = crypto.createDecipheriv('aes-256-gcm', key32(sec), buf.subarray(4, 16));
  d.setAuthTag(buf.subarray(16, 32));
  try {
    return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(buf.subarray(32)), d.final()])).toString('utf8'));
  }
  catch (e) {
    throw new Error('kunci salah atau berkas rusak');
  }
}
// Nama berkas: tanggal + HMAC supaya tidak bisa ditebak dari luar.
const nameOf = (t, sec = secret()) => 'backup/' + dayOf(t) + '-' + crypto.createHmac('sha256', sec).update('mt-backup-' + dayOf(t)).digest('hex').slice(0, 24) + '.bin';
// Dari daftar { url, pathname, uploadedAt } pilih yang dihapus: semua kecuali KEEP terbaru.
function stale(list, keep = KEEP) {
  return [...list].sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)).slice(keep);
}

async function run(blob, now = Date.now()) {
  if (!R.configured()) return { ok: false, skipped: 'redis' };
  if (!secret()) return { ok: false, skipped: 'kunci' };
  const snap = await snapshot(now), buf = seal(snap);
  await blob.put(nameOf(now), buf, { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/octet-stream' });
  const l = await blob.list({ prefix: 'backup/', limit: 100 }), old = stale(l.blobs || []);
  if (old.length) await blob.del(old.map((b) => b.url));
  return { ok: true, bytes: buf.length, users: Object.keys(snap.hashes['mt:state:users'] || {}).length, pruned: old.length };
}
module.exports = { HASHES, STRINGS, snapshot, seal, open, nameOf, stale, run };
