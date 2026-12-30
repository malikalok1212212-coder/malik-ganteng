const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.DEVELOPER_EMAILS = 'dev@contoh.id';
const { sign } = require('../api/_auth');
const admin = require('../api/admin');
const cookieFor = (sub, email) => {
  const now = Math.floor(Date.now() / 1000);
  return 'mt_session=' + encodeURIComponent(sign({ sub, email, name: 'T', iat: now, exp: now + 3600 }));
};
test.beforeEach(() => fake.reset());

test('cek konfigurasi: pengguna biasa ditolak', async () => {
  const r = await call(admin, { method: 'GET', query: { action: 'config' }, cookie: cookieFor('u1', 'rina@contoh.id') });
  assert.equal(r.status, 403);
});

test('cek konfigurasi: developer melihat status tanpa nilai rahasia', async () => {
  const old = process.env.GOOGLE_CLIENT_ID;
  process.env.GOOGLE_CLIENT_ID = ' 123-abc.apps.googleusercontent.com';
  try {
    const r = await call(admin, { method: 'GET', query: { action: 'config' }, cookie: cookieFor('d1', 'dev@contoh.id') });
    assert.equal(r.status, 200);
    assert.equal(r.body.ok, true);
    const g = r.body.items.find((x) => x.k === 'GOOGLE_CLIENT_ID');
    assert.equal(g.state, 'warn'); // spasi di awal terdeteksi
    assert.ok(!JSON.stringify(r.body).includes('123-abc'));
    const ss = r.body.items.find((x) => x.k === 'SESSION_SECRET');
    assert.equal(ss.state, 'ok');
  } finally {
    if (old === undefined) delete process.env.GOOGLE_CLIENT_ID; else process.env.GOOGLE_CLIENT_ID = old;
  }
});

test('cek konfigurasi: variabel wajib kosong dilaporkan', async () => {
  const old = process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_ID;
  try {
    const r = await call(admin, { method: 'GET', query: { action: 'config' }, cookie: cookieFor('d1', 'dev@contoh.id') });
    assert.equal(r.body.items.find((x) => x.k === 'GOOGLE_CLIENT_ID').state, 'bad');
    assert.ok(r.body.bad >= 1);
  } finally {
    if (old !== undefined) process.env.GOOGLE_CLIENT_ID = old;
  }
});

test('riwayat koin: pakai, kembali, tambah tercatat dan dibatasi 40', () => {
  const c = require('../api/_credits');
  const rec = {};
  c.add(rec, 5, 'redeem');
  const fromFree = c.charge(rec, 2, Date.now(), 'am-verif');
  c.refund(rec, 2, Date.now(), fromFree, 'am-verif');
  const l = c.logOf(rec);
  assert.deepEqual(l.map((x) => [x.d, x.why]), [[2, 'kembali:am-verif'], [-2, 'pakai:am-verif'], [5, 'redeem']]);
  for (let i = 0; i < 60; i++) c.add(rec, 1, 'dev');
  assert.equal(rec.cl.length, 40);
  assert.equal(c.logOf(rec, 5).length, 5);
});

test('riwayat koin: pembelian koin dicatat sebagai beli, bukan kode redeem', () => {
  const redeem = require('../api/_redeem'), c = require('../api/_credits');
  const rec = {};
  const err = redeem.apply(rec, { role: 'vip', days: 30, coins: 10, why: 'beli' }, Date.now(), () => false);
  assert.equal(err, null);
  assert.equal(c.logOf(rec)[0].why, 'beli');
  const rec2 = {};
  redeem.apply(rec2, { role: 'vip', days: 30, coins: 5 }, Date.now(), () => false);
  assert.equal(c.logOf(rec2)[0].why, 'redeem');
});

test('cek konfigurasi: Redis dari integrasi Vercel (KV_REST_API_*) terbaca', async () => {
  const keys = ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN'], old = {};
  for (const k of keys) {
    old[k] = process.env[k];
    delete process.env[k];
  }
  process.env.KV_REST_API_URL = 'https://contoh.upstash.io';
  process.env.KV_REST_API_TOKEN = 'tokencontoh';
  try {
    const r = await call(admin, { method: 'GET', query: { action: 'config' }, cookie: cookieFor('d1', 'dev@contoh.id') });
    const u = r.body.items.find((x) => x.label === 'Redis (URL)'), t = r.body.items.find((x) => x.label === 'Redis (token)');
    assert.equal(u.state, 'ok');
    assert.equal(t.state, 'ok');
    assert.ok(!JSON.stringify(r.body).includes('tokencontoh'));
  } finally {
    for (const k of keys) {
      if (old[k] === undefined) delete process.env[k]; else process.env[k] = old[k];
    }
  }
});
