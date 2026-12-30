const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.GENCIPTA_API_KEY = 'kunci-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const LINK = 'https://vt.tiktok.com/ZSabc123/';
const nxOk = { status: true, title: 'Video uji', download_links: [{ type: 'video', url: 'https://cdn.contoh.id/v.mp4' }] };

function mock(gcStatus) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = String(u);
    if (/gencipta/.test(s)) {
      seen.push('gc');
      return new Response(JSON.stringify({ error: 'x' }), { status: gcStatus });
    }
    if (/snaptik/.test(s)) {
      seen.push('nx');
      return new Response(JSON.stringify(nxOk), { status: 200 });
    }
    return real(u);
  };
  return {
    seen, restore: () => {
      global.fetch = real;
    }
  };
}

test('tiktok-dl: GenCipta gagal 502 -> pindah ke jalur cadangan NexaDev', async () => {
  fake.reset();
  const m = mock(502);
  try {
    const r = await call(tool, { cookie, body: { tool: 'tiktok-dl', input: LINK } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.deepEqual(m.seen, ['gc', 'nx']);
  } finally {
    m.restore();
  }
});

test('tiktok-dl: input salah (bukan tiktok) ditolak tanpa memanggil provider', async () => {
  fake.reset();
  const m = mock(502);
  try {
    const r = await call(tool, { cookie, body: { tool: 'tiktok-dl', input: 'https://contoh.id/x' } });
    assert.equal(r.body.ok, false);
    assert.deepEqual(m.seen, []);
  } finally {
    m.restore();
  }
});
