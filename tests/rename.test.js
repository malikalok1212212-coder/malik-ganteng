const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.DEVELOPER_EMAILS = 'dev@contoh.id';
const { sign } = require('../api/_auth');
const admin = require('../api/admin');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'dev1', email: 'dev@contoh.id', name: 'Dev', iat: now, exp: now + 3600 }));
const rename = (name) => call(admin, { method: 'POST', query: { action: 'rename' }, cookie, body: { tool: 'am-preset', name } });
const names = async () => (await call(admin, { method: 'GET', query: { action: 'tools' } })).body.names;

test.beforeEach(() => fake.reset());

test('developer mengganti nama tool lalu mengembalikannya', async () => {
  assert.equal((await rename('  Preset <Keren>  ')).status, 200);
  assert.deepEqual(await names(), { 'am-preset': 'Preset Keren' });
  assert.equal((await rename('x')).status, 400);
  assert.equal((await rename('')).status, 200);
  assert.deepEqual(await names(), {});
});
