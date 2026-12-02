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
const crypto = require('crypto');
const R = require('./_redis');
const P = require('./_prof');
const rate = require('./_rate');
const { clean } = require('./_filter');

const MAXLEN = 1000, KEEP = 1000, DEL_WINDOW = 48 * 3600e3;
const cidOf = (a, b) => crypto.createHash('sha256').update([a, b].sort().join('|')).digest('hex').slice(0, 24);
const mk = (c) => 'mt:dm:m:' + c, rd = (c) => 'mt:dm:rd:' + c, dv = (c) => 'mt:dm:dv:' + c, clr = (c) => 'mt:dm:clr:' + c, cv = (c) => 'mt:dm:cv:' + c, ty = (c, s) => 'mt:dm:ty:' + c + ':' + s;
const uk = (s) => 'mt:dm:u:' + s, un = (s) => 'mt:dm:un:' + s;
const num = (v) => Number(v) || 0;

// Status centang untuk pesan milik pengirim: 1 terkirim, 2 sampai, 3 dibaca.
const tick = (m, peerRead, peerDel) => (m.ts <= peerRead ? 3 : m.ts <= peerDel ? 2 : 1);

async function peerOf(ctx, handle) {
  const sub = await P.subOf(handle);
  if (!sub) return { err: [404, 'Pengguna tidak ditemukan.'] };
  if (sub === ctx.me.sub) return { err: [400, 'Tidak bisa mengirim pesan ke diri sendiri.'] };
  const pr = await P.one(sub, ctx.now);
  if (!pr || pr.banned) return { err: [404, 'Pengguna tidak ditemukan.'] };
  return { sub, pr };
}

// Daftar percakapan: terbaru dulu, dengan pesan terakhir dan jumlah belum dibaca.
async function convs(ctx) {
  const me = ctx.me.sub;
  const [ids] = await R.run([['ZRANGE', uk(me), 0, -1]]);
  const cids = (ids || []).slice(-60).reverse();
  if (!cids.length) return ctx.ok({ convs: [] });
  const cmds = [['HMGET', 'mt:dm:conv', ...cids], ['HGETALL', un(me)]];
  for (const c of cids) cmds.push(['ZRANGE', mk(c), -1, -1], ['HGET', clr(c), me], ['HGET', dv(c), me]);
  const r = await R.run(cmds);
  const conv = r[0] || [], unread = {}; for (let i = 0; i < (r[1] || []).length; i += 2) unread[r[1][i]] = num(r[1][i + 1]);
  const peers = [], rows = [];
  cids.forEach((c, i) => {
    const cm = P.parse(conv[i]); if (!cm) return;
    const peer = cm.a === me ? cm.b : cm.a;
    const lastRaw = (r[2 + i * 3] || [])[0], cl = num(r[3 + i * 3]), dvTs = num(r[4 + i * 3]);
    const last = P.parse(lastRaw);
    rows.push({ c, peer, last: last && last.ts > cl ? last : null, unread: unread[c] || 0, dvTs }); peers.push(peer);
  });
  const pr = await P.many(peers, ctx.now), out = [], deliver = [];
  for (const x of rows) {
    const p = pr[x.peer]; if (!p || p.banned) continue;
    if (!x.last) continue; // dihapus semua oleh pengguna ini
    const mine = x.last.f === me;
    out.push({ h: p.h, name: p.name, pic: p.pic, online: p.online, seen: p.seen, unread: x.unread, last: { t: x.last.del ? 'Pesan ini dihapus' : x.last.t, ts: x.last.ts, mine, del: !!x.last.del } });
    if (!mine && x.last.ts > x.dvTs) deliver.push(['HSET', dv(x.c), me, x.last.ts], ['INCR', cv(x.c)]);
  }
  if (deliver.length) await R.run(deliver).catch(() => {}); // pesan masuk dianggap "sampai" begitu daftar percakapan dimuat
  return ctx.ok({ convs: out });
}

// Satu percakapan. ?v= versi terakhir klien: bila sama (dan tak ada yang perlu ditandai dibaca), balasan kecil.
// read=1: layar percakapan sedang terbuka, jadi pesan lawan bicara ditandai dibaca.
async function thread(ctx) {
  const { me, q } = ctx;
  const pe = await peerOf(ctx, q.h); if (pe.err) return ctx.fail(...pe.err);
  const c = cidOf(me.sub, pe.sub), wantRead = q.read === '1';
  const [ver, typ, pread, pseen, myUn] = await R.run([['GET', cv(c)], ['GET', ty(c, pe.sub)], ['HGET', rd(c), pe.sub], ['ZSCORE', 'mt:soc:on', pe.sub], ['HGET', un(me.sub), c]]);
  const v = String(ver || '0'), head = { v, typing: !!typ, online: ctx.now - num(pseen) < P.ONLINE_MS, seen: num(pseen), peerRead: num(pread) };
  if (String(q.v) === v && !(wantRead && num(myUn) > 0)) return ctx.ok({ same: true, ...head });
  const before = num(q.before);
  const [rawList, cl, pdel, mr] = await R.run([
    before ? ['ZRANGEBYSCORE', mk(c), '-inf', before - 1] : ['ZRANGE', mk(c), -60, -1],
    ['HGET', clr(c), me.sub], ['HGET', dv(c), pe.sub], ['HGET', rd(c), me.sub]
  ]);
  const cleared = num(cl), myRead = num(mr);
  let list = (rawList || []).map(P.parse).filter(Boolean);
  if (before) list = list.slice(-40);
  const more = before ? list.length >= 40 : list.length >= 60;
  list = list.filter((m) => m.ts > cleared);
  const out = list.map((m) => ({ id: m.id, ts: m.ts, mine: m.f === me.sub, t: m.del ? '' : m.t, del: !!m.del, reply: m.re || undefined, st: m.f === me.sub ? tick(m, num(pread), num(pdel)) : undefined }));
  if (wantRead && !before) {
    const newest = list.length ? list[list.length - 1].ts : 0, fromPeer = list.some((m) => m.f !== me.sub && m.ts > myRead);
    if (fromPeer) { const r2 = await R.run([['HSET', rd(c), me.sub, newest], ['HSET', dv(c), me.sub, newest], ['HDEL', un(me.sub), c], ['INCR', cv(c)]]); head.v = String(r2[3]); }
    else if (num(myUn) > 0) await R.run([['HDEL', un(me.sub), c]]);
  }
  return ctx.ok({ ...head, peer: P.pub(pe.pr), messages: out, more });
}

async function send(ctx) {
  const { me, b, now } = ctx;
  const pe = await peerOf(ctx, b.h); if (pe.err) return ctx.fail(...pe.err);
  const text = clean(P.clip(b.t, MAXLEN)).trim();
  if (!text) return ctx.fail(400, 'Pesan kosong.');
  if (await rate.cooling('dm', me.sub, 600)) return ctx.fail(429, 'Pelan-pelan, tunggu sebentar.');
  if (await rate.limited('dm1', me.sub, 40, 60)) return ctx.fail(429, 'Terlalu banyak pesan. Coba lagi sebentar lagi.');
  const c = cidOf(me.sub, pe.sub);
  const [known] = await R.run([['HGET', 'mt:dm:conv', c]]);
  if (!known) { // percakapan baru: batasi supaya tidak dipakai untuk spam banyak orang
    if (await rate.limited('dmnew', me.sub, 20, 3600)) return ctx.fail(429, 'Terlalu banyak percakapan baru. Coba lagi nanti.');
    await R.run([['HSETNX', 'mt:dm:conv', c, JSON.stringify({ a: me.sub, b: pe.sub, ts: now })]]);
  }
  let re = null;
  if (b.reply && typeof b.reply === 'string') {
    const [cand] = await R.run([['ZRANGEBYSCORE', mk(c), parseInt(b.reply.split('-')[0], 36) || 0, parseInt(b.reply.split('-')[0], 36) || 0]]);
    const found = (cand || []).map(P.parse).find((m) => m && m.id === b.reply);
    if (found && !found.del) re = { id: found.id, t: String(found.t).slice(0, 80), mine: found.f === me.sub };
  }
  const id = now.toString(36) + '-' + crypto.randomBytes(3).toString('hex');
  const msg = { id, ts: now, f: me.sub, t: text }; if (re) msg.re = re;
  await R.run([
    ['ZADD', mk(c), now, JSON.stringify(msg)], ['ZREMRANGEBYRANK', mk(c), 0, -(KEEP + 1)],
    ['ZADD', uk(me.sub), now, c], ['ZADD', uk(pe.sub), now, c],
    ['HINCRBY', un(pe.sub), c, 1], ['INCR', cv(c)], ['HSET', rd(c), me.sub, now], ['DEL', ty(c, me.sub)]
  ]);
  try { await require('./_push').notifyDm({ to: pe.sub, from: ctx.profile, text }); } catch (e) { /* push opsional */ }
  return ctx.ok({ id, ts: now });
}

async function find(c, id) {
  const ms = parseInt(String(id).split('-')[0], 36) || 0;
  const [cand] = await R.run([['ZRANGEBYSCORE', mk(c), ms, ms]]);
  for (const raw of cand || []) { const m = P.parse(raw); if (m && m.id === id) return { raw, m }; }
  return null;
}

// Hapus pesan: hanya milik sendiri, dalam 48 jam; pesan diganti tanda "Pesan ini dihapus" untuk kedua pihak.
async function del(ctx) {
  const { me, b, now } = ctx;
  const pe = await peerOf(ctx, b.h); if (pe.err) return ctx.fail(...pe.err);
  const c = cidOf(me.sub, pe.sub);
  const f = await find(c, String(b.id || ''));
  if (!f) return ctx.fail(404, 'Pesan sudah tidak ada.');
  if (f.m.f !== me.sub) return ctx.fail(403, 'Kamu hanya bisa menghapus pesanmu sendiri.');
  if (f.m.del) return ctx.ok({});
  if (now - f.m.ts > DEL_WINDOW) return ctx.fail(400, 'Pesan lebih dari 48 jam tidak bisa dihapus untuk semua orang.');
  const tomb = { id: f.m.id, ts: f.m.ts, f: f.m.f, del: 1 };
  await R.run([['ZREM', mk(c), f.raw], ['ZADD', mk(c), f.m.ts, JSON.stringify(tomb)], ['INCR', cv(c)]]);
  return ctx.ok({});
}

// Hapus percakapan: hanya hilang dari tampilan pengguna ini. Bila kedua pihak sudah menghapus, isinya dibuang permanen.
async function clear(ctx) {
  const { me, b, now } = ctx;
  const pe = await peerOf(ctx, b.h); if (pe.err) return ctx.fail(...pe.err);
  const c = cidOf(me.sub, pe.sub);
  const [known] = await R.run([['HGET', 'mt:dm:conv', c]]);
  if (!known) return ctx.ok({});
  await R.run([['HSET', clr(c), me.sub, now], ['ZREM', uk(me.sub), c], ['HDEL', un(me.sub), c], ['INCR', cv(c)]]);
  const [other] = await R.run([['HGET', clr(c), pe.sub]]);
  if (num(other) > 0) { // dua-duanya sudah menghapus: bersihkan data
    const [lastRaw] = await R.run([['ZRANGE', mk(c), -1, -1]]);
    const last = P.parse((lastRaw || [])[0]);
    if (!last || last.ts <= num(other)) {
      await R.run([['DEL', mk(c)], ['DEL', rd(c)], ['DEL', dv(c)], ['DEL', clr(c)], ['DEL', cv(c)], ['HDEL', 'mt:dm:conv', c], ['ZREM', uk(pe.sub), c], ['HDEL', un(pe.sub), c]]);
    }
  }
  return ctx.ok({});
}

async function typing(ctx) {
  const pe = await peerOf(ctx, ctx.b.h); if (pe.err) return ctx.ok({});
  await R.run([['SET', ty(cidOf(ctx.me.sub, pe.sub), ctx.me.sub), '1', 'PX', 5000]]).catch(() => {});
  return ctx.ok({});
}

module.exports = { convs, thread, send, del, clear, typing, cidOf };
