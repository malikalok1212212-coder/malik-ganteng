// Plugin bot Story Clean (Baileys, ESM). Butuh ffmpeg dan Node 18+.
// Pakai: panggil handleStoryClean(sock, m, teksPesan) dari handler pesan bot.
// Env: STC_BOT_KEY (sama dengan di Vercel, bila diisi).
import { execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { createWriteStream } from 'fs'
import { Readable } from 'stream'
import { pipeline } from 'stream/promises'

const run = promisify(execFile)
const BASE = 'https://www.maliktools.biz.id'
const LV = { ringan: [1.03, 1.05, 0.4], sedang: [1.07, 1.12, 0.8], kuat: [1.12, 1.2, 1.2] }
let busy = false

// Minta server menghapus video yang sudah lewat 10 menit
setInterval(() => { fetch(`${BASE}/api/upload?sty=sweep`).catch(() => {}) }, 60000).unref()

export async function handleStoryClean(sock, m, text) {
  const code = /\bSTY-[2-9A-HJKMNP-Z]{6}\b/i.exec(text || '')?.[0]?.toUpperCase()
  if (!code) return false
  const jid = m.key.remoteJid
  const reply = (t) => sock.sendMessage(jid, { text: t }, { quoted: m })
  if (busy) { await reply('Bot masih memproses video lain. Kirim kodenya lagi sebentar lagi.'); return true }
  busy = true
  let dir
  try {
    const r = await fetch(`${BASE}/api/upload?sty=get&code=${code}`, { headers: { 'x-bot-key': process.env.STC_BOT_KEY || '' } })
    const j = await r.json()
    if (!j.ok) { await reply(j.error); return true }
    await reply('Memproses Story, tunggu sebentar...')
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'sty-'))
    const src = path.join(dir, 'in')
    // Video besar diunggah per bagian 4 MB (j.parts); disambung berurutan ke satu file di disk, aman untuk video sampai 200 MB.
    const ws = createWriteStream(src)
    for (const u of (Array.isArray(j.parts) && j.parts.length ? j.parts : [j.url])) {
      const file = await fetch(u)
      if (!file.ok) throw new Error('unduh gagal')
      await pipeline(Readable.fromWeb(file.body), ws, { end: false })
    }
    await new Promise((ok, no) => { ws.on('error', no); ws.end(ok) })
    const [c, s, sh] = LV[j.level] || LV.sedang
    const fx = `hqdn3d=1.5:1.5:4:4,eq=contrast=${c}:saturation=${s},unsharp=5:5:${sh},fps=30,format=yuv420p`
    const vf = j.format === 'crop'
      ? `[0:v]scale=720:1280:force_original_aspect_ratio=increase:flags=lanczos,crop=720:1280,${fx}[v]`
      : j.format === 'blur'
        ? `[0:v]split[a][b];[a]scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,boxblur=20:2,eq=brightness=-0.1[bg];[b]scale=720:1280:force_original_aspect_ratio=decrease:flags=lanczos[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,${fx}[v]`
        : `[0:v]scale='if(gt(iw,ih),1280,-2)':'if(gt(iw,ih),-2,1280)':flags=lanczos,${fx}[v]`
    // Durasi tidak dibatasi: pakai durasi asli video bila bisa dibaca (ffprobe), kalau tidak, berhenti saat bagian kosong.
    let dur = j.dur
    try {
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', src])
      const d = parseFloat(stdout)
      if (d > 0) dur = Math.min(dur, Math.max(1, d - j.start))
    } catch {}
    const total = Math.ceil(dur / j.part)
    let sent = 0
    for (let i = 0; i < total; i++) {
      const len = Math.min(j.part, dur - i * j.part)
      const out = path.join(dir, `p${i}.mp4`)
      await run('ffmpeg', ['-y', '-ss', String(j.start + i * j.part), '-t', String(len), '-i', src,
        '-filter_complex', vf, '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-preset', 'veryfast',
        '-crf', '21', '-maxrate', '2500k', '-bufsize', '5000k', '-c:a', 'aac', '-b:a', '128k',
        '-movflags', '+faststart', out], { timeout: 600000, maxBuffer: 20 * 1024 * 1024 })
      const buf = await fs.readFile(out)
      if (buf.length < 20000) break // bagian di luar durasi video
      await sock.sendMessage(jid, { video: buf, caption: `Story Clean ${i + 1}/${total}` }, { quoted: m })
      sent++
    }
    if (!sent) await reply('Tidak ada bagian video yang bisa diambil. Cek detik mulai.')
  } catch (e) {
    console.error('[storyclean]', e)
    await reply('Gagal memproses video. Buat kode baru lalu coba lagi.')
  } finally {
    busy = false
    if (dir) await fs.rm(dir, { recursive: true, force: true })
  }
  return true
}
