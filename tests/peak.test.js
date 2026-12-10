const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));

function mock(make) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = String(u);
    if (/api-cloud/.test(s)) { seen.push(s); return make(); }
    return real(u);
  };
  return { seen, restore: () => { global.fetch = real; } };
}
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000001e221bc330000000049454e44ae426082', 'hex');

test('peak: teks + opsi dikirim ke /maker/peak dan gambar PNG biner dibaca sebagai hasil', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'peak', fields: { text: 'Seberapa Peak Malik Tools?', channel: 'Malik', views: '1,2 jt', time: '2 hari lalu' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(m.seen.length, 1);
    assert.match(m.seen[0], /\/maker\/peak\?/);
    const q = new URL(m.seen[0]).searchParams;
    assert.equal(q.get('text'), 'Seberapa Peak Malik Tools?');
    assert.equal(q.get('channel'), 'Malik');
    assert.equal(q.get('views'), '1,2 jt');
    assert.equal(q.get('time'), '2 hari lalu');
    assert.ok(!JSON.stringify(r.body).includes('kunci-cloud-uji'));
  } finally { m.restore(); }
});

test('peak: hanya teks (opsional dikosongkan) tetap jalan', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'peak', fields: { text: 'Kok bisa?' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.ok(!/channel=|views=|time=/.test(m.seen[0]));
  } finally { m.restore(); }
});

test('peak: teks kosong ditolak sebelum memanggil provider', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'peak', fields: { text: '' } } });
    assert.equal(r.body.ok, false);
    assert.equal(m.seen.length, 0);
  } finally { m.restore(); }
});

test('peak: status:false dari provider -> gagal dengan pesan error', async () => {
  fake.reset();
  const m = mock(() => new Response(JSON.stringify({ status: false, error: 'text wajib diisi' }), { status: 200, headers: { 'content-type': 'application/json' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'peak', fields: { text: 'tes' } } });
    assert.equal(r.body.ok, false);
  } finally { m.restore(); }
});

const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42'), Buffer.alloc(40)]);
test('lirik-code: judul dikirim dengan format=mp4, video biner dibaca sebagai hasil', async () => {
  fake.reset();
  const m = mock(() => new Response(MP4, { status: 200, headers: { 'content-type': 'video/mp4' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'lirik-code', fields: { title: 'meu amor', duration: '30', fade: '2.5' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(r.body.link, /^data:video\/mp4;base64,/);
    const q = new URL(m.seen[0]).searchParams;
    assert.match(m.seen[0], /\/maker\/lirikcode\?/);
    assert.equal(q.get('title'), 'meu amor'); assert.equal(q.get('format'), 'mp4'); assert.equal(q.get('fade'), '2.5');
    assert.ok(!JSON.stringify(r.body).includes('kunci-cloud-uji'));
  } finally { m.restore(); }
});
test('lirik-code: tanpa judul dan audio, atau durasi di luar 5-60, ditolak', async () => {
  fake.reset();
  const m = mock(() => new Response(MP4, { status: 200, headers: { 'content-type': 'video/mp4' } }));
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'lirik-code', fields: { duration: '30' } } })).body.ok, false);
    assert.equal((await call(tool, { cookie, body: { tool: 'lirik-code', fields: { title: 'x', duration: '99' } } })).body.ok, false);
    assert.equal((await call(tool, { cookie, body: { tool: 'lirik-code', fields: { audio: 'https://cdn.contoh.id/a.mp3' } } })).body.ok, true);
    assert.equal(m.seen.length, 1);
  } finally { m.restore(); }
});

test('likemenu: username + mediaUrl TikTok dikirim ke /maker/likemenu dengan json=0, PNG biner dibaca sebagai hasil', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'likemenu', fields: { username: 'malikamprembio', mediaUrl: 'https://vt.tiktok.com/ZSG8tdXnP/', ratio: 'portrait' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(m.seen.length, 1);
    assert.match(m.seen[0], /\/maker\/likemenu\?/);
    const q = new URL(m.seen[0]).searchParams;
    assert.equal(q.get('username'), 'malikamprembio');
    assert.equal(q.get('mediaUrl'), 'https://vt.tiktok.com/ZSG8tdXnP/');
    assert.equal(q.get('ratio'), 'portrait');
    assert.equal(q.get('json'), '0');
    assert.equal(q.get('apikey'), 'kunci-cloud-uji');
    assert.match(r.body.link, /^data:image\/png;base64,/);
  } finally { m.restore(); }
});

test('likemenu: video MP4 biner dibaca sebagai hasil', async () => {
  fake.reset();
  const MP4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypisom'), Buffer.alloc(32)]);
  const m = mock(() => new Response(MP4, { status: 200, headers: { 'content-type': 'video/mp4' } }));
  try {
    const r = await call(tool, { cookie, body: { tool: 'likemenu', fields: { username: '@malik' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(r.body.link, /^data:video\/mp4;base64,/);
  } finally { m.restore(); }
});

test('likemenu: tanpa username, username aneh, atau warna salah ditolak sebelum memanggil provider', async () => {
  fake.reset();
  const m = mock(() => new Response(PNG, { status: 200, headers: { 'content-type': 'image/png' } }));
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'likemenu', fields: {} } })).body.ok, false);
    assert.equal((await call(tool, { cookie, body: { tool: 'likemenu', fields: { username: 'a b!' } } })).body.ok, false);
    assert.equal((await call(tool, { cookie, body: { tool: 'likemenu', fields: { username: 'malik', color: '#zzz' } } })).body.ok, false);
    assert.equal(m.seen.length, 0);
  } finally { m.restore(); }
});
