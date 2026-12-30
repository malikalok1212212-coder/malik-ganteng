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

test('fake-ff4: empat nickname diteruskan dan gambar biner jadi data URI', async () => {
  fake.reset();
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    if (!/nexadev/.test(String(u))) return real(u);
    seen.push(new URL(String(u)));
    return new Response(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), { headers: { 'content-type': 'image/png' } });
  };
  try {
    const fields = { nickname1: 'Satu', nickname2: 'Dua', nickname3: 'Tiga', nickname4: 'Empat' };
    const r = await call(tool, { cookie, body: { tool: 'fake-ff4', fields } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(r.body.link, /^data:image\/png;base64,/);
    assert.equal(seen[0].searchParams.get('nickname4'), 'Empat');
  } finally {
    global.fetch = real;
  }
});

test('fake-ff5: lima nickname diteruskan dan gambar biner jadi data URI', async () => {
  fake.reset();
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    if (!/nexadev/.test(String(u))) return real(u);
    seen.push(new URL(String(u)));
    return new Response(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), { headers: { 'content-type': 'image/png' } });
  };
  try {
    const fields = { nickname1: 'Satu', nickname2: 'Dua', nickname3: 'Tiga', nickname4: 'Empat', nickname5: 'Lima' };
    const r = await call(tool, { cookie, body: { tool: 'fake-ff5', fields } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(r.body.link, /^data:image\/png;base64,/);
    assert.equal(seen[0].searchParams.get('nickname5'), 'Lima');
  } finally {
    global.fetch = real;
  }
});

test('fake-ffduo: memakai jalur /fakeffduo dengan dua nickname', async () => {
  fake.reset();
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    if (!/nexadev/.test(String(u))) return real(u);
    seen.push(new URL(String(u)));
    return new Response(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), { headers: { 'content-type': 'image/png' } });
  };
  try {
    const r = await call(tool, { cookie, body: { tool: 'fake-ffduo', fields: { nickname1: 'malik', nickname2: 'amba' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(seen[0].pathname, '/fakeffduo');
    assert.equal(seen[0].searchParams.get('nickname2'), 'amba');
  } finally {
    global.fetch = real;
  }
});

test('fake-ffold: username diteruskan ke /api/fakeffold', async () => {
  fake.reset();
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    if (!/nexadev/.test(String(u))) return real(u);
    seen.push(new URL(String(u)));
    return new Response(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), { headers: { 'content-type': 'image/png' } });
  };
  try {
    const r = await call(tool, { cookie, body: { tool: 'fake-ffold', fields: { username: 'malik' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(seen[0].pathname, '/api/fakeffold');
    assert.equal(seen[0].searchParams.get('username'), 'malik');
  } finally {
    global.fetch = real;
  }
});
