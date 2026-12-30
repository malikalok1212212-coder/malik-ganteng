// Daily Streak (/api/social).
const { guard } = require('./_http');
const { getUser, isOwner } = require('./_auth');
const store = require('./_store');
const R = require('./_redis');
const rate = require('./_rate');
const credits = require('./_credits');
const streak = require('./_streak');

const GET = { badge: 1, streak: 1 };
const POST = { claim: 1, skshield: 1 };

async function handle(req, res) {
  if (!guard(req, res)) return;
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
    if (a === 'badge') { // lencana streak siap diklaim: 1 perintah Redis
      const [raw] = await R.run([['HGET', 'mt:sk:rec', me.sub]]);
      let sk = null;
      try { sk = JSON.parse(raw); } catch (e) { /* belum ada */ }
      const sv = streak.view(sk, now);
      return ok({ sk: { can: sv.canClaim, n: sv.streak } });
    }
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
    }
    return fail(404, 'Aksi tidak dikenal.');
  } catch (e) {
    require('./_err').report('social.' + a, e);
    return fail(500, 'Terjadi kesalahan, coba lagi.');
  }
}

module.exports = handle;
