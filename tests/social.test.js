const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.BLOB_READ_WRITE_TOKEN = 'tok';
const putCalls = [], delCalls = [];
const stub = {
  put: async (name, buf, o) => {
    putCalls.push({ name, len: buf.length, o });
    return { url: 'https://abc.public.blob.vercel-storage.com/' + name.replace('.', '-x.') };
  },
  del: async (u) => {
    delCalls.push(...[].concat(u));
  },
  head: async (u) => {
    if (headInfo[u]) return headInfo[u];
    const e = new Error('does not exist');
    e.name = 'BlobNotFoundError';
    throw e;
  } // impor data lama: tidak ada
};
const headInfo = {}, bodies = {}, tokenCalls = [];
const clientStub = {
  handleUpload: async (o) => {
    tokenCalls.push(o);
    const opt = await o.onBeforeGenerateToken(o.body.payload.pathname);
    tokenCalls[tokenCalls.length - 1].opt = opt;
    return { type: 'blob.generate-client-token', clientToken: 'vercel_blob_client_x' };
  }
};
const realFetch = global.fetch;
global.fetch = async (u, o) => (bodies[u] ? { arrayBuffer: async () => bodies[u] } : realFetch(u, o));
const Module = require('module'), origLoad = Module._load; // @vercel/blob tidak dipasang di lingkungan tes: ganti dengan stub
Module._load = function(req, ...rest) {
  return req === '@vercel/blob' ? stub : req === '@vercel/blob/client' ? clientStub : origLoad.call(this, req, ...rest);
};
const chat = require('../api/social'), streak = require('../api/_streak'), store = require('../api/_store'), { sign } = require('../api/_auth');

const cookieFor = (sub, name, email) => {
  const now = Math.floor(Date.now() / 1000);
  return 'mt_session=' + encodeURIComponent(sign({ sub, email: email || sub.replace(/\W/g, '') + '@contoh.id', name, iat: now, exp: now + 3600 }));
};
const A = () => cookieFor('u:andi', 'andi'), B = () => cookieFor('u:budi', 'budi'), C = () => cookieFor('u:cici', 'cici');
const get = (cookie, a, query = {}) => call(chat, { method: 'GET', query: { s: '1', a, ...query }, cookie });
const post = (cookie, a, body = {}, query = {}) => call(chat, { method: 'POST', query: { s: '1', a, ...query }, body, cookie });
const raw = async (cookie, buf, headers = {}) => { // badan mentah seperti upload.js
  const out = { status: 200, body: null };
  const req = {
    method: 'POST', query: { s: '1', a: 'smedia' }, headers: { host: 'maliktools.test', origin: 'https://maliktools.test', 'x-real-ip': '9.9.9.9', cookie, 'content-length': String(buf.length), ...headers }, socket: {}, async *[Symbol.asyncIterator]() {
      yield buf;
    }
  };
  const res = {
    setHeader() { }, status(c) {
      out.status = c;
      return res;
    }, json(b) {
      out.body = b;
      return res;
    }
  };
  await chat(req, res);
  return out;
};
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(64, 2)]);

test.beforeEach(async () => {
  tokenCalls.length = 0;
  for (const k of Object.keys(headInfo)) delete headInfo[k];
  for (const k of Object.keys(bodies)) delete bodies[k];
  fake.reset();
  putCalls.length = 0;
  delCalls.length = 0;
  for (const [c, n] of [[A(), 'andi'], [B(), 'budi'], [C(), 'cici']]) await get(c, 'init');
});

/* ---------------- Streak ---------------- */
test('klaim streak pertama: koin masuk, dan klaim kedua di hari sama ditolak (tanpa koin ganda)', async () => {
  const r1 = await post(A(), 'claim');
  assert.equal(r1.body.claimed, true);
  assert.equal(r1.body.reward.coins, 1);
  assert.equal(r1.body.coins, 1);
  assert.equal(r1.body.status.streak, 1);
  const r2 = await post(A(), 'claim');
  assert.equal(r2.body.claimed, false);
  assert.equal(r2.body.already, true);
  assert.equal(r2.body.coins, 1);
  const st = await get(A(), 'streak');
  assert.equal(st.body.streak, 1);
  assert.equal(st.body.claimedToday, true);
  assert.equal(st.body.canClaim, false);
  assert.equal(st.body.history.length, 1);
});

test('klaim paralel (refresh / manipulasi request) hanya menghasilkan satu reward', async () => {
  const rs = await Promise.all(Array.from({ length: 6 }, () => post(A(), 'claim')));
  assert.equal(rs.filter((r) => r.body.claimed).length, 1);
  const u = await store.getUser('u:andi');
  assert.equal(u.coin, 1);
});

test('streak naik tiap hari, reward bertingkat + milestone, dan reset ke 0 bila bolos sehari', async () => {
  const me = { sub: 'u:andi', email: 'andi@contoh.id', name: 'andi' }, day = 86400e3, t0 = Date.UTC(2026, 10, 1, 5);
  let total = 0;
  const got = [];
  for (let i = 0; i < 7; i++) {
    const r = await streak.claim(me, t0 + i * day);
    assert.equal(r.ok, true);
    got.push(r.reward.coins);
    total += r.reward.coins;
  }
  assert.deepEqual(got, [1, 1, 3, 1, 1, 1, 7]); // hari ke-3 bonus +2, hari ke-7 dasar 2 + bonus 5
  assert.equal((await store.getUser('u:andi')).coin, total);
  const ok7 = await streak.status('u:andi', t0 + 7 * day - 3600e3);
  assert.equal(ok7.streak, 7);
  const alive = await streak.status('u:andi', t0 + 7 * day);
  assert.equal(alive.streak, 7);
  assert.equal(alive.canClaim, true); // kemarin sudah klaim: masih hidup
  const dead = await streak.status('u:andi', t0 + 8 * day);
  assert.equal(dead.streak, 0); // satu hari terlewat
  const again = await streak.claim(me, t0 + 8 * day);
  assert.equal(again.status === undefined, true);
  assert.equal(again.streak, 1);
  assert.equal(again.reward.day, 1);
});

test('hari streak dihitung menurut WIB', async () => {
  const me = { sub: 'u:andi', email: 'andi@contoh.id', name: 'andi' };
  const a = Date.UTC(2026, 10, 1, 16, 59), b = Date.UTC(2026, 10, 1, 17, 1); // 23:59 WIB dan 00:01 WIB hari berikutnya
  assert.equal((await streak.claim(me, a)).ok, true);
  const r = await streak.claim(me, b);
  assert.equal(r.ok, true);
  assert.equal(r.streak, 2);
});

test('kalender menandai hari yang diklaim', async () => {
  const r = await post(A(), 'claim');
  const cal = (await get(A(), 'streak')).body.calendar;
  assert.ok(cal.claimed.length === 1 && cal.length >= 28);
});

test('streak butuh login', async () => {
  assert.equal((await call(chat, { method: 'GET', query: { s: '1', a: 'streak' } })).status, 401);
});

/* ---------------- Private Chat ---------------- */
test('lencana streak: siap klaim lalu tidak', async () => {
  assert.equal((await get(A(), 'badge')).body.sk.can, true);
  await post(A(), 'claim');
  const b = await get(A(), 'badge');
  assert.equal(b.body.sk.can, false);
  assert.equal(b.body.sk.n, 1);
});

