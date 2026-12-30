const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const raw = () => ({
  status: true, result: {
    items: [
      { id: '118', title: 'zauri 9:16', ai: false, tier: 'free', app: 'alight-motion', ratio: '9:16', width: 1080, height: 1920, duration_s: 20.217, slots: 3, package_id: '56', projects: [{ id: '117', title: 'a 1:1', ratio: '1:1' }, { id: '118', title: 'a 9:16', ratio: '9:16' }] },
      { id: 'x<script>', title: 'jahat' }, { id: '173', title: 'New Project 19', ratio: '9:16', duration_s: 24.933, slots: 3 }
    ], next: '20', counts: { all: 464, ai: 0, mine: 0 }
  }, quota: { apikey: 'cloud_rahasia_123' }
});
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
const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });

test('template-viral: action=templates dengan limit dan page, hasil dipetakan, quota tidak bocor', async () => {
  fake.reset();
  const m = mock(() => json(raw()));
  try {
    const r = await call(tool, { cookie, body: { tool: 'template-viral', fields: { limit: '20', page: '2' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body).slice(0, 300));
    assert.match(m.seen[0], /\/tools\/templateviral\?/);
    for (const q of ['action=templates', 'limit=20', 'page=2', 'apikey=kunci-cloud-uji']) assert.ok(m.seen[0].includes(q), q);
    const d = r.body.data;
    assert.deepEqual(d.items.map((x) => x.id), ['118', '173']);
    assert.equal(d.items[0].proyek.length, 2);
    assert.equal(d.items[0].paket, '56');
    assert.equal(d.berikutnya, '20');
    assert.equal(d.total, 464);
    assert.ok(!JSON.stringify(r.body).includes('cloud_rahasia_123'));
  } finally {
    m.restore();
  }
});
test('template-viral: limit di luar 1-50 ditolak tanpa memanggil provider', async () => {
  fake.reset();
  const m = mock(() => json(raw()));
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'template-viral', fields: { limit: '500' } } })).body.ok, false);
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});
test('template-viral: balasan tanpa items -> gagal', async () => {
  fake.reset();
  const m = mock(() => json({ status: true, result: {} }));
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'template-viral', fields: {} } })).body.ok, false);
  } finally {
    m.restore();
  }
});
