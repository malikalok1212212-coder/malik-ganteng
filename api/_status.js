// Cek status provider (GenCipta, NexaDev, api-cloud) tanpa memakai kredit: hanya tes koneksi ke host, tanpa key.
// Dianggap hidup bila host menjawab dengan status < 500; mati bila timeout, gagal koneksi, atau 5xx.
const cfg = require('./_config');
const R = require('./_redis');
const stats = require('./_stats');
const AUTO_KEY = 'mt:autooff', FAIL_KEY = 'mt:autooff:fails';
const TTL = 60 * 1000;
let cache = null;

// Kesehatan per tool dari statistik hari ini (percobaan sukses 'o' vs gagal di sisi provider 'e') dan kegagalan terakhir.
// 'down'  : gagal >= 3 kali, >= 60% percobaan gagal, dan kegagalan terakhir < 30 menit lalu.
// 'warn'  : >= 2 kali gagal, >= 30% gagal, dan kegagalan terakhir < 2 jam lalu.
// Hanya id tool dan status yang dikirim ke publik (pesan galat tidak ikut).
function rateHealth(sum, now = Date.now()) {
  const out = {}, tools = (sum && sum.days && sum.days[0] && sum.days[0].tools) || {}, last = (sum && sum.last) || {};
  for (const [id, c] of Object.entries(tools)) {
    const n = (c.o || 0) + (c.e || 0);
    if (!n || (c.e || 0) < 2) continue;
    const age = last[id] && Number.isFinite(last[id].ts) ? now - last[id].ts : Infinity;
    if (age > 2 * 3600e3) continue;
    const rate = c.e / n;
    if (age < 30 * 60e3 && c.e >= 3 && rate >= 0.6) out[id] = 'down';
    else if (rate >= 0.3) out[id] = 'warn';
  }
  return out;
}
async function healthMap() {
  if (!R.configured()) return {};
  try {
    return rateHealth(await stats.summary(1));
  } catch (e) {
    return {};
  }
}

async function ping(base) {
  const t = Date.now(), ac = new AbortController(), to = setTimeout(() => ac.abort(), 4000);
  try {
    const r = await fetch(base, { method: 'GET', signal: ac.signal, redirect: 'manual' });
    return { ok: r.status < 500, ms: Date.now() - t };
  } catch (e) {
    return { ok: false, ms: Date.now() - t };
  }
  finally {
    clearTimeout(to);
  }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=120');
  if (cache && Date.now() - cache.at < TTL) return res.status(200).json(cache.body);
  const nxOn = !!process.env.NEXADEV_API_KEY;
  // NexaDev selalu dicek: banyak tool-nya berjalan tanpa kunci
  const all = Object.entries(cfg.tools || {});
  const [gc, nx, ac] = await Promise.all([ping(cfg.gcBase), ping(cfg.nxBase), ping(cfg.acBase)]);
  // Tiap tool dinilai dari providernya sendiri. Tool lokal (cek situs, CapCut, dll.) tidak ikut; reaksi channel dinilai sesuai jalurnya.
  const up = (t) => {
    if (t.local === 'nexarch') return t.variant ? ac.ok : nx.ok;
    if (t.ac) return ac.ok;
    if (t.nx) return nx.ok;
    if (t.gc) return gc.ok;
    return true;
  };
  // Tool bercadangan (AM Premium) baru dianggap gangguan bila semua jalurnya mati
  const down = all.filter(([n, t]) => {
    const paths = [t, cfg.alts && cfg.alts[n], ...((cfg.chains && cfg.chains[n]) || [])].filter(Boolean);
    if (t.fallback && cfg.tools[t.fallback]) paths.push(cfg.tools[t.fallback]);
    return !paths.some(up);
  }).map(([n]) => n);
  const body = { ok: down.length === 0, gencipta: gc.ok, nexadev: nxOn ? nx.ok : null, apicloud: ac.ok, down, health: await healthMap(), at: Date.now() };
  cache = { at: Date.now(), body };
  // Opsional (env AUTO_OFF=1): tool yang providernya mati 3 kali cek berturut-turut ditutup otomatis, dibuka lagi saat pulih.
  if (process.env.AUTO_OFF === '1' && R.configured()) {
    try {
      if (down.length) {
        const [n] = await R.run([['INCR', FAIL_KEY], ['EXPIRE', FAIL_KEY, 900]]);
        if (n >= 3) await R.run([['SET', AUTO_KEY, JSON.stringify(down), 'EX', 600]]);
      } else await R.run([['DEL', FAIL_KEY], ['DEL', AUTO_KEY]]);
    } catch (e) { /* abaikan */ }
  }
  return res.status(200).json(body);
};
module.exports._rateHealth = rateHealth;
