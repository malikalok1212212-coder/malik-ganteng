#!/usr/bin/env node
// Menyusun Content-Security-Policy tanpa 'unsafe-inline' untuk skrip: setiap skrip inline dan handler on*="" dihitung hash-nya dari isi berkas.
//   npm run csp            tulis ulang CSP di vercel.json (jalankan setelah mengubah/menambah skrip inline atau handler on*)
//   npm run csp -- --check hanya periksa; keluar dengan kode 1 bila vercel.json tidak sama dengan hasil hitung (dipakai npm run check dan CI)
// Skrip bertipe lain (application/ld+json) bukan kode, jadi tidak dihitung. style-src tetap memakai 'unsafe-inline' (atribut style tersebar di banyak tampilan).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
const sha = (s) => "'sha256-" + crypto.createHash('sha256').update(s, 'utf8').digest('base64') + "'";
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
function walk(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
function collect() {
  const scripts = new Set(), handlers = new Set(), texts = new Set(), dynamic = [];
  const addH = (t) => {
    texts.add(t);
    handlers.add(sha(t));
  };
  const htmls = walk(path.join(root, 'public')).filter((f) => f.endsWith('.html')).concat(fs.existsSync(path.join(root, 'private')) ? walk(path.join(root, 'private')).filter((f) => f.endsWith('.html')) : []);
  for (const f of htmls) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
      const at = m[1] || '';
      if (/\ssrc\s*=/i.test(at)) continue;
      const ty = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(at);
      if (ty && !/^(text\/javascript|module)$/i.test(ty[1])) continue;
      if (m[2].trim()) scripts.add(sha(m[2]));
    }
    for (const m of t.matchAll(/\son[a-z]+\s*=\s*"([^"]*)"/gi)) addH(decode(m[1]));
    for (const m of t.matchAll(/\son[a-z]+\s*=\s*'([^']*)'/gi)) addH(decode(m[1]));
  }
  // Handler yang ditulis di dalam string JS (template tampilan). Harus statis: isi dengan ${...} tidak bisa di-hash.
  for (const f of walk(path.join(root, 'public', 'js')).filter((x) => x.endsWith('.js'))) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/\son(?:error|load|click|change|input|submit|focus|blur|keydown|keyup)=\\?"([^"\\]*)\\?"/g)) {
      if (m[1].includes('${')) {
        dynamic.push(path.basename(f) + ': ' + m[0].slice(0, 80));
        continue;
      }
      addH(decode(m[1]));
    }
  }
  return { scripts: [...scripts].sort(), handlers: [...handlers].sort(), texts: [...texts].sort(), dynamic };
}
const EXT = "'wasm-unsafe-eval' https://accounts.google.com https://cdn.jsdelivr.net";
function policy() {
  const { scripts, handlers, dynamic } = collect();
  if (dynamic.length) throw new Error('handler inline dinamis tidak bisa di-hash (pakai addEventListener): ' + dynamic.join(' | '));
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-hashes' " + [...scripts, ...handlers].join(' ') + ' ' + EXT,
    "worker-src 'self' blob:",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "media-src 'self' data: blob: https:",
    "connect-src 'self' https://*.supabase.co https://vercel.com https://accounts.google.com https://cdn.jsdelivr.net https://tessdata.projectnaptha.com",
    'frame-src https://accounts.google.com https://w.soundcloud.com https://www.youtube-nocookie.com https://www.tiktok.com',
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
const VJ = path.join(root, 'vercel.json');
function apply(csp) {
  const raw = fs.readFileSync(VJ, 'utf8'), j = JSON.parse(raw);
  const body = JSON.stringify(j, null, 2);
  if (body + '\n' !== raw && body !== raw) throw new Error('vercel.json tidak berformat 2 spasi baku, tidak bisa ditulis ulang otomatis');
  const g = j.headers.find((h) => h.source === '/(.*)'), h = g.headers.find((x) => x.key === 'Content-Security-Policy');
  const same = h.value === csp;
  h.value = csp;
  return { same, text: JSON.stringify(j, null, 2) + (raw.endsWith('\n') ? '\n' : '') };
}
module.exports = { policy, collect, apply };
if (require.main === module) {
  const check = process.argv.includes('--check');
  const r = apply(policy());
  if (check) {
    if (!r.same) {
      console.error('CSP di vercel.json basi (jalankan: npm run csp)');
      process.exit(1);
    }
    console.log('CSP sudah sesuai skrip inline.');
  }
  else {
    if (!r.same) fs.writeFileSync(VJ, r.text);
    console.log(r.same ? 'CSP tidak berubah.' : 'CSP di vercel.json diperbarui.');
  }
}
