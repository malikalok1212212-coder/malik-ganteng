const test = require('node:test'), assert = require('node:assert/strict');
const { fake } = require('./helpers');
const R = require('../api/_redis'), B = require('../api/_backup');
process.env.SESSION_SECRET = 'x'.repeat(40);

test('backup: snapshot memuat hash dan string penting, lalu bisa dienkripsi dan dibuka lagi', async () => {
  await R.run([['HSET', 'mt:state:users', 'u1', JSON.stringify({ coin: 7, email: 'a@b.c' })], ['HSET', 'mt:acc:email', 'a@b.c', 'ani'], ['SET', 'mt:state:announce', '{"t":"halo"}']]);
  const snap = await B.snapshot(1766102400000);
  assert.equal(JSON.parse(snap.hashes['mt:state:users'].u1).coin, 7);
  assert.equal(snap.hashes['mt:acc:email']['a@b.c'], 'ani');
  assert.equal(snap.strings['mt:state:announce'], '{"t":"halo"}');
  const buf = B.seal(snap);
  assert.ok(!buf.toString('latin1').includes('a@b.c'), 'isi tidak boleh terbaca tanpa kunci');
  assert.deepEqual(B.open(buf), snap);
});
test('backup: kunci salah atau berkas diubah ditolak', async () => {
  const buf = B.seal({ v: 1, at: 1, hashes: {}, strings: {} });
  assert.throws(() => B.open(buf, 'kunci-lain-yang-salah'), /kunci salah/);
  const t = Buffer.from(buf);
  t[t.length - 1] ^= 1;
  assert.throws(() => B.open(t), /kunci salah|rusak/);
  assert.throws(() => B.open(Buffer.from('bukan cadangan sama sekali, hanya teks biasa panjang')), /bukan berkas cadangan/);
});
test('backup: BACKUP_KEY didahulukan dibanding SESSION_SECRET', () => {
  process.env.BACKUP_KEY = 'kunci-khusus-cadangan-123456';
  const buf = B.seal({ ok: 1 });
  assert.deepEqual(B.open(buf, 'kunci-khusus-cadangan-123456'), { ok: 1 });
  delete process.env.BACKUP_KEY;
  assert.throws(() => B.open(buf), /kunci salah/);
});
test('backup: nama berkas per hari, tidak mudah ditebak; yang disimpan 7 terbaru', () => {
  const d1 = Date.UTC(2026, 11, 18, 3), d2 = Date.UTC(2026, 11, 19, 3);
  assert.match(B.nameOf(d1), /^backup\/2026-12-18-[0-9a-f]{24}\.bin$/);
  assert.equal(B.nameOf(d1), B.nameOf(d1 + 3600e3));
  assert.notEqual(B.nameOf(d1), B.nameOf(d2));
  const list = Array.from({ length: 10 }, (_, i) => ({ url: 'u' + i, uploadedAt: new Date(Date.UTC(2026, 11, 1 + i)).toISOString() }));
  const old = B.stale(list);
  assert.deepEqual(old.map((b) => b.url).sort(), ['u0', 'u1', 'u2']);
});
test('backup: run() mengunggah lalu menghapus cadangan lama', async () => {
  const put = [], del = [];
  const blob = {
    put: async (n, b, o) => {
      put.push([n, b.length, o]);
    }, list: async () => ({ blobs: Array.from({ length: 9 }, (_, i) => ({ url: 'b' + i, uploadedAt: new Date(2026, 11, 1 + i).toISOString() })) }), del: async (u) => {
      del.push(...u);
    }
  };
  const r = await B.run(blob, Date.UTC(2026, 11, 19, 3));
  assert.equal(r.ok, true);
  assert.equal(r.pruned, 2);
  assert.deepEqual(del.sort(), ['b0', 'b1']);
  assert.equal(put[0][2].allowOverwrite, true);
  assert.match(put[0][0], /^backup\//);
});
