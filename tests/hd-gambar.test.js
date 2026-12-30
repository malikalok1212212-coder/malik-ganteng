const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const IMG = 'https://cdn.contoh.id/foto.png';
const ok = { status: true, creator: 'Kaze', result: { code: 'oFB0c5bf', scale: 2, output: 'https://photoai.imglarger.com/upscaler/oFB0c5bf.png', outputs: ['https://photoai.imglarger.com/upscaler/oFB0c5bf.png'] }, quota: { plan: 'pro', apikey: 'rahasia', limit: 10000, remaining: 9983 } };

function mock(body, status = 200) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = String(u);
    if (/api-cloud/.test(s)) {
      seen.push(s);
      return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    }
    return real(u);
  };
  return {
    seen, restore: () => {
      global.fetch = real;
    }
  };
}

test('hd-gambar: result.output dibaca jadi link hasil, quota/apikey tidak bocor ke browser', async () => {
  fake.reset();
  const m = mock(ok);
  try {
    const r = await call(tool, { cookie, body: { tool: 'hd-gambar', fields: { url: IMG } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.link, 'https://photoai.imglarger.com/upscaler/oFB0c5bf.png');
    assert.ok(!JSON.stringify(r.body).includes('rahasia'));
    assert.ok(!JSON.stringify(r.body).includes('kunci-cloud-uji'));
    assert.equal(m.seen.length, 1);
    assert.match(m.seen[0], /\/tools\/imglarger\?/);
    assert.ok(m.seen[0].includes('url=' + encodeURIComponent(IMG)));
  } finally {
    m.restore();
  }
});

test('hd-gambar: hanya outputs[] (tanpa output) tetap terbaca', async () => {
  fake.reset();
  const m = mock({ status: true, result: { code: 'x', scale: 2, outputs: ['https://photoai.imglarger.com/upscaler/x.png'] } });
  try {
    const r = await call(tool, { cookie, body: { tool: 'hd-gambar', fields: { url: IMG } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.link, 'https://photoai.imglarger.com/upscaler/x.png');
  } finally {
    m.restore();
  }
});

test('hd-gambar: status:false dari provider -> gagal dengan pesan error', async () => {
  fake.reset();
  const m = mock({ status: false, error: 'URL tidak valid' });
  try {
    const r = await call(tool, { cookie, body: { tool: 'hd-gambar', fields: { url: IMG } } });
    assert.equal(r.body.ok, false);
  } finally {
    m.restore();
  }
});

test('remini: result.enhanced_image dibaca jadi link hasil, quota tidak bocor', async () => {
  fake.reset();
  const m = mock({ status: true, creator: 'Kaze', engine: 'local', result: { original_image: IMG, enhanced_image: 'https://api-cloud.my.id/uploads/remini-abc.jpg', output_resolution: '2508x2508' }, quota: { apikey: 'rahasia', remaining: 9979 } });
  try {
    const r = await call(tool, { cookie, body: { tool: 'remini', fields: { url: IMG } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.link, 'https://api-cloud.my.id/uploads/remini-abc.jpg');
    assert.ok(!JSON.stringify(r.body).includes('rahasia'));
    assert.match(m.seen[0], /\/tools\/remini\?/);
  } finally {
    m.restore();
  }
});

const start = { status: true, creator: 'Kaze', job_id: 'mxcqifa9753724', state: 'processing', check: '?job=mxcqifa9753724', note: 'Maks 120 detik / 100MB. Cek hasil dengan parameter job.', quota: { apikey: 'rahasia', remaining: 9978 } };
const VID = 'https://cdn.contoh.id/video.mp4';

test('remini-video: mulai job -> job_id dan state processing, quota tidak bocor', async () => {
  fake.reset();
  const m = mock(start);
  try {
    const r = await call(tool, { cookie, body: { tool: 'remini-video', fields: { url: VID } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.data.job, 'mxcqifa9753724');
    assert.equal(r.body.data.state, 'processing');
    assert.ok(!r.body.data.hasil);
    assert.ok(!JSON.stringify(r.body).includes('rahasia'));
    assert.match(m.seen[0], /\/tools\/reminivideo\?/);
    assert.ok(m.seen[0].includes('url=' + encodeURIComponent(VID)));
  } finally {
    m.restore();
  }
});

test('remini-video: cek job masih processing -> belum ada hasil', async () => {
  fake.reset();
  const m = mock(start);
  try {
    const r = await call(tool, { cookie, body: { tool: 'remini-video', fields: { job: 'mxcqifa9753724' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.data.state, 'processing');
    assert.match(m.seen[0], /job=mxcqifa9753724/);
    assert.ok(!/[?&]url=/.test(m.seen[0]));
  } finally {
    m.restore();
  }
});

test('remini-video: job selesai -> link video dibaca dari result', async () => {
  fake.reset();
  const m = mock({ status: true, job_id: 'mxcqifa9753724', state: 'done', result: { video: 'https://api-cloud.my.id/uploads/reminivideo-abc.mp4' }, quota: { apikey: 'rahasia' } });
  try {
    const r = await call(tool, { cookie, body: { tool: 'remini-video', fields: { job: 'mxcqifa9753724' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.data.state, 'done');
    assert.equal(r.body.data.hasil, 'https://api-cloud.my.id/uploads/reminivideo-abc.mp4');
    assert.ok(!JSON.stringify(r.body).includes('rahasia'));
  } finally {
    m.restore();
  }
});

test('remini-video: state failed -> gagal; job tidak valid atau kosong ditolak tanpa memanggil provider', async () => {
  fake.reset();
  let m = mock({ status: true, job_id: 'mxcqifa9753724', state: 'failed', message: 'Video terlalu panjang' });
  try {
    const r = await call(tool, { cookie, body: { tool: 'remini-video', fields: { job: 'mxcqifa9753724' } } });
    assert.equal(r.body.ok, false);
    assert.match(r.body.error, /terlalu panjang/);
  } finally {
    m.restore();
  }
  m = mock(start);
  try {
    const a = await call(tool, { cookie, body: { tool: 'remini-video', fields: { job: 'a b/../c' } } });
    const b = await call(tool, { cookie, body: { tool: 'remini-video', fields: {} } });
    assert.equal(a.body.ok, false);
    assert.equal(b.body.ok, false);
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});

const amSample = {
  status: true, creator: 'Kaze', result: {
    query: 'q', total: 27, videos: [
      {
        url: 'https://www.tiktok.com/@presetrezz/video/7715705382403968276', title: 'ntahlahhh #presetalightmotion', author: 'presetrezz', thumb: 'https://p16-common-sign.tiktokcdn.com/x.jpeg', duration: '0:21', views: 165715, download: 'https://f2b.snaptik.fit/tiktok/download?key=abc',
        presets: [{ type: '5mb', url: 'https://😳😳alightcreative.com/am/share/u/pI4CVg/p/Kjt3LE-edc9' }]
      },
      {
        url: 'https://www.tiktok.com/@jarkcww/video/7710971660144463124', title: 'jj kece', author: 'jarkcww', thumb: 'https://p19-common-sign.tiktokcdn.com/y.jpeg', duration: '0:15', views: 301404, download: null,
        presets: [
          { type: '5mb', url: 'https://alightcreative.com/am/share/u/5Vasac/p/Gh8ngx-73cf' },
          { type: '5mb', url: 'https://alightcreative.com/am/share/u/5Vasac/p/Gh8ngx-73cf' },
          { type: 'xml', url: 'https://drive.google.com/file/d/122SdfkDBVhFnbrLU5voUe1hCHi5N3cOc/view?usp=drivesdk' },
          { type: 'xml', url: 'https://evil.example.com/file.xml' },
          { type: '5mb', url: 'javascript:alert(1)' },
          { type: '5mb', url: 'https://alightcreative.com.evil.example/p/x' }
        ]
      }
    ]
  }, quota: { apikey: 'rahasia', remaining: 9974 }
};

test('am-cari: hasil pencarian dipetakan, link preset disaring per domain, quota tidak bocor', async () => {
  fake.reset();
  const m = mock(amSample);
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-cari', fields: { q: 'kane', p: 'tiktok' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    const d = r.body.data;
    assert.equal(d.total, 27);
    assert.equal(d.kata, 'q'); // kata dari provider assert.equal(d.hasil.length, 2);
    assert.deepEqual(d.hasil[0].preset, []); // domain tiruan beremoji dibuang
    assert.deepEqual(d.hasil[1].preset.map((p) => p.jenis), ['5mb', 'xml']); // duplikat, host asing, javascript:, dan alightcreative.com.evil dibuang
    assert.equal(d.hasil[1].tayang, 301404);
    assert.equal(d.hasil[0].durasi, '0:21');
    assert.equal(d.dibuang, 4);
    assert.ok(!JSON.stringify(r.body).includes('rahasia'));
    assert.ok(!JSON.stringify(r.body).includes('snaptik'));
    assert.match(m.seen[0], /\/tools\/am-preset\?/);
    assert.match(m.seen[0], /[?&]q=kane/);
    assert.match(m.seen[0], /[?&]p=tiktok/);
  } finally {
    m.restore();
  }
});

test('am-cari: pratinjau memakai embed resmi dari link video, field download tidak diteruskan', async () => {
  const { _amCari } = tool;
  const raw = {
    result: {
      query: 'x', total: 4, videos: [
        { url: 'https://www.tiktok.com/@presetrezz/video/7715705382403968276', title: 'a', thumb: 'https://x.test/a.jpg', download: 'https://f2b.snaptik.fit/tiktok/download?key=abc', presets: [{ type: '5mb', url: 'https://alightcreative.com/am/share/u/a/p/b' }] },
        { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5', title: 'b', presets: [] },
        { url: 'https://www.youtube.com/shorts/abcdefghijk', title: 'c', presets: [] },
        { url: 'https://evil.example.com/@u/video/7715705382403968276', title: 'd', presets: [] }
      ]
    }
  };
  const h = _amCari(raw).data.hasil;
  assert.equal(h[0].embed, 'https://www.tiktok.com/embed/v2/7715705382403968276');
  assert.equal(h[0].tegak, true);
  assert.match(h[1].embed, /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
  assert.equal(h[1].tegak, false);
  assert.match(h[2].embed, /embed\/abcdefghijk/);
  assert.equal(h[2].tegak, true);
  assert.equal(h[3].embed, ''); // host asing tidak dibuatkan embed
  assert.ok(!JSON.stringify(h).includes('snaptik'));
});

test('am-cari: kata kunci terlalu pendek atau sumber tidak dikenal ditolak tanpa memanggil provider', async () => {
  fake.reset();
  const m = mock(amSample);
  try {
    const a = await call(tool, { cookie, body: { tool: 'am-cari', fields: { q: 'a' } } });
    const b = await call(tool, { cookie, body: { tool: 'am-cari', fields: { q: 'kane', p: 'instagram' } } });
    assert.equal(a.body.ok, false);
    assert.equal(b.body.ok, false);
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});

test('am-cari: videos kosong -> berhasil dengan daftar kosong (UI menampilkan tidak ditemukan)', async () => {
  fake.reset();
  const m = mock({ status: true, result: { query: 'zzzz', total: 0, videos: [] } });
  try {
    const r = await call(tool, { cookie, body: { tool: 'am-cari', fields: { q: 'zzzz' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.deepEqual(r.body.data.hasil, []);
  } finally {
    m.restore();
  }
});

const pinSample = { status: true, creator: 'Kaze', result: { media: [{ url: 'https://i.pinimg.com/originals/95/0b/27/950b27dd8736128f32803359b8f368de.jpg', type: 'image', width: 675, height: 1200, description: ' ' }], cached: false, title: '', description: ' ', creator_username: 'liah01', reaction_counts: { likes: 12, comments: 0 }, created_at: 'Tue, 22 Aug 2023 12:35:38 +0000', tags: [], rich_metadata: null }, quota: { apikey: 'rahasia', remaining: 9971 } };

test('pinterest-dl: foto tunggal dipetakan seperti downloader lain, quota tidak bocor', async () => {
  fake.reset();
  const m = mock(pinSample);
  try {
    const r = await call(tool, { cookie, body: { tool: 'pinterest-dl', input: 'https://pin.it/3J2cQAk21' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.link, 'https://i.pinimg.com/originals/95/0b/27/950b27dd8736128f32803359b8f368de.jpg');
    const d = r.body.data;
    assert.equal(d.jenis, 'Foto');
    assert.equal(d.penulis, 'liah01');
    assert.equal(d.resolusi, '675x1200');
    assert.equal(d.suka, '12');
    assert.equal(d.dibuat, '2023-08-22');
    assert.equal(d.foto_1, r.body.link);
    assert.ok(!('komentar' in d));
    assert.ok(!('judul' in d)); // komentar 0 dan judul kosong tidak ditampilkan
    assert.ok(!JSON.stringify(r.body).includes('rahasia'));
    assert.match(m.seen[0], /\/downloader\/pinterest\?/);
    assert.ok(m.seen[0].includes('url=' + encodeURIComponent('https://pin.it/3J2cQAk21')));
  } finally {
    m.restore();
  }
});

test('pinterest-dl: pin video memakai video, link bukan https dibuang, host asing ditolak', async () => {
  fake.reset();
  let m = mock({ status: true, result: { media: [{ url: 'https://v1.pinimg.com/videos/mc/720p/ab/cd.mp4', type: 'video', width: 720, height: 1280 }, { url: 'http://insecure.example/x.jpg', type: 'image' }], title: 'Judul pin', creator_username: 'abc' } });
  try {
    const r = await call(tool, { cookie, body: { tool: 'pinterest-dl', input: 'https://www.pinterest.com/pin/123456/' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.equal(r.body.data.jenis, 'Video');
    assert.equal(r.body.data.video, 'https://v1.pinimg.com/videos/mc/720p/ab/cd.mp4');
    assert.equal(r.body.data.judul, 'Judul pin');
    assert.ok(!('foto_1' in r.body.data));
  } finally {
    m.restore();
  }
  m = mock(pinSample);
  try {
    const r = await call(tool, { cookie, body: { tool: 'pinterest-dl', input: 'https://contoh.id/pin/1' } });
    assert.equal(r.body.ok, false);
    assert.equal(m.seen.length, 0);
  } finally {
    m.restore();
  }
});

test('pinterest-dl: media kosong -> gagal dengan pesan jelas', async () => {
  fake.reset();
  const m = mock({ status: true, result: { media: [] } });
  try {
    const r = await call(tool, { cookie, body: { tool: 'pinterest-dl', input: 'https://pin.it/abc123' } });
    assert.equal(r.body.ok, false);
    assert.match(r.body.error, /Pinterest/);
  } finally {
    m.restore();
  }
});
