# Malik Tools

Website tools (TikTok Downloader, link WhatsApp) siap deploy di Vercel. Provider: **GenCipta** (api.gencipta.com). Beberapa tool (Reaksi Channel WhatsApp, jalur cadangan AM Premium) memakai provider **NexaDev** (`NEXADEV_API_KEY`, lihat `.env.example`).

## Deploy
1. Upload isi folder ini ke GitHub, lalu Import di Vercel (Framework: Other, tanpa build command).
2. Settings → Environment Variables: isi `GENCIPTA_API_KEY` (lihat `.env.example`).
3. Deploy.

## Penting
Endpoint mengikuti dokumentasi GenCipta: `GET https://gateway.gencipta.com/api/downloader/tiktok?url=`. API key dikirim lewat header `Authorization: Bearer` dan hanya ada di server, tidak pernah ke browser. Isi `ACCESS_CODE` bila halaman tidak boleh dipakai publik.

## Tambah tool
- Server: tambah entri di `api/_config.js` → `tools` (beri `gc: true`, `base`, `path`, `param`, dan `shape` untuk membaca balasan; tambah fungsi pembaca di `api/tool.js` bila format balasannya baru).
- Tampilan: tambah objek di array `TOOLS_FULL` pada `public/js/tools.js`, lalu jalankan `npm run sync` (menyalin id dan nama tool ke daftar ringkas `TOOL_IDX` di `public/js/core.js`; `npm run check` gagal bila lupa) dan `python3 scripts/build-seo.py`. Ikon dan kategori tetap diisi di `IC`, `META`, dan `CAT` pada `public/js/core.js`.

## Provider api-cloud
Tool dengan `ac: true` di `api/_config.js` memakai api-cloud.my.id (saat ini **IQC Dark**, `GET /canvas/iqcdark?text=`, balasan JSON `{ status, mime, base64 }` dibaca bentuk `cloudimg` di `api/tool.js`). `CLOUDAPI_API_KEY` opsional (kosong = dipanggil tanpa key); bila docs meminta key, isi di Vercel; bila Docs api-cloud memakai nama parameter kunci selain `apikey`, isi `CLOUDAPI_KEY_PARAM`. Status situs mengecek api-cloud terpisah dari GenCipta.

**AM Prem V2** (`GET /premium/amprem5?action=&email=&link=`, plan Pro & Enterprise api-cloud) memakai antarmuka dua langkah yang sama dengan AM Generator (id `am-premium2`, langkah `am-send2` dan `am-verif2`). Langkah 1 mengirim `action` kirim + `email`; langkah 2 mengirim `action` verifikasi + `email` + `link` dan memakai 1 koin (`CREDIT_TOOLS['am-verif2']`, harga bisa diatur developer). Nilai `action` bawaan `1` (Kirim link) dan `2` (Verifikasi) sesuai docs, ubah lewat `CLOUDAPI_AMPREM5_ACTION_SEND` / `CLOUDAPI_AMPREM5_ACTION_VERIF` bila docs berubah. Balasan dibaca bentuk `acam` di `api/tool.js` (hanya pesan status, email, dan data paket ringkas; `quota` dan `creator` dibuang). Jalur ini terpisah dari jalur cadangan GenCipta <-> NexaDev AM Generator.

**SW HD** (`GET /tools/swhd?url=&json=`, khusus plan Pro & Enterprise api-cloud; `url` = link gambar) menjernihkan dan memperbesar foto jadi HD. Server tidak mengirim `json` sehingga balasannya "File langsung" (gambar biner, bawaan docs); hasil di atas ±3,2 MB disimpan sementara di Blob (`bigToBlob`) seperti HD Gambar. Opsi JSON base64 (maks. 25 MB) juga terbaca bentuk `cloudimg`. Endpoint ini bisa memproses video juga, tetapi tool SW HD baru menerima gambar. Kunci tetap dari `CLOUDAPI_API_KEY` dan path bisa diganti lewat `CLOUDAPI_PATH_SWHD`.

**Duar Viral** (`GET /maker/duarviral?url=`, `url` = link gambar; foto yang diunggah pengguna otomatis dijadikan link oleh `api/upload.js`) membalas JSON `{ status, creator, result: "data:image/jpeg;base64,...", backgroundRemoved, quota }`. `result` dibaca bentuk `cloudimg` di `api/tool.js` (kini menerima `{ mime, base64 }` maupun `result` data URI); field `quota` dibuang dan tidak dikirim ke browser. **AM Find** (`GET /tools/amfind?url=`, `url` = link video TikTok, termasuk vt.tiktok.com) memindai komentar dan balasan untuk mencari link preset Alight Motion; balasan `{ status, creator, result:{ videoId, video, author, scanned, presets[] }, quota }` dibaca `amFind()` di `api/tool.js`. `presets` kosong berarti tidak ada preset di komentar (bukan error). Contoh uji dari terminal (Duar Viral): `curl -s "https://api-cloud.my.id/maker/duarviral?url=https://contoh.com/foto.jpg"`.

## Unggah foto
File foto sampai 50 MB diterima. Karena batas body fungsi Vercel 4,5 MB, foto di atas 4 MB dikecilkan otomatis di browser (maks. 3000 px, JPG) sebelum diunggah.

## URL bersih (tanpa #)
Halaman dan tool dibuka lewat path satu segmen, misalnya `/auralys-v2`, `/chat`, `/profil`. `vercel.json` mengarahkan `/:id` ke `public/index.html` (berkas statis seperti `/tentang` dan `/tools/<id>` tetap diutamakan Vercel). Router kecil ada di skrip inline `public/index.html`: `RH()` membaca id halaman dari path, `RGO(id)` pindah halaman lewat History API lalu memicu event `hashchange` sintetis supaya semua listener lama tetap jalan, dan klik pada link `#id` otomatis diubah jadi navigasi path. Link lama berbentuk `/#id` (dan notifikasi lama) otomatis dialihkan ke `/id`. Di kode, baca id halaman dengan `RH()` dan pindah dengan `RGO('id')`, jangan `location.hash`.

## Struktur front-end (modul lazy-load)
`public/index.html` hanya berisi kerangka halaman (sekitar 20 KB). Kodenya dipecah menjadi skrip biasa di `public/js/` yang berbagi satu lingkup global, jadi tidak ada `import`/`export` dan tidak ada langkah build:

| File | Isi | Dimuat |
|---|---|---|
| `core.js` | helper, ikon/kategori (`IC`, `META`, `CAT`), login, beli role, router, beranda, drawer, pengumuman, notifikasi chat, loader | selalu (`defer`) |
| `ui.js` | tombol melayang, dropdown kustom, Coba lagi, banner gangguan, tombol Bagikan | selalu (`defer`) |
| `tools.js` | pembangun tampilan semua tool dan array `TOOLS_FULL` | saat tool dibuka |
| `pages.js` | Changelog, Beli Koin, Feedback, Stats, Profil | saat salah satunya dibuka |
| `chat.js` | halaman Global Chat | saat `#chat` dibuka |
| `dev.js` | panel Developer | saat `#owner` dibuka |

- `loadMod(nama)` di `core.js` memuat modul sekali saja dan dipakai `render()` dan `renderPage()`. Modul halaman mengisi `PAGES.<id>` (daftar id ke modul ada di `PAGE_MOD`). Bila unduhan gagal, halaman menampilkan tombol **Coba lagi**.
- Beranda memakai daftar ringkas `TOOL_IDX` (id dan nama) agar `tools.js` tidak perlu diunduh dulu. Setelah halaman selesai dimuat, browser mengunduh `tools.js`, `pages.js`, dan `chat.js` diam-diam saat menganggur (dilewati bila Data Saver atau koneksi 2G), sehingga ketukan berikutnya terasa instan. `dev.js` tidak diunduh lebih awal.
- Menambah modul baru: tambahkan berkas di `public/js/`, daftarkan di `MODS` (dan `PAGE_MOD` bila berupa halaman), lalu pastikan berkasnya mengisi `PAGES.<id>`.
- Nama `const`/`let` tingkat atas harus unik di semua file karena lingkupnya dipakai bersama.

## Halaman tambahan
**Riwayat hasil** (`#riwayat`, kode di `public/js/pages.js`, penangkap di `RH` pada `public/js/core.js`): foto dan video hasil tool dicatat otomatis di perangkat (IndexedDB `mt_riwayat`, maksimal 60 entri terbaru). Yang dicatat: tombol `data-unduh` bertipe foto/video dan hasil foto tool gambar (`.bax`/`.cmp`). Hasil berupa `data:`/`blob:` (maks. 8 MB) disimpan penuh sehingga tetap bisa diunduh setelah tutup tab; hasil berupa tautan luar hanya disimpan alamatnya (bisa kedaluwarsa, pratinjau diganti keterangan bila gagal dimuat). Beranda juga menampilkan bagian **Favorit** dan **Terakhir dipakai** (`mt_fav`, `mt_recent` di localStorage). Tombol bintang di daftar kategori tetap menyematkan tool.

Changelog, Feedback, Stats, dan Profil ada di `public/js/pages.js`. `CONTACT_WA` (di `public/js/core.js`) sudah diisi 6285726471452; dipakai untuk tombol Feedback dan Chat Developer. Entri changelog ada di array `CHANGELOG`. Stats dan Profil disimpan di browser tiap perangkat (localStorage).

## Sistem Developer
1. Isi `DEVELOPER_EMAILS` (email Google kamu, pisahkan koma bila lebih dari satu), pastikan Login Google dan Vercel Blob sudah aktif, lalu redeploy. `OWNER_EMAILS` lama tetap dibaca, jadi deploy yang sudah jalan tidak perlu diubah.
2. Masuk lewat Profil. Menu **Developer** muncul di menu samping.
3. Yang bisa dilakukan developer: melihat semua pengguna yang pernah login (jumlah masuk, terakhir aktif), mengirim peringatan (tampil sebagai popup sampai pengguna menekan "Saya mengerti"), memblokir atau membuka blokir, menghapus pengguna dari daftar, dan mengatur role pengguna. (Fitur tambah tool kustom dari panel sudah dihapus; tool baru ditambah lewat kode.)
4. Data developer disimpan di Upstash Redis (satu entri per pengguna/tool). Data lama di Vercel Blob diimpor otomatis sekali; `SESSION_SECRET` tetap dibutuhkan untuk impor itu dan untuk sesi, jadi jangan diganti. Pemblokiran hanya berlaku untuk pengguna yang login.

## Broadcast ke Saluran dan grup WhatsApp
Panel Developer, menu **Sistem**, tab **Broadcast**. Pesan (teks, gambar opsional) dikirim lewat bot Tamako MD ke Saluran dan/atau grup.

1. Pasang `tamako-internal-api.js` terbaru di bot (`src/lib/`), lalu restart bot. Tidak ada env baru: memakai `BOT_WEBHOOK_URL` dan `BOT_SECRET` yang sama dengan pengumuman tool baru (`BOT_SECRET` harus sama dengan `BOT_INTERNAL_API_KEY` di bot).
2. Buka tab Broadcast. Daftar grup dimuat dari bot. Centang **Saluran** dan/atau grup tujuan (bawaan: semua grup terpilih; ada pencarian, Pilih semua, dan Kosongkan). Grup yang masuk blacklist JPM (`jpmBlacklist` di bot) tampil redup dan selalu dilewati.
3. Atur jeda antar grup (3 sampai 30 detik; bot memaksa minimal 3 detik, bawaan mengikuti jeda JPM) supaya nomor bot aman dari dianggap spam. Ketuk **Kirim broadcast**, konfirmasi, lalu pantau progres. Tombol **Hentikan** menghentikan sisa kiriman; pesan yang sudah terkirim tidak bisa ditarik.
4. Pengiriman berjalan di bot (bukan di Vercel), jadi tidak kena batas waktu fungsi. Saluran dikirim lebih dulu, lalu grup satu per satu. Hanya satu broadcast yang boleh berjalan, dan tidak berjalan bersamaan dengan JPM/Auto JPM. Progres hilang bila bot restart.
5. Gambar disimpan sementara di Vercel Blob folder `bc/` (maks. sekitar 2,5 MB), diambil bot, dan dihapus otomatis oleh cron `api/cleanup.js` setelah 2 jam. Bot hanya mau mengambil gambar dari host Blob.
6. Setiap broadcast dan penghentiannya tercatat di tab Log. Batas: 5 broadcast per menit per akun developer.

Endpoint bot (semua butuh header `x-internal-key`): `GET /api/broadcast/groups`, `POST /api/broadcast/send`, `GET /api/broadcast/status?id=`, `POST /api/broadcast/stop`. Endpoint lama `/api/channel/broadcast` (notifikasi pembelian) dan `/api/channel/new-tool` tidak berubah.

## Koin
Pemakaian tool berbayar memakai **saldo koin** per akun (`rec.coin` di Upstash Redis). Setiap akun mendapat **jatah gratis**: awal 5 koin (env `COIN_FREE_START`). Selama masih ada sisa jatah tidak ada reset dan tidak ada tambahan (tidak menumpuk). Begitu jatah habis, hitung mundur 24 jam dimulai, lalu jatah diisi 3 koin (env `COIN_FREE_RESET`), dan seterusnya (field `fd` sisa jatah, `fr` waktu isi ulang). Jatah dipakai lebih dulu. Saldo `coin` dari pembelian **tidak reset dan tidak hangus**: dipakai setelah jatah gratis habis, lalu diisi lagi lewat **Beli Koin** (QRIS) atau kode redeem. Hanya tool di `CREDIT_TOOLS` (`api/_credits.js`: AM Generator dan AM Prem V2 masing-masing 1 koin pada verifikasi, Reaksi Channel V1/V2/V3 masing-masing 3 koin) atau tool yang diberi harga developer di panel Tools yang memotong koin; tool lain gratis. Koin dipotong atomik sebelum provider dipanggil dan dikembalikan otomatis bila provider gagal. Koin awal sekali pakai (env `COIN_START`) kini bawaan 0 karena sudah diganti jatah gratis; sisa "limit bonus" lama (`crBonus`) otomatis dihitung sebagai koin tambahan saat saldo pertama dibuat. Developer dan OWNER tidak memakai koin (tanpa batas, kotak saldo disembunyikan). Panel Developer, tab Pengguna: tombol **+ Koin**, **- Koin**, dan **Atur saldo** (tercatat di Log). Pemakaian koin wajib login.

## Role
Di panel Developer tab Pengguna, tiap pengguna punya pilihan role: **Member** (bawaan semua pengguna), **Premium**, dan **VIP**. Role tampil sebagai badge di Profil dan Global Chat. **Developer** otomatis untuk email di `DEVELOPER_EMAILS` dan tidak bisa diubah dari panel. **Masa aktif role:** saat memilih Premium atau VIP, developer juga memilih durasi (1 hari, 1 minggu, 2 minggu, 1 bulan, atau **Permanen**; bawaan 1 minggu). Waktu habis disimpan di `roleUntil` pada data pengguna. Begitu lewat, `roleOf()` otomatis menganggap pengguna Member (badge ikut kembali), tanpa cron. Role lama yang dibuat sebelum fitur ini tidak punya `roleUntil`, jadi tetap permanen. Memberi ulang role menghitung durasi dari sekarang (bukan menambah sisa). Pilih Member untuk mencabut role kapan saja. Masa aktif tampil di panel developer, Profil, dan halaman Profil. Role hanya berupa badge dan tidak mengubah saldo koin. Badge di pesan chat lama tidak ikut berubah, hanya pesan baru yang memakai role terbaru.

### Nonaktifkan tool sementara
Panel Developer tab **Tools** punya tombol **Nonaktifkan sementara** / **Aktifkan lagi** per tool (mis. saat provider AM Preset error). Tool yang nonaktif tampil dengan label NONAKTIF, halamannya menampilkan pesan gangguan, dan server menolak pemakaiannya (503) untuk semua pengguna kecuali developer, yang tetap bisa menguji. Daftar tersimpan di Upstash Redis (kunci `__off`). Menonaktifkan AM Premium mematikan langkah kirim dan verifikasi sekaligus.

### Paket koin
Di panel Developer tab **Harga** kamu mengatur paket yang dijual di halaman **Beli Koin**: jumlah koin dan harga (Rp), maksimal 20 paket, tersimpan di Upstash Redis (kunci `__plans` di data tool). Tanpa pengaturan, bawaannya mengikuti daftar harga Nexa React: 20 koin Rp2.000, 50 koin Rp5.000, 350 koin Rp10.000, 500 koin Rp20.000, 600 koin Rp35.000, 700 koin Rp36.000, 800 koin Rp37.000, 900 koin Rp38.000, 1.000 koin Rp39.000, 1.500 koin Rp42.000. Paket lama (role/hari/limit) di Redis otomatis diabaikan dan diganti paket bawaan ini sampai kamu menyimpan paket baru. Kartu dengan harga per koin terendah diberi label TERMURAH/KOIN. Tanpa Meldapay, tombol WhatsApp dipakai dan koin ditambahkan manual lewat **+ Koin**.

**Role.** Pembeli koin (Meldapay) otomatis menjadi **VIP**: koin masuk ke saldo dan role VIP aktif permanen (env `PAY_VIP_DAYS`, bawaan 0 = permanen; isi hari untuk VIP berbatas waktu yang diperpanjang tiap beli). **Premium tidak dijual**: diberikan developer lewat **kode redeem gratis** (tab Kode redeem, role Premium, koin bebas 0 sampai 100.000 per kode). Akun VIP yang memakai kode Premium tetap mendapat koinnya dan tidak diturunkan ke Premium; kode Premium tanpa koin ditolak untuk akun VIP.

## Kode redeem
Pengguna yang sudah login bisa menukar kode di halaman **Beli Koin** atau **Profil** (kotak "Punya kode redeem?") untuk menambah koin (dan, bila kodenya memuat role, badge Premium atau VIP). Developer membuat kode di panel Developer tab **Kode**: isi jumlah koin per kode (0 bila hanya role), role opsional (kosong = hanya koin), masa aktif role (hari, 0 = permanen), batas pemakaian per kode, jumlah kode (1-50 sekaligus), tanggal kedaluwarsa (opsional), catatan, dan kode kustom (opsional, hanya untuk 1 kode). Format otomatis `MT-XXXX-XXXX-XXXX`; huruf besar/kecil dan tanda hubung tidak berpengaruh saat menukar.

Aturan: satu pengguna hanya bisa memakai satu kode **satu kali**; kode berhenti bekerja bila kuota habis, kedaluwarsa, atau dihapus. Role yang sama diperpanjang dari sisa masa aktif (koin di kode tetap ditambahkan); Premium ke VIP dihitung dari sekarang; pengguna yang sedang VIP tidak bisa memakai kode Premium; role permanen menolak kode role yang sama; akun developer dan akun yang diblokir tidak bisa memakai kode. Percobaan dibatasi 10 kali per 10 menit per akun. Penghapusan kode tidak mencabut role yang sudah diaktifkan. Tombol **Pemakai** di tiap kode menunjukkan siapa saja yang sudah memakainya, dan semua pembuatan, penghapusan, dan penukaran tercatat di tab Log.

Data di Upstash Redis: `mt:redeem:codes` (hash kode), `mt:redeem:used` (hash jumlah pakai, diubah atomik lewat skrip Lua), `mt:redeem:by:KODE` (set pengguna yang sudah memakai). Maksimal 3000 kode tersimpan. Tidak ada env baru dan tidak ada fungsi Vercel baru (aksi `redeem` ada di `api/auth.js`, manajemen kode di `api/admin.js`).

### Umumkan kode redeem otomatis (WhatsApp)
Di panel Developer tab **Kode redeem** ada bagian **Umumkan otomatis (WhatsApp)**: centang **Saluran** dan/atau **Semua grup**, pilih gaya teks (Rapi, Ringkas, Singkat; semuanya netral tanpa kata promosi) atau tulis teks sendiri dengan penanda `{kode} {koin} {role} {durasi} {limit} {kuota} {kedaluwarsa} {catatan} {link}` (`{limit}` = `{koin}`), lalu **Buat kode**. Bot mengirim pengumuman lewat endpoint broadcast yang sudah ada (tanpa env baru; `SITE_URL` opsional untuk link di teks). Opsi **Sertakan gambar poster otomatis** (aktif secara bawaan) membuat poster 1080x1350 di browser dari kode yang baru jadi (kode, koin, role, masa aktif, kuota, kedaluwarsa), lalu mengirimnya bersama teks lewat aksi `codeannounce`; gambar disimpan sementara di Vercel Blob `bc/` (butuh Blob terhubung, sama seperti Broadcast). Hanya untuk 1 kode. Bila pengiriman gagal, kode tetap dibuat dan panel menampilkan alasannya. Teks ada di `api/_redeem_msg.js`; tombol **Lihat pratinjau** memakai aksi `codepreview`.

## Pengumuman dan Favorit
Developer bisa memasang pengumuman (maks. 300 karakter) di panel Developer tab Pengumuman. Tampil di beranda dan bisa ditutup per sesi. Pengguna bisa menandai tool favorit dengan ☆, tersimpan di perangkat masing-masing, dan tool favorit naik ke atas daftar.

## Global Chat
Halaman **Global Chat** ada di menu samping. Semua orang bisa membaca, kirim pesan wajib login Google. Nama dan foto Google tampil publik di chat. Ada balas, tag `@nama`, badge role (DEVELOPER, PREMIUM, VIP, MEMBER), jeda 2 detik per pengguna, pengguna yang diblokir tidak bisa kirim, dan developer bisa menghapus pesan. Pesan disimpan (200 terakhir) di Upstash Redis dan dimuat ulang tiap 5 detik.

### Foto dan sticker di chat
Tombol kamera mengirim foto (JPG, PNG, WebP). Foto dikecilkan di browser (maks. 1280 px, JPG) lalu disimpan di Vercel Blob folder `chat/`, jeda 8 detik per pengguna. Foto ikut terhapus dari Blob saat developer menghapus pesannya atau saat pesan lama terpotong dari 200 pesan terakhir. Alamat foto bersifat publik bagi yang punya link. Tombol senyum membuka 30 sticker bawaan (24 emoji dan 6 stiker teks). Untuk menambah sticker, ubah array `STK` di `public/index.html` dan angka `STICKERS` di `api/chat.js`.

## Login Google
1. Buka console.cloud.google.com, pilih atau buat project, lalu isi OAuth consent screen.
2. APIs & Services > Credentials > Create credentials > OAuth client ID > Web application.
3. Authorized JavaScript origins: isi alamat situs (contoh `https://nama-kamu.vercel.app`, plus domain sendiri bila ada). Redirect URI tidak perlu diisi.
4. Di Vercel > Settings > Environment Variables isi `GOOGLE_CLIENT_ID` (Client ID dari langkah 3) dan `SESSION_SECRET` (acak, minimal 32 karakter, mis. hasil `openssl rand -hex 32`), lalu redeploy.
5. Opsional: `ALLOWED_EMAILS` membatasi ke email tertentu.

Selama consent screen berstatus Testing, hanya akun yang didaftarkan sebagai test user yang bisa masuk. Ubah ke Production agar terbuka untuk umum.

## Wajib login + akun username/password + SMTP
Semua orang yang membuka situs harus masuk dulu. Layar login muncul di atas halaman, dan server juga menolak (401) pemakaian tool, unggah foto, dan Global Chat tanpa sesi login. Isi `REQUIRE_LOGIN=0` hanya bila situs ingin dibuka untuk tamu.

Cara masuk: **Google** atau **username + kata sandi**. Daftar akun baru memakai email, lalu kode 6 digit dikirim lewat SMTP dan harus dimasukkan sebelum akun dibuat. Ada juga **Lupa kata sandi** (kode reset lewat email).

### Pengaturan SMTP (Environment Variables Vercel)
`SMTP_HOST`, `SMTP_PORT` (465 SSL atau 587 STARTTLS), `SMTP_USER`, `SMTP_PASS`, opsional `SMTP_FROM`, `SMTP_SECURE`, `APP_NAME`. Untuk Gmail pakai App Password (bukan kata sandi biasa) dengan host `smtp.gmail.com`, port 465. Setelah mengisi, redeploy dan jalankan `npm install` (dependensi baru: `nodemailer`).

### Catatan keamanan
- Kata sandi disimpan sebagai hash scrypt + salt acak, bukan teks asli. Akun disimpan di Upstash Redis, seperti data developer.
- Kode berlaku 10 menit, maksimal 5 kali salah, kirim ulang minimal jeda 1 menit. Akun dikunci 10 menit setelah 8 kali salah kata sandi.
- Respons Lupa kata sandi sama untuk email terdaftar maupun tidak, agar email tidak bisa ditebak.
- Pengguna username/password muncul di panel Developer, bisa diblokir, diberi peringatan, dan diberi role seperti pengguna Google.
- Penyimpanan akun memakai file JSON tunggal. Untuk ribuan pengguna sebaiknya pindah ke database (Redis/Postgres).


## Beli role otomatis (Meldapay QRIS)
Halaman **Beli Koin** punya tombol *Bayar dengan QRIS*. Server membuat tagihan di Meldapay, pengguna scan QRIS, dan koin sesuai paket langsung masuk ke saldo. Tanpa `MELDAPAY_APIKEY`, tombol tidak muncul dan halaman memakai alur lama (chat developer, role diaktifkan manual).

1. Daftar di meldapay.com, buka menu **Profil**, salin **API Key** dan **Webhook Secret**.
2. Isi di Vercel: `MELDAPAY_APIKEY`, `MELDAPAY_WEBHOOK_SECRET`. Lalu redeploy.
3. Di Profil Meldapay, isi **Callback URL**: `https://DOMAINMU/api/pay?action=hook`. Callback opsional: tanpa itu koin tetap masuk lewat pengecekan status otomatis saat pengguna masih di halaman, atau saat ia membuka Beli Role lagi. Meldapay hanya punya satu Callback URL per akun; bila akun yang sama dipakai bot toko, biarkan Callback URL milik bot (callback untuk tagihan yang bukan milik Malik Tools diabaikan dengan aman).
4. Keamanan: isi callback tidak dipercaya. Setiap klaim "paid" dicek ulang ke API Meldapay dengan API key rahasia, dan nominalnya harus cocok dengan paket. Tanda tangan `X-Signature` (HMAC-SHA256) diverifikasi bila `MELDAPAY_WEBHOOK_SECRET` diisi.
5. Harga memakai paket di panel Developer (Harga paket, minimal Rp1.000 untuk dijual online). Biaya Meldapay ditambahkan di atas harga dan tampil di kartu QRIS. Membeli paket berkali-kali menumpuk koin; akun role OWNER ditolak sebelum bayar. Pesanan lama yang masih tertunda dari era role tetap diselesaikan sebagai role.
6a. **Diagnosa gateway (khusus developer):** login sebagai developer lalu buka `https://DOMAINMU/api/pay?action=diag` (opsional `&amount=5000`). Server membuat satu tagihan percobaan, langsung membatalkannya, dan menampilkan hasil: API key terisi atau tidak, balasan Meldapay (HTTP, error, nominal, biaya), dan kesimpulan penyebab bila gagal. API key tidak pernah ditampilkan.
6. Tiap pembayaran tercatat di tab Log (oleh `meldapay`). Bila ada yang dibayar tetapi gagal diterapkan, log menulis **DIBAYAR TAPI GAGAL DITERAPKAN** beserta ID tagihan, dan pengguna diminta menghubungi developer. Data tagihan ada di Redis `mt:pay:orders`.

## Notifikasi tool baru ke bot WhatsApp
Saat Developer menambah tool kustom, server mengirim pengumuman ke bot WhatsApp (POST `/api/channel/new-tool`, header `x-internal-key`). Isi di Vercel:
- `BOT_WEBHOOK_URL`: alamat publik API internal bot, contoh `https://bot.cloudstore.my.id`
- `BOT_SECRET`: sama dengan `BOT_INTERNAL_API_KEY` di `.env` bot
- `BOT_WEBHOOK_PATH` (opsional): bawaan `/api/channel/new-tool`

Hanya id, nama, deskripsi, kategori, dan tipe tool yang dikirim. Gagal kirim tidak membatalkan simpan tool; sistem mencoba ulang sekali. Bila tetap gagal, panel menampilkan alasannya, dan menonaktifkan lalu mengaktifkan kembali tool tersebut akan mengirim ulang pengumuman (hanya untuk tool yang belum pernah berhasil diumumkan).

## Upstash Redis dan pembersihan foto

1. Vercel → Storage/Marketplace → Upstash Redis → Create, lalu Connect ke project (otomatis mengisi `KV_REST_API_URL` dan `KV_REST_API_TOKEN`).
2. Isi `CRON_SECRET` (acak). Cron harian `/api/cleanup` (03.00 UTC) menghapus foto di `uploads/` yang lebih tua dari 2 jam dan tidak terhapus oleh tool.
3. Pembatas laju (login, tool, unggah, jeda chat) kini memakai Redis, jadi berlaku lintas instance. Tanpa Redis ia jatuh ke memori.
4. Redeploy. Saat pertama kali dibuka, data lama di Blob (state/akun/chat) diimpor otomatis tanpa menimpa data yang sudah ada di Redis. Blob tetap dipakai untuk foto.

## Jalur cadangan dan pesan error provider
- Balasan HTML dari provider (halaman Cloudflare "Just a moment...", 503, dll) tidak lagi tampil mentah. Pengguna melihat pesan singkat yang jelas.
- Kegagalan sementara provider (HTTP 5xx, koneksi putus) diulang otomatis untuk tool yang aman diulang (IQC Dark, Fake Call) lewat `retries` di `api/_config.js`. Tool yang berefek samping (kirim email, buat token) tidak diulang.
- Total waktu satu permintaan dijaga di bawah 57 detik (`maxDuration` `api/tool.js` di `vercel.json` = 60 detik).


## Dashboard real-time (v436+)

Halaman `/admin` (Dashboard) punya bagian **Real-time**: orang online sekarang (hitungan animasi, grafik 8 menit, rasio login vs tamu), daftar **Pengguna Online** (avatar, role, tool yang sedang dibuka, waktu denyut terakhir), tool paling ramai, dan aktivitas langsung. Data diambil tiap 8 detik dari `/api/admin?action=live&lite=1` (hanya developer). Polling berhenti saat tab disembunyikan, saat pindah menu atau mode **Riwayat**, dan otomatis setelah 15 menit tanpa aktivitas (tombol Lanjutkan) supaya kuota Upstash hemat.

Denyut `/api/presence` kini ikut mencatat id akun bila pengunjung sedang login (hash `mt:pres:sub`, kedaluwarsa 5 menit). Respons publik `/api/presence` tetap hanya angka dan nama tool; nama pengguna hanya muncul di panel developer. Tes: `tests/live.test.js`.

## Panel Developer: statistik, filter, limit, log, cadangan
- **Tata letak (v219):** menu jadi 4 grup: **Ringkasan** (4 kartu angka + statistik), **Pengguna** (Daftar, Kode redeem), **Toko** (Tools, Harga, Pengumuman), **Sistem** (Log, Cadangan). Daftar pengguna memakai kartu ringkas (nama, role, status, terakhir aktif, limit); ketuk kartu untuk membuka sheet berisi role, paket, limit, badge, peringatan, riwayat, dan zona berbahaya (blokir, hapus) di bagian bawah. Filter lengkap (Role, Status, Terakhir aktif) ada di tombol **Filter**; chip cepat untuk Segera habis, Baru habis, Diperingati, Diblokir. Hanya tampilan yang berubah, API dan data tidak.
- **Kartu ringkasan:** Pengguna, Aktif hari ini, Baru hari ini, Role habis ≤3 hari, Diperingati, Diblokir. Hari dihitung WIB. "Aktif" memakai `lastSeen`, yang kini diperbarui paling sering tiap 30 menit saat pengguna membuka situs (sebelumnya hanya saat login).
- **Tab Statistik (global):** pemakaian tool hari ini / 7 hari, berhasil vs gagal, pengguna aktif per hari, dan penanda **BERMASALAH** (hari ini gagal ≥3 kali dan ≥30%) atau **PERLU DICEK** (≥2 kali dan ≥15%) beserta pesan gagal terakhir. "Gagal" hanya gangguan provider (timeout, 5xx, koneksi); input salah tidak dihitung. Pemakaian developer tidak dihitung. Data di Redis (`mt:stat:*`), disimpan 40 hari.
- **Role habis:** di tab Pengguna ada chip **Habis ≤3 hari** dan **Baru habis** (14 hari terakhir), diurutkan dari yang paling mendesak. Kartu pengguna menampilkan sisa/lewat hari untuk menawarkan perpanjangan.
- **Filter pengguna:** cari, Role, Status (diblokir/diperingati/normal), Terakhir aktif (hari ini, 7, 30, >30 hari), dan Reset filter.
- **Limit:** tombol **+ Limit** (bonus 1-999, dipakai lebih dulu, tidak ikut reset 24 jam, dikembalikan bila provider gagal) dan **Reset limit** (pemakaian 24 jam jadi nol). Sisa limit tampil di kartu pengguna.
- **Log aktivitas:** tab Log dan tombol **Riwayat** per pengguna. Mencatat role (plus paket dan harga), limit, blokir, peringatan, hapus pengguna, harga/paket/tool nonaktif, pengumuman, serta mute dan hapus pesan chat. 1000 catatan terakhir (`mt:log`).
- **Moderasi Global Chat:** hapus pesan, sematkan (maks. 3), dan mute sementara ada di menu pesan di halaman Global Chat (bukan di panel Developer). Mute kini minta durasi (1-10080 menit) dan bisa dicabut dari menu yang sama.
- **Pengumuman:** kolom **Mulai tampil**, **Berakhir otomatis**, dan **Tampilkan ke** role tertentu (kosong = semua). Dicek di server saat halaman dimuat; developer tetap melihat semuanya di panel, lengkap dengan status.
- **Cadangan:** tab Cadangan mengunduh pengguna (CSV) dan cadangan lengkap (JSON: pengguna, paket, harga, tool nonaktif, pengumuman, log). Kata sandi akun dan foto tidak ikut. Belum ada fitur impor.

## NexaDev (Reaksi Channel WhatsApp)
Tool `rch` memakai NexaDev (`api/tool.js` fungsi `reactChannel`). Isi `NEXADEV_API_KEY` di Vercel (opsional `NEXADEV_BASE_URL`), lalu redeploy. Dibatasi 4 kali per 10 menit per IP supaya kuota provider tidak habis. Tool GenCipta lain tidak terpengaruh.

## Role Owner, centang verified, badge kustom
- **Owner** dipilih di panel Developer tab Pengguna (pilihan Role). Tanpa durasi (selalu permanen, pilihan durasi disembunyikan), **limit tak terbatas**, dan dapat **centang verified** biru seperti Developer. Owner bukan Developer: tidak bisa membuka panel Developer. Kode redeem tidak berlaku untuk Owner.
- **Badge kustom**: di tiap pengguna ada kotak Badge kustom (teks maks. 14 karakter, 9 pilihan warna). Tampil di samping badge role di Global Chat, Profil, dan menu samping; hapus lewat tombol Hapus badge. Berlaku juga di pesan lama dan langsung memuat ulang chat. Tercatat di tab Log.
- Istilah "kredit" di seluruh situs kini bernama **limit** (nama env `CREDIT_*` tidak berubah).

## Tag semua dan notifikasi Global Chat
- **@semua** (juga `@everyone` / `@all`): hanya Developer yang menandai semua orang (Owner tidak). Dari akun lain, tulisan itu hanya teks biasa. Saat mengetik `@` muncul saran `@semua`. Pesannya diberi tanda `all` di server, jadi tidak bisa dipalsukan dari browser.
- **Notifikasi** (lonceng di header Global Chat, bawaan aktif): saat ada pesan yang menyebut `@nama` kamu atau `@semua`, muncul popup di dalam situs; bila izin notifikasi browser diberikan dan tab ada di latar belakang, muncul notifikasi browser (ketuk untuk membuka Global Chat). Pengecekan memakai polling 45 detik yang sudah ada, jadi tidak menambah beban saat situs ditutup.
- Saat situs/tab benar-benar ditutup, notifikasi dikirim lewat **Web Push** (lihat bagian di bawah). Tanpa kunci VAPID, hanya polling di atas yang jalan.

## AM Premium: jalur cadangan GenCipta dan NexaDev
- Tool **AM Premium** (`am-send` dan `am-verif`) memakai dua provider yang saling menggantikan: **GenCipta** dan **NexaDev** (`GET /am/send/` dan `GET /am/verif/`, kunci dari `NEXADEV_API_KEY`).
- Bila provider yang sedang dipakai error (HTTP 5xx, `status:false`, diblokir Cloudflare, atau timeout), permintaan **otomatis diulang ke provider satunya** dalam satu klik pengguna. Limit pengguna hanya dipotong sekali, dan dikembalikan bila keduanya gagal.
- Jalur yang **terakhir berhasil** dipakai lebih dulu (disimpan di Redis, kunci `mt:prov:am`). Jadi GenCipta error -> pindah ke NexaDev, lalu NexaDev error -> balik ke GenCipta. Isi `AM_PROVIDER=gencipta` atau `nexadev` untuk mengunci urutan pertama (yang satunya tetap jadi cadangan).
- Cukup satu kunci pun jalan: tanpa `NEXADEV_API_KEY` hanya GenCipta dipakai, tanpa `GENCIPTA_API_KEY` hanya NexaDev. Jalur cadangan tidak bisa dipanggil langsung dari browser; harga dan limit tetap mengikuti tool aslinya.
- Penanda gangguan (`/api/status`) untuk tool ini baru menyala bila GenCipta dan NexaDev sama-sama mati.
- NexaDev memotong 5 kredit akunmu per panggilan; pantau saldonya di dashboard Nexa.



## Diblokir Cloudflare (api-cloud)
Tool api-cloud kini memakai User-Agent `MalikTools/1.0 (API client)` (bukan penyamaran Chrome, karena sidik jari koneksi Node tidak cocok dengan Chrome dan sering memicu tantangan Cloudflare). Bila provider meminta User-Agent tertentu agar dilewatkan, isi env `CLOUDAPI_UA`. Pesan blokir kini memuat Ray ID Cloudflare untuk dilaporkan ke pemilik API. Bila tetap diblokir, pemilik API perlu mengecualikan permintaan ber-header `x-api-key` (atau IP Vercel) dari tantangan di WAF/Bot Fight Mode mereka.

**Quoted Card IG Viral** (`GET /canvas/quotecard?text=&bold=&json=0&template=`, `bold` 0 atau 1, `template` 1 sampai 5, kosong = default) membalas gambar `image/jpeg` langsung. Backend selalu mengirim `json=0`, hasilnya dibaca sebagai biner di `api/tool.js`. Kunci memakai `CLOUDAPI_API_KEY` di environment Vercel (jangan ditaruh di kode). Path bisa diubah lewat `CLOUDAPI_PATH_QUOTECARD`.

**Reaksi Channel V2 dan V3** (api-cloud, plan Pro): V2 `GET /tools/rch?link=&emoji=` (maks. 6 emoji, dipisah koma), V3 `GET /tools/reactch-v4?url=&reaction=` (1 emoji). Keduanya lewat `reactChannelCloud()` di `api/tool.js`, memakai `CLOUDAPI_API_KEY`, dan limit harian yang sama dengan Reaksi Channel dan semua versi (termasuk Reaksi Channel versi 1) memakai 3 limit per kirim (id tool `rch2` dan `rch3` di `api/_credits.js`). Field `quota` (berisi apikey) dari balasan provider dibuang dan tidak dikirim ke browser.

## SEO dan CSS
- `public/style.css` berisi semua CSS (dulu 32 blok `<style>` di `index.html`), urutan asli dipertahankan karena urutan menentukan prioritas. Tiap bagian diberi penanda `/* ===== nama ===== */`. Ubah tampilan di file ini; naikkan angka `?v=` di `index.html` dan `SHELL` di `public/sw.js` agar cache pengguna ikut baru.
- Setiap tool punya halaman pencarian sendiri di `/tools/<id>` (judul, deskripsi, data terstruktur). Setelah menambah atau mengubah tool, jalankan `python3 scripts/build-seo.py` untuk membuat ulang halaman tool, `sitemap.xml`, dan `robots.txt`.
- Setelah deploy, daftarkan `https://www.maliktools.biz.id/sitemap.xml` di Google Search Console.

## Halaman informasi
`/tentang`, `/privasi`, `/syarat`, `/bantuan` dibuat oleh `scripts/build-seo.py` (isi teksnya ada di skrip itu). Tautannya ada di footer beranda, menu samping (Informasi), layar masuk, dan footer halaman tool. Untuk Login Google, isi alamat `/privasi` dan `/syarat` di OAuth consent screen. Baca ulang isinya dan sesuaikan bila ada data atau aturan yang berubah.

## Tool Maker di browser
Meme Maker, Pembuat Stiker WhatsApp, Watermark Foto, Avatar Bulat, dan Story Teks jalan penuh di canvas browser (tidak ada API, tidak ada limit, foto tidak diunggah). Semuanya ada di array `TOOLS_FULL` (`public/js/tools.js`) pada `public/index.html`, kategori `canvas` (Maker). Setelah menambah tool, jalankan `python3 scripts/build-seo.py`.


## Keamanan (v322+)
- **Akun**: satu entri per akun di Redis (`mt:acc:users`, `mt:acc:pending`, indeks email `mt:acc:email`). Pembuatan akun memakai `HSETNX`, perubahan memakai compare-and-set per entri, dan username yang sedang menunggu verifikasi dipesan atomik. Dua pendaftar bersamaan tidak bisa saling menimpa.
- **Batas percobaan** kode verifikasi (5), kode reset (5), dan kata sandi (8 per 10 menit per akun) dihitung dengan Redis `INCR` atomik (`api/_rate.js` → `hit()`), jadi permintaan paralel tidak bisa melewatinya. Bila Redis error, permintaan ditolak (gagal tertutup).
- **Anti-CSRF**: semua endpoint non-GET memanggil `guard()` (`api/_http.js`): header `Origin` harus sama dengan host situs. Tanpa Origin, `Sec-Fetch-Site: cross-site` ditolak. Origin tambahan (mis. domain admin lain) diisi di env `ALLOWED_ORIGINS` (dipisah koma).
- **IP klien** diambil dari `x-vercel-forwarded-for` / `x-real-ip` (diisi platform), bukan `x-forwarded-for` mentah.
- **XSS**: `esc()` di `public/js/core.js` kini juga meng-escape tanda kutip tunggal. CSP masih memakai `'unsafe-inline'` untuk script karena `index.html` memakai ratusan handler inline; menghapusnya butuh memindahkan semuanya ke file JS terpisah dengan event delegation (belum dikerjakan).

## Akun sendiri
Pengguna bisa **ganti email** (akun username/sandi, lewat kode ke email baru) dan **hapus akun** sendiri dari Profil. Hapus akun menghapus entri akun, data pengguna di Redis, dan foto profil; tercatat di log developer. Akun developer tidak bisa dihapus dari sini.

## Laporan pesan dan pemantauan error
- Pengguna bisa **Laporkan** pesan Global Chat (menu pesan). Laporan masuk antrean `mt:chat:reports` (30 hari). Developer membaca lewat `GET /api/admin?action=reports`, menutup lewat `POST action=dismissreport` (`id` atau `msg`).
- Error server (kegagalan provider, error API) disimpan 200 terakhir di `mt:errs`: `GET /api/admin?action=errors`, bersihkan dengan `POST action=clearerrors`. Isi env `ERROR_WEBHOOK_URL` (Discord/Slack) untuk pemberitahuan langsung; pesan yang sama hanya dikirim sekali per 10 menit.

## Tes, CI, dan build
- `npm test` menjalankan tes (`node:test`, tanpa dependensi, Redis palsu di memori) untuk alur akun, batas percobaan paralel, dan pengecekan Origin. `npm run check` memeriksa sintaks `api/*.js` dan skrip inline, memastikan `guard()` terpasang, dan versi `style.css` di `sw.js` cocok. CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan keduanya di tiap push.
- **CSS**: sumber ada di `src/style.css`; setelah mengubahnya jalankan `python3 scripts/minify-css.py` (hasil ke `public/style.css`), lalu naikkan angka `?v=` di `index.html` dan `sw.js`. Hal yang sama untuk `/js/core.js?v=` dan `/js/ui.js?v=` setiap file di `public/js/` berubah (`npm run check` memastikan angkanya sama di kedua tempat; modul lazy otomatis memakai angka dari `core.js`).
- Beranda punya daftar tool statis (`<main id="main">` berisi h1 dan tautan ke `/tools/*`) yang terbaca crawler dan diganti JS saat halaman dirender.


## Auto-nonaktif provider (opsional)
Isi env `AUTO_OFF=1` di Vercel. `api/status.js` (dipanggil klien tiap beberapa menit) menghitung cek gagal berturut-turut; setelah 3 kali, tool yang providernya mati dijeda otomatis (Redis `mt:autooff`, kedaluwarsa 10 menit) dan dibuka lagi saat pulih. Developer tetap bisa menguji. Tanpa env ini perilaku lama (hanya banner gangguan).

## Share Target dan Riwayat pembelian
`manifest.webmanifest` punya `share_target` (GET `/?url=&text=`); `index.html` mengarahkan link ke tool yang cocok dan mengisi kolom link. `GET /api/pay?action=history` memberi riwayat pembelian role pengguna (maks 10 terakhir) untuk halaman Beli Role.

## Halaman Info, Web Push, dan mode offline (v362)
Satu paket karena ketiganya menyentuh service worker (`public/sw.js`, cache `mt-v108`).

**Halaman Info** (`#info`, menu samping, modul `pages.js`): versi, mode buka (aplikasi/browser), status koneksi, jumlah berkas cache offline + tombol **Segarkan cache offline**, dan pengaturan **notifikasi push** (aktifkan/matikan, kirim tes), plus tautan Tentang, Privasi, Syarat, Bantuan, Changelog.

**Mode offline**
- `sw.js` me-precache shell (`/`, `/offline.html`, CSS, `core.js`, `ui.js`, gambar) dan modul lazy `tools.js`, `pages.js`, `chat.js` (modul `dev.js` sengaja tidak). Modul lazy dicoba satu per satu, jadi satu kegagalan tidak menggagalkan install.
- Pindah halaman: jaringan dulu (maks. 3 dtk), lalu cache. Beranda (termasuk `/?url=` dari Bagikan) jatuh ke shell `/`; halaman lain yang belum pernah dibuka jatuh ke `/offline.html`. Permintaan `/api/*` tidak pernah di-cache.
- Banner **Kamu sedang offline** (`ui.js`) muncul saat koneksi putus. `npm run check` memastikan versi modul di `sw.js` sama dengan `core.js`.
- Setiap `core.js`/`ui.js`/modul/CSS berubah: naikkan `?v=` di `index.html` **dan** `sw.js` (`CORE`/`LAZY`) lalu `V` (nama cache).

**Web Push** (tanpa paket `web-push`: VAPID ES256 + enkripsi `aes128gcm` RFC 8291 ditulis dengan `crypto` Node di `api/_webpush.js`, diuji dengan vektor RFC)
1. Jalankan `node scripts/vapid.js`, isi `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:`) di Vercel, lalu redeploy. Mengganti kunci mematikan semua langganan lama (pengguna aktifkan ulang).
2. Pengguna masuk, lalu aktifkan lewat lonceng Global Chat atau halaman Info. Perangkat mendaftar ke `POST /api/push` (`op: subscribe`); `GET /api/push` memberi kunci publik.
3. Setelah pesan chat tersimpan, `api/chat.js` memanggil `notifyChat()` (`api/_push.js`): `@semua` (hanya yang bertanda `all` dari server, jadi tidak bisa dipalsukan) ke semua langganan, `@namaDepan` ke pemilik nama itu, pengirim dilewati. Langganan yang dibalas 404/410 dibuang otomatis.
4. Redis: `mt:push:subs` (hash, id = sha256 endpoint) dan `mt:push:u:<uid>` (set, maks. **5 perangkat** per akun). Hapus akun ikut membuang langganannya.
- Keamanan: endpoint hanya diterima dari layanan push resmi (FCM, Mozilla, Apple, Windows) lewat HTTPS tanpa port (anti-SSRF); `subscribe` butuh login dan dibatasi 20 per 10 menit; tes kirim dijeda 15 dtk.
- Bila jendela situs sedang terlihat, push tidak ditampilkan (popup di dalam situs yang menangani, tanpa dobel). `pushsubscriptionchange` mendaftarkan ulang otomatis.
- iPhone: push hanya jalan setelah Malik Tools dipasang ke Layar Utama (iOS 16.4+).

## Search Anime
Tool `anime-search` (kategori Anime): `GET https://gateway.gencipta.com/api/anime/search?q=` (kunci GenCipta dari server). Balasan `{ status, data:{ success, query, total, results:[{ title, slug, link, poster, status, rating, genres[] }] }, creator }` dibaca `gcAnime()` di `api/tool.js` (hanya tautan https yang diteruskan, akhiran "Subtitle Indonesia" dibuang dari judul). Parameter dikirim sebagai `q` dan `query`; bila docs memakai nama lain, isi `GENCIPTA_PARAM_ANIME` di Vercel. Path bisa diganti lewat `GENCIPTA_PATH_ANIME_SEARCH`. Tampilan ada di `aniHtml/aniInit` pada `public/js/tools.js`.

Tool `anime-ongoing` dan `anime-completed` (kategori Anime): `GET https://gateway.gencipta.com/api/anime/ongoing?page=` dan `/api/anime/completed?page=` (kunci GenCipta dari server; input tool = nomor halaman). Balasan `{ status, data:{ success, page, hasNext, total, anime:[{ title, slug, current_episode, release_day, link, poster }] }, creator }` dibaca `gcAnimeOngoing()` di `api/tool.js` (daftar tamat dibaca toleran: `total_episode`/`episodes`, `rating`, `last_release_date` bila ada; hanya tautan https yang diteruskan). Path bisa diganti lewat `GENCIPTA_PATH_ANIME_ONGOING` dan `GENCIPTA_PATH_ANIME_COMPLETED`. Tampilan memakai kelas yang sama dengan Search Anime (`ongHtml/ongInit` di `public/js/tools.js`): filter judul, tab hari rilis (Ongoing) atau urut rating (Completed), dan tombol Muat lebih banyak.

Tool `anime-episode` (kategori Anime): `GET https://gateway.gencipta.com/api/anime/episode?slug=` (kunci GenCipta dari server; input tool = slug episode Otakudesu atau link episode https). Balasan `{ status, data:{ success, title, current_url, default_stream, navigation:{ previous, next, all_episodes }, total_mirrors, mirrors[], total_downloads, downloads[] }, creator }` dibaca `gcAnimeEpisode()` di `api/tool.js`; isi `mirrors` dan `downloads` dibaca toleran (nama server/kualitas/url, grup unduhan berisi tautan) karena bentuk pastinya belum dikonfirmasi, dan hanya tautan https yang diteruskan. Balasan tanpa judul, stream, server, dan unduhan dianggap kosong (404 dengan pesan yang menjelaskan cek slug). Nama parameter bawaan `slug`, bisa diganti lewat `GENCIPTA_PARAM_ANIME_EPISODE`; path lewat `GENCIPTA_PATH_ANIME_EPISODE`. Tampilan (`epHtml/epInit` di `public/js/tools.js`): server dan unduhan dibuka di tab baru, tidak di-iframe karena CSP `frame-src` sengaja dibatasi; tombol Sebelumnya/Berikutnya memuat episode lain lewat slug dari `navigation`.

Tool `anime-batch` (kategori Anime): `GET https://gateway.gencipta.com/api/anime/batch?slug=` (input = slug batch Otakudesu atau link batch https). Balasan `{ status, data:{ success, title, batch_url, total_downloads, downloads[] }, creator }` dibaca `gcAnimeBatch()` di `api/tool.js`, yang memakai ulang pembaca `gcAnimeEpisode()` untuk isi `downloads`. Tampilan memakai `epHtml/epInit` yang sama dengan Anime Episode (parameter id). Parameter bawaan `slug` (`GENCIPTA_PARAM_ANIME_BATCH`), path `GENCIPTA_PATH_ANIME_BATCH`.

Tool `mangaplus` (kategori Anime, api-cloud, kunci `CLOUDAPI_API_KEY` dari server): `GET https://api-cloud.my.id/komik/mangaplus?type=home&lang=ind&apikey=`. Balasan `{ status, result:{ daily_updates[], ranking[], latest_updates[] }, quota }` dibaca `acMangaPlus()` di `api/tool.js`: judul, nomor, dan nama yang berupa objek aneh dibaca toleran, judul kosong dilengkapi dari ranking (title_id sama), tautan Baca/Buka disusun ke `mangaplus.shueisha.co.jp/viewer/<chapter_id>` dan `/titles/<title_id>`; `apikey` dan `quota` dari balasan tidak diteruskan ke browser. Baru `type=home` yang dipakai; tipe lain di docs (Update 24 jam, Unggulan, Ranking, Daftar judul, Cari judul, Detail judul, Halaman chapter) belum dibuat karena nama parameter dan balasannya belum dikonfirmasi. Kode bahasa: `ind` terbukti dari contoh docs, sisanya (`eng`, `esp`, `fra`, `por`, `rus`, `tha`, `vie`, `deu`) perkiraan dan ada di `opts` field `lang` pada `api/_config.js`. Path bisa diganti lewat `CLOUDAPI_PATH_MANGAPLUS`.

## SVG ke XML Alight Motion
Tool `svg-ke-xml` jalan penuh di browser (tanpa API). Mesinnya `public/js/svgam.js` (dimuat lazy lewat `loadMod('svgam')`, juga bisa dipakai Node untuk uji). Format keluaran meniru contoh asli `tests/fixtures/malik-logo.xml`: `scene > embedScene > scene > shape/embedScene`, path hanya `M/L/Z` dengan titik awal diulang sebelum `Z`, angka sampai 4 desimal, warna `#AARRGGBB`, id berurutan mulai 100000000. Bentuk dengan banyak bidang dibungkus `embedScene` (path relatif ke pusat kanvas), bentuk tunggal memakai lokasi di pusat kotak pembatasnya.

- Didukung: path (semua perintah, arc), rect (rx/ry), circle, ellipse, polygon, polyline, `g`, `use`/`symbol`, transform, viewBox, fill (nama, hex, rgb, hsl, alpha), fill-opacity, opacity, fill-rule, CSS kelas/id sederhana, gradasi (diganti warna rata-rata).
- Tidak didukung (diberi peringatan): stroke, teks, gambar bitmap, pattern, clip-path/mask, filter.
- Bentuk berlubang: **Pecah per bidang** (bawaan, seperti contoh: dipotong vertikal jadi bidang tanpa lubang, tumpang tindih 1 px bila warna solid) atau **Jembatan** (satu layer, lubang disambung garis selebar nol).
- **Foto berwarna (v446+)**: tool yang sama menerima PNG, JPG, dan WebP lewat `SVGAM.fromImage` / `fromImageAsync`. Alurnya: penghalus bilateral, k-means di ruang Lab (histogram 6 bit, awal deterministik, piksel tepi diberi bobot lebih), pembuangan bercak kecil (konektivitas 8 arah, garis memanjang dipertahankan), lalu satu layer **bertumpuk** per warna (layer ke-i = warna ke-i dan semua warna yang lebih kecil, layer paling bawah menutup seluruh foto) sehingga tidak ada celah dan lubang jauh lebih sedikit. Kontur diambil dengan marching squares lalu dihaluskan dan disederhanakan (Douglas-Peucker). Opsi **Pertahankan garis tipis** menambah layer `Garis` dari deteksi lembah gelap sempit, karena garis 1 px hasil antialias mudah putus kalau hanya mengandalkan pengelompokan warna. Piksel transparan tidak ditutup layer apa pun. Pengaturan: jumlah warna (8 sampai 48) dan detail (Ringan 512 px, Sedang 768 px, Tinggi 1024 px sisi terpanjang). Uji: `tests/svgam.test.js` (bagian foto).
- **Rapikan vektor dobel (v494+, bawaan menyala, bisa dimatikan di Pengaturan lanjutan)**: `tidyLayers` di `public/js/svgam.js` berjalan setelah semua layer jadi, baik untuk SVG vektor maupun foto/render. Yang dibuang: (1) titik kembar, titik sejajar, dan ujung duri tanpa lebar pada cincin (mati bila penyederhanaan titik diset Mati), serta bidang kembar dalam satu layer; (2) layer opak yang bentuk dan warnanya persis sama (yang di bawah dibuang), sedangkan layer transparan kembar yang bersebelahan digabung dengan alfa gabungan `1-(1-a)(1-b)` supaya warnanya tetap sama; (3) bidang yang tertutup penuh oleh satu bidang opak di atasnya; (4) bidang opak yang seluruhnya ada di dalam bidang sewarna di bawahnya tanpa warna lain di antaranya. Pemeriksaan "tertutup penuh" (`ringWithin`) memastikan semua sudut bentuk ada di dalam atau di tepi bidang penutup, tidak ada tepi yang bersilangan, tidak ada lubang penutup yang jatuh di dalam bentuk, dan beberapa titik isi bentuk (`innerPoints`) benar-benar ada di dalam penutup, jadi bentuk yang berada di lubang bingkai, donat, atau garis tidak ikut terbuang walau sudutnya menempel di tepi lubang. Semua pemeriksaan konservatif (ragu = dipertahankan) dan dibatasi anggaran hitung, jadi file besar tidak membuat browser macet. Nama layer dinomori ulang berurutan, dan ringkasan yang dibuang muncul di Catatan. Karena layer tertutup ikut dibuang, mencentang-lepas layer di atas tidak akan memunculkan layer yang tadinya tertutup. Matikan lewat opsi `tidy: false` bila perlu. Uji: `tests/svgam.test.js` (bagian rapikan, termasuk 40 SVG acak yang dibandingkan piksel demi piksel).
- Uji: `npm test` (golden test mencocokkan penulis XML dengan `malik-logo.xml` byte demi byte, plus uji wilayah acak untuk bentuk berlubang).

## Unggah foto
File foto sampai 50 MB diterima. Karena batas body fungsi Vercel 4,5 MB, foto di atas 4 MB dikecilkan otomatis di browser (maks. 3000 px, JPG) sebelum diunggah.

## Struktur front-end (modul lazy-load)
`public/index.html` hanya berisi kerangka halaman (sekitar 20 KB). Kodenya dipecah menjadi skrip biasa di `public/js/` yang berbagi satu lingkup global, jadi tidak ada `import`/`export` dan tidak ada langkah build:

| File | Isi | Dimuat |
|---|---|---|
| `core.js` | helper, ikon/kategori (`IC`, `META`, `CAT`), login, beli role, router, beranda, drawer, pengumuman, notifikasi chat, loader | selalu (`defer`) |
| `ui.js` | tombol melayang, dropdown kustom, Coba lagi, banner gangguan, tombol Bagikan | selalu (`defer`) |
| `tools.js` | pembangun tampilan semua tool dan array `TOOLS_FULL` | saat tool dibuka |
| `pages.js` | Changelog, Beli Koin, Feedback, Stats, Profil | saat salah satunya dibuka |
| `chat.js` | halaman Global Chat | saat `#chat` dibuka |
| `dev.js` | panel Developer | saat `#owner` dibuka |

- `loadMod(nama)` di `core.js` memuat modul sekali saja dan dipakai `render()` dan `renderPage()`. Modul halaman mengisi `PAGES.<id>` (daftar id ke modul ada di `PAGE_MOD`). Bila unduhan gagal, halaman menampilkan tombol **Coba lagi**.
- Beranda memakai daftar ringkas `TOOL_IDX` (id dan nama) agar `tools.js` tidak perlu diunduh dulu. Setelah halaman selesai dimuat, browser mengunduh `tools.js`, `pages.js`, dan `chat.js` diam-diam saat menganggur (dilewati bila Data Saver atau koneksi 2G), sehingga ketukan berikutnya terasa instan. `dev.js` tidak diunduh lebih awal.
- Menambah modul baru: tambahkan berkas di `public/js/`, daftarkan di `MODS` (dan `PAGE_MOD` bila berupa halaman), lalu pastikan berkasnya mengisi `PAGES.<id>`.
- Nama `const`/`let` tingkat atas harus unik di semua file karena lingkupnya dipakai bersama.

## Halaman tambahan
**Riwayat hasil** (`#riwayat`, kode di `public/js/pages.js`, penangkap di `RH` pada `public/js/core.js`): foto dan video hasil tool dicatat otomatis di perangkat (IndexedDB `mt_riwayat`, maksimal 60 entri terbaru). Yang dicatat: tombol `data-unduh` bertipe foto/video dan hasil foto tool gambar (`.bax`/`.cmp`). Hasil berupa `data:`/`blob:` (maks. 8 MB) disimpan penuh sehingga tetap bisa diunduh setelah tutup tab; hasil berupa tautan luar hanya disimpan alamatnya (bisa kedaluwarsa, pratinjau diganti keterangan bila gagal dimuat). Beranda juga menampilkan bagian **Favorit** dan **Terakhir dipakai** (`mt_fav`, `mt_recent` di localStorage). Tombol bintang di daftar kategori tetap menyematkan tool.

Changelog, Feedback, Stats, dan Profil ada di `public/js/pages.js`. `CONTACT_WA` (di `public/js/core.js`) sudah diisi 6285726471452; dipakai untuk tombol Feedback dan Chat Developer. Entri changelog ada di array `CHANGELOG`. Stats dan Profil disimpan di browser tiap perangkat (localStorage).

## Sistem Developer
1. Isi `DEVELOPER_EMAILS` (email Google kamu, pisahkan koma bila lebih dari satu), pastikan Login Google dan Vercel Blob sudah aktif, lalu redeploy. `OWNER_EMAILS` lama tetap dibaca, jadi deploy yang sudah jalan tidak perlu diubah.
2. Masuk lewat Profil. Menu **Developer** muncul di menu samping.
3. Yang bisa dilakukan developer: melihat semua pengguna yang pernah login (jumlah masuk, terakhir aktif), mengirim peringatan (tampil sebagai popup sampai pengguna menekan "Saya mengerti"), memblokir atau membuka blokir, menghapus pengguna dari daftar, dan mengatur role pengguna. (Fitur tambah tool kustom dari panel sudah dihapus; tool baru ditambah lewat kode.)
4. Data developer disimpan di Upstash Redis (satu entri per pengguna/tool). Data lama di Vercel Blob diimpor otomatis sekali; `SESSION_SECRET` tetap dibutuhkan untuk impor itu dan untuk sesi, jadi jangan diganti. Pemblokiran hanya berlaku untuk pengguna yang login.

## Broadcast ke Saluran dan grup WhatsApp
Panel Developer, menu **Sistem**, tab **Broadcast**. Pesan (teks, gambar opsional) dikirim lewat bot Tamako MD ke Saluran dan/atau grup.

1. Pasang `tamako-internal-api.js` terbaru di bot (`src/lib/`), lalu restart bot. Tidak ada env baru: memakai `BOT_WEBHOOK_URL` dan `BOT_SECRET` yang sama dengan pengumuman tool baru (`BOT_SECRET` harus sama dengan `BOT_INTERNAL_API_KEY` di bot).
2. Buka tab Broadcast. Daftar grup dimuat dari bot. Centang **Saluran** dan/atau grup tujuan (bawaan: semua grup terpilih; ada pencarian, Pilih semua, dan Kosongkan). Grup yang masuk blacklist JPM (`jpmBlacklist` di bot) tampil redup dan selalu dilewati.
3. Atur jeda antar grup (3 sampai 30 detik; bot memaksa minimal 3 detik, bawaan mengikuti jeda JPM) supaya nomor bot aman dari dianggap spam. Ketuk **Kirim broadcast**, konfirmasi, lalu pantau progres. Tombol **Hentikan** menghentikan sisa kiriman; pesan yang sudah terkirim tidak bisa ditarik.
4. Pengiriman berjalan di bot (bukan di Vercel), jadi tidak kena batas waktu fungsi. Saluran dikirim lebih dulu, lalu grup satu per satu. Hanya satu broadcast yang boleh berjalan, dan tidak berjalan bersamaan dengan JPM/Auto JPM. Progres hilang bila bot restart.
5. Gambar disimpan sementara di Vercel Blob folder `bc/` (maks. sekitar 2,5 MB), diambil bot, dan dihapus otomatis oleh cron `api/cleanup.js` setelah 2 jam. Bot hanya mau mengambil gambar dari host Blob.
6. Setiap broadcast dan penghentiannya tercatat di tab Log. Batas: 5 broadcast per menit per akun developer.

Endpoint bot (semua butuh header `x-internal-key`): `GET /api/broadcast/groups`, `POST /api/broadcast/send`, `GET /api/broadcast/status?id=`, `POST /api/broadcast/stop`. Endpoint lama `/api/channel/broadcast` (notifikasi pembelian) dan `/api/channel/new-tool` tidak berubah.

## Koin
Pemakaian tool berbayar memakai **saldo koin** per akun (`rec.coin` di Upstash Redis). Setiap akun mendapat **jatah gratis**: awal 5 koin (env `COIN_FREE_START`). Selama masih ada sisa jatah tidak ada reset dan tidak ada tambahan (tidak menumpuk). Begitu jatah habis, hitung mundur 24 jam dimulai, lalu jatah diisi 3 koin (env `COIN_FREE_RESET`), dan seterusnya (field `fd` sisa jatah, `fr` waktu isi ulang). Jatah dipakai lebih dulu. Saldo `coin` dari pembelian **tidak reset dan tidak hangus**: dipakai setelah jatah gratis habis, lalu diisi lagi lewat **Beli Koin** (QRIS) atau kode redeem. Hanya tool di `CREDIT_TOOLS` (`api/_credits.js`: AM Generator dan AM Prem V2 masing-masing 1 koin pada verifikasi, Reaksi Channel V1/V2/V3 masing-masing 3 koin) atau tool yang diberi harga developer di panel Tools yang memotong koin; tool lain gratis. Koin dipotong atomik sebelum provider dipanggil dan dikembalikan otomatis bila provider gagal. Koin awal sekali pakai (env `COIN_START`) kini bawaan 0 karena sudah diganti jatah gratis; sisa "limit bonus" lama (`crBonus`) otomatis dihitung sebagai koin tambahan saat saldo pertama dibuat. Developer dan OWNER tidak memakai koin (tanpa batas, kotak saldo disembunyikan). Panel Developer, tab Pengguna: tombol **+ Koin**, **- Koin**, dan **Atur saldo** (tercatat di Log). Pemakaian koin wajib login.

## Role
Di panel Developer tab Pengguna, tiap pengguna punya pilihan role: **Member** (bawaan semua pengguna), **Premium**, dan **VIP**. Role tampil sebagai badge di Profil dan Global Chat. **Developer** otomatis untuk email di `DEVELOPER_EMAILS` dan tidak bisa diubah dari panel. **Masa aktif role:** saat memilih Premium atau VIP, developer juga memilih durasi (1 hari, 1 minggu, 2 minggu, 1 bulan, atau **Permanen**; bawaan 1 minggu). Waktu habis disimpan di `roleUntil` pada data pengguna. Begitu lewat, `roleOf()` otomatis menganggap pengguna Member (badge ikut kembali), tanpa cron. Role lama yang dibuat sebelum fitur ini tidak punya `roleUntil`, jadi tetap permanen. Memberi ulang role menghitung durasi dari sekarang (bukan menambah sisa). Pilih Member untuk mencabut role kapan saja. Masa aktif tampil di panel developer, Profil, dan halaman Profil. Role hanya berupa badge dan tidak mengubah saldo koin. Badge di pesan chat lama tidak ikut berubah, hanya pesan baru yang memakai role terbaru.

### Nonaktifkan tool sementara
Panel Developer tab **Tools** punya tombol **Nonaktifkan sementara** / **Aktifkan lagi** per tool (mis. saat provider AM Preset error). Tool yang nonaktif tampil dengan label NONAKTIF, halamannya menampilkan pesan gangguan, dan server menolak pemakaiannya (503) untuk semua pengguna kecuali developer, yang tetap bisa menguji. Daftar tersimpan di Upstash Redis (kunci `__off`). Menonaktifkan AM Premium mematikan langkah kirim dan verifikasi sekaligus.

### Paket koin
Di panel Developer tab **Harga** kamu mengatur paket yang dijual di halaman **Beli Koin**: jumlah koin dan harga (Rp), maksimal 20 paket, tersimpan di Upstash Redis (kunci `__plans` di data tool). Tanpa pengaturan, bawaannya mengikuti daftar harga Nexa React: 20 koin Rp2.000, 50 koin Rp5.000, 350 koin Rp10.000, 500 koin Rp20.000, 600 koin Rp35.000, 700 koin Rp36.000, 800 koin Rp37.000, 900 koin Rp38.000, 1.000 koin Rp39.000, 1.500 koin Rp42.000. Paket lama (role/hari/limit) di Redis otomatis diabaikan dan diganti paket bawaan ini sampai kamu menyimpan paket baru. Kartu dengan harga per koin terendah diberi label TERMURAH/KOIN. Tanpa Meldapay, tombol WhatsApp dipakai dan koin ditambahkan manual lewat **+ Koin**.

**Role.** Pembeli koin (Meldapay) otomatis menjadi **VIP**: koin masuk ke saldo dan role VIP aktif permanen (env `PAY_VIP_DAYS`, bawaan 0 = permanen; isi hari untuk VIP berbatas waktu yang diperpanjang tiap beli). **Premium tidak dijual**: diberikan developer lewat **kode redeem gratis** (tab Kode redeem, role Premium, koin bebas 0 sampai 100.000 per kode). Akun VIP yang memakai kode Premium tetap mendapat koinnya dan tidak diturunkan ke Premium; kode Premium tanpa koin ditolak untuk akun VIP.

## Kode redeem
Pengguna yang sudah login bisa menukar kode di halaman **Beli Koin** atau **Profil** (kotak "Punya kode redeem?") untuk menambah koin (dan, bila kodenya memuat role, badge Premium atau VIP). Developer membuat kode di panel Developer tab **Kode**: isi jumlah koin per kode (0 bila hanya role), role opsional (kosong = hanya koin), masa aktif role (hari, 0 = permanen), batas pemakaian per kode, jumlah kode (1-50 sekaligus), tanggal kedaluwarsa (opsional), catatan, dan kode kustom (opsional, hanya untuk 1 kode). Format otomatis `MT-XXXX-XXXX-XXXX`; huruf besar/kecil dan tanda hubung tidak berpengaruh saat menukar.

Aturan: satu pengguna hanya bisa memakai satu kode **satu kali**; kode berhenti bekerja bila kuota habis, kedaluwarsa, atau dihapus. Role yang sama diperpanjang dari sisa masa aktif (koin di kode tetap ditambahkan); Premium ke VIP dihitung dari sekarang; pengguna yang sedang VIP tidak bisa memakai kode Premium; role permanen menolak kode role yang sama; akun developer dan akun yang diblokir tidak bisa memakai kode. Percobaan dibatasi 10 kali per 10 menit per akun. Penghapusan kode tidak mencabut role yang sudah diaktifkan. Tombol **Pemakai** di tiap kode menunjukkan siapa saja yang sudah memakainya, dan semua pembuatan, penghapusan, dan penukaran tercatat di tab Log.

Data di Upstash Redis: `mt:redeem:codes` (hash kode), `mt:redeem:used` (hash jumlah pakai, diubah atomik lewat skrip Lua), `mt:redeem:by:KODE` (set pengguna yang sudah memakai). Maksimal 3000 kode tersimpan. Tidak ada env baru dan tidak ada fungsi Vercel baru (aksi `redeem` ada di `api/auth.js`, manajemen kode di `api/admin.js`).

### Umumkan kode redeem otomatis (WhatsApp)
Di panel Developer tab **Kode redeem** ada bagian **Umumkan otomatis (WhatsApp)**: centang **Saluran** dan/atau **Semua grup**, pilih gaya teks (Rapi, Ringkas, Singkat; semuanya netral tanpa kata promosi) atau tulis teks sendiri dengan penanda `{kode} {koin} {role} {durasi} {limit} {kuota} {kedaluwarsa} {catatan} {link}` (`{limit}` = `{koin}`), lalu **Buat kode**. Bot mengirim pengumuman lewat endpoint broadcast yang sudah ada (tanpa env baru; `SITE_URL` opsional untuk link di teks). Opsi **Sertakan gambar poster otomatis** (aktif secara bawaan) membuat poster 1080x1350 di browser dari kode yang baru jadi (kode, koin, role, masa aktif, kuota, kedaluwarsa), lalu mengirimnya bersama teks lewat aksi `codeannounce`; gambar disimpan sementara di Vercel Blob `bc/` (butuh Blob terhubung, sama seperti Broadcast). Hanya untuk 1 kode. Bila pengiriman gagal, kode tetap dibuat dan panel menampilkan alasannya. Teks ada di `api/_redeem_msg.js`; tombol **Lihat pratinjau** memakai aksi `codepreview`.

## Pengumuman dan Favorit
Developer bisa memasang pengumuman (maks. 300 karakter) di panel Developer tab Pengumuman. Tampil di beranda dan bisa ditutup per sesi. Pengguna bisa menandai tool favorit dengan ☆, tersimpan di perangkat masing-masing, dan tool favorit naik ke atas daftar.

## Global Chat
Halaman **Global Chat** ada di menu samping. Semua orang bisa membaca, kirim pesan wajib login Google. Nama dan foto Google tampil publik di chat. Ada balas, tag `@nama`, badge role (DEVELOPER, PREMIUM, VIP, MEMBER), jeda 2 detik per pengguna, pengguna yang diblokir tidak bisa kirim, dan developer bisa menghapus pesan. Pesan disimpan (200 terakhir) di Upstash Redis dan dimuat ulang tiap 5 detik.

### Foto dan sticker di chat
Tombol kamera mengirim foto (JPG, PNG, WebP). Foto dikecilkan di browser (maks. 1280 px, JPG) lalu disimpan di Vercel Blob folder `chat/`, jeda 8 detik per pengguna. Foto ikut terhapus dari Blob saat developer menghapus pesannya atau saat pesan lama terpotong dari 200 pesan terakhir. Alamat foto bersifat publik bagi yang punya link. Tombol senyum membuka 30 sticker bawaan (24 emoji dan 6 stiker teks). Untuk menambah sticker, ubah array `STK` di `public/index.html` dan angka `STICKERS` di `api/chat.js`.

## Login Google
1. Buka console.cloud.google.com, pilih atau buat project, lalu isi OAuth consent screen.
2. APIs & Services > Credentials > Create credentials > OAuth client ID > Web application.
3. Authorized JavaScript origins: isi alamat situs (contoh `https://nama-kamu.vercel.app`, plus domain sendiri bila ada). Redirect URI tidak perlu diisi.
4. Di Vercel > Settings > Environment Variables isi `GOOGLE_CLIENT_ID` (Client ID dari langkah 3) dan `SESSION_SECRET` (acak, minimal 32 karakter, mis. hasil `openssl rand -hex 32`), lalu redeploy.
5. Opsional: `ALLOWED_EMAILS` membatasi ke email tertentu.

Selama consent screen berstatus Testing, hanya akun yang didaftarkan sebagai test user yang bisa masuk. Ubah ke Production agar terbuka untuk umum.

## Wajib login + akun username/password + SMTP
Semua orang yang membuka situs harus masuk dulu. Layar login muncul di atas halaman, dan server juga menolak (401) pemakaian tool, unggah foto, dan Global Chat tanpa sesi login. Isi `REQUIRE_LOGIN=0` hanya bila situs ingin dibuka untuk tamu.

Cara masuk: **Google** atau **username + kata sandi**. Daftar akun baru memakai email, lalu kode 6 digit dikirim lewat SMTP dan harus dimasukkan sebelum akun dibuat. Ada juga **Lupa kata sandi** (kode reset lewat email).

### Pengaturan SMTP (Environment Variables Vercel)
`SMTP_HOST`, `SMTP_PORT` (465 SSL atau 587 STARTTLS), `SMTP_USER`, `SMTP_PASS`, opsional `SMTP_FROM`, `SMTP_SECURE`, `APP_NAME`. Untuk Gmail pakai App Password (bukan kata sandi biasa) dengan host `smtp.gmail.com`, port 465. Setelah mengisi, redeploy dan jalankan `npm install` (dependensi baru: `nodemailer`).

### Catatan keamanan
- Kata sandi disimpan sebagai hash scrypt + salt acak, bukan teks asli. Akun disimpan di Upstash Redis, seperti data developer.
- Kode berlaku 10 menit, maksimal 5 kali salah, kirim ulang minimal jeda 1 menit. Akun dikunci 10 menit setelah 8 kali salah kata sandi.
- Respons Lupa kata sandi sama untuk email terdaftar maupun tidak, agar email tidak bisa ditebak.
- Pengguna username/password muncul di panel Developer, bisa diblokir, diberi peringatan, dan diberi role seperti pengguna Google.
- Penyimpanan akun memakai file JSON tunggal. Untuk ribuan pengguna sebaiknya pindah ke database (Redis/Postgres).


## Beli role otomatis (Meldapay QRIS)
Halaman **Beli Koin** punya tombol *Bayar dengan QRIS*. Server membuat tagihan di Meldapay, pengguna scan QRIS, dan koin sesuai paket langsung masuk ke saldo. Tanpa `MELDAPAY_APIKEY`, tombol tidak muncul dan halaman memakai alur lama (chat developer, role diaktifkan manual).

1. Daftar di meldapay.com, buka menu **Profil**, salin **API Key** dan **Webhook Secret**.
2. Isi di Vercel: `MELDAPAY_APIKEY`, `MELDAPAY_WEBHOOK_SECRET`. Lalu redeploy.
3. Di Profil Meldapay, isi **Callback URL**: `https://DOMAINMU/api/pay?action=hook`. Callback opsional: tanpa itu koin tetap masuk lewat pengecekan status otomatis saat pengguna masih di halaman, atau saat ia membuka Beli Role lagi. Meldapay hanya punya satu Callback URL per akun; bila akun yang sama dipakai bot toko, biarkan Callback URL milik bot (callback untuk tagihan yang bukan milik Malik Tools diabaikan dengan aman).
4. Keamanan: isi callback tidak dipercaya. Setiap klaim "paid" dicek ulang ke API Meldapay dengan API key rahasia, dan nominalnya harus cocok dengan paket. Tanda tangan `X-Signature` (HMAC-SHA256) diverifikasi bila `MELDAPAY_WEBHOOK_SECRET` diisi.
5. Harga memakai paket di panel Developer (Harga paket, minimal Rp1.000 untuk dijual online). Biaya Meldapay ditambahkan di atas harga dan tampil di kartu QRIS. Membeli paket berkali-kali menumpuk koin; akun role OWNER ditolak sebelum bayar. Pesanan lama yang masih tertunda dari era role tetap diselesaikan sebagai role.
6a. **Diagnosa gateway (khusus developer):** login sebagai developer lalu buka `https://DOMAINMU/api/pay?action=diag` (opsional `&amount=5000`). Server membuat satu tagihan percobaan, langsung membatalkannya, dan menampilkan hasil: API key terisi atau tidak, balasan Meldapay (HTTP, error, nominal, biaya), dan kesimpulan penyebab bila gagal. API key tidak pernah ditampilkan.
6. Tiap pembayaran tercatat di tab Log (oleh `meldapay`). Bila ada yang dibayar tetapi gagal diterapkan, log menulis **DIBAYAR TAPI GAGAL DITERAPKAN** beserta ID tagihan, dan pengguna diminta menghubungi developer. Data tagihan ada di Redis `mt:pay:orders`.

## Notifikasi tool baru ke bot WhatsApp
Saat Developer menambah tool kustom, server mengirim pengumuman ke bot WhatsApp (POST `/api/channel/new-tool`, header `x-internal-key`). Isi di Vercel:
- `BOT_WEBHOOK_URL`: alamat publik API internal bot, contoh `https://bot.cloudstore.my.id`
- `BOT_SECRET`: sama dengan `BOT_INTERNAL_API_KEY` di `.env` bot
- `BOT_WEBHOOK_PATH` (opsional): bawaan `/api/channel/new-tool`

Hanya id, nama, deskripsi, kategori, dan tipe tool yang dikirim. Gagal kirim tidak membatalkan simpan tool; sistem mencoba ulang sekali. Bila tetap gagal, panel menampilkan alasannya, dan menonaktifkan lalu mengaktifkan kembali tool tersebut akan mengirim ulang pengumuman (hanya untuk tool yang belum pernah berhasil diumumkan).

## Upstash Redis dan pembersihan foto

1. Vercel → Storage/Marketplace → Upstash Redis → Create, lalu Connect ke project (otomatis mengisi `KV_REST_API_URL` dan `KV_REST_API_TOKEN`).
2. Isi `CRON_SECRET` (acak). Cron harian `/api/cleanup` (03.00 UTC) menghapus foto di `uploads/` yang lebih tua dari 2 jam dan tidak terhapus oleh tool.
3. Pembatas laju (login, tool, unggah, jeda chat) kini memakai Redis, jadi berlaku lintas instance. Tanpa Redis ia jatuh ke memori.
4. Redeploy. Saat pertama kali dibuka, data lama di Blob (state/akun/chat) diimpor otomatis tanpa menimpa data yang sudah ada di Redis. Blob tetap dipakai untuk foto.

## Jalur cadangan dan pesan error provider
- Balasan HTML dari provider (halaman Cloudflare "Just a moment...", 503, dll) tidak lagi tampil mentah. Pengguna melihat pesan singkat yang jelas.
- Kegagalan sementara provider (HTTP 5xx, koneksi putus) diulang otomatis untuk tool yang aman diulang (IQC Dark, Fake Call) lewat `retries` di `api/_config.js`. Tool yang berefek samping (kirim email, buat token) tidak diulang.
- Total waktu satu permintaan dijaga di bawah 57 detik (`maxDuration` `api/tool.js` di `vercel.json` = 60 detik).


## Dashboard real-time (v436+)

Halaman `/admin` (Dashboard) punya bagian **Real-time**: orang online sekarang (hitungan animasi, grafik 8 menit, rasio login vs tamu), daftar **Pengguna Online** (avatar, role, tool yang sedang dibuka, waktu denyut terakhir), tool paling ramai, dan aktivitas langsung. Data diambil tiap 8 detik dari `/api/admin?action=live&lite=1` (hanya developer). Polling berhenti saat tab disembunyikan, saat pindah menu atau mode **Riwayat**, dan otomatis setelah 15 menit tanpa aktivitas (tombol Lanjutkan) supaya kuota Upstash hemat.

Denyut `/api/presence` kini ikut mencatat id akun bila pengunjung sedang login (hash `mt:pres:sub`, kedaluwarsa 5 menit). Respons publik `/api/presence` tetap hanya angka dan nama tool; nama pengguna hanya muncul di panel developer. Tes: `tests/live.test.js`.

## Panel Developer: statistik, filter, limit, log, cadangan
- **Tata letak (v219):** menu jadi 4 grup: **Ringkasan** (4 kartu angka + statistik), **Pengguna** (Daftar, Kode redeem), **Toko** (Tools, Harga, Pengumuman), **Sistem** (Log, Cadangan). Daftar pengguna memakai kartu ringkas (nama, role, status, terakhir aktif, limit); ketuk kartu untuk membuka sheet berisi role, paket, limit, badge, peringatan, riwayat, dan zona berbahaya (blokir, hapus) di bagian bawah. Filter lengkap (Role, Status, Terakhir aktif) ada di tombol **Filter**; chip cepat untuk Segera habis, Baru habis, Diperingati, Diblokir. Hanya tampilan yang berubah, API dan data tidak.
- **Kartu ringkasan:** Pengguna, Aktif hari ini, Baru hari ini, Role habis ≤3 hari, Diperingati, Diblokir. Hari dihitung WIB. "Aktif" memakai `lastSeen`, yang kini diperbarui paling sering tiap 30 menit saat pengguna membuka situs (sebelumnya hanya saat login).
- **Tab Statistik (global):** pemakaian tool hari ini / 7 hari, berhasil vs gagal, pengguna aktif per hari, dan penanda **BERMASALAH** (hari ini gagal ≥3 kali dan ≥30%) atau **PERLU DICEK** (≥2 kali dan ≥15%) beserta pesan gagal terakhir. "Gagal" hanya gangguan provider (timeout, 5xx, koneksi); input salah tidak dihitung. Pemakaian developer tidak dihitung. Data di Redis (`mt:stat:*`), disimpan 40 hari.
- **Role habis:** di tab Pengguna ada chip **Habis ≤3 hari** dan **Baru habis** (14 hari terakhir), diurutkan dari yang paling mendesak. Kartu pengguna menampilkan sisa/lewat hari untuk menawarkan perpanjangan.
- **Filter pengguna:** cari, Role, Status (diblokir/diperingati/normal), Terakhir aktif (hari ini, 7, 30, >30 hari), dan Reset filter.
- **Limit:** tombol **+ Limit** (bonus 1-999, dipakai lebih dulu, tidak ikut reset 24 jam, dikembalikan bila provider gagal) dan **Reset limit** (pemakaian 24 jam jadi nol). Sisa limit tampil di kartu pengguna.
- **Log aktivitas:** tab Log dan tombol **Riwayat** per pengguna. Mencatat role (plus paket dan harga), limit, blokir, peringatan, hapus pengguna, harga/paket/tool nonaktif, pengumuman, serta mute dan hapus pesan chat. 1000 catatan terakhir (`mt:log`).
- **Moderasi Global Chat:** hapus pesan, sematkan (maks. 3), dan mute sementara ada di menu pesan di halaman Global Chat (bukan di panel Developer). Mute kini minta durasi (1-10080 menit) dan bisa dicabut dari menu yang sama.
- **Pengumuman:** kolom **Mulai tampil**, **Berakhir otomatis**, dan **Tampilkan ke** role tertentu (kosong = semua). Dicek di server saat halaman dimuat; developer tetap melihat semuanya di panel, lengkap dengan status.
- **Cadangan:** tab Cadangan mengunduh pengguna (CSV) dan cadangan lengkap (JSON: pengguna, paket, harga, tool nonaktif, pengumuman, log). Kata sandi akun dan foto tidak ikut. Belum ada fitur impor.

## NexaDev (Reaksi Channel WhatsApp)
Tool `rch` memakai NexaDev (`api/tool.js` fungsi `reactChannel`). Isi `NEXADEV_API_KEY` di Vercel (opsional `NEXADEV_BASE_URL`), lalu redeploy. Dibatasi 4 kali per 10 menit per IP supaya kuota provider tidak habis. Tool GenCipta lain tidak terpengaruh.

## Role Owner, centang verified, badge kustom
- **Owner** dipilih di panel Developer tab Pengguna (pilihan Role). Tanpa durasi (selalu permanen, pilihan durasi disembunyikan), **limit tak terbatas**, dan dapat **centang verified** biru seperti Developer. Owner bukan Developer: tidak bisa membuka panel Developer. Kode redeem tidak berlaku untuk Owner.
- **Badge kustom**: di tiap pengguna ada kotak Badge kustom (teks maks. 14 karakter, 9 pilihan warna). Tampil di samping badge role di Global Chat, Profil, dan menu samping; hapus lewat tombol Hapus badge. Berlaku juga di pesan lama dan langsung memuat ulang chat. Tercatat di tab Log.
- Istilah "kredit" di seluruh situs kini bernama **limit** (nama env `CREDIT_*` tidak berubah).

## Tag semua dan notifikasi Global Chat
- **@semua** (juga `@everyone` / `@all`): hanya Developer yang menandai semua orang (Owner tidak). Dari akun lain, tulisan itu hanya teks biasa. Saat mengetik `@` muncul saran `@semua`. Pesannya diberi tanda `all` di server, jadi tidak bisa dipalsukan dari browser.
- **Notifikasi** (lonceng di header Global Chat, bawaan aktif): saat ada pesan yang menyebut `@nama` kamu atau `@semua`, muncul popup di dalam situs; bila izin notifikasi browser diberikan dan tab ada di latar belakang, muncul notifikasi browser (ketuk untuk membuka Global Chat). Pengecekan memakai polling 45 detik yang sudah ada, jadi tidak menambah beban saat situs ditutup.
- Saat situs/tab benar-benar ditutup, notifikasi dikirim lewat **Web Push** (lihat bagian di bawah). Tanpa kunci VAPID, hanya polling di atas yang jalan.

## AM Premium: jalur cadangan GenCipta dan NexaDev
- Tool **AM Premium** (`am-send` dan `am-verif`) memakai dua provider yang saling menggantikan: **GenCipta** dan **NexaDev** (`GET /am/send/` dan `GET /am/verif/`, kunci dari `NEXADEV_API_KEY`).
- Bila provider yang sedang dipakai error (HTTP 5xx, `status:false`, diblokir Cloudflare, atau timeout), permintaan **otomatis diulang ke provider satunya** dalam satu klik pengguna. Limit pengguna hanya dipotong sekali, dan dikembalikan bila keduanya gagal.
- Jalur yang **terakhir berhasil** dipakai lebih dulu (disimpan di Redis, kunci `mt:prov:am`). Jadi GenCipta error -> pindah ke NexaDev, lalu NexaDev error -> balik ke GenCipta. Isi `AM_PROVIDER=gencipta` atau `nexadev` untuk mengunci urutan pertama (yang satunya tetap jadi cadangan).
- Cukup satu kunci pun jalan: tanpa `NEXADEV_API_KEY` hanya GenCipta dipakai, tanpa `GENCIPTA_API_KEY` hanya NexaDev. Jalur cadangan tidak bisa dipanggil langsung dari browser; harga dan limit tetap mengikuti tool aslinya.
- Penanda gangguan (`/api/status`) untuk tool ini baru menyala bila GenCipta dan NexaDev sama-sama mati.
- NexaDev memotong 5 kredit akunmu per panggilan; pantau saldonya di dashboard Nexa.



## Diblokir Cloudflare (api-cloud)
Tool api-cloud kini memakai User-Agent `MalikTools/1.0 (API client)` (bukan penyamaran Chrome, karena sidik jari koneksi Node tidak cocok dengan Chrome dan sering memicu tantangan Cloudflare). Bila provider meminta User-Agent tertentu agar dilewatkan, isi env `CLOUDAPI_UA`. Pesan blokir kini memuat Ray ID Cloudflare untuk dilaporkan ke pemilik API. Bila tetap diblokir, pemilik API perlu mengecualikan permintaan ber-header `x-api-key` (atau IP Vercel) dari tantangan di WAF/Bot Fight Mode mereka.

**Quoted Card IG Viral** (`GET /canvas/quotecard?text=&bold=&json=0&template=`, `bold` 0 atau 1, `template` 1 sampai 5, kosong = default) membalas gambar `image/jpeg` langsung. Backend selalu mengirim `json=0`, hasilnya dibaca sebagai biner di `api/tool.js`. Kunci memakai `CLOUDAPI_API_KEY` di environment Vercel (jangan ditaruh di kode). Path bisa diubah lewat `CLOUDAPI_PATH_QUOTECARD`.

**Reaksi Channel V2 dan V3** (api-cloud, plan Pro): V2 `GET /tools/rch?link=&emoji=` (maks. 6 emoji, dipisah koma), V3 `GET /tools/reactch-v4?url=&reaction=` (1 emoji). Keduanya lewat `reactChannelCloud()` di `api/tool.js`, memakai `CLOUDAPI_API_KEY`, dan limit harian yang sama dengan Reaksi Channel dan semua versi (termasuk Reaksi Channel versi 1) memakai 3 limit per kirim (id tool `rch2` dan `rch3` di `api/_credits.js`). Field `quota` (berisi apikey) dari balasan provider dibuang dan tidak dikirim ke browser.

## SEO dan CSS
- `public/style.css` berisi semua CSS (dulu 32 blok `<style>` di `index.html`), urutan asli dipertahankan karena urutan menentukan prioritas. Tiap bagian diberi penanda `/* ===== nama ===== */`. Ubah tampilan di file ini; naikkan angka `?v=` di `index.html` dan `SHELL` di `public/sw.js` agar cache pengguna ikut baru.
- Setiap tool punya halaman pencarian sendiri di `/tools/<id>` (judul, deskripsi, data terstruktur). Setelah menambah atau mengubah tool, jalankan `python3 scripts/build-seo.py` untuk membuat ulang halaman tool, `sitemap.xml`, dan `robots.txt`.
- Setelah deploy, daftarkan `https://www.maliktools.biz.id/sitemap.xml` di Google Search Console.

## Halaman informasi
`/tentang`, `/privasi`, `/syarat`, `/bantuan` dibuat oleh `scripts/build-seo.py` (isi teksnya ada di skrip itu). Tautannya ada di footer beranda, menu samping (Informasi), layar masuk, dan footer halaman tool. Untuk Login Google, isi alamat `/privasi` dan `/syarat` di OAuth consent screen. Baca ulang isinya dan sesuaikan bila ada data atau aturan yang berubah.

## Tool Maker di browser
Meme Maker, Pembuat Stiker WhatsApp, Watermark Foto, Avatar Bulat, dan Story Teks jalan penuh di canvas browser (tidak ada API, tidak ada limit, foto tidak diunggah). Semuanya ada di array `TOOLS_FULL` (`public/js/tools.js`) pada `public/index.html`, kategori `canvas` (Maker). Setelah menambah tool, jalankan `python3 scripts/build-seo.py`.


## Keamanan (v322+)
- **Akun**: satu entri per akun di Redis (`mt:acc:users`, `mt:acc:pending`, indeks email `mt:acc:email`). Pembuatan akun memakai `HSETNX`, perubahan memakai compare-and-set per entri, dan username yang sedang menunggu verifikasi dipesan atomik. Dua pendaftar bersamaan tidak bisa saling menimpa.
- **Batas percobaan** kode verifikasi (5), kode reset (5), dan kata sandi (8 per 10 menit per akun) dihitung dengan Redis `INCR` atomik (`api/_rate.js` → `hit()`), jadi permintaan paralel tidak bisa melewatinya. Bila Redis error, permintaan ditolak (gagal tertutup).
- **Anti-CSRF**: semua endpoint non-GET memanggil `guard()` (`api/_http.js`): header `Origin` harus sama dengan host situs. Tanpa Origin, `Sec-Fetch-Site: cross-site` ditolak. Origin tambahan (mis. domain admin lain) diisi di env `ALLOWED_ORIGINS` (dipisah koma).
- **IP klien** diambil dari `x-vercel-forwarded-for` / `x-real-ip` (diisi platform), bukan `x-forwarded-for` mentah.
- **XSS**: `esc()` di `public/js/core.js` kini juga meng-escape tanda kutip tunggal. CSP masih memakai `'unsafe-inline'` untuk script karena `index.html` memakai ratusan handler inline; menghapusnya butuh memindahkan semuanya ke file JS terpisah dengan event delegation (belum dikerjakan).

## Akun sendiri
Pengguna bisa **ganti email** (akun username/sandi, lewat kode ke email baru) dan **hapus akun** sendiri dari Profil. Hapus akun menghapus entri akun, data pengguna di Redis, dan foto profil; tercatat di log developer. Akun developer tidak bisa dihapus dari sini.

## Laporan pesan dan pemantauan error
- Pengguna bisa **Laporkan** pesan Global Chat (menu pesan). Laporan masuk antrean `mt:chat:reports` (30 hari). Developer membaca lewat `GET /api/admin?action=reports`, menutup lewat `POST action=dismissreport` (`id` atau `msg`).
- Error server (kegagalan provider, error API) disimpan 200 terakhir di `mt:errs`: `GET /api/admin?action=errors`, bersihkan dengan `POST action=clearerrors`. Isi env `ERROR_WEBHOOK_URL` (Discord/Slack) untuk pemberitahuan langsung; pesan yang sama hanya dikirim sekali per 10 menit.

## Tes, CI, dan build
- `npm test` menjalankan tes (`node:test`, tanpa dependensi, Redis palsu di memori) untuk alur akun, batas percobaan paralel, dan pengecekan Origin. `npm run check` memeriksa sintaks `api/*.js` dan skrip inline, memastikan `guard()` terpasang, dan versi `style.css` di `sw.js` cocok. CI GitHub Actions (`.github/workflows/ci.yml`) menjalankan keduanya di tiap push.
- **CSS**: sumber ada di `src/style.css`; setelah mengubahnya jalankan `python3 scripts/minify-css.py` (hasil ke `public/style.css`), lalu naikkan angka `?v=` di `index.html` dan `sw.js`. Hal yang sama untuk `/js/core.js?v=` dan `/js/ui.js?v=` setiap file di `public/js/` berubah (`npm run check` memastikan angkanya sama di kedua tempat; modul lazy otomatis memakai angka dari `core.js`).
- Beranda punya daftar tool statis (`<main id="main">` berisi h1 dan tautan ke `/tools/*`) yang terbaca crawler dan diganti JS saat halaman dirender.


## Auto-nonaktif provider (opsional)
Isi env `AUTO_OFF=1` di Vercel. `api/status.js` (dipanggil klien tiap beberapa menit) menghitung cek gagal berturut-turut; setelah 3 kali, tool yang providernya mati dijeda otomatis (Redis `mt:autooff`, kedaluwarsa 10 menit) dan dibuka lagi saat pulih. Developer tetap bisa menguji. Tanpa env ini perilaku lama (hanya banner gangguan).

## Share Target dan Riwayat pembelian
`manifest.webmanifest` punya `share_target` (GET `/?url=&text=`); `index.html` mengarahkan link ke tool yang cocok dan mengisi kolom link. `GET /api/pay?action=history` memberi riwayat pembelian role pengguna (maks 10 terakhir) untuk halaman Beli Role.

## Halaman Info, Web Push, dan mode offline (v362)
Satu paket karena ketiganya menyentuh service worker (`public/sw.js`, cache `mt-v108`).

**Halaman Info** (`#info`, menu samping, modul `pages.js`): versi, mode buka (aplikasi/browser), status koneksi, jumlah berkas cache offline + tombol **Segarkan cache offline**, dan pengaturan **notifikasi push** (aktifkan/matikan, kirim tes), plus tautan Tentang, Privasi, Syarat, Bantuan, Changelog.

**Mode offline**
- `sw.js` me-precache shell (`/`, `/offline.html`, CSS, `core.js`, `ui.js`, gambar) dan modul lazy `tools.js`, `pages.js`, `chat.js` (modul `dev.js` sengaja tidak). Modul lazy dicoba satu per satu, jadi satu kegagalan tidak menggagalkan install.
- Pindah halaman: jaringan dulu (maks. 3 dtk), lalu cache. Beranda (termasuk `/?url=` dari Bagikan) jatuh ke shell `/`; halaman lain yang belum pernah dibuka jatuh ke `/offline.html`. Permintaan `/api/*` tidak pernah di-cache.
- Banner **Kamu sedang offline** (`ui.js`) muncul saat koneksi putus. `npm run check` memastikan versi modul di `sw.js` sama dengan `core.js`.
- Setiap `core.js`/`ui.js`/modul/CSS berubah: naikkan `?v=` di `index.html` **dan** `sw.js` (`CORE`/`LAZY`) lalu `V` (nama cache).

**Web Push** (tanpa paket `web-push`: VAPID ES256 + enkripsi `aes128gcm` RFC 8291 ditulis dengan `crypto` Node di `api/_webpush.js`, diuji dengan vektor RFC)
1. Jalankan `node scripts/vapid.js`, isi `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (`mailto:`) di Vercel, lalu redeploy. Mengganti kunci mematikan semua langganan lama (pengguna aktifkan ulang).
2. Pengguna masuk, lalu aktifkan lewat lonceng Global Chat atau halaman Info. Perangkat mendaftar ke `POST /api/push` (`op: subscribe`); `GET /api/push` memberi kunci publik.
3. Setelah pesan chat tersimpan, `api/chat.js` memanggil `notifyChat()` (`api/_push.js`): `@semua` (hanya yang bertanda `all` dari server, jadi tidak bisa dipalsukan) ke semua langganan, `@namaDepan` ke pemilik nama itu, pengirim dilewati. Langganan yang dibalas 404/410 dibuang otomatis.
4. Redis: `mt:push:subs` (hash, id = sha256 endpoint) dan `mt:push:u:<uid>` (set, maks. **5 perangkat** per akun). Hapus akun ikut membuang langganannya.
- Keamanan: endpoint hanya diterima dari layanan push resmi (FCM, Mozilla, Apple, Windows) lewat HTTPS tanpa port (anti-SSRF); `subscribe` butuh login dan dibatasi 20 per 10 menit; tes kirim dijeda 15 dtk.
- Bila jendela situs sedang terlihat, push tidak ditampilkan (popup di dalam situs yang menangani, tanpa dobel). `pushsubscriptionchange` mendaftarkan ulang otomatis.
- iPhone: push hanya jalan setelah Malik Tools dipasang ke Layar Utama (iOS 16.4+).

## Search Anime
Tool `anime-search` (kategori Anime): `GET https://gateway.gencipta.com/api/anime/search?q=` (kunci GenCipta dari server). Balasan `{ status, data:{ success, query, total, results:[{ title, slug, link, poster, status, rating, genres[] }] }, creator }` dibaca `gcAnime()` di `api/tool.js` (hanya tautan https yang diteruskan, akhiran "Subtitle Indonesia" dibuang dari judul). Parameter dikirim sebagai `q` dan `query`; bila docs memakai nama lain, isi `GENCIPTA_PARAM_ANIME` di Vercel. Path bisa diganti lewat `GENCIPTA_PATH_ANIME_SEARCH`. Tampilan ada di `aniHtml/aniInit` pada `public/js/tools.js`.

## SVG ke XML (public/js/svgam.js)
Mode **Otomatis** (bawaan) mencoba konversi vektor dulu; bila `convert()` mengembalikan `unsupported` tidak kosong (teks, mask, filter, pola, gambar, clip-path rumit), tampilan memakai mode **Render** (render di kanvas lalu trace). Mode **Vektor** mendukung fill, gradasi (pita warna), **stroke** (lebar, cap, join, miterlimit, dash, dashoffset, opasitas, gradasi; dihitung di ruang lokal lalu ditransform) dan **clip-path** userSpaceOnUse (bentuk cekung dipecah jadi bidang cembung). Pemetaan `preserveAspectRatio` pada SVG utama, SVG bersarang, dan `symbol` mengikuti `none`/`meet`/`slice` serta posisi Min/Mid/Max; viewport SVG bersarang dan simbol juga memotong bentuk sesuai batasnya kecuali `overflow=visible`. Sebelum XML dibuat, model diperiksa agar ukuran, posisi teks, warna, dan seluruh koordinat layer valid (tidak ada nilai `NaN`/tak hingga); karakter kontrol yang dilarang XML 1.0 dibersihkan dari teks. Tes: `npm test` (uji SVG mencakup jarak geometri, viewport bersarang, serta titik acak).

## SS ke XML Alight Motion (`ss-ke-xml`)

Tool di browser (tidak ada API, tidak ada unggahan): screenshot PNG/JPG/WebP jadi preset XML Alight Motion berisi layer vektor berwarna **dan satu layer teks** (satu baris, warna dan posisi atas/tengah/bawah bisa dipilih; isinya bisa diganti di Alight Motion).

- Mesin: `SVGAM.fromImageAsync` dengan **mode `ui`** (`ui: true`, `uiTol`). Mode foto bawaan menghaluskan kontur dengan Gaussian dan menggabung warna gelap yang mirip, sehingga kartu persegi jadi miring, bar tipis jadi baji, dan kartu mode gelap lebur ke latar. Mode `ui`: seeding warna berdasarkan luas area, ambang gabung warna tetap 3, kontur tajam + `simplifyRing` (tanpa `refineRing` dan `tidyPhotoRing`), warna asli (tanpa dibulatkan ke hitam/putih). Mode foto tidak berubah.
- Layer teks: `model.text = { value, color, pos, on }`, ditulis oleh `textLayerXML()` di `public/js/svgam.js` (satu-satunya tempat yang perlu diubah kalau format tag `<text>` Alight Motion ternyata berbeda). Teks dipotong 120 karakter, satu baris, di-escape.
- Kualitas: Ringan (16 warna, sisi panjang maks 1600 px), Seimbang (32, 2400 px), Tajam (64, 3000 px), dan Maksimal (128 warna, 3200 px). Tajam kini menjadi pilihan awal. Mode Maksimal melewati penghalusan bilateral, menurunkan ambang penggabungan warna, mempertahankan komponen satu piksel, dan memakai toleransi kontur lebih rapat. Ini meningkatkan ketelitian detail kecil, tetapi membuat XML dan jumlah layer jauh lebih besar serta tidak menjamin identik dengan bitmap asli. Mode `ui` memakai `bersih:false` (tanpa `dropBlend`) dan lapisan garis tipis (`ink`) aktif di Seimbang/Tajam/Maksimal. Tes: `tests/sstoxml.test.js`.

### OCR di SS ke XML (v503+)
Kotak "Baca teks otomatis (OCR)" (bawaan nonaktif sejak v508): `ocrLines()` di `public/js/tools.js` memuat **tesseract.js 5.1.1** dari jsDelivr (bahasa `ind+eng`, data bahasa dari tessdata.projectnaptha.com; CSP di `vercel.json` sudah diberi `worker-src blob:`, `wasm-unsafe-eval`, dan `connect-src` untuk dua host itu). Gambar gelap dibalik dulu supaya terbaca. Hasil baris (`conf` >= 60) dikirim ke `SVGAM.ocrPrepare()`: tulisan ditimpa warna latar (jadi tidak ikut di-trace, hasil lebih kecil dan cepat), warna teks dihitung dari piksel terjauh dari latar. Tiap baris jadi layer `<text>` lewat `model.texts` dan `ocrTextXML()`. Daftar teks bisa diedit di halaman hasil. Kalau OCR gagal dimuat, hasil tetap dibuat tanpa OCR.
**Belum diverifikasi:** ukuran huruf di XML Alight Motion (`size` hanya dipakai pratinjau). Setelah ada contoh XML AM yang berisi layer teks dengan ukuran, tambahkan hanya di `ocrTextXML()`. Pemuatan tesseract.js di browser juga belum diuji di lingkungan pengembangan (tanpa internet).

## Versi cache otomatis (`npm run bump`)
Nomor `?v=` di `public/index.html` dan `public/sw.js` dihitung dari isi berkas, jadi tidak perlu dinaikkan manual. Setelah mengubah CSS atau JS jalankan `npm run bump`. `npm run check` (dan CI) gagal bila lupa. Versi bundle JS (`core`, `tools`, `pages`, `chat`, `dev`, `svgam`) berupa angka berurutan yang naik 1 tiap isinya berubah dan tampil di halaman Info; statusnya ada di `scripts/bump-state.json` (ikut di-commit). Urutan kerja CSS: ubah `src/style.css` atau `src/redesign.css`, `python3 scripts/build-redesign.py`, `npm run bump`.

## Cache hasil tool baca-saja
Tool dengan `cache: <detik>` di `api/_config.js` (Search Anime 5 menit, Anime Ongoing 10 menit, Anime Completed 15 menit) menyimpan hasil sukses di Upstash Redis (kunci `mt:tc:<tool>:<hash input>`) dan memori instance, sehingga permintaan yang sama tidak memanggil provider lagi. Gagal tidak pernah disimpan, tool berbayar (koin) tidak pernah di-cache, dan pemakaian dari cache tetap dihitung di statistik. Balasan membawa `cached: true`. Logika di `api/_tcache.js`.

## Halaman SEO per tool
`python3 scripts/build-seo.py` kini juga membuat bagian **Cara pakai** (dari nama isian dan tombol tiap tool) dan **Pertanyaan umum** (gratis atau memakai koin, dari `CREDIT_TOOLS` di `api/_credits.js`) beserta data terstruktur FAQPage yang sama persis dengan teks yang tampil. Tool yang masuk `CREDIT_TOOLS` otomatis dijelaskan memakai koin.

## Nonton anime langsung
Kartu di Search Anime, Anime Ongoing, Anime Completed, dan Favorit membuka layar **Tonton**: daftar episode dibaca server dari halaman anime Otakudesu (tool tersembunyi `anime-detail`, `parseAnimePage()` di `api/tool.js`), lalu episode diputar lewat tool `anime-episode` di iframe (atau `<video>` bila sumbernya mp4/webm). Server bisa diganti, ada "Mode kompatibel" (iframe tanpa sandbox), tombol sebelumnya/berikutnya, dan penanda episode yang sudah dibuka (localStorage). Klik dengan Ctrl/Cmd tetap membuka situs sumber.
- `vercel.json`: `frame-src` kini menyertakan `https:` agar server streaming pihak ketiga bisa tampil. Iframe memakai `sandbox` tanpa `allow-popups`/`allow-top-navigation`, jadi pop-up iklan dan pengalihan halaman diblokir.
- `anime-detail` hanya mau membaca `https://otakudesu.<tld>` (juga setelah redirect). Domain sumber lain ditambah lewat env `ANIME_HOSTS` (dipisah koma). Hasil di-cache 10 menit di memori.

## Halaman daftar tool (v535)
Beranda sekarang punya **chip filter kategori** (`#tfl`, menempel di bawah header; Semua, Favorit, lalu tiap kategori dengan jumlah tool). Filter disimpan di variabel `flt` (`public/js/core.js`, `render()` -> `draw()`) dan kembali ke Semua tiap beranda dibuka. Header kategori menampilkan ikon, nama (huruf biasa, tidak lagi kapital), deskripsi dari `CATS[].d`, dan jumlah tool. Daftar tool berupa baris datar (ikon, nama, deskripsi 2 baris, bintang favorit) di dalam kartu kategori. Saat mencari, blok antara kolom cari dan hasil disembunyikan (`main.srch`), halaman otomatis menggulir ke kolom cari, dan hasil memuat jumlah serta label kategori tiap tool. Gaya ada di akhir `src/redesign.css` (bagian v535); jalankan `python3 scripts/build-redesign.py` lalu `npm run bump`.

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
