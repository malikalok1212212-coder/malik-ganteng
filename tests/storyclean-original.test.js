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

test('HDR (HLG, HEVC 10-bit) TIDAK disalin: di-encode H.264 8-bit dengan tone-map; HEVC 8-bit hanya disalin lewat opsi', async () => {
  const { planOriginal, argsOriginal } = await import('../bot/storyclean.js');
  const h = planOriginal(info({ codec_name: 'hevc', pix_fmt: 'yuv420p10le', color_transfer: 'arib-std-b67', bit_rate: '9000000' }, {}), 1e7);
  assert.equal(h.videoCopy, false); assert.equal(h.hdr, true); assert.equal(h.tone, 'zscale');
  const a = argsOriginal(h, 'in', 'out.mp4').join(' ');
  assert.ok(a.includes('libx264') && a.includes('tonemap') && a.includes('-color_trc bt709'));
  assert.ok(argsOriginal({ ...h, tone: 'plain' }, 'in', 'o.mp4').join(' ').includes('format=yuv420p'));
  assert.equal(planOriginal(info({ codec_name: 'hevc', bit_rate: '9000000' }, {}), 1e7, { keepHevc: true }).videoCopy, true);
  assert.ok(argsOriginal(planOriginal(info({ codec_name: 'hevc', bit_rate: '9000000' }, {}), 1e7, { keepHevc: true }), 'in', 'o.mp4').join(' ').includes('-tag:v hvc1'));
});

test('audio AC3/E-AC3/MP3 tidak disalin (WhatsApp gagal memutar): di-encode AAC; hanya AAC disalin', async () => {
  const { planOriginal } = await import('../bot/storyclean.js');
  for (const c of ['ac3', 'eac3', 'mp3']) assert.equal(planOriginal(info({ codec_name: 'h264' }, { codec_name: c, bit_rate: '192000' }), 5e6).audioCopy, false, c);
  assert.equal(planOriginal(info({ codec_name: 'h264' }, { codec_name: 'aac', bit_rate: '128000' }), 5e6).audioCopy, true);
});

test('checkStreams menolak HEVC, 10-bit, dan audio non-AAC; menerima H.264 8-bit + AAC', async () => {
  const { checkStreams } = await import('../bot/storyclean.js');
  const ok = { streams: [{ codec_type: 'video', codec_name: 'h264', pix_fmt: 'yuv420p' }, { codec_type: 'audio', codec_name: 'aac' }] };
  assert.equal(checkStreams(ok), '');
  assert.match(checkStreams({ streams: [{ codec_type: 'video', codec_name: 'hevc', pix_fmt: 'yuv420p10le' }] }), /hevc/);
  assert.match(checkStreams({ streams: [{ codec_type: 'video', codec_name: 'h264', pix_fmt: 'yuv420p10le' }] }), /pix_fmt/);
  assert.match(checkStreams({ streams: [ok.streams[0], { codec_type: 'audio', codec_name: 'ac3' }] }), /audio/);
  assert.match(checkStreams({ streams: [] }), /video/);
});

test('audio non-MP4 (opus) di-encode AAC; tanpa audio tidak ada map audio; tanpa video = null', async () => {
  const { planOriginal, argsOriginal } = await import('../bot/storyclean.js');
  const p = planOriginal(info({ codec_name: 'h264' }, { codec_name: 'opus', bit_rate: '96000' }), 5e6);
  assert.equal(p.audioCopy, false); assert.equal(p.ab, 128);
  const q = planOriginal(info({ codec_name: 'h264' }, null), 5e6);
  assert.equal(q.hasAudio, false); assert.ok(!argsOriginal(q, 'in', 'o.mp4').includes('0:a:0'));
  assert.equal(planOriginal({ streams: [{ codec_type: 'audio' }], format: {} }, 1), null);
});
