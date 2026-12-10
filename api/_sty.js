// Story Clean v2: browser menyimpan media + pengaturan lalu membuat KODE (STY-XXXXXX); bot mengolahnya dengan ffmpeg.
// Lewat router /api/upload (?sty=new | ?sty=get), pola sama dengan Stiker Suara.
const crypto = require('crypto');
const R = require('./_redis');
const rate = require('./_rate');
const { guard, clientIp, accessOk } = require('./_http');
const { getUser, loginRequired, isOwner } = require('./_auth');
const store = require('./_store');
const { okUrl } = require('./_stc');

const ALPHA = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const TTL = 10 * 60; // kode dan file video dihapus 10 menit setelah kode dibuat
const CODE_RE = /^STY-[2-9A-HJKMNP-Z]{6}$/;
const mem = new Map();
const num = (v, lo, hi, d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const pick = (v, list) => (list.includes(v) ? v : list[0]);

function clean(b) {
  const parts = b && Array.isArray(b.parts) ? b.parts.map(String) : null; // video yang diunggah per bagian 4 MB, disambung oleh bot
  if (parts && (!parts.length || parts.length > 60 || !parts.every(okUrl))) return { error: 'Berkas tidak valid. Unggah ulang.' };
  if (!parts && (!b || !okUrl(b.url))) return { error: 'Berkas tidak valid. Unggah ulang.' };
  return { data: {
    ...(parts ? { parts } : {}),
    url: parts ? parts[0] : String(b.url), kind: b.kind === 'image' ? 'image' : 'video',
    format: pick(b.format, ['blur', 'crop', 'asli']), level: pick(b.level, ['sedang', 'ringan', 'kuat']),
    start: num(b.start, 0, 86400, 0), dur: num(b.dur, 1, 86400, 30), part: pick(Number(b.part), [60, 30])
  } };
}

const memDel = new Map(); // url -> waktu hapus (bila Redis belum diatur)
async function removeFile(url) {
  const sb = String(process.env.SUPABASE_URL || '').replace(/\/+$/, ''), key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const u = new URL(url);
  if (sb && u.origin === sb) {
    const m = /^\/storage\/v1\/object\/public\/([^/]+)\/(uploads\/[^/]+)$/.exec(u.pathname);
    if (!m) return;
    const r = await fetch(sb + '/storage/v1/object/' + m[1], { method: 'DELETE', headers: { Authorization: 'Bearer ' + key, apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [m[2]] }) });
    if (!r.ok) throw new Error('supabase ' + r.status);
  } else if (u.pathname.startsWith('/uploads/')) await require('@vercel/blob').del(url);
}
// Jadwalkan penghapusan file (dipakai Story Clean dan Stiker Suara: file hilang 10 menit setelah kode dibuat).
async function schedule(urls, at) {
  for (const u of urls) {
    if (!u) continue;
    if (R.configured()) await R.run([['ZADD', 'mt:sty:del', at, u]]);
    else memDel.set(u, at);
  }
}
// Hapus file yang sudah lewat waktunya. Yang gagal dihapus tetap di daftar dan dicoba lagi.
async function sweep() {
  let due;
  if (R.configured()) [due] = await R.run([['ZRANGEBYSCORE', 'mt:sty:del', 0, Date.now(), 'LIMIT', 0, 20]]);
  else due = [...memDel].filter(([, at]) => at <= Date.now()).map(([u]) => u);
  let n = 0;
  for (const url of due || []) {
    try {
      await removeFile(url);
      if (R.configured()) await R.run([['ZREM', 'mt:sty:del', url]]); else memDel.delete(url);
      n++;
    } catch (e) { console.error('[sty] hapus', e && e.message); }
  }
  return n;
}

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const fail = (c, error) => res.status(c).json({ ok: false, error });
  const mode = String(req.query.sty || ''), ip = clientIp(req);
  if (mode === 'sweep') { // dipanggil bot tiap menit; hanya menghapus yang sudah lewat 10 menit
    if (await rate.limited('sty-sweep', ip, 10, 60)) return fail(429, 'Terlalu banyak permintaan.');
    return res.status(200).json({ ok: true, deleted: await sweep().catch(() => 0) });
  }
  await sweep().catch((e) => console.error('[sty] sweep', e && e.message));
  if (mode === 'get' || mode === 'peek') { // dipanggil bot. peek = cek tanpa memakai kode (untuk antrean); get = ambil dan hapus (sekali pakai)
    if (req.method !== 'GET') return fail(405, 'Metode tidak diizinkan.');
    const need = process.env.STC_BOT_KEY;
    if (need && String(req.headers['x-bot-key'] || '') !== need) return fail(401, 'Kunci bot salah.'); // kunci hanya lewat header, tidak lewat URL (URL tercatat di log)
    if (await rate.limited('sty-get', ip, 60, 60)) return fail(429, 'Terlalu banyak permintaan.');
    const code = String(req.query.code || '').trim().toUpperCase();
    if (!CODE_RE.test(code)) return fail(400, 'Format kode salah. Contoh: STY-8K4M2P');
    let json;
    if (R.configured()) [json] = await R.run([['GET', 'mt:sty:' + code]]);
    else { const e = mem.get(code); json = e && e.exp > Date.now() ? e.json : null; }
    if (!json) return fail(404, 'Kode tidak ditemukan atau sudah kedaluwarsa.');
    if (mode === 'peek') return res.status(200).json({ ok: true, code });
    // Sekali pakai: hanya satu pemanggil yang menang (DEL mengembalikan 1 untuk yang pertama saja)
    let won;
    if (R.configured()) [won] = await R.run([['DEL', 'mt:sty:' + code]]);
    else won = mem.delete(code) ? 1 : 0;
    if (!won) return fail(404, 'Kode sudah dipakai.');
    return res.status(200).json({ ok: true, code, ...JSON.parse(json) });
  }
  if (mode !== 'new') return fail(400, 'Perintah tidak dikenal.');
  if (req.method !== 'POST') return fail(405, 'Metode tidak diizinkan.');
  if (!accessOk(req)) return fail(401, 'Kode akses salah atau belum diisi.');
  const who = getUser(req);
  if (loginRequired() && !who) return fail(401, 'Masuk dulu untuk memakai Story Clean.');
  if (who && !isOwner(who.email) && await store.isBanned(who.sub)) return fail(403, 'Akun kamu diblokir oleh developer.');
  if (await rate.limited('sty-new', who ? 'u' + who.sub : ip, 15, 3600)) return fail(429, 'Terlalu banyak permintaan. Coba lagi nanti.');
  const c = clean(req.body && typeof req.body === 'object' ? req.body : {});
  if (c.error) return fail(400, c.error);
  const code = 'STY-' + Array.from(crypto.randomBytes(6), (x) => ALPHA[x % ALPHA.length]).join('');
  if (R.configured()) await R.run([['SET', 'mt:sty:' + code, JSON.stringify(c.data), 'EX', TTL]]);
  else mem.set(code, { json: JSON.stringify(c.data), exp: Date.now() + TTL * 1000 });
  await schedule(c.data.parts || [c.data.url], Date.now() + TTL * 1000);
  return res.status(200).json({ ok: true, code, ttl: TTL });
};
module.exports.clean = clean;
module.exports.sweep = sweep;
module.exports.schedule = schedule;
