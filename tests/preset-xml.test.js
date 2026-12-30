const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const LINK = 'https://alightcreative.com/am/share/u/FtLpLITg8TPNKGRPEbfRMedlqWb2/p/6aiwlLN52g-bf35717c24bc7e0d';
const raw = () => ({
  status: true, creator: 'Kaze', time: '2831ms',
  result: {
    packageId: '6aiwlLN52g-bf35717c24bc7e0d', title: '#zaf ohayo - Alight Motion', description: 'This Alight Motion package contains 1 project, total 2.9 MB.',
    thumb: 'https://firebasestorage.googleapis.com/v0/b/x/o/thumb-small.jpg?alt=media',
    xml: [{ name: '9f67.xml', size: 140259, mime: 'application/xml', url: 'https://am.zervida.my.id/api/link/p/media/9f67.xml?user=u' }],
    media: [
      { name: 'lagu.mp3', size: 369520, mime: 'audio/mpeg', url: 'https://am.zervida.my.id/api/link/p/media/lagu.mp3' },
      { name: '#zaf ohayo [64D9709].png', size: 1370626, mime: 'image/png', url: 'https://am.zervida.my.id/api/link/p/media/a.png' },
      { name: 'manifest.txt', size: 200, mime: 'application/octet-stream', url: 'https://am.zervida.my.id/api/link/p/media/manifest.txt' },
      { name: 'jahat.png', size: 5, mime: 'image/png', url: 'http://tidak-aman.id/x.png' },
      { name: 'js.png', size: 5, mime: 'image/png', url: 'javascript:alert(1)' }
    ]
  },
  quota: { plan: 'pro', apikey: 'cloud_rahasia_123', limit: 10000, remaining: 9965 }
});
function mock(make) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = String(u);
    if (/api-cloud/.test(s)) {
      seen.push(s);
      return make();
    }
    return real(u);
  };
  return {
    seen, restore: () => {
      global.fetch = real;
    }
  };
}
const json = (o) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json' } });

test('preset-xml: memanggil /tools/preset-xml dengan url dan xml=0, hasil dipetakan, quota tidak bocor', async () => {
  fake.reset();
  const m = mock(() => json(raw()));
  try {
    const r = await call(tool, { cookie, body: { tool: 'preset-xml', input: LINK } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body).slice(0, 300));
    assert.match(m.seen[0], /\/tools\/preset-xml\?/);
    assert.ok(m.seen[0].includes('xml=0'));
    assert.ok(m.seen[0].includes('url=' + encodeURIComponent(LINK)));
    assert.ok(m.seen[0].includes('apikey=kunci-cloud-uji'));
    const d = r.body.data;
    assert.equal(d.judul, '#zaf ohayo - Alight Motion');
    assert.equal(d.xml.length, 1);
    assert.equal(d.xml[0].jenis, 'xml');
    assert.equal(d.xml[0].ukuran, 140259);
    assert.deepEqual(d.media.map((f) => f.jenis), ['audio', 'gambar', 'lain']);
    assert.equal(d.total_ukuran, 140259 + 369520 + 1370626 + 200);
    const s = JSON.stringify(r.body);
    assert.ok(!s.includes('cloud_rahasia_123') && !s.includes('kunci-cloud-uji'), 'kunci tidak boleh bocor');
    assert.ok(!s.includes('tidak-aman.id') && !s.includes('javascript:'), 'link non-https dibuang');
  } finally {
    m.restore();
  }
});

test('preset-xml: host selain Alight Motion ditolak tanpa memanggil provider', async () => {
  fake.reset();
  const m = mock(() => json(raw()));
  try {
    const r = await call(tool, { cookie, body: { tool: 'preset-xml', input: 'https://contoh.id/am/share/u/a/p/b' } });
    assert.equal(r.body.ok, false);
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});

test('preset-xml: tanpa file XML maupun media -> gagal dengan pesan jelas', async () => {
  fake.reset();
  const m = mock(() => json({ status: true, result: { packageId: 'x', title: 't', xml: [], media: [] } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'preset-xml', input: LINK } });
    assert.equal(r.body.ok, false);
    assert.match(r.body.error || '', /XML/);
  } finally {
    m.restore();
  }
});

test('preset-xml: provider status:false -> gagal', async () => {
  fake.reset();
  const m = mock(() => json({ status: false, error: 'Link tidak valid' }));
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'preset-xml', input: LINK } })).body.ok, false);
  } finally {
    m.restore();
  }
});

test('presetXml: hanya media tanpa XML tetap dikembalikan', () => {
  const r = raw();
  r.result.xml = [];
  const x = tool._presetXml(r);
  assert.ok(x);
  assert.equal(x.data.xml.length, 0);
  assert.equal(x.data.media.length, 3);
  assert.equal(tool._presetXml({ status: true }), null);
});
