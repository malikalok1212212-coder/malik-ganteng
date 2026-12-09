import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const pluginConfig = {
    name: 'storyclean',
    alias: ['sty', 'storyhd', 'sc'],
    category: 'tools',
    description: 'Proses video/foto dari web Story Clean (Malik Tools) jadi HD untuk status WhatsApp',
    usage: '.sty <kode STY-XXXXXX>',
    example: '.sty STY-8K4M2P',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    isAdmin: false,
    isBotAdmin: false,
    cooldown: 5,
    energi: 0,
    isEnabled: true
}

const run = promisify(execFile)
// Kecepatan encode: superfast + semua core CPU. Bisa diubah lewat env STORY_PRESET (ultrafast/superfast/veryfast) dan STORY_THREADS.
const PRESET = process.env.STORY_PRESET || 'superfast'
const THREADS = process.env.STORY_THREADS || '0'
// Cara kirim: 'video' (default) = tampil sebagai video, ukuran/bitrate tidak diubah; kalau gagal otomatis dikirim sebagai dokumen. 'doc' = selalu dokumen mp4.
const SEND = process.env.STORY_SEND || 'video' // video (default) = kirim sebagai video, kualitas penuh tanpa batas ukuran (STORY_MAXMB=angka bila mau dibatasi); doc = dokumen mp4; small = video dibatasi 14.8 MB
const SEND_DOC = SEND === 'doc'
// Folder sementara ada di dalam proyek (bukan /tmp sistem yang di hosting sering kecil). Bisa diganti lewat env STORY_TMP_DIR.
// JANGAN pakai folder 'tmp' atau 'temp': ichigo-temp-cleaner menghapusnya tiap 10 menit dan langsung kalau >10 MB (video pasti lewat), sehingga file 'in' hilang di tengah proses.
const TMP_BASE = process.env.STORY_TMP_DIR || path.join(process.cwd(), 'data', 'story-work')
const ffTail = (e, n = 3) => String(e?.stderr || e?.message || '').split('\n').map(x => x.trim()).filter(Boolean).slice(-n).join(' | ')
const freeMB = async (dir) => { try { const st = await fs.statfs(dir); return Math.floor((st.bavail * st.bsize) / 1048576) } catch { return null } }
const BASE = 'https://www.maliktools.biz.id'
const CODE_RE = /\bSTY-[2-9A-HJKMNP-Z]{6}\b/i
const LV = { ringan: [1.03, 1.05, 0.4], sedang: [1.07, 1.12, 0.8], kuat: [1.12, 1.2, 1.2] }
const DEBUG = process.env.STORY_DEBUG === '1' // pesan debug ke pengguna: mati secara default, nyalakan dengan STORY_DEBUG=1
// Antrean: video diproses satu per satu (ffmpeg berat), sisanya menunggu giliran, tidak ditolak.
const MAX_QUEUE = Math.max(1, Number(process.env.STORY_QUEUE_MAX) || 10)
const PER_USER = Math.max(1, Number(process.env.STORY_QUEUE_PER_USER) || 2)
const queue = [] // { m, sock, code, sender }
const active = new Set() // kode yang sedang diproses atau menunggu
let running = false

// Bersihkan folder sementara sisa proses yang terhenti (restart/crash) agar disk tidak penuh
;(async () => {
    try {
        for (const tmp of [TMP_BASE, path.join(process.cwd(), 'tmp'), os.tmpdir()]) for (const name of await fs.readdir(tmp).catch(() => [])) {
            if (!/^(sty|stc)-/.test(name)) continue
            const full = path.join(tmp, name)
            const st = await fs.stat(full).catch(() => null)
            if (st && Date.now() - st.mtimeMs > 30 * 60000) await fs.rm(full, { recursive: true, force: true }).catch(() => {})
        }
    } catch {}
})()

// Minta server menghapus file yang sudah lewat 10 menit
if (!globalThis.__stySweep) globalThis.__stySweep = setInterval(() => { fetch(`${BASE}/api/upload?sty=sweep`).catch(() => {}) }, 60000).unref()

// Hapus otomatis: semua pesan bot (teks + video/dokumen hasil) dihapus STORY_DELETE_MIN menit setelah selesai (default 10, 0 = mati).
// Daftar yang menunggu disimpan di data/story-del.json supaya tetap terhapus walau bot restart.
const DEL_MS = Math.max(0, Number(process.env.STORY_DELETE_MIN ?? 10) || 0) * 60000
const DEL_FILE = path.join(process.cwd(), 'data', 'story-del.json')
let pendingDel = [] // { chat, key, at }
let delResumed = false
let curSock = null // socket terbaru (socket bisa diganti saat reconnect)
const savePending = () => fs.mkdir(path.dirname(DEL_FILE), { recursive: true }).then(() => fs.writeFile(DEL_FILE, JSON.stringify(pendingDel))).catch(() => {})
const keyOf = (chat, res) => {
    if (!res) return null
    if (typeof res === 'string') return { remoteJid: chat, fromMe: true, id: res }
    const k = res.key || res.message?.key
    return k?.id ? { remoteJid: k.remoteJid || chat, fromMe: true, id: k.id } : null
}
const armDel = (item) => {
    const t = setTimeout(async () => {
        try { await (curSock || {}).sendMessage?.(item.chat, { delete: item.key }) } catch {}
        pendingDel = pendingDel.filter(p => p !== item)
        savePending()
    }, Math.max(0, item.at - Date.now()))
    t.unref?.()
}
function scheduleDelete(sock, chat, results) {
    if (sock) curSock = sock
    if (!DEL_MS) return
    const at = Date.now() + DEL_MS
    for (const r of [].concat(results)) {
        const key = keyOf(chat, r)
        if (!key) continue
        const item = { chat, key, at }
        pendingDel.push(item)
        armDel(item)
    }
    savePending()
}
async function resumeDelete(sock) {
    if (sock) curSock = sock
    if (delResumed || !DEL_MS) return
    delResumed = true
    try { for (const it of JSON.parse(await fs.readFile(DEL_FILE, 'utf8'))) { pendingDel.push(it); armDel(it) } } catch {}
}

const botKey = () => ({ 'x-bot-key': process.env.STC_BOT_KEY || '' })

// Cek kode tanpa memakainya (server baru: ?sty=peek). Server lama belum punya peek: kode dianggap sah, dicek lagi saat diproses.
async function peek(code) {
    try {
        const r = await fetch(`${BASE}/api/upload?sty=peek&code=${code}`, { headers: botKey() })
        const j = await r.json().catch(() => null)
        if (j?.ok) return { ok: true }
        if (/tidak dikenal/i.test(String(j?.error || ''))) return { ok: true }
        return { ok: false, error: j?.error || 'Kode tidak bisa dibaca.' }
    } catch { return { ok: true } }
}

async function enqueue(m, sock, code) {
    const chat = m.chat || m.jid
    const sender = m.sender || chat
    resumeDelete(sock)
    if (active.has(code)) return m.reply('⏳ *KODE SUDAH MASUK*\n\n> Kode itu sudah ada di antrean atau sedang diproses.')
    if (queue.filter(j => j.sender === sender).length >= PER_USER) return m.reply(`⏳ *ANTREANMU PENUH*\n\n> Maksimal *${PER_USER}* kode per orang dalam antrean. Tunggu salah satunya selesai.`)
    if (queue.length >= MAX_QUEUE) return m.reply(`⏳ *ANTREAN PENUH*\n\n> Sudah ada *${queue.length}* kode menunggu. Kirim kodenya lagi sebentar lagi (kode berlaku 10 menit).`)
    const chk = await peek(code)
    if (!chk.ok) {
        try { await m.react('❌') } catch {}
        return m.reply(`❌ *GAGAL*\n\n> ${chk.error}`)
    }
    if (active.has(code)) return // kode yang sama masuk saat dicek
    active.add(code)
    queue.push({ m, sock, code, sender })
    const pos = queue.length + (running ? 1 : 0) // 1 = langsung jalan
    if (pos > 1) {
        try { await m.react('📥') } catch {}
        scheduleDelete(sock, chat, await m.reply(`📥 *MASUK ANTREAN*\n\n> Posisimu: *${pos}*\n> Bot memproses satu per satu. Hasil dikirim saat gilirannya tiba.`))
    }
    pump()
}

async function pump() {
    if (running) return
    running = true
    try {
        while (queue.length) {
            const job = queue.shift()
            try { await processJob(job.m, job.sock, job.code) }
            catch (e) { console.error('[storyclean] job', e) }
            finally { active.delete(job.code) }
        }
    } finally { running = false }
}

async function handler(m, { sock }, forcedCode) {
    const p = m.prefix || '.'
    const cmd = m.command || 'sty'
    if (!forcedCode && /^(antrean|queue|status)$/i.test(String((m.args || [])[0] || ''))) {
        return m.reply(`📥 *ANTREAN STORY CLEAN*\n\n> Sedang diproses: *${running ? 1 : 0}*\n> Menunggu: *${queue.length}* dari maks *${MAX_QUEUE}*`)
    }
    const text = [(m.args || []).join(' '), m.quoted?.text, m.quoted?.body].filter(Boolean).join(' ')
    const code = (forcedCode || CODE_RE.exec(text)?.[0] || '').toUpperCase() || undefined

    if (!code) {
        return m.reply(
            `✦ *STORY CLEAN* ✦\n` +
            `> Perjelas video atau foto jadi HD untuk status.\n\n` +
            `╭─「 *CARA PAKAI* 」\n` +
            `│ ◦ Buka maliktools.biz.id/story-clean\n` +
            `│ ◦ Pilih file, tekan Lanjutkan, salin kodenya\n` +
            `│ ◦ Kirim \`${p}${cmd} STY-XXXXXX\` di sini\n` +
            `│ ◦ Cek antrean: \`${p}${cmd} antrean\`\n` +
            `╰───────────────`,
        )
    }
    return enqueue(m, sock, code)
}

async function processJob(m, sock, code) {
    const chat = m.chat || m.jid
    let dir
    const msgs = [] // semua pesan yang dikirim bot untuk kode ini (dihapus otomatis nanti)
    const say = async (t) => { const r = await m.reply(t); msgs.push(r); return r }
    try {
        try { await m.react('⏳') } catch {}
        const r = await fetch(`${BASE}/api/upload?sty=get&code=${code}`, { headers: botKey() })
        const j = await r.json().catch(() => null)
        if (!j?.ok) {
            try { await m.react('❌') } catch {}
            return say(`❌ *GAGAL*\n\n> ${j?.error || 'Kode tidak bisa dibaca.'}`)
        }
        await say('⏳ *MEMPROSES STORY*\n\n> Tunggu sebentar, hasil dikirim per bagian.')

        await fs.mkdir(TMP_BASE, { recursive: true })
        const free = await freeMB(TMP_BASE)
        if (free !== null && free < 120) {
            try { await m.react('❌') } catch {}
            return say(`❌ *PENYIMPANAN SERVER PENUH*\n\n> Sisa ruang hanya *${free} MB* di \`${TMP_BASE}\`.\n> _Kosongkan storage server bot (butuh minimal ±150 MB), lalu kirim kode lagi._`)
        }
        dir = await fs.mkdtemp(path.join(TMP_BASE, 'sty-'))
        const src = path.join(dir, 'in')

        // Video besar diunggah per bagian 4 MB (j.parts); disambung berurutan ke satu file di disk.
        // Tiap bagian dicek: harus berhasil diunduh dan bukan halaman HTML/JSON (server bisa membalas 200 berisi halaman error).
        // Unduh paralel: 4 bagian sekaligus (urutan tetap), lalu ditulis berurutan ke satu file.
        let total_bytes = 0
        const urls = Array.isArray(j.parts) && j.parts.length ? j.parts : [j.url]
        const grab = async (u) => {
            const file = await fetch(new URL(u, BASE).href)
            if (!file.ok) throw new Error('unduh gagal')
            const ct = String(file.headers.get('content-type') || '').toLowerCase()
            if (/text\/html|application\/json|text\/plain/.test(ct)) throw new Error('bagian berkas bukan media (' + ct + ')')
            return Buffer.from(await file.arrayBuffer())
        }
        await fs.writeFile(src, '')
        for (let k = 0; k < urls.length; k += 4) {
            const bufs = await Promise.all(urls.slice(k, k + 4).map(grab))
            for (const b of bufs) { await fs.appendFile(src, b); total_bytes += b.length }
        }
        if (total_bytes < 1024) throw new Error('berkas kosong')

        // Pastikan file bisa dibaca sebelum diproses; kalau tidak, beri tahu jelas.
        try {
            await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', src])
        } catch {
            try { await m.react('❌') } catch {}
            return say('❌ *GAGAL MEMPROSES VIDEO*\n\n> File tidak bisa dibaca (rusak atau terpotong saat diunggah).\n> _Buat kode baru di web lalu unggah ulang filenya._')
        }

        const [c, s, sh] = LV[j.level] || LV.sedang
        const fx = `eq=contrast=${c}:saturation=${s},unsharp=5:5:${sh},fps=30,format=yuv420p`
        const vf = j.format === 'crop'
            ? `[0:v]scale=720:1280:force_original_aspect_ratio=increase:flags=bicubic,crop=720:1280,${fx}[v]`
            : j.format === 'blur'
                ? `[0:v]split[a][b];[a]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,boxblur=20:2,eq=brightness=-0.1[bg];[b]scale=720:1280:force_original_aspect_ratio=decrease:flags=bicubic[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,${fx}[v]`
                : `[0:v]scale='if(gt(iw,ih),min(1920,max(1280,iw)),-2)':'if(gt(iw,ih),-2,min(1920,max(1280,ih)))':flags=bicubic,${fx}[v]` // ukuran asli dipertahankan (sisi panjang 1280 sampai 1920), tidak diperkecil

        // Durasi tidak dibatasi: pakai durasi asli video (ffprobe). Bitrate asli juga dibaca supaya kualitas tidak diturunkan.
        let dur = j.dur
        let srcKbps = 0
        try {
            const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,bit_rate', '-of', 'json', src])
            const f = JSON.parse(stdout).format || {}
            const d = parseFloat(f.duration)
            if (d > 0) dur = Math.min(dur, Math.max(1, d - j.start))
            srcKbps = Math.round((parseFloat(f.bit_rate) || 0) / 1000)
        } catch {}

        if (j.kind === 'image') {
            const out = path.join(dir, 'out.jpg')
            await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-frames:v', '1', '-vf', `scale=1080:-2:flags=bicubic,unsharp=5:5:${Math.max(0.6, sh)}`, '-q:v', '2', out], { timeout: 120000 })
            msgs.push(await sock.sendMessage(chat, { image: await fs.readFile(out), caption: 'Story Clean' }, { quoted: m }))
            try { await m.react('✅') } catch {}
            return
        }

        // Bagian maksimal 30 detik dan tiap bagian dijaga di bawah ~15 MB: lebih kecil dari batas WhatsApp, jadi tidak dikompres ulang.
        // Bitrate dihitung dari panjang bagian (pendek = lebih tajam); CRF 18 membatasi dari atas supaya tidak boros.
        // Anggaran ~14.5 MB per bagian (di bawah batas kompres ulang WhatsApp). Supaya bitrate tidak turun, bagian dipendekkan
        // sesuai bitrate asli video: makin tinggi bitrate aslinya, makin pendek tiap bagian (min 10 detik, maks 30 detik).
        // Default: TIDAK dipecah, dikirim 1 video sesuai durasi asli (anggaran ukuran 14.8 MB, atau 64 MB kalau STORY_SEND=doc, bitrate menyesuaikan durasi).
        // Mau pecah per bagian lagi (30 dtk)? set env STORY_SPLIT=1.
        const SPLIT = process.env.STORY_SPLIT === '1'
        const MAXMB = SPLIT ? 14.5 : SEND === 'small' ? 14.8 : (Number(process.env.STORY_MAXMB) || 0) // 0 = tanpa batas ukuran (default)
        const BUDGET_KBIT = MAXMB ? MAXMB * 8 * 1024 : Infinity
        const wantV = Math.max(4000, Math.min(60000, Math.round(srcKbps * 0.95) || 6000))
        const PART = SPLIT ? Math.max(10, Math.min(j.part || 30, 30, Math.floor(BUDGET_KBIT / (wantV + 160)))) : Math.max(1, dur)
        const total = Math.ceil(dur / PART)
        let sent = 0
        const dbg = []
        for (let i = 0; i < total; i++) {
            const len = Math.min(PART, dur - i * PART)
            const vb = Math.max(1200, Math.min(wantV, Math.floor(BUDGET_KBIT / Math.max(1, len)) - 160))
            const out = path.join(dir, `p${i}.mp4`)
            const enc = (preset, threads) => ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(j.start + i * PART), '-t', String(len), '-i', src,
                '-filter_complex', vf, '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-preset', preset, '-threads', String(threads),
                '-profile:v', 'high', '-b:v', `${vb}k`, '-maxrate', `${Math.round(vb * 1.1)}k`, '-bufsize', `${vb * 2}k`,
                '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', out]
            const opt = { timeout: 900000, maxBuffer: 20 * 1024 * 1024 }
            try {
                await run('ffmpeg', enc(PRESET, THREADS), opt)
            } catch (e1) {
                // Server dengan memori kecil sering gagal di mode normal: ulangi dengan mode paling ringan
                console.error('[storyclean] ffmpeg gagal, coba mode ringan:', ffTail(e1, 6))
                await fs.rm(out, { force: true }).catch(() => {})
                await run('ffmpeg', enc('ultrafast', 1), opt)
            }
            const buf = await fs.readFile(out)
            dbg.push(`bagian ${i + 1}: target ${vb}k, hasil ${(buf.length / 1048576).toFixed(1)} MB`)
            if (buf.length < 20000) break // bagian di luar durasi video
            const cap = total > 1 ? `Story Clean ${i + 1}/${total}` : 'Story Clean'
            const sendDoc = async () => msgs.push(await sock.sendMessage(chat, { document: buf, mimetype: 'video/mp4', fileName: `story-clean${total > 1 ? '-' + (i + 1) : ''}.mp4`, caption: cap }, { quoted: m }))
            if (SEND_DOC) await sendDoc()
            else {
                try {
                    // Dikirim sebagai VIDEO (bukan dokumen) dengan file yang sama persis: bitrate dan ukuran tidak diubah.
                    const res = await sock.sendMessage(chat, { video: buf, mimetype: 'video/mp4', caption: cap }, { quoted: m })
                    msgs.push(res)
                    const fl = res?.message?.videoMessage?.fileLength
                    dbg.push(`dikirim ke WA sebagai video: fileLength ${fl != null ? (Number(String(fl)) / 1048576).toFixed(1) + ' MB' : 'tidak terbaca'} (file asli ${(buf.length / 1048576).toFixed(1)} MB)`)
                } catch (ev) {
                    // Cadangan: kalau WhatsApp menolak video besar, kirim dokumen mp4 supaya hasil tetap sampai
                    console.error('[storyclean] kirim video gagal, kirim dokumen:', ev?.message || ev)
                    dbg.push('kirim video gagal, dikirim sebagai dokumen')
                    await sendDoc()
                }
            }
            sent++
            await fs.rm(out, { force: true }).catch(() => {})
        }
        if (DEBUG) {
            try { await say(`🛠 *DEBUG STORY CLEAN* (v6-antrean)\n\n> Diterima dari web: *${(total_bytes / 1048576).toFixed(1)} MB*\n> Durasi diproses: *${Math.round(dur)} dtk* (web minta ${j.dur} dtk, mulai ${j.start})\n> Bitrate asli: *${srcKbps} kbps* → target video: *${wantV} kbps*\n> Mode: *${j.format || '-'}* / level *${j.level || '-'}*\n> ${dbg.join('\n> ')}\n\n_Nyalakan/matikan: env STORY_DEBUG=1_`) } catch {}
        }
        if (!sent) return say('⚠️ *TIDAK ADA HASIL*\n\n> Tidak ada bagian video yang bisa diambil.')
        try { await m.react('✅') } catch {}
    } catch (err) {
        console.error('[storyclean]', err)
        try { await m.react('❌') } catch {}
        if (/ENOSPC|no space left/i.test(String(err?.message || err?.stderr || ''))) {
            const fr = await freeMB(TMP_BASE)
            return say(`❌ *PENYIMPANAN SERVER PENUH*\n\n> Bot tidak bisa menyimpan file sementara${fr !== null ? ` (sisa ${fr} MB di \`${TMP_BASE}\`)` : ''}.\n> _Kosongkan storage server bot, lalu kirim kode lagi._`)
        }
        const detail = DEBUG ? ffTail(err, 3) : ''
        return say('❌ *GAGAL MEMPROSES*\n\n> Buat kode baru di web lalu coba lagi.' + (detail ? `\n> _${detail.slice(0, 300)}_` : ''))
    } finally {
        if (dir) await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
        scheduleDelete(sock, chat, msgs) // hapus teks + video/dokumen setelah STORY_DELETE_MIN menit
    }
}

// Dipanggil dari handler.js untuk pesan biasa (tanpa prefix) yang berisi kode STY-XXXXXX.
const recent = new Map() // chat|kode -> waktu; menahan kode yang dikirim dobel
async function handleStyCode(m, sock) {
    if (!m?.body || m.fromMe || m.isBot || m.isNewsletter) return false
    const code = CODE_RE.exec(String(m.body))?.[0]?.toUpperCase()
    if (!code) return false
    const key = `${m.chat || m.jid}|${code}`
    const now = Date.now()
    for (const [k, t] of recent) if (now - t > 120000) recent.delete(k)
    if (recent.has(key)) return true // kode sama dikirim berulang: abaikan diam-diam
    recent.set(key, now)
    await handler(m, { sock }, code)
    return true
}

export { pluginConfig as config, handler, handleStyCode, scheduleDelete }