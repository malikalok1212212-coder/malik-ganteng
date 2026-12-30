const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.GENCIPTA_API_KEY = 'kunci-uji';
process.env.CLOUDAPI_API_KEY = 'kunci-ac';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));

// failPaths: jalur api-cloud yang membalas status:false. gcFail: GenCipta membalas galat.
function mock(failPaths, gcFail) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = new URL(String(u));
    if (/gencipta/.test(s.hostname)) {
      seen.push('gc');
      return gcFail ? new Response(JSON.stringify({ success: false, message: 'gagal' }), { status: 200 })
        : new Response(JSON.stringify({ success: true, email: 'a@b.id', message: 'ok', data: { email: 'a@b.id' } }), { status: 200 });
    }
    if (!/api-cloud/.test(s.hostname)) return real(u);
    seen.push(s.pathname.replace('/premium/', '') + ':' + s.searchParams.get('action'));
    if (failPaths.includes(s.pathname)) return new Response(JSON.stringify({ status: false, error: 'gagal' }), { status: 200 });
    return new Response(JSON.stringify({ status: true, result: { email: 'a@b.id', message: 'ok', idToken: 'RAHASIA' }, quota: { apikey: 'RAHASIA' } }), { status: 200 });
  };
  return {
    seen, restore: () => {
      global.fetch = real;
    }
  };
}

test('AM Premium: GenCipta berhasil -> jalur lain tidak dipanggil', async () => {
  fake.reset();
  const m = mock([], false);
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-send', input: 'a@b.id' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.deepEqual(m.seen, ['gc']);
  } finally {
    m.restore();
  }
});

test('AM Premium: GenCipta gagal -> api-cloud V1, lalu V5 bila V1 gagal; rahasia provider tidak bocor', async () => {
  fake.reset();
  const m = mock(['/premium/amprem'], true);
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-send', input: 'a@b.id' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.deepEqual(m.seen, ['gc', 'amprem:send', 'amprem5:send']);
    assert.ok(!JSON.stringify(r.body).includes('RAHASIA'));
  } finally {
    m.restore();
  }
});

test('AM Premium: id lama am-send2 tetap jalan (alias ke am-send)', async () => {
  fake.reset();
  const m = mock([], true);
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-send2', input: 'a@b.id' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.deepEqual(m.seen, ['gc', 'amprem:send']);
  } finally {
    m.restore();
  }
});

test('AM Premium: semua jalur gagal -> galat', async () => {
  fake.reset();
  const m = mock(['/premium/amprem', '/premium/amprem5', '/premium/ampremv3'], true);
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-send', input: 'a@b.id' } });
    assert.equal(r.body.ok, false);
    assert.deepEqual(m.seen, ['gc', 'amprem:send', 'amprem5:send', 'ampremv3:send']);
  } finally {
    m.restore();
  }
});
