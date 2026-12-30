#!/usr/bin/env node
// Nomor versi cache (?v=) dihitung dari ISI berkas, jadi tidak ada lagi yang lupa dinaikkan manual.
//   npm run bump          tulis ulang versi di public/index.html dan public/sw.js (jalankan setelah mengubah CSS/JS)
//   npm run bump -- --check   hanya periksa; keluar dengan kode 1 bila ada versi yang basi (dipakai npm run check dan CI)
// Aturan: core, tools, pages, chat, dev, svgam satu versi bersama (modul lazy memakai versi core.js) dan versi ini ditampilkan di
// halaman Info, jadi berupa angka berurutan (516, 517, ...) yang naik 1 setiap isi bundle berubah; statusnya di scripts/bump-state.json.
// style.css, ui, fx, guide, hidup, sholat memakai angka dari hash isi masing-masing. Gambar dan ikon (?v=500/501) tidak disentuh.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), pub = (f) => path.join(root, 'public', f);
const num = (bufs) => {
  const h = crypto.createHash('sha1');
  for (const b of bufs) h.update(b);
  return String(parseInt(h.digest('hex').slice(0, 7), 16));
};
const rd = (f) => fs.readFileSync(pub(f));
const BUNDLE = ['core', 'tools', 'pages', 'chat', 'social', 'dev', 'svgam'], SOLO = ['ui', 'fx', 'guide', 'hidup', 'sholat', 'musik'];

const STATE = path.join(__dirname, 'bump-state.json');
function bundleVersion() {
  const h = num(BUNDLE.map((n) => rd('js/' + n + '.js')));
  let st;
  try {
    st = JSON.parse(fs.readFileSync(STATE, 'utf8'));
  } catch (e) {
    st = null;
  }
  if (!st) {
    const m = /\/js\/core\.js\?v=(\d+)/.exec(rd('index.html').toString('utf8'));
    st = { hash: h, n: m ? Number(m[1]) : 1 };
  }
  const next = st.hash === h ? st : { hash: h, n: st.n + 1 };
  return { n: String(next.n), state: next, changed: next !== st || !fs.existsSync(STATE) };
}
function versions() {
  const b = bundleVersion();
  const v = { css: num([rd('style.css')]), bundle: b.n, _state: b.state, _write: b.changed };
  for (const n of SOLO) v[n] = num([rd('js/' + n + '.js')]);
  return v;
}
function rewrite(text, v) {
  let s = text.replace(/\/style\.css\?v=\d+/g, '/style.css?v=' + v.css);
  s = s.replace(/\/js\/([a-z]+)\.js\?v=\d+/g, (m, n) => BUNDLE.includes(n) ? '/js/' + n + '.js?v=' + v.bundle : SOLO.includes(n) ? '/js/' + n + '.js?v=' + v[n] : m);
  return s;
}
function run(check) {
  const v = versions(), stale = [];
  const files = { 'index.html': (t) => rewrite(t, v), 'sw.js': (t) => rewrite(t, v).replace(/const V='mt-v\d+'/, "const V='mt-v" + num([Buffer.from(JSON.stringify({ ...v, _state: 0, _write: 0 }))]) + "'") };
  if (!check && v._write) fs.writeFileSync(STATE, JSON.stringify(v._state, null, 2) + '\n');
  for (const f of Object.keys(files)) {
    const old = rd(f).toString('utf8'), nw = files[f](old);
    if (old !== nw) {
      stale.push(f);
      if (!check) fs.writeFileSync(pub(f), nw);
    }
  }
  return stale;
}
module.exports = { run, versions, rewrite };
if (require.main === module) {
  const check = process.argv.includes('--check'), stale = run(check);
  if (check) {
    if (stale.length) {
      console.error('Versi cache basi di: ' + stale.join(', ') + ' (jalankan: npm run bump)');
      process.exit(1);
    }
    console.log('Versi cache sudah sesuai isi berkas.');
  }
  else console.log(stale.length ? 'Versi diperbarui di: ' + stale.join(', ') : 'Tidak ada yang perlu diubah.');
}
