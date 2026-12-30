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
const target = 'https://whatsapp.com/channel/0029VbCzuA0EVccRe8yBre1c/2004';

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

test('wa-votech meneruskan url/option dan header kunci server, lalu menyaring data provider', async () => {
  fake.reset();
  const m = mockProvider({
    creator: 'Kaze', status: true, time: '1003ms',
    result: { target, option: '1', responseTime: '997ms' },
    quota: { remaining: 999 }, apikey: 'JANGAN-DIKIRIM'
  });
  try {
    const r = await call(handler, { cookie, body: { tool: 'wa-votech', fields: { url: target, option: '1' } } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(m.seen.length, 1);
    const req = m.seen[0];
    assert.equal(req.url.origin, 'https://api-cloud.my.id');
    assert.equal(req.url.pathname, '/tools/wa-votech');
    assert.equal(req.url.searchParams.get('url'), target);
    assert.equal(req.url.searchParams.get('option'), '1');
    assert.equal(req.url.searchParams.has('apikey'), false);
    assert.equal(req.headers['x-api-key'], 'kunci-cloud-uji');
    assert.deepEqual(r.body.data, {
      creator: 'Kaze', status: true, time: '1003ms',
      result: { target, option: '1', responseTime: '997ms' }
    });
    assert.equal(JSON.stringify(r.body).includes('JANGAN-DIKIRIM'), false);
    assert.equal(JSON.stringify(r.body).includes('kunci-cloud-uji'), false);
  } finally {
    m.restore();
  }
});

test('wa-votech menolak link bukan postingan WhatsApp Channel sebelum menghubungi provider', async () => {
  fake.reset();
  const m = mockProvider({ creator: 'Kaze', status: true, result: { target, option: '1' } });
  try {
    const r = await call(handler, { cookie, body: { tool: 'wa-votech', fields: { url: 'https://whatsapp.com/channel/0029VbCzuA0EVccRe8yBre1c', option: '1' } } });
    assert.equal(r.body.ok, false);
    assert.match(r.body.error, /link postingan WhatsApp Channel/i);
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});

test('wa-votech menolak nomor opsi di luar rentang', async () => {
  fake.reset();
  const m = mockProvider({ creator: 'Kaze', status: true, result: { target, option: '1' } });
  try {
    const r = await call(handler, { cookie, body: { tool: 'wa-votech', fields: { url: target, option: '0' } } });
    assert.equal(r.body.ok, false);
    assert.match(r.body.error, /Nomor opsi harus angka 1 sampai 99/);
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});
