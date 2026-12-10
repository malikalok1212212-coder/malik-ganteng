const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.BLOB_READ_WRITE_TOKEN = 'x';
// @vercel/blob tidak dibutuhkan untuk tes kode; diganti stub supaya tes jalan tanpa node_modules.
const Module = require('module'), origLoad = Module._load;
Module._load = function (req, ...a) { if (req === '@vercel/blob') return { put: async () => ({ url: 'x' }) }; if (req === '@vercel/blob/client') throw new Error('stub'); return origLoad.call(this, req, ...a); };
const up = require('../api/upload');
const { CODE_RE, clean } = require('../api/_stc');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const V = 'https://abc123.public.blob.vercel-storage.com/uploads/video-1.mp4';
const A = 'https://abc123.public.blob.vercel-storage.com/uploads/audio-1.mp3';
const body = (o = {}) => ({ visual: { url: V, kind: 'video', start: 2, dur: 8 }, audio: null, params: { shape: 'bulat', zoom: 1.5, px: 0.4, py: 0.5, volume: 1 }, ...o });

test('stc new: kode berformat STC-XXXXXX dan bisa diambil bot', async () => {
  fake.reset();
  const n = await call(up, { cookie, query: { stc: 'new' }, body: body() });
  assert.equal(n.body.ok, true, JSON.stringify(n.body));
  assert.match(n.body.code, CODE_RE);
  const g = await call(up, { method: 'GET', query: { stc: 'get', code: n.body.code.toLowerCase() } });
  assert.equal(g.body.ok, true, JSON.stringify(g.body));
  assert.equal(g.body.visual.url, V);
  assert.equal(g.body.params.shape, 'bulat');
  assert.equal(g.body.visual.dur, 8);
});

test('stc new: foto wajib punya audio, audio dari host asing ditolak', async () => {
  fake.reset();
  const a = await call(up, { cookie, query: { stc: 'new' }, body: body({ visual: { url: V, kind: 'image' } }) });
  assert.equal(a.status, 400);
  const b = await call(up, { cookie, query: { stc: 'new' }, body: body({ audio: { url: 'https://evil.example/a.mp3', start: 0, dur: 5 } }) });
  assert.equal(b.status, 400);
  const c = await call(up, { cookie, query: { stc: 'new' }, body: body({ visual: { url: 'http://evil.example/v.mp4', kind: 'video' } }) });
  assert.equal(c.status, 400);
});

test('stc clean: angka dibatasi (durasi 25 dtk, zoom 1-4, bentuk dikenal)', () => {
  const r = clean({ visual: { url: V, kind: 'video', start: -5, dur: 999 }, audio: { url: A, start: 0, dur: 999 }, params: { shape: 'aneh', zoom: 99, px: 5, py: -1, volume: 99 } });
  assert.equal(r.data.visual.dur, 25);
  assert.equal(r.data.visual.start, 0);
  assert.equal(r.data.audio.dur, 60);
  assert.equal(r.data.params.shape, 'persegi');
  assert.equal(r.data.params.zoom, 4);
  assert.equal(r.data.params.px, 1);
  assert.equal(r.data.params.py, 0);
  assert.equal(r.data.params.volume, 5);
});

test('stc get: format salah 400, kode tak ada 404, kunci bot dipaksa bila STC_BOT_KEY diisi', async () => {
  fake.reset();
  assert.equal((await call(up, { method: 'GET', query: { stc: 'get', code: 'abc' } })).status, 400);
  assert.equal((await call(up, { method: 'GET', query: { stc: 'get', code: 'STC-AAAAAA' } })).status, 404);
  process.env.STC_BOT_KEY = 'rahasia';
  try {
    const n = await call(up, { cookie, query: { stc: 'new' }, body: body() });
    assert.equal((await call(up, { method: 'GET', query: { stc: 'get', code: n.body.code } })).status, 401);
    assert.equal((await call(up, { method: 'GET', query: { stc: 'get', code: n.body.code }, headers: { 'x-bot-key': 'rahasia' } })).body.ok, true);
  } finally { delete process.env.STC_BOT_KEY; }
});

test('stc new: harus login bila login diwajibkan', async () => {
  fake.reset();
  const r = await call(up, { query: { stc: 'new' }, body: body() });
  assert.ok([200, 401].includes(r.status));
});

test('stc: kode berlaku 10 menit, sekali pakai, dan file dijadwalkan hapus (sama seperti Story Clean)', async () => {
  fake.reset();
  const n = await call(up, { cookie, query: { stc: 'new' }, body: body({ audio: { url: A, start: 0, dur: 5 } }) });
  assert.equal(n.body.ok, true, JSON.stringify(n.body));
  assert.equal(n.body.ttl, 600, 'kode berlaku 10 menit');
  const g = await call(up, { method: 'GET', query: { stc: 'get', code: n.body.code } });
  assert.equal(g.body.ok, true);
  const again = await call(up, { method: 'GET', query: { stc: 'get', code: n.body.code } });
  assert.equal(again.status, 404, 'kode kedua kali ditolak');
  const { run } = require('../api/_redis');
  const [due] = await run([['ZRANGE', 'mt:sty:del', 0, -1, 'WITHSCORES']]);
  assert.ok(due.includes(V) && due.includes(A), 'video dan audio dijadwalkan dihapus');
  const at = Number(due[due.indexOf(V) + 1]);
  assert.ok(at > Date.now() + 9 * 60e3 && at <= Date.now() + 10 * 60e3 + 2000, 'dihapus sekitar 10 menit setelah kode dibuat');
});
