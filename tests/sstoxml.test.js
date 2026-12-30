const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), path = require('path');
const SVGAM = require('../public/js/svgam.js');

// "Screenshot" sintetis: latar gelap, kartu terang, dan lingkaran oranye (warna datar seperti tampilan aplikasi)
function fakeShot(w, h) {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = [18, 22, 28];
    if (x > w * 0.1 && x < w * 0.9 && y > h * 0.1 && y < h * 0.4) c = [235, 238, 242];
    const dx = x - w * 0.5, dy = y - h * 0.65;
    if (dx * dx + dy * dy < (w * 0.2) ** 2) c = [255, 140, 40];
    const i = (y * w + x) * 4;
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  }
  return d;
}
const shot = async (opt = {}) => SVGAM.fromImageAsync(fakeShot(120, 240), 120, 240, Object.assign({ title: 'ss', colors: 16, detail: 'rendah', holes: 'jembatan', bersih: true, ink: false, srcW: 1080, srcH: 2160 }, opt));
const textEl = (xml) => {
  const t = SVGAM.parseXML(xml);
  const find = (n) => {
    if (n.name === 'text') return n;
    for (const c of n.children || []) {
      const r = find(c);
      if (r) return r;
    }
    return null;
  };
  return find(t.root || t);
};

test('screenshot jadi layer vektor + satu layer teks di XML', async () => {
  const out = await shot();
  const md = out.model;
  assert.ok(md.layers.length >= 3, 'minimal latar, kartu, dan lingkaran');
  md.text = { value: 'Halo Malik', color: '#ffcc00', pos: 'bawah', on: true };
  const xml = SVGAM.toXML(md);
  assert.equal((xml.match(/<text /g) || []).length, 1);
  assert.match(xml, /text="Halo Malik"/);
  assert.match(xml, /<fillColor value="#ffffcc00" \/>\s*<\/text>/);
  const y = Math.round(md.height * 0.88 * 10000) / 10000;
  assert.ok(xml.includes('<location value="' + md.width / 2 + ',' + y + ',0" />'), 'posisi bawah di tengah kanvas');
  assert.ok(xml.lastIndexOf('<text ') > xml.lastIndexOf('<shape '), 'teks paling atas (layer terakhir)');
  const ids = [...xml.matchAll(/ id="(\d+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'id layer unik');
});

test('posisi atas/tengah/bawah dan warna salah jatuh ke bawaan', async () => {
  const md = (await shot()).model;
  for (const [pos, f] of [['atas', 0.12], ['tengah', 0.5], ['bawah', 0.88]]) {
    md.text = { value: 'x', color: 'bukan-warna', pos, on: true };
    const xml = SVGAM.toXML(md);
    assert.ok(xml.includes(',' + Math.round(md.height * f * 10000) / 10000 + ',0"'), pos);
    assert.match(xml, /<fillColor value="#ffffffff" \/>\s*<\/text>/);
  }
});

test('teks di-escape, 1 baris, dan dipotong 120 karakter', async () => {
  const md = (await shot()).model;
  md.text = { value: 'a "b" & <c>\nbaris dua' + 'z'.repeat(200), color: '#ffffff', pos: 'tengah', on: true };
  const xml = SVGAM.toXML(md);
  assert.match(xml, /text="a &quot;b&quot; &amp; &lt;c&gt; baris dua/);
  assert.ok(!/text="[^"]*\n/.test(xml));
  assert.ok(/text="([^"]*)"/.exec(xml)[1].length < 200, 'dipotong');
  assert.doesNotThrow(() => SVGAM.parseXML(xml), 'XML tetap valid');
});

test('tanpa teks (kosong, dimatikan, atau tidak ada) XML sama persis dengan sebelumnya', async () => {
  const md = (await shot()).model;
  delete md.text;
  const base = SVGAM.toXML(md);
  assert.ok(!base.includes('<text '));
  for (const t of [{ value: '   ', on: true }, { value: 'Halo', on: false }, { value: '', on: true }]) {
    md.text = t;
    assert.equal(SVGAM.toXML(md), base);
  }
});

test('pratinjau menggambar teks hanya bila ada', async () => {
  const md = (await shot()).model;
  const calls = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (...a) => calls.push(a) : () => { }), set: () => true });
  delete md.text;
  SVGAM.draw(ctx, md, 1);
  assert.equal(calls.length, 0);
  md.text = { value: 'Halo', color: '#ffffff', pos: 'atas', on: true };
  SVGAM.draw(ctx, md, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'Halo');
  assert.equal(calls[0][1], md.width / 2);
});

test('SS ke XML tidak mengaktifkan OCR atau teks tambahan secara otomatis', () => {
  const tools = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'tools.js'), 'utf8');
  const start = tools.indexOf("{id:'ss-ke-xml'");
  const end = tools.indexOf("{id:'kalkulator-cicilan'", start);
  const html = tools.slice(start, end);
  assert.match(html, /id=\"ssy\"\s*>/);
  assert.match(html, /id=\"sso\"\s*>/);
  assert.doesNotMatch(html, /id=\"ssy\" checked/);
  assert.doesNotMatch(html, /id=\"sso\" checked/);
  assert.match(html, /font atau ukuran aslinya/);
});

test('tool ss-ke-xml terdaftar di tools.js dan core.js', () => {
  const root = path.join(__dirname, '..', 'public', 'js'), tools = fs.readFileSync(path.join(root, 'tools.js'), 'utf8'), core = fs.readFileSync(path.join(root, 'core.js'), 'utf8');
  assert.match(tools, /\{id:'ss-ke-xml',name:'Screenshot ke XML AM',desc:'/);
  assert.match(core, /\['ss-ke-xml','Screenshot ke XML AM'\]/);
  assert.match(core, /META\['ss-ke-xml'\]=/);
  assert.match(core, /'ss-ke-xml':'tools'/);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'tools', 'ss-ke-xml.html')));
});

// Regresi: screenshot mode gelap (latar, kartu, dan header beda tipis) tidak boleh melebur jadi satu warna, dan sisi lurus tidak boleh miring
const wn = (R, x, y) => {
  let w = 0;
  for (let i = 0; i < R.length; i++) {
    const a = R[i], b = R[(i + 1) % R.length];
    if (a[1] <= y) {
      if (b[1] > y && ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) > 0) w++;
    } else if (b[1] <= y && ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) < 0) w--;
  }
  return w;
};
const topFill = (layers, x, y) => {
  let c = null;
  for (const l of layers) if (l.rings.some((R) => wn(R, x, y) !== 0)) c = l.fill.slice(3);
  return c;
};
function darkShot(w, h) { // latar (15,17,22), dua kartu (28,32,42), bar terang
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = [15, 17, 22];
    for (const y0 of [h * 0.1, h * 0.45]) if (x > w * 0.05 && x < w * 0.95 && y > y0 && y < y0 + h * 0.25) c = [28, 32, 42];
    if (x > w * 0.2 && x < w * 0.7 && y > h * 0.14 && y < h * 0.16) c = [235, 238, 242];
    const i = (y * w + x) * 4;
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  }
  return d;
}
test('mode ui: nada gelap yang mirip tetap terpisah dan tepi kartu tetap lurus', async () => {
  const W = 200, H = 400;
  for (const colors of [16, 32, 64]) {
    const out = await SVGAM.fromImageAsync(darkShot(W, H), W, H, { title: 'g', colors, detail: 'sedang', holes: 'jembatan', bersih: true, ink: false, ui: true, uiTol: 0.5, srcW: W, srcH: H, canvas: 'auto' });
    const m = out.model, k = m.width / W;
    const card = topFill(m.layers, W * 0.5 * k, H * 0.3 * k), gap = topFill(m.layers, W * 0.5 * k, H * 0.4 * k);
    assert.ok(card && gap && card !== gap, 'kartu dan latar harus beda warna (K=' + colors + ')');
    assert.ok(Math.abs(parseInt(card.slice(0, 2), 16) - 28) <= 3 && Math.abs(parseInt(gap.slice(0, 2), 16) - 15) <= 3, 'warna asli, tidak dibulatkan ke hitam (K=' + colors + '): ' + card + ' / ' + gap);
    // tepi kiri kartu lurus: titik tepat di dalam tepi (x=7%) berwarna kartu, tepat di luar (x=3%) berwarna latar, di dekat sudut atas maupun bawah kartu
    for (const yy of [0.12, 0.2, 0.33]) {
      assert.equal(topFill(m.layers, W * 0.07 * k, H * yy * k), card, 'dalam tepi kiri kartu y=' + yy);
      assert.equal(topFill(m.layers, W * 0.03 * k, H * yy * k), gap, 'luar tepi kiri kartu y=' + yy);
    }
  }
});

test('mode foto (tanpa ui) tidak berubah: tetap memakai penghalus dan penggabungan warna lama', async () => {
  const W = 200, H = 400;
  const a = await SVGAM.fromImageAsync(darkShot(W, H), W, H, { title: 'g', colors: 16, detail: 'sedang', bersih: true, ink: false, srcW: W, srcH: H });
  const b = await SVGAM.fromImageAsync(darkShot(W, H), W, H, { title: 'g', colors: 16, detail: 'sedang', bersih: true, ink: false, srcW: W, srcH: H, ui: false });
  assert.equal(SVGAM.toXML(a.model), SVGAM.toXML(b.model));
});


test('OCR: teks dihapus dari gambar, warna teks terbaca, dan tiap baris jadi layer teks sendiri', async () => {
  const w = 200, h = 120, d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    d[i * 4] = 20;
    d[i * 4 + 1] = 30;
    d[i * 4 + 2] = 40;
    d[i * 4 + 3] = 255;
  }
  for (let y = 40; y < 52; y++) for (let x = 30; x < 110; x++) {
    const i = (y * w + x) * 4;
    d[i] = 255;
    d[i + 1] = 200;
    d[i + 2] = 0;
  }
  const items = SVGAM.ocrPrepare(d, w, h, [
    { text: 'Halo Dunia', conf: 90, x0: 30, y0: 40, x1: 110, y1: 52 },
    { text: 'sampah', conf: 30, x0: 30, y0: 80, x1: 90, y1: 92 },
    { text: '???', conf: 95, x0: 120, y0: 10, x1: 160, y1: 22 }
  ]);
  assert.equal(items.length, 1, 'confidence rendah dan tanpa huruf/angka dibuang');
  assert.equal(items[0].value, 'Halo Dunia');
  assert.equal(items[0].color, '#ffc800');
  const i0 = (45 * w + 60) * 4;
  assert.deepEqual([d[i0], d[i0 + 1], d[i0 + 2]], [20, 30, 40], 'tulisan ditimpa warna latar');
  const md = (await SVGAM.fromImageAsync(d, w, h, { title: 'o', colors: 16, detail: 'rendah', holes: 'jembatan', bersih: false, ink: false, ui: true, srcW: 1080, srcH: 648 })).model;
  md.texts = [{ value: 'A & "B"', color: '#ffc800', x: 100, y: 200, size: 40, on: true }, { value: 'mati', color: '#ffffff', x: 1, y: 1, size: 10, on: false }];
  const xml = SVGAM.toXML(md);
  assert.equal((xml.match(/<text /g) || []).length, 1, 'yang dicentang saja');
  assert.match(xml, /text="A &amp; &quot;B&quot;"/);
  assert.match(xml, /<fillColor value="#ffffc800" \/>\s*<\/text>/);
  assert.ok(xml.includes('<location value="100,200,0" />'));
  const ids = [...xml.matchAll(/ id="(\d+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'id unik');
});


test('OCR: baris dengan celah lebar antar kata dipecah jadi dua teks', () => {
  const w = 400, h = 100, d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    d[i * 4] = 10;
    d[i * 4 + 1] = 10;
    d[i * 4 + 2] = 10;
    d[i * 4 + 3] = 255;
  }
  const box = (x0, x1) => {
    for (let y = 40; y < 52; y++) for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 240;
    }
  };
  box(20, 70);
  box(80, 120);
  box(300, 380);
  const W = (text, x0, x1) => ({ text, confidence: 90, bbox: { x0, y0: 40, x1, y1: 52 } });
  const items = SVGAM.ocrPrepare(d, w, h, [{ text: 'halo dunia +62812', conf: 90, x0: 20, y0: 40, x1: 380, y1: 52, words: [W('halo', 20, 70), W('dunia', 80, 120), W('+62812', 300, 380)] }]);
  assert.equal(items.length, 2);
  assert.deepEqual(items.map((i) => i.value).sort(), ['+62812', 'halo dunia']);
});


test('mode maksimal SS mempertahankan satu piksel aksen dan memakai kontur lebih presisi', async () => {
  const w = 48, h = 48, d = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    d[i * 4] = 16;
    d[i * 4 + 1] = 18;
    d[i * 4 + 2] = 22;
    d[i * 4 + 3] = 255;
  }
  // Satu piksel merah kecil yang sering hilang saat tahap pembersihan bercak.
  const at = (22 * w + 22) * 4;
  d[at] = 255;
  d[at + 1] = 40;
  d[at + 2] = 40;
  const out = await SVGAM.fromImageAsync(d, w, h, { title: 'detail', colors: 128, detail: 'tinggi', ui: true, uiPrecision: true, uiTol: 0.14, ink: false, srcW: w, srcH: h });
  const m = out.model, k = m.width / w;
  const c = topFill(m.layers, 22.5 * k, 22.5 * k);
  assert.ok(c, 'piksel aksen tidak boleh hilang');
  assert.ok(parseInt(c.slice(0, 2), 16) > 180 && parseInt(c.slice(2, 4), 16) < 100, 'warna aksen merah dipertahankan: ' + c);
});

test('UI SS ke XML menawarkan mode maksimal dan mengaktifkannya hanya saat dipilih', () => {
  const tools = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'tools.js'), 'utf8');
  const start = tools.indexOf("{id:'ss-ke-xml'");
  const end = tools.indexOf("{id:'kalkulator-cicilan'", start);
  const html = tools.slice(start, end);
  assert.match(html, /value="maksimal"/);
  assert.match(html, /uiPrecision:!!Q\.p/);
  assert.match(html, /128 warna/);
});


test('SS ke XML tidak memperbesar screenshot sumber dan membatasi kanvas hingga 4 juta piksel', () => {
  const tools = fs.readFileSync(path.join(__dirname, '..', 'public/js/tools.js'), 'utf8');
  assert.match(tools, /pixelCap=4000000/);
  assert.match(tools, /Math\.min\(1,sd\/mx,Math\.sqrt\(pixelCap\/\(iw\*ih\)\)\)/);
  assert.match(tools, /imageSmoothingEnabled=Q\.p\?false:k<1/);
});


test('resize mode Maksimal memakai nearest-neighbor agar piksel screenshot tidak tercampur', () => {
  const tools = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'tools.js'), 'utf8');
  assert.match(tools, /imageSmoothingEnabled=Q\.p\?false:k<1/);
  assert.match(tools, /if\(k<1&&!Q\.p\)cx\.imageSmoothingQuality='high'/);
});

test('mode Maksimal tidak menumpuk lapisan garis otomatis di atas kontur screenshot', () => {
  const tools = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'tools.js'), 'utf8');
  const start = tools.indexOf("maksimal:{c:128");
  assert.ok(start >= 0, 'preset Maksimal ditemukan');
  const end = tools.indexOf('}', start);
  const preset = tools.slice(start, end + 1);
  assert.match(preset, /i:false/, 'lapisan garis otomatis dimatikan untuk menghindari kontur ganda');
  assert.match(preset, /p:true/, 'presisi piksel tetap aktif');
});
