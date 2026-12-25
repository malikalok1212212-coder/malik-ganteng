// Filter bersama untuk teks buatan pengguna (chat dan nama profil): sensor kata judi online dan kata terlarang dari env.
const BUILTIN = ['slot', 'gacor', 'judol', 'judi online', 'judi bola', 'togel', 'maxwin', 'sbobet', 'situs judi', 'bandar judi', 'link alternatif'];
const extra = (process.env.CHAT_BAD_WORDS || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
const rx = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
const BADRX = new RegExp('(?<![\\p{L}\\p{N}])(?:' + BUILTIN.map(rx).join('|') + ')(?![\\p{L}\\p{N}])|' + (extra.length ? extra.map(rx).join('|') : '(?!)'), 'giu');
const clean = (t) => String(t == null ? '' : t).replace(BADRX, (m) => '*'.repeat(m.length));
module.exports = { clean };
