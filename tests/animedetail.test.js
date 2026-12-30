const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.GENCIPTA_API_KEY = 'kunci-uji';
const tool = require('../api/tool');
const parse = tool._parseAnimePage;
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));

const page = `<html><head><title>Boruto Sub Indo | Otaku Desu</title><meta property="og:image" content="https://cdn.contoh.id/p.jpg"><meta property="og:description" content="deskripsi og"></head><body>
<h1 class="jdlrx">Boruto Subtitle Indonesia</h1><div class="sinopc"><p>Anak Naruto &amp; kawan.</p></div>
<div class="episodelist"><ul>
<li><span><a href="https://otakudesu.blog/episode/boruto-episode-2-sub-indo/">Boruto Episode 2 Subtitle Indonesia</a></span></li>
<li><span><a href="https://otakudesu.blog/episode/boruto-episode-1-sub-indo/">Boruto Episode 1 Subtitle Indonesia</a></span></li>
<li><span><a href="https://otakudesu.blog/episode/boruto-episode-1-sub-indo/">duplikat</a></span></li>
<li><span><a href="https://otakudesu.blog/batch/boruto-batch-sub-indo/">Batch</a></span></li>
<li><a href="http://tidak-aman.id/episode/xxx-episode-9/">http</a></li>
</ul></div></body></html>`;

test('parseAnimePage: judul, sinopsis, poster, batch, episode unik dan hanya https', () => {
  const d = parse(page, 'https://otakudesu.blog/anime/boruto-sub-indo');
  assert.equal(d.judul, 'Boruto');
  assert.equal(d.poster, 'https://cdn.contoh.id/p.jpg');
  assert.equal(d.sinopsis, 'Anak Naruto & kawan.');
  assert.equal(d.batch, 'boruto-batch-sub-indo');
  assert.deepEqual(d.episode.map((e) => [e.slug, e.no]), [['boruto-episode-2-sub-indo', 2], ['boruto-episode-1-sub-indo', 1]]);
});
test('parseAnimePage: tanpa episode -> null', () => assert.equal(parse('<h1>x</h1>', 'https://otakudesu.blog/anime/x'), null));

test('anime-detail: host selain otakudesu ditolak sebelum fetch', async () => {
  fake.reset();
  const real = global.fetch;
  let hit = 0;
  global.fetch = async (u) => {
    if (/otakudesu|evil|127\.0|contoh\.id/.test(String(u))) {
      hit++;
      return new Response(page);
    }
    return real(u);
  };
  try {
    for (const u of ['https://contoh.id/anime/x', 'https://evil-otakudesu.com/anime/x', 'https://otakudesu.com.evil.io/x', 'http://otakudesu.blog/anime/x', 'https://otakudesu.evil.com/anime/x', 'https://127.0.0.1/anime/x', 'https://user:p@otakudesu.blog/anime/x', 'bukan-url']) {
      const r = await call(tool, { cookie, body: { tool: 'anime-detail', input: u } });
      assert.equal(r.body.ok, false, u);
    }
    assert.equal(hit, 0, 'tidak ada fetch keluar');
  } finally {
    global.fetch = real;
  }
});
test('anime-detail: link otakudesu valid dibaca, redirect ke host lain ditolak', async () => {
  fake.reset();
  const real = global.fetch;
  try {
    global.fetch = async (u) => {
      if (!/otakudesu/.test(String(u))) return real(u);
      const r = new Response(page, { status: 200 });
      Object.defineProperty(r, 'url', { value: 'https://otakudesu.blog/anime/boruto-sub-indo' });
      return r;
    };
    const a = await call(tool, { cookie, body: { tool: 'anime-detail', input: 'https://otakudesu.blog/anime/boruto-sub-indo/' } });
    assert.equal(a.body.ok, true, JSON.stringify(a.body));
    assert.equal(a.body.data.episode.length, 2);
    global.fetch = async (u) => {
      if (!/otakudesu/.test(String(u))) return real(u);
      const r = new Response(page, { status: 200 });
      Object.defineProperty(r, 'url', { value: 'https://evil.example/x' });
      return r;
    };
    const b = await call(tool, { cookie, body: { tool: 'anime-detail', input: 'https://otakudesu.cloud/anime/lain' } });
    assert.equal(b.body.ok, false);
  } finally {
    global.fetch = real;
  }
});
