// Profil sosial bersama untuk Private Chat dan Status: handle (username publik) per akun, pencarian, dan status online.
//   mt:soc:h  hash handle -> sub      (unik, HSETNX)
//   mt:soc:p  hash sub -> {h, n, g}   (handle, nama terakhir, foto Google bila ada)
//   mt:soc:on zset sub -> waktu terakhir terlihat
// ID akun (sub) tidak pernah dikirim ke klien; klien hanya mengenal handle.
const R = require('./_redis');
const store = require('./_store');

const PH = 'mt:soc:h', PU = 'mt:soc:p', ON = 'mt:soc:on', ONLINE_MS = 90000;
const HRX = /^[a-z0-9_]{3,20}$/;
const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const parse = (raw) => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};
const norm = (h) => String(h || '').trim().replace(/^@/, '').toLowerCase();

function baseHandle(me) {
  if (String(me.sub).startsWith('u:')) return String(me.sub).slice(2).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
  let s = String(me.email || me.name || 'user').split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16);
  if (s.length < 3) s = (s + 'user').slice(0, 8);
  return s;
}

// Pastikan akun punya handle dan profil terbaru. Mengembalikan { h, n, g }.
async function ensure(me, rec) {
  const [raw] = await R.run([['HGET', PU, me.sub]]);
  let p = parse(raw);
  const g = typeof me.picture === 'string' && /^https:\/\//.test(me.picture) && me.picture.length < 400 ? me.picture : '';
  const n = clip((rec && rec.dname) || me.name || String(me.email || '').split('@')[0], 40);
  if (!p || !p.h) {
    const root = baseHandle(me);
    let got = '';
    for (let i = 0; i < 6 && !got; i++) {
      const cand = i === 0 ? root : root.slice(0, 16) + Math.floor(1000 + Math.random() * 9000);
      if (!HRX.test(cand)) continue;
      const [ok] = await R.run([['HSETNX', PH, cand, me.sub]]);
      if (ok === 1) got = cand; else {
        const [own] = await R.run([['HGET', PH, cand]]);
        if (own === me.sub) got = cand;
      }
    }
    if (!got) throw new Error('handle gagal dibuat');
    p = { h: got, n, g };
    await R.run([['HSET', PU, me.sub, JSON.stringify(p)]]);
  } else if (p.n !== n || (p.g || '') !== g) {
    p.n = n;
    p.g = g;
    await R.run([['HSET', PU, me.sub, JSON.stringify(p)]]);
  }
  return p;
}

// Akun username/sandi yang belum pernah membuka fitur sosial tetap bisa ditemukan: handle = username (unik di sistem akun).
async function adopt(username) {
  const u = String(username || '').toLowerCase();
  if (!HRX.test(u)) return null;
  const sub = 'u:' + u;
  const [exists] = await R.run([['HGET', PU, sub]]);
  if (parse(exists)) return sub;
  const acc = await store.accGet('users', u);
  if (!acc) return null;
  const [ok] = await R.run([['HSETNX', PH, u, sub]]);
  if (ok !== 1) {
    const [own] = await R.run([['HGET', PH, u]]);
    if (own !== sub) return null;
  }
  await R.run([['HSET', PU, sub, JSON.stringify({ h: u, n: u, g: '' })]]);
  return sub;
}

async function subOf(handle) {
  const h = norm(handle);
  if (!HRX.test(h)) return null;
  const [sub] = await R.run([['HGET', PH, h]]);
  if (sub) return sub;
  return adopt(h);
}

// Profil publik beberapa akun sekaligus: { sub: { h, name, pic, seen, online, banned } }. Akun tanpa handle dilewati.
async function many(subs, now = Date.now()) {
  const list = [...new Set((subs || []).filter(Boolean))].slice(0, 80);
  if (!list.length) return {};
  const r0 = await R.run([['HMGET', PU, ...list], ...list.map((x) => ['ZSCORE', ON, x])]);
  const ps = r0[0], seen = {};
  list.forEach((x, i) => {
    seen[x] = Number(r0[i + 1]) || 0;
  });
  const recs = await store.getUsers(list).catch(() => ({}));
  const out = {};
  list.forEach((sub, i) => {
    const p = parse(ps && ps[i]);
    if (!p || !p.h) return;
    const r = recs[sub] || {}, t = seen[sub] || 0;
    out[sub] = { h: p.h, name: clip(r.dname || p.n || p.h, 40), pic: typeof r.dpic === 'string' && r.dpic ? r.dpic : (p.g || ''), seen: t, online: now - t < ONLINE_MS, banned: !!r.banned };
  });
  return out;
}
async function one(sub, now) {
  return (await many([sub], now))[sub] || null;
}

const touch = (sub, now = Date.now()) => R.run([['ZADD', ON, now, sub]]).catch(() => { });

// Cari menurut username (awalan). Hasil tanpa akun diri sendiri dan akun yang diblokir developer.
async function search(q, meSub, now = Date.now()) {
  const s = norm(q).replace(/[^a-z0-9_]/g, '').slice(0, 20);
  if (s.length < 2) return [];
  const subs = new Set();
  const exact = await subOf(s);
  if (exact) subs.add(exact);
  const scan = async (key, mapFn) => {
    let cur = '0';
    for (let i = 0; i < 8 && subs.size < 12; i++) {
      const [r] = await R.run([['HSCAN', key, cur, 'MATCH', s + '*', 'COUNT', 1000]]);
      cur = String((r && r[0]) || '0');
      const flat = (r && r[1]) || [];
      for (let j = 0; j < flat.length; j += 2) {
        const v = await mapFn(flat[j], flat[j + 1]);
        if (v) subs.add(v);
        if (subs.size >= 12) break;
      }
      if (cur === '0') break;
    }
  };
  await scan(PH, async (h, sub) => sub);
  if (subs.size < 12) await scan('mt:acc:users', async (uname) => adopt(uname));
  subs.delete(meSub);
  const pr = await many([...subs], now);
  return [...subs].map((x) => pr[x]).filter((p) => p && !p.banned).sort((a, b) => (a.h === s ? -1 : b.h === s ? 1 : a.h.localeCompare(b.h))).slice(0, 12);
}

const pub = (p) => (p ? { h: p.h, name: p.name, pic: p.pic, online: p.online, seen: p.seen } : null);
module.exports = { ensure, subOf, many, one, touch, search, adopt, pub, norm, clip, parse, HRX, ONLINE_MS };
