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
function mock(payload) {
  const original = global.fetch, seen = [];
  global.fetch = async (url, init = {}) => {
    if (!String(url).startsWith('https://api-cloud.my.id/')) return original(url, init);
    seen.push({ url: new URL(String(url)), headers: init.headers || {} });
    return new Response(JSON.stringify(payload), { status: 200, headers: { 'content-type': 'application/json' } })
  };
  return { seen, restore: () => global.fetch = original }
}
const sample = { status: true, creator: 'Kaze', result: { accountNumber: 425, planDuration: 'Lifetime', password: 'secret-pass', packageStatus: 'VIU PREMIUM', phoneNumber: '6281234567890' }, usage: { used: 1, limit: 80 }, quota: { apikey: 'JANGAN-KIRIM', remaining: 'unlimited' } };
test('viu-v2 menggunakan endpoint tanpa parameter, header server dan whitelist data akun', async () => {
  fake.reset();
  const m = mock(sample);
  try {
    const r = await call(handler, { cookie, body: { tool: 'viu-v2', fields: {} } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.ok, true);
    assert.equal(m.seen.length, 1);
    assert.equal(m.seen[0].url.pathname, '/premium/viuv2');
    assert.equal(m.seen[0].url.search, '');
    assert.equal(m.seen[0].headers['x-api-key'], 'kunci-cloud-uji');
    assert.deepEqual(r.body.data, { status: true, result: sample.result });
    const out = JSON.stringify(r.body);
    assert.equal(out.includes('JANGAN-KIRIM'), false);
    assert.equal(out.includes('\"quota\"'), false);
    assert.equal(out.includes('kunci-cloud-uji'), false)
  } finally {
    m.restore()
  }
});
test('viu-v2 menolak respons provider tanpa result', async () => {
  fake.reset();
  const m = mock({ status: true, usage: { used: 1 } });
  try {
    const r = await call(handler, { cookie, body: { tool: 'viu-v2', fields: {} } });
    assert.equal(r.body.ok, false)
  } finally {
    m.restore()
  }
});
test('viu-v2 memakai biaya 1 koin', () => {
  assert.equal(require('../api/_credits').cost('viu-v2'), 1)
});
