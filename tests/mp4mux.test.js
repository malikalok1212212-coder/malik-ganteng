// Tes muxer MP4 (mp4Mux) dan penganalisis equalizer (wcBands) di public/js/tools.js: struktur kotak, offset sampel, durasi.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'tools.js'), 'utf8');
const a = src.indexOf('/*MP4WC_START*/'), b = src.indexOf('/*MP4WC_END*/');
assert.ok(a > 0 && b > a, 'blok MP4WC ada');
const ctx = vm.createContext({ Blob });
vm.runInContext(src.slice(a, b) + ';this.H={mp4Mux,wcBands};', ctx);
const H = ctx.H;

const boxes = (u8, s = 0, e = u8.length) => {
  const o = [];
  for (let p = s; p < e;) {
    const n = new DataView(u8.buffer, u8.byteOffset + p, 4).getUint32(0);
    o.push({ t: String.fromCharCode(...u8.subarray(p + 4, p + 8)), s: p, e: p + n });
    p += n
  }
  return o
};
const find = (u8, box, t) => boxes(u8, box.s + 8, box.e).find((x) => x.t === t);

test('mp4Mux: ftyp, moov di depan, mdat; durasi dan offset sampel benar', async () => {
  const v = Array.from({ length: 30 }, (_, i) => ({ d: new Uint8Array(10 + i).fill(i + 1), k: i % 15 === 0 }));
  const au = Array.from({ length: 46 }, (_, i) => ({ d: new Uint8Array(5).fill(200 + (i % 50)) }));
  const blob = ctx.H.mp4Mux({ w: 320, h: 240, ts: 30000, dur: 1000, desc: Uint8Array.of(1, 2, 3, 4), s: v }, { sr: 48000, dur: 1024, desc: Uint8Array.of(17, 144), br: 160000, s: au });
  const u8 = new Uint8Array(await blob.arrayBuffer());
  const top = boxes(u8);
  assert.deepStrictEqual(top.map((x) => x.t), ['ftyp', 'moov', 'mdat']);
  const moov = top[1], mdat = top[2], mvhd = find(u8, moov, 'mvhd'), dv = new DataView(u8.buffer);
  assert.strictEqual(dv.getUint32(mvhd.s + 24), 1000, 'durasi film 1000 ms (30 frame @30 fps)');
  const traks = boxes(u8, moov.s + 8, moov.e).filter((x) => x.t === 'trak');
  assert.strictEqual(traks.length, 2);
  // stco trek video: sampel pertama tepat di awal isi mdat, berisi byte 1
  const stbl = (tk) => find(u8, find(u8, find(u8, find(u8, tk, 'mdia'), 'minf'), 'stbl'), 'stbl') || find(u8, find(u8, find(u8, tk, 'mdia'), 'minf'), 'stbl');
  const st = stbl(traks[0]), stco = find(u8, st, 'stco');
  assert.strictEqual(dv.getUint32(stco.s + 12), 30);
  const first = dv.getUint32(stco.s + 16);
  assert.strictEqual(first, mdat.s + 8);
  assert.strictEqual(u8[first], 1);
  const stss = find(u8, st, 'stss');
  assert.strictEqual(dv.getUint32(stss.s + 12), 2, 'dua keyframe');
  assert.strictEqual(mdat.e, u8.length);
});

test('mp4Mux: tanpa frame ditolak, tanpa audio hanya satu trek', async () => {
  assert.throws(() => H.mp4Mux({ w: 2, h: 2, ts: 1000, dur: 1000, desc: Uint8Array.of(1), s: [] }, null));
  const blob = H.mp4Mux({ w: 2, h: 2, ts: 1000, dur: 1000, desc: Uint8Array.of(1), s: [{ d: Uint8Array.of(9), k: true }] }, null);
  const u8 = new Uint8Array(await blob.arrayBuffer()), moov = boxes(u8)[1];
  assert.strictEqual(boxes(u8, moov.s + 8, moov.e).filter((x) => x.t === 'trak').length, 1);
});

test('wcBands: nada rendah menyalakan pita bass, nada tinggi pita atas', () => {
  const sr = 48000, N = sr, L = new Float32Array(N);
  for (let i = 0; i < N; i++) L[i] = .6 * Math.sin(2 * Math.PI * 100 * i / sr) + (i > sr / 2 ? .3 * Math.sin(2 * Math.PI * 5000 * i / sr) : 0);
  const pc = { L, R: L, off: 0, sr }, prev = new Float32Array(512);
  let lo;
  for (let k = 0; k < 6; k++) lo = H.wcBands(pc, .25, prev);
  assert.ok(lo[0] > .9 && lo[4] < .02, 'hanya bass');
  let hi;
  for (let k = 0; k < 6; k++) hi = H.wcBands(pc, .75, prev);
  assert.ok(hi[4] > .05, 'pita atas menyala setelah nada tinggi masuk');
});
