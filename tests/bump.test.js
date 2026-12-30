const test = require('node:test'), assert = require('node:assert');
const { rewrite, versions, run } = require('../scripts/bump');

test('bump: versi dari isi berkas, modul lazy ikut versi core, hasil idempoten', () => {
  const v = versions();
  const t = '<link href="/style.css?v=1"><script src="/js/core.js?v=2"></script><script src="/js/ui.js?v=3"></script><img src="/icon-192.png?v=501"><i>/js/tools.js?v=4</i>';
  const a = rewrite(t, v);
  assert.ok(a.includes('/style.css?v=' + v.css));
  assert.ok(a.includes('/js/core.js?v=' + v.bundle) && a.includes('/js/tools.js?v=' + v.bundle));
  assert.ok(a.includes('/js/ui.js?v=' + v.ui));
  assert.ok(a.includes('/icon-192.png?v=501'), 'ikon tidak disentuh');
  assert.equal(rewrite(a, v), a);
  assert.match(v.css, /^\d+$/);
});

test('bump: versi bundle berupa angka berurutan sama dengan core.js di index.html', () => {
  const fs = require('fs'), path = require('path');
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.equal(versions().bundle, /\/js\/core\.js\?v=(\d+)/.exec(html)[1]);
  assert.ok(Number(versions().bundle) < 100000, 'bukan hash panjang (ditampilkan di halaman Info)');
});

test('bump: repo saat ini tidak punya versi basi', () => {
  assert.deepEqual(run(true), []);
});
