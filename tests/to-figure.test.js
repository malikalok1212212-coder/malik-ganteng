const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const IMG = 'https://cdn-ichigo.web.id/Enhancer_1797624797311.jpg';
const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), Buffer.alloc(2000, 7)]);

function mock(make) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = String(u);
    if (/api-cloud/.test(s)) {
      seen.push(s);
      return make();
    }
    return real(u);
  };
  return {
    seen, restore: () => {
      global.fetch = real;
    }
  };
}

test('to-figure: memanggil /ai/tofigure?image=... dan gambar PNG langsung dibaca jadi hasil', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'to-figure', fields: { image: IMG } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body).slice(0, 300));
    assert.match(JSON.stringify(r.body), /data:image\/png;base64,|https:\/\//);
    assert.equal(m.seen.length, 1);
    assert.match(m.seen[0], /\/ai\/tofigure\?/);
    assert.ok(m.seen[0].includes('image=' + encodeURIComponent(IMG)));
    assert.ok(m.seen[0].includes('apikey=kunci-cloud-uji'));
    assert.ok(!JSON.stringify(r.body).includes('kunci-cloud-uji'), 'kunci tidak boleh bocor ke browser');
  } finally {
    m.restore();
  }
});
test('to-figure: gambar wajib diisi dan harus link https', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { headers: { 'content-type': 'image/png' } }));
  try {
    const kosong = await call(tool, { cookie, body: { tool: 'to-figure', fields: {} } });
    assert.equal(kosong.body.ok, false);
    assert.equal(m.seen.length, 0, 'tidak boleh memanggil provider tanpa gambar');
  } finally {
    m.restore();
  }
});
test('to-figure: provider membalas JSON status:false -> gagal dengan pesan', async () => {
  fake.reset();
  const m = mock(() => new Response(JSON.stringify({ status: false, error: 'Gambar tidak valid' }), { status: 200, headers: { 'content-type': 'application/json' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'to-figure', fields: { image: IMG } } });
    assert.equal(r.body.ok, false);
  } finally {
    m.restore();
  }
});
