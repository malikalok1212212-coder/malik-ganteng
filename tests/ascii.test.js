// Tes fungsi murni pembantu ASCII Art dan kerangka tool (png-ke-ascii, mp4-ke-ascii, lagu-card) di public/js/tools.js.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'tools.js'), 'utf8');
const a = src.indexOf('/* Pembantu tool ASCII Art'), b = src.indexOf('const TOOLS_FULL=[');
const ctx = vm.createContext({ document: { createElement: () => ({ getContext: () => ({}) }) } });
vm.runInContext(src.slice(a, b) + ';this.H={ascRamp,ascMake,ascHtml,ASC_RAMPS,ASC_PRE};', ctx);
const H = ctx.H, O = (o) => Object.assign({ light: false, con: 1, bri: 0, sharp: 0, inv: false, dith: false }, o);
const px = (...v) => {
  const d = new Uint8ClampedArray(v.length * 4);
  v.forEach((x, i) => {
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = x;
    d[i * 4 + 3] = 255
  });
  return d
};

test('ramp: kustom disaring dan selalu diawali spasi', () => {
  assert.deepStrictEqual([...H.ascRamp('kustom', '  .o@ ')], [' ', '.', 'o', '@']);
  assert.deepStrictEqual([...H.ascRamp('kustom', '')], [' ', '.', ':', '#']);
  assert.strictEqual(H.ascRamp('std').join(''), H.ASC_RAMPS.std);
  assert.strictEqual(H.ascRamp('tidak-ada').join(''), H.ASC_RAMPS.std);
});
test('ascMake: latar gelap, terang jadi padat; latar terang dan balik membalik', () => {
  const r = H.ascRamp('std'), d = px(0, 255);
  assert.deepStrictEqual([...H.ascMake(d, 2, 1, r, O({}))], [' @']);
  assert.deepStrictEqual([...H.ascMake(d, 2, 1, r, O({ light: true }))], ['@ ']);
  assert.deepStrictEqual([...H.ascMake(d, 2, 1, r, O({ inv: true }))], ['@ ']);
  assert.deepStrictEqual([...H.ascMake(d, 2, 1, r, O({ light: true, inv: true }))], [' @']);
});
test('ascMake: kecerahan dan kontras menggeser hasil', () => {
  const r = H.ascRamp('std'), d = px(100);
  const base = H.ascMake(d, 1, 1, r, O({}))[0], terang = H.ascMake(d, 1, 1, r, O({ bri: .4 }))[0];
  assert.ok(r.indexOf(terang) > r.indexOf(base));
});
test('ascMake: dithering hanya memakai karakter ramp dan menjaga ukuran', () => {
  const r = H.ascRamp('std'), w = 16, h = 8, v = [];
  for (let i = 0; i < w * h; i++) v.push(Math.round(i / (w * h) * 255));
  const lines = H.ascMake(px(...v), w, h, r, O({ dith: true, sharp: 1 }));
  assert.strictEqual(lines.length, h);
  for (const l of lines) {
    assert.strictEqual(l.length, w);
    for (const c of l) assert.ok(r.includes(c))
  }
});
test('ascHtml: karakter khusus di-escape dan mode warna memberi span', () => {
  const html = H.ascHtml(['<&>'], px(255, 255, 255), 3, { light: false, mode: 'bw' });
  assert.ok(html.includes('&lt;&amp;&gt;') && !html.includes('<&>'));
  const w = H.ascHtml(['@ '], new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 255]), 2, { light: false, mode: 'warna' });
  assert.ok(w.includes('<span style="color:#ff0000">@</span>'));
});
test('gaya cepat: semua kunci kontrol ada dan nilainya valid', () => {
  for (const [n, p] of Object.entries(H.ASC_PRE)) {
    assert.ok(['std', 'detail', 'halus', 'blok', 'biner'].includes(p.pr), n);
    assert.ok(['bw', 'hijau', 'warna'].includes(p.pm), n)
  }
});
test('tool terdaftar: PNG, MP4, dan Lagu Card punya kontrol penting', () => {
  for (const id of ['png-ke-ascii', 'mp4-ke-ascii', 'lagu-card']) assert.ok(src.includes("{id:'" + id + "'"), id);
  const lagu = src.slice(src.indexOf("{id:'lagu-card'"), src.indexOf("{id:'watermark-foto'"));
  for (const k of ['id="lt"', 'id="lz"', 'id="lq"', 'id="lsy"', 'id="pp"', 'id="lif"']) assert.ok(lagu.includes(k), k);
  assert.ok(lagu.includes("spotify") && lagu.includes("terang"));
});
