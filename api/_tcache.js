// Cache hasil tool baca-saja (daftar anime dan sejenisnya) supaya provider tidak dipanggil berulang untuk permintaan yang sama.
// Dua lapis: memori instance (cepat, hilang saat instance dibuang) dan Upstash Redis bila tersedia. Semua best effort:
// bila Redis bermasalah, tool tetap jalan tanpa cache. Hanya hasil sukses yang disimpan; gagal tidak pernah di-cache.
const crypto = require('crypto');
const R = require('./_redis');
const MAX_BYTES = 200 * 1024, MAX_MEM = 60;
const mem = new Map(); // key -> { exp, val }

const keyOf = (tool, input) => 'mt:tc:' + String(tool).replace(/[^a-z0-9_-]/gi, '').slice(0, 40) + ':' + crypto.createHash('sha1').update(String(input).trim().toLowerCase()).digest('hex').slice(0, 20);

async function get(key) {
  const m = mem.get(key);
  if (m) {
    if (m.exp > Date.now()) return m.val;
    mem.delete(key);
  }
  if (!R.configured()) return null;
  try {
    const [raw] = await R.run([['GET', key]]);
    if (!raw) return null;
    const val = JSON.parse(raw);
    mem.set(key, { exp: Date.now() + 60e3, val }); // salinan memori singkat saja, Redis tetap sumber utama
    return val;
  } catch (e) {
    return null;
  }
}

async function set(key, val, ttl) {
  let raw;
  try {
    raw = JSON.stringify(val);
  } catch (e) {
    return;
  }
  if (!raw || raw.length > MAX_BYTES) return;
  if (mem.size >= MAX_MEM) mem.delete(mem.keys().next().value);
  mem.set(key, { exp: Date.now() + Math.min(ttl, 60) * 1000, val });
  if (!R.configured()) return;
  try {
    await R.run([['SET', key, raw, 'EX', Math.max(30, ttl | 0)]]);
  } catch (e) { /* abaikan */ }
}

const clear = () => mem.clear();
module.exports = { keyOf, get, set, clear };
