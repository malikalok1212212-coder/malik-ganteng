const test = require('node:test'), assert = require('node:assert');
process.env.GENCIPTA_API_KEY = 'kunci-uji';
const tool = require('../api/tool');
const { _amPreset: amPreset, _amFind: amFind } = tool;

const nx = () => ({
  ok: true,
  author: { username: 'kreator', nickname: 'Kreator', avatar: 'https://x.id/a.jpg', bio: 'bio' },
  video: { url: 'https://www.tiktok.com/@kreator/video/1', cover: 'https://x.id/c.jpg', description: 'judul', views: 1500, likes: 20, comments: 3 },
  presets: [
    { type: 'xml', url: 'https://alightcreative.com/am/share/u/a/p/1', commenter: 'budi', detail: 'xml ini', source: 'comment' },
    { type: 'xml', url: 'https://alightcreative.com/am/share/u/a/p/1', commenter: 'budi', source: 'comment' },
    { type: '5mb', url: 'https://alightcreative.com/am/share/u/a/p/2', download: 'https://dl.x.id/2', commenter: 'sari', source: 'reply', pinned: true },
    { type: 'xml', url: 'https://alightcreative.com/am/share/u/a/p/3', commenter: 'kreator', source: 'comment', byAuthor: true },
    { type: 'xml', url: 'http://tidak-aman.id/x' }
  ],
  scanned: { comments: 40, replies: 9 }
});

test('AM Preset: link ganda dibuang, http dibuang, urut kreator lalu pin', () => {
  const { data } = amPreset(nx());
  assert.equal(data.total, 3);
  assert.deepEqual(data.preset.map((p) => p.unduh), ['https://alightcreative.com/am/share/u/a/p/3', 'https://dl.x.id/2', 'https://alightcreative.com/am/share/u/a/p/1']);
  assert.equal(data.preset[0].kreator, true);
  assert.equal(data.preset[1].pin, true);
  assert.deepEqual(data.jenis, { xml: 2, '5mb': 1 });
  assert.deepEqual(data.dipindai, { komentar: 40, balasan: 9 });
});

test('AM Preset: tanpa link https yang valid -> null', () => {
  const r = nx();
  r.presets = [{ type: 'xml', url: 'http://x.id' }];
  assert.equal(amPreset(r), null);
});

test('AM Find: bentuk sama dengan AM Preset, link diambil dari objek dan teks', () => {
  const raw = {
    status: true, result: {
      videoId: '77', video: { url: 'https://www.tiktok.com/@a/video/77', description: 'v', cover: 'https://x.id/c.jpg' }, author: { uniqueId: 'a', nickname: 'A', bioLink: 'https://alightcreative.com/am/share/u/z/p/9', bio: 'preset di bio' },
      scanned: { comments: 10, replies: 2 },
      presets: [
        'preset xml https://alightcreative.com/am/share/u/a/p/1 mantap',
        { text: '5MB nih', url: 'https://alightcreative.com/am/share/u/a/p/2', commenter: 'rani', pinned: true },
        { text: 'cek https://alightcreative.com/am/share/u/a/p/1' },
        { comment: 'tanpa link' }
      ]
    }
  };
  const { data } = amFind(raw);
  assert.equal(data.penulis.username, 'a');
  assert.equal(data.total, 3);
  assert.equal(data.preset.find((p) => p.pengirim === 'rani').jenis, '5mb');
  assert.ok(data.preset[0].kreator, 'link bio kreator di urutan pertama');
  assert.equal(new Set(data.preset.map((p) => p.unduh)).size, data.preset.length);
  assert.deepEqual(data.dipindai, { komentar: 10, balasan: 2 });
});

test('AM Find: video valid tanpa preset tetap mengembalikan data (total 0)', () => {
  const { data } = amFind({ result: { videoId: '1', author: { uniqueId: 'a' }, presets: [] } });
  assert.equal(data.total, 0);
  assert.deepEqual(data.preset, []);
});

test('AM Find: balasan tidak dikenali -> null', () => {
  assert.equal(amFind({ status: false }), null);
  assert.equal(amFind(null), null);
});
