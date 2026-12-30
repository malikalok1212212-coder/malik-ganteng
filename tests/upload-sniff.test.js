const test = require('node:test');
const assert = require('node:assert');
const Module = require('module');
const load = Module._load; // @vercel/blob tidak perlu terpasang untuk menguji sniff
Module._load = function(r, ...a) {
  return /^@vercel\/blob/.test(r) ? { put() { } } : load.call(this, r, ...a);
};
const { sniff } = require('../api/upload');
Module._load = load;
const pad = (...a) => Buffer.concat([Buffer.from(a.flat()), Buffer.alloc(32)]);
const asc = (s, at = 0) => {
  const b = Buffer.alloc(32);
  b.write(s, at, 'ascii');
  return b;
};

test('audio dikenali', () => {
  assert.strictEqual(sniff(asc('ID3')).ext, 'mp3');
  assert.strictEqual(sniff(pad(0xff, 0xfb, 0x90)).ext, 'mp3');
  const wav = asc('RIFF');
  wav.write('WAVE', 8, 'ascii');
  assert.strictEqual(sniff(wav).ext, 'wav');
  assert.strictEqual(sniff(asc('OggS')).ext, 'ogg');
  const m4a = asc('ftyp', 4);
  m4a.write('M4A ', 8, 'ascii');
  const r = sniff(m4a);
  assert.strictEqual(r.ext, 'm4a');
  assert.ok(r.audio && !r.video);
});
test('video dan foto tetap seperti semula', () => {
  const mp4 = asc('ftyp', 4);
  mp4.write('isom', 8, 'ascii');
  const v = sniff(mp4);
  assert.strictEqual(v.ext, 'mp4');
  assert.ok(v.video);
  assert.strictEqual(sniff(pad(0xff, 0xd8, 0xff, 0xe0)).ext, 'jpg'); // JPEG tidak salah dibaca MP3
  assert.strictEqual(sniff(pad(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)).ext, 'png');
  assert.strictEqual(sniff(Buffer.alloc(32)), null);
});
