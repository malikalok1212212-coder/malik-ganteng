// Private Chat 1-ke-1. Percakapan hanya bisa diakses pasangannya: id percakapan (cid) = hash dari dua akun yang diurutkan,
// jadi pengguna ketiga tidak bisa menebaknya dan setiap permintaan dihitung dari akun peminta, bukan dari id kiriman klien.
//   mt:dm:conv   hash cid -> { a, b, ts }                 (anggota percakapan)
//   mt:dm:u:<s>  zset cid -> waktu aktivitas terakhir      (daftar percakapan pengguna; hapus percakapan = keluar dari daftar)
//   mt:dm:m:<c>  zset pesan JSON, skor = ts                 (maks 1000 terakhir)
//   mt:dm:rd:<c> hash sub -> ts pesan terakhir yang dibaca  (centang biru + belum dibaca)
//   mt:dm:dv:<c> hash sub -> ts pesan terakhir yang sampai  (centang dua abu-abu)
//   mt:dm:clr:<c> hash sub -> ts saat pengguna menghapus percakapan (pesan lama tak tampil lagi bagi dia)
//   mt:dm:un:<s> hash cid -> jumlah belum dibaca            (lencana total dari satu perintah)
//   mt:dm:cv:<c> versi percakapan (naik setiap ada perubahan), polling murah
//   mt:dm:rx:<c> hash "<idPesan>|<sub>" -> emoji            (reaksi pesan, satu per orang per pesan)
//   mt:dm:blk:<s>   set sub yang diblokir akun ini          mt:dm:blkby:<s> set akun yang memblokir akun ini (kebalikannya)
//   mt:dm:pin:<s>   set cid yang disematkan akun ini (maks 3)
// Bentuk pesan: { id, ts, f, t, re?, k?:'i', u?, ed?, em?, sr?, del? }
//   k:'i' + u = foto (Blob dm/<cid>/), ed = waktu diedit, em = reaksi emoji ke status, sr = status yang dibalas { id, k, t, u? }
const crypto = require('crypto');
const R = require('./_redis');
const P = require('./_prof');
const rate = require('./_rate');
const { clean } = require('./_filter');
const { sniff } = require('./_story');
let blob = null;
try {
  blob = require('@vercel/blob');
} catch (e) { /* opsional */ }

const MAXLEN = 1000, KEEP = 1000, DEL_WINDOW = 48 * 3600e3, EDIT_WINDOW = 15 * 60e3, ST_TTL = 24 * 3600e3;
const MAX_IMG = 2.5 * 1024 * 1024, MAX_PIN = 3, MAX_BLOCK = 200;
const REACTS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const cidOf = (a, b) => crypto.createHash('sha256').update([a, b].sort().join('|')).digest('hex').slice(0, 24);
const mk = (c) => 'mt:dm:m:' + c, rd = (c) => 'mt:dm:rd:' + c, dv = (c) => 'mt:dm:dv:' + c, clr = (c) => 'mt:dm:clr:' + c, cv = (c) => 'mt:dm:cv:' + c, ty = (c, s) => 'mt:dm:ty:' + c + ':' + s, rx = (c) => 'mt:dm:rx:' + c;
const uk = (s) => 'mt:dm:u:' + s, un = (s) => 'mt:dm:un:' + s, blk = (s) => 'mt:dm:blk:' + s, blkby = (s) => 'mt:dm:blkby:' + s, pin = (s) => 'mt:dm:pin:' + s;
const num = (v) => Number(v) || 0;
const dmBlob = (u) => typeof u === 'string' && /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/dm\/[a-f0-9]{24}\//i.test(u);

// Status centang untuk pesan milik pengirim: 1 terkirim, 2 sampai, 3 dibaca.
const tick = (m, peerRead, peerDel) => (m.ts <= peerRead ? 3 : m.ts <= peerDel ? 2 : 1);
// Teks ringkas untuk daftar percakapan dan notifikasi.
const label = (m) => (m.del ? 'Pesan ini dihapus' : m.k === 'i' ? '📷 ' + (m.t || 'Foto') : m.em ? m.t + ' · bereaksi ke status' : m.t);

async function peerOf(ctx, handle) {
  const sub = await P.subOf(handle);
  if (!sub) return { err: [404, 'Pengguna tidak ditemukan.'] };
  if (sub === ctx.me.sub) return { err: [400, 'Tidak bisa mengirim pesan ke diri sendiri.'] };
  const pr = await P.one(sub, ctx.now);
  if (!pr || pr.banned) return { err: [404, 'Pengguna tidak ditemukan.'] };
  return { sub, pr };
}

// Pemblokiran dua arah: { mine: aku memblokir dia, theirs: dia memblokir aku }.
async function blockState(me, peer) {
  const [a, b] = await R.run([['SISMEMBER', blk(me), peer], ['SISMEMBER', blk(peer), me]]);
  return { mine: num(a) === 1, theirs: num(b) === 1 };
}
const blockErr = (s) => (s.mine ? [403, 'Kamu memblokir pengguna ini. Buka blokir untuk mengirim pesan.'] : s.theirs ? [403, 'Pesan tidak bisa dikirim ke pengguna ini.'] : null);

// Daftar percakapan: terbaru dulu (yang disematkan di atas), dengan pesan terakhir dan jumlah belum dibaca.
async function convs(ctx) {
  const me = ctx.me.sub;
  const [ids] = await R.run([['ZRANGE', uk(me), 0, -1]]);
  const cids = (ids || []).slice(-60).reverse();
  if (!cids.length) return ctx.ok({ convs: [] });
  const cmds = [['HMGET', 'mt:dm:conv', ...cids], ['HGETALL', un(me)], ['SMEMBERS', pin(me)]];
  for (const c of cids) cmds.push(['ZRANGE', mk(c), -1, -1], ['HGET', clr(c), me], ['HGET', dv(c), me]);
  const r = await R.run(cmds);
  const conv = r[0] || [], unread = {};
  for (let i = 0; i < (r[1] || []).length; i += 2) unread[r[1][i]] = num(r[1][i + 1]);
  const pinned = new Set(r[2] || []);
  const peers = [], rows = [];
  cids.forEach((c, i) => {
    const cm = P.parse(conv[i]);
    if (!cm) return;
    const peer = cm.a === me ? cm.b : cm.a;
    const lastRaw = (r[3 + i * 3] || [])[0], cl = num(r[4 + i * 3]), dvTs = num(r[5 + i * 3]);
    const last = P.parse(lastRaw);
    rows.push({ c, peer, last: last && last.ts > cl ? last : null, unread: unread[c] || 0, dvTs, pin: pinned.has(c) });
    peers.push(peer);
  });
  const pr = await P.many(peers, ctx.now), out = [], deliver = [];
  for (const x of rows) {
    const p = pr[x.peer];
    if (!p || p.banned) continue;
    if (!x.last) continue; // dihapus semua oleh pengguna ini
    const mine = x.last.f === me;
    out.push({ h: p.h, name: p.name, pic: p.pic, online: p.online, seen: p.seen, unread: x.unread, pin: x.pin, last: { t: label(x.last), ts: x.last.ts, mine, del: !!x.last.del } });
    if (!mine && x.last.ts > x.dvTs) deliver.push(['HSET', dv(x.c), me, x.last.ts], ['INCR', cv(x.c)]);
  }
  out.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0)); // urutan stabil: sematan di atas, sisanya tetap terbaru dulu
  if (deliver.length) await R.run(deliver).catch(() => { }); // pesan masuk dianggap "sampai" begitu daftar percakapan dimuat
  return ctx.ok({ convs: out });
}

// Satu percakapan. ?v= versi terakhir klien: bila sama (dan tak ada yang perlu ditandai dibaca), balasan kecil.
// read=1: layar percakapan sedang terbuka, jadi pesan lawan bicara ditandai dibaca.
async function thread(ctx) {
  const { me, q } = ctx;
  const pe = await peerOf(ctx, q.h);
  if (pe.err) return ctx.fail(...pe.err);
  const c = cidOf(me.sub, pe.sub), wantRead = q.read === '1';
  const [ver, typ, pread, pseen, myUn, iBlock, isPin] = await R.run([['GET', cv(c)], ['GET', ty(c, pe.sub)], ['HGET', rd(c), pe.sub], ['ZSCORE', 'mt:soc:on', pe.sub], ['HGET', un(me.sub), c], ['SISMEMBER', blk(me.sub), pe.sub], ['SISMEMBER', pin(me.sub), c]]);
  const v = String(ver || '0'), head = { v, typing: !!typ, online: ctx.now - num(pseen) < P.ONLINE_MS, seen: num(pseen), peerRead: num(pread), blocked: num(iBlock) === 1, pin: num(isPin) === 1 };
  if (String(q.v) === v && !(wantRead && num(myUn) > 0)) return ctx.ok({ same: true, ...head });
  const before = num(q.before);
  const [rawList, cl, pdel, mr, rxAll] = await R.run([
    before ? ['ZRANGEBYSCORE', mk(c), '-inf', before - 1] : ['ZRANGE', mk(c), -60, -1],
    ['HGET', clr(c), me.sub], ['HGET', dv(c), pe.sub], ['HGET', rd(c), me.sub], ['HGETALL', rx(c)]
  ]);
  const cleared = num(cl), myRead = num(mr);
  let list = (rawList || []).map(P.parse).filter(Boolean);
  if (before) list = list.slice(-40);
  const more = before ? list.length >= 40 : list.length >= 60;
  list = list.filter((m) => m.ts > cleared);
  const rmap = {}; // idPesan -> { mine, his }
  for (let i = 0; i < (rxAll || []).length; i += 2) {
    const [mid, who] = String(rxAll[i]).split('|'), e = rxAll[i + 1];
    if (!mid || !REACTS.includes(e)) continue;
    (rmap[mid] || (rmap[mid] = {}))[who === me.sub ? 'mine' : 'his'] = e;
  }
  const out = list.map((m) => ({
    id: m.id, ts: m.ts, mine: m.f === me.sub, t: m.del ? '' : m.t, del: !!m.del, reply: m.re || undefined, st: m.f === me.sub ? tick(m, num(pread), num(pdel)) : undefined,
    k: m.del ? undefined : m.k, u: m.del || m.k !== 'i' ? undefined : m.u, ed: m.ed || undefined, em: m.em ? 1 : undefined, sr: m.sr || undefined, rx: m.del ? undefined : rmap[m.id]
  }));
  if (wantRead && !before) {
    const newest = list.length ? list[list.length - 1].ts : 0, fromPeer = list.some((m) => m.f !== me.sub && m.ts > myRead);
    if (fromPeer) {
      const r2 = await R.run([['HSET', rd(c), me.sub, newest], ['HSET', dv(c), me.sub, newest], ['HDEL', un(me.sub), c], ['INCR', cv(c)]]);
      head.v = String(r2[3]);
    }
    else if (num(myUn) > 0) await R.run([['HDEL', un(me.sub), c]]);
  }
  return ctx.ok({ ...head, peer: P.pub(pe.pr), messages: out, more });
}

// Inti pengiriman: dipakai kirim teks, kirim foto, dan balasan/reaksi status. part = { t, k?, u?, re?, sr?, em? }.
// Mengembalikan { id, ts } atau { err: [kode, pesan] }.
async function deliver(ctx, pe, part) {
  const { me, now } = ctx;
  const bl = blockErr(await blockState(me.sub, pe.sub));
  if (bl) return { err: bl };
  const c = cidOf(me.sub, pe.sub);
  const [known] = await R.run([['HGET', 'mt:dm:conv', c]]);
  if (!known) { // percakapan baru: batasi supaya tidak dipakai untuk spam banyak orang
    if (await rate.limited('dmnew', me.sub, 20, 3600)) return { err: [429, 'Terlalu banyak percakapan baru. Coba lagi nanti.'] };
    await R.run([['HSETNX', 'mt:dm:conv', c, JSON.stringify({ a: me.sub, b: pe.sub, ts: now })]]);
  }
  const id = now.toString(36) + '-' + crypto.randomBytes(3).toString('hex');
  const msg = { id, ts: now, f: me.sub, ...part };
  await R.run([
    ['ZADD', mk(c), now, JSON.stringify(msg)], ['ZREMRANGEBYRANK', mk(c), 0, -(KEEP + 1)],
    ['ZADD', uk(me.sub), now, c], ['ZADD', uk(pe.sub), now, c],
    ['HINCRBY', un(pe.sub), c, 1], ['INCR', cv(c)], ['HSET', rd(c), me.sub, now], ['DEL', ty(c, me.sub)]
  ]);
  try {
    await require('./_push').notifyDm({ to: pe.sub, from: ctx.profile, text: label(msg) });
  } catch (e) { /* push opsional */ }
  return { id, ts: now };
}

async function send(ctx) {
  const { me, b } = ctx;
  const pe = await peerOf(ctx, b.h);
  if (pe.err) return ctx.fail(...pe.err);
  const text = clean(P.clip(b.t, MAXLEN)).trim();
  if (!text) return ctx.fail(400, 'Pesan kosong.');
  if (await rate.cooling('dm', me.sub, 600)) return ctx.fail(429, 'Pelan-pelan, tunggu sebentar.');
  if (await rate.limited('dm1', me.sub, 40, 60)) return ctx.fail(429, 'Terlalu banyak pesan. Coba lagi sebentar lagi.');
  const c = cidOf(me.sub, pe.sub);
  const part = { t: text };
  if (b.reply && typeof b.reply === 'string') {
    const found = await find(c, b.reply);
    if (found && !found.m.del) part.re = { id: found.m.id, t: String(label(found.m)).slice(0, 80), mine: found.m.f === me.sub };
  }
  if (b.status && typeof b.status === 'string') { // membalas status milik lawan bicara
    const sr = await statusRef(String(b.status), pe.sub, ctx.now);
    if (!sr) return ctx.fail(404, 'Status sudah tidak ada.');
    part.sr = sr;
  }
  const r = await deliver(ctx, pe, part);
  if (r.err) return ctx.fail(...r.err);
  return ctx.ok({ id: r.id, ts: r.ts });
}

// Referensi status untuk kutipan di chat. Hanya status aktif milik lawan bicara.
async function statusRef(id, ownerSub, now) {
  const [raw] = await R.run([['HGET', 'mt:st:d', id]]);
  const it = P.parse(raw);
  if (!it || it.sub !== ownerSub || it.ts <= now - ST_TTL) return null;
  const sr = { id: it.id, k: it.k, t: String(it.k === 't' ? it.t : it.cap || '').slice(0, 80) };
  if (it.k === 'i' && typeof it.u === 'string' && /^https:\/\//.test(it.u)) sr.u = it.u;
  return sr;
}
// Dipakai Status: kirim reaksi/balasan ke pemilik status lewat chat pribadi.
async function toSub(ctx, sub, part) {
  const pr = await P.one(sub, ctx.now);
  if (!pr || pr.banned) return { err: [404, 'Pengguna tidak ditemukan.'] };
  return deliver(ctx, { sub, pr }, part);
}

// Kirim foto: badan permintaan = berkas mentah (sudah dikecilkan di browser); tipe dan ukuran diperiksa dari isi.
async function media(ctx) {
  const { me, req } = ctx;
  if (!blob || !process.env.BLOB_READ_WRITE_TOKEN) return ctx.fail(500, 'Kirim foto butuh Vercel Blob.');
  let h = '';
  try {
    h = decodeURIComponent(String(req.headers['x-h'] || ''));
  } catch (e) { /* abaikan */ }
  const pe = await peerOf(ctx, h);
  if (pe.err) return ctx.fail(...pe.err);
  const bl = blockErr(await blockState(me.sub, pe.sub));
  if (bl) return ctx.fail(...bl);
  if (Number(req.headers['content-length'] || 0) > MAX_IMG + 4096) return ctx.fail(413, 'Foto terlalu besar (maksimal 2,5 MB).');
  if (await rate.cooling('dmimg', me.sub, 3000)) return ctx.fail(429, 'Pelan-pelan, tunggu sebentar.');
  if (await rate.limited('dmimg1', me.sub, 30, 3600)) return ctx.fail(429, 'Terlalu banyak foto. Coba lagi nanti.');
  const chunks = [];
  let size = 0;
  for await (const ch of req) {
    size += ch.length;
    if (size > MAX_IMG + 4096) return ctx.fail(413, 'Foto terlalu besar (maksimal 2,5 MB).');
    chunks.push(ch);
  }
  const buf = Buffer.concat(chunks), type = sniff(buf);
  if (!type || type.k !== 'i') return ctx.fail(415, 'Format tidak didukung. Gunakan foto JPG, PNG, atau WebP.');
  if (buf.length > MAX_IMG) return ctx.fail(413, 'Foto terlalu besar (maksimal 2,5 MB).');
  let cap = '';
  try {
    cap = clean(P.clip(decodeURIComponent(String(req.headers['x-caption'] || '')), 300)).trim();
  } catch (e) { /* abaikan */ }
  const c = cidOf(me.sub, pe.sub);
  let up;
  try {
    up = await blob.put('dm/' + c + '/foto.' + type.ext, buf, { access: 'public', addRandomSuffix: true, contentType: type.mime });
  } catch (e) {
    return ctx.fail(500, 'Foto gagal diunggah. Coba lagi.');
  }
  const r = await deliver(ctx, pe, { t: cap, k: 'i', u: up.url });
  if (r.err) {
    blob.del(up.url).catch(() => { });
    return ctx.fail(...r.err);
  }
  return ctx.ok({ id: r.id, ts: r.ts });
}

async function find(c, id) {
  const ms = parseInt(String(id).split('-')[0], 36) || 0;
  const [cand] = await R.run([['ZRANGEBYSCORE', mk(c), ms, ms]]);
  for (const raw of cand || []) {
    const m = P.parse(raw);
    if (m && m.id === id) return { raw, m };
  }
  return null;
}

// Hapus pesan: hanya milik sendiri, dalam 48 jam; pesan diganti tanda "Pesan ini dihapus" untuk kedua pihak.
async function del(ctx) {
  const { me, b, now } = ctx;
  const pe = await peerOf(ctx, b.h);
  if (pe.err) return ctx.fail(...pe.err);
  const c = cidOf(me.sub, pe.sub);
  const f = await find(c, String(b.id || ''));
  if (!f) return ctx.fail(404, 'Pesan sudah tidak ada.');
  if (f.m.f !== me.sub) return ctx.fail(403, 'Kamu hanya bisa menghapus pesanmu sendiri.');
  if (f.m.del) return ctx.ok({});
  if (now - f.m.ts > DEL_WINDOW) return ctx.fail(400, 'Pesan lebih dari 48 jam tidak bisa dihapus untuk semua orang.');
  const tomb = { id: f.m.id, ts: f.m.ts, f: f.m.f, del: 1 };
  await R.run([['ZREM', mk(c), f.raw], ['ZADD', mk(c), f.m.ts, JSON.stringify(tomb)], ['HDEL', rx(c), f.m.id + '|' + me.sub, f.m.id + '|' + pe.sub], ['INCR', cv(c)]]);
  if (f.m.k === 'i' && dmBlob(f.m.u) && blob && process.env.BLOB_READ_WRITE_TOKEN) blob.del(f.m.u).catch(() => { });
  return ctx.ok({});
}

// Edit pesan teks: hanya milik sendiri, dalam 15 menit. Foto, reaksi status, dan pesan terhapus tidak bisa diedit.
async function edit(ctx) {
  const { me, b, now } = ctx;
  const pe = await peerOf(ctx, b.h);
  if (pe.err) return ctx.fail(...pe.err);
  const text = clean(P.clip(b.t, MAXLEN)).trim();
  if (!text) return ctx.fail(400, 'Pesan kosong.');
  if (await rate.limited('dmed', me.sub, 20, 60)) return ctx.fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
  const c = cidOf(me.sub, pe.sub);
  const f = await find(c, String(b.id || ''));
  if (!f) return ctx.fail(404, 'Pesan sudah tidak ada.');
  if (f.m.f !== me.sub) return ctx.fail(403, 'Kamu hanya bisa mengedit pesanmu sendiri.');
  if (f.m.del) return ctx.fail(400, 'Pesan sudah dihapus.');
  if (f.m.k === 'i' || f.m.em) return ctx.fail(400, 'Pesan ini tidak bisa diedit.');
  if (now - f.m.ts > EDIT_WINDOW) return ctx.fail(400, 'Pesan lebih dari 15 menit tidak bisa diedit.');
  if (text === f.m.t) return ctx.ok({});
  const next = { ...f.m, t: text, ed: now };
  await R.run([['ZREM', mk(c), f.raw], ['ZADD', mk(c), f.m.ts, JSON.stringify(next)], ['INCR', cv(c)]]);
  return ctx.ok({});
}

// Reaksi emoji ke pesan (satu per orang per pesan). e kosong atau sama dengan reaksi sendiri = hapus.
async function react(ctx) {
  const { me, b } = ctx;
  const pe = await peerOf(ctx, b.h);
  if (pe.err) return ctx.fail(...pe.err);
  const e = String(b.e || '');
  if (e && !REACTS.includes(e)) return ctx.fail(400, 'Reaksi tidak dikenal.');
  if (await rate.limited('dmrx', me.sub, 60, 60)) return ctx.fail(429, 'Terlalu banyak reaksi. Coba lagi sebentar lagi.');
  const bl = blockErr(await blockState(me.sub, pe.sub));
  if (bl) return ctx.fail(...bl);
  const c = cidOf(me.sub, pe.sub);
  const f = await find(c, String(b.id || ''));
  if (!f || f.m.del) return ctx.fail(404, 'Pesan sudah tidak ada.');
  const field = f.m.id + '|' + me.sub, [cur] = await R.run([['HGET', rx(c), field]]);
  if (!e || cur === e) await R.run([['HDEL', rx(c), field], ['INCR', cv(c)]]);
  else await R.run([['HSET', rx(c), field, e], ['INCR', cv(c)]]);
  return ctx.ok({ e: !e || cur === e ? '' : e });
}

// Blokir / buka blokir. Yang diblokir tidak bisa mengirim pesan, membalas status, atau melihat status pemblokir (dan sebaliknya).
async function block(ctx) {
  const { me, b } = ctx;
  const pe = await peerOf(ctx, b.h);
  if (pe.err) return ctx.fail(...pe.err);
  const on = b.on === true || b.on === 1 || b.on === '1';
  if (on) {
    const [n] = await R.run([['SCARD', blk(me.sub)]]);
    if (num(n) >= MAX_BLOCK) return ctx.fail(400, 'Daftar blokir penuh.');
    await R.run([['SADD', blk(me.sub), pe.sub], ['SADD', blkby(pe.sub), me.sub], ['INCR', cv(cidOf(me.sub, pe.sub))]]);
  } else await R.run([['SREM', blk(me.sub), pe.sub], ['SREM', blkby(pe.sub), me.sub], ['INCR', cv(cidOf(me.sub, pe.sub))]]);
  return ctx.ok({ blocked: on });
}

// Sematkan percakapan ke atas daftar (maks 3).
async function pinChat(ctx) {
  const { me, b } = ctx;
  const pe = await peerOf(ctx, b.h);
  if (pe.err) return ctx.fail(...pe.err);
  const c = cidOf(me.sub, pe.sub), on = b.on === true || b.on === 1 || b.on === '1';
  if (on) {
    const [has, n] = await R.run([['SISMEMBER', pin(me.sub), c], ['SCARD', pin(me.sub)]]);
    if (!num(has) && num(n) >= MAX_PIN) return ctx.fail(400, 'Maksimal ' + MAX_PIN + ' percakapan yang bisa disematkan.');
    await R.run([['SADD', pin(me.sub), c]]);
  } else await R.run([['SREM', pin(me.sub), c]]);
  return ctx.ok({ pin: on });
}

// Hapus percakapan: hanya hilang dari tampilan pengguna ini. Bila kedua pihak sudah menghapus, isinya dibuang permanen.
async function clear(ctx) {
  const { me, b, now } = ctx;
  const pe = await peerOf(ctx, b.h);
  if (pe.err) return ctx.fail(...pe.err);
  const c = cidOf(me.sub, pe.sub);
  const [known] = await R.run([['HGET', 'mt:dm:conv', c]]);
  if (!known) return ctx.ok({});
  await R.run([['HSET', clr(c), me.sub, now], ['ZREM', uk(me.sub), c], ['SREM', pin(me.sub), c], ['HDEL', un(me.sub), c], ['INCR', cv(c)]]);
  const [other] = await R.run([['HGET', clr(c), pe.sub]]);
  if (num(other) > 0) { // dua-duanya sudah menghapus: bersihkan data
    const [lastRaw] = await R.run([['ZRANGE', mk(c), -1, -1]]);
    const last = P.parse((lastRaw || [])[0]);
    if (!last || last.ts <= num(other)) {
      const [all] = await R.run([['ZRANGE', mk(c), 0, -1]]);
      const urls = (all || []).map(P.parse).filter((m) => m && m.k === 'i' && dmBlob(m.u)).map((m) => m.u);
      if (urls.length && blob && process.env.BLOB_READ_WRITE_TOKEN) blob.del(urls).catch(() => { });
      await R.run([['DEL', mk(c)], ['DEL', rd(c)], ['DEL', dv(c)], ['DEL', clr(c)], ['DEL', cv(c)], ['DEL', rx(c)], ['HDEL', 'mt:dm:conv', c], ['ZREM', uk(pe.sub), c], ['SREM', pin(pe.sub), c], ['HDEL', un(pe.sub), c]]);
    }
  }
  return ctx.ok({});
}

async function typing(ctx) {
  const pe = await peerOf(ctx, ctx.b.h);
  if (pe.err) return ctx.ok({});
  await R.run([['SET', ty(cidOf(ctx.me.sub, pe.sub), ctx.me.sub), '1', 'PX', 5000]]).catch(() => { });
  return ctx.ok({});
}

module.exports = { convs, thread, send, media, del, edit, react, block, pinChat, clear, typing, toSub, blockState, blockErr, cidOf, REACTS };
