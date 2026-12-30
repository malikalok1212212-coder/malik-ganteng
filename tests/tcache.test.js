const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.GENCIPTA_API_KEY = 'kunci-uji';
const { accessOk } = require('../api/_http');
const tcache = require('../api/_tcache');
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));

const providerOk = () => ({ status: true, data: { page: 1, anime: [{ title: 'Judul Satu Subtitle Indonesia', link: 'https://contoh.id/anime/satu', release_day: 'Senin' }] } });
let hits = 0, real;
test.before(() => {
  real = global.fetch;
});
test.after(() => {
  global.fetch = real;
  delete process.env.ACCESS_CODE;
});
test.beforeEach(() => {
  fake.reset();
  tcache.clear();
  hits = 0;
  global.fetch = async (u) => {
    if (String(u).includes('gencipta')) {
      hits++;
      return new Response(JSON.stringify(providerOk()), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return real(u);
  };
});

test('cache: permintaan sama ke tool anime hanya memanggil provider sekali', async () => {
  const a = await call(tool, { cookie, body: { tool: 'anime-ongoing', input: '1' } });
  const b = await call(tool, { cookie, body: { tool: 'anime-ongoing', input: '1' } });
  assert.equal(a.body.ok, true, JSON.stringify(a.body));
  assert.equal(b.body.ok, true);
  assert.equal(hits, 1, 'provider dipanggil sekali');
  assert.equal(a.body.cached, undefined);
  assert.equal(b.body.cached, true);
  assert.deepEqual(b.body.data, a.body.data);
});

test('cache: input berbeda tidak berbagi hasil, dan kegagalan tidak disimpan', async () => {
  await call(tool, { cookie, body: { tool: 'anime-ongoing', input: '1' } });
  await call(tool, { cookie, body: { tool: 'anime-ongoing', input: '2' } });
  assert.equal(hits, 2);
  global.fetch = async () => {
    hits++;
    return new Response(JSON.stringify({ status: false, message: 'gagal' }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const bad = await call(tool, { cookie, body: { tool: 'anime-ongoing', input: '3' } });
  assert.equal(bad.body.ok, false);
  const n = hits;
  await call(tool, { cookie, body: { tool: 'anime-ongoing', input: '3' } });
  assert.ok(hits > n, 'gagal dicoba lagi ke provider, tidak diambil dari cache');
});

test('cache: tool tanpa penanda cache tidak pernah disimpan', async () => {
  const cfg = require('../api/_config');
  assert.ok(cfg.tools['anime-ongoing'].cache > 0 && cfg.tools['anime-search'].cache > 0 && cfg.tools['anime-completed'].cache > 0);
  assert.ok(!cfg.tools['anime-episode'] || !cfg.tools['anime-episode'].cache);
});

test('accessOk: terbuka bila ACCESS_CODE kosong; bila diisi hanya kode yang sama persis lolos', () => {
  delete process.env.ACCESS_CODE;
  assert.equal(accessOk({ headers: {} }), true);
  process.env.ACCESS_CODE = 'rahasia-123';
  assert.equal(accessOk({ headers: {} }), false);
  assert.equal(accessOk({ headers: { 'x-access-code': 'rahasia-12' } }), false);
  assert.equal(accessOk({ headers: { 'x-access-code': 'rahasia-1234' } }), false);
  assert.equal(accessOk({ headers: { 'x-access-code': 'rahasia-123' } }), true);
  delete process.env.ACCESS_CODE;
});
