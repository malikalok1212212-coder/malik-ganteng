#!/usr/bin/env node
// Minify JS publik saat build di Vercel (npm run build). Sumber di repo tetap terbaca dan dipakai tes; hanya hasil deploy yang dikecilkan.
//   Di Vercel (env VERCEL): menimpa public/js/*.js dan public/sw.js di mesin build (tidak ikut ke repo).
//   Lokal: tidak menyentuh apa pun, kecuali dipaksa:  node scripts/build-js.js --out <folder-salinan-public>
// Aman: bila esbuild tidak ada atau satu berkas gagal diminify/diperiksa, berkas itu dibiarkan apa adanya dan deploy tetap jalan.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const oi = process.argv.indexOf('--out');
const pub = oi > 0 ? path.resolve(process.argv[oi + 1]) : path.join(root, 'public');
if (oi < 0 && !process.env.VERCEL) {
  console.log('build-js: dilewati (bukan build Vercel; pakai --out <folder> untuk mencoba).');
  process.exit(0);
}
let es;
try {
  es = require('esbuild');
} catch (e) {
  try {
    es = require(process.env.ESBUILD_PATH || 'esbuild');
  } catch (e2) {
    console.warn('build-js: esbuild tidak ada, JS dikirim tanpa minify.');
    process.exit(0);
  }
}
const files = fs.readdirSync(path.join(pub, 'js')).filter((f) => f.endsWith('.js')).map((f) => path.join('js', f)).concat(fs.existsSync(path.join(pub, 'sw.js')) ? ['sw.js'] : []);
let before = 0, after = 0, skipped = 0;
for (const f of files) {
  const p = path.join(pub, f), code = fs.readFileSync(p, 'utf8');
  try {
    // Tanpa bundling: nama tingkat atas (dipakai bersama antar-berkas lewat lingkup global) tidak diganti.
    const out = es.transformSync(code, { minify: true, target: 'es2020', legalComments: 'none', charset: 'utf8' }).code;
    new vm.Script(out, { filename: f }); // pastikan hasil masih sah
    if (out.length < code.length) {
      fs.writeFileSync(p, out);
      before += code.length;
      after += out.length;
    }
  } catch (e) {
    skipped++;
    console.warn('build-js: ' + f + ' dibiarkan (' + String(e.message).split('\n')[0] + ')');
  }
}
console.log('build-js: ' + files.length + ' berkas, ' + (before / 1024).toFixed(0) + ' KB -> ' + (after / 1024).toFixed(0) + ' KB' + (skipped ? ', dilewati ' + skipped : ''));
