# Riwayat perubahan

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

## Perubahan v682b: video besar di Like Menu + cek Konfigurasi mengenali Redis dari integrasi Vercel (KV_*) + jumlah tool di Tentang
- **Panel Developer > Konfigurasi:** baris Redis (URL dan token) hanya memeriksa `UPSTASH_REDIS_REST_*`, padahal `api/_redis.js` juga membaca `KV_REST_API_URL` dan `KV_REST_API_TOKEN` (nama bawaan integrasi Upstash di Vercel). Akibatnya Redis yang sebenarnya terhubung tampil "Belum diisi". Kini kedua pasang nama dikenali. Tes di `tests/config.test.js`.
- `public/tentang.html`: "Saat ini ada 107 tool" jadi 114.
- **Like Menu dan tool lain dengan unggah foto/video:** video dari perangkat kini boleh sampai **100 MB**. Video di atas 4 MB diunggah langsung ke penyimpanan (`uploadVideoBig`, sama seperti tool video lain) lalu linknya dikirim ke provider. Sebelumnya ditolak dengan pesan "video dari perangkat maksimal 4 MB". Teks petunjuk di kotak pilih berkas ikut diperbarui.

## Perubahan v682: tool baru Like Menu (Foto/Video) di kategori Maker + perbaikan beranda kosong + perbaikan video Story Clean
- **Tool `likemenu`** memakai endpoint api-cloud `GET /maker/likemenu` (`username`, `mediaUrl`, `color`, `ratio`, `json=0`). Menghasilkan tampilan menu tahan-lama "Batal suka / Bagikan" dengan foto atau video sendiri dan username yang bisa diganti. Foto jadi PNG, video jadi MP4.
- **Isian:** Username (wajib, "@" ditambahkan otomatis), Foto atau video (opsional: pilih dari perangkat, tempel link, atau link TikTok video/slide), Warna (hex 6 digit tanpa #, bawaan abu-abu 898680), Rasio (bawaan Potret 9:16).
- **Server (`api/_config.js`):** `json=0` dikunci supaya balasan berupa file langsung; hasil besar disimpan sementara di Blob (`bigToBlob`). Validasi: username hanya huruf, angka, titik, garis bawah; warna harus 6 digit hex. Path bisa diganti lewat env `CLOUDAPI_PATH_LIKEMENU`. Kunci tetap hanya dari `CLOUDAPI_API_KEY`.
- **Klien:** terdaftar di `core.js` (daftar, ikon hati, kartu, kategori Maker, langkah loading) dan `tools.js`. Nama berkas unduhan otomatis `.mp4` bila hasilnya video (sebelumnya selalu memakai nama bawaan tool).
- Halaman SEO `/tools/likemenu` dan sitemap dibuat ulang lewat `scripts/build-seo.py`. Tes baru di `tests/peak.test.js` (PNG, MP4, validasi).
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

## Perubahan v659: kategori baru Stalker + TikTok Stalker
- **Kategori baru "Stalker"** (kunci `stalk`): muncul di daftar kategori, filter Semua Tool, dan SEO. Isinya profil akun media sosial dari username.
- **TikTok Stalker** (id `tiktok-stalker`, api-cloud `GET /stalk/tiktok?username=@nama`): kartu profil berisi foto, nama, bio, Video/Pengikut/Mengikuti/Suka, ID akun, tanggal akun dibuat, pengaturan unduh/duet/stitch, dan video terbaru (ditonton, suka, komentar). Gratis, hasil di-cache 2 menit. Hanya field profil publik yang diteruskan; `secUid` dan `quota` (termasuk apikey) dibuang di server. Username dinormalkan ke `@nama` dan divalidasi. Tes di `tests/stalk.test.js`.

## Perubahan v658: tool baru Lirik Code Video (kategori Maker)
- **Tool baru:** `Lirik Code Video` (id `lirik-code`): judul lagu (atau link mp3) jadi video lirik gaya ngetik kode + audio, MP4. Isian: Judul, Link audio, Durasi 5-60 dtk, Mulai dari, Geser lirik, Lirik LRC (semua opsional, tapi Judul atau Link audio harus ada). Lewat api-cloud `GET /maker/lirikcode`, `format=mp4` dikunci; gratis. Hasil besar lewat Blob sementara. Tes ditambah di `tests/peak.test.js`.

## Perubahan v657: tool baru Kok Bisa Peak Thumbnail (kategori Maker)
- **Tool baru:** `Kok Bisa Peak Thumbnail` (id `peak`) membuat thumbnail YouTube gaya "Kok Bisa? - Seberapa Peak ..." dari teks, hasil PNG 1080x1920. Isian: Teks (wajib), Channel, Views, Waktu (opsional). Lewat api-cloud `GET /maker/peak?text=&channel=&views=&time=`; gratis, tanpa koin.
- **Pemasangan:** entri `peak` di `api/_config.js` (bentuk `cloudimg`, kunci hanya dari env `CLOUDAPI_API_KEY`), `canvasTool` di `public/js/tools.js`, ikon/warna/kategori Maker/langkah proses di `core.js`, halaman SEO `/tools/peak` dan sitemap lewat `build-seo.py`, `CLOUDAPI_PATH_PEAK` di `.env.example`, tes `tests/peak.test.js` (246 tes lulus).

## Perubahan v656: Beranda dipercantik
- **Hero:** judul dengan kata "Tanpa Ribet." beraksen merah, tombol utama merah (warna mata logo), chip keunggulan (jumlah tool, Gratis, Tanpa pasang aplikasi).
- **Seksi:** judul berpenanda merah; Statistik jadi kartu beraksen; Empat langkah jadi lini masa bernomor merah; Kemampuan jadi kisi dua kolom dengan warna berbeda per kategori; FAQ beraksen saat terbuka; ajakan akhir jadi kartu gelap bercahaya merah. Terang dan gelap sama-sama dicek. Blok v656 di `src/redesign.css`, markup kecil di `guestHeroHtml` (`core.js`).

## Perubahan v655: bottom bar satu warna mengikuti logo
- Bottom bar kini satu warna hitam seperti logo (sama di tema terang dan gelap), ikon dan teks putih, menu aktif berupa pil merah seperti mata logo. Warna per menu yang lama dihapus. Blok v655 di `src/redesign.css`.

## Perubahan v654: drawer pindah ke kanan, header drawer dibagusin
- Drawer kini muncul dari sisi kanan (geser ke kanan untuk menutup). Header drawer: logo dengan cincin aksen, nama + subjudul, latar cahaya aksen lembut, garis bawah, dan tombol X berisi. Baris menu sedikit dirapatkan (46 px) supaya lebih banyak muat di layar.

## Perubahan v653: drawer (menu samping) diganti total, gaya OkkotsuMD
- **Drawer lama dihapus seluruhnya:** kartu profil, kolom cari, daftar kategori tool, blok Komunitas, tautan informasi, blok Aplikasi (pasang, notifikasi, bagikan), dan kaki halaman beserta ratusan baris gayanya tidak dipakai lagi (`drawerExtras`, `dLbl`, pencarian drawer dibuang dari `core.js`).
- **Drawer baru:** panel kiri setinggi layar (lebar maks 360 px / 86%), header logo + "Malik Tools" + tombol X bulat, daftar Beranda, Semua Tool, Global Chat, Pesan, Status, Streak, Beli Koin, Changelog, Feedback, Stats, Info, Riwayat, Profil (Developer hanya untuk owner). Menu aktif berupa pil abu-abu, lalu garis pemisah dan **Keluar (nama)**; tamu melihat **Masuk atau Daftar**.
- Ikut tema terang dan gelap. Ketuk area gelap, tombol X, atau geser ke kiri untuk menutup. Kelas baru `mdr`/`mscr` di `src/redesign.css` (`python3 scripts/build-redesign.py`, `npm run bump`).

## Perubahan v652: layar login tidak lagi tembus saat digeser, tampilan dibagusin
- **Perbaikan tembus:** saat layar login terbuka, halaman di belakangnya dikunci (`html.gok`, scroll dimatikan). Geseran di layar login tidak lagi merambat ke beranda (`overscroll-behavior: contain`, penjaga sentuhan dan roda mouse di `core.js`). Layar login juga naik ke z-index 10045 sehingga tidak ada lapisan lain yang muncul di atasnya, dan popup saluran WhatsApp ditutup begitu login dibuka.
- **Tampilan:** latar polos dengan cahaya aksen lembut, kartu kaca dengan bayangan halus, tab Masuk/Daftar berbentuk pil, kolom isian 52 px dengan cincin fokus, tombol utama dengan indikator memuat, tombol tutup bulat, animasi masuk halus, tinggi memakai `100dvh` dan aman untuk notch. Teks tombol utama kini terbaca di tema terang.
- Blok v652 di `src/redesign.css` (`python3 scripts/build-redesign.py`, `npm run bump`).

## Perubahan v651: Beranda lama dihapus, Beranda baru sama dengan halaman tamu
- **Beranda lama dihapus seluruhnya:** sambutan, kolom cari, saldo koin dan pintasan, favorit, info langsung, sholat, kondisi layanan, daftar kategori, dan ajakan lama tidak ada lagi di `/`. Kodenya (`welcomeHtml`, `homeHtml`, `hotHtml`, `hmInfo`, `hmSvc`, dst.) ikut dibuang dari `public/js/core.js`.
- **Beranda sekarang sama untuk semua orang:** hero video, Statistik, Empat langkah, Kemampuan, Pertanyaan umum, ajakan, dan footer persis seperti halaman tamu. Bedanya hanya tombol untuk akun yang sudah masuk: Mulai Sekarang dan Buka semua tool membuka `/semua-tool`, Profil saya membuka `/profil` (tombol Daftar/Masuk tidak ditampilkan). Navigasi bawah tetap ada untuk akun.
- Semua tool tetap bisa dicari dan dibuka dari `/semua-tool`. Blok v651 di `src/redesign.css` (`python3 scripts/build-redesign.py`, `npm run bump`). 242 tes lulus.

## Perubahan v650: Dashboard dihapus, Beranda jadi satu-satunya halaman utama
- **Dashboard dihapus:** `/dashboard` kini dialihkan ke `/` (Beranda). Menu samping, navigasi bawah, tombol kembali, dan pemandu mengarah ke Beranda.
- **Beranda akun:** hero video lalu langsung disusul sambutan, pencarian, favorit, dan semua isi Dashboard lama. Bagian pemasaran (statistik, langkah, FAQ) hanya untuk tamu.
- **Hero video penuh layar:** video anime memenuhi seluruh lebar dan tinggi layar, tanpa bingkai kartu bersudut bulat.
- Blok v650 di `src/redesign.css` (`python3 scripts/build-redesign.py`, `npm run bump`).

## Perubahan v649: halaman masuk dirapikan
- **Tab Masuk/Daftar:** tab yang aktif kini terisi jelas (sebelumnya tidak ada penanda sama sekali karena gaya hanya menunggu atribut yang tidak dipakai).
- **Tombol tutup (X):** dipindah ke pojok layar, tidak lagi melayang di samping logo.
- **Tombol mata dan "Lupa kata sandi?":** kotak sisa di belakangnya dihapus; tautan jadi abu-abu bergaris bawah.
- **Label dan judul:** rata kiri, sama dengan landing. Chip dekoratif di bawah dihapus. Tombol Google ikut radius 12px supaya tidak keluar dari bingkai.
- Blok v649 di `src/redesign.css` (`python3 scripts/build-redesign.py`, `npm run bump`).


## Perubahan v648: Beranda sama untuk tamu dan akun, isi lama pindah ke Dashboard
- `/` menampilkan landing untuk semua orang. Akun yang sudah masuk mendapat tombol Buka Dashboard.
- `/dashboard` berisi beranda lama. Menu samping, navigasi bawah, tombol kembali, dan pemandu mengarah ke sana.

## Perubahan v647: beranda dipoles (lebih tenang dan rapi)
- **Header:** tombol tanpa kotak bergaris (Koin, Musik, Tema, Menu); musik yang menyala diberi tint kuning, bukan blok putih.
- **Sapaan dan cari:** sapaan lebih kecil dan bertingkat jelas (tanggal, "Selamat malam,", nama). Cincin avatar kuning diganti cincin tipis netral. Ikon pencarian abu-abu, baru kuning saat diketuk.
- **Koin dan pintasan:** saldo koin jadi satu baris penuh (bukan kotak kuning solid), empat pintasan jadi ubin terpisah dengan ikon ber-tint, tanpa garis pembagi.
- **Favorit:** kartu 150px dengan tinggi sama, nama maksimal 2 baris, dan baris geser sampai tepi layar (kartu terakhir tidak lagi terpotong 10px sebelum tepi).
- **Baru ditambahkan dan Info langsung:** garis pemisah di dalam daftar dibuat tipis dan inset, jarak antarbagian seragam (26px).
- **Kondisi layanan:** label tidak lagi HURUF BESAR dengan jarak lebar dan garis putus-putus, jadi baris biasa dengan garis tipis. Bilah progres 6px.
- **Ajakan dan footer:** kartu "Cari tool lain?" lebih ringan, tautan Changelog/Feedback/dst jadi teks tanpa kotak.
- **Navigasi bawah:** satu warna aktif (kuning), tanpa cincin dan isi ikon, tab tidak lagi beda-beda warna.
- Hanya CSS (blok v647 di `src/redesign.css`, `scripts/build-redesign.py` sudah dijalankan, `npm run bump` sudah dijalankan). 242 tes lulus.

## Perubahan v646: beranda (setelah login) didesain ulang
- **Pencarian jadi aksi utama:** sapaan dipadatkan (tanggal, nama besar, avatar profil), kolom cari lebih besar dengan jumlah tool di placeholder, lalu satu baris saldo koin (kuning) dan empat pintasan halaman (Chat, Beli Koin, Stats, Riwayat) dalam satu panel berpembatas, bukan empat kartu terpisah.
- **Pintasan tool:** Favorit dan Terakhir dipakai digabung jadi satu baris geser (maks. 8, favorit lebih dulu, bertanda bintang). `hotHtml` di `public/js/core.js`.
- **Baru ditambahkan** jadi satu daftar berbaris dengan ikon berwarna per tool. **Info langsung** (jam, online, dibuka, pengunjung) jadi satu panel 2x2 (4 kolom di layar lebar). Empat kartu ringkasan angka dibuang (jumlah tool sudah ada di placeholder pencarian). Sholat, Kondisi layanan, dan langkah pemula tidak diubah.
- Memakai kelas baru berawalan `bx` (blok v646 di `src/redesign.css`), id yang dipakai skrip (`hq`, `hcb`, `hcv`, `hmclk`, `hmon`, `hmop`, `hmuv`, `hmoc`) tetap sama. Saat mencari, semua bagian `bx` selain kolom cari disembunyikan. Halaman tamu tidak berubah. 242 tes lulus.

## Perubahan v645: lebih mudah dikenali Google (nama "maliktools")
- **Data terstruktur** di `public/index.html` (JSON-LD `@graph`): Organization (nama alternatif "maliktools", logo, tautan saluran WhatsApp), WebSite, WebApplication (gratis, IDR 0), dan FAQPage.
- **FAQ terlihat** di halaman tamu ("Pertanyaan umum", 4 pertanyaan: apa itu Malik Tools, gratis atau tidak, perlu pasang aplikasi, dan penegasan bahwa bukan penjual perkakas). Isinya sama persis dengan FAQPage di JSON-LD. CSS blok v645 di `src/redesign.css`; teks di `LGFAQ` (`public/js/core.js`).
- **Halaman Tentang** (`scripts/build-seo.py`): ditambah kalimat bahwa maliktools.biz.id adalah situs tool digital, bukan produsen perkakas tangan. `build-seo.py` dijalankan ulang (halaman `story-clean` ikut diperbarui).

## Perubahan v644: teks deskripsi website dirapikan
- **Halaman tamu:** paragraf hero, deskripsi tiap bagian (Statistik, Empat langkah, Kemampuan, ajakan daftar), isi keempat langkah, dan teks footer ditulis ulang supaya lebih jelas dan lebih menjual. Fakta tidak berubah (5 koin awal, 3 koin per 24 jam). Deskripsi kategori Downloader dan Maker ikut dipoles (`public/js/core.js`).
- **Meta dan SEO:** `description`, `og:description`, `twitter:description`, JSON-LD, dan deskripsi manifest PWA disegarkan, sekarang menyebut Spotify dan lebih spesifik soal downloader TikTok, YouTube, Instagram.

## Perubahan v643: halaman tamu lebih lebar, garis bawah dibuang
- **Lebih lebar:** `.lg` punya padding 14px ganda di atas padding `main`, jadi kartu hero hanya selebar 300px di layar 360px. Padding ganda dibuang dan sisi `main` di halaman tamu jadi 10px (kartu 300px → 332px). Bagian Statistik, Langkah, dan Kemampuan ikut melebar.
- **Garis bawah:** nama "Malik Tools" di header dan semua judul serta subjudul menu samping tidak lagi digarisbawahi (`text-decoration:none` untuk `.brand` dan `.drw a`).
- Hanya CSS (blok v643 di `src/redesign.css`).

## Perubahan v642: header sempit, tepi hero, bayangan bawah
- **Header di layar ≤420px:** tombol 38px, jarak 6px, logo 32px, nama 15px (14px di ≤359px) supaya "Malik Tools" tidak terpotong tombol status.
- **Kartu hero tamu:** garis tepi digambar di atas video (cincin warna latar), jadi bintik putih di tepi kiri dan kanan tertutup; video dan kartu di-clip bulat.
- **Bayangan gelap bawah layar** (sisa bottom bar) tidak muncul lagi di halaman tamu. Hanya CSS (blok v642 di `src/redesign.css`).

## Perubahan v640: halaman tamu lebih dulu, baru login
- **Urutan:** tamu yang membuka link tool, chat, atau profil kini mendarat di halaman tamu (`/`) dulu, bukan langsung form login. Form Daftar/Masuk baru muncul saat tombol Mulai Sekarang atau Masuk diketuk. Alamat tujuan disimpan (`mt_next`) dan dibuka lagi otomatis setelah berhasil masuk. Halaman Tentang, Privasi, Syarat, Bantuan tetap seperti semula. Server tetap menolak (401) tanpa sesi (`public/js/core.js`).
- **Tampilan:** Statistik jadi 2x2 yang ringkas, Empat langkah jadi kartu mendatar (nomor di kiri), kartu Kemampuan tidak lagi menyempit, jarak antarbagian dirapatkan. Blok v640 di `src/redesign.css`.
- **Keluar akun:** setelah logout (menu samping atau halaman Profil) pengguna dibawa ke halaman tamu (`/`), bukan tetap di halaman lama atau langsung form login (`authLogout` di `public/js/core.js`).
- 242 tes lulus.

## Perubahan v639: beranda dirapikan
- **Ringkasan:** empat kartu angka (Tool aktif, Kategori, Tool gratis, Tool baru) jadi satu baris ringkas, bukan 2x2 yang tinggi. Di layar sangat sempit (<340px) kembali 2 kolom.
- **Tombol cepat:** label (Global Chat dst.) diperkecil dan tidak lagi mepet tepi kartu. Emoji ganda di sapaan dihapus (sudah ada di kartu kanan).
- **Info langsung:** label dipendekkan jadi Jam dan Online supaya tidak patah dua baris; ikon dan padding lebih kecil.
- **Urutan:** Baru ditambahkan (4 tool terbaru) naik tepat di bawah ringkasan, sebelum jam, sholat, grafik, dan kondisi layanan.
- **Dibuang:** tiga kartu promosi (Langsung di browser, Status layanan terbuka, Terus berkembang). Langkah "Mulai dalam 3 langkah" hanya muncul untuk pengguna yang belum pernah memakai tool.
- **Ajakan bawah:** teks lama merujuk daftar kategori yang memang tidak tampil di beranda; kini "Cari tool lain?" dengan tombol Lihat semua tool.
- **Kartu sholat:** ilustrasi digeser turun (area langit 20px lebih tinggi) supaya tulisan Waktu sholat berikutnya tidak menimpa bulan sabit di kubah masjid (`public/js/sholat.js`).
- **Grafik online dan daftar aktivitas:** grafik lebih pendek, baris Baru saja dibuka, kondisi layanan, dan kartu lainnya lebih rapat. Tinggi halaman turun sekitar 20%.

## Perubahan v638: video latar di halaman tamu, foto tak terpakai dihapus
- **Halaman tamu:** foto latar hero diganti video `public/tamu.mp4` (putar otomatis, senyap, berulang, `playsinline`) dengan poster `public/tamu.jpg` (frame pertama). Pengguna yang mengurangi animasi di perangkat hanya melihat poster. Lapisan gradasi dipindah ke `.lgh::before` supaya teks tetap terbaca di mode terang dan gelap (blok v634 di `src/redesign.css`, `guestHeroHtml` di `public/js/core.js`).
- **Service worker:** `.mp4` dan `.webm` tidak lewat cache (agar permintaan Range jalan, terutama di iOS), poster `tamu.jpg` masuk precache.
- **Video penuh:** `.lgv` dipaksa `height:100%` dan `max-width:none` karena aturan umum `video` membuat tingginya hanya sebagian kartu.
- **Foto dihapus (tidak dipakai di mana pun):** `public/intro.jpg`, `public/og.png`, `public/favicon.png`; barisnya di `scripts/make-logo.py` ikut dibuang. `hero.jpg` dipertahankan karena masih dipakai kartu sambutan beranda setelah login.

## Perubahan v637: pemandu tidak menutupi landing tamu
- Gelembung kucing pemandu dan tombol chat mengambang disembunyikan selama landing tamu tampil (`html.gl`), karena sebelumnya menutupi tombol Mulai Sekarang. Hanya CSS (blok v637 di `src/redesign.css`).

## Perubahan v636: transisi halaman dihapus, skeleton dikembangkan
- **Transisi pindah halaman dihapus:** `route()` di `public/js/core.js` kini langsung `render()`, tanpa View Transition dan tanpa kelas `fade`. Halaman langsung berganti. Efek muncul-saat-scroll sudah mati sejak v518.
- **Skeleton dikembangkan:** jenis baru `skelHtml('rows')` (daftar baris dengan avatar bulat) dipakai di Global Chat (`public/js/chat.js`) dan semua kotak muat di halaman sosial: Chat pribadi, Status, Streak (`loadBox` di `public/js/social.js`), menggantikan teks "Memuat..." dan spinner. Tool dan halaman yang modulnya belum terunduh tetap memakai skeleton lama.
- 242 tes lulus.

## Perubahan v635: intro animasi dihapus, diganti skeleton
- **Intro/loader dihapus total:** layar intro (logo berputar, bar progres, teks langkah, tombol Lewati, tirai buka-tutup) yang berjalan sekitar 8 detik dan animasi masuk bertahap sesudahnya (`.ldin`) tidak dipakai lagi. `#ld` dan `#ldcss` dibuang dari `public/index.html`; `mtLoader`, `LOADER_*`, dan logika `ldgate`/`ldwait` dibuang dari `public/js/core.js`.
- **Skeleton jadi penantinya:** skeleton di `<main>` tampil sampai status login terbaca (maksimal 1,8 detik), lalu `route()` pertama langsung menggantinya dengan isi asli. Tidak ada lagi kedip tamu ke masuk.
- Dialog Follow Channel tetap muncul 0,8 detik setelah halaman siap (hanya untuk yang sudah login atau situs tanpa login wajib). Transisi ganti halaman tetap. 242 tes lulus.

## Perubahan v634: halaman tamu (landing) baru
- **Beranda untuk tamu** kini landing penuh: pil status online, judul besar, tombol Mulai Sekarang dan Masuk, bagian Statistik (status, total tool, pengunjung online, kategori), Empat langkah, Kemampuan per kategori (jumlah tool dihitung otomatis), ajakan daftar, dan footer berkolom. Informasi server internal (CPU, memori, versi Node) sengaja tidak ditampilkan ke tamu.
- **Pintu login tidak lagi menutupi beranda.** Tombol di landing membuka form Daftar atau Masuk (ada tombol tutup di beranda). Halaman lain (tool, chat, profil) tetap langsung meminta login, dan server tetap menolak (401) tanpa sesi, jadi keamanan tidak berubah.
- Bottom bar disembunyikan selama landing tamu tampil. Isi beranda lama tetap dirender tersembunyi supaya kode lama tidak error.
- Perubahan: `guestHeroHtml`, `lgLive`, `render`, dan pintu login di `public/js/core.js`; blok v634 di `src/redesign.css` (`python3 scripts/build-redesign.py`, `npm run bump`). 242 tes lulus.

## Perubahan v633: bottom bar lebih rapi
Hanya CSS (blok "v633" akhir `src/redesign.css`, lalu `python3 scripts/build-redesign.py` dan `npm run bump`). Tidak ada perubahan JS, API, atau routing.
- **Item aktif berwarna:** pil, ikon, dan label memakai warna item itu: Beranda kuning, Tools indigo, Koin oranye, Profil hijau. Ikon aktif terisi lembut dan sedikit lebih tebal, label tebal. Warna diatur lewat `data-k` (bukan `--c` di atribut style, karena aturan tema lama memetakan ulang `#8f9aff` menjadi warna latar sehingga item Tools sempat tak terlihat).
- **Lebih ramping:** tinggi item 56px (sebelumnya 64px), ikon 24px, radius bar 28px, jarak ke bawah layar 12px.
- **Permukaan:** kaca buram (blur 20px) dengan garis cahaya tipis di tepi atas dan bayangan lebih lembut; mode terang punya bayangan sendiri.
- **Gerak:** ikon aktif memantul sekali saat berpindah, ditekan mengecil 88%; mode "kurangi gerakan" tetap dihormati.

## Perubahan v632: error episode anime lebih jelas, ada cadangan ke Otakudesu
- **Pesan error asli provider:** bila GenCipta membalas `data.success:false` dengan `error`/`message`, pesan itu kini ditampilkan (sebelumnya selalu "data kosong"). Ada di cabang `gcanimeepisode` di `api/tool.js`.
- **Cadangan di layar Tonton:** saat episode gagal diambil muncul tombol **Buka episode di Otakudesu** (link dibuat dari `/episode/<slug>/` pada host Otakudesu yang sama dengan halaman anime, hanya https dan host otakudesu) dan tombol **Coba lagi**. Ada di `play()` pada `public/js/tools.js`.

## Perubahan v631: Cari Preset Alight Motion bisa dilihat dulu videonya
- **Pratinjau video:** ketuk thumbnail (ada tombol putar) dan video terbuka di panel bawah memakai pemutar resmi TikTok atau YouTube (`tiktok.com/embed/v2/ID`, `youtube-nocookie.com/embed/ID`). Panel juga menampilkan kreator, tayangan, durasi, tombol **Buka video asli**, dan tombol **Unduh/Salin** preset, jadi preset bisa langsung diambil setelah dilihat.
- **Sebelumnya/Berikutnya** (juga tombol panah keyboard) untuk membandingkan beberapa hasil tanpa menutup panel; Esc atau ketuk latar untuk menutup. Pemutar dibuang saat ditutup, jadi video berhenti.
- **Server (`amCari` di `api/tool.js`):** menambah `embed` dan `tegak` (9:16 atau 16:9) yang dibuat dari link video dengan pola ketat; host selain TikTok dan YouTube tidak dibuatkan embed. Field `download` provider tetap tidak diteruskan ke browser. `_amCari` diekspor untuk tes.
- Video tanpa embed (atau yang penyematannya ditutup pemiliknya) menampilkan keterangan dan tombol Buka video asli. CSP tidak diubah (`frame-src https:` sudah ada).
- Tes baru di `tests/hd-gambar.test.js` (embed TikTok, YouTube watch dan shorts, host asing, `download` tidak bocor).

## Perubahan v630: tampilan status (penampil layar penuh)
- **Akar masalah:** penampil status dibuat di luar wadah `.sx`, jadi tombol reaksi dan tombol kirim memakai gaya tombol bawaan (pil lebar gelap dan kotak putih besar), dan foto yang bukan 9:16 meninggalkan pita hitam keras di atas dan bawah.
- **Latar blur:** foto status kini punya latar dari foto yang sama dikaburkan (`--bgimg` di `public/js/social.js`, `.sx-vm::before`), jadi tidak ada pita hitam lagi.
- **Header dan footer melayang** di atas media dengan gradasi (bukan blok hitam); teks keterangan diberi bayangan dan jarak dari baris reaksi.
- **Reaksi cepat** kini bulat, sama besar, dan tersebar rata (efek kaca). **Balasan:** kolom isian, tombol kirim, dan tombol chat seragam 46 px bulat; tombol kirim redup sampai ada teks lalu berwarna aksen. Placeholder dipendekkan jadi "Balas @nama...".
- Hanya CSS (`src/redesign.css` blok v630; `python3 scripts/build-redesign.py`) dan 3 baris di `social.js`. Tidak menyentuh API.

## Perubahan v629: Stiker Suara dan Story Clean lebih stabil dan cepat
- **Unggahan bisa dilanjutkan (Story Clean):** bagian video yang sudah terunggah disimpan 40 menit. Bila gagal di tengah (sinyal putus, dibatalkan, atau langkah akhir error), ketuk **Lanjutkan** dan hanya bagian yang belum masuk yang dikirim. `uploadParts` menerima `opt.have` dan mengembalikan `urls` sebagian saat gagal.
- **Lebih cepat:** bagian video Story Clean kini 3 unggahan sekaligus (sebelumnya 2). Stiker Suara mengunggah video dan audio bersamaan, bukan bergantian.
- **Audio kecil (<= 4,3 MB) tidak lagi lewat jalur token:** `api/upload.js` mengenali MP3, M4A, WAV, OGG (`sniff`), jadi satu permintaan saja dan tidak memakai jatah 10 unggahan besar per jam.
- **Ulang otomatis:** `upload()` mengulang sampai 3x untuk koneksi putus atau 5xx; `postJson()` baru dipakai untuk langkah pembuatan kode (`?sty=new`, `?stc=new`). Stiker Suara memakai ulang file yang sudah terunggah bila langkah akhir gagal.
- **UX Story Clean:** tombol **Batal**, kecepatan (MB/dtk) dan perkiraan sisa waktu, peringatan sebelum menutup halaman saat mengunggah, layar dijaga menyala (Wake Lock bila didukung), cek offline, dan kode kini punya hitung mundur masa berlaku. Hitung mundur yang sama ada di Stiker Suara.
- Perbaikan kecil: kode HTTP 401 dari unggahan bagian kini memunculkan kolom Kode akses (sebelumnya selalu dianggap 0).
- Tes baru `tests/upload-sniff.test.js` dan `tests/upload-parts.test.js` (melanjutkan, gagal sebagian, batal). 241 tes lulus.

## Perubahan v628
- **Link grup WhatsApp Story Clean dan Stiker Suara kini sama:** `https://chat.whatsapp.com/KsJdKUqOT7xLcDpKzmABlb?s=cl&p=a&iam=2`. Diganti di `api/tool.js` (`gu`, dikirim sebagai `data.grup`) dan `public/js/tools.js` (panel langkah Story Clean). Stiker Suara sudah memakai link ini. `npm run bump` dijalankan, 235 tes lulus.

## Story Clean: antrean dan kode sekali pakai
- **Batas video Story Clean kembali 100 MB** (sebelumnya 200 MB): `SCMAX` di `public/js/core.js`, `MAX_BIG` di `api/upload.js`, dan semua teks batasnya.
- **Bot: default kirim sebagai video (bukan dokumen) tanpa batas ukuran (bitrate mengikuti video asli; `STORY_MAXMB=angka` bila mau dibatasi).** `STORY_SEND=doc` untuk dokumen mp4, `STORY_SEND=small` untuk video dibatasi 14,8 MB.
- **Bot (`bot/storyclean.js`, sama dengan `plugins/tools/storyclean.js` di Kucing Hytam):** tidak lagi menjawab "masih diproses". Kode masuk antrean (maks 10 menunggu, 2 per orang; atur `STORY_QUEUE_MAX` dan `STORY_QUEUE_PER_USER`), diproses satu per satu. `.sty antrean` menampilkan status. Kode dicek lebih dulu saat masuk antrean supaya kode salah atau kedaluwarsa langsung ditolak. Pesan debug ke pengguna kini mati secara default (`STORY_DEBUG=1` untuk menyalakan). Detail error ffmpeg tidak lagi dikirim ke pengguna. Interval sweep tidak dobel saat plugin di-reload. Foto ikut level penajaman. Impor yang tidak terpakai dibuang. **Bot di server harus diperbarui dengan berkas ini.**
- **`api/_sty.js`:** kode kini benar-benar **sekali pakai** (sebelumnya UI menjanjikan tetapi server tidak menghapus kode, jadi kode bisa dipakai ulang selama 10 menit). Mode baru `?sty=peek` untuk mengecek kode tanpa memakainya. Kunci bot hanya dibaca dari header `x-bot-key`, tidak lagi dari `?key=` di URL. Bot lama tetap jalan.
- Tes baru `tests/sty-code.test.js`.
- **Bot: hasil tidak lagi dikompres jadi ±16 MB.** Sebelumnya mode default "video" memakai anggaran 64 MB, sehingga video 62 MB dikompres ulang WhatsApp. Kini default kirim sebagai dokumen mp4 kualitas penuh (`STORY_SEND=video` untuk kirim sebagai video, otomatis dibatasi 14,8 MB).

## Perubahan v627
- **Story Clean: unggah video diganti ke sistem per bagian lewat domain sendiri.** Video dipotong 4 MB per bagian dan dikirim ke `/api/upload?part=1` (2 bagian sekaligus). Tiap bagian diulang otomatis sampai 6x dengan jeda bertahap bila koneksi putus atau macet 40 detik, jadi sinyal 4G yang naik-turun tidak menggagalkan seluruh unggahan. Tidak lagi memakai Vercel Blob langsung dan SDK dari CDN (di HP uji keduanya gagal). Progres dihitung dari byte yang benar-benar terkirim; kotak error otomatis digulir ke tengah layar.
- `api/upload.js`: mode `?part=1` (batas laju sendiri, 150/menit per akun; bagian pertama dicek harus MP4/MOV/WebM). `api/_sty.js`: `parts` (maks 60 URL, hanya host Blob/Supabase kita) disimpan di kode dan semua bagian ikut dihapus 10 menit kemudian.
- `bot/storyclean.js`: menyambung semua bagian ke satu file di disk sebelum diproses. **Bot di server harus diperbarui dengan berkas ini.**
- Tes baru `tests/sty-parts.test.js`.

## Perubahan v626
- **Unggah video besar (Story Clean) diperbaiki lagi:** jalur utama kini PUT langsung dengan XHR (progres per byte, tanpa SDK dari CDN) dan mengirim header `x-add-random-suffix: 0` sesuai token (sebelumnya jalur cadangan kena 400 karena header ini tidak ada); bila 400 dicoba lagi sekali dengan `x-allow-overwrite`. SDK Blob jadi cadangan dengan batas macet 3 menit (progres SDK baru muncul per potongan 8 MB, jadi di sinyal lemah batas 60 detik memutusnya terlalu cepat). Pesan error kini memuat kode dan potongan balasan server.

## Perubahan v625
- **Story Clean tidak lagi diam di 0% saat unggah video:** `uploadVideoBig` (`public/js/core.js`) kini punya batas waktu di setiap langkah: permintaan token 20 detik dengan 1x ulang, pemuatan SDK Vercel Blob 12 detik, dan pengawas macet (60 detik tanpa progres di SDK, 45 detik di XHR). Bila SDK lambat atau macet, otomatis pindah ke jalur cadangan XHR (progres dihitung dari awal) dan tidak menggantung selamanya. Teks status ("Menghubungi server...", "Mengunggah...", "Mencoba jalur cadangan...") tampil di bawah judul.
- **Batas video Story Clean 200 MB** (`SCMAX` di `core.js`, `MAX_BIG` di `api/upload.js`); **batas durasi dihapus**: browser mengirim durasi asli (`dur`), `api/_sty.js` menerima sampai 24 jam, dan bot (`bot/storyclean.js`) membaca durasi asli lewat ffprobe lalu memotong per 60 detik sampai habis. Remini Video tetap 100 MB. Bot kini menulis unduhan ke disk bertahap (bukan ke memori).
- Pesan khusus bila Supabase menolak file (413): batas "file size limit" di Storage Supabase (paket gratis 50 MB) perlu dinaikkan, atau pakai Vercel Blob.
- Panel "Bingung cara pakainya?" Story Clean kini berisi 5 langkah yang pas (pilih file, Lanjutkan, salin kode, buka grup WhatsApp, tunggu balasan bot) dan tidak lagi memakai langkah otomatis yang kurang cocok.

## Perubahan v621
- **5 tool baru, semuanya jalan di browser tanpa server:** **Kalkulator IPK** (`kalkulator-ipk`, IP semester dan IPK dari SKS dan nilai huruf, skala 4,00), **Konversi Zona Waktu** (`zona-waktu`, WIB/WITA/WIT/GMT/Arab Saudi/Singapura/Jepang dengan selisih tetap, tanpa jam musim panas, plus penanda hari berikutnya/sebelumnya), **Kalkulator PPN** (`kalkulator-ppn`, tambah PPN atau pisahkan dari harga total, tarif bisa diubah, bawaan 11%), **Cek Weton Jawa** (`weton-jawa`, hari, pasaran, neptu; dihitung dari patokan 17 Agustus 1945 = Jumat Legi dan dicocokkan dengan tanggal acuan lain), **Generator Lorem Ipsum** (`lorem-ipsum`, paragraf/kalimat/kata, hasil tetap sama untuk jumlah yang sama).
- Terdaftar di `TOOLS_FULL` (`public/js/tools.js`), `META`/`IC`/`CAT`/`NEWT` (`public/js/core.js`, kategori Utilitas), `TOOL_IDX` disinkronkan (`npm run sync`), halaman SEO dan sitemap dibangun ulang (`python3 scripts/build-seo.py`, kini 100 halaman tool; "Tentang" ikut terbarui), versi cache dinaikkan (`npm run bump`).
- **Perbaikan kontras mode terang (hanya CSS, `src/redesign.css` blok v621; `python3 scripts/build-redesign.py`):** (1) tombol sekunder di semua tool non-bawaan (`.tk2g`, mis. Padatkan/Salin di JSON Formatter, Reset, Tambah mata kuliah) tadinya teks gelap di latar gelap (kontras sekitar 1,2:1) karena token `--s3` milik `.tk2` tidak ikut tema terang; kini latar abu muda. (2) Tombol utama amber di kartu downloader dan pencarian (Ambil media, Cari anime, Cari preset, dst.) memakai teks putih (1,7:1); kini teks gelap, di kedua tema. (3) Ikon tautan di kolom isian downloader hampir tak terlihat di mode terang; kini abu tua. (4) Tab aktif "Semua" di Cari Preset AM tak terbaca di mode terang (1,1:1); kini teks gelap.
- Sapuan otomatis 107 halaman tool di mode terang (360 dan 390 px): tanpa overflow samping dan tanpa error JS; pemeriksaan kontras semua tombol terlihat kini 0 temuan di bawah 3:1. Mode gelap tidak berubah (dicek visual pada TikTok Downloader).
- Diuji di layar 390 px (gelap): tanpa error JS, tanpa overflow samping; hasil hitung dicek manual (IPK, PPN tambah dan pisah, weton, zona waktu lintas hari, lorem ipsum). `npm test`: 230 lulus, 0 gagal (tes versi basi yang gagal di v620 ikut beres setelah bump).

## Perubahan v620
- **Rapikan kartu loading semua tool:** kotak hitam polos di placeholder diganti kotak abu dengan ikon gambar/video (audio dan teks tetap), subjudul langkah boleh melipat, jarak header, bar, dan daftar langkah disamakan.
- **Anime Search/Ongoing/Completed (dan MangaPlus, kartu yang sama):** kolom poster memenuhi tinggi kartu (tidak ada ruang kosong di bawah poster), header hasil jadi kartu bersudut bulat, tombol Tonton/Baca lebar penuh.
- **Komik Search dan Cari Preset AM:** cover seragam 3:4, kartu sama tinggi, thumbnail preset tidak melar, header hasil jadi kartu.
- Hanya CSS (`src/redesign.css`, blok v620 dan v620b; `python3 scripts/build-redesign.py`). Tidak ada perubahan JS, API, atau routing. Sapuan 95 halaman tool di layar 390 px (gelap) tidak menemukan overflow samping.

## Perubahan v619
- **Cari Preset Alight Motion:** kartu hasil dirapikan. Tombol salin tidak lagi kepotong di kanan (daftar preset kini lebar penuh di bawah thumbnail, tombol Unduh melebar), thumbnail tidak melar dan tidak ada area kosong di bawahnya, dan titik hijau nyasar dihapus (kelas `.pl` bentrok dengan penanda online global; diganti `.apl`). Perubahan di `amcCss()` dan `amcResult()` di `public/js/tools.js`.

## Perubahan v618
- Rapikan halaman tool yang cacat (dicek lewat render semua 95 halaman tool di layar 390 dan 360 px, tema gelap dan terang): **Jadwal Imsakiyah** (tabel tidak lagi hancur; jam dan nomor tidak terpecah per karakter, tabel bisa digeser ke samping), **Generator UUID** (satu UUID per baris, tidak terpotong sembarang), **input warna** di Cek Kontras, Kode Warna, Gradient Maker, Kolase Foto, SS ke XML (swatch bulat dengan garis tepi), **dropdown kustom** dengan pilihan panjang kini turun baris, bukan terpotong "...", dan jarak teks petunjuk di bawah isian. Perubahan ada di `src/redesign.css` (akhir berkas) dan satu inline style di `public/js/tools.js`.

Catatan perubahan per versi, dipindah dari README.

## Perubahan v538
- Tool baru, jalan di browser tanpa server: **Gambar ke PDF** (`gambar-ke-pdf`, PDF dibuat langsung di browser dari JPEG per halaman) dan **Arah Kiblat** (`arah-kiblat`, rumus bearing ke Ka'bah, kompas HP lewat `deviceorientation`).
- Cadangan provider TikTok dua arah: `tiktok-dl` (GenCipta) <-> `tiktok-dl2` (NexaDev) lewat properti `fallback` di `api/_config.js`. Perbaikan bug: cabang `fallback` di `api/tool.js` dulu mengecek `cfg.key` yang tidak pernah ada, sehingga cadangan tidak pernah jalan. Tes: `tests/fallback.test.js`. Untuk tool lain, isi `fallback: '<id tool cadangan>'` bila ada provider kedua dengan bentuk balasan yang sama.
- `scripts/build-seo.py`: tautan "Tools lainnya" kini mengutamakan kategori yang sama (maks. 14, bukan semua tool), FAQ tambahan per kategori, dan lastmod sitemap 2026-12-01. Jalankan ulang `python3 scripts/build-seo.py` setiap menambah tool.

## Perubahan v539
- **Status provider per tool:** `/api/status` kini juga mengirim `health` (id tool -> `down` atau `warn`) dari statistik hari ini (rasio gagal di sisi provider dan waktu kegagalan terakhir). Aturannya di `rateHealth()` di `api/_status.js` (tes: `tests/status.test.js`). Di front-end, `mtBadges()` (core.js) menempelkan lencana "Gangguan" atau "Kurang stabil" di kartu tool, dan `warn()` (ui.js) menampilkan peringatan di halaman tool. Lencana mengikuti pembaruan status tiap 2 menit.
- **Tool baru (jalan di browser):** Jadwal Imsakiyah (30 hari, WIB/WITA/WIT, memakai rumus yang sama dengan waktu sholat di beranda), Konversi Tanggal Hijriah (kalender Umm al-Qura, bisa beda sehari dengan keputusan pemerintah), Teks ke PDF (font Helvetica bawaan PDF, tanpa huruf Arab dan emoji), Tasbih Digital (hitungan tersimpan di perangkat).

## Perubahan v552 (Chat dan Status)
Semua lewat `/api/social` (router `api/_social.js`, tanpa fungsi Vercel baru) dan Redis yang sama; data lama tidak diubah.
- **Foto di chat pribadi** (`dmedia`, `api/_dm.js`): badan permintaan = berkas mentah JPG/PNG/WebP maks 2,5 MB (browser mengecilkan ke 1280 px), isi diperiksa dengan `sniff` dari `_story.js`, disimpan di Blob `dm/<cid>/`. Keterangan (maks 300 huruf) lewat header `x-caption`, lawan bicara lewat `x-h`. Jeda 3 detik dan 30 foto per jam per akun. File ikut dihapus dari Blob saat pesannya dihapus atau saat kedua pihak menghapus percakapan. Foto yang terpotong dari 1000 pesan terakhir tidak dibersihkan otomatis.
- **Reaksi pesan** (`react`): 👍 ❤️ 😂 😮 😢 🙏, satu per orang per pesan, disimpan di hash `mt:dm:rx:<cid>` (field `idPesan|sub`). Ketuk emoji yang sama = hapus. Daftar emoji ada di `REACTS` (`api/_dm.js`) dan `RX` (`public/js/social.js`); ubah keduanya bersamaan.
- **Edit pesan** (`edit`): hanya teks milik sendiri, maks 15 menit, ditandai `ed` dan tampil "diedit". Foto, reaksi status, dan pesan terhapus tidak bisa diedit.
- **Blokir** (`block`): set `mt:dm:blk:<sub>` dan kebalikannya `mt:dm:blkby:<sub>`. Yang memblokir maupun yang diblokir tidak bisa kirim pesan, foto, balasan status, atau reaksi, dan status keduanya saling tersembunyi di feed. Pesan error ke pihak yang diblokir sengaja netral ("tidak bisa dikirim ke pengguna ini"), tidak membuka siapa yang memblokir. Buka blokir dari menu percakapan atau banner di atas kolom ketik.
- **Sematkan percakapan** (`pin`): maks 3, set `mt:dm:pin:<sub>`, tampil di atas daftar dengan 📌. Tekan lama baris percakapan atau menu ⋮.
- **Balas status**: `send` menerima `status` (id status milik lawan bicara, masih aktif). Pesan membawa kutipan `sr` (jenis, teks/keterangan, foto bila status foto) yang tampil di chat kedua pihak.
- **Reaksi cepat ke status** (`sreact`, `api/_story.js`): ❤️ 😂 😮 😢 🙏 🔥 👍 disimpan di `mt:st:rx:<id>` (ikut terhapus bersama status), dihitung sebagai viewer, tampil di daftar "Dilihat oleh" milik pemilik, dan dikirim ke chat pribadinya sebagai pesan `em` berkutip status. Jeda 1,5 detik dan 40 per menit per akun.
- Tes baru di `tests/social.test.js` (blokir dua arah, reaksi, edit termasuk batas 15 menit, sematan, foto, balasan/reaksi status, pembersihan saat hapus percakapan).

## Perubahan v553 (Beranda konsisten)
Hanya CSS (`src/redesign.css`, blok "v553" di bagian akhir; jalankan `python3 scripts/build-redesign.py` setelah mengubahnya). Tidak ada perubahan JS, API, atau routing.
- Satu sistem ukuran untuk beranda: kartu besar (hero, sapaan, kartu sholat, "Apa itu", kartu Baru, kategori) radius 20px; tile dan tombol (pintasan, statistik, pencarian, tombol utama) radius 16px; tombol utama tinggi 48px; padding kartu 16px.
- Ritme jarak: 12px di dalam grup, 16px antar bagian (sebelumnya campur 4/10/12/14/16/18px). `#hot` kosong tidak lagi menyisakan celah.
- Kartu statistik rata tengah dan seragam; judul kartu dan judul bagian sama-sama 17px.
- Mode terang disamakan dengan mode gelap (netral + aksen merah); pastel hijau/kuning/pink/biru di pintasan, statistik, dan kartu sapaan dibuang.

## Perubahan v554 (Bottom bar)
Hanya CSS (blok "v554" di `src/redesign.css`). Penanda item aktif (`.bni`, digerakkan `ui.js`) kini pil penuh di belakang item aktif, bukan tab merah di tepi atas; item seragam (ikon 22px, label 11px, tinggi 48px, jarak 3px). Mode terang dan gelap sama.

## Perubahan v555 (Animasi konsisten)
CSS (blok "v555" di `src/redesign.css`) plus satu baris di `public/js/fx.js` (kartu sholat `.sltc` ikut animasi muncul-saat-scroll seperti kartu lain). Token gerak: `--mo-fast` .18s, `--mo-base` .28s, `--mo-slow` .45s, kurva `--mo-ease` (tanpa pantulan).
- Hover, tekan, dan ganti warna: durasi dan kurva sama di semua elemen beranda; tekan tombol/chip mengecil ke 97%, kartu ke 98,5%.
- Animasi masuk: satu keyframe `hrIn` (naik 14px + muncul), berurutan dari atas ke bawah; kategori bertahap maksimal 240ms.
- Buka/tutup kategori: satu durasi untuk tinggi, panah, dan ikon.
- Bottom bar: pil aktif meluncur 0,28s tanpa memantul; ikon aktif cukup membesar dari 90%. Mode "kurangi gerakan" tetap mematikan semuanya.

## Perubahan v558 (Beranda ala Cloud API)
Hanya tata letak beranda; tema Malik Tools (kartu datar, satu aksen merah, radius 20/16, mode gelap dan terang) tidak diubah. Tidak ada perubahan API, routing, atau data. CSS di blok "v558" akhir `src/redesign.css` (jalankan `python3 scripts/build-redesign.py` lalu `npm run bump`); JS di `public/js/core.js` (`homeHtml()` dan fungsi `hm*`, `liveDraw()` ditulis ulang).
- Urutan beranda: sapaan + pencarian + pintasan, `#hot` (favorit, terakhir dipakai), **ringkasan 2x2** (tool aktif, kategori, tool gratis, tool baru), **info langsung 2x2** (jam sesuai zona perangkat, online sekarang, tool dibuka, pengunjung; dari `/api/presence`), kartu sholat (tidak berubah), **grafik pengunjung online** (garis + sumbu, waktu tiap titik disimpan di `sessionStorage` `mt_lvt`) dan **Paling ramai sekarang** + Baru saja dibuka, **Kondisi layanan** (dari `/api/status`: layanan utama, jalur cadangan, layanan tambahan, tool sehat, waktu respons), tiga kartu fitur, **Mulai dalam 3 langkah**, **Baru ditambahkan** (maks. 6, terbaru dulu), daftar kategori, ajakan "Siap mulai?", dan footer berbentuk pil (ditambah Changelog dan Feedback).
- Dipindah atau dibuang: statistik kecil pribadi (`.lhi`) dan kartu "Apa itu Malik Tools?" (`.lhab`, isinya jadi kartu fitur); bagian "Baru" di `#hot` (pindah ke "Baru ditambahkan"); langkah dekoratif di hero tamu (`.lpw`, diganti bagian 3 langkah untuk semua orang). Mode cari menyembunyikan semua bagian baru.
- Data yang belum ada di server ikut dilewati: tidak ada hitungan request bulanan/total dan CPU/RAM seperti di Cloud API karena Malik Tools berjalan serverless; kartu info memakai angka yang sudah ada.

## Perubahan v559 (Halaman Semua Tool)
Halaman baru `/semua-tool`, terpisah dari beranda, bertata letak seperti API Reference di Cloud API. Tema Malik Tools (kartu datar, satu aksen merah, radius 20/16, mode gelap dan terang) tidak diubah. Tidak ada perubahan API, routing server, atau data.
- Isi halaman: kartu hero (label Katalog, versi, judul, ringkasan Tool / Kategori / Gratis, alamat situs + tombol Salin), kolom cari, filter akses (Semua, Gratis, Koin, Baru, Favorit; Baru dan Favorit hanya muncul bila ada isinya), hitungan "N dari M tool ditemukan" dengan tombol Buka semua / Tutup semua (menjadi Lihat semua saat ada pencarian atau filter), lalu daftar kategori yang bisa dibuka. Saat mencari atau memfilter, kategori yang cocok otomatis terbuka dan tiap baris menampilkan nama kategorinya. Bintang favorit memakai penyimpanan yang sama dengan beranda (`mt_fav`).
- Kode: modul halaman di akhir `public/js/pages.js` (`PAGES['semua-tool']`); `PAGE_MOD`, `PGC`, ikon, dan menu samping di `public/js/core.js`; item bottom bar di `public/js/ui.js` (kini 6 item: Beranda, Tools, Riwayat, Chat, Koin, Profil); CSS di blok "v559" akhir `src/redesign.css`.
- Jalan masuk: item Tools di bottom bar, "Semua Tool" di menu samping, dan tautan "Lihat semua" di judul "Semua tool" pada beranda. Daftar kategori dan pencarian di beranda tidak diubah.

## Perubahan v560 (Drawer)
Menu samping dirapikan; hanya tata letak dan gaya, isi menu, tautan, dan perilakunya tidak berubah. Markup di `public/js/core.js` (`drw.innerHTML`, kini dibungkus grup `.dgr`), CSS di blok "v560" akhir `src/redesign.css`.
- Beranda dan Semua Tool jadi dua kartu utama di atas; halaman lain (Global Chat sampai Profil, plus Developer untuk admin) jadi kisi dua kolom yang padat (sebelumnya satu kolom panjang berjarak lebar); Komunitas dua kartu; Tentang, Privasi, Syarat, Bantuan jadi pil.
- Baris Notifikasi dan Bagikan aplikasi disamakan dengan kartu baru. Mode gelap dan terang sama.


## Perubahan v561 (Bottom bar lebih besar)
Hanya CSS (blok "v561" akhir `src/redesign.css`; jalankan `python3 scripts/build-redesign.py` lalu `npm run bump`). Tidak ada perubahan JS, API, atau routing.
- Tinggi item 46px jadi 58px, ikon 22px jadi 26px, label 11px jadi 12px, padding bar 6px jadi 8px.
- Lebar pil aktif dihitung untuk 6 item (sebelumnya masih rumus 5 item sehingga lebih lebar dari itemnya).
- Padding bawah bar kembali memakai `env(safe-area-inset-bottom)` supaya tidak menempel ke home indicator.
- Beranda: bagian "Terakhir dipakai" dan "Paling sering kamu pakai" dihapus; hanya "Favorit" yang tetap tampil bila ada (`hotHtml()` di `public/js/core.js`). Pencatatan pemakaian (`mt_use`, `mt_recent`) tidak diubah.
- Label "Beranda" di bottom bar diberi ruang supaya tidak menempel ke tepi pil aktif.
- Beranda, bagian atas (sapaan, kolom cari, empat pintasan) diringkas dan disamakan dengan kartu `.hc` di bawahnya: logo 132px jadi 76px, kartu sapaan padding 16px tanpa tinggi minimum, nama 30px, kolom cari 48px, pintasan tinggi 92px dengan radius 20 serta latar dan garis yang sama dengan kartu tool. Blok "v561c" di `src/redesign.css`.
- Beranda: judul "Semua tool" + "Lihat semua", baris filter kategori (`#tfl`), dan daftar kategori yang bisa dibuka (`#bn`) dihapus dari beranda karena sudah pindah ke `/semua-tool` (v559). `#bn` sekarang hanya terisi hasil saat mengetik di kolom "Cari tool...". Tombol "Jelajahi semua tool" dan penghitung "tool aktif sekarang" kini membuka `/semua-tool` (`RGO('semua-tool')`) dan tidak lagi menggulir ke daftar. Perubahan di `public/js/core.js` dan blok "v561d" `src/redesign.css`.
- Drawer (menu samping) dilonggarkan lagi (blok "v561e" `src/redesign.css`, tanpa ubah JS): kisi dua kolom v560 diganti satu kolom; tiap grup (Beranda/Semua Tool, Menu, Komunitas) jadi satu kartu berisi baris 50px dengan garis tipis, bukan kotak terpisah per item. Tautan Informasi jadi teks kecil tanpa ikon, blok Aplikasi (terpasang, notifikasi, bagikan) jadi satu kartu, teks "Aplikasi terpasang" tidak lagi memakai sub-teks. Isi menu, tautan, dan perilaku tidak berubah.
- Rapikan (blok "v561f" `src/redesign.css`): bottom bar tanpa jarak antar item (padding samping 4px) dan pil aktif selebar itemnya, jadi label "Beranda" tidak mepet tepi pil. Halaman Semua Tool: tile Tool/Kategori/Gratis sama rata (tile tengah tidak lagi menyala merah), jarak 12px, dan alamat situs tampil sebagai host satu baris (`public/js/pages.js`), tombol Salin tetap menyalin alamat lengkap.

## Perubahan v562 (Semua Tool tertutup di awal)
- Halaman `/semua-tool`: kategori yang belum diklik dipaksa tertutup lewat CSS (blok "v562" di `src/redesign.css`) dan status `.open` disinkronkan ulang dari `open` setiap `draw()` di `public/js/pages.js`. Terbuka hanya saat diklik, memakai pencarian/filter, atau tombol Buka semua.

## Perubahan v563 (Intro baru)
Hanya `public/index.html` (blok `#ldcss` dan markup `#ld`) dan `public/js/core.js` (`mtLoader`). Tidak ada perubahan API.
- Tampilan intro mengikuti splash referensi: latar polos ikut tema, logo muncul sendirian di tengah lalu naik, cincin tipis dengan busur berputar, judul huruf kapital dengan garis merah, tagline, dan bar tipis.
- Durasi total **8 detik** (`LOADER_MS=8000` di core.js). Urutan: logo 0-1,5 dtk, naik dan cincin 1,5-2,6 dtk, judul + garis + tagline 2,3-3,8 dtk, bar terisi 2,8-7,3 dtk (`LOADER_BAR0`/`LOADER_BAR1`), jeda singkat lalu memudar 0,45 dtk.
- Bar memakai kurva smoothstep (pelan di awal dan akhir) agar gerakannya halus; persen dihapus, teks status tetap. Tombol Lewati dan mode "kurangi gerakan" tetap berfungsi.

## Perubahan v566 (gaya IZZXD)
- Font UI seragam Plus Jakarta Sans (Inter jadi cadangan); label kecil tetap Space Mono.
- Bottom bar datar: tanpa pil/bubble, full lebar, penanda aktif = warna teks + garis tipis di atas ikon.
- Menu drawer jadi kartu di bawah header: label MENU, tiap item ikon dalam kotak + judul + subjudul (`DSUB` di `public/js/core.js`). Fungsi drawer tidak berubah.
- Hanya CSS (`src/redesign.css`, blok v566; jalankan `python3 scripts/build-redesign.py`) dan template drawer di `core.js`.

## Perubahan v567 (Perbaikan kartu hitung mundur dan drawer)
Hanya CSS (blok "v567" akhir `src/redesign.css`, jalankan `python3 scripts/build-redesign.py`) dan dua class tambahan di template drawer `public/js/core.js` (`dhk`, `dgk`, `dhi`).
- Kartu hitung mundur sholat: `--acc` di mode gelap hampir putih sehingga gradien jadi abu terang dan teks putih ("TINGGAL", angka) tidak terbaca. Kini permukaan gelap (`--s3`) dengan kotak angka `--s1`, teks `--ink`/`--muted`, progres `--ink`. Mode terang ikut benar.
- Drawer: label "Komunitas" dan "Informasi" tampil di bawah daftarnya karena urutan flex salah; item juga menyusut dan bertumpuk. Urutan kini Menu, Beranda/Semua Tool, daftar menu, Komunitas, Informasi, Aplikasi, akun, footer. Anak drawer tidak menyusut dan drawer bisa digulir. Kartu akun (avatar, nama, lencana, Keluar) dirapikan, footer tidak lagi tertimpa garis pil.

## Perubahan v568 (Bottom bar melayang)
Hanya CSS (blok "v568" akhir `src/redesign.css`). Bar tidak lagi menempel ke tepi: melayang 14px di atas bawah layar (plus safe-area), lebar layar dikurangi 28px (maks. 520px), radius 30px, bayangan dan garis tipis. Item lebih besar: tinggi 64px, ikon 27px, label 11,5px. Item aktif = pil `--ink` 12%. Padding bawah `main` jadi 112px agar konten tidak tertutup.

## Perubahan v571 (Halaman info lebih rapi)
Hanya `public/page.css` (blok "v571"), `scripts/build-seo.py`, dan HTML hasil generate (`tentang`, `privasi`, `syarat`, `bantuan`, `tools/*`). Tidak ada perubahan API, JS aplikasi, atau isi kebijakan; tanggal "Diperbarui" di Privasi dan Syarat tetap 1 Desember 2026.
- Perbaikan: teks tombol "Buka" dan CTA di mode gelap putih di atas kuning (sulit dibaca), kini gelap. Label tanggal di mode terang tidak lagi abu-abu.
- Semua halaman info: tab pindah halaman di atas, jarak kartu lebih rapat, `theme-color` ikut tema.
- Tentang: kartu fakta (jumlah tool, gratis, browser), daftar isi berbentuk kartu, "Cara kerjanya" jadi 3 langkah bernomor.
- Privasi dan Syarat: baris "Lompat ke" (anchor per bagian), Privasi punya kartu "Ringkasnya", tombol Chat developer, tautan silang ke Bantuan/Privasi.
- Bantuan: pertanyaan jadi FAQ lipat (`<details>`), tombol kontak WhatsApp dan Saluran, JSON-LD `FAQPage`.
- Versi `page.css` kini satu sumber (`CSSV` di build-seo.py) dan semua halaman memakai `?v=571`; lastmod sitemap 2026-12-04. Jalankan `python3 scripts/build-seo.py` setelah mengubah template.

## Perubahan v572 (Musik latar)
- Berkas musik dari rekaman yang dikirim: `public/musik.ogg` (Opus, asli) dan `public/musik.m4a` (AAC 64 kbps untuk Safari yang belum bisa Ogg Opus). Durasi 26 detik, diputar berulang.
- `public/js/musik.js` (berdiri sendiri, versinya dikelola `scripts/bump.js` sebagai SOLO): tombol bulat mengambang di kanan bawah (di atas bottom bar bila ada). Tidak bunyi otomatis di kunjungan pertama; pilihan tersimpan di `localStorage` `mt_music`, posisi putar di `sessionStorage` `mt_music_t` supaya lanjut antar halaman. Berhenti saat tab disembunyikan, fade 0,6 detik saat nyala/mati. Volume default 0,6 (`VOL`).
- Dimuat di `index.html` dan semua halaman hasil `build-seo.py` (info dan tool). `public/sw.js` melewatkan berkas audio supaya permintaan Range tidak lewat cache.

## Perubahan v573 (Perbaikan kontras)
- Audit kontras otomatis (teks vs latar efektif, mode gelap dan terang) di halaman info, halaman tool, offline, beranda, Semua Tool, Beli Koin, Info, Profil, Chat, dan modal masuk.
- `public/offline.html`: tombol "Ke beranda" di mode terang memakai teks kuning di atas latar putih (kontras 1,6:1); kini teks mengikuti `--ink`.
- `public/js/musik.js`: tombol musik saat menyala memakai latar `--ink` dan ikon `--bg`, supaya ikon tidak hilang di mode terang beranda (di sana `--acc` hampir hitam).

## Perubahan v574 (Tombol musik di header)
- Tombol musik pindah dari tombol mengambang ke header, tepat sebelum tombol tema (`#th`): di beranda (`header.top`, urutan flex 3) dan di halaman info/tool (`.bar`). Bila `#th` tidak ada, jatuh ke tombol mengambang (`.mu-fl`).
- Header beranda di lebar di bawah 420px: tombol 42px jadi 38px, jarak 6px, padding samping 12px, supaya "Malik Tools" tidak terpotong. Blok "v573" di `src/redesign.css` (jalankan `python3 scripts/build-redesign.py`).
- Status menyala = tombol terbalik (latar `--ink`, ikon `--bg`) di mode gelap dan terang.

## Perubahan v575 (Tool baru: CapCut Pro)
- Tool baru di kategori Tools: **CapCut Pro** (`capcut-pro`) — buat akun CapCut Pro siap pakai secara instan (email, password, status pro, status trial, kuota penyimpanan, link klaim trial, link aktivasi trial). Tanpa isian apa pun, cukup satu tombol. Memakai **1 koin** per pembuatan (sama seperti AM Generator; `CREDIT_TOOLS` di `api/_credits.js`).
- Provider: izzxd, `GET /api/tools/capcut-pro?apikey=` (kunci dari env `IZZXD_API_KEY`, base dan path bisa diubah lewat `IZZXD_BASE_URL`/`IZZXD_PATH_CAPCUT`, lihat `.env.example`). Ditangani fungsi `capcutPro()` di `api/tool.js` lewat cabang `tool.local === 'capcutpro'` (pola yang sama dengan Reaksi Channel: potong koin dulu, dikembalikan otomatis bila provider gagal).
- Data sesi/akun sensitif dari provider (**cookies, user_id, screen_name, workspace**) sengaja TIDAK diteruskan ke browser, sama seperti kebijakan token AM Generator.
- Terdaftar di `api/_config.js` (`tools['capcut-pro']`), ikon/label/kategori Tools dan langkah loading di `public/js/core.js`, serta tampilan tombol + kartu hasil (`resCard`) di `public/js/tools.js`.

## Perubahan v576 (Filter Akses rapi)
- Halaman Semua Tool: baris filter **AKSES** tidak lagi digeser ke samping dan terpotong (Koin, Baru, Favorit dulu tidak kelihatan). Label AKSES kini di baris sendiri, chip Semua / Gratis / Koin / Baru / Favorit sama lebar dan turun ke baris kedua bila perlu. CSS di blok "v576" `src/redesign.css`; `pages.js` tidak lagi menggulir chip aktif ke tengah.

## Perubahan v577 (Refresh tidak 404)
- `vercel.json`: rewrite halaman SPA kini `/:id([A-Za-z0-9_-]+)` (dulu hanya huruf kecil, angka, strip), jadi refresh di alamat seperti `/Semua-Tool` atau yang memuat huruf besar/underscore tetap dilayani `index.html`, bukan 404 NOT_FOUND Vercel. Router di `index.html` sudah tidak peka huruf besar.

## Perubahan v578 (Tombol naik tidak kedap-kedip)
- `public/js/ui.js`: tombol "kembali ke atas" (cincin progres) dulu dinyalakan/dimatikan di setiap event gulir dan juga dipaksa nyala oleh `sync()` setiap DOM berubah, sehingga berkedip saat menggulir. Kini hanya berubah ketika arah gulir benar-benar berganti (selisih > 12px), status dipertahankan di antaranya, dan pembaruan cincin lewat `requestAnimationFrame`.

## Perubahan v579 (Menu drawer ringkas)
- Menu drawer (tombol hamburger) dikecilkan: tinggi baris 62-68px jadi 48px, ikon 48-50px jadi 36px, judul 16px jadi 14.5px, deskripsi 13.5px jadi 12px, padding panel dan kartu profil lebih rapat. Hanya CSS (blok "v579" di `src/redesign.css`).

## Perubahan v580 (Warna halaman info disamakan)
- `public/page.css` (halaman Tentang, Privasi, Syarat, Bantuan, dan halaman tool SEO): warna disamakan dengan aplikasi. Latar #0a0a0b / #f7f7f8, kartu #17171a / putih, garis 1px, aksen netral putih/hitam (kuning dibuang dari tag, tab, langkah, centang, tombol), radius 20/16/12. `theme-color` browser ikut sama (#0a0a0b / #f7f7f8). Versi `page.css` jadi `?v=580` (`CSSV` di `scripts/build-seo.py`).

## Perubahan v581 (Audit tampilan: sisa gaya lama dirapikan)
Hanya CSS (blok "v581" di `src/redesign.css`; jalankan `python3 scripts/build-redesign.py` setelah mengubahnya). Hasil audit lewat tangkapan layar HP (390px) mode gelap dan terang:
- Panah kembali di header tidak lagi kuning (netral, mengikuti teks).
- Ikon pintasan beranda (Global Chat, Beli Koin, Stats, Profil) dan ikon kategori Semua Tool dulu pastel biru/kuning/hijau/oranye (di mode terang berbayangan keras); kini netral seperti kartu lain.
- Ikon hero halaman (Riwayat, Beli koin, dll.) di mode terang tidak lagi berbayangan keras.
- Tombol pemandu naik di atas bottom bar (dulu tertimpa sebagian).
- Filter segmen (mis. Riwayat: Semua, Foto, Video) satu baris dengan lebar sama (dulu "Video" turun ke baris kedua); segmen dengan 4 pilihan atau lebih jadi 2 kolom.
- Chip filter Akses di Semua Tool: bila ada empat chip dibuat 2x2 (dulu 3 + 1 melebar).
- Ikon "!" di pesan error tidak lagi terpotong, dan tautan di dalam pesan memakai warna pesan (dulu cyan).

## Perubahan v582 (Stiker Suara)
Tool baru **Stiker Suara** (`stiker-suara`, kategori Maker, gratis): bikin stiker WhatsApp bersuara lalu kirim lewat KODE.
- **Website** (`public/js/tools.js`): pilih video / GIF / foto (maks 100 MB), atur zoom + geser (seret), bentuk (persegi, membulat, bulat), potongan video maks 25 detik, sumber suara (suara video atau file audio MP3/M4A/WAV maks 5 menit dengan waveform + pemilih potongan). Hasilnya KODE `STC-XXXXXX` (tombol Salin dan Kirim ke WhatsApp).
- **Server** (`api/_stc.js`, lewat router `/api/upload?stc=...` supaya fungsi Vercel tetap 12): `?stc=new` (POST, wajib masuk bila login diwajibkan, 15 kode per jam per akun) menyimpan bahan + pengaturan ke Redis (`mt:stc:<KODE>`, umur 90 menit karena berkas di `uploads/` disapu cron tiap 2 jam); `?stc=get&code=` (GET, dipakai bot) membaca kode. Alamat berkas hanya diterima bila dari Vercel Blob / Supabase milik sendiri. Env opsional `STC_BOT_KEY`: bila diisi, bot wajib mengirim header `x-bot-key`.
- Unggahan besar (`?a=token`) kini juga menerima audio (MP3, M4A, AAC, OGG, WAV) dan GIF.
- Pemotongan/zoom/bentuk dikerjakan bot (ffmpeg), bukan Vercel: website hanya mengunggah berkas asli + angka pengaturan.
- Tes: `tests/stc.test.js`.

## Perubahan v583
- Stiker Suara: tombol di kartu hasil kini **Buka grup WhatsApp** (grup tempat bot membalas kode) menggantikan "Kirim ke WhatsApp". Tautan grup ada di variabel `wa` pada tool `stiker-suara` di `public/js/tools.js`.

## Perubahan v584
- Stiker Suara: tautan grup WhatsApp pada tombol **Buka grup WhatsApp** diganti ke grup baru (variabel `wa` di `public/js/tools.js`).

## Perubahan v585 (Refresh tidak 404, tahap 2)
- `vercel.json`: ditambah rewrite terakhir `/(.*)` ke `index.html` sebagai cadangan. Berkas asli (JS, gambar, fungsi `/api/...`, halaman statis `/tools/...`) tetap dilayani lebih dulu; alamat lain yang tidak cocok dengan aturan sebelumnya (beda pola, lebih dari satu segmen, dll.) tidak lagi berakhir di 404 NOT_FOUND Vercel, tapi dibuka lewat `index.html`.

## Perubahan v586 (Filter Akses digeser)
- Halaman Semua Tool: baris filter **AKSES** (Semua, Gratis, Koin, Baru, Favorit) kembali satu baris yang bisa digeser ke samping, tidak lagi turun ke baris kedua. Chip tidak menyusut, scrollbar disembunyikan, dan chip yang aktif otomatis digulir ke tengah saat dipilih (posisi geser dipertahankan saat daftar digambar ulang). CSS di blok "v586" `src/redesign.css` (menggantikan blok v576), logika gulir di `public/js/pages.js`.

## Perubahan v587 (Label BARU hanya untuk yang benar-benar baru)
- Label **BARU**, filter Baru di Semua Tool, hitungan Baru di beranda, dan daftar Baru/Populer kini memakai jendela **7 hari** (dulu 14 hari), jadi tool lama tidak lagi berlabel BARU. Aturan di `isNew` pada `public/js/core.js`; tanggal tiap tool tetap di `NEWT`.

## Perubahan v588 (Perbaikan filter Akses yang tumpang tindih)
- Perbaikan bug v586: chip filter **AKSES** saling bertumpuk dan baris filter menimpa tulisan "100 dari 100 tool ditemukan". Penyebab 1: aturan lama di `src/redesign.css` (`.tfl.tpf:has(.tfc:nth-of-type(4))...`) memaksa chip menyusut hingga ~64px; aturan itu dihapus. Penyebab 2: aturan `.tfl` bawaan punya `top` untuk posisi sticky, dan saat `position:relative` dipakai baris filter ikut turun 60px; kini `top:auto`. `scroll-snap` juga dibuang karena membuat label AKSES tergulir keluar layar saat dibuka. Diperiksa lewat render Chromium lebar 360px.

## Perubahan v589 (Stiker Suara lebih jelas)
- **Pilihan suara jelas:** dropdown "Sumber suara" diganti dua tombol, **Pakai suara video** dan **＋ Tambah audio**, plus keterangan singkat di bawahnya. Ketuk "＋ Tambah audio" langsung membuka pemilih file audio. Untuk foto dan GIF (tidak punya suara), tombol "Pakai suara video" dinonaktifkan dan keterangan menyuruh menambah audio.
- **Batas ukuran:** video, GIF, foto maksimal **50 MB** dan file audio maksimal **50 MB** (sebelumnya 100 MB dan 20 MB). Durasi audio tetap maksimal 5 menit. Batas ini hanya di tool Stiker Suara (`SSMAX` di `public/js/tools.js`); batas unggah tool lain (`VIDBIG` 100 MB di `core.js`, `MAX_BIG` di `api/upload.js`) tidak diubah.

## Perubahan v590 (Stiker Suara lebih rapi)
Hanya tampilan tool Stiker Suara; logika unggah, kode, dan API tidak berubah. Markup di `public/js/tools.js` (tool `stiker-suara`), CSS di blok "v590" akhir `src/redesign.css` (jalankan `python3 scripts/build-redesign.py` setelah mengubahnya).
- **Empat langkah berurutan** dalam kartu: 1 Pilih media, 2 Atur tampilan, 3 Suara stiker, 4 Buat stiker. Semua gaya inline diganti kelas `ss-*` yang dibatasi `[data-tool=stiker-suara]`, jadi tidak bocor ke tool lain.
- **Preview** di atas papan kotak-kotak dengan bingkai tegas, sehingga bentuk (persegi, membulat, bulat) terlihat jelas. **Bentuk** kini tiga tombol dengan ikon bentuk (dulu dropdown); `#ssb` tetap ada tersembunyi supaya logika lama jalan.
- Setiap slider (zoom, mulai/durasi video, mulai/durasi audio) punya nilai di sisi kanan labelnya; zoom menampilkan `1,0x`. Waveform audio memakai warna aksen netral/amber, bukan hijau.
- Tombol **Putar potongan audio** selebar kartu dengan ikon putar. Kartu hasil berbentuk tiket: kode `STC-XXXXXX` besar dalam kotak putus-putus, tombol Salin kode dan Buka grup WhatsApp, catatan masa berlaku. Terang dan gelap sama-sama diperiksa.
- **Perbaikan bug:** dropdown tersembunyi `#ssb` dan `#ssm` ikut dibungkus dropdown kustom dan tampil ganda di halaman. `enhance()` di `public/js/ui.js` kini melewati `<select hidden>`.

## Perubahan v591 (Rapikan tampilan)
Hanya CSS (blok "v591" di `src/redesign.css`, lalu `python3 scripts/build-redesign.py`). Kartu sholat: garis aksen di pojok gambar dibuang, ilustrasi masjid di layar lebar tampil utuh (tidak lagi dizoom/dipotong), daftar waktu 6 kolom di desktop. Kartu info langsung lebih ringkas dan seragam. Tombol pemandu melayang diperkecil dan dinaikkan agar tidak menutupi bottom bar/teks; ruang bawah halaman ditambah.

## Perubahan v592 (Rapikan tahap 2)
CSS (blok "v592" di `src/redesign.css`) plus tiga placeholder di `public/js/core.js`. Header halaman tool dirapatkan dan ikonnya diperjelas; chip "Lagi aktif" yang tersembunyi tetap menjaga ruang agar 4 kartu info sejajar (4 kolom hanya di layar >=1000px); placeholder "–" saat data live masih dimuat diganti "…", dan baris status layanan yang belum diperiksa menampilkan "Memeriksa…". Mode terang dan lebar tablet sudah dicek.

## Perubahan v593 (Rapikan tahap 3)
Hanya CSS (blok "v593" di `src/redesign.css`). Profil: garis warna di tepi atas kartu statistik dibuang. Beranda: kotak Tips tidak lagi berbentuk "kurung", label jalan pintas satu baris. Chat: kartu penuh layar tanpa sudut membulat di tepi layar.

## Perubahan v594 (Stats dan panel developer)
CSS (blok "v594") plus satu perbaikan teks di `public/js/dev.js`. Stats: angka peringkat terlihat (sebelumnya putih di atas putih) dan semua bar satu warna. Panel developer: judul "DEVELOPER MODE" satu baris, email dipotong dengan "...", tab tidak menempel ke tepi pil, deretan sub-tab diberi pudar di tepi kanan. Daftar pengguna menampilkan "limit 2/∞" bila batas tidak ada (sebelumnya "2/null").

## Perubahan v595 (Ruang kosong di bawah halaman)
CSS saja. `main` punya padding bawah 112px sementara `.shell` sudah menyisakan 92px untuk bottom bar, jadi ada ±200px kosong di bawah footer beranda. Padding `main` dikurangi jadi 12px; satu ruang untuk bottom bar sudah cukup.

## Perubahan v589 (Refresh tidak 404, penyebab sebenarnya)
- `vercel.json`: tujuan rewrite SPA diganti dari `/index.html` ke `/`. Dengan `cleanUrls: true`, Vercel menyajikan `index.html` sebagai `/` dan berkas `/index.html` tidak lagi ada sebagai tujuan, sehingga semua rewrite ke `/index.html` (v577 dan v585) berakhir 404 NOT_FOUND saat halaman selain beranda di-refresh. Tahap v577/v585 sudah benar secara pola, hanya tujuannya yang salah.
- Halaman **Semua Tool**: kepala halaman diganti dari kartu besar (lencana Katalog, versi, tiga kotak angka, kotak alamat + tombol Salin) menjadi versi ringkas: judul, deskripsi, dan satu bilah statistik tiga kolom (Tool, Kategori, Gratis). Pencarian dan daftar kategori naik ke layar pertama. Markup di `public/js/pages.js`, gaya `.tpx` di blok "v589" `src/redesign.css`; handler tombol Salin ikut dihapus. Diperiksa lewat render Chromium lebar 390px.

## Perubahan v590 (Streak terbaca, header Semua Tool rata)
- **Tombol tidak terbaca** di halaman Daily Streak (Klaim hari ini, Beli pelindung): `.sx-btn` memakai teks putih di atas `var(--acc)`, padahal di mode gelap `--acc` hampir putih. Kini teks memakai `var(--on)` (kontras otomatis di gelap dan terang). Perbaikan yang sama berlaku untuk lencana, tombol kirim, FAB, tab aktif, dan gelembung chat milik sendiri (`.sx-bd`, `.sx-send`, `.sx-fab`, `.sx-tabs`, `.sx-m.me`). Tombol nonaktif (misal "Mengklaim...") kini abu-abu dengan teks jelas, bukan pudar.
- Halaman Streak: panah kembali ganda dihapus (header atas sudah punya), judul dibesarkan seperti halaman lain, kartu utama dan bilah statistik (Terbaik, Total klaim, Koin didapat) dirapikan sama gaya dengan Semua Tool.
- Semua Tool: judul dan bilah statistik kini sejajar dengan kolom cari (dulu bergeser 2px), deskripsi dipendekkan jadi satu baris, jarak ke kolom cari dirapatkan.

## Perubahan v591 (Global Chat layar penuh lagi)
- Global Chat: header ganda (header aplikasi + bilah chat) dihapus. Aturan lama (v180) yang menyembunyikan `header.top` di halaman chat tertimpa `.top{display:flex!important}` dari redesign; kini dikunci dengan `!important` di `src/redesign.css`. Bilah chat sendiri (kembali, jumlah online, notifikasi, menu) tetap ada.
- Tinggi chat dikunci `100dvh` (`main.chatp` dan `.shell`), jadi halaman tidak bisa tergeser 12px ke bawah seperti sebelumnya. Diperiksa lewat render Chromium 360px: panel 740px dari viewport 740px, tanpa scroll halaman.

## Perubahan v592 (Garis header atas)
- Header atas kembali punya garis pemisah di bawahnya (1px `var(--line2)`, gelap dan terang). Penyebab: aturan 7 tingkat di `src/style.css` (`.top{...border-bottom:0!important}`) menang atas aturan garis di redesign; nilainya diganti jadi garis 1px, dan `src/redesign.css` menambah aturan cadangan. Bilah Global Chat ikut diberi garis yang sama.

## Perubahan v593 (Emoji Global Chat tidak gelap)
- Panel emoji di Global Chat: emoji terlihat gelap/pudar karena tombolnya memakai warna teks putih 13% (`--k-line`) dan Chrome Android ikut menipiskan emoji. Kini warna teks memakai `var(--k-ink)` penuh, tombol berlatar kartu dengan garis tipis dan radius 12px, serta efek tekan. Tombol stiker teks (MANTAP, GAS!, dst.) tidak berubah. Aturan di blok "v593" `src/redesign.css`.

## Perubahan v594 (Semua Tool tampil modern)
- Halaman Semua Tool: hero bergradasi aksen dengan statistik sebaris, kolom cari 50px dengan cincin fokus, chip filter berbentuk pil (aktif = warna aksen, label "AKSES" disembunyikan), kartu kategori diberi warna sesuai `--tc` (ikon, jumlah, garis tepi), dan ruang bawah agar tidak tertutup bilah navigasi. Gaya di blok "v594" `src/redesign.css`.
- Kategori berisi 1 tool (mis. Spotify) tidak lagi akordeon: langsung terbuka dan tanpa panah (`.nxg.one`, `public/js/pages.js`).

## Perubahan v595 (Semua Tool)
- Dibatalkan: kategori 1 tool (Spotify, GetContact) tidak lagi terbuka paksa; bisa dibuka-tutup seperti kategori lain.
- Kartu kategori dan baris tool diperkecil (ikon 40px, huruf lebih kecil, padding lebih tipis). Blok "v595" `src/redesign.css`.

## Perubahan v596 (Bilah bawah)
- Bilah bawah kini hanya Beranda, Tools, Koin, dan Profil. Riwayat dan Chat dihapus dari bilah (`public/js/ui.js`); keduanya tetap ada di menu samping (☰). Titik merah notifikasi Chat di bilah ikut tidak dipakai.

## Perubahan v597 (Semua Tool: baris kategori ringkas)
- Kartu kategori jadi satu baris ringkas (ikon 34px, nama, jumlah "N tool", panah; deskripsi disembunyikan). Tool di dalam kategori kembali berukuran normal saat dibuka (padding 12px, nama 15px, deskripsi 12.5px). Tema tidak diubah. Blok "v597" `src/redesign.css`.

## Perubahan v598
- Bilah bawah: grid 4 kolom (sebelumnya 6 kolom sehingga 4 item menumpuk di kiri dan "Beranda" terpotong).
- Semua Tool: tiap kategori punya warna sendiri (`TPC` di `public/js/pages.js`), ikon dan kartu berwarna, tidak lagi abu-abu.

## Perubahan v599
- Semua Tool: gradien abu pada kartu kategori dihapus (jadi warna rata), ikon kategori solid berwarna dengan glyph gelap, tepi kartu dan jumlah tool memakai warna kategori. Blok "v599" `src/redesign.css`.

## Perubahan v600 (Semua Tool: hero dan cara pakai)
- Hero katalog dengan lencana "KATALOG", tiga kotak statistik berwarna, dan kolom alamat situs dengan tombol Salin; di bawahnya kartu "cara pakai" bertab (Unduh, Buat, Hitung) bergaya dokumentasi API. Kode di `public/js/pages.js` (halaman `semua-tool`), gaya blok "v600" `src/redesign.css`. Tema Malik Tools tetap.

## Perubahan v601
- Semua Tool: animasi buka/tutup kategori diganti pudar singkat 0,16 dtk (transisi `grid-template-rows` dan animasi masuk berurutan dimatikan karena lag di HP). Blok "v601" `src/redesign.css`.

## Perubahan v602
- Header atas diperbesar sedikit: tombol 44px (sebelumnya 38px), ikon 22px, padding 11x14px, nama 20px, logo 34px, `--toph` 67px. Blok "v602" `src/redesign.css`.

## Perubahan v603 (mode terang)
- Semua Tool: warna kategori (ikon solid, kartu, tepi) dan hero tidak lagi kalah oleh aturan lama; di mode terang ikon sebelumnya hitam dan kartu abu. Aksen hero dan tab kini kuning tetap (tidak memakai `--acc` yang hitam di mode terang). Header: tombol 40px dan nama 17px agar "Malik Tools" tidak terpotong. Blok "v603" `src/redesign.css` (selektor dengan spesifisitas ekstra).

## Perubahan v604
- Semua Tool: warna disamakan dengan Beranda. Kartu kategori polos (`--s2`, garis `--line`), ikon kategori pastel bergilir `--pa1..--pa4` (biru, kuning, hijau, oranye) dengan glyph gelap. Blok "v604" `src/redesign.css`.

## Perubahan v605 (halaman info)
- Tentang, Privasi, Syarat, Bantuan dibuat satu bahasa dengan aplikasi: header ber-tombol kembali (tanpa logo), kartu tanpa kepala abu dengan titik pastel yang sama dengan Beranda, angka fakta berwarna pastel, dan bilah bawah Beranda, Tools, Koin, Profil. Dibuat dari `scripts/build-seo.py` (bagian `INFO`), gaya di akhir `public/page.css` (blok v605, kelas `body.info`). Menjalankan ulang build-seo juga menyegarkan daftar "Tools lainnya" di halaman tool.

## Perubahan v606
- Semua Tool: kolom alamat dan tombol Salin kini selalu memakai `https://maliktools.biz.id` (sebelumnya mengikuti alamat yang sedang dibuka, bisa berawalan www).

## Perubahan v607
- Semua Tool: warna kuning diganti abu (cahaya hero, kotak "Tool", tab aktif, nomor langkah). Blok "v607" `src/redesign.css`.

## Perubahan v608
- Header: nama yang terpotong (mis. "Malik Tools" tertimpa tombol) kini bergeser pelan bolak-balik hingga terbaca utuh; bila muat, diam. Dipasang di `public/js/ui.js` (kelas `.mq`) dan blok "v608" `src/redesign.css`. Mati otomatis jika HP memakai "kurangi gerakan".

## Perubahan v609
- Semua tool kini punya panel "Bingung cara pakainya? Lihat langkahnya" seperti AM Premium. Langkahnya dibuat otomatis dari kolom, pilihan, dan tombol yang benar-benar ada di tiap tool (fungsi `howto` di `public/js/core.js`); tool yang sudah punya panel sendiri (AM Premium) tidak diubah. Tool berbiaya koin menampilkan biayanya.

## Perubahan v610
- Header: logo 34px, nama 16px, jarak dirapatkan agar "Malik Tools" muat utuh; pengukuran gerak nama (v608) dibuat lebih peka (bergeser begitu ada sedikit saja yang terpotong) dan diulang setelah font dan teks selesai dimuat.

## Perubahan v611
- Tool **Hapus Background** (`hapus-background`), **HD Gambar** (`upscale`, termasuk sisa `hd-gambar`) dan **SW HD** (`swhd`) dihapus: tool di `tools.js`, konfigurasi `api/_config.js`, ikon/meta/langkah di `core.js`, daftar `admin.html`, halaman SEO `public/tools/*`, sitemap, tautan "Tools lainnya", dan env `GENCIPTA_PATH_UPSCALE`/`GENCIPTA_PATH_REMOVEBG`/`CLOUDAPI_PATH_SWHD`. Mode "Upscale foto AI" di Story Clean tidak diubah.

## Perubahan v612
- Tool **Hapus Background** (`hapus-background`) dipasang lagi, kini lewat api-cloud `GET /tools/removebg?url=` (bentuk `cloudimg`, hasil PNG transparan, slider Before/After). Kunci hanya dari env `CLOUDAPI_API_KEY`; jalur bisa diganti lewat `CLOUDAPI_PATH_REMOVEBG`. HD Gambar dan SW HD tetap dihapus.

## Perubahan v613
- Tool **HD Gambar** (`hd-gambar`, kategori Tools, gratis) dipasang lewat api-cloud `GET /tools/imglarger?url=` (hasil PNG 2x lebih jernih, ada slider Before/After). Balasan `{ result:{ code, scale, output, outputs[] }, quota }` dibaca bentuk `cloudimg` di `api/tool.js` (kini juga menerima `result.output` dan `result.outputs[0]`); `quota` (termasuk apikey) tidak diteruskan ke browser. Kunci hanya dari env `CLOUDAPI_API_KEY`; jalur bisa diganti lewat `CLOUDAPI_PATH_IMGLARGER`. Tes: `tests/hd-gambar.test.js`. SW HD tetap dihapus.

## Perubahan v614
- Tool **Remini** (`remini`, kategori Tools, gratis) dipasang lewat api-cloud `GET /tools/remini?url=` (hasil JPG 2x resolusi, slider Before/After). Balasan `{ result:{ enhanced_image, output_resolution, ... }, quota }` dibaca bentuk `cloudimg` di `api/tool.js` (kini juga menerima `result.enhanced_image`); `quota` tidak diteruskan ke browser. Kunci dari env `CLOUDAPI_API_KEY`; jalur bisa diganti lewat `CLOUDAPI_PATH_REMINI`. Tes di `tests/hd-gambar.test.js`.

## Perubahan v615
- Tool **Remini Video** (`remini-video`, kategori Tools, gratis) dipasang lewat api-cloud `GET /tools/reminivideo?url=` (video maks 120 detik / 100 MB). Provider bekerja dengan job: balasan awal `{ job_id, state:'processing' }`, hasil dicek dengan `GET /tools/reminivideo?job=<job_id>`. Browser mengunggah video (sampai 100 MB lewat jalur video besar yang sama dengan Story Clean), memulai job, lalu mengecek tiap 6 detik (maks 12 menit; bila belum selesai tampil tombol \"Cek hasil lagi\") dan menampilkan pemutar plus tombol unduh. Server membaca balasan lewat `reminiVideo()` di `api/tool.js`; `quota` tidak diteruskan ke browser, ID job divalidasi, state gagal jadi galat.
- Catatan: bentuk balasan job selesai belum ada di docs, jadi link video dibaca toleran dari `result` atau level atas (kunci `video`, `video_url`, `url`, `output`, `download`, dsb.). Bila hasilnya tidak muncul setelah job selesai, cek balasan `?job=` asli dan sesuaikan `KEYS` di `reminiVideo()`. Jalur bisa diganti lewat env `CLOUDAPI_PATH_REMINIVIDEO`. Tes di `tests/hd-gambar.test.js`.

## Perubahan v616
- Tool **Cari Preset Alight Motion** (`am-cari`, kategori Tools, gratis) dipasang lewat api-cloud `GET /tools/am-preset?q=&p=` (q = kata kunci, p opsional `tiktok` atau `youtube`). Hasilnya daftar video (thumbnail, durasi, kreator, jumlah tayang) dengan baris preset 5MB dan XML yang punya tombol Unduh dan Salin, filter Semua/5MB/XML, dan pilihan sumber. Nama `am-preset` sudah dipakai tool NexaDev (input link video), jadi id tool baru ini `am-cari`.
- Keamanan: link preset berasal dari komentar dan bio orang lain, jadi `amCari()` di `api/tool.js` hanya meloloskan link `https` ke `alightcreative.com` (untuk 5MB) dan `drive.google.com`/`docs.google.com` (untuk XML); domain tiruan (mis. `😳😳alightcreative.com`, `alightcreative.com.evil...`), `javascript:`, dan duplikat dibuang. Link unduh video snaptik dari provider tidak diteruskan. `quota` tidak dikirim ke browser. Jalur bisa diganti lewat env `CLOUDAPI_PATH_AMCARI`. Tes di `tests/hd-gambar.test.js` memakai contoh balasan asli.

## Perubahan v617
- Tool **Pinterest Downloader** (`pinterest-dl`, kategori Downloader, gratis) dipasang lewat api-cloud `GET /downloader/pinterest?url=` (link `pinterest.*` dan link pendek `pin.it`; host lain ditolak sebelum memanggil provider). Hasilnya mengikuti bentuk downloader lain (`judul`, `penulis`, `jenis` Foto/Foto carousel/Video, `resolusi`, `suka`, `komentar`, `dibuat`, `tag`, `foto_N` atau `video`) sehingga tampil di kartu hasil yang sama dengan tombol unduh. Dibaca `acPinterest()` di `api/tool.js`: hanya link `https`, nilai kosong (judul spasi, komentar 0) tidak ditampilkan, `quota` tidak diteruskan ke browser. Link Pinterest yang dibagikan dari aplikasi lain (Share Target) otomatis membuka tool ini. Seperti downloader lain, tidak dibuatkan halaman SEO/sitemap. Jalur bisa diganti lewat env `CLOUDAPI_PATH_PINTEREST`. Tes di `tests/hd-gambar.test.js`.
