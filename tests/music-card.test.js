const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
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
test('music-card: memanggil /maker/musiccard dengan lagu dan artis, gambar dibaca', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'music-card', fields: { lagu: 'amnesia', artis: 'Al-Ghazali' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body).slice(0, 300));
    assert.match(m.seen[0], /\/maker\/musiccard\?/);
    assert.ok(m.seen[0].includes('lagu=amnesia') && m.seen[0].includes('artis=Al-Ghazali'));
    assert.ok(m.seen[0].includes('apikey=kunci-cloud-uji'));
    assert.ok(!JSON.stringify(r.body).includes('kunci-cloud-uji'), 'kunci tidak boleh bocor');
  } finally {
    m.restore();
  }
});
test('music-card: artis opsional, lagu wajib', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { headers: { 'content-type': 'image/png' } }));
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'music-card', fields: { lagu: 'amnesia' } } })).body.ok, true);
    assert.equal((await call(tool, { cookie, body: { tool: 'music-card', fields: { artis: 'x' } } })).body.ok, false);
    assert.equal(m.seen.length, 1);
  } finally {
    m.restore();
  }
});
test('music-card: provider status:false -> gagal', async () => {
  fake.reset();
  const m = mock(() => new Response(JSON.stringify({ status: false, error: 'Lagu tidak ditemukan' }), { headers: { 'content-type': 'application/json' } }));
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'music-card', fields: { lagu: 'zzz' } } })).body.ok, false);
  } finally {
    m.restore();
  }
});
