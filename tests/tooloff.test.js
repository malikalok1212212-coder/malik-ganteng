const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.DEVELOPER_EMAILS = 'dev@contoh.id';
const { sign } = require('../api/_auth');
const admin = require('../api/admin');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'dev1', email: 'dev@contoh.id', name: 'Dev', iat: now, exp: now + 3600 }));

test.beforeEach(() => fake.reset());

test('developer bisa menonaktifkan tool yang berjalan di browser', async () => {
  const r = await call(admin, { cookie, query: { action: 'toggle' }, body: { tools: ['otp-tester'], off: true } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const t = await call(admin, { method: 'GET', query: { action: 'tools' } });
  assert.deepEqual(t.body.off, ['otp-tester']);
  assert.ok(t.body.server.includes('ambulk') && !t.body.server.includes('otp-tester'));
});

test('toggle menolak id yang bentuknya tidak wajar', async () => {
  const r = await call(admin, { cookie, query: { action: 'toggle' }, body: { tools: ['__off'], off: true } });
  assert.equal(r.status, 400);
});
