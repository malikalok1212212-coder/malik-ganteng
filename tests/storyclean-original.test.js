// Story Clean mode kualitas asli: rencana encode murni (tanpa ffmpeg), supaya video tidak dikompres dan ukuran MB tetap sama.
const test = require('node:test');
const assert = require('node:assert/strict');

const info = (v, a, fmt) => ({ streams: [Object.assign({ codec_type: 'video', width: 1080, height: 1920, pix_fmt: 'yuv420p' }, v), ...(a === null ? [] : [Object.assign({ codec_type: 'audio', codec_name: 'aac', bit_rate: '128000' }, a)])], format: Object.assign({ duration: '10', bit_rate: '6128000' }, fmt) });

test('H.264 8-bit: disalin apa adanya (tanpa encode ulang)', async () => {
  const { planOriginal, argsOriginal } = await import('../bot/storyclean.js');
  const p = planOriginal(info({ codec_name: 'h264', bit_rate: '6000000' }, {}), 7_660_000);
  assert.equal(p.videoCopy, true); assert.equal(p.audioCopy, true);
  const a = argsOriginal(p, 'in', 'out.mp4');
  assert.ok(a.join(' ').includes('-c:v copy') && a.join(' ').includes('-c:a copy'));
  assert.ok(!a.includes('libx264') && !a.includes('-vf') && !a.includes('-filter_complex'));
});

test('HEVC SDR: di-encode H.264 dengan bitrate video sama, resolusi dan fps asli', async () => {
  const { planOriginal, argsOriginal } = await import('../bot/storyclean.js');
  const p = planOriginal(info({ codec_name: 'hevc', pix_fmt: 'yuv420p', bit_rate: '9000000' }, {}), 11_500_000, { keepHevc: false, boost: 1 });
  assert.equal(p.videoCopy, false); assert.equal(p.vb, 9000);
  const a = argsOriginal(p, 'in', 'out.mp4', { pass: 2, log: 'l' });
  assert.ok(a.includes('libx264') && a.includes('9000k'));
  assert.ok(!a.some((x) => /scale|fps=/.test(x)), 'tidak boleh mengubah ukuran atau fps');
});

test('HDR (HLG) disalin supaya warna tidak rusak; HEVC bisa dipertahankan lewat opsi', async () => {
  const { planOriginal } = await import('../bot/storyclean.js');
  assert.equal(planOriginal(info({ codec_name: 'hevc', pix_fmt: 'yuv420p10le', color_transfer: 'arib-std-b67', bit_rate: '9000000' }, {}), 1e7).videoCopy, true);
  assert.equal(planOriginal(info({ codec_name: 'hevc', bit_rate: '9000000' }, {}), 1e7, { keepHevc: true }).videoCopy, true);
});

test('audio non-MP4 (opus) di-encode AAC; tanpa audio tidak ada map audio; tanpa video = null', async () => {
  const { planOriginal, argsOriginal } = await import('../bot/storyclean.js');
  const p = planOriginal(info({ codec_name: 'h264' }, { codec_name: 'opus', bit_rate: '96000' }), 5e6);
  assert.equal(p.audioCopy, false); assert.equal(p.ab, 128);
  const q = planOriginal(info({ codec_name: 'h264' }, null), 5e6);
  assert.equal(q.hasAudio, false); assert.ok(!argsOriginal(q, 'in', 'o.mp4').includes('0:a:0'));
  assert.equal(planOriginal({ streams: [{ codec_type: 'audio' }], format: {} }, 1), null);
});
