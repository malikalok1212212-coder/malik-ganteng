const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('area sentuh Favorit hanya mengikuti ikon, bukan seluruh kartu tool', () => {
  const source = fs.readFileSync(path.join(root, 'src/redesign.css'), 'utf8');
  const rule = source.match(/§ \.nxin \.tr \.trf\{([^}]*)\}/);
  assert.ok(rule, 'aturan posisi ikon Favorit ditemukan');
  assert.match(rule[1], /position:relative!important/);
  assert.doesNotMatch(rule[1], /position:static!important/);

  const built = fs.readFileSync(path.join(root, 'public/style.css'), 'utf8');
  assert.match(built, /\.nxin \.tr \.trf\{[^}]*position:relative!important/);
});
