const test = require('node:test'), assert = require('node:assert/strict');
const csp = require('../scripts/csp');

test('CSP: skrip tidak memakai unsafe-inline, hanya hash; frame-src dibatasi', () => {
  const p = csp.policy(), d = Object.fromEntries(p.split('; ').map((x) => [x.split(' ')[0], x]));
  assert.ok(!/'unsafe-inline'/.test(d['script-src']), 'script-src tidak boleh unsafe-inline');
  assert.match(d['script-src'], /'unsafe-hashes'/);
  assert.match(d['script-src'], /'sha256-[A-Za-z0-9+/=]{43}='/);
  assert.ok(!/\shttps:(\s|$)/.test(d['frame-src']), 'frame-src tidak boleh mengizinkan semua https');
  assert.match(d['frame-src'], /youtube-nocookie\.com/);
  assert.match(d['frame-src'], /soundcloud\.com/);
  assert.match(d['frame-ancestors'], /'none'/);
  assert.match(d['object-src'], /'none'/);
});
test('CSP: vercel.json sama dengan hasil hitung dari skrip inline saat ini', () => {
  assert.equal(csp.apply(csp.policy()).same, true, 'jalankan: npm run csp');
});
test('CSP: handler inline di string JS yang memakai ${...} ditolak (tidak bisa di-hash)', () => {
  const c = csp.collect();
  assert.deepEqual(c.dynamic, []);
  assert.ok(c.texts.includes('this.remove()'));
});
