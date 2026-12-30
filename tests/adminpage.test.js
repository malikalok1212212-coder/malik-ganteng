const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const { fake, call } = require('./helpers');
process.env.DEVELOPER_EMAILS = 'dev@contoh.id';
const { sign } = require('../api/_auth');
const admin = require('../api/admin');

const cookieFor = (sub, email, name) => {
  const now = Math.floor(Date.now() / 1000);
  return 'mt_session=' + encodeURIComponent(sign({ sub, email, name, iat: now, exp: now + 3600 }));
};
const page = (cookie, method = 'GET') => call(admin, { method, query: { page: '1' }, cookie });

test.beforeEach(() => fake.reset());

test('halaman admin tidak ada di public/ (tidak disajikan CDN ke siapa pun)', () => {
  assert.equal(fs.existsSync(path.join(__dirname, '..', 'public', 'admin.html')), false);
  assert.equal(fs.existsSync(path.join(__dirname, '..', 'private', 'admin.html')), true);
});

test('tamu dan pengguna biasa mendapat 404 polos', async () => {
  for (const cookie of [undefined, cookieFor('u1', 'rina@contoh.id', 'Rina')]) {
    const r = await page(cookie);
    assert.equal(r.status, 404);
    assert.equal(r.body, 'Not Found');
    assert.ok(!/Panel Developer/.test(String(r.body)));
  }
});

test('developer mendapat HTML panel, tanpa cache dan noindex', async () => {
  const r = await page(cookieFor('dev1', 'dev@contoh.id', 'Dev'));
  assert.equal(r.status, 200);
  assert.match(r.headers['content-type'], /text\/html/);
  assert.match(r.headers['cache-control'], /no-store/);
  assert.match(r.headers['x-robots-tag'], /noindex/);
  assert.match(String(r.body), /Panel Developer/);
});

test('metode selain GET/HEAD ditolak 404', async () => {
  const r = await page(cookieFor('dev1', 'dev@contoh.id', 'Dev'), 'POST');
  assert.equal(r.status, 404);
});

test('vercel.json: admin lewat fungsi, tanpa redirect /panel yang membocorkan rute', () => {
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
  assert.ok(v.rewrites.some((x) => x.source === '/admin/:path*' && x.destination === '/api/admin?page=1'));
  assert.ok(!JSON.stringify(v).includes('panel'));
  assert.equal(v.functions['api/admin.js'].includeFiles, 'private/**');
});
