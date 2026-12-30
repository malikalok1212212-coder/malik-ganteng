const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.GENCIPTA_API_KEY = 'kunci-uji';
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));

async function withFetch(fn, run) {
  const real = global.fetch;
  global.fetch = async (u, o) => fn(String(u)) || real(u, o);
  try {
    return await run();
  } finally {
    global.fetch = real;
  }
}

for (const [id, fields] of [['brat-v1', { text: 'halo' }], ['bratvid', { text: 'halo' }]]) {
  test(id + ': balasan 200 tanpa hasil dianggap gagal', async () => {
    fake.reset();
    const r = await withFetch((s) => /gencipta/.test(s) && new Response(JSON.stringify({ message: 'maintenance' }), { status: 200 }),
      () => call(tool, { cookie, body: { tool: id, fields } }));
    assert.equal(r.body.ok, false, JSON.stringify(r.body));
  });
}

async function statusWith(dead) {
  delete require.cache[require.resolve('../api/_status')]; // cache 60 detik
  const status = require('../api/_status');
  const r = await withFetch((s) => /gencipta|nexadev|api-cloud/.test(s) && new Response('', { status: dead.test(s) ? 503 : 200 }),
    () => call(status, { method: 'GET' }));
  return r.body;
}

test('status: NexaDev mati -> tool NexaDev ditandai, tool GenCipta tidak', async () => {
  fake.reset();
  const b = await statusWith(/nexadev/);
  assert.ok(b.down.includes('komik-search'), 'komik-search harus down');
  assert.ok(!b.down.includes('brat-v1'));
});

test('status: GenCipta mati -> tool NexaDev dan tool lokal tidak ikut ditandai', async () => {
  fake.reset();
  const b = await statusWith(/gencipta/);
  assert.ok(b.down.includes('brat-v1'));
  for (const id of ['komik-search', 'cek-situs', 'capcut-pro', 'am-send']) assert.ok(!b.down.includes(id), id + ' tidak boleh down');
});
