const test = require('node:test'), assert = require('node:assert');
const { fake, call } = require('./helpers');
process.env.CLOUDAPI_API_KEY = 'kunci-cloud-uji';
const tool = require('../api/tool');
const { sign } = require('../api/_auth');
const now = Math.floor(Date.now() / 1000);
const cookie = 'mt_session=' + encodeURIComponent(sign({ sub: 'u1', email: 'rina@contoh.id', name: 'Rina', iat: now, exp: now + 3600 }));
const OK = { status: true, creator: 'Kaze', result: { id: '7707533264495690770', username: 'malikamprembio', nickname: 'kucing hytam', avatar: 'https://p16.tiktokcdn.com/a.jpeg', avatarLarger: 'https://p19.tiktokcdn.com/b.jpeg', bio: 'Malik Tools Info', bioLink: null, verified: false, isPrivate: false, isLive: false, secUid: 'RAHASIA-SECUID', createdAt: '2026-11-13T06:05:56.000Z', stats: { followers: 12, following: 3, likes: 127, videos: 11, friends: 3 }, settings: { download: true, duet: true, stitch: false }, latestVideo: { title: 'siapa disini', createTime: 1796699475, duration: 78, plays: 179, likes: 14, comments: 1, shares: 0, url: 'https://www.tiktok.com/@malikamprembio/video/7716765443360312594' }, profileUrl: 'https://www.tiktok.com/@malikamprembio' }, quota: { apikey: 'cloud_rahasia', remaining: 9992 } };
function mock(body) {
  const real = global.fetch, seen = [];
  global.fetch = async (u) => {
    const s = String(u);
    if (/api-cloud/.test(s)) {
      seen.push(s);
      return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return real(u);
  };
  return {
    seen, restore: () => {
      global.fetch = real;
    }
  };
}
test('tiktok-stalker: username dikirim dengan @ ke /stalk/tiktok, profil dibaca, rahasia tidak bocor', async () => {
  fake.reset();
  const m = mock(OK);
  try {
    const r = await call(tool, { cookie, body: { tool: 'tiktok-stalker', input: 'malikamprembio' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(m.seen[0], /\/stalk\/tiktok\?/);
    assert.equal(new URL(m.seen[0]).searchParams.get('username'), '@malikamprembio');
    const d = r.body.data;
    assert.equal(d.name, 'kucing hytam');
    assert.equal(d.followers, 12);
    assert.equal(d.posts, 11);
    assert.equal(d.photo, 'https://p19.tiktokcdn.com/b.jpeg');
    assert.equal(d.latest.plays, 179);
    assert.match(d.latest.url, /^https:\/\/www\.tiktok\.com\//);
    const j = JSON.stringify(r.body);
    assert.ok(!j.includes('RAHASIA') && !j.includes('cloud_rahasia') && !j.includes('kunci-cloud-uji'));
  } finally {
    m.restore();
  }
});
test('tiktok-stalker: input berawalan @ dan username tidak valid', async () => {
  fake.reset();
  const m = mock(OK);
  try {
    const a = await call(tool, { cookie, body: { tool: 'tiktok-stalker', input: '@@akun.lain' } });
    assert.equal(a.body.ok, true, JSON.stringify(a.body));
    assert.equal(new URL(m.seen[0]).searchParams.get('username'), '@akun.lain');
    const b = await call(tool, { cookie, body: { tool: 'tiktok-stalker', input: 'a b/c' } });
    assert.equal(b.body.ok, false);
    assert.equal(m.seen.length, 1);
  } finally {
    m.restore();
  }
});
test('tiktok-stalker: status:false dari provider -> gagal', async () => {
  fake.reset();
  const m = mock({ status: false, error: 'User not found' });
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'tiktok-stalker', input: 'tidakada' } })).body.ok, false);
  } finally {
    m.restore();
  }
});

const FF = { status: true, creator: 'Kaze', result: { uid: '12345678', nickname: 'FB:ㅤ@GMRemyX', region: 'SG', level: 69, rank: 323, rankingPoints: 4657, csRank: 319, liked: 4306117, primeLevel: 8, guild: { guildName: 'MummyEvaTeam', guildLevel: 7, memberNum: 35, capacity: 55 }, social: { signature: 'FB: GM Remy' }, credit: { creditScore: 100 }, ban: { isBanned: false, status: 'NOT BANNED' }, pet: { id: 1300000071, name: 'SiNo', speciesName: 'Poring', level: 7 }, character: { name: 'Kenta', icon: 'https://freefire.my.id/api/img?u=abc' }, avatarUrl: 'https://freefire.my.id/api/img?u=xyz', createdAt: '2017-12-06T21:19:29.000Z', lastLoginAt: '2026-12-09T00:30:57.000Z' }, quota: { apikey: 'cloud_rahasia', remaining: 9990 } };
test('ff-stalker: uid dikirim ke /stalk/freefire, profil dibaca, quota tidak bocor', async () => {
  fake.reset();
  const m = mock(FF);
  try {
    const r = await call(tool, { cookie, body: { tool: 'ff-stalker', input: '12345678' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(m.seen[0], /\/stalk\/freefire\?/);
    assert.equal(new URL(m.seen[0]).searchParams.get('uid'), '12345678');
    const d = r.body.data;
    assert.equal(d.region, 'SG');
    assert.equal(d.level, 69);
    assert.equal(d.liked, 4306117);
    assert.equal(d.banned, false);
    assert.equal(d.photo, 'https://freefire.my.id/api/img?u=xyz');
    assert.ok(d.info.some((x) => x[0] === 'Guild' && /MummyEvaTeam/.test(x[1])));
    assert.ok(d.info.some((x) => x[0] === 'Status ban' && x[1] === 'Tidak diblokir'));
    const j = JSON.stringify(r.body);
    assert.ok(!j.includes('cloud_rahasia') && !j.includes('kunci-cloud-uji'));
  } finally {
    m.restore();
  }
});
test('ff-stalker: UID bukan angka ditolak, status:false -> gagal', async () => {
  fake.reset();
  const m = mock({ status: false, error: 'UID not found' });
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'ff-stalker', input: 'abc123' } })).body.ok, false);
    assert.equal(m.seen.length, 0);
    assert.equal((await call(tool, { cookie, body: { tool: 'ff-stalker', input: '99999999' } })).body.ok, false);
  } finally {
    m.restore();
  }
});

const IG = { status: true, creator: 'Kaze', result: { profile: { id: '17841432916100039', username: 'kucing_hytam22', fullName: 'kucing hytam', bio: 'bio tes', avatar: 'https://scontent.cdninstagram.com/v/a.jpg?x=1', verified: false, isPrivate: false, followers: 1, following: 1, posts: 0, externalUrl: 'https://maliktools.biz.id', source: 'instagram.com' }, storyCount: 0, stories: [] }, quota: { apikey: 'cloud_rahasia', remaining: 9985 } };
test('ig-stalker: username dikirim dengan @ ke /stalk/instagram, profil dibaca, rahasia tidak bocor', async () => {
  fake.reset();
  const m = mock(IG);
  try {
    const r = await call(tool, { cookie, body: { tool: 'ig-stalker', input: '@kucing_hytam22' } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(m.seen[0], /\/stalk\/instagram\?/);
    assert.equal(new URL(m.seen[0]).searchParams.get('username'), '@kucing_hytam22');
    const d = r.body.data;
    assert.equal(d.name, 'kucing hytam');
    assert.equal(d.followers, 1);
    assert.equal(d.posts, 0);
    assert.equal(d.profileUrl, 'https://www.instagram.com/kucing_hytam22/');
    assert.match(d.photo, /^https:\/\/scontent\.cdninstagram\.com\//);
    assert.ok(d.info.some((x) => x[0] === 'Story aktif' && x[1] === 'Tidak ada'));
    const j = JSON.stringify(r.body);
    assert.ok(!j.includes('cloud_rahasia') && !j.includes('17841432916100039') && !j.includes('kunci-cloud-uji'));
  } finally {
    m.restore();
  }
});
test('ig-stalker: username tidak valid ditolak, status:false -> gagal', async () => {
  fake.reset();
  const m = mock({ status: false, error: 'User not found' });
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'ig-stalker', input: 'a b/c' } })).body.ok, false);
    assert.equal(m.seen.length, 0);
    assert.equal((await call(tool, { cookie, body: { tool: 'ig-stalker', input: 'tidak.ada.akun' } })).body.ok, false);
  } finally {
    m.restore();
  }
});

const ML = { status: true, result: { userId: '2309260036', zoneId: '9726', nickname: 'Malikkk', region: 'Indonesia', caption: '🎮 *ML Stalk*\n\n🆔 User ID  : 2309260036' } };
test('ml-stalker: id dan server dikirim ke /stalk/mlstalk, nickname dan region dibaca, caption dibuang', async () => {
  fake.reset();
  const m = mock(ML);
  try {
    const r = await call(tool, { cookie, body: { tool: 'ml-stalker', fields: { id: '2309260036', server: '9726' } } });
    assert.equal(r.body.ok, true, JSON.stringify(r.body));
    assert.match(m.seen[0], /\/stalk\/mlstalk\?/);
    const q = new URL(m.seen[0]).searchParams;
    assert.equal(q.get('id'), '2309260036');
    assert.equal(q.get('server'), '9726');
    const d = r.body.data;
    assert.equal(d.name, 'Malikkk');
    assert.equal(d.region, 'Indonesia');
    assert.equal(d.zone, '9726');
    const j = JSON.stringify(r.body);
    assert.ok(!j.includes('ML Stalk') && !j.includes('kunci-cloud-uji'));
  } finally {
    m.restore();
  }
});
test('ml-stalker: isian kosong atau bukan angka ditolak, status:false -> gagal', async () => {
  fake.reset();
  const m = mock({ status: false, error: 'Account not found' });
  try {
    assert.equal((await call(tool, { cookie, body: { tool: 'ml-stalker', fields: { id: '2309260036' } } })).body.ok, false);
    assert.equal((await call(tool, { cookie, body: { tool: 'ml-stalker', fields: { id: 'abc', server: '9726' } } })).body.ok, false);
    assert.equal(m.seen.length, 0);
    assert.equal((await call(tool, { cookie, body: { tool: 'ml-stalker', fields: { id: '1111111111', server: '1111' } } })).body.ok, false);
  } finally {
    m.restore();
  }
});
test('ml-stalker: dua server berbeda dengan User ID sama tidak tertukar (tanpa cache)', async () => {
  fake.reset();
  const m = mock(ML);
  try {
    await call(tool, { cookie, body: { tool: 'ml-stalker', fields: { id: '2309260036', server: '9726' } } });
    await call(tool, { cookie, body: { tool: 'ml-stalker', fields: { id: '2309260036', server: '9727' } } });
    assert.equal(m.seen.length, 2);
    assert.equal(new URL(m.seen[1]).searchParams.get('server'), '9727');
  } finally {
    m.restore();
  }
});
