const test = require('node:test'), assert = require('node:assert');
require('./helpers');
const { _rateHealth: rh } = require('../api/_status');
const NOW = 1_800_000_000_000, min = 60e3;
const sum = (tools, last) => ({ days: [{ tools }], last });

test('health: banyak gagal baru saja -> down', () => {
  assert.deepEqual(rh(sum({ a: { u: 6, o: 2, e: 4 } }, { a: { ts: NOW - 5 * min } }), NOW), { a: 'down' });
});
test('health: gagal sebagian -> warn; gagal lama (>2 jam) -> diabaikan', () => {
  assert.deepEqual(rh(sum({ a: { u: 10, o: 6, e: 4 } }, { a: { ts: NOW - 60 * min } }), NOW), { a: 'warn' });
  assert.deepEqual(rh(sum({ a: { u: 10, o: 2, e: 8 } }, { a: { ts: NOW - 3 * 3600e3 } }), NOW), {});
});
test('health: sedikit gagal atau rasio kecil -> sehat; data kosong aman', () => {
  assert.deepEqual(rh(sum({ a: { u: 3, o: 2, e: 1 }, b: { u: 100, o: 90, e: 10 } }, { a: { ts: NOW }, b: { ts: NOW } }), NOW), {});
  assert.deepEqual(rh(null, NOW), {});
  assert.deepEqual(rh({ days: [], last: {} }, NOW), {});
});
test('health: tanpa catatan kegagalan terakhir tidak ditandai', () => {
  assert.deepEqual(rh(sum({ a: { u: 6, o: 2, e: 4 } }, {}), NOW), {});
});
