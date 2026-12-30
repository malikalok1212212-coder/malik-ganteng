const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const PNG = Buffer.concat([Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex'), Buffer.alloc(2000, 7)]);
test('pp-gfx: memanggil /maker/ppgfx dan menolak ukuran di luar 50-130', async () => {
  fake.reset();
  const real = global.fetch, seen = [];
  global.fetch = async (u, o) => {
    if (/api-cloud/.test(String(u))) {
      seen.push(String(u));
      return new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } });
    }
    return real(u, o);
  };
  try {
    const f = { text: 'malik', image: 'https://cdn.contoh.id/a.jpg', color: 'biru', size: '100' };
    assert.equal((await call(tool, { cookie, body: { tool: 'pp-gfx', fields: f } })).body.ok, true);
    assert.match(seen[0], /\/maker\/ppgfx\?.*json=0|\/maker\/ppgfx\?/);
    assert.equal((await call(tool, { cookie, body: { tool: 'pp-gfx', fields: { ...f, size: '200' } } })).body.ok, false);
  } finally {
    global.fetch = real;
  }
});
