const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const tools = fs.readFileSync(path.join(root, 'public/js/tools.js'), 'utf8');
const core = fs.readFileSync(path.join(root, 'public/js/core.js'), 'utf8');
const seo = fs.readFileSync(path.join(root, 'public/tools/otp-tester.html'), 'utf8');
const sitemap = fs.readFileSync(path.join(root, 'public/sitemap.xml'), 'utf8');
const start = tools.indexOf('function otpTesterTool(){');
const end = tools.indexOf('\n\nfunction ambulkTool(){', start);
const source = tools.slice(start, end);

test('OTP Tester terdaftar di aplikasi dan halaman SEO', () => {
  assert.ok(start >= 0, 'fungsi OTP Tester ditemukan');
  assert.match(tools, /\{id:'otp-tester',name:'OTP Tester \(Sandbox\)'/);
  assert.match(core, /\['otp-tester','OTP Tester \(Sandbox\)'\]/);
  assert.match(core, /'otp-tester':\{c:'#4fd69a',note:'LOKAL'/);
  assert.match(sitemap, /https:\/\/www\.maliktools\.biz\.id\/tools\/otp-tester/);
});

test('OTP Tester hanya simulasi lokal dan tidak memanggil provider atau endpoint jaringan', () => {
  assert.match(source, /Simulasi OTP saja/);
  assert.match(source, /crypto\.getRandomValues/);
  assert.doesNotMatch(source, /\bfetch\s*\(|\bapi\s*\(/);
  assert.doesNotMatch(source, /api-cloud|spamotp|X-API-Key|120 layanan/i);
});

test('OTP Tester menerapkan nomor dan persetujuan, expiry, cooldown, dan maksimal tiga percobaan', () => {
  assert.match(source, /\^08\\d\{8,11\}\$/);
  assert.match(source, /!consent\.checked/);
  assert.match(source, /5\*60\*1000/);
  assert.match(source, /30\*1000/);
  assert.match(source, /attempts>=3/);
  assert.match(source, /attempts\+\+/);
});
