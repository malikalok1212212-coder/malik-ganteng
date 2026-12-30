const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const IMG = 'https://cdn.contoh.id/foto.png';
const ok = { status: true, creator: 'Kaze', result: { code: 'oFB0c5bf', scale: 2, output: 'https://photoai.imglarger.com/upscaler/oFB0c5bf.png', outputs: ['https://photoai.imglarger.com/upscaler/oFB0c5bf.png'] }, quota: { plan: 'pro', apikey: 'rahasia', limit: 10000, remaining: 9983 } };

function mock(body, status = 200) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = String(u);
    if (/nexadev/.test(s)) {
      seen.push(s);
      return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    }
    return real(u);
  };
  return {
    seen, restore: () => {
      global.fetch = real;
    }
  };
}

test('autotrace: endpoint mengirim url foto ke NexaDev dan meneruskan XML + SVG', async () => {
  fake.reset();
  const dl = 'https://api.nexadev.my.id/api/autotrace/?dl=abc';
  const m = mock({ status: true, author: 'nexadev', download: dl, svg: dl + '&type=svg' });
  try {
    const r = await call(tool, { cookie, body: { tool: 'autotrace', input: IMG, fields: {} } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.data.xml, dl);
    assert.equal(r.body.link, dl + '&type=svg');
    assert.match(m.seen[0], /\/api\/autotrace\/\?url=https%3A%2F%2Fcdn\.contoh\.id/);
  } finally {
    m.restore();
  }
});
