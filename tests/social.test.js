const test = require('node:test');
const assert = require('node:assert/strict');
const { fake, call } = require('./helpers');
const auth = require('../api/_auth');
const store = require('../api/_store');
const social = require('../api/social');
const R = require('../api/_redis');
const crypto = require('node:crypto');

const todayJakarta = () => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const x = Object.fromEntries(p.map(v => [v.type, v.value])); return `${x.year}-${x.month}-${x.day}`;
};
const shiftDay = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
function cookie(sub, email, name) {
  const token = auth.sign({ sub, email, name, picture: '', exp: Math.floor(Date.now() / 1000) + 3600 });
  return 'mt_session=' + encodeURIComponent(token);
}
async function seedUser(username, email, name) {
  await store.accCreate('users', username, { username, email, salt: 'salt', hash: 'hash', created: Date.now() });
  await store.mutateUser('u:' + username, () => ({ firstSeen: Date.now(), logins: 1, email, name, dname: name, dpic: '' }));
  return { username, sub: 'u:' + username, email, name, cookie: cookie('u:' + username, email, name) };
}
const get = (action, user, query = {}) => call(social, { method: 'GET', query: { action, ...query }, cookie: user.cookie });
const post = (op, user, body = {}) => call(social, { method: 'POST', body: { op, ...body }, cookie: user.cookie });

test('daily streak memberi koin sekali sehari, menaikkan milestone, dan reset saat hari terlewat', async () => {
  fake.reset();
  const user = await seedUser('malik_01', 'malik01@example.test', 'Malik');
  const first = await post('checkin', user);
  assert.equal(first.status, 200);
  assert.equal(first.body.streak, 1);
  assert.equal(first.body.reward.total, 1);
  assert.equal(first.body.credit.coins, 1);

  const duplicate = await post('checkin', user);
  assert.equal(duplicate.status, 200);
  assert.equal(duplicate.body.duplicate, true);
  assert.equal(duplicate.body.reward.total, 0);
  assert.equal((await store.getUser(user.sub)).coin, 1);

  await store.mutateUser(user.sub, rec => { rec.streak.lastDay = shiftDay(todayJakarta(), -1); rec.streak.count = 6; return rec; });
  const milestone = await post('checkin', user);
  assert.equal(milestone.body.streak, 7);
  assert.equal(milestone.body.reward.total, 8); // 1 koin harian + bonus 7 hari
  assert.equal((await store.getUser(user.sub)).coin, 9);

  await store.mutateUser(user.sub, rec => { rec.streak.lastDay = shiftDay(todayJakarta(), -2); rec.streak.count = 15; return rec; });
  const reset = await post('checkin', user);
  assert.equal(reset.body.streak, 1);
});

test('private chat hanya menampilkan pesan pasangan, mencatat dibaca, dan menghapus pesan milik sendiri', async () => {
  fake.reset();
  const a = await seedUser('budi_01', 'budi01@example.test', 'Budi');
  const b = await seedUser('siti_02', 'siti02@example.test', 'Siti');
  const outsider = await seedUser('andi_03', 'andi03@example.test', 'Andi');

  const search = await get('search', a, { q: 'siti' });
  assert.equal(search.status, 200);
  assert.ok(search.body.users.some(x => x.username === 'siti_02'));

  const send = await post('send', a, { to: b.username, text: 'Halo 👋 ini pesan privat.' });
  assert.equal(send.status, 200, JSON.stringify(send.body));
  const thread = await get('threads', b);
  assert.equal(thread.status, 200);
  assert.equal(thread.body.threads.length, 1);
  assert.equal(thread.body.threads[0].unread, 1);

  const received = await get('messages', b, { with: a.username });
  assert.equal(received.status, 200);
  assert.equal(received.body.messages.length, 1);
  assert.equal(received.body.messages[0].text, 'Halo 👋 ini pesan privat.');
  const senderView = await get('messages', a, { with: b.username });
  assert.equal(senderView.body.messages[0].delivery, 'read');

  const deniedDelete = await post('delete-message', b, { with: a.username, id: send.body.message.id });
  assert.equal(deniedDelete.status, 403);
  const deleted = await post('delete-message', a, { with: b.username, id: send.body.message.id });
  assert.equal(deleted.status, 200);
  assert.equal((await get('messages', b, { with: a.username })).body.messages.length, 0);

  // Pihak ketiga tidak dapat membaca percakapan Budi-Siti dengan menebak username.
  const isolated = await get('messages', outsider, { with: b.username });
  assert.equal(isolated.status, 200);
  assert.equal(isolated.body.messages.length, 0);
});

test('status publik 24 jam mencatat viewers dan hanya pemilik yang dapat menghapus', async () => {
  fake.reset();
  const a = await seedUser('owner_01', 'owner01@example.test', 'Pemilik');
  const b = await seedUser('viewer_02', 'viewer02@example.test', 'Penonton');
  const created = await post('status-create', a, { text: 'Hari ini mencoba fitur status baru ✨' });
  assert.equal(created.status, 200, JSON.stringify(created.body));

  const feed = await get('statuses', b);
  assert.equal(feed.status, 200);
  const status = feed.body.statuses.find(x => x.id === created.body.status.id);
  assert.ok(status);
  assert.equal(status.text, 'Hari ini mencoba fitur status baru ✨');
  assert.equal(status.viewed, false);

  const viewed = await post('status-view', b, { id: status.id });
  assert.equal(viewed.status, 200);
  assert.equal(viewed.body.viewerCount, 1);
  const ownerFeed = await get('statuses', a);
  const own = ownerFeed.body.statuses.find(x => x.id === status.id);
  assert.equal(own.viewerCount, 1);
  assert.equal(own.viewers[0].username, b.username);

  const denied = await post('status-delete', b, { id: status.id });
  assert.equal(denied.status, 403);
  const removed = await post('status-delete', a, { id: status.id });
  assert.equal(removed.status, 200);
  assert.equal((await get('statuses', b)).body.statuses.some(x => x.id === status.id), false);
});


test('unggahan status harus punya klaim server, terikat ke pemilik dan hanya dapat dipakai sekali', async () => {
  fake.reset();
  const owner = await seedUser('media_owner', 'media-owner@example.test', 'Pemilik Media');
  const other = await seedUser('media_other', 'media-other@example.test', 'Pengguna Lain');
  const media = 'https://malik-tools.public.blob.vercel-storage.com/status/photo-test.webp';
  const key = 'mt:social:upload:' + crypto.createHash('sha256').update(media).digest('hex');
  await R.run([['SET', key, JSON.stringify({ sub: owner.sub, kind: 'image', url: media }), 'EX', 86400, 'NX']]);

  const deniedOther = await post('status-create', other, { text: 'Coba pakai media orang lain', media, kind: 'image' });
  assert.equal(deniedOther.status, 403);
  const created = await post('status-create', owner, { text: 'Foto milik sendiri', media, kind: 'image' });
  assert.equal(created.status, 200, JSON.stringify(created.body));
  const feed = await get('statuses', owner);
  assert.equal(feed.body.statuses.find(x => x.id === created.body.status.id).media, '/api/social-media?id=' + created.body.status.id);
  assert.equal(feed.body.statuses.some(x => x.media === media), false);

  await R.run([['DEL', 'mt:cd:status-create:' + owner.sub]]); // lewati jeda anti-spam agar menguji klaim sekali-pakai
  const replay = await post('status-create', owner, { text: 'Pakai ulang URL', media, kind: 'image' });
  assert.equal(replay.status, 403);
});

test('dua check-in bersamaan hanya memberi satu hadiah', async () => {
  fake.reset();
  const user = await seedUser('race_01', 'race01@example.test', 'Race Test');
  const [a, b] = await Promise.all([post('checkin', user), post('checkin', user)]);
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.equal([a, b].filter(x => !x.body.duplicate && x.body.reward.total > 0).length, 1);
  assert.equal([a, b].reduce((n, x) => n + x.body.reward.total, 0), 1);
  assert.equal((await store.getUser(user.sub)).coin, 1);
});

test('status yang melewati 24 jam dikeluarkan dari feed dan metadata dihapus', async () => {
  fake.reset();
  const owner = await seedUser('expire_01', 'expire01@example.test', 'Status Kedaluwarsa');
  const created = await post('status-create', owner, { text: 'Status ini sudah lama.' });
  assert.equal(created.status, 200);
  const id = created.body.status.id;
  const key = 'mt:social:status:data';
  const [raw] = await R.run([['HGET', key, id]]);
  const status = JSON.parse(raw);
  status.expiresAt = Date.now() - 1;
  await R.run([['HSET', key, id, JSON.stringify(status)], ['ZADD', 'mt:social:status:feed', Date.now() - 86400001, id]]);
  const feed = await get('statuses', owner);
  assert.equal(feed.body.statuses.some(x => x.id === id), false);
  const [remaining] = await R.run([['HGET', key, id]]);
  assert.equal(remaining, null);
});
