const test = require('node:test');
const assert = require('node:assert');
const { clean } = require('../api/_sty');
const U = (n) => 'https://abc123.public.blob.vercel-storage.com/uploads/part-' + n + '.bin';

test('Story Clean: video per bagian diterima dan url pertama jadi url utama', () => {
  const r = clean({ parts: [U(1), U(2), U(3)], kind: 'video', dur: 4000, start: 0 });
  assert.ok(!r.error);
  assert.deepStrictEqual(r.data.parts, [U(1), U(2), U(3)]);
  assert.strictEqual(r.data.url, U(1));
  assert.strictEqual(r.data.dur, 4000, 'durasi tidak lagi dibatasi 180 detik');
});
test('Story Clean: bagian dari host lain ditolak', () => {
  assert.ok(clean({ parts: [U(1), 'https://evil.example.com/x.bin'], kind: 'video' }).error);
  assert.ok(clean({ parts: [], kind: 'video' }).error);
  assert.ok(clean({ parts: Array.from({ length: 61 }, (_, i) => U(i)), kind: 'video' }).error);
});
test('Story Clean: url tunggal (foto) tetap jalan', () => {
  const r = clean({ url: U(9), kind: 'image' });
  assert.ok(!r.error);
  assert.strictEqual(r.data.parts, undefined);
});
