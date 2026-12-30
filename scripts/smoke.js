#!/usr/bin/env node
// Uji asap di Chromium: beranda, halaman semua tool, dan satu tool harus tampil tanpa error skrip.
//   node scripts/smoke.js [folder-public]      (bawaan: public)
// Butuh playwright (di CI: npm i --no-save playwright && npx playwright install --with-deps chromium).
const http = require('http'), fs = require('fs'), path = require('path');
const ALL = process.argv.includes('--all');
// Header keamanan (termasuk CSP) dibaca dari vercel.json supaya uji asap berjalan dengan kebijakan yang sama seperti produksi.
const HDR = {};
try {
  const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'vercel.json'), 'utf8'));
  for (const g of j.headers || []) if (g.source === '/(.*)') for (const h of g.headers) HDR[h.key.toLowerCase()] = h.value;
} catch (e) { /* tanpa header */ }
delete HDR['strict-transport-security'];
let pw;
try {
  pw = require('playwright');
} catch (e) {
  try {
    pw = require(process.env.PLAYWRIGHT_PATH || 'playwright');
  } catch (e2) {
    console.error('playwright tidak terpasang');
    process.exit(2);
  }
}
const dir = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(__dirname, '..', 'public'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  if (p.startsWith('/api/')) {
    res.writeHead(200, { ...HDR, 'content-type': 'application/json' });
    return res.end(JSON.stringify({ ok: false, user: null }));
  }
  let f = path.join(dir, p);
  if (!f.startsWith(dir)) {
    res.writeHead(403);
    return res.end();
  }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fs.existsSync(f + '.html') ? f + '.html' : path.join(dir, 'index.html');
  res.writeHead(200, { ...HDR, 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const base = 'http://127.0.0.1:' + server.address().port, errors = [];
  const browser = await pw.chromium.launch(), ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' }), page = await ctx.newPage();
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => console.error('CSP ' + e.violatedDirective + ' ' + e.blockedURI + ' ' + (e.sample || '')));
  });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|net::ERR|accounts\.google|fonts\./i.test(m.text())) errors.push('console: ' + m.text());
  });
  const steps = [];
  const step = async (name, path_, check) => {
    await page.goto(base + path_, { waitUntil: 'load' });
    try {
      await check();
      steps.push('ok   ' + name);
    } catch (e) {
      steps.push('GAGAL ' + name + ' (' + String(e.message).split('\n')[0] + ')');
      errors.push(name);
    }
  };
  await step('beranda', '/', () => page.waitForFunction(() => document.querySelector('main') && document.querySelector('main').innerText.trim().length > 40, null, { timeout: 15000 }));
  await step('semua tool', '/semua-tool', () => page.waitForFunction(() => document.querySelectorAll('main a[href], main [data-tool], main button').length > 20, null, { timeout: 20000 }));
  await step('tool (png-ke-ascii)', '/png-ke-ascii', () => page.waitForFunction(() => document.querySelector('main input[type=file], main textarea, main canvas, main button.primary'), null, { timeout: 20000 }));
  await step('tool (to-figure)', '/to-figure', async () => {
    await page.waitForFunction(() => document.querySelector('main input[type=file]') && /Jadikan figur/.test(document.querySelector('main').innerText), null, { timeout: 20000 });
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: false });
  });
  await step('changelog', '/changelog', () => page.waitForFunction(() => document.querySelector('main').innerText.length > 200, null, { timeout: 20000 }));
  // Setiap handler on*="" yang ada di kode harus lolos CSP (hash sesuai).
  {
    await page.goto(base + '/', { waitUntil: 'load' });
    const texts = require('./csp').collect().texts.filter((t) => !/location\.reload|preventDefault/.test(t));
    const bad = await page.evaluate(async (texts) => {
      const out = [];
      for (const t of texts) {
        const v = [];
        const on = (e) => v.push(e.violatedDirective);
        document.addEventListener('securitypolicyviolation', on);
        const host = document.createElement('div');
        document.body.appendChild(host);
        if (/media='all'/.test(t)) {
          host.innerHTML = '<link rel="stylesheet" media="print" href="/style.css">';
          const l = host.firstChild;
          l.setAttribute('onload', t);
          l.href = '/style.css?x=' + Math.random();
          await new Promise((r) => setTimeout(r, 400));
          if (l.media !== 'all') out.push('tidak jalan: ' + t);
        }
        else {
          host.innerHTML = '<div><img alt="" src="/tidak-ada.png"></div>';
          host.firstChild.firstChild.setAttribute('onerror', t);
          host.firstChild.firstChild.src = '/tidak-ada.png?x=' + Math.random();
          await new Promise((r) => setTimeout(r, 400));
          if (host.querySelector('img') && !/innerHTML|replaceWith/.test(t)) out.push('tidak jalan: ' + t);
        }
        await new Promise((r) => setTimeout(r, 50));
        document.removeEventListener('securitypolicyviolation', on);
        if (v.length) out.push('CSP memblokir: ' + t);
        host.remove();
      }
      return out;
    }, texts);
    if (bad.length) {
      steps.push('GAGAL handler inline: ' + bad.join(' ; '));
      errors.push('handler');
    } else steps.push('ok   handler inline (' + texts.length + ') lolos CSP');
  }
  if (ALL) {
    const root = dir, pages = [];
    for (const f of fs.readdirSync(root)) if (f.endsWith('.html') && f !== 'index.html') pages.push('/' + f.replace(/\.html$/, ''));
    for (const f of fs.existsSync(path.join(root, 'tools')) ? fs.readdirSync(path.join(root, 'tools')) : []) if (f.endsWith('.html')) pages.push('/tools/' + f.replace(/\.html$/, ''));
    let n = 0;
    for (const p of pages) {
      const before = errors.length;
      await page.goto(base + p, { waitUntil: 'load' });
      await page.waitForTimeout(150);
      if (errors.length > before) steps.push('GAGAL halaman ' + p); else n++;
    }
    steps.push('ok   ' + n + ' dari ' + pages.length + ' halaman statis tanpa error/CSP');
  }
  await browser.close();
  server.close();
  console.log(steps.join('\n'));
  if (errors.length) {
    console.error('\nError:\n' + errors.join('\n'));
    process.exit(1);
  }
  console.log('\nUji asap lolos.');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
