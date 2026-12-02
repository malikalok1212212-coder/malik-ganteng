const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.BLOB_READ_WRITE_TOKEN = 'tok';
const putCalls = [], delCalls = [];
const stub = {
  put: async (name, buf, o) => { putCalls.push({ name, len: buf.length, o }); return { url: 'https://abc.public.blob.vercel-storage.com/' + name.replace('.', '-x.') }; },
  del: async (u) => { delCalls.push(...[].concat(u)); },
  head: async (u) => { if (headInfo[u]) return headInfo[u]; const e = new Error('does not exist'); e.name = 'BlobNotFoundError'; throw e; } // impor data lama: tidak ada
};
const headInfo = {}, bodies = {}, tokenCalls = [];
const clientStub = { handleUpload: async (o) => { tokenCalls.push(o); const opt = await o.onBeforeGenerateToken(o.body.payload.pathname); tokenCalls[tokenCalls.length - 1].opt = opt; return { type: 'blob.generate-client-token', clientToken: 'vercel_blob_client_x' }; } };
const realFetch = global.fetch; global.fetch = async (u, o) => (bodies[u] ? { arrayBuffer: async () => bodies[u] } : realFetch(u, o));
const Module = require('module'), origLoad = Module._load; // @vercel/blob tidak dipasang di lingkungan tes: ganti dengan stub
Module._load = function (req, ...rest) { return req === '@vercel/blob' ? stub : req === '@vercel/blob/client' ? clientStub : origLoad.call(this, req, ...rest); };
const chat = require('../api/chat'), streak = require('../api/_streak'), store = require('../api/_store'), { sign } = require('../api/_auth');

const cookieFor = (sub, name, email) => { const now = Math.floor(Date.now() / 1000); return 'mt_session=' + encodeURIComponent(sign({ sub, email: email || sub.replace(/\W/g, '') + '@contoh.id', name, iat: now, exp: now + 3600 })); };
const A = () => cookieFor('u:andi', 'andi'), B = () => cookieFor('u:budi', 'budi'), C = () => cookieFor('u:cici', 'cici');
const get = (cookie, a, query = {}) => call(chat, { method: 'GET', query: { s: '1', a, ...query }, cookie });
const post = (cookie, a, body = {}, query = {}) => call(chat, { method: 'POST', query: { s: '1', a, ...query }, body, cookie });
const raw = async (cookie, buf, headers = {}) => { // badan mentah seperti upload.js
  const out = { status: 200, body: null };
  const req = { method: 'POST', query: { s: '1', a: 'smedia' }, headers: { host: 'maliktools.test', origin: 'https://maliktools.test', 'x-real-ip': '9.9.9.9', cookie, 'content-length': String(buf.length), ...headers }, socket: {}, async *[Symbol.asyncIterator]() { yield buf; } };
  const res = { setHeader() {}, status(c) { out.status = c; return res; }, json(b) { out.body = b; return res; } };
  await chat(req, res); return out;
};
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(64, 2)]);

test.beforeEach(async () => { tokenCalls.length = 0; for (const k of Object.keys(headInfo)) delete headInfo[k]; for (const k of Object.keys(bodies)) delete bodies[k]; fake.reset(); putCalls.length = 0; delCalls.length = 0; for (const [c, n] of [[A(), 'andi'], [B(), 'budi'], [C(), 'cici']]) await get(c, 'init'); });

/* ---------------- Streak ---------------- */
test('klaim streak pertama: koin masuk, dan klaim kedua di hari sama ditolak (tanpa koin ganda)', async () => {
  const r1 = await post(A(), 'claim');
  assert.equal(r1.body.claimed, true); assert.equal(r1.body.reward.coins, 1); assert.equal(r1.body.coins, 1); assert.equal(r1.body.status.streak, 1);
  const r2 = await post(A(), 'claim');
  assert.equal(r2.body.claimed, false); assert.equal(r2.body.already, true); assert.equal(r2.body.coins, 1);
  const st = await get(A(), 'streak'); assert.equal(st.body.streak, 1); assert.equal(st.body.claimedToday, true); assert.equal(st.body.canClaim, false);
  assert.equal(st.body.history.length, 1);
});

test('klaim paralel (refresh / manipulasi request) hanya menghasilkan satu reward', async () => {
  const rs = await Promise.all(Array.from({ length: 6 }, () => post(A(), 'claim')));
  assert.equal(rs.filter((r) => r.body.claimed).length, 1);
  const u = await store.getUser('u:andi'); assert.equal(u.coin, 1);
});

test('streak naik tiap hari, reward bertingkat + milestone, dan reset ke 0 bila bolos sehari', async () => {
  const me = { sub: 'u:andi', email: 'andi@contoh.id', name: 'andi' }, day = 86400e3, t0 = Date.UTC(2026, 10, 1, 5);
  let total = 0; const got = [];
  for (let i = 0; i < 7; i++) { const r = await streak.claim(me, t0 + i * day); assert.equal(r.ok, true); got.push(r.reward.coins); total += r.reward.coins; }
  assert.deepEqual(got, [1, 1, 3, 1, 1, 1, 7]); // hari ke-3 bonus +2, hari ke-7 dasar 2 + bonus 5
  assert.equal((await store.getUser('u:andi')).coin, total);
  const ok7 = await streak.status('u:andi', t0 + 7 * day - 3600e3); assert.equal(ok7.streak, 7);
  const alive = await streak.status('u:andi', t0 + 7 * day); assert.equal(alive.streak, 7); assert.equal(alive.canClaim, true); // kemarin sudah klaim: masih hidup
  const dead = await streak.status('u:andi', t0 + 8 * day); assert.equal(dead.streak, 0); // satu hari terlewat
  const again = await streak.claim(me, t0 + 8 * day); assert.equal(again.status === undefined, true); assert.equal(again.streak, 1); assert.equal(again.reward.day, 1);
});

test('hari streak dihitung menurut WIB', async () => {
  const me = { sub: 'u:andi', email: 'andi@contoh.id', name: 'andi' };
  const a = Date.UTC(2026, 10, 1, 16, 59), b = Date.UTC(2026, 10, 1, 17, 1); // 23:59 WIB dan 00:01 WIB hari berikutnya
  assert.equal((await streak.claim(me, a)).ok, true);
  const r = await streak.claim(me, b); assert.equal(r.ok, true); assert.equal(r.streak, 2);
});

test('kalender menandai hari yang diklaim', async () => {
  const r = await post(A(), 'claim'); const cal = (await get(A(), 'streak')).body.calendar;
  assert.ok(cal.claimed.length === 1 && cal.length >= 28);
});

test('streak butuh login', async () => { assert.equal((await call(chat, { method: 'GET', query: { s: '1', a: 'streak' } })).status, 401); });

/* ---------------- Private Chat ---------------- */
test('cari pengguna menurut username dan tidak menampilkan diri sendiri', async () => {
  const r = await get(A(), 'search', { q: 'bu' }); assert.deepEqual(r.body.users.map((u) => u.h), ['budi']);
  assert.equal((await get(A(), 'search', { q: 'an' })).body.users.length, 0);
});

test('kirim, terima, tanda terkirim/dibaca, dan belum dibaca', async () => {
  const s = await post(A(), 'send', { h: 'budi', t: 'Halo Budi 😀' }); assert.equal(s.body.ok, true);
  const bad = await get(B(), 'badge'); assert.equal(bad.body.dm, 1);
  const list = await get(B(), 'convs'); assert.equal(list.body.convs[0].h, 'andi'); assert.equal(list.body.convs[0].unread, 1); assert.equal(list.body.convs[0].last.t, 'Halo Budi 😀');
  let t = await get(A(), 'thread', { h: 'budi', read: '1' }); assert.equal(t.body.messages[0].st, 2); // sudah sampai (Budi memuat daftar), belum dibaca
  const tb = await get(B(), 'thread', { h: 'andi', read: '1' }); assert.equal(tb.body.messages[0].mine, false); assert.equal(tb.body.messages[0].t, 'Halo Budi 😀');
  assert.equal((await get(B(), 'badge')).body.dm, 0);
  t = await get(A(), 'thread', { h: 'budi', read: '1' }); assert.equal(t.body.messages[0].st, 3);
});

test('polling dengan versi yang sama mengembalikan balasan kecil', async () => {
  await post(A(), 'send', { h: 'budi', t: 'a' });
  const t1 = await get(A(), 'thread', { h: 'budi' }); const again = await get(A(), 'thread', { h: 'budi', v: t1.body.v });
  assert.equal(again.body.same, true); assert.equal(again.body.messages, undefined);
});

test('pengguna ketiga tidak bisa membaca percakapan orang lain', async () => {
  await post(A(), 'send', { h: 'budi', t: 'rahasia' });
  const spy = await get(C(), 'thread', { h: 'budi', read: '1' }); assert.deepEqual(spy.body.messages, []);
  const spy2 = await get(C(), 'thread', { h: 'andi' }); assert.deepEqual(spy2.body.messages, []);
  assert.equal((await get(C(), 'convs')).body.convs.length, 0);
  assert.equal(JSON.stringify(spy.body).includes('rahasia'), false);
  assert.equal((await post(C(), 'del', { h: 'budi', id: 'x' })).status, 404);
});

test('ID akun tidak bocor ke klien', async () => {
  await post(A(), 'send', { h: 'budi', t: 'hai' });
  const out = JSON.stringify([(await get(B(), 'convs')).body, (await get(B(), 'thread', { h: 'andi' })).body, (await get(B(), 'search', { q: 'an' })).body]);
  assert.equal(out.includes('u:andi'), false); assert.equal(out.includes('u:budi'), false);
});

test('validasi pesan: kosong, terlalu panjang dipotong, ke diri sendiri, ke pengguna yang tidak ada', async () => {
  assert.equal((await post(A(), 'send', { h: 'budi', t: '   ' })).status, 400);
  assert.equal((await post(A(), 'send', { h: 'andi', t: 'x' })).status, 400);
  assert.equal((await post(A(), 'send', { h: 'tidakada', t: 'x' })).status, 404);
  await post(A(), 'send', { h: 'budi', t: 'x'.repeat(5000) });
  const t = await get(A(), 'thread', { h: 'budi' }); assert.equal(t.body.messages[0].t.length, 1000);
});

test('anti spam: jeda antar pesan', async () => {
  assert.equal((await post(A(), 'send', { h: 'budi', t: '1' })).status, 200);
  assert.equal((await post(A(), 'send', { h: 'budi', t: '2' })).status, 429);
});

test('hapus pesan: hanya milik sendiri; pesan lawan tidak bisa dihapus', async () => {
  const s = await post(A(), 'send', { h: 'budi', t: 'salah kirim' });
  assert.equal((await post(B(), 'del', { h: 'andi', id: s.body.id })).status, 403);
  assert.equal((await post(A(), 'del', { h: 'budi', id: s.body.id })).status, 200);
  const t = await get(B(), 'thread', { h: 'andi' }); assert.equal(t.body.messages[0].del, true); assert.equal(t.body.messages[0].t, '');
});

test('hapus percakapan hanya menghapus tampilan sendiri, lalu pesan baru memunculkannya lagi', async () => {
  await post(A(), 'send', { h: 'budi', t: 'satu' });
  assert.equal((await post(B(), 'clear', { h: 'andi' })).status, 200);
  assert.equal((await get(B(), 'convs')).body.convs.length, 0);
  assert.equal((await get(A(), 'convs')).body.convs.length, 1); // milik Andi tetap ada
  assert.deepEqual((await get(B(), 'thread', { h: 'andi' })).body.messages, []);
  await new Promise((r) => setTimeout(r, 5)); fake.exec(['DEL', 'mt:cd:dm:u:andi']);
  await post(A(), 'send', { h: 'budi', t: 'dua' });
  const l = await get(B(), 'convs'); assert.equal(l.body.convs.length, 1); assert.equal(l.body.convs[0].last.t, 'dua');
  assert.deepEqual((await get(B(), 'thread', { h: 'andi' })).body.messages.map((m) => m.t), ['dua']);
});

/* ---------------- Status ---------------- */
test('status teks terlihat oleh semua pengguna login, viewers hanya untuk pemilik', async () => {
  const p = await post(A(), 'spost', { t: 'Halo dunia', bg: 3 }); assert.equal(p.body.ok, true);
  const f = await get(B(), 'sfeed'); assert.equal(f.body.users.length, 1); assert.equal(f.body.users[0].h, 'andi'); assert.equal(f.body.users[0].items[0].t, 'Halo dunia'); assert.equal(f.body.users[0].unseen, 1);
  assert.equal((await post(B(), 'sview', { id: p.body.item.id })).status, 200);
  const f2 = await get(B(), 'sfeed'); assert.equal(f2.body.users[0].unseen, 0); assert.equal(f2.body.users[0].items[0].seen, true);
  const mine = await get(A(), 'sfeed'); assert.equal(mine.body.mine[0].views, 1);
  const vw = await get(A(), 'sviewers', { id: p.body.item.id }); assert.equal(vw.body.viewers[0].h, 'budi'); assert.equal(vw.body.total, 1);
  assert.equal((await get(B(), 'sviewers', { id: p.body.item.id })).status, 403);
  assert.equal((await get(C(), 'sviewers', { id: p.body.item.id })).status, 403);
});

test('pemilik tidak tercatat sebagai viewer statusnya sendiri', async () => {
  const p = await post(A(), 'spost', { t: 'x' }); await post(A(), 'sview', { id: p.body.item.id });
  assert.equal((await get(A(), 'sviewers', { id: p.body.item.id })).body.total, 0);
});

test('status kedaluwarsa setelah 24 jam dan hilang dari feed', async () => {
  const p = await post(A(), 'spost', { t: 'lama' });
  const raw0 = JSON.parse(fake.exec(['HGET', 'mt:st:d', p.body.item.id]));
  const old = Date.now() - 25 * 3600e3; raw0.ts = old;
  fake.exec(['HSET', 'mt:st:d', p.body.item.id, JSON.stringify(raw0)]); fake.exec(['ZADD', 'mt:st:u:u:andi', old, p.body.item.id]); fake.exec(['ZADD', 'mt:st:feed', old, 'u:andi']);
  assert.equal((await get(B(), 'sfeed')).body.users.length, 0);
  assert.equal((await post(B(), 'sview', { id: p.body.item.id })).status, 404);
});

test('hapus status: hanya pemilik, data hilang dari feed', async () => {
  const p = await post(A(), 'spost', { t: 'hapus aku' });
  assert.equal((await post(B(), 'sdel', { id: p.body.item.id })).status, 403);
  assert.equal((await post(A(), 'sdel', { id: p.body.item.id })).status, 200);
  assert.equal((await get(B(), 'sfeed')).body.users.length, 0);
});

test('unggah foto/video valid berhasil; format berbahaya, tipe palsu, dan file besar ditolak', async () => {
  const ok = await raw(A(), JPG, { 'x-caption': encodeURIComponent('Pantai') }); assert.equal(ok.status, 200); assert.equal(ok.body.item.k, 'i'); assert.equal(ok.body.item.cap, 'Pantai');
  assert.match(ok.body.item.u, /^https:\/\/.*blob\.vercel-storage\.com\/status\//); assert.equal(putCalls[0].o.contentType, 'image/jpeg');
  fake.exec(['DEL', 'mt:cd:stp:u:andi']);
  const vid = await raw(A(), MP4); assert.equal(vid.status, 200); assert.equal(vid.body.item.k, 'v');
  fake.exec(['DEL', 'mt:cd:stp:u:andi']);
  assert.equal((await raw(A(), Buffer.from('<html><script>alert(1)</script></html>'.padEnd(64, ' ')), { 'content-type': 'image/jpeg' })).status, 415);
  assert.equal((await raw(A(), Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>'.padEnd(64, ' ')))).status, 415);
  assert.equal((await raw(A(), Buffer.concat([Buffer.from('GIF89a'), Buffer.alloc(64)]))).status, 415);
  assert.equal((await raw(A(), Buffer.concat([JPG, Buffer.alloc(3 * 1024 * 1024)]))).status, 413); // foto > 2,5 MB
  assert.equal((await raw(A(), Buffer.concat([MP4, Buffer.alloc(4.3 * 1024 * 1024)]))).status, 413); // video > 4 MB
  assert.equal(putCalls.length, 2);
});

test('batas posting: jeda antar status dan teks kosong', async () => {
  assert.equal((await post(A(), 'spost', { t: '   ' })).status, 400);
  assert.equal((await post(A(), 'spost', { t: 'satu' })).status, 200);
  assert.equal((await post(A(), 'spost', { t: 'dua' })).status, 429);
});

test('lencana: status baru dari orang lain dihitung, milik sendiri tidak', async () => {
  await post(A(), 'spost', { t: 'x' });
  assert.equal((await get(B(), 'badge')).body.st, 1); assert.equal((await get(A(), 'badge')).body.st, 0);
  assert.equal((await get(B(), 'badge', { since: Date.now() + 1000 })).body.st, 0);
});

test('lencana streak: siap klaim lalu tidak', async () => {
  assert.equal((await get(A(), 'badge')).body.sk.can, true);
  await post(A(), 'claim'); const b = await get(A(), 'badge'); assert.equal(b.body.sk.can, false); assert.equal(b.body.sk.n, 1);
});

test('akun diblokir developer tidak bisa memakai fitur sosial', async () => {
  await store.mutateUser('u:cici', (r) => { r = r || {}; r.banned = true; return r; });
  assert.equal((await post(C(), 'claim')).status, 403);
  assert.equal((await get(A(), 'search', { q: 'ci' })).body.users.length, 0);
});

test('Global Chat tetap jalan (tanpa ?s=1)', async () => {
  const r = await call(chat, { method: 'GET', query: {}, cookie: A() });
  assert.equal(r.status, 200); assert.ok(Array.isArray(r.body.messages));
});

test('aksi tidak dikenal dan metode salah ditolak', async () => {
  assert.equal((await get(A(), 'nope')).status, 405); assert.equal((await post(A(), 'badge')).status, 405);
  assert.equal((await call(chat, { method: 'POST', query: { s: '1', a: 'claim' }, headers: { origin: 'https://evil.example' }, cookie: A(), body: {} })).status, 403); // CSRF
});

/* ---------------- Unggahan besar (langsung ke Blob) ---------------- */
const sh = (sub) => require('crypto').createHash('sha256').update(sub).digest('hex').slice(0, 12);
const bigUrl = (sub, name) => 'https://abc.public.blob.vercel-storage.com/status/' + sh(sub) + '/' + name;
const ab = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

test('token unggahan besar: pathname milik akun, tipe dan ukuran dikunci', async () => {
  const r = await post(A(), 'smtoken', { type: 'video/mp4', size: 50 * 1048576 });
  assert.equal(r.status, 200); assert.equal(r.body.clientToken, 'vercel_blob_client_x');
  assert.ok(r.body.pathname.startsWith('status/' + sh('u:andi') + '/video-') && r.body.pathname.endsWith('.mp4'));
  const o = tokenCalls[0].opt; assert.deepEqual(o.allowedContentTypes, ['video/mp4']); assert.equal(o.maximumSizeInBytes, 50 * 1048576); assert.equal(o.addRandomSuffix, false);
});

test('token ditolak: tipe berbahaya, ukuran nol/di atas batas, dan butuh login', async () => {
  assert.equal((await post(A(), 'smtoken', { type: 'text/html', size: 100 })).status, 415);
  assert.equal((await post(A(), 'smtoken', { type: 'image/svg+xml', size: 100 })).status, 415);
  assert.equal((await post(A(), 'smtoken', { type: 'video/mp4', size: 0 })).status, 400);
  assert.equal((await post(A(), 'smtoken', { type: 'video/mp4', size: 900 * 1048576 })).status, 413);
  assert.equal((await call(chat, { method: 'POST', query: { s: '1', a: 'smtoken' }, body: { type: 'video/mp4', size: 10 } })).status, 401);
});

test('selesai unggahan besar: status video dibuat setelah isi file diperiksa', async () => {
  const t = await post(A(), 'smtoken', { type: 'video/mp4', size: 20 * 1048576 }), url = 'https://abc.public.blob.vercel-storage.com/' + t.body.pathname;
  headInfo[url] = { size: 20 * 1048576 }; bodies[url] = ab(MP4);
  const r = await post(A(), 'sfinish', { url, cap: 'Konser' });
  assert.equal(r.status, 200); assert.equal(r.body.item.k, 'v'); assert.equal(r.body.item.u, url); assert.equal(r.body.item.cap, 'Konser');
  const f = await get(B(), 'sfeed'); assert.equal(f.body.users[0].items[0].u, url);
});

test('selesai unggahan ditolak: alamat milik orang lain, bukan Blob kita, isi palsu, terlalu besar, dipakai ulang', async () => {
  assert.equal((await post(A(), 'sfinish', { url: bigUrl('u:budi', 'video-0123456789abcdef.mp4') })).status, 400); // pathname akun lain
  assert.equal((await post(A(), 'sfinish', { url: 'https://evil.example/status/x.mp4' })).status, 400);
  assert.equal((await post(A(), 'sfinish', { url: 'https://abc.public.blob.vercel-storage.com/uploads/video-0123456789abcdef.mp4' })).status, 400);
  const fake1 = bigUrl('u:andi', 'video-0123456789abcdef.mp4'); headInfo[fake1] = { size: 1000 }; bodies[fake1] = ab(Buffer.from('<html><script>x</script></html>'.padEnd(64, ' ')));
  assert.equal((await post(A(), 'sfinish', { url: fake1 })).status, 415); assert.ok(delCalls.includes(fake1)); // dibuang dari Blob
  const big = bigUrl('u:andi', 'video-aaaaaaaaaaaaaaaa.mp4'); headInfo[big] = { size: 999 * 1048576 }; bodies[big] = ab(MP4);
  assert.equal((await post(A(), 'sfinish', { url: big })).status, 413); assert.ok(delCalls.includes(big));
  const kind = bigUrl('u:andi', 'foto-bbbbbbbbbbbbbbbb.jpg'); headInfo[kind] = { size: 100 }; bodies[kind] = ab(MP4); // isi video tapi berlabel foto
  assert.equal((await post(A(), 'sfinish', { url: kind })).status, 415);
  const ok = bigUrl('u:andi', 'video-cccccccccccccccc.mp4'); headInfo[ok] = { size: 100 }; bodies[ok] = ab(MP4);
  assert.equal((await post(A(), 'sfinish', { url: ok })).status, 200);
  fake.exec(['DEL', 'mt:cd:stp:u:andi']);
  assert.equal((await post(A(), 'sfinish', { url: ok })).status, 409); // tidak bisa dipakai dua kali
});

test('selesai unggahan: file dibuang dari Blob bila kuota/jeda posting menolak', async () => {
  await post(A(), 'spost', { t: 'pertama' });
  const u = bigUrl('u:andi', 'video-dddddddddddddddd.mp4'); headInfo[u] = { size: 100 }; bodies[u] = ab(MP4);
  assert.equal((await post(A(), 'sfinish', { url: u })).status, 429); assert.ok(delCalls.includes(u));
});
