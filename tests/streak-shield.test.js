const test = require('node:test'), assert = require('node:assert');
const { fake } = require('./helpers');
const streak = require('../api/_streak'), store = require('../api/_store'), credits = require('../api/_credits');

const me = { sub: 'u:andi', email: 'andi@contoh.id', name: 'andi' }, day = 86400e3, t0 = Date.UTC(2026, 10, 1, 5);
const give = (n) => store.mutateUser(me.sub, (r) => {
  r = r || { firstSeen: t0, logins: 0, email: me.email, name: me.name };
  credits.add(r, n);
  return r;
});
const coin = async () => credits.balanceOf(await store.getUser(me.sub));
test.beforeEach(() => fake.reset());

test('pelindung: beli memotong koin saldo, maksimal 2, dan koin kurang ditolak tanpa potongan', async () => {
  let r = await streak.buyShield(me, t0);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'coin');
  await give(12);
  r = await streak.buyShield(me, t0);
  assert.equal(r.ok, true);
  assert.equal(r.shields, 1);
  assert.equal(await coin(), 12 - streak.SHIELD_COST);
  r = await streak.buyShield(me, t0);
  assert.equal(r.ok, true);
  assert.equal(r.shields, 2);
  assert.equal(await coin(), 12 - 2 * streak.SHIELD_COST);
  const before = await coin();
  r = await streak.buyShield(me, t0);
  assert.equal(r.ok, false);
  assert.equal(r.code, 'max');
  assert.equal(await coin(), before, 'penuh: koin tidak terpotong');
});

test('pelindung tidak memakai jatah gratis (hanya saldo beli)', async () => {
  const r = await streak.buyShield(me, t0); // akun baru: jatah gratis ada, saldo 0
  assert.equal(r.ok, false);
  assert.equal(r.code, 'coin');
});

test('satu hari terlewat dengan 1 pelindung: streak lanjut, pelindung terpakai; tanpa pelindung streak putus', async () => {
  await give(5);
  for (let i = 0; i < 3; i++) await streak.claim(me, t0 + i * day); // streak 3, terakhir hari ke-2
  await streak.buyShield(me, t0 + 2 * day);
  const v = await streak.status(me.sub, t0 + 4 * day); // hari ke-3 terlewat
  assert.equal(v.streak, 3, 'tampilan: streak masih hidup berkat pelindung');
  assert.equal(v.shieldWillSave, 1);
  const c = await streak.claim(me, t0 + 4 * day);
  assert.equal(c.ok, true);
  assert.equal(c.streak, 4);
  assert.equal(c.shieldUsed, 1);
  assert.equal(c.shields, 0);
  const dead = await streak.status(me.sub, t0 + 7 * day); // bolos 2 hari, pelindung habis
  assert.equal(dead.streak, 0);
});

test('bolos lebih banyak daripada pelindung: streak putus dan pelindung tidak terpakai', async () => {
  await give(5);
  await streak.claim(me, t0);
  await streak.claim(me, t0 + day);
  await streak.buyShield(me, t0 + day);
  const c = await streak.claim(me, t0 + 4 * day); // terlewat 2 hari, pelindung hanya 1
  assert.equal(c.ok, true);
  assert.equal(c.streak, 1);
  assert.equal(c.shieldUsed, 0);
  assert.equal(c.shields, 1);
});

test('pelindung boleh dibeli setelah bolos, sebelum klaim berikutnya (penyelamat streak)', async () => {
  await give(5);
  await streak.claim(me, t0);
  await streak.claim(me, t0 + day);
  assert.equal((await streak.status(me.sub, t0 + 3 * day)).streak, 0);
  await streak.buyShield(me, t0 + 3 * day);
  assert.equal((await streak.status(me.sub, t0 + 3 * day)).streak, 2);
  assert.equal((await streak.claim(me, t0 + 3 * day)).streak, 3);
});
