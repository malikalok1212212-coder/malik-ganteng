// Router Daily Streak + Private Chat + Status. Dipanggil dari api/chat.js bila ?s=1 (dialihkan dari /api/social lewat vercel.json),
// karena paket Hobby Vercel membatasi 12 fungsi dan semuanya sudah terpakai. Origin POST sudah dicek guard() di chat.js.
const { getUser, isOwner } = require('./_auth');
const store = require('./_store');
const R = require('./_redis');
const rate = require('./_rate');
const credits = require('./_credits');
const P = require('./_prof');
const streak = require('./_streak');
const dm = require('./_dm');
const story = require('./_story');

const GET = { init: 1, badge: 1, streak: 1, search: 1, convs: 1, thread: 1, sfeed: 1, sviewers: 1 };
const POST = { claim: 1, skshield: 1, send: 1, dmedia: 1, edit: 1, react: 1, block: 1, pin: 1, del: 1, clear: 1, typing: 1, spost: 1, smedia: 1, sview: 1, sreact: 1, sdel: 1, smtoken: 1, sfinish: 1 };

async function handle(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (c, e) => res.status(c).json({ ok: false, error: e }), ok = (o) => res.status(200).json({ ok: true, ...o });
  const me = getUser(req);
  if (!me) return fail(401, 'Masuk dulu untuk memakai fitur ini.');
  const q = req.query || {}, a = String(q.a || ''), method = String(req.method || 'GET').toUpperCase();
  if (!(method === 'GET' ? GET[a] : method === 'POST' ? POST[a] : 0)) return fail(a ? 405 : 404, 'Aksi tidak dikenal.');
  try {
    if (!store.ready()) return fail(500, 'Fitur ini butuh Upstash Redis.');
    const owner = isOwner(me.email), now = Date.now();
    const rec = await store.getUser(me.sub, method === 'GET' ? 20000 : 0).catch(() => null);
    if (rec && rec.banned && !owner) return fail(403, 'Akun kamu diblokir oleh developer.');
    if (await rate.limited('soc', me.sub, 300, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
    let b = {};
    if (method === 'POST' && a !== 'smedia' && a !== 'dmedia') {
      b = req.body;
      if (typeof b === 'string') {
        try {
          b = JSON.parse(b);
        } catch (e) {
          b = {};
        }
      }
      b = b && typeof b === 'object' ? b : {};
    }
    const ctx = { req, me, rec, owner, q, b, now, ok, fail, profile: null };

    if (a === 'badge') { // lencana ringan: pesan belum dibaca, status baru, streak siap diklaim. Satu putaran Redis.
      const cut = now - story.TTL, since = Math.max(Number(q.since) || 0, cut);
      const r = await R.run([['HVALS', 'mt:dm:un:' + me.sub], ['ZCOUNT', 'mt:st:feed', since + 1, '+inf'], ['ZSCORE', 'mt:st:feed', me.sub], ['HGET', 'mt:sk:rec', me.sub], ['ZADD', 'mt:soc:on', now, me.sub]]);
      const dmN = (r[0] || []).reduce((s, x) => s + (Number(x) || 0), 0), mineTs = Number(r[2]) || 0;
      const sv = streak.view(P.parse(r[3]), now);
      return ok({ dm: dmN, st: Math.max(0, (Number(r[1]) || 0) - (mineTs > since ? 1 : 0)), sk: { can: sv.canClaim, n: sv.streak } });
    }

    ctx.profile = await P.ensure(me, rec); // semua aksi lain membutuhkan handle akun peminta
    if (method === 'GET') await P.touch(me.sub, now);

    switch (a) {
      case 'init':
        return ok({ me: { h: ctx.profile.h, name: ctx.profile.n } });
      case 'streak':
        return ok({ ...(await streak.status(me.sub, now, q.month)), history: await streak.history(me.sub, 20) });
      case 'claim':
        {
          if (await rate.limited('skc', me.sub, 12, 60)) return fail(429, 'Terlalu banyak permintaan klaim. Coba lagi sebentar lagi.');
          const r = await streak.claim(me, now);
          const fresh = await store.getUser(me.sub).catch(() => null);
          const out = { claimed: !!r.ok, already: !!r.already, reward: r.reward || null, coins: credits.balanceOf(fresh), status: { ...r, ok: undefined, already: undefined, reward: undefined }, history: await streak.history(me.sub, 20) };
          return ok(out);
        }
      case 'skshield':
        {
          if (await rate.limited('sksh', me.sub, 6, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
          const r = await streak.buyShield(me, now);
          const fresh = await store.getUser(me.sub).catch(() => null);
          if (!r.ok) return res.status(200).json({ ok: false, error: r.error, code: r.code, coins: credits.balanceOf(fresh), status: { ...r, ok: undefined, error: undefined, code: undefined } });
          return ok({ coins: credits.balanceOf(fresh), status: { ...r, ok: undefined } });
        }
      case 'search':
        {
          if (await rate.limited('socq', me.sub, 30, 60)) return fail(429, 'Terlalu banyak pencarian. Tunggu sebentar.');
          return ok({ users: (await P.search(q.q, me.sub, now)).map(P.pub) });
        }
      case 'convs':
        return dm.convs(ctx);
      case 'thread':
        return dm.thread(ctx);
      case 'send':
        return dm.send(ctx);
      case 'dmedia':
        return dm.media(ctx);
      case 'edit':
        return dm.edit(ctx);
      case 'react':
        return dm.react(ctx);
      case 'block':
        return dm.block(ctx);
      case 'pin':
        return dm.pinChat(ctx);
      case 'del':
        return dm.del(ctx);
      case 'clear':
        return dm.clear(ctx);
      case 'typing':
        return dm.typing(ctx);
      case 'sfeed':
        return story.feed(ctx);
      case 'spost':
        return story.post(ctx);
      case 'smedia':
        return story.media(ctx);
      case 'smtoken':
        return story.token(ctx);
      case 'sfinish':
        return story.finish(ctx);
      case 'sview':
        return story.mark(ctx);
      case 'sreact':
        return story.react(ctx);
      case 'sviewers':
        return story.viewers(ctx);
      case 'sdel':
        return story.remove(ctx);
    }
    return fail(404, 'Aksi tidak dikenal.');
  } catch (e) {
    require('./_err').report('social.' + a, e);
    return fail(500, 'Terjadi kesalahan, coba lagi.');
  }
}

module.exports = { handle };
