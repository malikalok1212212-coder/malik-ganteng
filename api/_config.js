// Semua pengaturan provider ada di sini. Tambah tool baru = tambah satu entri di "tools".
// Provider: GenCipta (https://api.gencipta.com/id/docs). Kunci dikirim lewat header Authorization: Bearer, hanya dari server.
const GC_BASE = (process.env.GENCIPTA_BASE_URL || 'https://gateway.gencipta.com').replace(/\/$/, '');
const NX_BASE = (process.env.NEXADEV_BASE_URL || 'https://api.nexadev.my.id').replace(/\/$/, '');
// api-cloud.my.id (paket Pro). Kunci hanya dari env CLOUDAPI_API_KEY (server), nama parameter kunci bisa diubah lewat CLOUDAPI_KEY_PARAM.
const AC_BASE = (process.env.CLOUDAPI_BASE_URL || 'https://api-cloud.my.id').replace(/\/$/, '');
const AC_KEY_PARAM = process.env.CLOUDAPI_KEY_PARAM || 'apikey';
module.exports = {
  gcBase: GC_BASE,
  gcKey: process.env.GENCIPTA_API_KEY || '',
  nxBase: NX_BASE,
  acBase: AC_BASE,
  // Jalur cadangan dua arah GenCipta <-> NexaDev untuk tool dengan id yang sama. Sengaja BUKAN bagian dari "tools":
  // pengguna tidak bisa memanggilnya langsung (harga/limit tetap mengikuti id tool aslinya). Dipakai oleh api/tool.js dan api/status.js.
  // NexaDev: GET /am/send/?key=&email=  dan  GET /am/verif/?key=&email=&link=  (kunci dari env NEXADEV_API_KEY)
  alts: {
    'am-send': { nx: true, base: NX_BASE, type: 'email', path: process.env.NEXADEV_PATH_AM_SEND || '/am/send/', method: 'GET', param: 'email', keyParam: 'key', shape: 'nxamsend', timeout: 25000 },
    'am-verif': { nx: true, base: NX_BASE, type: 'email-link', path: process.env.NEXADEV_PATH_AM_VERIF || '/am/verif/', method: 'GET', param: 'email', linkParam: 'link', keyParam: 'key', shape: 'nxamverif', timeout: 32000 }
  },
  // AM Premium: setelah GenCipta dan NexaDev (alts di atas), urutan jalur cadangan api-cloud: V1 -> V5 -> V3. Bila satu jalur gagal, otomatis pindah ke berikutnya.
  // Jalur yang berhasil mengirim email di langkah 1 dipakai lebih dulu di langkah 2 (link verifikasi dikirim oleh jalur itu). Tidak ada di cfg.tools, jadi tidak bisa
  // dipanggil langsung oleh pengguna (koin tetap dipotong lewat id am-verif). Nama action tiap jalur bisa diubah lewat env bila docs api-cloud berubah.
  chains: {
    'am-send': [
      { ac: true, v: 'v1', base: AC_BASE, type: 'email', path: process.env.CLOUDAPI_PATH_AMPREM || '/premium/amprem', method: 'GET', param: 'email', keyParam: AC_KEY_PARAM, qs: { action: process.env.CLOUDAPI_AMPREM_ACTION_SEND || 'send' }, shape: 'acam', timeout: 40000 },
      { ac: true, v: 'v5', base: AC_BASE, type: 'email', path: process.env.CLOUDAPI_PATH_AMPREM5 || '/premium/amprem5', method: 'GET', param: 'email', keyParam: AC_KEY_PARAM, qs: { action: process.env.CLOUDAPI_AMPREM5_ACTION_SEND || 'send' }, shape: 'acam', timeout: 40000 },
      { ac: true, v: 'v3', base: AC_BASE, type: 'email', path: process.env.CLOUDAPI_PATH_AMPREM3 || '/premium/ampremv3', method: 'GET', param: 'email', keyParam: AC_KEY_PARAM, qs: { action: process.env.CLOUDAPI_AMPREM3_ACTION_SEND || 'send' }, shape: 'acam', timeout: 40000 }
    ],
    'am-verif': [
      { ac: true, v: 'v1', base: AC_BASE, type: 'email-link', path: process.env.CLOUDAPI_PATH_AMPREM || '/premium/amprem', method: 'GET', param: 'email', linkParam: 'link', keyParam: AC_KEY_PARAM, qs: { action: process.env.CLOUDAPI_AMPREM_ACTION_VERIF || 'verify' }, shape: 'acam', timeout: 55000 },
      { ac: true, v: 'v5', base: AC_BASE, type: 'email-link', path: process.env.CLOUDAPI_PATH_AMPREM5 || '/premium/amprem5', method: 'GET', param: 'email', linkParam: 'link', keyParam: AC_KEY_PARAM, qs: { action: process.env.CLOUDAPI_AMPREM5_ACTION_VERIF || 'verify' }, shape: 'acam', timeout: 55000 },
      { ac: true, v: 'v3', base: AC_BASE, type: 'email-link', path: process.env.CLOUDAPI_PATH_AMPREM3 || '/premium/ampremv3', method: 'GET', param: 'email', linkParam: 'link', keyParam: AC_KEY_PARAM, qs: { action: process.env.CLOUDAPI_AMPREM3_ACTION_VERIF || 'verify' }, shape: 'acam', timeout: 55000 }
    ]
  },
  tools: {
    // GET /api/spotify/search?q=&limit= -> { status, query, total, data:[{ id, title, artist, album, duration, cover_url, spotify_url, stream_url }] }
    // stream_url butuh API key di header, jadi tidak diberikan ke browser. Unduh/stream menyusul dari endpoint Spotify lain.
    'spotify-play': { gc: true, base: GC_BASE, type: 'text', path: process.env.GENCIPTA_PATH_SPOTIFY_SEARCH || '/api/spotify/search', method: 'GET', param: 'q', qs: { limit: '10' }, shape: 'gcspotify', timeout: 30000 },
    // Search Anime (GenCipta, kategori Anime): GET /api/anime/search?q= -> { status, data:{ success, query, total, results:[{ title, slug, link, poster, status, rating, genres[] }] }, creator }
    // Nama parameter bawaan q (juga dikirim sebagai query supaya aman); ubah lewat GENCIPTA_PARAM_ANIME bila docs memakai nama lain.
    'anime-search': { gc: true, cache: 300, base: GC_BASE, type: 'text', path: process.env.GENCIPTA_PATH_ANIME_SEARCH || '/api/anime/search', method: 'GET', param: process.env.GENCIPTA_PARAM_ANIME || 'q', paramAlt: 'query', shape: 'gcanime', timeout: 30000, pattern: /^[\s\S]{2,80}$/, patternMsg: 'Judul anime 2 sampai 80 karakter.' },
    // Anime Ongoing (GenCipta, kategori Anime): GET /api/anime/ongoing?page= -> { status, data:{ success, page, hasNext, total, anime:[{ title, slug, current_episode, release_day, link, poster }] }, creator }
    // Input tool = nomor halaman (1, 2, ...). Path bisa diganti lewat GENCIPTA_PATH_ANIME_ONGOING.
    'anime-ongoing': { gc: true, cache: 600, base: GC_BASE, type: 'text', path: process.env.GENCIPTA_PATH_ANIME_ONGOING || '/api/anime/ongoing', method: 'GET', param: 'page', shape: 'gcanimeongoing', timeout: 30000, pattern: /^\d{1,3}$/, patternMsg: 'Nomor halaman harus angka 1 sampai 999.' },
    // Anime Completed (GenCipta, kategori Anime): GET /api/anime/completed?page= -> daftar anime tamat (bentuk balasan seperti ongoing; pembaca toleran terhadap nama field)
    'anime-completed': { gc: true, cache: 900, base: GC_BASE, type: 'text', path: process.env.GENCIPTA_PATH_ANIME_COMPLETED || '/api/anime/completed', method: 'GET', param: 'page', shape: 'gcanimecompleted', timeout: 30000, pattern: /^\d{1,3}$/, patternMsg: 'Nomor halaman harus angka 1 sampai 999.' },
    // Anime Episode (GenCipta, kategori Anime): GET /api/anime/episode?slug= -> { status, data:{ success, title, current_url, default_stream, navigation:{ previous, next, all_episodes }, total_mirrors, mirrors[], total_downloads, downloads[] }, creator }
    // Input = slug episode Otakudesu atau link episode. Nama parameter bawaan slug; ubah lewat GENCIPTA_PARAM_ANIME_EPISODE bila docs memakai nama lain (mis. url).
    'anime-episode': { gc: true, base: GC_BASE, type: 'text', path: process.env.GENCIPTA_PATH_ANIME_EPISODE || '/api/anime/episode', method: 'GET', param: process.env.GENCIPTA_PARAM_ANIME_EPISODE || 'slug', shape: 'gcanimeepisode', timeout: 30000, pattern: /^(?:[a-z0-9][a-z0-9_-]{2,160}|https:\/\/\S{8,300})$/i, patternMsg: 'Isi slug episode (contoh: boruto-episode-1-sub-indo) atau link episode Otakudesu.' },
    // Anime Batch (GenCipta, kategori Anime): GET /api/anime/batch?slug= -> { status, data:{ success, title, batch_url, total_downloads, downloads[] }, creator }. Input = slug batch Otakudesu atau link batch.
    'anime-batch': { gc: true, base: GC_BASE, type: 'text', path: process.env.GENCIPTA_PATH_ANIME_BATCH || '/api/anime/batch', method: 'GET', param: process.env.GENCIPTA_PARAM_ANIME_BATCH || 'slug', shape: 'gcanimebatch', timeout: 30000, pattern: /^(?:[a-z0-9][a-z0-9_-]{2,160}|https:\/\/\S{8,300})$/i, patternMsg: 'Isi slug batch (contoh: boruto-batch-sub-indo) atau link batch Otakudesu.' },
    // api-cloud: GET /komik/mangaplus?type=home&lang=ind&apikey= -> { status, type, lang, result:{ daily_updates[{title_id,title,chapter_id,number,name}], ranking[{title_id,title,author,thumbnail}], latest_updates[] }, quota }. type lain (update 24 jam, unggulan, daftar judul, cari, detail, chapter) belum dipakai.
    // Kode bahasa: hanya ind yang sudah terbukti dari contoh docs; sisanya (eng, esp, fra, por, rus, tha, vie, deu) perkiraan dan perlu dicek bila provider menolak.
    'mangaplus': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_MANGAPLUS || '/komik/mangaplus', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'acmangaplus', timeout: 40000, qs: { type: 'home' },
      fields: [{ key: 'lang', label: 'Bahasa', kind: 'enum', opts: ['ind', 'eng', 'esp', 'fra', 'por', 'rus', 'tha', 'vie', 'deu'] }]
    },
    // Langkah 1: POST /api/am-generator/send-link  body JSON { email } -> { success, email, message }
    'am-send': { gc: true, base: GC_BASE, type: 'email', path: process.env.GENCIPTA_PATH_AM_SEND || '/api/am-generator/send-link', method: 'POST', body: { email: 'email' }, shape: 'gcamsend', timeout: 30000 },
    // Langkah 2: POST /api/am-generator/verify-link  body JSON { email, magicLink } -> { success, message, data:{ email, planName, membershipStatus, validUntil, ... } }
    'am-verif': { gc: true, base: GC_BASE, type: 'email-link', path: process.env.GENCIPTA_PATH_AM_VERIF || '/api/am-generator/verify-link', method: 'POST', body: { email: 'email', link: 'magicLink' }, shape: 'gcamverif', timeout: 45000 },
    // GET /api/downloader/tiktok?url=  -> { status, title, duration, data:[{type:watermark|nowatermark|nowatermark_hd,url}], music_info:{url}, author:{nickname} }
    'tiktok-dl': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_TIKTOK || '/api/downloader/tiktok', method: 'GET', param: 'url', shape: 'gctiktok', timeout: 40000, fallback: 'tiktok-dl2', host: /(^|\.)tiktok\.com$/i, hostMsg: 'Link harus dari TikTok (tiktok.com, vt.tiktok.com, atau vm.tiktok.com).' }
    ,
    // TikTok Downloader V2 (NexaDev, tanpa key): GET /api/snaptik/?url=  -> { status, title, thumbnail, download_links:[{type,url}] } (MP4, MP4 HD, MP3)
    'tiktok-dl2': { nx: true, noKey: true, base: NX_BASE, type: 'url', path: process.env.NEXADEV_PATH_TIKTOK2 || '/api/snaptik/', method: 'GET', param: 'url', shape: 'nxtiktok', timeout: 35000, fallback: 'tiktok-dl', host: /(^|\.)tiktok\.com$/i, hostMsg: 'Link harus dari TikTok (tiktok.com, vt.tiktok.com, atau vm.tiktok.com).' },
    // AM Preset (NexaDev, tanpa key): GET /api/ampreset?url=  -> { ok, author, video, total, types{xml,5mb}, presets:[{type,url,download,commenter,detail,source,byAuthor,pinned}], scanned } (memindai komentar, balasan, dan bio)
    'am-preset': { nx: true, noKey: true, base: NX_BASE, type: 'url', path: process.env.NEXADEV_PATH_AMPRESET || '/api/ampreset', method: 'GET', param: 'url', shape: 'nxampreset', timeout: 45000, host: /(^|\.)tiktok\.com$/i, hostMsg: 'Link harus dari TikTok (tiktok.com, vt.tiktok.com, atau vm.tiktok.com).' },
    // Foto ke XML Alight Motion (NexaDev AutoTrace, tanpa key): GET /api/autotrace/?url=  -> { status, download (XML), svg }
    'autotrace': { nx: true, noKey: true, base: NX_BASE, type: 'url', path: process.env.NEXADEV_PATH_AUTOTRACE || '/api/autotrace/', method: 'GET', param: 'url', shape: 'nxautotrace', timeout: 55000 },
    // Fake FF 4 nickname (NexaDev, tanpa key): GET /api/fakeff4/?nickname1=&nickname2=&nickname3=&nickname4=  -> gambar biner
    'fake-ff4': {
      nx: true, noKey: true, base: NX_BASE, type: 'multi', path: process.env.NEXADEV_PATH_FAKEFF4 || '/api/fakeff4/', method: 'GET', timeout: 45000,
      fields: [
        { key: 'nickname1', label: 'Nickname 1', req: true, kind: 'text', max: 30 },
        { key: 'nickname2', label: 'Nickname 2', req: true, kind: 'text', max: 30 },
        { key: 'nickname3', label: 'Nickname 3', req: true, kind: 'text', max: 30 },
        { key: 'nickname4', label: 'Nickname 4', req: true, kind: 'text', max: 30 }
      ]
    },
    // Fake FF 5 nickname (NexaDev, tanpa key): GET /api/fakeff5/?nickname1=&nickname2=&nickname3=&nickname4=&nickname5=  -> gambar biner
    'fake-ff5': {
      nx: true, noKey: true, base: NX_BASE, type: 'multi', path: process.env.NEXADEV_PATH_FAKEFF5 || '/api/fakeff5/', method: 'GET', timeout: 45000,
      fields: [
        { key: 'nickname1', label: 'Nickname 1', req: true, kind: 'text', max: 30 },
        { key: 'nickname2', label: 'Nickname 2', req: true, kind: 'text', max: 30 },
        { key: 'nickname3', label: 'Nickname 3', req: true, kind: 'text', max: 30 },
        { key: 'nickname4', label: 'Nickname 4', req: true, kind: 'text', max: 30 },
        { key: 'nickname5', label: 'Nickname 5', req: true, kind: 'text', max: 30 }
      ]
    },
    // Fake FF Duo (NexaDev, tanpa key): GET /fakeffduo?nickname1=&nickname2=  -> gambar biner
    'fake-ffduo': {
      nx: true, noKey: true, base: NX_BASE, type: 'multi', path: process.env.NEXADEV_PATH_FAKEFFDUO || '/fakeffduo', method: 'GET', timeout: 45000,
      fields: [
        { key: 'nickname1', label: 'Nickname 1', req: true, kind: 'text', max: 30 },
        { key: 'nickname2', label: 'Nickname 2', req: true, kind: 'text', max: 30 }
      ]
    },
    // Fake FF Old (NexaDev, tanpa key): GET /api/fakeffold?username=  -> gambar biner
    'fake-ffold': {
      nx: true, noKey: true, base: NX_BASE, type: 'multi', path: process.env.NEXADEV_PATH_FAKEFFOLD || '/api/fakeffold', method: 'GET', timeout: 45000,
      fields: [{ key: 'username', label: 'Username', req: true, kind: 'text', max: 30 }]
    },
    // Cari Komik (NexaDev, tanpa key, kategori Anime): GET /komik?q=  -> { success, source, query, total, results:[{title,link,slug,cover,type,latestChapter,rating}] }
    'komik-search': { nx: true, noKey: true, base: NX_BASE, type: 'text', path: process.env.NEXADEV_PATH_KOMIK || '/komik', method: 'GET', param: 'q', shape: 'nxkomik', timeout: 30000, pattern: /^[\s\S]{2,80}$/, patternMsg: 'Judul komik 2 sampai 80 karakter.' },
    // GET /api/downloader/instagram-v2?url=[&type=] (reels, video, foto, carousel, DP, stories, highlights). Balasan: { status, data:{ metadata, author, media:{ thumbnail, thumbnails[], videos[{url,type,resolution}] } } }, dibaca gcInstagram (cadangan: pembaca umum aio).
    'ig-dl': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_INSTAGRAM || '/api/downloader/instagram-v2', method: 'GET', param: 'url', shape: 'gcinstagram', timeout: 45000, host: /(^|\.)instagram\.com$/i, hostMsg: 'Link harus dari Instagram (instagram.com).' },
    // GET /api/downloader/mediafire?url= -> { status, data:{ fileName, fileSize, fileExtension, directDownloadUrl, mediafireUrl, requiresLogin, isPasswordProtected } }
    'mediafire-dl': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_MEDIAFIRE || '/api/downloader/mediafire', method: 'GET', param: 'url', shape: 'file', timeout: 45000, host: /(^|\.)mediafire\.com$/i, hostMsg: 'Link harus dari Mediafire (mediafire.com).' },
    // GET /api/downloader/dailymotion?url= -> { status, creator, data:{ title, thumbnail, duration(detik), qualities:[{ quality, url, type }] } }
    'dailymotion-dl': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_DAILYMOTION || '/api/downloader/dailymotion', method: 'GET', param: 'url', shape: 'gcdailymotion', timeout: 45000, host: /(^|\.)(dailymotion\.com|dai\.ly)$/i, hostMsg: 'Link harus dari Dailymotion (dailymotion.com atau dai.ly).' },
    // GET /api/downloader/soundcloud?url= -> { status, data:{ source_url, title, thumb, description, downloads:[{quality,link}] } }. Provider tidak selalu memberi file MP3 langsung.
    'soundcloud-dl': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_SOUNDCLOUD || '/api/downloader/soundcloud', method: 'GET', param: 'url', shape: 'gcsoundcloud', timeout: 45000, host: /(^|\.)(soundcloud\.com|snd\.sc)$/i, hostMsg: 'Link harus dari SoundCloud (soundcloud.com atau on.soundcloud.com).' },
    // GET /api/downloader/youtube?url=&raw=false -> { meta:{title,uploader,duration_string,...}, formats:{progressive[],video_only[],audio_only[]}, best:{...} }
    'youtube-dl': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_YOUTUBE || '/api/downloader/youtube', method: 'GET', param: 'url', qs: { raw: 'false' }, shape: 'gcyoutube', timeout: 50000, host: /(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/i, hostMsg: 'Link harus dari YouTube (youtube.com atau youtu.be).' }
    ,
    // GET /api/v2/maker/brat?text=&emojiStyle=&background=&color= -> gambar (PNG) langsung. Kunci tetap dari GENCIPTA_API_KEY (server), tidak pernah dikirim ke browser.
    'brat-v1': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_BRAT || '/api/v2/maker/brat', method: 'GET', qs: { emojiStyle: 'apple' }, shape: 'image', timeout: 30000,
      fields: [
        { key: 'text', label: 'Teks', req: true, max: 300 },
        { key: 'background', label: 'Warna latar', kind: 'color', max: 7 },
        { key: 'color', label: 'Warna teks', kind: 'color', max: 7 }
      ]
    }
    ,
    // GET /api/maker/bratvid?text=&background=&color= -> video (MP4) langsung, dikirim ke browser sebagai data URI (maksimal ±3,2 MB).
    'bratvid': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_BRATVID || '/api/maker/bratvid', method: 'GET', shape: 'video', timeout: 40000,
      fields: [
        { key: 'text', label: 'Teks', req: true, max: 300 },
        { key: 'background', label: 'Warna latar', kind: 'color', max: 7 },
        { key: 'color', label: 'Warna teks', kind: 'color', max: 7 }
      ]
    }
    ,
    // GET /api/maker/fake-ch-ios?avatar=&name=&followers=&time= -> gambar (mockup Info Saluran WhatsApp iOS) langsung.
    'fake-channel': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_FAKECH || '/api/maker/fake-ch-ios', method: 'GET', shape: 'image', timeout: 40000,
      fields: [
        { key: 'avatar', label: 'Foto profil', req: true, kind: 'url', max: 2000 },
        { key: 'name', label: 'Nama saluran', req: true, max: 60 },
        { key: 'followers', label: 'Pengikut', req: true, max: 20 },
        { key: 'time', label: 'Jam status bar', req: true, max: 8 }
      ]
    }
    ,
    // GET /api/maker/fake-call-ios?avatar=&name=&duration= -> gambar (mockup layar panggilan WhatsApp iOS) langsung.
    'fake-call': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_FAKECALL || '/api/maker/fake-call-ios', method: 'GET', shape: 'image', timeout: 40000,
      fields: [
        { key: 'avatar', label: 'Foto profil', req: true, kind: 'url', max: 2000 },
        { key: 'name', label: 'Nama kontak', req: true, max: 60 },
        { key: 'duration', label: 'Durasi panggilan', req: true, max: 10 }
      ]
    }
    ,
    // GET /api/maker/jarvis-meme?text= -> gambar meme Jarvis (teks otomatis dibungkus dan disesuaikan ukurannya) langsung.
    'jarvis-meme': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_JARVIS || '/api/maker/jarvis-meme', method: 'GET', shape: 'image', timeout: 30000,
      fields: [
        { key: 'text', label: 'Teks meme', req: true, max: 300 }
      ]
    }
    ,
    // GET /api/maker/igqc?text=&image=&time= -> gambar (mockup Instagram Quick Chat: pesan, gambar opsional, jam menu, bar reaksi emoji) langsung. Semua parameter opsional.
    'igqc': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_IGQC || '/api/maker/igqc', method: 'GET', shape: 'image', timeout: 40000,
      fields: [
        { key: 'text', label: 'Pesan', max: 300 },
        { key: 'image', label: 'Gambar', kind: 'url', max: 2000 },
        { key: 'time', label: 'Jam menu', max: 20 }
      ]
    }
    ,
    // GET /api/tools/image-to-prompt?url= -> { status, result: "teks prompt" }
    'image-to-prompt': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_IMG2PROMPT || '/api/tools/image-to-prompt', method: 'GET', param: 'url', shape: 'gcprompt', timeout: 50000 }
    ,
    // POST /api/tools/bypass-cf  body JSON { url, sitekey? } -> { status, token, mode_used, duration }. Token Turnstile sekali pakai, cepat kedaluwarsa. Tidak diulang otomatis.
    'bypass-cf': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_BYPASSCF || '/api/tools/bypass-cf', method: 'POST', shape: 'gcbypass', timeout: 50000,
      fields: [
        { key: 'url', label: 'Link situs target', req: true, kind: 'url', max: 2000 },
        { key: 'sitekey', label: 'Site key', max: 100 }
      ]
    }
    ,
    // POST /api/tools/amdata  body JSON { url } (link share Alight Motion) -> { status, provider, data:{ result, info:{ title, size, amVersionString, amPlatform, downloads, likes, shareDate:{_seconds}, requiredEffects[], projects[], largeThumbUrl }, download, freeUserMaxDownloadSize } }
    'am-data': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_AMDATA || '/api/tools/amdata', method: 'POST', body: { url: 'url' }, shape: 'gcamdata', timeout: 45000, host: /(^|\.)(alightcreative\.com|alightmotion\.com)$/i, hostMsg: 'Link harus berupa link share Alight Motion (alightcreative.com/am/share/...).' },
    // POST /api/v2/maker/carbon  body JSON { code } -> gambar (Carbon, kode dengan syntax highlight) langsung. Lambat (±10 detik).
    'carbon': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_CARBON || '/api/v2/maker/carbon', method: 'POST', shape: 'image', timeout: 50000, bigToBlob: true,
      fields: [
        { key: 'code', label: 'Kode', req: true, max: 5000 }
      ]
    }
    ,
    // POST /api/getcontact/verification/start  body JSON { phone: '+62...' } -> { status, data:{ flowId, phoneNumber, link (wa.me), code, expiresIn (detik) } }. Tidak memakai kuota API.
    // Pengguna harus mengirim pesan WhatsApp yang sudah disiapkan (link wa.me) sebelum langkah cek. Endpoint cek belum dipasang (dokumentasinya belum ada).
    'getcontact-start': { gc: true, base: GC_BASE, type: 'text', path: process.env.GENCIPTA_PATH_GC_START || '/api/getcontact/verification/start', method: 'POST', body: { phone: 'phone' }, phone: true, pattern: /^\+\d{8,15}$/, patternMsg: 'Nomor tidak valid. Contoh: +6281234567890 atau 081234567890.', shape: 'gcgcstart', timeout: 35000 }
    ,
    // GET /api/tools/toqr?... -> gambar QR Code PNG biner langsung (Content-Type image/png). Cepat. Nama parameter teks dikirim sebagai text, url, dan target sekaligus supaya cocok dengan dokumentasi gateway.
    'qr-code': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_TOQR || '/api/tools/toqr', method: 'GET', shape: 'image', timeout: 30000,
      fields: [
        { key: 'text', label: 'Target URL/Teks', req: true, max: 1000, as: ['text', 'url', 'target'] }
      ]
    }
    ,
    // GET /api/tools/ssweb?url=&viewport=&fullpage= -> gambar screenshot situs (PNG/JPG) biner langsung. viewport: pc | tablet | android. fullpage: true | false. Hasil besar (>3,2 MB) disimpan sementara di Blob uploads/.
    'ssweb': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_SSWEB || '/api/tools/ssweb', method: 'GET', shape: 'image', timeout: 52000, bigToBlob: true,
      fields: [
        { key: 'url', label: 'Link situs', req: true, kind: 'url', max: 2000 },
        { key: 'viewport', label: 'Viewport', kind: 'enum', opts: ['pc', 'tablet', 'android'] },
        { key: 'fullpage', label: 'Full page', kind: 'enum', opts: ['true', 'false'], as: ['fullpage', 'fullPage', 'full_page'] }
      ]
    }
    ,
    // GET /api/tools/tts-google?text=&language= -> audio MP3 biner langsung (Google TTS / Gemini). Cepat (<1 detik untuk teks pendek). language contoh: ja-JP.
    'tts-google': {
      gc: true, base: GC_BASE, type: 'multi', path: process.env.GENCIPTA_PATH_TTSGOOGLE || '/api/tools/tts-google', method: 'GET', shape: 'image', timeout: 40000,
      fields: [
        { key: 'text', label: 'Teks', req: true, max: 1000, as: ['text', 'input'] },
        { key: 'language', label: 'Bahasa', kind: 'enum', opts: ['ja-JP', 'id-ID', 'en-US', 'en-GB', 'ko-KR', 'zh-CN', 'ar-XA', 'hi-IN', 'es-ES', 'fr-FR', 'de-DE', 'pt-BR', 'ru-RU', 'th-TH', 'vi-VN', 'tr-TR'] }
      ]
    }
    ,
    // GET /api/tools/web/open-graph?url= -> { hybridGraph, openGraph, htmlInferred, requestInfo, ... } metadata situs. requestInfo tidak ditampilkan ke pengguna.
    'open-graph': { gc: true, base: GC_BASE, type: 'url', path: process.env.GENCIPTA_PATH_OPENGRAPH || '/api/tools/web/open-graph', method: 'GET', param: 'url', shape: 'gcopengraph', timeout: 40000 }
    ,
    // api-cloud: GET /canvas/iqcdark?text=&image=&time= (image dan time opsional) -> { status, creator, mime:'image/png', base64:'...' } (gambar kartu chat gelap). status:false -> { error }.
    'iqc-dark': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_IQCDARK || '/canvas/iqcdark', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 45000,
      fields: [
        { key: 'text', label: 'Pesan', req: true, max: 300 },
        { key: 'image', label: 'Gambar', kind: 'url', max: 2000 },
        { key: 'time', label: 'Jam', max: 20 }
      ]
    }
    ,
    // api-cloud: GET /maker/duarviral?url= (url = link gambar) -> { status, creator, result:'data:image/jpeg;base64,...', backgroundRemoved, quota:{...} }. Gambar orang/karakter ditempel ke latar ledakan.
    // result berupa data URI, dibaca bentuk 'cloudimg' di tool.js (juga menerima { mime, base64 }); quota tidak diteruskan ke browser. status:false -> { error }.
    // api-cloud: GET /maker/auvalys-poster?songs=&imageUrl=&output=image -> poster Auvalys dari foto dan daftar lagu. songs dipisah |, maksimal 5. imageUrl opsional.
    // output=image = gambar langsung (dibaca bentuk cloudimg). Kunci hanya dari env CLOUDAPI_API_KEY (server), tidak pernah dari klien.
    'auvalys-poster': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_AUVALYS || '/maker/auvalys-poster', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 50000, qs: { output: 'image' },
      fields: [
        { key: 'songs', label: 'Daftar lagu', req: true, max: 400 },
        { key: 'imageUrl', label: 'Foto', kind: 'url', max: 2000 }
      ],
      check: (m) => {
        const n = String(m.songs || '').split('|').map((x) => x.trim()).filter(Boolean).length;
        return n < 1 ? 'Isi minimal satu lagu.' : n > 5 ? 'Maksimal 5 lagu, pisahkan dengan tanda |.' : '';
      }
    },
    // api-cloud: GET /maker/auralys-v2?imageUrl=&spotify1=&spotify2=&spotify3=&spotify4=&version=&ratio=&apikey= (imageUrl dan spotify1 wajib; spotify2-4 opsional, tiap isian = link atau judul lagu;
    // version bawaan orbit, ratio bawaan 9:16) -> { status:true, creator, result:{ url } } (url gambar hasil). status:false -> { error }. result.url dibaca bentuk 'cloudimg' di api/tool.js.
    'auralys-v2': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_AURALYS2 || '/maker/auralys-v2', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 55000,
      fields: [
        { key: 'imageUrl', label: 'Foto', req: true, kind: 'url', max: 2000 },
        { key: 'spotify1', label: 'Lagu 1', req: true, max: 300 },
        { key: 'spotify2', label: 'Lagu 2', max: 300 },
        { key: 'spotify3', label: 'Lagu 3', max: 300 },
        { key: 'spotify4', label: 'Lagu 4', max: 300 },
        { key: 'version', label: 'Versi', max: 30 },
        { key: 'ratio', label: 'Rasio', max: 10 }
      ],
      check: (m) => (m.version && !/^[A-Za-z0-9_-]{1,30}$/.test(m.version)) ? 'Versi hanya boleh huruf, angka, - dan _.' : (m.ratio && !/^\d{1,2}:\d{1,2}$/.test(m.ratio)) ? 'Rasio harus berformat angka:angka, contoh 9:16.' : ''
    },
    // api-cloud: GET /maker/ketagihan?title=&description=&Format=&apikey= (meme thumbnail "ketagihan"; title wajib, description dan Format opsional, Format bawaan png). Contoh balasan sukses belum ada di docs:
    // dibaca toleran (gambar biner, { base64 }, { result: data URI / link / { url } }) lewat bentuk 'cloudimg' di api/tool.js. status:false -> { error }. Nama parameter Format memakai huruf F besar sesuai docs.
    'ketagihan': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_KETAGIHAN || '/maker/ketagihan', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 45000,
      fields: [
        { key: 'title', label: 'Judul', req: true, max: 120 },
        { key: 'description', label: 'Deskripsi', max: 200 },
        { key: 'Format', label: 'Format', max: 5 }
      ],
      check: (m) => (m.Format && !/^[A-Za-z]{3,4}$/.test(m.Format)) ? 'Format hanya huruf, contoh png atau jpg.' : ''
    },
    // api-cloud: GET /maker/peak?text=&channel=&views=&time=&apikey= (thumbnail YouTube gaya "Kok Bisa? - Seberapa Peak ...", hasil PNG 1080x1920; text wajib, channel/views/time opsional).
    // Balasan dibaca lewat bentuk 'cloudimg' di api/tool.js (gambar biner, data URI, atau link). Kunci hanya dari env CLOUDAPI_API_KEY (server), tidak pernah ditaruh di kode.
    'peak': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_PEAK || '/maker/peak', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 50000,
      fields: [
        { key: 'text', label: 'Teks', req: true, max: 120 },
        { key: 'channel', label: 'Channel', max: 40 },
        { key: 'views', label: 'Views', max: 20 },
        { key: 'time', label: 'Waktu', max: 20 }
      ]
    },
    // api-cloud: GET /maker/lirikcode?title=&audio=&duration=&start=&fade=&lyrics=&format=&apikey= (video lirik gaya ngetik kode + audio). title/audio opsional tapi salah satunya harus ada;
    // duration 5-60 detik (bawaan 30), start = detik awal klip (kosong = otomatis), fade = geser lirik (detik, boleh negatif), lyrics = LRC [mm:ss.xx]. format dikunci mp4 (video langsung, dibaca sebagai biner; json base64 tidak dipakai).
    // Hasil besar disimpan sementara di Blob lewat bigToBlob. Render bisa lama, timeout 56 dtk (batas fungsi 60 dtk).
    'lirik-code': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_LIRIKCODE || '/maker/lirikcode', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 56000, qs: { format: 'mp4' },
      fields: [
        { key: 'title', label: 'Judul lagu', max: 150 },
        { key: 'audio', label: 'Link audio', kind: 'url', max: 2000 },
        { key: 'duration', label: 'Durasi', max: 3 },
        { key: 'start', label: 'Mulai dari', max: 8 },
        { key: 'fade', label: 'Geser lirik', max: 8 },
        { key: 'lyrics', label: 'Lirik LRC', max: 6000 }
      ],
      check: (m) => (!m.title && !m.audio) ? 'Isi Judul lagu atau Link audio.' : (m.duration && !(/^\d{1,2}$/.test(m.duration) && +m.duration >= 5 && +m.duration <= 60)) ? 'Durasi harus angka 5 sampai 60 detik.' : (m.start && !/^\d{1,5}(\.\d{1,2})?$/.test(m.start)) ? 'Mulai dari harus angka detik, contoh 12 atau 12.5.' : (m.fade && !/^-?\d{1,3}(\.\d{1,2})?$/.test(m.fade)) ? 'Geser lirik harus angka, contoh -1.5 atau 2.' : ''
    },
    // api-cloud (kategori Stalker): GET /stalk/tiktok?username=%40nama&apikey= -> { status, creator, result:{ id, username, nickname, avatar, avatarLarger, bio, bioLink, verified, isPrivate, isLive, createdAt,
    // stats:{ followers, following, likes, videos, friends }, settings:{ download, duet, stitch }, latestVideo:{ title, createTime, duration, plays, likes, comments, shares, url }, profileUrl }, quota }.
    // Username dikirim dengan awalan @ (sesuai docs, %40). quota (termasuk apikey) tidak diteruskan ke browser. Dibaca lewat shape 'actiktokstalk' di api/tool.js.
    'tiktok-stalker': { ac: true, cache: 120, base: AC_BASE, type: 'text', path: process.env.CLOUDAPI_PATH_STALKTIKTOK || '/stalk/tiktok', method: 'GET', param: 'username', keyParam: AC_KEY_PARAM, stripAt: true, atUser: true, shape: 'actiktokstalk', timeout: 30000, pattern: /^@[A-Za-z0-9._]{2,24}$/, patternMsg: 'Username TikTok hanya huruf, angka, titik, dan garis bawah (2 sampai 24 karakter), contoh malikamprembio.' },
    // api-cloud (kategori Stalker): GET /stalk/freefire?uid=&apikey= -> { status, creator, result:{ uid, nickname, region, level, rank, rankingPoints, csRank, liked, primeLevel, guild:{ guildName, guildLevel, memberNum, capacity },
    // social:{ signature }, credit:{ creditScore }, ban:{ isBanned, status }, pet:{ name, speciesName, level, skinName, skillName }, character:{ name, icon }, avatarUrl, createdAt, lastLoginAt }, quota }.
    // uid hanya angka. quota (termasuk apikey) tidak diteruskan ke browser. Dibaca lewat shape 'acffstalk' di api/tool.js.
    'ff-stalker': { ac: true, cache: 120, base: AC_BASE, type: 'text', path: process.env.CLOUDAPI_PATH_STALKFF || '/stalk/freefire', method: 'GET', param: 'uid', keyParam: AC_KEY_PARAM, shape: 'acffstalk', timeout: 30000, pattern: /^\d{5,14}$/, patternMsg: 'UID Free Fire hanya angka (5 sampai 14 digit), contoh 12345678.' },
    // api-cloud (kategori Stalker): GET /stalk/instagram?username=%40nama&apikey= -> { status, creator, result:{ profile:{ id, username, fullName, bio, avatar, verified, isPrivate, followers, following, posts, externalUrl },
    // storyCount, stories[] }, quota }. Username dikirim dengan awalan @. quota (apikey) tidak diteruskan ke browser. Dibaca lewat shape 'acigstalk' di api/tool.js.
    'ig-stalker': { ac: true, cache: 120, base: AC_BASE, type: 'text', path: process.env.CLOUDAPI_PATH_STALKIG || '/stalk/instagram', method: 'GET', param: 'username', keyParam: AC_KEY_PARAM, stripAt: true, atUser: true, shape: 'acigstalk', timeout: 35000, pattern: /^@[A-Za-z0-9._]{1,30}$/, patternMsg: 'Username Instagram hanya huruf, angka, titik, dan garis bawah (maksimal 30 karakter), contoh kucing_hytam22.' },
    // api-cloud (kategori Stalker): GET /stalk/mlstalk?id=&server=&apikey= -> { status, result:{ userId, zoneId, nickname, region, caption } } (tanpa quota di contoh docs).
    // id = User ID, server = Zone ID, keduanya angka. caption (teks siap kirim bot WA) dibuang. Tanpa cache: kunci cache hanya memuat isian pertama, jadi bisa tertukar antar server. Shape 'acmlstalk' di api/tool.js.
    'ml-stalker': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_STALKML || '/stalk/mlstalk', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'acmlstalk', timeout: 30000,
      fields: [
        { key: 'id', label: 'User ID', req: true, kind: 'digits', max: 14 },
        { key: 'server', label: 'Zone ID', req: true, kind: 'digits', max: 6 }
      ]
    },
    // api-cloud: GET /tools/removebg?url= (url = link gambar) -> { status, creator, result:'data:image/png;base64,...', quota:{...} }. PNG transparan.
    // result berupa data URI, dibaca bentuk 'cloudimg' di tool.js; quota (termasuk apikey) tidak diteruskan ke browser. Kunci hanya dari env CLOUDAPI_API_KEY (server).
    'hapus-background': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_REMOVEBG || '/tools/removebg', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 50000,
      fields: [
        { key: 'url', label: 'Gambar', req: true, kind: 'url', max: 2000 }
      ]
    }
    ,
    // api-cloud: GET /tools/imglarger?url=&apikey= (url = link gambar) -> { status, creator, result:{ code, scale:2, output:'https://photoai.imglarger.com/upscaler/<code>.png', outputs:[...] }, quota }.
    // result.output (link PNG hasil 2x) dibaca bentuk 'cloudimg' di api/tool.js; quota (termasuk apikey) tidak diteruskan ke browser. Kunci hanya dari env CLOUDAPI_API_KEY (server). status:false -> { error }.
    // api-cloud: GET /tools/remini?url=&apikey= (url = link gambar) -> { status, creator, engine, result:{ original_image, enhanced_image, original_resolution, output_resolution, original_size, output_size, processing_time }, quota }.
    // result.enhanced_image (link JPG hasil, 2x resolusi) dibaca bentuk 'cloudimg' di api/tool.js; quota (termasuk apikey) tidak diteruskan ke browser. Kunci hanya dari env CLOUDAPI_API_KEY (server). status:false -> { error }.
    'remini': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_REMINI || '/tools/remini', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 55000,
      fields: [
        { key: 'url', label: 'Gambar', req: true, kind: 'url', max: 2000 }
      ]
    }
    ,
    'hd-gambar': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_IMGLARGER || '/tools/imglarger', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 55000,
      fields: [
        { key: 'url', label: 'Gambar', req: true, kind: 'url', max: 2000 }
      ]
    }
    ,
    'duar-viral': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_DUARVIRAL || '/maker/duarviral', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 50000,
      fields: [
        { key: 'url', label: 'Gambar', req: true, kind: 'url', max: 2000 }
      ]
    }
    ,
    // api-cloud: GET /ai/tofigure?image=<link gambar>&apikey= -> gambar PNG langsung (image/png, sekitar 2 MB): foto diubah jadi figur koleksi di atas meja.
    // Dibaca bentuk 'cloudimg' (biner); hasil besar disimpan ke Blob lewat bigToBlob. Kunci hanya dari env CLOUDAPI_API_KEY (server). Prosesnya AI, bisa lama.
    'to-figure': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_TOFIGURE || '/ai/tofigure', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 55000,
      fields: [
        { key: 'image', label: 'Gambar', req: true, kind: 'url', max: 2000 }
      ]
    }
    ,
    // api-cloud: GET /canvas/profileff2?nama=&region=&lv=&like=&id=&bio=&apikey= -> gambar profil Free Fire MAX dari template (nama, region, level, like, UID, bio opsional).
    // Dibaca bentuk 'cloudimg' (biner atau JSON base64); kunci hanya dari env CLOUDAPI_API_KEY (server), tidak pernah di kode.
    'profile-ff': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_PROFILEFF2 || '/canvas/profileff2', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 45000,
      fields: [
        { key: 'nama', label: 'Nama', req: true, max: 24 },
        { key: 'region', label: 'Region', req: true, max: 30 },
        { key: 'lv', label: 'Level', req: true, kind: 'digits', max: 3 },
        { key: 'like', label: 'Like', req: true, kind: 'digits', max: 9 },
        { key: 'id', label: 'UID', req: true, kind: 'digits', max: 12 },
        { key: 'bio', label: 'Bio', max: 100 }
      ]
    }
    ,
    // api-cloud: GET /canvas/ktj?name=&age=&title=&city=&level=&note=&status=&memo=&foto=&seed=&format=png -> kartu parodi PNG 1000x600. Semua isian opsional (kosong = acak dari provider).
    'ktj': {
      ac: true, base: AC_BASE, type: 'multi', allowEmpty: true, path: process.env.CLOUDAPI_PATH_KTJ || '/canvas/ktj', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 45000, qs: { format: 'png' },
      check: (v) => (v.level !== undefined && Number(v.level) > 10 ? 'Level jomok harus 0 sampai 10.' : ''),
      fields: [
        { key: 'name', label: 'Nama', max: 40 },
        { key: 'age', label: 'Umur', max: 2, kind: 'digits' },
        { key: 'title', label: 'Gelar Rongawi', max: 40 },
        { key: 'city', label: 'Domisili', max: 60 },
        { key: 'level', label: 'Level jomok', max: 2, kind: 'digits' },
        { key: 'note', label: 'Keterangan', max: 50 },
        { key: 'status', label: 'Status kartu', max: 24 },
        { key: 'memo', label: 'Catatan petugas', max: 300 },
        { key: 'foto', label: 'Foto', max: 2000, kind: 'url' },
        { key: 'seed', label: 'Seed', max: 40 }
      ]
    }
    ,
    // api-cloud: GET /maker/ppgfx?text=&image=&color=&textcolor=&size=&json=0 -> foto profil GFX 1080x1080 (PNG). text maks 10, size 50-130. Kunci dari env CLOUDAPI_API_KEY.
    'pp-gfx': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_PPGFX || '/maker/ppgfx', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 55000, qs: { json: '0' },
      check: (v) => (v.size !== undefined && (Number(v.size) < 50 || Number(v.size) > 130) ? 'Ukuran karakter harus 50 sampai 130.' : ''),
      fields: [
        { key: 'text', label: 'Teks', req: true, max: 10 },
        { key: 'image', label: 'Foto', req: true, max: 2000, kind: 'url' },
        { key: 'color', label: 'Warna GFX', max: 20 },
        { key: 'textcolor', label: 'Warna teks', max: 20 },
        { key: 'size', label: 'Ukuran karakter', max: 3, kind: 'digits' }
      ]
    }
    ,
    // api-cloud: GET /maker/musiccard?lagu=&artis=&apikey= (lagu wajib, artis opsional) -> kartu pemutar musik (gambar). Dibaca bentuk 'cloudimg' (biner atau JSON base64).
    // Kunci hanya dari env CLOUDAPI_API_KEY (server), tidak pernah di kode.
    'music-card': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_MUSICCARD || '/maker/musiccard', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 45000,
      fields: [
        { key: 'lagu', label: 'Judul lagu', req: true, max: 100 },
        { key: 'artis', label: 'Artis', max: 100 }
      ]
    }
    ,
    // api-cloud: GET /canvas/quotecard?text=&bold=&json=&template=&apikey= (text wajib; bold 0|1; template 1-5, kosong = default). json=0 -> gambar langsung (image/jpeg), dibaca sebagai biner di api/tool.js.
    'quote-card': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_QUOTECARD || '/canvas/quotecard', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'cloudimg', bigToBlob: true, timeout: 45000, qs: { json: '0' },
      fields: [
        { key: 'text', label: 'Teks', req: true, max: 200 },
        { key: 'bold', label: 'Gaya teks', kind: 'enum', opts: ['0', '1'] },
        { key: 'template', label: 'Template', kind: 'enum', opts: ['1', '2', '3', '4', '5'] }
      ]
    }
    ,
    // api-cloud: GET /tools/amfind?url= (link video TikTok) -> { status, creator, result:{ videoId, video, author, scanned:{comments,replies}, presets:[] }, quota }. Memindai komentar mencari link preset Alight Motion. status:false -> { error }.
    'am-find': { ac: true, base: AC_BASE, type: 'url', path: process.env.CLOUDAPI_PATH_AMFIND || '/tools/amfind', method: 'GET', param: 'url', keyParam: AC_KEY_PARAM, shape: 'amfind', timeout: 60000, host: /(^|\.)tiktok\.com$/i, hostMsg: 'Link harus dari TikTok (tiktok.com, vt.tiktok.com, atau vm.tiktok.com).' }
    ,
    // api-cloud: GET /tools/templateviral?action=templates&limit=&page= -> { status, result:{ items:[{ id, title, ai, tier, app, ratio, width, height, duration_s, slots, preview, package_id, projects:[{id,title,ratio}] }], next, counts:{ all, ai, mine } }, quota }.
    // Baru action 'templates' (daftar) yang dipakai; action lain (search, detail, grup, resolve) belum ada contoh balasannya. Dibaca templateViral() di api/_toolkit.js; quota tidak diteruskan ke browser.
    'template-viral': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_TEMPLATEVIRAL || '/tools/templateviral', method: 'GET', keyParam: AC_KEY_PARAM, qs: { action: 'templates' }, shape: 'templateviral', timeout: 30000,
      fields: [
        { key: 'limit', label: 'Jumlah', kind: 'digits', max: 2 },
        { key: 'page', label: 'Halaman', kind: 'digits', max: 4 }
      ],
      check: (m) => (m.limit && (+m.limit < 1 || +m.limit > 50)) ? 'Jumlah harus 1 sampai 50.' : (m.page && +m.page < 1) ? 'Halaman minimal 1.' : ''
    }
    ,
    // api-cloud: GET /tools/preset-xml?url=&xml=0&apikey= (url = link share preset Alight Motion 5MB; xml=0 = balasan JSON, xml=1 = langsung unduh XML, tidak dipakai di sini) ->
    // { status, creator, time, result:{ packageId, title, description, thumb, xml:[{ name, size, mime, url }], media:[{ name, size, mime, url }] }, quota }.
    // Dibaca presetXml() di api/tool.js (hanya link https; quota/apikey tidak diteruskan ke browser). Kunci hanya dari env CLOUDAPI_API_KEY (server).
    'preset-xml': { ac: true, base: AC_BASE, type: 'url', path: process.env.CLOUDAPI_PATH_PRESETXML || '/tools/preset-xml', method: 'GET', param: 'url', keyParam: AC_KEY_PARAM, qs: { xml: '0' }, shape: 'presetxml', timeout: 45000, host: /(^|\.)(alightcreative\.com|alightmotion\.com)$/i, hostMsg: 'Link harus berupa link share preset Alight Motion (alightcreative.com/am/share/...).' }
    ,
    // api-cloud: GET /downloader/pinterest?url=&apikey= (url = link pin, termasuk pin.it) -> { status, creator, result:{ media:[{ url, type:'image'|'video', width, height }], title, description, creator_username, reaction_counts:{ likes, comments }, created_at, tags }, quota }.
    // Dibaca acPinterest() di api/tool.js (hanya link https; quota tidak diteruskan ke browser). Kunci hanya dari env CLOUDAPI_API_KEY (server).
    'pinterest-dl': { ac: true, base: AC_BASE, type: 'url', path: process.env.CLOUDAPI_PATH_PINTEREST || '/downloader/pinterest', method: 'GET', param: 'url', keyParam: AC_KEY_PARAM, shape: 'acpinterest', timeout: 45000, host: /(^|\.)(pinterest\.[a-z]{2,3}(\.[a-z]{2})?|pin\.it)$/i, hostMsg: 'Link harus dari Pinterest (pinterest.com atau pin.it).' }
    ,
    // api-cloud: GET /tools/am-preset?q=&p=&apikey= (q wajib = kata kunci; p opsional: tiktok | youtube) -> { status, creator, result:{ query, total, videos:[{ url, title, author, thumb, duration, views, download, presets:[{ type:'5mb'|'xml', url }] }] }, quota }.
    // Dibaca amCari() di api/tool.js (link preset disaring per domain, quota tidak diteruskan ke browser). Beda dengan 'am-preset' (NexaDev, input link video TikTok) dan 'am-find' (api-cloud amfind, link video).
    'am-cari': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_AMCARI || '/tools/am-preset', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'amcari', timeout: 55000,
      fields: [
        { key: 'q', label: 'Kata kunci', req: true, max: 100 },
        { key: 'p', label: 'Sumber', kind: 'enum', opts: ['tiktok', 'youtube'] }
      ],
      check: (m) => (m.q && String(m.q).trim().length < 2) ? 'Isi kata kunci minimal 2 huruf.' : ''
    }
    ,
    // api-cloud: GET /tools/reminivideo?url=&apikey= (url = link video, maks 120 detik / 100 MB) -> { status, creator, job_id, state:'processing', check:'?job=<id>', note, quota }.
    // Hasil dicek dengan GET /tools/reminivideo?job=<job_id>&apikey= (diulang dari browser tiap beberapa detik, lihat tool 'remini-video' di tools.js). Dibaca reminiVideo() di api/tool.js; quota tidak diteruskan ke browser.
    'remini-video': {
      ac: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_REMINIVIDEO || '/tools/reminivideo', method: 'GET', keyParam: AC_KEY_PARAM, shape: 'reminivideo', timeout: 45000,
      fields: [
        { key: 'url', label: 'Link video', kind: 'url', max: 2000 },
        { key: 'job', label: 'ID job', max: 80 }
      ],
      check: (m) => (!m.url && !m.job) ? 'Isi video yang mau diproses atau ID job.' : (m.job && !/^[A-Za-z0-9_-]{4,80}$/.test(m.job)) ? 'ID job tidak valid.' : ''
    }
    ,
    // Cek Situs: dikerjakan langsung oleh server ini (tanpa provider), lihat siteCheck() di tool.js.
    'cek-situs': { local: 'sitecheck', type: 'url' },
    // Pembantu pemutar anime (tidak tampil di daftar tool): daftar episode dari halaman anime Otakudesu
    'anime-detail': { local: 'animedetail', type: 'url' },
    // NexaDev: GET /api/rch?key=&url=&reaction= (kunci dari env NEXADEV_API_KEY, ditangani di api/tool.js)
    'rch': { local: 'nexarch', type: 'multi' }
    ,
    // api-cloud (plan Pro): V2 GET /tools/rch?link=&emoji= dan V3 GET /tools/reactch-v4?url=&reaction=. Koin sama dengan Reaksi Channel (lihat _credits.js). Ditangani reactChannelCloud() di api/tool.js.
    'rch2': { local: 'nexarch', variant: 'v2', type: 'multi' }
    ,
    'rch3': { local: 'nexarch', variant: 'v3', type: 'multi' }
    ,
    // api-cloud Enterprise: GET /tools/wa-votech?url=&option= dengan header X-API-Key.
    // Kunci memakai CLOUDAPI_API_KEY (server-only), tidak pernah dikirim ke browser.
    'wa-votech': {
      ac: true, keyRequired: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_WAVOTECH || '/tools/wa-votech', method: 'GET', shape: 'acwavotech', timeout: 45000,
      fields: [
        { key: 'url', label: 'Link postingan saluran', kind: 'url', req: true, max: 300 },
        { key: 'option', label: 'Nomor opsi', kind: 'digits', req: true, max: 2 }
      ],
      check: (m) => {
        try {
          const u = new URL(m.url);
          if (!/^https?:$/.test(u.protocol) || !/(^|\.)whatsapp\.com$/i.test(u.hostname) || !/^\/channel\/[A-Za-z0-9]{10,40}\/\d{1,12}\/?$/.test(u.pathname)) return 'Isi link postingan WhatsApp Channel yang lengkap, termasuk nomor postingan.';
        }
        catch {
          return 'Link postingan WhatsApp tidak valid.';
        }
        return Number(m.option) >= 1 && Number(m.option) <= 99 ? '' : 'Nomor opsi harus angka 1 sampai 99.';
      }
    }
    ,
    // api-cloud: GET /premium/ambulk?amount= dengan header X-API-Key. Kredensial akun hanya dikirim ke sesi pengguna yang menjalankan tool.
    'ambulk': {
      ac: true, keyRequired: true, base: AC_BASE, type: 'multi', path: process.env.CLOUDAPI_PATH_AMBULK || '/premium/ambulk', method: 'GET', shape: 'acambulk', timeout: 45000,
      fields: [{ key: 'amount', label: 'Jumlah permintaan', kind: 'digits', req: true, max: 2 }],
      check: (m) => Number(m.amount) >= 1 && Number(m.amount) <= 10 ? '' : 'Jumlah harus angka 1 sampai 10.'
    }
    ,
    // api-cloud: GET /premium/viuv2 dengan header X-API-Key. Kredensial hanya untuk sesi peminta.
    'viu-v2': { ac: true, keyRequired: true, base: AC_BASE, type: 'multi', allowEmpty: true, fields: [], path: process.env.CLOUDAPI_PATH_VIUV2 || '/premium/viuv2', method: 'GET', shape: 'acviuv2', timeout: 45000 }
    ,
    // izzxd: GET /api/tools/capcut-pro?apikey= -> akun CapCut Pro siap pakai (email, password, trial). Tanpa isian; ditangani capcutPro() di api/tool.js.
    // Kunci hanya dari env IZZXD_API_KEY (server). Koin sama dengan AM Generator (lihat _credits.js).
    'capcut-pro': { local: 'capcutpro', type: 'none' }
  }
};
