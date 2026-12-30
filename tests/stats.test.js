const test = require('node:test');
const assert = require('node:assert');
process.env.KV_REST_API_URL = 'http://redis.local';
process.env.KV_REST_API_TOKEN = 't';
const stats = require('../api/_stats');
const reply = (body) => async () => ({ ok: true, json: async () => body });

test('statistik tetap tampil bila sebagian perintah Redis gagal', async () => {
  global.fetch = reply(Array.from({ length: 15 }, (_, i) => (i === 1 ? { error: 'ERR contoh' } : { result: i % 2 ? 3 : [] })));
  const r = await stats.summary(7);
  assert.equal(r.days.length, 7);
  assert.equal(r.warn, 'ERR contoh');
});
test('statistik melempar penyebab asli bila semua gagal', async () => {
  global.fetch = reply(Array.from({ length: 15 }, () => ({ error: 'ERR habis' })));
  await assert.rejects(stats.summary(7), /ERR habis/);
});
