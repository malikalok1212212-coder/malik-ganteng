// Status 24 jam (teks / foto / video). Terlihat oleh semua pengguna yang sudah login; viewers hanya terlihat oleh pemilik.
//   mt:st:d      hash id -> item JSON
//   mt:st:u:<s>  zset id -> ts           (status milik satu akun)
//   mt:st:feed   zset sub -> ts terbaru  (siapa yang punya status aktif)
//   mt:st:v:<id> zset sub -> ts lihat    (viewers)
//   mt:st:seen:<s> zset id -> ts         (status yang sudah dilihat pengguna ini)
//   mt:st:rx:<id> hash sub -> emoji      (reaksi ke status; pemilik melihatnya di daftar viewers)
// Pengguna yang saling memblokir (mt:dm:blk / blkby, lihat _dm.js) tidak saling melihat status.
// Kedaluwarsa: tampilan selalu menyaring ts > sekarang - 24 jam (tidak bergantung cron); data + file Blob dibersihkan saat dibaca / diposting,
// dan cron harian (api/cleanup.js) menyapu sisa file di status/.
const crypto = require('crypto');
const R = require('./_redis');
const P = require('./_prof');
const rate = require('./_rate');
const { clean } = require('./_filter');
let blob = null;
try {
  blob = require('@vercel/blob');
} catch (e) { /* opsional */ }
let bclient = null;
try {
  bclient = require('@vercel/blob/client');
} catch (e) { /* opsional */ }

const TTL = 24 * 3600e3, MAX_ACTIVE = 30, BGS = 8, MAX_IMG = 2.5 * 1024 * 1024, MAX_VID = 4.2 * 1024 * 1024, MAX_BODY = 4.4 * 1024 * 1024;
// Unggahan besar langsung dari browser ke Vercel Blob (tanpa lewat fungsi, jadi tidak kena batas body 4,5 MB). Batas bisa diubah lewat env STATUS_MAX_MB.
const MAX_BIG = Math.max(5, Number(process.env.STATUS_MAX_MB) || 200) * 1048576;
const ALLOW = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const shash = (sub) => crypto.createHash('sha256').update(String(sub)).digest('hex').slice(0, 12);
const D = 'mt:st:d', FEED = 'mt:st:feed';
const REACTS = ['❤️', '😂', '😮', '😢', '🙏', '🔥', '👍'];
const rk = (id) => 'mt:st:rx:' + id;
const uk = (s) => 'mt:st:u:' + s, vk = (id) => 'mt:st:v:' + id, sk = (s) => 'mt:st:seen:' + s;
const num = (v) => Number(v) || 0;

function sniff(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg', k: 'i' };
  if (b.length > 12 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: 'png', mime: 'image/png', k: 'i' };
  if (b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return { ext: 'webp', mime: 'image/webp', k: 'i' };
  if (b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp') {
    const br = b.toString('ascii', 8, 12);
    if (/^[ -~]{4}$/.test(br)) return br.startsWith('qt') ? { ext: 'mov', mime: 'video/quicktime', k: 'v' } : { ext: 'mp4', mime: 'video/mp4', k: 'v' };
  }
  if (b.length > 12 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { ext: 'webm', mime: 'video/webm', k: 'v' };
  return null;
}
const blobUrl = (u) => typeof u === 'string' && /^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\/status\//i.test(u);

// Buang status (data + viewers + file). items = objek item; best effort untuk file.
async function drop(items) {
  if (!items.length) return;
  const cmds = [];
  for (const it of items) cmds.push(['HDEL', D, it.id], ['DEL', vk(it.id)], ['DEL', rk(it.id)], ['ZREM', uk(it.sub), it.id]);
  await R.run(cmds).catch(() => { });
  const urls = items.map((i) => i.u).filter(blobUrl);
  if (urls.length && blob && process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      await blob.del(urls);
    } catch (e) { /* abaikan */ }
  }
}
const view = (it) => ({ id: it.id, ts: it.ts, exp: it.ts + TTL, k: it.k, t: it.t, bg: it.bg, u: it.u, cap: it.cap });

// Beranda Status: milik sendiri + milik orang lain yang masih aktif. Yang belum dilihat lebih dulu.
async function feed(ctx) {
  const { me, now } = ctx, cut = now - TTL;
  const [, , feedList, seenList, b1, b2] = await R.run([['ZREMRANGEBYSCORE', FEED, 0, cut], ['ZREMRANGEBYSCORE', sk(me.sub), 0, cut], ['ZRANGE', FEED, -60, -1], ['ZRANGE', sk(me.sub), 0, -1], ['SMEMBERS', 'mt:dm:blk:' + me.sub], ['SMEMBERS', 'mt:dm:blkby:' + me.sub]]);
  const seen = new Set(seenList || []), hidden = new Set([...(b1 || []), ...(b2 || [])]);
  const subs = [...new Set([...(feedList || []).reverse().filter((x) => !hidden.has(x)), me.sub])];
  const lists = await R.run(subs.map((s) => ['ZRANGE', uk(s), -MAX_ACTIVE - 5, -1, 'WITHSCORES']));
  const ids = [], map = {}, dead = [];
  subs.forEach((s, i) => {
    const f = lists[i] || [];
    map[s] = [];
    for (let j = 0; j < f.length; j += 2) {
      const ts = num(f[j + 1]);
      if (ts > cut) {
        map[s].push(f[j]);
        ids.push(f[j]);
      } else dead.push(f[j]);
    }
  });
  const [raws] = ids.length ? await R.run([['HMGET', D, ...ids]]) : [[]];
  const items = {};
  ids.forEach((id, i) => {
    const it = P.parse(raws && raws[i]);
    if (it) items[id] = it;
  });
  if (dead.length) { // sisa yang kedaluwarsa: ambil datanya untuk membersihkan file, lalu buang
    const [dr] = await R.run([['HMGET', D, ...dead.slice(0, 50)]]);
    const gone = (dr || []).map(P.parse).filter(Boolean);
    if (gone.length) drop(gone).catch(() => { });
  }
  const pr = await P.many(subs, now);
  const mineIds = map[me.sub].filter((id) => items[id]);
  const counts = mineIds.length ? await R.run([...mineIds.map((id) => ['ZCARD', vk(id)]), ...mineIds.map((id) => ['HVALS', rk(id)])]) : [];
  const mine = mineIds.map((id, i) => ({ ...view(items[id]), views: num(counts[i]), rxn: (counts[mineIds.length + i] || []).length }));
  const users = [];
  for (const s of subs) {
    if (s === me.sub) continue;
    const p = pr[s];
    if (!p || p.banned) continue;
    const its = map[s].filter((id) => items[id]).map((id) => ({ ...view(items[id]), seen: seen.has(id) }));
    if (!its.length) continue;
    users.push({ ...P.pub(p), items: its, unseen: its.filter((x) => !x.seen).length, latest: its[its.length - 1].ts });
  }
  users.sort((a, b) => (b.unseen > 0) - (a.unseen > 0) || b.latest - a.latest);
  return ctx.ok({ mine, users, me: P.pub(pr[me.sub]), now });
}

async function post(ctx) {
  const { b } = ctx;
  const t = clean(P.clip(b.t, 280)).trim(), bg = Number.isInteger(b.bg) && b.bg >= 0 && b.bg < BGS ? b.bg : 0;
  if (!t) return ctx.fail(400, 'Tulis sesuatu untuk status teks.');
  return save(ctx, { k: 't', t, bg });
}

async function save(ctx, part, make, cleanup) {
  const { me, now } = ctx;
  const bail = async (c, e) => {
    if (cleanup) await cleanup().catch(() => { });
    return ctx.fail(c, e);
  };
  if (await rate.cooling('stp', me.sub, 4000)) return bail(429, 'Pelan-pelan, tunggu beberapa detik sebelum posting lagi.');
  if (await rate.limited('stday', me.sub, 30, 86400)) return bail(429, 'Batas posting status hari ini tercapai.');
  const cut = now - TTL;
  const [act] = await R.run([['ZCOUNT', uk(me.sub), cut, '+inf']]);
  if (num(act) >= MAX_ACTIVE) return bail(400, 'Kamu sudah punya ' + MAX_ACTIVE + ' status aktif. Hapus salah satu dulu.');
  if (make) part = await make(); // unggah file hanya setelah batas laju dan kuota lolos
  const id = now.toString(36) + crypto.randomBytes(3).toString('hex');
  const it = { id, sub: me.sub, ts: now, ...part };
  await R.run([['HSET', D, id, JSON.stringify(it)], ['ZADD', uk(me.sub), now, id], ['ZADD', FEED, now, me.sub], ['EXPIRE', uk(me.sub), 172800]]);
  // bersihkan milik sendiri yang sudah kedaluwarsa (sekalian dengan posting)
  const [old] = await R.run([['ZRANGEBYSCORE', uk(me.sub), 0, cut]]);
  if (old && old.length) {
    const [raw] = await R.run([['HMGET', D, ...old.slice(0, 50)]]);
    drop((raw || []).map(P.parse).filter(Boolean)).catch(() => { });
  }
  return ctx.ok({ item: view(it) });
}

// Unggah foto / video: badan permintaan = berkas mentah (bukan base64), ketik dan ukuran diperiksa dari isi, bukan dari header klien.
async function media(ctx) {
  const { req } = ctx;
  if (!blob || !process.env.BLOB_READ_WRITE_TOKEN) return ctx.fail(500, 'Status foto/video butuh Vercel Blob.');
  if (Number(req.headers['content-length'] || 0) > MAX_BODY) return ctx.fail(413, 'Ukuran file terlalu besar (maksimal foto 2,5 MB, video 4 MB).');
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) return ctx.fail(413, 'Ukuran file terlalu besar (maksimal foto 2,5 MB, video 4 MB).');
    chunks.push(c);
  }
  const buf = Buffer.concat(chunks), type = sniff(buf);
  if (!type) return ctx.fail(415, 'Format tidak didukung. Gunakan JPG, PNG, WebP, atau video MP4, MOV, WebM.');
  if (type.k === 'i' && buf.length > MAX_IMG) return ctx.fail(413, 'Foto terlalu besar (maksimal 2,5 MB).');
  if (type.k === 'v' && buf.length > MAX_VID) return ctx.fail(413, 'Video terlalu besar (maksimal 4 MB).');
  let cap = '';
  try {
    cap = clean(P.clip(decodeURIComponent(String(req.headers['x-caption'] || '')), 150)).trim();
  } catch (e) { /* abaikan */ }
  return save(ctx, null, async () => {
    const up = await blob.put('status/' + (type.k === 'v' ? 'video.' : 'foto.') + type.ext, buf, { access: 'public', addRandomSuffix: true, contentType: type.mime });
    return { k: type.k, u: up.url, cap, mime: type.mime };
  });
}

// Langkah 1 unggahan besar: server menerbitkan token sekali pakai untuk SATU pathname milik akun ini, dengan tipe dan ukuran yang dikunci.
async function token(ctx) {
  const { me, b, req } = ctx, type = String(b.type || ''), size = Number(b.size) || 0;
  if (!bclient || !process.env.BLOB_READ_WRITE_TOKEN) return ctx.fail(500, 'Status foto/video butuh Vercel Blob.');
  if (!ALLOW[type]) return ctx.fail(415, 'Format tidak didukung. Gunakan JPG, PNG, WebP, atau video MP4, MOV, WebM.');
  if (size <= 0) return ctx.fail(400, 'File kosong.');
  if (size > MAX_BIG) return ctx.fail(413, 'File terlalu besar (maksimal ' + Math.round(MAX_BIG / 1048576) + ' MB).');
  if (await rate.limited('stk', me.sub, 20, 3600)) return ctx.fail(429, 'Terlalu banyak unggahan. Coba lagi nanti.');
  const pathname = 'status/' + shash(me.sub) + '/' + (type.startsWith('video') ? 'video-' : 'foto-') + crypto.randomBytes(8).toString('hex') + '.' + ALLOW[type];
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  const out = await bclient.handleUpload({
    request: req,
    body: { type: 'blob.generate-client-token', payload: { pathname, callbackUrl: 'https://' + host + '/api/social?a=sdone', clientPayload: null, multipart: false } },
    onBeforeGenerateToken: async () => ({ allowedContentTypes: [type], maximumSizeInBytes: size, addRandomSuffix: false, validUntil: Date.now() + 15 * 60e3 }),
    onUploadCompleted: async () => { }
  });
  if (!out || !out.clientToken) return ctx.fail(500, 'Gagal menyiapkan unggahan.');
  return ctx.ok({ clientToken: out.clientToken, pathname, max: MAX_BIG });
}

// Langkah 2: file sudah ada di Blob. Server memeriksa alamat (harus milik akun ini), ukuran, dan isi file (magic bytes) sebelum status dibuat.
async function finish(ctx) {
  const { me, b } = ctx, url = String(b.url || '');
  const m = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/status\/([a-f0-9]{12})\/(foto|video)-[a-f0-9]{16}\.(jpg|png|webp|mp4|mov|webm)$/.exec(url);
  if (!m || m[1] !== shash(me.sub)) return ctx.fail(400, 'Alamat file tidak valid.');
  if (!blob || !process.env.BLOB_READ_WRITE_TOKEN) return ctx.fail(500, 'Status foto/video butuh Vercel Blob.');
  const del = () => blob.del(url);
  let info, head;
  try {
    info = await blob.head(url);
    const r = await fetch(url, { headers: { Range: 'bytes=0-63' } });
    head = Buffer.from(await r.arrayBuffer()).slice(0, 64);
  } catch (e) {
    return ctx.fail(400, 'File belum selesai diunggah. Coba lagi.');
  }
  const type = sniff(head);
  if (!type || (m[2] === 'video') !== (type.k === 'v')) {
    await del().catch(() => { });
    return ctx.fail(415, 'Isi file tidak cocok dengan format yang didukung.');
  }
  if (!info || Number(info.size) > MAX_BIG || Number(info.size) <= 0) {
    await del().catch(() => { });
    return ctx.fail(413, 'File terlalu besar (maksimal ' + Math.round(MAX_BIG / 1048576) + ' MB).');
  }
  const [fresh] = await R.run([['SET', 'mt:st:used:' + crypto.createHash('sha256').update(url).digest('hex').slice(0, 32), '1', 'NX', 'EX', 172800]]);
  if (fresh !== 'OK') return ctx.fail(409, 'File ini sudah dipakai untuk status.');
  const cap = clean(P.clip(b.cap, 150)).trim();
  return save(ctx, { k: type.k, u: url, cap, mime: type.mime }, null, del);
}

async function mark(ctx) { // pengguna melihat sebuah status (milik orang lain)
  const { me, b, now } = ctx, id = String(b.id || '');
  const [raw] = await R.run([['HGET', D, id]]);
  const it = P.parse(raw);
  if (!it || it.ts <= now - TTL) return ctx.fail(404, 'Status sudah tidak ada.');
  if (it.sub === me.sub) return ctx.ok({});
  if (require('./_dm').blockErr(await require('./_dm').blockState(me.sub, it.sub))) return ctx.fail(404, 'Status sudah tidak ada.');
  await R.run([['ZADD', vk(id), 'NX', now, me.sub], ['EXPIRE', vk(id), 90000], ['ZADD', sk(me.sub), now, id], ['EXPIRE', sk(me.sub), 90000]]);
  return ctx.ok({});
}

async function viewers(ctx) {
  const { me, q, now } = ctx, id = String(q.id || '');
  const [raw] = await R.run([['HGET', D, id]]);
  const it = P.parse(raw);
  if (!it || it.ts <= now - TTL) return ctx.fail(404, 'Status sudah tidak ada.');
  if (it.sub !== me.sub) return ctx.fail(403, 'Hanya pemilik status yang bisa melihat daftar viewers.');
  const [r, rxAll] = await R.run([['ZRANGE', vk(id), -200, -1, 'WITHSCORES'], ['HGETALL', rk(id)]]);
  const emo = {};
  for (let i = 0; i < (rxAll || []).length; i += 2) if (REACTS.includes(rxAll[i + 1])) emo[rxAll[i]] = rxAll[i + 1];
  const flat = r || [], subs = [], ts = {};
  for (let i = 0; i < flat.length; i += 2) {
    subs.push(flat[i]);
    ts[flat[i]] = num(flat[i + 1]);
  }
  const pr = await P.many(subs, now);
  const list = subs.filter((s) => pr[s]).map((s) => ({ ...P.pub(pr[s]), ts: ts[s], rx: emo[s] || undefined })).sort((a, b) => b.ts - a.ts);
  const [n] = await R.run([['ZCARD', vk(id)]]);
  return ctx.ok({ viewers: list, total: num(n) });
}

// Reaksi emoji cepat ke status orang lain. Tersimpan untuk pemilik (daftar viewers) dan terkirim ke chat pribadinya sebagai kutipan status.
async function react(ctx) {
  const { me, b, now } = ctx, id = String(b.id || ''), e = String(b.e || '');
  if (!REACTS.includes(e)) return ctx.fail(400, 'Reaksi tidak dikenal.');
  const [raw] = await R.run([['HGET', D, id]]);
  const it = P.parse(raw);
  if (!it || it.ts <= now - TTL) return ctx.fail(404, 'Status sudah tidak ada.');
  if (it.sub === me.sub) return ctx.fail(400, 'Tidak bisa bereaksi ke statusmu sendiri.');
  if (await rate.cooling('strx', me.sub, 1500)) return ctx.fail(429, 'Pelan-pelan, tunggu sebentar.');
  if (await rate.limited('strx1', me.sub, 40, 60)) return ctx.fail(429, 'Terlalu banyak reaksi. Coba lagi sebentar lagi.');
  const dm = require('./_dm');
  const sr = { id: it.id, k: it.k, t: String(it.k === 't' ? it.t : it.cap || '').slice(0, 80) };
  if (it.k === 'i' && typeof it.u === 'string' && /^https:\/\//.test(it.u)) sr.u = it.u;
  const r = await dm.toSub(ctx, it.sub, { t: e, em: 1, sr });
  if (r.err) return ctx.fail(...r.err);
  await R.run([['ZADD', vk(id), 'NX', now, me.sub], ['EXPIRE', vk(id), 90000], ['ZADD', sk(me.sub), now, id], ['EXPIRE', sk(me.sub), 90000], ['HSET', rk(id), me.sub, e], ['EXPIRE', rk(id), 90000]]);
  return ctx.ok({ e });
}

async function remove(ctx) {
  const { me, b } = ctx, id = String(b.id || '');
  const [raw] = await R.run([['HGET', D, id]]);
  const it = P.parse(raw);
  if (!it) return ctx.ok({});
  if (it.sub !== me.sub && !ctx.owner) return ctx.fail(403, 'Kamu hanya bisa menghapus statusmu sendiri.');
  await drop([it]);
  const [rest] = await R.run([['ZRANGE', uk(it.sub), -1, -1, 'WITHSCORES']]);
  if (rest && rest.length) await R.run([['ZADD', FEED, num(rest[1]), it.sub]]); else await R.run([['ZREM', FEED, it.sub]]);
  return ctx.ok({});
}

module.exports = { feed, post, media, token, finish, mark, viewers, react, remove, sniff, TTL, MAX_BODY, REACTS };
