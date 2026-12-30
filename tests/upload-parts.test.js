// Menguji uploadParts (core.js) dengan XMLHttpRequest tiruan: melanjutkan bagian tersimpan, membatalkan, dan kegagalan sebagian.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'core.js'), 'utf8');
const a = src.indexOf('function xhrPart('), b = src.indexOf('// POST JSON dengan ulang otomatis');
const code = src.slice(a, b);

function run(behave) {
  const calls = [];
  class X {
    constructor() {
      this.upload = {};
      this.status = 200;
      this.responseText = '';
    }
    open(m, u) {
      this.u = u;
    } setRequestHeader() { }
    abort() {
      setTimeout(() => this.onabort && this.onabort(), 0);
    }
    send(body) {
      const i = +/[?&]i=(\d+)/.exec(this.u)[1];
      calls.push(i);
      setTimeout(() => behave(this, i), 1);
    }
  }
  const ctx = { XMLHttpRequest: X, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, Array, Promise, JSON };
  vm.createContext(ctx);
  vm.runInContext(code + ';this.uploadParts=uploadParts;', ctx);
  return { up: ctx.uploadParts, calls };
}
const ok = (x, i) => {
  x.status = 200;
  x.responseText = JSON.stringify({ ok: true, url: 'https://a.public.blob.vercel-storage.com/p' + i });
  x.onload();
};
const blob = (mb) => ({ size: mb * 1024 * 1024, slice: (s, e) => ({ size: e - s }) });

test('semua bagian terunggah', async () => {
  const { up, calls } = run(ok);
  const r = await up(blob(10), '', null, null);
  assert.ok(r.ok);
  assert.strictEqual(r.urls.length, 3);
  assert.deepStrictEqual(calls.sort(), [0, 1, 2]);
});
test('melanjutkan: bagian tersimpan tidak dikirim ulang', async () => {
  const { up, calls } = run(ok);
  const have = ['u0', 'u1', undefined];
  const r = await up(blob(10), '', null, null, { have });
  assert.ok(r.ok);
  assert.deepStrictEqual(calls, [2]);
  assert.strictEqual(r.urls[0], 'u0');
});
test('gagal fatal mengembalikan bagian yang sudah masuk', async () => {
  const { up } = run((x, i) => {
    if (i === 1) {
      x.status = 413;
      x.responseText = JSON.stringify({ ok: false, error: 'Terlalu besar' });
      x.onload();
    } else ok(x, i);
  });
  const r = await up(blob(10), '', null, null);
  assert.ok(!r.ok);
  assert.strictEqual(r.code, 413);
  assert.ok(r.urls.some(Boolean));
});
test('Batal menghentikan unggahan', async () => {
  const ctl = { stop: false, xhrs: new Set() };
  const { up } = run(() => { }); // tidak pernah selesai sendiri
  const p = up(blob(10), '', null, null, { ctl });
  setTimeout(() => {
    ctl.stop = true;
    ctl.xhrs.forEach((x) => x.abort());
  }, 20);
  const r = await p;
  assert.ok(!r.ok);
  assert.ok(r.cancelled);
});
