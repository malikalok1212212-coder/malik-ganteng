const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.BLOB_READ_WRITE_TOKEN = 'x';
const Module = require('module'), origLoad = Module._load;
Module._load = function (req, ...a) { if (req === '@vercel/blob') return { put: async () => ({ url: 'x' }), del: async () => {} }; if (req === '@vercel/blob/client') throw new Error('stub'); return origLoad.call(this, req, ...a); };
const up = require('../api/upload');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const V = 'https://abc123.public.blob.vercel-storage.com/uploads/video-1.mp4';
const make = async () => (await call(up, { cookie, query: { sty: 'new' }, body: { url: V, kind: 'video', format: 'asli', level: 'ringan', start: 0, dur: 20, part: 60 } })).body;

test('Story Clean: peek tidak memakai kode, get memakainya sekali saja', async () => {
  fake.reset();
  const n = await make();
  assert.equal(n.ok, true, JSON.stringify(n));
  for (let i = 0; i < 3; i++) assert.equal((await call(up, { method: 'GET', query: { sty: 'peek', code: n.code } })).body.ok, true, 'peek boleh berkali-kali');
  const g = await call(up, { method: 'GET', query: { sty: 'get', code: n.code.toLowerCase() } });
  assert.equal(g.body.ok, true);
  assert.equal(g.body.url, V);
  const again = await call(up, { method: 'GET', query: { sty: 'get', code: n.code } });
  assert.equal(again.status, 404, 'kode kedua kali ditolak');
  assert.equal((await call(up, { method: 'GET', query: { sty: 'peek', code: n.code } })).status, 404, 'peek setelah dipakai juga 404');
});

test('Story Clean: kunci bot hanya dari header, bukan dari URL', async () => {
  fake.reset();
  process.env.STC_BOT_KEY = 'rahasia';
  try {
    const n = await make();
    assert.equal((await call(up, { method: 'GET', query: { sty: 'peek', code: n.code, key: 'rahasia' } })).status, 401, 'key di query ditolak');
    assert.equal((await call(up, { method: 'GET', query: { sty: 'peek', code: n.code }, headers: { 'x-bot-key': 'salah' } })).status, 401);
    assert.equal((await call(up, { method: 'GET', query: { sty: 'get', code: n.code }, headers: { 'x-bot-key': 'rahasia' } })).body.ok, true);
  } finally { delete process.env.STC_BOT_KEY; }
});
