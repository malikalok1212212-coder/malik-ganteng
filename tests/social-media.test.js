const test = require('node:test');
const assert = require('node:assert/strict');
const { fake, call } = require('./helpers');
const auth = require('../api/_auth');
const store = require('../api/_store');
const R = require('../api/_redis');
const mediaProxy = require('../api/social-media');

test.beforeEach(() => fake.reset());
function userCookie(sub, email = 'media-viewer@example.test') {
  const token = auth.sign({ sub, email, name: 'Media Viewer', picture: '', exp: Math.floor(Date.now() / 1000) + 3600 });
  return 'mt_session=' + encodeURIComponent(token);
}

 test('proxy media status mewajibkan sesi dan meneruskan byte-range untuk pengguna login', async () => {
  const sub = 'u:media_viewer';
  await store.mutateUser(sub, () => ({ firstSeen: Date.now(), logins: 1, email: 'media-viewer@example.test' }));
  const url = 'https://malik.public.blob.vercel-storage.com/status/demo.webp';
  const id = 'abc123xyz';
  await R.run([['HSET', 'mt:social:status:data', id, JSON.stringify({ id, author: 'u:status_owner', media: url, kind: 'image', expiresAt: Date.now() + 3600000 })]]);

  const anonymous = await call(mediaProxy, { method: 'GET', query: { id } });
  assert.equal(anonymous.status, 401);

  const originalFetch = global.fetch;
  let forwardedRange = '';
  global.fetch = async (target, options) => {
    if (String(target) === url) {
      forwardedRange = options.headers.Range || '';
      return {
        status: 206,
        headers: { get: name => ({ 'content-type': 'image/webp', 'content-length': '4', 'content-range': 'bytes 0-3/10', 'accept-ranges': 'bytes' }[String(name).toLowerCase()] || null) },
        arrayBuffer: async () => { const b = Buffer.from([1, 2, 3, 4]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); }
      };
    }
    return originalFetch(target, options);
  };
  try {
    const response = await call(mediaProxy, { method: 'GET', query: { id }, headers: { range: 'bytes=0-3' }, cookie: userCookie(sub) });
    assert.equal(response.status, 206);
    assert.equal(response.headers['content-type'], 'image/webp');
    assert.equal(response.headers['cache-control'], 'private, max-age=60');
    assert.equal(response.headers['content-range'], 'bytes 0-3/10');
    assert.equal(response.body.length, 4);
    assert.equal(forwardedRange, 'bytes=0-3');
  } finally { global.fetch = originalFetch; }
});

test('proxy menolak status yang sudah kedaluwarsa', async () => {
  const sub = 'u:media_viewer';
  await store.mutateUser(sub, () => ({ firstSeen: Date.now(), logins: 1, email: 'media-viewer@example.test' }));
  const id = 'expired99';
  await R.run([['HSET', 'mt:social:status:data', id, JSON.stringify({ id, author: 'u:status_owner', media: 'https://malik.public.blob.vercel-storage.com/status/old.webp', expiresAt: Date.now() - 1 })]]);
  const response = await call(mediaProxy, { method: 'GET', query: { id }, cookie: userCookie(sub) });
  assert.equal(response.status, 404);
});
