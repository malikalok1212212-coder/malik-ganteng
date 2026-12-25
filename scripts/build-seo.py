#!/usr/bin/env python3
"""Buat halaman SEO per tool, sitemap.xml, dan robots.txt dari array TOOLS_FULL di public/js/tools.js.

Jalankan dari folder proyek setiap kali menambah atau mengubah tool:
    python3 scripts/build-seo.py
Hasil: public/tools/<id>.html (tampil di /tools/<id>), public/sitemap.xml, public/robots.txt
"""
import re, json, html, colorsys, pathlib, collections, hashlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / 'public'
SITE = 'https://www.maliktools.biz.id'
LASTMOD = '2026-12-24'  # lastmod sitemap
LASTMOD_ID = '1 Desember 2026'  # tanggal teks kebijakan; ubah hanya bila isi Privasi/Syarat berubah
MUV = str(int(hashlib.sha1((pathlib.Path(__file__).resolve().parent.parent / 'public' / 'js' / 'musik.js').read_bytes()).hexdigest()[:7], 16))  # sama dengan scripts/bump.js
CSSV = 607  # versi ?v= page.css, naikkan setiap page.css diubah

src = (PUB / 'js' / 'tools.js').read_text(encoding='utf8')
start = src.index('const TOOLS_FULL=[')
un = lambda x: x.replace("\\'", "'").replace('\\\\', '\\')
tools, seen = [], set()
for m in re.finditer(r"\{id:'([a-z0-9-]+)',name:'((?:[^'\\]|\\.)*)',desc:'((?:[^'\\]|\\.)*)'", src[start:]):
    if m[1] not in seen:
        seen.add(m[1])
        tools.append((m[1], un(m[2]), un(m[3])))

# Kategori tiap tool (dari CAT di public/js/core.js) dipakai untuk tautan terkait dan FAQ khas kategori.
CATS = {}
_core = (PUB / 'js' / 'core.js').read_text(encoding='utf8')
_m = re.search(r"const CAT=\{([^}]*)\}", _core)
for k, v in re.findall(r"'([a-z0-9-]+)':'([a-z]+)'", _m.group(1) if _m else ''):
    CATS[k] = v
CAT_NAME = {'dl': 'downloader', 'canvas': 'maker gambar', 'util': 'utilitas', 'anime': 'anime dan komik', 'spotify': 'musik', 'am': 'premium', 'gc': 'pengecekan nomor', 'stalk': 'stalker akun', 'tools': 'tools lain'}
CAT_FAQ = {
    'dl': ('Apakah video yang diunduh punya watermark?', 'Hasil mengikuti yang disediakan sumbernya. Unduhlah hanya konten milikmu sendiri atau yang pemiliknya mengizinkan, dan hormati hak cipta.'),
    'canvas': ('Apakah gambar hasilnya bisa dipakai bebas?', 'Hasil dibuat dari isianmu, jadi kamu bebas memakainya untuk keperluan pribadi. Pastikan foto, logo, atau teks yang kamu masukkan memang boleh kamu pakai.'),
    'util': ('Apakah data yang saya isi dikirim ke server?', 'Hitungan dan pengolahan utilitas berjalan di browser perangkatmu. Isianmu tidak disimpan di server Malik Tools.'),
    'anime': ('Dari mana data anime dan komik berasal?', 'Daftar diambil dari penyedia pihak ketiga, jadi ketersediaan judul dan episode bisa berubah sewaktu-waktu.'),
    'spotify': ('Apakah lagu yang diputar bisa disimpan?', 'Pemutar dipakai untuk mendengarkan di browser. Hak cipta lagu tetap milik pemiliknya.'),
}

# Data tambahan per tool untuk bagian "Cara pakai" dan FAQ: label tombol dan nama isian (bila ada di baris tool).
CREDITS = {}
cr = (ROOT / 'api' / '_credits.js').read_text(encoding='utf8')
mcr = re.search(r'const CREDIT_TOOLS = \{([^}]*)\}', cr)
for k, v in re.findall(r"'([a-z0-9-]+)':\s*(\d+)", mcr.group(1) if mcr else ''):
    CREDITS[k] = int(v)
meta = {}
for line in src[start:].split('\n'):
    mi = re.search(r"\{id:'([a-z0-9-]+)'", line)
    if not mi:
        continue
    lab = [un(x) for x in re.findall(r"[{,]label:'((?:[^'\\]|\\.)*)'", line)]
    btn = re.search(r"[,{]btn:'((?:[^'\\]|\\.)*)'", line)
    meta.setdefault(mi[1], {'inputs': lab, 'btn': un(btn[1]) if btn else ''})

# Warna aksen: ungu yang paling sering dipakai di style.css (fallback #8b5cf6)
accent = '#8b5cf6'
css_path = PUB / 'style.css'
if css_path.exists():
    cnt = collections.Counter(h.lower() for h in re.findall(r'#([0-9a-fA-F]{6})\b', css_path.read_text(encoding='utf8')))
    for h, _ in cnt.most_common():
        r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
        hue, sat, val = colorsys.rgb_to_hsv(r, g, b)
        if 0.69 <= hue <= 0.80 and sat >= 0.4 and val >= 0.5:
            accent = '#' + h
            break

PAGE = """<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>@TITLE@</title>
<meta name="description" content="@DESC@">
<meta name="robots" content="index,follow">
<meta name="theme-color" content="#0a0a0b">
<link rel="canonical" href="@URL@">
<link rel="icon" href="/favicon.ico?v=708" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=707">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Malik Tools">
<meta property="og:locale" content="id_ID">
<meta property="og:title" content="@TITLE@">
<meta property="og:description" content="@DESC@">
<meta property="og:url" content="@URL@">
<meta property="og:image" content="@SITE@/og.jpg?v=703">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">@LD@</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Montserrat:ital,wght@1,800&family=Inter:wght@400;500;600;700&display=swap" media="print" onload="this.media='all'">
<link rel="stylesheet" href="/page.css?v=@CSSV@">
<script>try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'dark'}catch(e){document.documentElement.dataset.theme='dark'}</script>
</head>
<body>
<header class="bar"><div class="wrap"><a class="brand" href="/"><img src="/logo.jpg?v=707" alt="" width="34" height="34"><span>Malik Tools</span></a><button type="button" class="ib" id="th" aria-label="Ganti tema"><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/></svg></button><a class="go" href="/">Buka</a></div></header>
<main class="wrap">
<span class="tag">Tool gratis</span>
<h1>@NAME@</h1>
<p class="lead">@DESC@</p>
<a class="cta" href="/@ID@">Buka @NAME@</a>
<p class="note">Gratis dipakai langsung di browser. Masuk dengan akun untuk memakai tool.</p>
@HOWTO@
<section class="cd"><h2>Tools lainnya</h2><ul class="tl">@LIST@</ul></section>
</main>
<div class="wrap"><footer><nav class="fl" aria-label="Informasi"><a href="/tentang">Tentang</a><a href="/privasi">Privasi</a><a href="/syarat">Syarat</a><a href="/bantuan">Bantuan</a></nav><p>Malik Tools, kumpulan tools gratis di browser.</p></footer></div>
<script src="/js/musik.js?v=@MUV@" defer></script>
<script>(function(){var r=document.documentElement,m=document.querySelector('meta[name=theme-color]');function tc(){if(m)m.content=r.dataset.theme==='light'?'#f7f7f8':'#0a0a0b'}tc();document.getElementById('th').onclick=function(){var n=r.dataset.theme==='light'?'dark':'light';r.dataset.theme=n;tc();try{localStorage.setItem('theme',n)}catch(e){}}})()</script>
</body>
</html>
"""

out = PUB / 'tools'
out.mkdir(exist_ok=True)
for f in out.glob('*.html'):
    f.unlink()


def short(d):
    d = d.strip()
    if len(d) > 150:
        d = d[:147].rsplit(' ', 1)[0].rstrip('.,;:') + '...'
    elif len(d) < 110:
        d = d.rstrip('.') + '. Gratis di Malik Tools.'
    return d


def howto(tid, name, desc):
    """Langkah pakai dan FAQ yang spesifik per tool (dari label isian, tombol, dan harga koin). Mengembalikan (html, daftar tanya-jawab)."""
    m = meta.get(tid, {'inputs': [], 'btn': ''})
    ins = [i for i in m['inputs'] if i and len(i) <= 60][:4]
    if tid == 'otp-tester':
        steps = [
            'Buka OTP Tester (Sandbox) dan masukkan nomor HP milik sendiri atau nomor yang kamu berwenang uji.',
            'Centang persetujuan pengujian, lalu tekan tombol “Buat OTP Demo”.',
            'Salin kode simulasi 6 digit yang tampil dan masukkan ke kolom verifikasi.',
            'Tekan “Verifikasi OTP” untuk memeriksa apakah kode simulasi cocok dan masih berlaku.',
        ]
    else:
        steps = [f'Buka halaman {name} di Malik Tools dan masuk dengan akun.']
        steps.append(('Isi ' + ', '.join(f'“{i}”' for i in ins) + '.') if ins else 'Isi data yang diminta di halaman tool, misalnya tautan, teks, atau foto.')
        steps.append(f'Tekan tombol “{m["btn"]}”.' if m['btn'] else 'Tekan tombol proses di bawah isian.')
        steps.append('Tunggu sebentar sampai hasilnya muncul, lalu unduh atau salin hasilnya.')
    price = CREDITS.get(tid) or CREDITS.get({'am-premium': 'am-verif'}.get(tid, ''), 0)
    if price:
        cost = f'Tidak sepenuhnya gratis: satu kali pemakaian {name} memakai {price} koin. Akun baru mendapat jatah koin gratis, dan koin tambahan bisa dibeli di menu Beli Koin.'
    else:
        cost = f'Ya. {name} gratis dipakai tanpa biaya per pemakaian. Kamu hanya perlu masuk dengan akun.'
    faq = [
        (f'Bagaimana cara memakai {name}?', ' '.join(f'{i + 1}. {t}' for i, t in enumerate(steps))),
        (f'Apakah {name} gratis?', cost),
        (f'Apakah perlu memasang aplikasi untuk memakai {name}?', f'Tidak perlu. {name} dipakai langsung dari browser di HP atau komputer, tanpa memasang aplikasi.'),
    ]
    cat = CATS.get(tid, 'tools')
    if cat in CAT_FAQ:
        faq.append(CAT_FAQ[cat])
    if re.search(r'browser|perangkatmu', desc, re.I) and cat != 'util':
        faq.append((f'Apakah foto atau data saya aman di {name}?', 'Pengolahan berjalan di perangkatmu, jadi isianmu tidak diunggah ke server Malik Tools.'))
    e = html.escape
    body = ('<section class="cd"><h2>Cara pakai</h2><ol>' + ''.join(f'<li>{e(t)}</li>' for t in steps) + '</ol></section>\n'
            '<section class="cd"><h2>Pertanyaan umum</h2>' + ''.join(f'<h3>{e(q)}</h3><p>{e(a)}</p>' for q, a in faq[1:]) + '</section>')
    return body, faq


for tid, name, desc in tools:
    url = f'{SITE}/tools/{tid}'
    d = short(desc)
    hw_html, hw_faq = howto(tid, name, desc)
    ld = json.dumps([
        {'@context': 'https://schema.org', '@type': 'SoftwareApplication', 'name': name, 'description': d,
         'url': url, 'applicationCategory': 'UtilitiesApplication', 'operatingSystem': 'Web',
         'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'IDR'}},
        {'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Malik Tools', 'item': SITE + '/'},
            {'@type': 'ListItem', 'position': 2, 'name': name, 'item': url}]},
        {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [
            {'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in hw_faq[1:]]},
    ], ensure_ascii=False).replace('</', '<\\/')
    same = [(i, n) for i, n, _ in tools if i != tid and CATS.get(i, 'tools') == CATS.get(tid, 'tools')]
    rest = [(i, n) for i, n, _ in tools if i != tid and (i, n) not in same]
    items = ''.join(f'<li><a href="/tools/{i}">{html.escape(n)}</a></li>' for i, n in (same + rest)[:14])
    page = (PAGE.replace('@TITLE@', html.escape(f'{name} gratis online | Malik Tools'))
            .replace('@DESC@', html.escape(d, quote=True)).replace('@URL@', url).replace('@SITE@', SITE)
            .replace('@LD@', ld).replace('@ACCENT@', accent).replace('@NAME@', html.escape(name))
            .replace('@ID@', tid).replace('@LIST@', items).replace('@HOWTO@', hw_html).replace('@CSSV@', str(CSSV)).replace('@MUV@', MUV))
    (out / f'{tid}.html').write_text(page, encoding='utf8')

# ---- Halaman informasi (kepercayaan): /tentang /privasi /syarat /bantuan ----
INFO = re.sub(r'<main class="wrap">.*?</main>', '<main class="wrap prose">@BODY@</main>', PAGE, flags=re.S)
assert '@BODY@' in INFO

# v605: halaman info dibuat satu bahasa dengan aplikasi: header ada tombol kembali (tanpa logo), dan bilah bawah Beranda, Tools, Koin, Profil.
_IS = lambda d: '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'
_BACK = '<a class="ib back" href="/" aria-label="Kembali ke beranda">' + _IS('<path d="M19 12H5M11 6l-6 6 6 6"/>') + '</a>'
INFO = INFO.replace('<body>', '<body class="info">', 1)
INFO = re.sub(r'<a class="brand" href="/"><img[^>]*><span>Malik Tools</span></a>', _BACK + '<a class="brand" href="/"><span>Malik Tools</span></a>', INFO, count=1)
assert 'class="ib back"' in INFO
_DOCK = ('<nav class="idock" aria-label="Navigasi utama">'
         '<a href="/">' + _IS('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>') + '<span>Beranda</span></a>'
         '<a href="/semua-tool">' + _IS('<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>') + '<span>Tools</span></a>'
         '<a href="/chat"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4z"/></svg><span>Chat</span></a><a href="/role">' + _IS('<path d="M4 19h16M4 8l4 4 4-7 4 7 4-4-2 11H6z"/>') + '<span>Koin</span></a>'
         '<a href="/profil">' + _IS('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>') + '<span>Profil</span></a></nav>\n')
INFO = INFO.replace('<script src="/js/musik.js', _DOCK + '<script src="/js/musik.js', 1)
assert 'idock' in INFO

WA = 'https://wa.me/6285726471452'
CH = 'https://whatsapp.com/channel/0029VbEOTvX6GcGLFkDqfv22'
N = len(re.findall(r"^\['[a-z0-9-]+',", re.search(r"const TOOL_IDX=\[(.*?)\n\];", _core, re.S).group(1), re.M))  # semua tool (termasuk downloader tanpa halaman statis), sama dengan angka di beranda
LABELS = {'tentang': 'Tentang', 'privasi': 'Privasi', 'syarat': 'Syarat', 'bantuan': 'Bantuan'}
TOC_PAGES = {'privasi', 'syarat'}  # halaman panjang: tampilkan "Lompat ke"
INAV = '<nav class="inav" aria-label="Halaman informasi">' + ''.join(f'<a href="/{k}">{v}</a>' for k, v in LABELS.items()) + '</nav>'
ICON_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z"/></svg>'
ICON_CH = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11v2a1 1 0 001 1h2l5 4V6L6 10H4a1 1 0 00-1 1zM15 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/></svg>'


def slug_of(text):
    t = re.sub(r'[^a-z0-9]+', '-', re.sub(r'<[^>]+>', '', text).lower()).strip('-')
    return t or 'bagian'


def cards(body, slug):
    """Bungkus tiap <h2> jadi kartu; beri id supaya bisa dilompati; sisipkan 'Lompat ke' untuk halaman panjang."""
    head, *secs = re.split(r'(?=<h2>)', body)
    ctas, out, toc = [], [], []
    for sec in secs:
        for m in re.findall(r'<p><a class="cta[ "].*?</a></p>', sec, flags=re.S):
            ctas.append(m)
            sec = sec.replace(m, '')
        title = re.match(r'<h2>(.*?)</h2>', sec, flags=re.S).group(1)
        sid = slug_of(title)
        toc.append((sid, title))
        out.append(f'<section class="cd" id="{sid}">' + sec.replace('<h2>', '<h2>', 1).strip() + '</section>')
    if slug in TOC_PAGES:
        nav = '<nav class="toc" aria-label="Lompat ke"><span>Lompat ke</span>' + ''.join(f'<a href="#{i}">{t}</a>' for i, t in toc) + '</nav>'
        head = head.rstrip() + '\n' + nav + '\n'
    return INAV + '\n' + head + '\n'.join(out) + '\n' + ''.join(c.replace('<p>', '', 1).replace('</p>', '', 1) for c in ctas)


# Pertanyaan umum: satu sumber untuk tampilan (accordion) dan JSON-LD FAQPage.
FAQ = [
    ('Apakah Malik Tools gratis?',
     'Ya, tool bisa dipakai gratis. Tool yang punya batas harian bisa dinaikkan jatahnya dengan role Premium atau VIP.'),
    ('Kenapa harus masuk akun?',
     'Untuk membatasi penyalahgunaan dan menghitung jatah harian per akun. Kamu bisa masuk dengan Google atau email.'),
    ('Tool-nya error atau tidak mau jalan, harus bagaimana?',
     'Coba lagi beberapa menit kemudian. Banyak tool bergantung pada penyedia pihak ketiga yang kadang gangguan. Kalau terus berlanjut, kirim laporan lewat menu Feedback di aplikasi atau chat developer.'),
    ('Bagaimana cara membeli role Premium atau VIP?',
     'Buka menu Beli Role di aplikasi, lalu chat developer lewat WhatsApp. Kalau punya kode redeem, masukkan di halaman Beli Role atau Profil.'),
    ('Lupa kata sandi?',
     'Di layar masuk pilih Lupa kata sandi. Kode reset dikirim ke email akunmu.'),
    ('Bagaimana data saya diperlakukan?',
     'Lihat <a href="/privasi">Kebijakan Privasi</a>.'),
]
FAQ_HTML = '<div class="faq">' + ''.join(
    f'<details{" open" if i == 0 else ""}><summary>{q}</summary><div class="a"><p>{a}</p></div></details>' for i, (q, a) in enumerate(FAQ)
) + '</div>'
FAQ_LD = {'@context': 'https://schema.org', '@type': 'FAQPage', 'inLanguage': 'id',
          'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': re.sub(r'<[^>]+>', '', a)}} for q, a in FAQ]}

info_pages = [
('tentang', 'Tentang Malik Tools', 'Malik Tools adalah kumpulan tools gratis yang dipakai langsung dari browser di HP, tanpa pasang aplikasi.', f'''
<h1>Tentang Malik Tools</h1>
<p class="lead">Malik Tools adalah kumpulan tools gratis yang dipakai langsung dari browser di HP, tanpa memasang aplikasi.</p>
<p>Malik Tools (maliktools.biz.id) adalah situs tool digital, bukan produsen atau penjual perkakas tangan.</p>
<div class="facts"><div class="fact"><b>{N}</b><span>tool tersedia</span></div><div class="fact"><b>Gratis</b><span>untuk dipakai</span></div><div class="fact"><b>Browser</b><span>tanpa pasang aplikasi</span></div></div>
<h2>Isinya</h2>
<p>Saat ini ada {N} tool. Sebagian besar untuk:</p>
<ul class="chips">
<li>Mengunduh video dan audio (TikTok, Instagram, YouTube, MediaFire, SoundCloud, Dailymotion)</li>
<li>Membuat gambar dan video pendek (Brat, fake chat, quote card)</li>
<li>Mengolah gambar (hapus background, perbesar resolusi, konversi format)</li>
</ul>
<p>Ada juga QR Code, cek situs, screenshot website, suara dari teks, dan tool Alight Motion.</p>
<h2>Cara kerjanya</h2>
<ol class="steps">
<li>Kamu memasukkan tautan, teks, atau foto.</li>
<li>Permintaan itu diproses lewat penyedia API pihak ketiga.</li>
<li>Hasilnya dikirim ke browser kamu.</li>
</ol>
<p>Karena bergantung pada penyedia, sebuah tool kadang bisa gangguan. Saat itu terjadi, halaman tool menampilkan pesan gangguan sampai diaktifkan lagi.</p>
<h2>Kenapa perlu masuk akun</h2>
<p>Akun dipakai untuk membatasi penyalahgunaan dan menghitung jatah pemakaian harian per akun. Kamu bisa masuk dengan Google, atau daftar dengan email dan kata sandi.</p>
<h2>Gratis dan role</h2>
<p>Tool bisa dipakai gratis. Untuk tool yang punya batas harian, role Premium dan VIP memberi jatah lebih besar. Role dibeli lewat chat developer.</p>
<h2>Pembuat</h2>
<p>Dibuat dan dikelola oleh Malik. Pertanyaan dan laporan error ada di halaman <a href="/bantuan">Bantuan</a>.</p>
<p><a class="cta" href="/">Buka Malik Tools</a></p>'''),
('privasi', 'Kebijakan Privasi', 'Data apa yang disimpan Malik Tools, untuk apa, pihak ketiga yang terlibat, dan cara meminta data dihapus.', f'''
<h1>Kebijakan Privasi</h1>
<p class="upd">Diperbarui {LASTMOD_ID}</p>
<p class="lead">Halaman ini menjelaskan data apa yang disimpan Malik Tools, untuk apa, dan bagaimana kamu bisa memintanya dihapus.</p>
<h2>Ringkasnya</h2>
<ul class="keys">
<li>Kata sandi disimpan sebagai hash, bukan teks asli.</li>
<li>Kami tidak menjual data pengguna.</li>
<li>Tautan, teks, dan foto yang kamu kirim ke tool diteruskan ke penyedia pihak ketiga.</li>
<li>Akun atau data bisa dihapus lewat permintaan ke developer.</li>
</ul>
<h2>Data yang kami simpan</h2>
<ul>
<li>Akun: email, nama, dan foto profil (jika masuk dengan Google), atau username dan email (jika daftar manual). Kata sandi disimpan sebagai hash, bukan teks asli.</li>
<li>Aktivitas akun: role, status blokir, jumlah masuk, waktu terakhir aktif, dan sisa jatah pemakaian harian.</li>
<li>Global Chat: pesan, nama, foto profil, dan badge role yang tampil publik. Sistem menyimpan 200 pesan terakhir.</li>
<li>Foto di chat: disimpan di penyimpanan file dan bisa dibuka oleh siapa pun yang punya tautannya. Foto ikut terhapus saat pesannya dihapus atau terpotong dari 200 pesan terakhir.</li>
<li>Catatan aktivitas developer, misalnya pemberian role atau pemblokiran, untuk keperluan pengelolaan.</li>
</ul>
<h2>Data di perangkatmu</h2>
<p>Tema, tool favorit, statistik pemakaian, dan pengaturan profil disimpan di browser perangkat kamu. Sesi masuk memakai cookie yang tidak bisa dibaca oleh skrip halaman.</p>
<h2>Data yang kamu masukkan ke tool</h2>
<p>Tautan, teks, atau foto yang kamu kirim diteruskan ke penyedia layanan pihak ketiga untuk diproses. Foto yang kamu unggah dijadikan tautan sementara agar bisa diproses, lalu dibersihkan otomatis secara berkala. Jangan memasukkan data yang kamu anggap rahasia.</p>
<h2>Pihak ketiga yang terlibat</h2>
<ul>
<li>Google, untuk masuk dengan akun Google.</li>
<li>Vercel, untuk hosting dan penyimpanan file.</li>
<li>Upstash, untuk basis data akun, chat, dan saldo koin.</li>
<li>Penyedia API tool (GenCipta dan api-cloud), yang menerima tautan, teks, atau foto yang kamu kirim lewat tool.</li>
<li>Penyedia email (SMTP), untuk mengirim kode verifikasi.</li>
</ul>
<p>Masing-masing punya kebijakan privasinya sendiri.</p>
<h2>Penjualan data</h2>
<p>Kami tidak menjual data pengguna.</p>
<h2>Menghapus data</h2>
<p>Untuk menghapus akun atau data kamu, hubungi developer lewat WhatsApp dan sebutkan email akunmu.</p>
<div class="cbtns"><a class="cbtn" href="{WA}" rel="noopener">{ICON_WA}<span>Chat developer<small>Sebutkan email akunmu</small></span></a></div>
<h2>Perubahan</h2>
<p>Kebijakan ini bisa diperbarui. Tanggal pembaruan terbaru ada di bagian atas halaman.</p>
<p><a class="cta alt" href="/bantuan">Ada pertanyaan? Buka Bantuan</a></p>'''),
('syarat', 'Syarat Penggunaan', 'Aturan memakai Malik Tools: pemakaian yang wajar, akun, batas harian, dan batas tanggung jawab layanan.', f'''
<h1>Syarat Penggunaan</h1>
<p class="upd">Diperbarui {LASTMOD_ID}</p>
<p class="lead">Dengan memakai Malik Tools, kamu setuju dengan syarat berikut.</p>
<h2>Pemakaian yang wajar</h2>
<ul>
<li>Pakai tool untuk konten milikmu atau konten yang kamu berhak memakainya. Kamu bertanggung jawab atas hak cipta dan hukum yang berlaku untuk konten yang kamu unduh, buat, atau bagikan.</li>
<li>Dilarang membuat spam, memakai skrip atau otomatisasi massal, menghindari batas harian, atau mengganggu layanan.</li>
<li>Di Global Chat, dilarang melecehkan orang lain, menyebar konten ilegal, atau menyamar sebagai orang lain.</li>
</ul>
<h2>Akun</h2>
<p>Kamu bertanggung jawab menjaga akun dan kata sandimu. Akun yang menyalahgunakan layanan bisa diperingatkan atau diblokir.</p>
<h2>Batas harian dan role</h2>
<p>Tool tertentu punya batas pemakaian harian. Jatahnya bergantung pada role akun. Pembelian role dilakukan lewat chat developer, dan ketentuannya disepakati saat pembelian.</p>
<h2>Layanan apa adanya</h2>
<p>Tool bergantung pada penyedia API pihak ketiga, jadi hasil dan ketersediaannya tidak dijamin. Tool bisa berubah, dinonaktifkan sementara, atau dihentikan tanpa pemberitahuan sebelumnya.</p>
<h2>Konten pihak ketiga</h2>
<p>Malik Tools tidak memiliki video, audio, atau gambar yang diunduh lewat tool. Hak atas konten itu tetap ada pada pemiliknya.</p>
<h2>Perubahan syarat</h2>
<p>Syarat ini bisa diperbarui. Memakai layanan setelah pembaruan berarti kamu menerima syarat yang baru. Pertanyaan bisa dikirim lewat halaman <a href="/bantuan">Bantuan</a>.</p>
<p><a class="cta alt" href="/privasi">Baca Kebijakan Privasi</a></p>'''),
('bantuan', 'Bantuan', 'Jawaban pertanyaan umum soal Malik Tools: gratis atau tidak, login, tool error, beli role, dan cara menghubungi developer.', f'''
<h1>Bantuan</h1>
<p class="lead">Jawaban untuk pertanyaan yang paling sering muncul. Ketuk pertanyaan untuk membuka jawabannya.</p>
{FAQ_HTML}
<h2>Belum ketemu jawabannya?</h2>
<p>Hubungi developer langsung. Sebutkan nama tool dan apa yang terjadi supaya cepat dicek.</p>
<div class="cbtns"><a class="cbtn" href="{WA}" rel="noopener">{ICON_WA}<span>Chat developer<small>Lewat WhatsApp</small></span></a><a class="cbtn" href="{CH}" rel="noopener">{ICON_CH}<span>Saluran WhatsApp<small>Kabar dan pembaruan</small></span></a></div>
<p><a class="cta" href="/">Buka Malik Tools</a></p>'''),
]
for slug, title, d, body in info_pages:
    url = f'{SITE}/{slug}'
    ld = json.dumps(FAQ_LD if slug == 'bantuan' else
                    {'@context': 'https://schema.org', '@type': 'WebPage', 'name': title, 'description': d, 'url': url,
                     'inLanguage': 'id', 'isPartOf': {'@type': 'WebSite', 'name': 'Malik Tools', 'url': SITE + '/'}},
                    ensure_ascii=False).replace('</', '<\\/')
    (PUB / f'{slug}.html').write_text(
        INFO.replace('@TITLE@', html.escape(f'{title} | Malik Tools')).replace('@DESC@', html.escape(d, quote=True))
        .replace('@URL@', url).replace('@SITE@', SITE).replace('@LD@', ld).replace('@ACCENT@', accent)
        .replace('@CSSV@', str(CSSV)).replace('@MUV@', MUV).replace('@BODY@', cards(body, slug))
        .replace(f'<a href="/{slug}">', f'<a href="/{slug}" aria-current="page">'), encoding='utf8')

urls = [(SITE + '/', '1.0')] + [(f'{SITE}/tools/{t[0]}', '0.8') for t in tools] + [(f'{SITE}/{p[0]}', '0.5') for p in info_pages]
(PUB / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{u}</loc><lastmod>{LASTMOD}</lastmod><priority>{p}</priority></url>\n' for u, p in urls)
    + '</urlset>\n', encoding='utf8')
(PUB / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n', encoding='utf8')
print(f'{len(tools)} tool, aksen {accent}')
