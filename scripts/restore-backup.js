#!/usr/bin/env node
// Pulihkan cadangan harian (api/_backup.js).
//   node scripts/restore-backup.js berkas.bin                 lihat isi ringkas (tidak mengubah apa pun)
//   node scripts/restore-backup.js berkas.bin --json hasil.json   simpan isi yang sudah didekripsi
//   node scripts/restore-backup.js berkas.bin --apply            isi data yang HILANG di Redis (HSETNX, tidak menimpa)
//   ... --apply --overwrite                                      timpa semua (hanya untuk pemulihan penuh)
// Kunci: env BACKUP_KEY, atau SESSION_SECRET bila BACKUP_KEY tidak dipakai. Untuk --apply isi juga UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN.
const fs = require('fs'), path = require('path');
const B = require('../api/_backup');
const [file] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!file) {
  console.error('Pemakaian: node scripts/restore-backup.js berkas.bin [--json keluaran.json] [--apply [--overwrite]]');
  process.exit(2);
}
(async () => {
  const snap = B.open(fs.readFileSync(path.resolve(file)));
  console.log('Cadangan tanggal', new Date(snap.at).toISOString());
  for (const [k, v] of Object.entries(snap.hashes)) console.log('  ' + k + ': ' + Object.keys(v).length + ' entri');
  for (const k of Object.keys(snap.strings)) console.log('  ' + k + ': ada');
  const ji = process.argv.indexOf('--json');
  if (ji > 0) {
    fs.writeFileSync(process.argv[ji + 1], JSON.stringify(snap, null, 2));
    console.log('Ditulis ke', process.argv[ji + 1]);
  }
  if (!process.argv.includes('--apply')) return;
  const R = require('../api/_redis');
  if (!R.configured()) throw new Error('Redis belum dikonfigurasi (env UPSTASH_REDIS_REST_URL/TOKEN)');
  const ow = process.argv.includes('--overwrite'), cmds = [];
  for (const [k, h] of Object.entries(snap.hashes)) for (const [f, v] of Object.entries(h)) cmds.push([ow ? 'HSET' : 'HSETNX', k, f, v]);
  for (const [k, v] of Object.entries(snap.strings)) cmds.push(ow ? ['SET', k, v] : ['SET', k, v, 'NX']);
  let n = 0;
  for (let i = 0; i < cmds.length; i += 200) {
    const r = await R.run(cmds.slice(i, i + 200));
    n += r.filter((x) => x === 1 || x === 'OK').length;
  }
  console.log((ow ? 'Ditimpa/ditulis: ' : 'Diisi (yang belum ada): ') + n + ' dari ' + cmds.length);
})().catch((e) => {
  console.error('GAGAL:', e.message);
  process.exit(1);
});
