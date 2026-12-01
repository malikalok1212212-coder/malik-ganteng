// Fitur sosial Malik Tools: daily streak, private chat, dan status 24 jam.
// Penyimpanan permanen memakai Upstash Redis; media status memakai Vercel Blob.
const crypto = require('crypto');
const { guard } = require('./_http');
const { getUser, loginRequired, isOwner, roleOf } = require('./_auth');
const store = require('./_store');
const R = require('./_redis');
const rate = require('./_rate');
const credits = require('./_credits');
const clean = require('./_filter').clean;
let blob = null;
try { blob = require('@vercel/blob'); } catch (e) { /* Blob opsional untuk status teks */ }

const DAY = 86400000;
const TZ = 'Asia/Jakarta';
const STREAK_MILESTONES = Object.freeze({ 3: 3, 7: 7, 14: 14, 30: 30, 60: 60, 100: 100 });
const STATUS_TTL = DAY;
const UPLOAD_CLAIM = "local raw=redis.call('GET',KEYS[1]); if not raw then return nil end; local ok,d=pcall(cjson.decode,raw); if not ok or d.sub~=ARGV[1] or d.kind~=ARGV[2] or d.url~=ARGV[3] then return nil end; redis.call('DEL',KEYS[1]); return raw";
const STATUS_PREFIX = 'mt:social:status:';
const STATUS_DATA = STATUS_PREFIX + 'data';
const STATUS_FEED = STATUS_PREFIX + 'feed';
const PRESENCE = 'mt:social:presence';
const HANDLE_INDEX = 'mt:social:handles';
const MAX_STATUS_TEXT = 500;
const MAX_MESSAGE = 1500;
const clip = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);
const obj = (v) => { try { const x = JSON.parse(v); return x && typeof x === 'object' ? x : null; } catch (e) { return null; } };
const fail = (res, code, error) => res.status(code).json({ ok: false, error });
const parseBody = (req) => { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } return b && typeof b === 'object' ? b : {}; };
const shortId = () => Date.now().toString(36) + crypto.randomBytes(7).toString('hex');
const hashSub = (s) => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 32);
const safeHandle = (v) => /^[a-z0-9_]{3,20}$/.test(String(v || ''));
function dayKey(ts = Date.now()) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts));
  const m = Object.fromEntries(p.map((x) => [x.type, x.value]));
  return m.year + '-' + m.month + '-' + m.day;
}
function shiftDay(day, offset) { const d = new Date(day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); }
function activeCount(st, today) {
  if (!st || !st.lastDay) return 0;
  return st.lastDay === today || st.lastDay === shiftDay(today, -1) ? Math.max(0, Math.floor(Number(st.count) || 0)) : 0;
}

async function profileCard(sub) {
  if (!sub) return null;
  const rec = await store.getUser(sub).catch(() => null);
  if (rec && rec.banned) return null;
  let acc = null;
  const localName = String(sub).startsWith('u:') ? String(sub).slice(2) : '';
  if (localName) acc = await store.accGet('users', localName).catch(() => null);
  let handle = localName || (rec && rec.handle) || '';
  if (!handle) {
    const [pair] = await R.run([['HSCAN', HANDLE_INDEX, '0', 'COUNT', '100']]).catch(() => [[]]);
    const flat = pair && pair[1] || [];
    for (let i = 0; i < flat.length; i += 2) if (flat[i + 1] === sub) { handle = flat[i]; break; }
  }
  if (!handle && rec && rec.email) handle = String(rec.email).split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
  const name = clip((rec && (rec.dname || rec.name)) || (acc && acc.username) || handle || 'Pengguna', 40);
  const picture = (rec && typeof rec.dpic === 'string' ? rec.dpic : '') || (rec && typeof rec.picture === 'string' ? rec.picture : '');
  const role = roleOf((rec && rec.email) || (acc && acc.email) || '', rec);
  const [onlineAt] = await R.run([['ZSCORE', PRESENCE, sub]]).catch(() => [null]);
  return { sub, username: handle || '', name, picture, role, online: Number(onlineAt || 0) > Date.now() - 60000 };
}

async function resolveHandle(handle) {
  const h = String(handle || '').trim().replace(/^@/, '').toLowerCase();
  if (!safeHandle(h)) return null;
  const [indexed] = await R.run([['HGET', HANDLE_INDEX, h]]);
  if (indexed) {
    const rec = await store.getUser(indexed).catch(() => null);
    if (rec && !rec.banned) return { sub: indexed, username: h };
  }
  const acc = await store.accGet('users', h).catch(() => null);
  if (acc && acc.username === h) {
    const sub = 'u:' + h, rec = await store.getUser(sub).catch(() => null);
    if (rec && rec.banned) return null;
    return { sub, username: h };
  }
  return null;
}

async function searchUsers(query, me) {
  const q = String(query || '').trim().replace(/^@/, '').toLowerCase();
  if (q.length < 2 || !/^[a-z0-9_]+$/.test(q)) return [];
  if (await rate.limited('socialsearch', me.sub, 30, 60)) throw Object.assign(new Error('Terlalu sering mencari pengguna. Coba lagi sebentar.'), { code: 429 });
  // Pastikan migrasi akun lama sudah selesai sebelum hash akun dipindai.
  await store.accGet('users', q);
  // HSCAN memakai cursor dan batas halaman supaya pencarian tetap ringan pada hash akun besar.
  const scan = async (key) => {
    let cursor = '0', pages = 0, flat = [];
    do {
      const [result] = await R.run([['HSCAN', key, cursor, 'MATCH', '*' + q + '*', 'COUNT', '150']]);
      cursor = String(result && result[0] != null ? result[0] : '0');
      flat = flat.concat(result && result[1] || []); pages++;
    } while (cursor !== '0' && pages < 8 && flat.length < 1200);
    return flat;
  };
  const [af, gf] = await Promise.all([scan('mt:acc:users'), scan(HANDLE_INDEX)]);
  const results = new Map();
  const add = async (handle, sub) => {
    if (!safeHandle(handle) || !String(handle).includes(q) || !sub || sub === me.sub || results.size >= 25) return;
    if (results.has(sub)) return;
    const p = await profileCard(sub);
    if (p) results.set(sub, { username: handle, name: p.name, picture: p.picture, role: p.role, online: p.online });
  };
  for (let i = 0; i < af.length && results.size < 25; i += 2) {
    const username = af[i];
    await add(username, 'u:' + username);
  }
  for (let i = 0; i < gf.length && results.size < 25; i += 2) await add(gf[i], gf[i + 1]);
  return [...results.values()].sort((x, y) => Number(y.online) - Number(x.online) || x.username.localeCompare(y.username)).slice(0, 20);
}

function convId(a, b) {
  const pair = [String(a), String(b)].sort();
  const secret = process.env.SESSION_SECRET || 'malik-tools-social';
  return crypto.createHmac('sha256', secret).update('dm:' + pair.join('|')).digest('hex').slice(0, 40);
}
const convKey = (id, part) => 'mt:dm:c:' + id + ':' + part;
const inboxKey = (sub) => 'mt:dm:u:' + hashSub(sub);
const hiddenKey = (sub) => 'mt:dm:hidden:' + hashSub(sub);
function parseMeta(raw) { const m = obj(raw); return m && Array.isArray(m.users) && m.users.length === 2 ? m : null; }
const publicCard = (p) => p ? { username: p.username, name: p.name, picture: p.picture, role: p.role, online: p.online } : null;
function isParticipant(meta, sub) { return !!meta && meta.users.includes(sub); }
async function touchPresence(sub) {
  const now = Date.now();
  await R.run([['ZADD', PRESENCE, now, sub], ['ZREMRANGEBYSCORE', PRESENCE, 0, now - 60000], ['EXPIRE', PRESENCE, 120]]);
}

async function getThreads(me) {
  const idx = inboxKey(me.sub), now = Date.now();
  await R.run([['ZREMRANGEBYSCORE', PRESENCE, 0, now - 60000], ['EXPIRE', idx, 60 * 60 * 24 * 90]]);
  const [all] = await R.run([['ZRANGE', idx, 0, -1]]);
  const ids = (all || []).slice(-80).reverse();
  const out = [];
  for (const id of ids) {
    const [raw, unread, hidden] = await R.run([
      ['GET', convKey(id, 'meta')], ['HGET', convKey(id, 'unread'), me.sub], ['ZSCORE', hiddenKey(me.sub), id]
    ]);
    if (hidden != null) continue;
    const meta = parseMeta(raw);
    if (!isParticipant(meta, me.sub)) continue;
    const peer = meta.users.find((x) => x !== me.sub);
    if (meta.lastSender && meta.lastSender !== me.sub) { meta.deliveredAt = meta.deliveredAt || {}; if (!meta.deliveredAt[me.sub] || Number(meta.deliveredAt[me.sub]) < Number(meta.lastAt || 0)) { meta.deliveredAt[me.sub] = now; await R.run([['SET', convKey(id, 'meta'), JSON.stringify(meta)]]); } }
    const card = await profileCard(peer);
    if (!card) continue;
    out.push({ id, user: { username: card.username, name: card.name, picture: card.picture, role: card.role, online: card.online }, lastText: clip(meta.lastText || '', 100), lastAt: Number(meta.lastAt) || 0, unread: Math.max(0, Number(unread) || 0) });
  }
  return out;
}

async function getMessages(me, peer) {
  const id = convId(me.sub, peer.sub), [raw] = await R.run([['GET', convKey(id, 'meta')]]);
  const meta = parseMeta(raw);
  if (!meta) return { id, messages: [], peer: publicCard(await profileCard(peer.sub)), more: false };
  if (!isParticipant(meta, me.sub)) throw Object.assign(new Error('Akses percakapan ditolak.'), { code: 403 });
  const now = Date.now();
  meta.deliveredAt = meta.deliveredAt || {}; meta.readAt = meta.readAt || {};
  meta.deliveredAt[me.sub] = now; meta.readAt[me.sub] = now;
  await R.run([['SET', convKey(id, 'meta'), JSON.stringify(meta)], ['HSET', convKey(id, 'unread'), me.sub, '0']]);
  const [allIds] = await R.run([['ZRANGE', convKey(id, 'messages'), 0, -1]]);
  const ids = allIds || [], selected = ids.slice(-80), [raws] = selected.length ? await R.run([['HMGET', convKey(id, 'data'), ...selected]]) : [[]];
  const messages = [];
  for (let i = 0; i < selected.length; i++) {
    const m = obj(raws && raws[i]); if (!m) continue;
    let delivery = '';
    if (m.from === me.sub) delivery = Number(meta.readAt[peer.sub] || 0) >= m.ts ? 'read' : Number(meta.deliveredAt[peer.sub] || 0) >= m.ts ? 'delivered' : 'sent';
    messages.push({ id: m.id, text: m.text, ts: m.ts, mine: m.from === me.sub, delivery });
  }
  return { id, messages, peer: publicCard(await profileCard(peer.sub)), more: ids.length > 80 };
}

async function sendMessage(me, body) {
  const handle = clip(body.to, 20).replace(/^@/, '').toLowerCase(), peer = await resolveHandle(handle);
  if (!peer) throw Object.assign(new Error('Username tidak ditemukan.'), { code: 404 });
  if (peer.sub === me.sub) throw Object.assign(new Error('Kamu tidak bisa mengirim pesan ke akun sendiri.'), { code: 400 });
  const text = clean(clip(body.text, MAX_MESSAGE));
  if (!text) throw Object.assign(new Error('Pesan tidak boleh kosong.'), { code: 400 });
  if (await rate.cooling('dm', me.sub, 900) || await rate.limited('dmmsg', me.sub, 40, 60)) throw Object.assign(new Error('Terlalu cepat mengirim pesan. Coba lagi sebentar.'), { code: 429 });
  const id = convId(me.sub, peer.sub), keyMeta = convKey(id, 'meta');
  const [existing] = await R.run([['GET', keyMeta]]);
  const users = [me.sub, peer.sub].sort();
  const meta = parseMeta(existing) || { users, createdAt: Date.now(), lastAt: 0, lastText: '', deliveredAt: {}, readAt: {} };
  if (!isParticipant(meta, me.sub) || !isParticipant(meta, peer.sub)) throw Object.assign(new Error('Percakapan tidak valid.'), { code: 403 });
  const ts = Date.now(), msgId = shortId(), msg = { id: msgId, from: me.sub, to: peer.sub, text, ts };
  meta.lastAt = ts; meta.lastText = text; meta.lastSender = me.sub;
  meta.deliveredAt = meta.deliveredAt || {}; meta.readAt = meta.readAt || {};
  await R.run([
    ['HSET', convKey(id, 'data'), msgId, JSON.stringify(msg)],
    ['ZADD', convKey(id, 'messages'), ts, msgId],
    ['SET', keyMeta, JSON.stringify(meta)],
    ['ZADD', inboxKey(me.sub), ts, id], ['ZADD', inboxKey(peer.sub), ts, id],
    ['HINCRBY', convKey(id, 'unread'), peer.sub, 1], ['ZREM', hiddenKey(me.sub), id], ['ZREM', hiddenKey(peer.sub), id]
  ]);
  const mine = await profileCard(me.sub);
  return { id, message: { id: msgId, text, ts, mine: true, delivery: 'sent' }, peer: publicCard(await profileCard(peer.sub)), sender: publicCard(mine) };
}

async function removeExpiredStatuses() {
  const cutoff = Date.now() - STATUS_TTL;
  const [ids] = await R.run([['ZRANGEBYSCORE', STATUS_FEED, '-inf', cutoff]]);
  if (!ids || !ids.length) return 0;
  const [raws] = await R.run([['HMGET', STATUS_DATA, ...ids]]);
  const urls = [];
  for (let i = 0; i < ids.length; i++) {
    const s = obj(raws && raws[i]);
    if (s && s.media) urls.push(s.media);
    if (s && s.author) await R.run([['ZREM', STATUS_PREFIX + 'user:' + hashSub(s.author), ids[i]]]);
    await R.run([['DEL', STATUS_PREFIX + 'views:' + ids[i]], ['HDEL', STATUS_DATA, ids[i]], ['ZREM', STATUS_FEED, ids[i]]]);
  }
  if (urls.length && blob && process.env.BLOB_READ_WRITE_TOKEN) await blob.del(urls).catch(() => {});
  return ids.length;
}
async function listStatuses(me) {
  await removeExpiredStatuses();
  const [all] = await R.run([['ZRANGE', STATUS_FEED, 0, -1]]);
  const ids = (all || []).slice(-150).reverse();
  if (!ids.length) return [];
  const [raws] = await R.run([['HMGET', STATUS_DATA, ...ids]]);
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    const s = obj(raws && raws[i]); if (!s || s.expiresAt <= Date.now()) continue;
    const author = await profileCard(s.author); if (!author) continue;
    const [seen, count] = await R.run([['ZSCORE', STATUS_PREFIX + 'seen:' + hashSub(me.sub), ids[i]], ['ZCARD', STATUS_PREFIX + 'views:' + ids[i]]]);
    let viewers = [];
    if (s.author === me.sub) {
      const [viewerSubs] = await R.run([['ZRANGE', STATUS_PREFIX + 'views:' + ids[i], 0, -1]]);
      for (const sub of (viewerSubs || []).slice(0, 25)) { const p = await profileCard(sub); if (p) viewers.push({ username: p.username, name: p.name, picture: p.picture, viewedAt: Number(await R.run([['ZSCORE', STATUS_PREFIX + 'views:' + ids[i], sub]]).then((x) => x[0])) || 0 }); }
    }
    out.push({ id: s.id, author: { username: author.username, name: author.name, picture: author.picture, role: author.role }, text: s.text || '', media: s.media ? '/api/social-media?id=' + encodeURIComponent(s.id) : '', kind: s.kind || '', createdAt: s.createdAt, expiresAt: s.expiresAt, viewed: seen != null || s.author === me.sub, viewerCount: Number(count) || 0, viewers });
  }
  return out;
}

async function createStatus(me, body) {
  const text = clean(clip(body.text, MAX_STATUS_TEXT));
  const media = typeof body.media === 'string' ? body.media.trim() : '';
  const kind = body.kind === 'video' ? 'video' : body.kind === 'image' ? 'image' : '';
  if (!text && !media) throw Object.assign(new Error('Isi teks atau pilih foto/video.'), { code: 400 });
  if (media) {
    let u; try { u = new URL(media); } catch (e) { throw Object.assign(new Error('Alamat media tidak valid.'), { code: 415 }); }
    if (u.protocol !== 'https:' || !/\.blob\.vercel-storage\.com$/i.test(u.hostname) || !u.pathname.includes('/status/')) throw Object.assign(new Error('Media status harus berasal dari unggahan Malik Tools.'), { code: 415 });
    if (!['image', 'video'].includes(kind)) throw Object.assign(new Error('Jenis media tidak valid.'), { code: 415 });
  }
  if (await rate.cooling('status-create', me.sub, 3000) || await rate.limited('status-create-hour', me.sub, 10, 3600)) throw Object.assign(new Error('Terlalu sering membuat status. Coba lagi nanti.'), { code: 429 });
  await removeExpiredStatuses();
  const byUser = STATUS_PREFIX + 'user:' + hashSub(me.sub), [n] = await R.run([['ZCARD', byUser]]);
  if (Number(n) >= 5) throw Object.assign(new Error('Maksimal 5 status aktif. Hapus status lama atau tunggu kedaluwarsa.'), { code: 429 });
  if (media) {
    const uploadKey = 'mt:social:upload:' + crypto.createHash('sha256').update(media).digest('hex');
    const [claim] = await R.run([['EVAL', UPLOAD_CLAIM, 1, uploadKey, me.sub, kind, media]]);
    if (!claim) throw Object.assign(new Error('Unggahan tidak ditemukan, sudah dipakai, atau bukan milik akunmu.'), { code: 403 });
  }
  const now = Date.now(), id = shortId(), rec = { id, author: me.sub, text, media, kind, createdAt: now, expiresAt: now + STATUS_TTL };
  await R.run([['HSET', STATUS_DATA, id, JSON.stringify(rec)], ['ZADD', STATUS_FEED, now, id], ['ZADD', byUser, now, id], ['EXPIRE', byUser, 60 * 60 * 24 * 3]]);
  return rec;
}

async function deleteStatus(me, id) {
  const [raw] = await R.run([['HGET', STATUS_DATA, String(id || '')]]);
  const s = obj(raw);
  if (!s) throw Object.assign(new Error('Status sudah tidak tersedia.'), { code: 404 });
  if (s.author !== me.sub) throw Object.assign(new Error('Kamu hanya bisa menghapus status milik sendiri.'), { code: 403 });
  await R.run([['HDEL', STATUS_DATA, s.id], ['ZREM', STATUS_FEED, s.id], ['ZREM', STATUS_PREFIX + 'user:' + hashSub(me.sub), s.id], ['DEL', STATUS_PREFIX + 'views:' + s.id]]);
  if (s.media && blob && process.env.BLOB_READ_WRITE_TOKEN) await blob.del(s.media).catch(() => {});
  return true;
}

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') return fail(res, 405, 'Metode tidak diizinkan.');
  const me = getUser(req);
  if (loginRequired() && !me) return fail(res, 401, 'Masuk dulu untuk memakai fitur komunitas.');
  if (!me) return fail(res, 401, 'Fitur ini hanya untuk pengguna terdaftar.');
  if (!store.ready()) return fail(res, 503, 'Fitur komunitas membutuhkan koneksi Upstash Redis.');
  try {
    const rec = await store.getUser(me.sub);
    if (rec && rec.banned && !isOwner(me.email)) return fail(res, 403, 'Akun kamu diblokir oleh developer.');
    if (await rate.limited('social-api', me.sub, 120, 60)) return fail(res, 429, 'Terlalu banyak aktivitas komunitas. Coba lagi sebentar.');
    await touchPresence(me.sub);
    const action = String((req.query && req.query.action) || (req.method === 'POST' ? parseBody(req).op : '') || '');
    if (req.method === 'GET') {
      if (action === 'streak') {
        const today = dayKey(), st = rec && rec.streak || {}, count = activeCount(st, today);
        return res.status(200).json({ ok: true, today, streak: count, best: Math.max(0, Number(st.best) || 0), todayDone: st.lastDay === today, activity: Array.isArray(st.activity) ? st.activity.slice(-90) : [], rewards: Array.isArray(st.rewards) ? st.rewards.slice(-30).reverse() : [], milestones: STREAK_MILESTONES, credit: credits.info(rec, roleOf(me.email, rec)) });
      }
      if (action === 'search') return res.status(200).json({ ok: true, users: await searchUsers(req.query && req.query.q, me) });
      if (action === 'threads') return res.status(200).json({ ok: true, threads: await getThreads(me) });
      if (action === 'messages') {
        const peer = await resolveHandle(req.query && req.query.with);
        if (!peer || peer.sub === me.sub) return fail(res, 404, 'Pengguna tidak ditemukan.');
        return res.status(200).json({ ok: true, ...(await getMessages(me, peer)) });
      }
      if (action === 'statuses') return res.status(200).json({ ok: true, statuses: await listStatuses(me) });
      if (action === 'health') return res.status(200).json({ ok: true, realtime: 'redis-polling', at: Date.now() });
      return fail(res, 400, 'Aksi tidak dikenal.');
    }
    const body = parseBody(req);
    if (action === 'checkin') {
      const today = dayKey(); let result = null, duplicate = false, reward = { base: 0, bonus: 0, total: 0 };
      const saved = await store.mutateUser(me.sub, (u) => {
        u = u || { firstSeen: Date.now(), logins: 0, email: me.email, name: me.name };
        if (u.banned && !isOwner(me.email)) return null;
        const st = u.streak && typeof u.streak === 'object' ? u.streak : {};
        if (st.lastDay === today) { duplicate = true; reward = { base: 0, bonus: 0, total: 0 }; result = u; return null; }
        const count = st.lastDay === shiftDay(today, -1) ? Math.max(0, Number(st.count) || 0) + 1 : 1;
        const bonus = STREAK_MILESTONES[count] || 0, base = isOwner(me.email) ? 0 : 1;
        reward = { base, bonus: isOwner(me.email) ? 0 : bonus, total: base + (isOwner(me.email) ? 0 : bonus) };
        if (reward.total > 0) credits.add(u, reward.total);
        const activity = Array.isArray(st.activity) ? st.activity.filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)) : [];
        if (!activity.includes(today)) activity.push(today);
        const rewards = Array.isArray(st.rewards) ? st.rewards : [];
        if (reward.total > 0) rewards.push({ date: today, streak: count, base, bonus: reward.bonus, total: reward.total });
        u.streak = { lastDay: today, count, best: Math.max(Number(st.best) || 0, count), activity: activity.slice(-90), rewards: rewards.slice(-60) };
        result = u;
        return u;
      });
      const current = saved || result || rec;
      if (!current) return fail(res, 403, 'Akun tidak dapat diperbarui.');
      const st = current.streak || {};
      return res.status(200).json({ ok: true, duplicate, today, streak: activeCount(st, today), best: Number(st.best) || 0, todayDone: st.lastDay === today, activity: st.activity || [], rewards: (st.rewards || []).slice(-30).reverse(), reward, credit: credits.info(current, roleOf(me.email, current)), message: duplicate ? 'Streak hari ini sudah tercatat.' : reward.total ? 'Streak berhasil dicatat. Hadiah masuk ke saldo koin!' : 'Streak berhasil dicatat.' });
    }
    if (action === 'send') {
      const sent = await sendMessage(me, body);
      return res.status(200).json({ ok: true, ...sent });
    }
    if (action === 'delete-message') {
      const peer = await resolveHandle(body.with); if (!peer) return fail(res, 404, 'Percakapan tidak ditemukan.');
      const id = convId(me.sub, peer.sub), [raw] = await R.run([['GET', convKey(id, 'meta')]]), meta = parseMeta(raw);
      if (!isParticipant(meta, me.sub)) return fail(res, 404, 'Percakapan tidak ditemukan.');
      const [mr] = await R.run([['HGET', convKey(id, 'data'), String(body.id || '')]]), msg = obj(mr);
      if (!msg) return fail(res, 404, 'Pesan tidak ditemukan.');
      if (msg.from !== me.sub) return fail(res, 403, 'Kamu hanya bisa menghapus pesan yang kamu kirim.');
      await R.run([['HDEL', convKey(id, 'data'), msg.id], ['ZREM', convKey(id, 'messages'), msg.id]]);
      if (meta.lastSender === me.sub && Number(meta.lastAt) === Number(msg.ts)) { meta.lastText = 'Pesan dihapus'; await R.run([['SET', convKey(id, 'meta'), JSON.stringify(meta)]]); }
      return res.status(200).json({ ok: true });
    }
    if (action === 'delete-thread') {
      const peer = await resolveHandle(body.with); if (!peer) return fail(res, 404, 'Percakapan tidak ditemukan.');
      const id = convId(me.sub, peer.sub), [raw] = await R.run([['GET', convKey(id, 'meta')]]), meta = parseMeta(raw);
      if (!isParticipant(meta, me.sub)) return fail(res, 404, 'Percakapan tidak ditemukan.');
      await R.run([['ZREM', inboxKey(me.sub), id], ['ZADD', hiddenKey(me.sub), Date.now(), id], ['HSET', convKey(id, 'unread'), me.sub, '0']]);
      return res.status(200).json({ ok: true });
    }
    if (action === 'status-create') {
      const s = await createStatus(me, body);
      return res.status(200).json({ ok: true, status: { id: s.id, createdAt: s.createdAt, expiresAt: s.expiresAt } });
    }
    if (action === 'status-view') {
      const id = String(body.id || ''), [raw] = await R.run([['HGET', STATUS_DATA, id]]), s = obj(raw);
      if (!s || s.expiresAt <= Date.now()) return fail(res, 404, 'Status sudah kedaluwarsa.');
      if (s.author === me.sub) return res.status(200).json({ ok: true, own: true });
      await R.run([['ZADD', STATUS_PREFIX + 'views:' + id, Date.now(), me.sub], ['EXPIRE', STATUS_PREFIX + 'views:' + id, 60 * 60 * 24 * 2], ['ZADD', STATUS_PREFIX + 'seen:' + hashSub(me.sub), Date.now(), id], ['EXPIRE', STATUS_PREFIX + 'seen:' + hashSub(me.sub), 60 * 60 * 24 * 35]]);
      const [count] = await R.run([['ZCARD', STATUS_PREFIX + 'views:' + id]]);
      return res.status(200).json({ ok: true, viewerCount: Number(count) || 0 });
    }
    if (action === 'status-delete') {
      await deleteStatus(me, body.id);
      return res.status(200).json({ ok: true });
    }
    return fail(res, 400, 'Aksi tidak dikenal.');
  } catch (e) {
    if (e && e.code) return fail(res, e.code, e.message);
    console.error('[social]', e && e.message);
    try { require('./_err').report('social', e); } catch (x) { /* logging opsional */ }
    return fail(res, 500, 'Fitur komunitas sedang bermasalah. Coba lagi sebentar.');
  }
};
