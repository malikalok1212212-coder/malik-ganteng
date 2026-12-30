const test = require('node:test');
const assert = require('node:assert');
const { nxAutotrace } = require('../api/_toolkit');
test('autotrace: ambil link XML dan SVG, tolak balasan rusak', () => {
  const x = nxAutotrace({ status: true, download: 'https://a.id/x', svg: 'https://a.id/s' });
  assert.equal(x.data.xml, 'https://a.id/x');
  assert.equal(x.link, 'https://a.id/s');
  assert.equal(nxAutotrace({ status: false }), null);
  assert.equal(nxAutotrace({ status: true, download: 'javascript:1', svg: 'https://a.id/s' }), null);
});
