const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.GENCIPTA_API_KEY = 'kunci-uji';
process.env.CLOUDAPI_API_KEY = 'kunci-ac';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));

// failPaths: jalur yang membalas status:false
function mock(failPaths) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = new URL(String(u));
    if (!/api-cloud/.test(s.hostname)) return real(u);
    seen.push(s.pathname.replace('/premium/', '') + ':' + s.searchParams.get('action'));
    if (failPaths.includes(s.pathname)) return new Response(JSON.stringify({ status: false, error: 'gagal' }), { status: 200 });
    return new Response(JSON.stringify({ status: true, result: { email: 'a@b.id', message: 'ok', idToken: 'RAHASIA' }, quota: { apikey: 'RAHASIA' } }), { status: 200 });
  };
  return { seen, restore: () => { global.fetch = real; } };
}

test('am-send2: V1 gagal -> pindah ke V5, rahasia provider tidak bocor', async () => {
  fake.reset(); const m = mock(['/premium/amprem']);
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-send2', input: 'a@b.id' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.deepEqual(m.seen, ['amprem:send', 'amprem5:send']);
    assert.ok(!JSON.stringify(r.body).includes('RAHASIA'));
  } finally { m.restore(); }
});

test('am-send2: semua jalur gagal -> galat', async () => {
  fake.reset(); const m = mock(['/premium/amprem', '/premium/amprem5', '/premium/ampremv3']);
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-send2', input: 'a@b.id' } });
    assert.equal(r.body.ok, false);
    assert.deepEqual(m.seen, ['amprem:send', 'amprem5:send', 'ampremv3:send']);
  } finally { m.restore(); }
});
