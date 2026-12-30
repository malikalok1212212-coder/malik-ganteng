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

const jalan = async (fields) => {
  fake.reset();
  const m = mock(() => new Response(PNG, { headers: { 'content-type': 'image/png' } }));
  try {
    return { r: await call(tool, { cookie, body: { tool: 'ktj', fields } }), seen: m.seen };
  } finally {
    m.restore();
  }
};
test('ktj: tanpa isian tetap memanggil /canvas/ktj, kunci tidak bocor', async () => {
  const { r, seen } = await jalan({});
  assert.equal(r.body.ok, true, JSON.stringify(r.body).slice(0, 300));
  assert.match(seen[0], /\/canvas\/ktj\?.*format=png/);
  assert.ok(!JSON.stringify(r.body).includes('kunci-cloud-uji'));
});
test('ktj: level di atas 10 ditolak', async () => {
  const { r, seen } = await jalan({ level: '11' });
  assert.equal(r.body.ok, false);
  assert.equal(seen.length, 0);
});
