const test = require('node:test');
const assert = require('node:assert/strict');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
process.env.DEVELOPER_EMAILS = 'rina@contoh.id';
process.env.REQUIRE_LOGIN = '1';
const handler = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));

function mockProvider(payload) {
  const original = global.fetch;
  const seen = [];
  global.fetch = async (url, init = {}) => {
    if (!String(url).startsWith('https://api-cloud.my.id/')) return original(url, init);
    seen.push({ url: new URL(String(url)), headers: init.headers || {} });
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return {
    seen, restore: () => {
      global.fetch = original;
    }
  };
}

const sample = {
  creator: 'Kaze', status: true, time: '1850ms',
  result: { requested: 2, success: 2, accounts: [{ email: 'user@example.com', account: 'password-atau-kode', type: 'premium', tier: 'pro', planName: 'Nama Plan', orderId: 'ORD123456', validUntil: '2026-12-22', login_url: 'https://example.com/login' }] },
  quota: { apikey: 'JANGAN-DIKIRIM', remaining: 99 }, apikey: 'JANGAN-DIKIRIM-LAGI'
};

test('ambulk meneruskan amount dan header kunci server, lalu whitelist field akun', async () => {
  fake.reset();
  const m = mockProvider(sample);
  try {
    const r = await call(handler, { cookie, body: { tool: 'ambulk', fields: { amount: '1' } } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(m.seen.length, 1);
    const req = m.seen[0];
    assert.equal(req.url.origin, 'https://api-cloud.my.id');
    assert.equal(req.url.pathname, '/premium/ambulk');
    assert.equal(req.url.searchParams.get('amount'), '1');
    assert.equal(req.url.searchParams.has('apikey'), false);
    assert.equal(req.headers['x-api-key'], 'kunci-cloud-uji');
    assert.deepEqual(r.body.data, {
      creator: 'Kaze', status: true, time: '1850ms',
      result: { requested: 2, success: 2, accounts: [{ email: 'user@example.com', account: 'password-atau-kode', type: 'premium', tier: 'pro', planName: 'Nama Plan', orderId: 'ORD123456', validUntil: '2026-12-22', login_url: 'https://example.com/login' }] }
    });
    const out = JSON.stringify(r.body);
    assert.equal(out.includes('JANGAN-DIKIRIM'), false);
    assert.equal(out.includes('kunci-cloud-uji'), false);
  } finally {
    m.restore();
  }
});

test('ambulk menolak jumlah di luar 1 sampai 10 sebelum memanggil provider', async () => {
  fake.reset();
  const m = mockProvider(sample);
  try {
    for (const amount of ['0', '11', '1.5', '-1']) {
      const r = await call(handler, { cookie, body: { tool: 'ambulk', fields: { amount } } });
      assert.equal(r.body.ok, false, amount);
      assert.match(r.body.error, /Jumlah harus angka 1 sampai 10|harus berupa angka|terlalu panjang/i);
    }
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});

test('ambulk menolak format respons provider yang tidak berisi accounts', async () => {
  fake.reset();
  const m = mockProvider({ creator: 'Kaze', status: true, result: { requested: 1, success: 1 } });
  try {
    const r = await call(handler, { cookie, body: { tool: 'ambulk', fields: { amount: '1' } } });
    assert.equal(r.body.ok, false);
    assert.match(r.body.error, /format data yang tidak sesuai/i);
  } finally {
    m.restore();
  }
});

test('ambulk membuang login URL non-HTTPS dan field tambahan dari provider', async () => {
  fake.reset();
  const m = mockProvider({ creator: 'Kaze', status: true, result: { requested: 1, success: 1, accounts: [{ email: 'a@b.co', account: 'secret', login_url: 'javascript:alert(1)', extra: 'tidak boleh keluar' }] } });
  try {
    const r = await call(handler, { cookie, body: { tool: 'ambulk', fields: { amount: '1' } } });
    assert.equal(r.body.ok, true);
    assert.equal(r.body.data.result.accounts[0].login_url, '');
    assert.equal(JSON.stringify(r.body).includes('tidak boleh keluar'), false);
  } finally {
    m.restore();
  }
});

test('ambulk memakai harga bawaan 1 koin', () => {
  const credits = require('../api/_credits');
  assert.equal(credits.cost('ambulk'), 1);
});
