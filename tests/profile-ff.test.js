const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), Buffer.alloc(2000, 7)]);
const F = { nama: 'malik', region: 'Indonesia', lv: '90', like: '1000', id: '1234', bio: 'halo' };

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

test('profile-ff: memanggil /canvas/profileff2 dengan semua parameter dan membaca gambar', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'profile-ff', fields: F } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body).slice(0, 300));
    assert.equal(m.seen.length, 1);
    assert.match(m.seen[0], /\/canvas\/profileff2\?/);
    for (const [k, v] of Object.entries(F)) assert.ok(m.seen[0].includes(k + '=' + encodeURIComponent(v)), k);
    assert.ok(m.seen[0].includes('apikey=kunci-cloud-uji'));
    assert.ok(!JSON.stringify(r.body).includes('kunci-cloud-uji'), 'kunci tidak boleh bocor ke browser');
  } finally {
    m.restore();
  }
});
test('profile-ff: bio opsional; level, like, UID harus angka; nama wajib', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { headers: { 'content-type': 'image/png' } }));
  try {
    const { bio, ...tanpaBio } = F;
    assert.equal((await call(tool, { cookie, body: { tool: 'profile-ff', fields: tanpaBio } })).body.ok, true);
    assert.equal((await call(tool, { cookie, body: { tool: 'profile-ff', fields: { ...F, lv: 'abc' } } })).body.ok, false);
    assert.equal((await call(tool, { cookie, body: { tool: 'profile-ff', fields: { ...F, nama: '' } } })).body.ok, false);
    assert.equal(m.seen.length, 1, 'input salah tidak boleh sampai ke provider');
  } finally {
    m.restore();
  }
});
test('profile-ff: provider membalas status:false -> gagal dengan pesan', async () => {
  fake.reset();
  const m = mock(() => new Response(JSON.stringify({ status: false, error: 'Parameter salah' }), { status: 200, headers: { 'content-type': 'application/json' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'profile-ff', fields: F } });
    assert.equal(r.body.ok, false);
  } finally {
    m.restore();
  }
});
