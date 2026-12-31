## v63: halaman Bagi-bagi dipercantik
- Kartu voucher dengan saldo koin, tombol Tempel, langkah singkat, dan tombol saluran WhatsApp.

## v62: halaman Bagi-bagi
- Halaman baru /bagi-bagi?code=KODE untuk menukar kode redeem (kode terisi otomatis). Kotak redeem di Profil dihapus.

## v61: beranda dirapikan
- Hero lebih ringkas, kategori di atas Cara Pakai, status jadi tiga kolom, footer tiga kolom, tombol cari melayang disembunyikan di beranda.

## v60+: fitur HP
- Perbaiki bottom navigation (error chatA di ui.js).
- Bottom sheet, swipe untuk menutup, scroll snap, tombol melayang cari tool.

## v60+: efek interaksi
- Tombol magnet, muncul saat scroll, header mengecil, efek hover, dropdown info, kursor kustom (public/js/efek.js).

## v56: perbaikan tampilan
- Pemandu hanya menyapa di beranda dan menutup sendiri.
- Feedback: Tool terkait default "Pilih tool".
- Desktop: tab kategori membungkus ke baris baru.
- Changelog di website diperbarui.

## v55: kode dirapikan
- Format api/, tests/, dan scripts/ dirapikan (hanya spasi dan baris, tanpa mengubah perilaku). public/ tidak diubah.

## v54: error penyimpanan lebih jelas
- Pembacaan Redis yang gagal sesaat diulang sekali.
- Panel developer menampilkan penyebab asli error penyimpanan.

## v47: perbaikan tab Statistik
- Satu perintah Redis yang gagal tidak lagi menjatuhkan seluruh statistik; koneksi putus diulang sekali.
- Bila tetap gagal, penyebab asli dari Redis ditampilkan.

## 26 Desember 2026

- Perbaikan status provider: tiap tool dinilai dari providernya sendiri (GenCipta, NexaDev, api-cloud).
- Perbaikan tool gambar/video GenCipta: balasan tanpa hasil dianggap gagal, koin dikembalikan.

## 24 Desember 2026

- Tool baru: **OTP Tester (Sandbox)** untuk menguji alur OTP secara lokal. OTP 6 digit dibuat dan diverifikasi di browser; ada validasi nomor, persetujuan pengujian, masa berlaku 5 menit, cooldown 30 detik, dan batas 3 percobaan. Tidak mengirim SMS atau menghubungi layanan pihak ketiga.
- Tool baru **Premium Ambulk**: ambil data akun dari `GET /premium/ambulk?amount=` dengan `X-API-Key` server-only, UI Execute/Fetch/cURL/Response, salin data akun, batas jumlah 1–10, dan biaya 1 koin. Respons provider disaring ke field akun yang dipakai; quota/key tidak diteruskan.
- Tool baru: **WhatsApp Channel Votech** untuk mengirim vote ke postingan polling WhatsApp Channel berdasarkan nomor opsi. API key provider diproses di server dan tidak dikirim ke browser.

# Riwayat perubahan

## Halaman Semua Tool dirapikan
- Kategori baru: AI Foto & Video, Alight Motion, Fake & Meme, WhatsApp, Kalkulator. Tool di tiap kategori diurutkan A-Z (favorit tetap di atas). Nama tool diseragamkan; id dan link tidak berubah.

## Tool baru: Fake FF Old (kategori Maker)
- Isi username, hasil gambar dari NexaDev `/api/fakeffold` (tanpa key).

## Tool baru: Fake FF Duo (kategori Maker)
- Isi dua nickname, hasil gambar dari NexaDev `/fakeffduo` (tanpa key).

## Tool baru: Fake FF 5 Nickname (kategori Maker)
- Isi lima nickname, hasil gambar dari NexaDev `/api/fakeff5/` (tanpa key).

## Tool baru: Fake FF 4 Nickname (kategori Maker)
- Isi empat nickname, hasil gambar dari NexaDev `/api/fakeff4/` (tanpa key).

## Tool baru: Foto ke XML (Auto Trace)
- Unggah foto atau tempel link, lalu unduh XML Alight Motion atau SVG (NexaDev `/api/autotrace/`, tanpa key). `api/dl.js` kini mengizinkan XML khusus dari alamat autotrace.

## Perubahan v702: Like Menu dirapikan, hasil video HD dan tidak patah-patah
- **Tata letak halaman `like-menu` disusun ulang:** pratinjau dan tombol Unduh kini di atas (di desktop menempel di kiri saat form di-scroll), isian dikelompokkan jadi empat kartu: Media, Tampilan menu, Latar belakang, Foto di baris Bagikan. Rasio dan warna bar berdampingan, Gelap dan Blur latar berdampingan, tombol Hapus media dan Hapus latar ada di kartunya masing-masing. Semua `id` isian tetap, jadi logika tool tidak berubah.
- **Video tidak lagi patah-patah:** frame diambil di tengah rentang waktunya `(i+0,5)/fps` (sebelumnya tepat di batas, sehingga sebagian frame terduplikasi atau terlewat dan frame pertama bisa hitam), menunggu frame benar-benar siap sebelum digambar, dan laju frame mengikuti video asli (24 sampai 60 fps, dibaca lewat `requestVideoFrameCallback`; sumber rekaman layar dengan laju berubah-ubah memakai 60 fps). Sebelumnya selalu 30 fps.
- **Video HD:** keluaran MP4 kini **1080x2400** dengan bitrate 12 Mbps (60 fps: 16,8 Mbps), turun otomatis ke 720x1600 (8 Mbps) bila encoder perangkat tidak mendukung. Sebelumnya 720x1600 pada 4 Mbps. Fallback MediaRecorder juga dinaikkan ke 8 Mbps. Penghalusan gambar kanvas diatur ke kualitas tinggi.
- **Perbaikan lanjutan (v702): frame diambil lewat pemutaran, bukan loncat waktu.** Hasil video dari HP ternyata separuh framenya kembar (pola 0, 17, 0, 17 pada selisih antarframe, sekitar 50% kembar; rekaman layar referensi hanya 1%), tanda `seek` + `seeked` di perangkat itu mengembalikan frame lama sehingga gerak kedat-kedut. Kini video diputar pelan (0,3x) dan tiap frame yang benar-benar tampil ditangkap lewat `requestVideoFrameCallback`, lalu disusun ulang ke laju frame tetap; pemutaran dijeda bila antrean penuh. Bila browser tidak mendukung atau pemutaran macet 4 detik, otomatis kembali ke cara `seek`. Render jadi lebih lama (sekitar 3x durasi video).
- Berkas yang berubah: `public/js/tools.js` (blok `like-menu`), nomor versi cache di `public/index.html` dan `public/sw.js` lewat `npm run bump`.

## Perubahan v701: tool Like Menu (Foto/Video) dibuat ulang, kini seluruhnya jalan di perangkat (tanpa API luar)
- **Tool `like-menu`** (kategori Maker) digambar sendiri di canvas mengikuti rekaman layar TikTok: kartu media dengan sudut membulat, bar username (@nama, warna bisa diganti), lalu menu gelap di bawahnya. Dua jenis menu: **Video profil** (Sematkan ke atas, Jadikan privat, Bagikan) dan **Video disukai** (Batal suka, Bagikan).
- **Media:** foto (JPG, PNG, WebP) jadi **PNG 1080x2400**; video jadi **MP4 720x1600** (maksimal 30 detik, suara asli ikut). Render per frame lewat WebCodecs (H.264 + AAC); bila browser tidak mendukung, dipakai MediaRecorder (hasil MP4 atau WebM). Rasio media: Potret 9:16, Kotak 1:1, Lanskap 16:9.
- **Link TikTok:** link video atau foto diambil lewat jalur `tiktok-dl2`, lalu diunduh lewat `/api/dl` supaya bisa digambar di canvas tanpa terhalang CORS.
- **Latar belakang:** bisa diunggah screenshot TikTok asli, dengan pengaturan gelap latar dan blur. Foto kecil di baris Bagikan (sampai 3) juga bisa diunggah.
- Terdaftar di `core.js` (daftar, ikon hati, META, kategori Maker, tanggal baru), halaman SEO `/tools/like-menu` dan sitemap dibuat ulang lewat `scripts/build-seo.py`, nama tool ditambah di peta nama panel Developer. Tidak ada env atau endpoint provider baru.

## Perubahan v699: logo M dipakai di seluruh situs (header, menu, pop-up, halaman SEO, pemandu)
- **Logo kucing diganti logo M** di header, menu samping, pop-up, footer, dan kartu ikon (`logo-app.png`, 192x192), di header halaman SEO (`logo.jpg`, 256x256), serta watermark halaman tool dan berkas vektor `logo-malik-tools.svg` dan `logo-malik-tools-wordmark.svg`. Semuanya dibuat ulang lewat `scripts/make-favicon.py` dari `src/icon-source.png`.
- **Maskot pemandu** (`pemandu.png`, tombol bulat dan kartu pemandu di `guide.js`) juga jadi logo M dalam lingkaran hitam.
- **Cache**: rujukan ikon dan gambar memakai `?v=699`; cache service worker diganti `mt-v699-logo`.
- Catatan: `make-logo.py` (logo kucing lama) jangan dijalankan lagi tanpa menjalankan `make-favicon.py` sesudahnya.

## Perubahan v698: favicon dan gambar link preview diganti logo M
- **Favicon dan ikon aplikasi diganti total** dari logo M (`src/icon-source.png`): `favicon.ico` (16/32/48), `favicon-16.png`, `favicon-32.png`, `favicon.svg` (vektor), `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`. Dibuat ulang lewat skrip baru `scripts/make-favicon.py`.
- **Link preview** (`og.jpg`, 1200x630): desain baru dengan logo M, judul, garis merah, dan alamat situs. Dipakai beranda dan semua halaman statis (`og:image` dan `twitter:image`).
- **Cache**: semua rujukan ikon dan `og.jpg` memakai `?v=697` supaya browser, WhatsApp, dan penyedia preview mengambil gambar baru; cache service worker diganti `mt-v697-ikon`.
- **Tidak diubah**: logo kucing di header, menu samping, dan pop-up tetap tampil seperti sebelumnya; berkasnya dipindah ke `logo-app.png` (salinan `icon-192.png` lama). `logo.jpg` (header halaman SEO) dan `pemandu.png` (maskot) juga tidak disentuh.
- Notifikasi (push dan chat) memakai `icon-192.png` baru. `make-logo.py` diberi catatan agar `make-favicon.py` dijalankan sesudahnya.
- `npm run check` dan 292 tes lolos.

## Perubahan v697: menu drawer dirapikan
- **Warna**: aksen kuning (kartu akun, tombol Profil, cincin avatar, menu aktif, Beli Koin) diganti merah, sama dengan beranda, header, dan bottom bar. Latar drawer bersemu merah, bukan kuning.
- **Ikon menu**: seragam abu; sebelumnya hijau, ungu, oranye, dan hijau lagi tanpa pola. Hanya menu aktif yang merah. Beli Koin berkartu gelap dengan garis tepi dan ikon merah (isi merah hanya untuk menu aktif, supaya tidak tertukar).
- **Bentuk**: semua menu satu bentuk kartu (sebelumnya baris polos bercampur kartu), jarak antar baris 6 px, judul grup lebih kecil dan rapat.
- **Muat satu layar**: pada 390x844 isi drawer tidak lagi melebihi layar (sebelumnya 852 px). Pada layar pendek, tombol Keluar menempel di bawah dan menu di atasnya bisa digeser.
- Hanya CSS (`src/redesign.css`, blok v697). `npm run check` dan 292 tes lolos.

## Perubahan v696: aksen bottom bar dan header disamakan dengan beranda (merah), hero dirapikan
- **Warna**: beranda merah tetapi bottom bar (ikon aktif) dan header (nama "Tools", tombol musik aktif, fokus) kuning dari blok v683/v683d/v684b. Kini satu aksen merah `#ff5a5a` (gelap) / `#d62d2e` (terang) dan pil aktif bottom bar bernuansa merah. Blok v696 ada paling akhir di `src/redesign.css`.
- **Hero beranda**: tombol "Mulai Sekarang" dan "Profil saya" sebelumnya menempel di bottom bar dan tertutup maskot; padding bawah dan tinggi minimum dihitung ulang. Celah 14 px di antara header dan hero dibuang.
- **Header mode terang**: tombol tidak lagi kotak hitam pekat; putih dengan garis tipis.
- **Statistik**: "Pengunjung online" tidak lagi menampilkan NaN bila data langsung tidak berisi angka (`lgLive()` di `core.js`).
- Drawer (menu samping) belum diubah. Tes 292 lolos, `npm run check` lolos.

## Perubahan v693: tool baru Template Viral (Tools)
- **Tool baru** `template-viral`: daftar template viral Alight Motion lewat api-cloud `GET /tools/templateviral?action=templates&limit=&page=`; dibaca `templateViral()`. Tampil judul, ID, rasio, durasi, slot, tier, dan paket proyek, dengan tombol Muat lagi (halaman berikutnya). `quota` dibuang di server.
- **Belum ada**: action `search`, `detail`, grup, dan `resolve` (belum ada contoh balasannya dari provider). Link pratinjau juga belum ada di balasan daftar, jadi belum ada pratinjau video.
- Tes: `tests/template-viral.test.js`.

## Perubahan v692: tool baru Preset 5MB ke XML (Tools)
- **Tool baru** `preset-xml` di kategori Tools: ambil file XML beserta media (gambar, video, audio) dari link share preset Alight Motion 5MB. Memakai api-cloud `GET /tools/preset-xml?url=&xml=0` (selalu `xml=0` supaya balasan JSON berisi daftar file); dibaca `presetXml()` di `api/_toolkit.js`. Kunci hanya dari env `CLOUDAPI_API_KEY`. Path bisa diganti lewat `CLOUDAPI_PATH_PRESETXML`.
- **Keamanan**: hanya link share `alightcreative.com` / `alightmotion.com` yang diterima; hanya URL `https` yang diteruskan ke browser; `quota` dan apikey dari provider dibuang di server.
- **Tampilan**: kartu hasil dengan thumbnail, judul, ukuran total, daftar XML (Unduh XML dan Salin link), lalu daftar media dengan pemutar audio, pratinjau gambar, dan tombol Unduh (lewat `/api/dl`). Gratis; harga opsional `COIN_PRICES="preset-xml=1"`.
- **Terdaftar di**: `api/_config.js`, `api/_toolkit.js`, `api/tool.js`, `public/js/tools.js`, `public/js/core.js`, `private/admin.html`, halaman SEO dan sitemap. Tes: `tests/preset-xml.test.js`.

## Perubahan v691: tool baru Music Card V2 (Maker)
- **Tool baru** `music-card` di kategori Maker (`canvas`): kartu pemutar musik dari judul lagu dan artis. Memakai api-cloud `GET /maker/musiccard?lagu=&artis=`; dibaca bentuk `cloudimg`. Kunci hanya dari env `CLOUDAPI_API_KEY`. Path bisa diganti lewat `CLOUDAPI_PATH_MUSICCARD`.
- **Tampilan**: kolom Judul lagu (wajib) dan Artis (opsional); unduh `music-card.png`. Gratis; harga opsional `COIN_PRICES="music-card=1"`.
- **Terdaftar di**: `api/_config.js`, `public/js/tools.js`, `public/js/core.js`, `private/admin.html`, halaman SEO dan sitemap. Tes: `tests/music-card.test.js`.

## Perubahan v690: tool baru Profile Free Fire V2 (Maker)
- **Tool baru** `profile-ff` di kategori Maker (`canvas`): gambar profil Free Fire MAX dari template. Memakai api-cloud `GET /canvas/profileff2?nama=&region=&lv=&like=&id=&bio=`; dibaca bentuk `cloudimg` seperti Quote Card. Kunci hanya dari env `CLOUDAPI_API_KEY`, tidak ada di kode. Path bisa diganti lewat `CLOUDAPI_PATH_PROFILEFF2`.
- **Tampilan**: kolom Nama, Region, Level, Like, UID (angka), dan Bio opsional; unduh `profile-ff.png`. Gratis; bila mau diberi harga, isi `COIN_PRICES="profile-ff=1"`.
- Level, like, dan UID divalidasi angka di server. Parameter `format` dari dokumentasi provider tidak dipakai (hasil dibaca otomatis, biner atau JSON base64).
- **Terdaftar di**: `api/_config.js`, `public/js/tools.js`, `public/js/core.js` (kategori, ikon, meta, langkah, daftar ringkas lewat `npm run sync`), `private/admin.html`, halaman SEO `public/tools/profile-ff.html` dan sitemap.
- **Tes baru**: `tests/profile-ff.test.js`.

## Perubahan v689: tampilan dirapikan
- **Hero tool** (`src/redesign.css`, blok v689): ikon dan judul di bagian atas halaman tool rata atas dan satu kolom; sebelumnya ikon di tengah vertikal karena `.panel .thero` didefinisikan ulang belasan kali di `src/style.css` dan aturan terakhir (`align-items:center`) menang.
- **Beranda HP**: kartu kategori terakhir melebar penuh saat jumlah kartu ganjil di tata letak 2 kolom (hanya di bawah 720 px).
- **Halaman statis**: kotak fakta di Tentang tidak lagi tiga warna (`public/page.css`); jumlah tool dihitung dari `TOOL_IDX` (116) lewat `scripts/build-seo.py`, bukan dari jumlah halaman statis (109, tanpa 7 downloader). `CSSV` jadi 607.
- Diperiksa: tidak ada overflow horizontal di 11 rute dan 109 halaman tool pada lebar 320, 390, 768, 1366. `npm test` 278 lolos, `npm run check` lolos.

## Perubahan v688: tool baru To Figure (Maker)
- **Tool baru** `to-figure` di kategori Maker (`canvas`): ubah foto jadi figur koleksi di atas meja dengan AI. Memakai api-cloud `GET /ai/tofigure?image=<link>` yang membalas gambar PNG langsung (sekitar 2 MB); dibaca bentuk `cloudimg` seperti Duar Viral dan hasil besar disimpan lewat `bigToBlob`. Kunci hanya dari env `CLOUDAPI_API_KEY`, tidak ada di kode. Path bisa diganti lewat `CLOUDAPI_PATH_TOFIGURE`.
- **Tampilan**: unggah foto atau tempel link (kolom `image`), tombol Jadikan figur, tiga langkah loading, unduh `to-figure.png`. Gratis; bila mau diberi harga, isi `COIN_PRICES="to-figure=1"`.
- **Terdaftar di**: `api/_config.js`, `public/js/tools.js`, `public/js/core.js` (kategori, ikon, meta, langkah, daftar ringkas lewat `npm run sync`), `private/admin.html` (daftar tool developer), halaman SEO `public/tools/to-figure.html` dan sitemap (`scripts/build-seo.py`).
- **Tes baru**: `tests/to-figure.test.js` (URL yang dipanggil, balasan PNG biner, kunci tidak bocor, gambar wajib, provider gagal).

## Perubahan v687: halaman lebih ringan, keamanan diperketat, cadangan harian
- **Aset lebih kecil** (`public/`): video sambutan `tamu.mp4` 1,66 MB jadi 0,88 MB (30 fps, 1,3 Mbps), musik latar Opus 1,9 MB jadi 1,3 MB dan AAC 2,1 MB jadi 1,5 MB (64/80 kbps, cukup untuk musik latar). Durasi sama. Musik tetap dimuat hanya saat diputar.
- **JS dikecilkan saat deploy** (`scripts/build-js.js`, `buildCommand` di `vercel.json`): `esbuild` meminify `public/js/*.js` dan `sw.js` hanya di mesin build Vercel; sumber di repo tetap terbaca dan dipakai tes. Nama tingkat atas tidak diganti (berkas dimuat terpisah dan saling memakai). Bila esbuild tidak ada atau satu berkas gagal diperiksa, berkas itu dikirim apa adanya. Hasil nyata: 1020 KB jadi 874 KB (brotli `tools.js` 103 KB jadi 99 KB), karena kode memang sudah padat.
- **CSP tanpa `unsafe-inline` untuk skrip** (`scripts/csp.js`): skrip inline dan handler `on*=""` dihitung hash-nya dari isi berkas lalu ditulis ke `vercel.json` (`'unsafe-hashes'`). `frame-src` tidak lagi memakai `https:`; hanya Google, SoundCloud, YouTube (nocookie), dan TikTok. Setelah mengubah skrip inline atau handler `on*`, jalankan `npm run csp` (dicek oleh `npm run check` dan CI). Handler dengan `${...}` di string JS ditolak karena tidak bisa di-hash.
- **Cadangan harian** (`api/_backup.js`, dipanggil `api/cleanup.js` pukul 03:00): akun, koin, tool developer, pesanan, kode redeem, dan pengumuman disalin ke Blob (`backup/`), dikompres dan dienkripsi AES-256-GCM (kunci `BACKUP_KEY`, bila kosong `SESSION_SECRET`), 7 terakhir disimpan. Pulihkan dengan `node scripts/restore-backup.js berkas.bin [--apply]` (bawaan tidak menimpa data yang sudah ada). Chat, presence, statistik, DM, dan status 24 jam sengaja tidak dicadangkan.
- **`api/tool.js` dipecah**: pembaca balasan provider dan fungsi pendukung pindah ke `api/_toolkit.js` (1307 baris); `api/tool.js` tinggal handler (649 baris). Perilaku tidak berubah (diperiksa dengan `tsc` untuk nama yang hilang dan seluruh tes).
- **Koin sudah atomik**: dicek ulang, pemotongan dan pengembalian koin lewat `mutateUser` (compare-and-set Lua dengan percobaan ulang), jadi tidak ada perubahan di sini.
- **CI**: `npm audit` (tidak memblokir) dan uji asap di Chromium (`scripts/smoke.js`: beranda, semua tool, satu tool, changelog, 113 halaman statis, semua handler inline lolos CSP) untuk versi asli dan versi yang sudah diminify.
- **Changelog**: entri sebelum v660 dipindah ke `CHANGELOG-arsip.md`.
- **Tes baru**: `tests/backup.test.js` (enkripsi, kunci salah, berkas diubah, pemangkasan 7 hari) dan `tests/csp.test.js`.

## Perubahan v686: video Lagu Card dan MP4 ke ASCII mulus, durasi benar
- **Penyebab:** kedua tool merekam kanvas secara realtime dengan `MediaRecorder` + `captureStream`. Hasil MP4 dari `MediaRecorder` berupa fragmented MP4 tanpa durasi di header (pemutar/galeri membacanya sekitar 1 detik), dan waktu frame mengikuti jam dinding, jadi saat menggambar ASCII atau lirik terlambat videonya patah-patah.
- **Perbaikan** (`public/js/tools.js`, blok `MP4WC_START`...`MP4WC_END` sebelum `TOOLS_FULL`): `wcRender` merender frame demi frame dengan WebCodecs (`VideoEncoder` H.264 + `AudioEncoder` AAC), timestamp tepat `i/fps`, lalu `mp4Mux` membungkus jadi MP4 biasa (`ftyp`, `moov` di depan, lalu `mdat`) dengan durasi dan tabel sampel yang benar. `lagu-card` memakai 30 fps; equalizer dihitung dari PCM lagu (`wcPcm`, `wcBands`) menggantikan `AnalyserNode`. `mp4-ke-ascii` mencari tiap frame video lewat seek (`seekTo`), suaranya didekode dari file (`wcPcm`).
- **Cadangan:** kalau browser tidak punya WebCodecs, H.264 atau AAC encoder, tool memakai jalur `MediaRecorder` lama seperti sebelumnya. Tombol Berhenti dan simpan tetap menghasilkan MP4 sah dari frame yang sudah dirender. Bitrate ASCII naik (480p 2,5 Mbps, 720p 5 Mbps, 1080p 8 Mbps) supaya huruf tetap tajam.
- **Diuji:** muxer dicek dengan `ffprobe`/`ffmpeg` (durasi, jumlah frame, dekode bersih), encoder H.264 asli di Chromium, dan kedua tool dijalankan penuh di Chromium (video 4 detik jadi 96 frame persis 4,000 detik; lagu 12 detik jadi 360 frame 12,03 detik). Tes baru `tests/mp4mux.test.js`.

## Perubahan v685: PNG ke ASCII, MP4 ke ASCII, dan Lagu Card dikembangkan
- **Pembantu ASCII bersama** (`public/js/tools.js`, blok `ASC_*`/`asc*`): `ascMake` kini menghitung kecerahan, kontras, ketajaman tepi (unsharp 4 tetangga), balik terang-gelap, dan dithering Floyd-Steinberg; ada set karakter baru "Sangat halus" (70 karakter) dan "Karakter sendiri" (hanya karakter BMP); warna mono ambar, cyan, pink selain hitam putih dan hijau; `ascGeom` mengecilkan ukuran kanvas otomatis bila lebih dari sekitar 16 juta piksel (batas kanvas iOS); `ascHtml` membuat halaman HTML mandiri; `ascCtl`/`ascApply` membaca kontrol dan menerapkan gaya cepat (Klasik, Terminal, Poster, Retro blok, Foto warna, Sketsa).
- **PNG ke ASCII:** lebar 30-300 karakter, ukuran hasil 1200-3600 px, latar Gelap/Terang/Transparan, pembaruan ditunda per frame dan data piksel di-cache saat hanya warna/karakter yang berubah, info ukuran (karakter, piksel, KB teks), tombol Unduh HTML.
- **MP4 ke ASCII:** video lebih dari 90 detik tidak ditolak lagi; geser **Mulai dari** dan pilih **Durasi hasil** (maks. 90 detik); resolusi 480/720/1080 p dengan bitrate menyesuaikan; frame video dikecilkan dua tahap (3x lalu ke kolom) supaya tidak berkedip; bar progres; peringatan bila tab di latar.
- **Lagu Card:** gaya kartu Apple Music gelap, Apple Music terang, dan Spotify (warna dominan cover, panel lirik, tombol acak/ulang); rasio 9:16, 4:5, 1:1 (kartu diskalakan muat); kualitas 720p/1080p; lirik berganti dengan geser dan memudar; **Sinkronkan lirik dengan ketukan** (ketukan dikurangi 0,12 detik untuk waktu reaksi, ada Jeda instrumental dan Mundur satu); impor `.lrc`; **Putar pratinjau** dengan suara dan equalizer; graf audio memakai `GainNode` untuk fade 0,35 detik di awal dan akhir video; ukuran hasil ditampilkan.
- **Pengujian:** tes baru `tests/ascii.test.js` (fungsi murni + kerangka tool). Diuji di Chromium sungguhan: unggah gambar/video/MP3, semua gaya, rekam, unduh, sinkron ketukan, impor LRC.
- Berkas: `public/js/tools.js`, `public/js/pages.js` (changelog), `public/js/core.js` (META), `public/tools/*.html` dan `sitemap.xml` (dibuild ulang), `public/sw.js` (cache `mt-v685-asc`).

## Perubahan v684c: Lagu Card jadi pembuat video pemutar musik
- Tool `lagu-card` kini mengubah lagu **MP3** (juga M4A, WAV, OGG; maks. 50 MB) menjadi video 720x1280 dengan suara lagunya, bergaya pemutar Apple Music sesuai referensi: latar cover yang diburamkan dan digelapkan, kartu kaca gelap, cover, lirik berjalan satu baris (tiga titik berdenyut di bagian tanpa lirik), judul dan artis, equalizer 5 batang yang mengikuti musik (`AnalyserNode`), bar progres, waktu berjalan dan sisa, tombol bintang/mundur/jeda/maju, dan slider volume.
- Judul, artis, dan cover otomatis diisi dari tag ID3v2 MP3 (`TIT2`, `TPE1`, `APIC`); bisa diubah, dan cover bisa diganti manual. Lirik opsional berformat LRC (`[mm:ss.xx] teks`, beberapa waktu per baris, baris kosong = tiga titik). Pilihan titik mulai dan durasi (30/60/90/120 detik atau sampai selesai, maks. 3 menit) plus geser pratinjau posisi lagu.
- Perekaman memakai `MediaRecorder` + `canvas.captureStream(24)` realtime seperti `mp4-ke-ascii` (MP4 bila didukung, kalau tidak WebM), sepenuhnya di perangkat. Latar diburamkan dengan box blur piksel supaya halus di semua browser. Tampilan PNG pratinjau tetap bisa disimpan.
- Hanya `public/js/tools.js` (entri `lagu-card`, ukuran dan pilihan tema lama diganti), `META` di `public/js/core.js`, halaman SEO `public/tools/lagu-card.html`. Versi `?v=` core/tools dibump dan cache service worker jadi `mt-v684c-lagu`.

## Perubahan v684b: teks header atas dirapikan
- Nama situs di header kini dua warna (putih ke kuning aksen; di tema terang hitam ke cokelat tua) dengan subjudul kecil "Serba gratis" berhuruf mono kapital di bawahnya. Ukuran menyesuaikan lebar layar (21px di desktop, 19px di HP, 17px di bawah 420px); subjudul disembunyikan di bawah 360px. Marquee `.bti` untuk teks yang kepanjangan tetap berjalan.
- Pil status ("Operasional", "Memeriksa", "Gangguan") di desktop (640px ke atas) kini berbentuk pil dengan teks mono kapital yang rapi dan titik status bulat. Sebelumnya teks meluber keluar kotak 40px dan menimpa tombol musik. Di HP tetap bulatan saja.
- Hanya CSS (blok v684b paling akhir di `src/redesign.css`, `public/style.css` dibuild ulang); markup dan JS tidak berubah. Versi `?v=` style.css dibump dan cache service worker jadi `mt-v684b-header`.

## Perubahan v684: tool PNG ke ASCII Art, MP4 ke ASCII Art, dan Lagu Card
- Tiga tool baru, semuanya client-side (kategori Maker Gambar, tanpa API dan tanpa koin). `png-ke-ascii`: gambar jadi ASCII (lebar 30-200 karakter, set karakter Standar/Detail/Blok/Biner, warna hitam putih/hijau terminal/warna asli, latar gelap/terang, kontras), unduh PNG atau teks, salin teks. `mp4-ke-ascii`: video (maks. 90 detik, 100 MB) dirender ke kanvas sebagai ASCII lalu direkam realtime dengan `MediaRecorder` (hasil MP4 bila browser mendukung, kalau tidak WebM), suara asli ikut lewat `createMediaElementSource`. `lagu-card`: kartu lagu ala pemutar musik 1080 px (4:5, 9:16, 1:1) dengan cover opsional, tema gelap/terang/hijau/blur cover, progres dan tombol kontrol.
- Pembantu bersama `ASC_*`/`asc*` ada di `public/js/tools.js` tepat sebelum `TOOLS_FULL`. Daftar `TOOL_IDX`, `IC`, `META`, `CAT`, `NEWT`, entri changelog, halaman SEO `public/tools/*.html`, dan sitemap diperbarui. Versi `?v=` core/tools/pages 663 jadi 664 dan cache service worker `mt-v684ascii`.

## Perubahan v683d: header atas tema Gelap Minimalis
- Header atas (`.top`) kini hitam pekat dengan garis bawah tipis; nama situs Space Grotesk putih, tombol menu/tema/musik berkotak gelap berbingkai tipis, pil status gelap, tombol musik aktif berlatar kuning. Hanya CSS (blok v683d paling akhir di `src/redesign.css`); markup dan JS tidak berubah. Gelap di tema terang maupun gelap.

## Perubahan v683c: menu drawer tema Gelap Minimalis
- Drawer menu (tombol menu di header) kini hitam pekat dengan garis tipis, judul Space Grotesk, label grup kecil abu-abu, item abu-abu, dan item aktif berkotak tipis dengan ikon kuning (sama dengan bottom bar v683b). Hanya CSS (blok v683c paling akhir di `src/redesign.css`); isi menu dan JS tidak berubah. Drawer gelap di tema terang maupun gelap.

## Perubahan v683b: bottom bar gaya dock melayang
- Bottom bar (`#bnav`) kini berbentuk pil gelap melayang: ikon abu-abu, item aktif berikon kuning dengan label putih tebal dan kotak tipis berbingkai. Hanya CSS (blok v683 paling akhir di `src/redesign.css`, `public/style.css` dibuild ulang); penanda merah `.bni` disembunyikan. Isi menu dan JS tidak berubah.

## Perubahan v683: tool Story Clean dan Stiker Suara dihapus
- Tool **Story Clean** (`story-clean`) dan **Stiker Suara** (`stiker-suara`) dihapus seluruhnya: tool di `public/js/tools.js`, ikon/meta/kategori/langkah/daftar baru di `public/js/core.js`, halaman SEO `public/tools/*`, sitemap, konfigurasi `api/_config.js` (`CLOUDAPI_PATH_STORYCLEAN` tidak dipakai lagi), pembaca balasan `storyClean()` di `api/tool.js`, CSS tool di `src/redesign.css` (build ulang `public/style.css`), dan jumlah tool di Tentang (105).
- API kode `?sty=` dan `?stc=` di `api/upload.js` dihapus bersama `api/_sty.js` dan `api/_stc.js`. Unggah video besar (`?part=1` dan `?a=token`) tetap ada karena dipakai tool lain.
- Plugin bot `bot/storyclean.js` dihapus. **Bot di server perlu menghapus plugin `storyclean` dan plugin stiker suara** supaya tidak memanggil endpoint yang sudah tidak ada.
- Tes `stc`, `sty-code`, `sty-parts`, dan `storyclean-original` dihapus. Versi cache di-bump. Semua cek dan 257 tes lolos.

## Perubahan v682b: video besar + cek Konfigurasi mengenali Redis dari integrasi Vercel (KV_*) + jumlah tool di Tentang
- **Panel Developer > Konfigurasi:** baris Redis (URL dan token) hanya memeriksa `UPSTASH_REDIS_REST_*`, padahal `api/_redis.js` juga membaca `KV_REST_API_URL` dan `KV_REST_API_TOKEN` (nama bawaan integrasi Upstash di Vercel). Akibatnya Redis yang sebenarnya terhubung tampil "Belum diisi". Kini kedua pasang nama dikenali. Tes di `tests/config.test.js`.
- `public/tentang.html`: "Saat ini ada 107 tool" jadi 114.
- **Tool dengan unggah foto/video:** video dari perangkat kini boleh sampai **100 MB**. Video di atas 4 MB diunggah langsung ke penyimpanan (`uploadVideoBig`, sama seperti tool video lain) lalu linknya dikirim ke provider. Sebelumnya ditolak dengan pesan "video dari perangkat maksimal 4 MB". Teks petunjuk di kotak pilih berkas ikut diperbarui.

## Perubahan v682: perbaikan beranda kosong + perbaikan video Story Clean
- **Perbaikan bug beranda kosong (hero terdorong keluar layar):** wadah beranda `.lg` berupa grid dengan kolom otomatis. Bila ada satu isi yang lebar (min-content), kolom ikut melebar, lalu margin persen hero full-bleed (`calc(50% - 50vw)`) ikut membesar sehingga hero bergeser ke kanan (diuji: kiri hero di x=699 px) dan layar tampak hitam kosong dengan potongan tipis gambar di tepi kanan. Kolom kini dikunci `minmax(0,1fr)` dan anak grid diberi `min-width:0` di `src/style.css` (lalu `scripts/minify-css.py`). Diuji dengan menyuntikkan elemen selebar 1700 px: hero tetap di x=0 selebar layar.
- **Perbaikan Story Clean: video hasil "kualitas asli" tidak bisa diputar di WhatsApp ("Video ini tidak tersedia karena file video bermasalah", thumbnail abu-abu).** Penyebab yang paling mungkin (tidak bisa dipastikan tanpa file aslinya): mode asli menyalin stream apa adanya, termasuk video HDR iPhone (HEVC 10-bit) dan audio AC3/E-AC3/MP3, dan banyak HP Android menolak kombinasi itu di dalam MP4. Perubahan di `bot/storyclean.js`:
  - Salin tanpa encode hanya untuk **H.264 8-bit**. **HDR (HLG/HDR10) tidak disalin lagi**: di-encode H.264 8-bit dengan tone-map ke SDR (filter `zscale`; bila filter tidak ada, cukup diubah ke 8-bit dan diberi tanda warna bt709). Resolusi, fps, dan bitrate tetap sama dengan asli.
  - Audio hanya disalin bila **AAC**; AC3, E-AC3, dan MP3 di-encode ke AAC (sebelumnya disalin).
  - **Pemeriksaan hasil sebelum dikirim** (`verifyOut`): ffprobe harus H.264 8-bit (+ AAC bila ada audio) dan seluruh video harus bisa didekode tanpa galat. Bila gagal, otomatis lanjut ke cara berikutnya (encode ulang) dan tidak mengirim video rusak. Baris debug (`STORY_DEBUG=1`) tetap menampilkan cara yang dipakai.
  - Bila `STORY_KEEP_HEVC=1`, HEVC 8-bit disalin dengan tag `hvc1`.
  - Tes baru di `tests/storyclean-original.test.js`; diuji lokal dengan contoh HEVC HLG + AC3 dan H.264 + AC3: hasilnya H.264/yuv420p + AAC.
- **Catatan:** nilai rasio selain `portrait` (`landscape`, `square`) belum terkonfirmasi dari docs; ubah daftarnya di `tools.js` bila nama di provider berbeda.

## Perubahan v681b: kode Stiker Suara 10 menit dan sekali pakai (sama seperti Story Clean)
- **Masa berlaku kode STC** turun dari 90 menit ke **10 menit** (`api/_stc.js`). Halaman menampilkan hitung mundur dan "sekali pakai".
- **Sekali pakai di server:** `?stc=get` kini membaca lalu langsung menghanguskan kode (GET + DEL, hanya satu pemanggil yang menang). Sebelumnya hanya dicatat di database bot. Bila pembuatan stiker gagal setelah kode terbaca, kode tidak bisa dipakai lagi dan pengguna membuat kode baru, sama seperti Story Clean.
- **File video, foto, dan audio** dihapus 10 menit setelah kode dibuat lewat jadwal yang sama dengan Story Clean (`mt:sty:del`, `schedule()` di `api/_sty.js`), tidak lagi menunggu cron 2 jam.
- Bot (`plugins/sticker/stc.js`): pesan kedaluwarsa menyebut 10 menit dan sekali pakai; kode dicatat terpakai begitu terbaca; pesan galat menambahkan "kode sudah hangus" bila stiker gagal dibuat. Tes baru di `tests/stc.test.js`.

## Perubahan v681: Story Clean tanpa kompres, ukuran MB sama dengan aslinya
- **Mode kualitas asli (default)** di `bot/storyclean.js`. Sebelumnya semua video di-encode ulang dengan filter (kontras, saturasi, penajaman), `fps=30` paksa, skala 1280-1920, bitrate minimal 4000 kbps, dan audio dibuat ulang 160 kbps, sehingga isi frame berubah dan ukuran MB melenceng dari file asli.
- **H.264 8-bit** (kebanyakan video HP): stream disalin apa adanya (`-c copy`), isi frame identik dan ukuran file sama. **HDR** (iPhone HLG): juga disalin supaya warna tidak rusak.
- **Codec lain** (HEVC SDR, VP9/WebM, 10-bit): di-encode ke H.264 dengan **resolusi dan fps asli**, bitrate video **sama dengan asli** (2-pass supaya MB hasil mendekati asli; uji lokal 100,4 % untuk HEVC dan 101,7 % untuk VP9). Audio disalin bila AAC/MP3/AC3, selain itu AAC 128-256 kbps.
- Caption hasil menampilkan ukuran: `Story Clean · kualitas asli · 5,9 MB` atau `Story Clean · 3,1 MB (asli 3,1 MB)`. Bila cara salin atau 2-pass gagal, bot otomatis mencoba encode biasa lalu mode ringan.
- **Foto:** tidak lagi diperkecil ke 1080 px (hanya diperbesar bila lebih kecil dari 1080 px).
- Env baru (semua opsional): `STORY_ORIGINAL=0` (kembali ke mode lama), `STORY_KEEP_HEVC=1` (HEVC disalin), `STORY_2PASS=0` (1 pass, lebih cepat), `STORY_BITRATE_X=1.2` (bitrate video 20 % di atas asli).
- `bot/storyclean.js` disamakan dengan plugin bot kucinghytam (`plugins/tools/storyclean.js`): loader progres, kirim RAW, mention, hapus otomatis tetap ada, ditambah mode kualitas asli di atas. Caption: `HD- StoryClean` + baris `📦 ukuran`.
- Halaman Story Clean menampilkan catatan "Tanpa kompres". Tes di `tests/storyclean-original.test.js`.

## Perubahan v680: Pencarian chat, Riwayat tool, Tab Error, pembelian di riwayat koin
- **Global Chat:** tombol cari (kaca pembesar) di header membuka kolom pencarian atas pesan atau nama yang sudah dimuat (30 hasil terbaru). Mengetuk hasil menggulung ke pesan itu dan menyorotnya sebentar. Pesan yang belum dimuat perlu "Muat pesan lama" dulu.
- **Riwayat tool:** riwayat isian terakhir (sebelumnya hanya 5 tool) kini juga berlaku untuk semua tool berisian link (`input#e` bertipe url, misalnya downloader). Profil punya kartu lipat "Riwayat tool" yang berisi tool dan isian terakhirnya; mengetuk membuka tool dengan kolom link terisi. Tombol "Hapus semua riwayat". Semua tersimpan di perangkat (localStorage), tidak dikirim ke server.
- **Panel Developer, tab Error:** kegagalan provider dan galat server dari `GET /api/admin?action=errors` (kini 200 catatan) dikelompokkan per sumber, dengan hitungan 1 jam / 24 jam, pesan terakhir, dan penanda Bermasalah (3+ error per jam), Perlu dipantau, atau Tenang. Ada tombol muat ulang dan hapus semua catatan.
- **Riwayat koin:** pembelian koin lewat QRIS kini tercatat sebagai "Pembelian koin" (sebelumnya akan terbaca sebagai kode redeem). Tes di `tests/config.test.js`.

## Perubahan v679: Riwayat koin, Terakhir dipakai, Salin di Global Chat
- **Riwayat koin (Profil):** tiap koin yang terpakai, dikembalikan (tool gagal), atau bertambah (kode redeem, streak, developer) dicatat, 40 terakhir per akun (`rec.cl`, di `api/_credits.js`). `GET /api/tool?credits=1` kini menyertakan `log` (20 terakhir); Profil menampilkannya di kartu lipat "Riwayat koin" dengan nama tool dan waktu. Hanya catatan, saldo dan aturan jatah tidak berubah. Tes di `tests/config.test.js`.
- **Beranda anggota:** baris "Terakhir dipakai" (maks. 6 tool dari riwayat perangkat) di atas Statistik. Data `mt_recent` sebelumnya tersimpan tetapi tidak pernah ditampilkan.
- **Global Chat:** menu pesan punya tombol Salin (teks pesan), seperti di Chat pribadi.

## Perubahan v678: Cek Konfigurasi di panel Developer + login Google lebih tahan banting
- **Tab baru "Konfigurasi"** (Developer > Lainnya): menampilkan variabel lingkungan mana yang terbaca server yang sedang berjalan (Google, kunci sesi, email developer, Redis, Blob, SMTP, provider, pembayaran, Web Push, bot). Hanya status Terbaca / Periksa / Belum diisi / Tidak aktif, nilai tidak pernah dikirim. Mendeteksi spasi atau tanda kutip nyasar, kunci sesi kurang dari 32 karakter, format Client ID yang janggal, dan menguji koneksi Redis (PING). Aksi `GET /api/admin?action=config`, khusus developer. Tes di `tests/config.test.js`.
- **Login Google:** bila konfigurasi belum sempat terbaca (misalnya server lambat bangun), halaman Profil mengambil ulang tanpa batas 4 detik sebelum menyimpulkan variabel belum diatur, dan pesan galatnya kini menyebut cek Production + Redeploy.

## Perubahan v676: hub Chat (Chat, Status, Profil)
- `/dm` kini jadi halaman **Chat** bergaya hub: tombol rumah, kolom "Cari atau mulai chat baru", baris **Global Chat** selalu paling atas (membuka `/chat`), lalu chat pribadi (sematkan, hapus lewat tekan lama tetap jalan), serta tombol bulat tambah chat yang memfokuskan pencarian.
- Tab bawah **Chat / Status / Profil** di halaman Chat dan Status (bottom bar utama disembunyikan di Status). Tombol kembali Global Chat ke hub Chat. Hanya struktur; tema tidak diubah. Blok v676 di `src/redesign.css`.

## Perubahan v675: header atas diperbesar
- Header atas dibuat sedikit lebih besar: tinggi, logo, judul "Malik Tools", tombol, dan ikon.

## Perubahan v674: musik latar diganti
- Musik latar diganti dengan lagu baru: "Deixa Eu Te Chamar De Meu Amor" (Yasmin Sensação), durasi 2:24 dan diputar berulang.

## Perubahan v673: judul dan deskripsi Google beranda dipersingkat
- `<title>` beranda dipersingkat jadi "Malik Tools - Tools gratis: downloader TikTok, YouTube" (54 karakter) dan `meta description` jadi sekitar 150 karakter, menyebut "maliktools" tanpa spasi, supaya tidak terpotong "…" di hasil pencarian Google. Hanya teks; fitur dan routing tidak berubah.

## Perubahan v672: teks deskripsi dirapikan di semua halaman
- Deskripsi di halaman tool (`.thero .sub`) disamakan: 14 px, jarak baris 1,55, lebar baris maksimal 56 karakter. Teks bantuan `.hint` dan catatan `.note` tidak lagi memakai font monospace (Space Mono) sehingga paragraf lebih mudah dibaca: 12,5 px, jarak baris 1,55.
- `text-wrap: pretty` dan `overflow-wrap: break-word` dipasang di semua teks deskripsi supaya tidak ada kata yatim di baris terakhir dan tidak ada teks panjang yang meluber. Judul pertanyaan di halaman FAQ memakai `text-wrap: balance`.
- Halaman statis (Tentang, Privasi, Syarat, Bantuan, dan 106 halaman `/tools/*`): `.lead`, `.note`, dan isi `.cd` diberi lebar baris 60 karakter dan jarak baris lebih lega di `public/page.css` (versi `?v=606`).
- Blok v672 di `src/redesign.css`. Hanya gaya; isi kalimat tidak diubah.

## Perubahan v671: tarik-untuk-refresh jadi kucing lucu, aktif di semua halaman
- Indikator tarik-untuk-refresh kini berupa kucing kecil dengan ekspresi berubah: mengantuk saat ditarik ("Tarik terus…"), senang bergoyang saat melewati batas ("Lepas, yuk!"), lalu melompat-lompat saat memuat ("Sebentar ya…"). Warna badan mengikuti aksen tema. Gerakan dimatikan bila pengguna memilih `prefers-reduced-motion`.
- Sebelumnya hanya jalan di beranda; sekarang jalan di semua halaman dan tool (`public/js/core.js`). Tidak aktif di dalam popup/drawer/lightbox, kolom isian, kanvas, halaman Global Chat, atau saat area yang sedang di-scroll belum di posisi paling atas. Geseran ke samping (misalnya deretan chip) tidak memicu refresh.
- Gaya `.kptr` di blok v671 pada `src/redesign.css`; `public/style.css` dibangun ulang. Tidak ada perubahan fitur, API, atau routing.

## Perubahan v670: hero beranda dirapikan
- Teks deskripsi hero tidak lagi tenggelam di atas video terang: scrim gelap di area teks diperkuat (mode gelap dan terang) dan warna teks dibuat mendekati putih (sebelumnya abu `--muted`), ukuran 15,5 px dengan bobot 500.
- Judul hero lebih lega: `letter-spacing` -.03em jadi -.015em, `line-height` 1.1, `text-wrap:balance`. Jarak pill, judul, deskripsi, dan tombol dibuat konsisten.
- Pill "Malik Tools online" dan tombol sekunder lebih solid (latar 88% dan 72%) supaya tetap jelas di atas video.
- Indikator tarik-untuk-refresh (`.ptr`) tidak lagi muncul separuh tertutup header: posisi awal 6 px di bawah header dan geser maksimal 40 px (`public/js/core.js`).
- Blok v670 di `src/redesign.css`. Tidak ada perubahan fitur, API, atau routing.

## Perubahan v669: sisa glow dibersihkan di semua halaman
- Putaran kedua setelah v664. Dibuang dari `src/style.css`, `src/redesign.css`, `public/page.css`, `private/admin.html`, `public/js/tools.js`, `hidup.js`, dan `sholat.js`: bayangan berwarna ber-blur (tombol ajakan `.cta` di halaman tool, logo dan tombol di panel admin, kartu dan tombol jadwal sholat, penanda progres, ring berdenyut), bayangan putih/`currentColor` ber-blur, animasi `mtglow` pada logo header, serta 84 gradasi radial cahaya di kartu, hero, header, halaman Profil, admin, dan latar `body`. Lapisan cahaya SVG di halaman Sholat ikut dihapus.
- Tetap dipertahankan: cincin fokus/outline (blur 0), bayangan gelap netral untuk kedalaman, pola titik, wallpaper pilihan pengguna di Profil, dan blur gambar latar pemutar (bukan glow).

## Perubahan v668: drawer menyesuaikan layar
- Tinggi baris menu samping dihitung dari tinggi layar (36-46 px) sehingga semua menu sampai Keluar muat tanpa terpotong di HP pendek; font menu 14,5-17 px mengikuti. Header drawer dirapatkan, judul "Malik Tools" memakai font situs (sebelumnya serif). Mode Situs desktop ikut dikoreksi. Blok v668 di `src/redesign.css`.

## Perubahan v667: mode "Situs desktop" di HP
- Di HP dengan Chrome mode Situs desktop (lebar ±980px, layar tinggi) hero dulu setinggi layar (1800px lebih) dan semua teks, header, serta bottom bar tampak sangat kecil. Kini untuk `(min-width:900px) and (pointer:coarse)`: tampilan diperbesar 1.55x (`zoom`), tinggi hero dibatasi maks 560px, dan tinggi berbasis layar (layar login, drawer, chat) dikoreksi supaya tidak melebihi layar. Layar sentuh dengan lebar kurang dari 900px dan desktop dengan mouse tidak terpengaruh. Blok v667 di `src/redesign.css`.

## Perubahan v666: header atas diperbesar
- Tinggi header 60 jadi 72 px, logo 46 px, judul 20 px, tombol 46 px dengan ikon 26 px. Diperkecil bertahap di layar <420px, <360px, dan <300px supaya judul tetap utuh. `--toph` ikut disesuaikan. Blok v666 di `src/redesign.css`.

## Perubahan v665: chip hero dihapus, FAQ tidak terbuka sendiri
- Chip keunggulan di hero beranda (jumlah tool, Gratis, Tanpa pasang aplikasi) dihapus (`guestHeroHtml` di `core.js`).
- Pertanyaan pertama di "Pertanyaan umum" tidak lagi terbuka otomatis; semua pertanyaan tertutup sampai diketuk.

## Perubahan v664: efek glow dihapus
- Semua bayangan berwarna ber-blur (glow merah/ungu/aksen pada tombol, kartu, ajakan akhir, ikon), `text-shadow`, dan `drop-shadow` berwarna dibuang dari `src/style.css` dan `src/redesign.css`; cahaya radial di layar login, kartu ajakan akhir, header menu samping, dan hero tool diratakan. Cincin fokus (aksesibilitas) dan bayangan gelap netral untuk kedalaman tetap. Blok v664 di `src/redesign.css`.

## Perubahan v663: kompatibel semua DPI dan lebar layar (HP dan desktop)
- Perbaikan tampilan acak-acakan di HP dengan DPI, ukuran tampilan, atau skala font berbeda: `text-size-adjust` dikunci 100%, halaman dicegah melebar ke samping, gambar/video/kanvas tidak melebihi layar, judul panjang dibungkus, kolom isian di layar sentuh minimal 16px (mencegah zoom otomatis).
- **Desktop (>=900px):** hero layar penuh tidak lagi terpotong pembungkus halaman (teks judul dan tombol dulu terpotong di kiri), teks hero diratakan dengan header (kolom 1040px), pill status tidak menimpa tombol musik.
- Layar sempit (<360px dan <300px): header, bottom bar, kisi 2 kolom, dan menu samping disesuaikan. Layar lebar (>=600px): bottom bar dan konten dibatasi lebarnya. Mode landscape pendek dirapikan. Blok v663 di `src/redesign.css`.

## Perubahan v662: Mobile Legends Stalker (kategori Stalker)
- **Tool baru:** `Mobile Legends Stalker` (id `ml-stalker`, api-cloud `GET /stalk/mlstalk?id=&server=`). Dua isian angka: User ID dan Zone ID. Kartu hasil: nickname, User ID (Zone ID), region, tombol Salin ID dan Salin nickname. Gratis. Teks `caption` bawaan provider (format bot WhatsApp) dibuang. Tanpa cache karena kunci cache hanya memuat isian pertama (User ID sama di server berbeda bisa tertukar). Tes di `tests/stalk.test.js`.

## Perubahan v661: Instagram Stalker (kategori Stalker)
- **Tool baru:** `Instagram Stalker` (id `ig-stalker`, api-cloud `GET /stalk/instagram?username=@nama`). Kartu profil: foto, nama, bio, Postingan/Pengikut/Mengikuti, tanda Terverifikasi/Privat, link bio, jumlah story aktif, tombol Buka profil, Salin username, Unduh Foto. Gratis, di-cache 2 menit; `quota` (apikey) dan id internal dibuang di server.
- **Kartu profil dipakai bersama** TikTok Stalker dan Instagram Stalker: tautan "Buka profil" dan label statistik kini mengikuti platform (tidak lagi terkunci ke TikTok). Tes di `tests/stalk.test.js`.

## Perubahan v660: Free Fire Stalker (kategori Stalker)
- **Tool baru:** `Free Fire Stalker` (id `ff-stalker`, api-cloud `GET /stalk/freefire?uid=`). Kartu pemain: avatar, nickname, UID dan region, Level, Rank, Poin rank, Disukai, tanda Aman/Diblokir dan Prime, signature, lalu Guild, skor kredit, karakter, pet, status ban, akun dibuat, terakhir login. Gratis, di-cache 2 menit; `quota` (apikey) dan id internal dibuang di server. UID divalidasi angka 5-14 digit. Tes di `tests/stalk.test.js`.

