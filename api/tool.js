const { guard, clientIp, accessOk } = require('./_http');
const cfg = require('./_config');
const { getUser, isOwner, loginRequired, roleOf } = require('./_auth');
const credits = require('./_credits');
const store = require('./_store');
const R = require('./_redis');
const stats = require('./_stats');
const tcache = require('./_tcache');
let blob = null;
try {
  blob = require('@vercel/blob');
} catch (e) { /* opsional */ }

const rate = require('./_rate');
const { report } = require('./_err');
const {
  MAX_IMG_RAW,
  acAm,
  acFfStalk,
  acIgStalk,
  acKey,
  acMangaPlus,
  acMlStalk,
  acPinterest,
  acTiktokStalk,
  aio,
  amCari,
  amFind,
  presetXml,
  templateViral,
  amPref,
  amSetPref,
  animeDetail,
  capcutPro,
  errText,
  fileInfo,
  findDataImage,
  findLink,
  gcAmData,
  gcAmSend,
  gcAmVerif,
  gcAnime,
  gcAnimeBatch,
  gcAnimeEpisode,
  gcAnimeOngoing,
  gcBypass,
  gcDailymotion,
  gcGcStart,
  gcInstagram,
  gcOpenGraph,
  gcPrompt,
  gcSoundcloud,
  gcSpotify,
  gcTiktok,
  gcYoutube,
  htmlProblem,
  nxAmPreset,
  nxAutotrace,
  nxAmSend,
  nxAmVerif,
  nxKey,
  nxKomik,
  nxTiktok,
  parseAnimePage,
  reactChannel,
  reminiVideo,
  siteCheck,
  sniffAudio,
  sniffImage,
  sniffVideo,
  stripDataImage,
  tiktok,
} = require('./_toolkit');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const fail = (code, error) => res.status(code).json({ ok: false, error });

  if (req.method === 'GET' && req.query && req.query.credits) { // saldo koin pengguna yang sedang masuk
    const u = getUser(req);
    if (!u) return fail(401, 'Masuk dulu untuk melihat koin.');
    try {
      const rec = await store.getUser(u.sub);
      return res.status(200).json({ ok: true, credits: credits.info(rec, roleOf(u.email, rec)), log: credits.logOf(rec, 20) });
    } catch (e) {
      return fail(503, 'Data koin belum bisa dibaca.');
    }
  }
  if (req.method !== 'POST') return fail(405, 'Metode tidak diizinkan.');
  if (!accessOk(req))
    return fail(401, 'Kode akses salah atau belum diisi.');
  if (loginRequired() && !getUser(req))
    return fail(401, 'Masuk dulu untuk memakai tool ini.');
  const ip = clientIp(req);
  if (await rate.limited('tool', ip, 20, 60)) return fail(429, 'Terlalu banyak permintaan. Coba lagi sebentar lagi.');
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  body = body || {};
  // Nama tool datang dari pengguna: hanya kunci milik sendiri yang sah ("constructor", "__proto__" bukan tool)
  const ALIAS = { 'am-send2': 'am-send', 'am-verif2': 'am-verif' }; // AM Prem V2 sudah digabung ke AM Premium; id lama dari cache browser tetap jalan
  const tid0 = typeof body.tool === 'string' ? body.tool : '';
  const tid = Object.prototype.hasOwnProperty.call(ALIAS, tid0) ? ALIAS[tid0] : tid0;
  let tool = Object.prototype.hasOwnProperty.call(cfg.tools, tid) ? cfg.tools[tid] : null;
  const custom = null;
  const me = getUser(req);
  if (me && !isOwner(me.email) && await store.isBanned(me.sub)) return fail(403, 'Akun kamu diblokir oleh developer.');
  if (!tool) return fail(400, 'Tool tidak dikenal.');
  if (store.ready() && !(me && isOwner(me.email))) { // dinonaktifkan sementara oleh developer (developer sendiri tetap bisa mencoba)
    try {
      const o = await store.getTool('__off');
      if (o && Array.isArray(o.list) && o.list.includes(tid)) return fail(503, 'Tool ini sedang dinonaktifkan sementara karena ada gangguan. Coba lagi nanti.');
    }
    catch (e) { /* Redis bermasalah: biarkan lewat */ }
    if (process.env.AUTO_OFF === '1') {
      try {
        const R = require('./_redis');
        const [raw] = await R.run([['GET', 'mt:autooff']]);
        const l = raw ? JSON.parse(raw) : [];
        if (Array.isArray(l) && l.includes(tid)) return fail(503, 'Provider tool ini sedang gangguan, jadi dijeda otomatis. Coba lagi beberapa menit lagi.');
      } catch (e) { /* biarkan lewat */ }
    }
  }
  if (tool.local === 'animedetail') {
    const in0 = String(body.input || '').trim();
    if (!in0 || in0.length > 500) return fail(400, 'Link anime tidak valid.');
    const r = await animeDetail(in0);
    if (!r.ok) return fail(r.code || 400, r.error);
    return res.status(200).json({ ok: true, link: null, data: r.data });
  }
  if (tool.local === 'sitecheck') {
    const in0 = String(body.input || '').trim();
    if (!in0 || in0.length > 2000) return fail(400, 'Isi link situs yang mau diperiksa.');
    const r = await siteCheck(in0);
    if (!r.ok) return fail(r.code || 400, r.error);
    return res.status(200).json({ ok: true, link: null, data: r.data });
  }
  if (tool.local === 'nexarch') {
    if (await rate.limited('rch', ip, 4, 600)) return fail(429, 'Terlalu sering. Tunggu beberapa menit sebelum mengirim reaksi lagi.');
    const fl = body.fields && typeof body.fields === 'object' ? body.fields : {};
    // Koin (saldo yang sama dengan AM Generator). Dipotong dulu, dikembalikan bila reaksi gagal.
    let price = credits.cost(tid, null), reserved = 0, fromBonus = 0, cr = null;
    if (store.ready()) {
      try {
        const ov = await store.getTool(tid);
        const n = ov ? parseInt(ov.credit, 10) : NaN;
        if (Number.isFinite(n)) price = Math.max(0, Math.min(99, n));
      }
      catch (e) { /* Redis bermasalah: pakai harga bawaan */ }
    }
    if (price) {
      if (!me) return fail(401, 'Masuk dulu untuk memakai tool ini.');
      if (isOwner(me.email)) cr = credits.info(null, 'developer');
      else if (store.ready()) {
        try {
          const rec = await store.mutateUser(me.sub, (r0) => {
            r0 = r0 || { firstSeen: Date.now(), logins: 0, email: me.email, name: me.name };
            const ci = credits.info(r0, roleOf(me.email, r0));
            if (!ci.unlimited) {
              if (ci.left < price) {
                const err = new Error('NOCREDIT');
                err.ci = ci;
                throw err;
              }
              fromBonus = credits.charge(r0, price, Date.now(), tid);
            }
            return r0;
          });
          reserved = price;
          cr = credits.info(rec, roleOf(me.email, rec));
        } catch (e) {
          if (e && e.message === 'NOCREDIT')
            return res.status(429).json({ ok: false, error: 'Koin tidak cukup. Tool ini butuh ' + price + ' koin, saldomu ' + (e.ci && e.ci.left != null ? e.ci.left : 0) + '. Beli koin di menu Beli Koin.', need: price, credits: e.ci });
          return fail(503, 'Data koin belum bisa dibaca. Coba lagi sebentar lagi.');
        }
      }
    }
    let r;
    try {
      r = await reactChannel(fl, tool.variant);
    } catch (e) {
      r = { ok: false, code: 504, error: 'Gagal menghubungi provider.' };
    }
    if (!r.ok) {
      if (reserved) {
        try {
          await store.mutateUser(me.sub, (r0) => {
            if (!r0) return null;
            credits.refund(r0, reserved, Date.now(), fromBonus, tid);
            return r0;
          });
        }
        catch (e) {
          console.error('[refund]', e && e.message);
        }
      }
      return fail(r.code || 400, r.error);
    }
    return res.status(200).json({ ok: true, link: null, data: r.data, credits: cr });
  }
  if (tool.local === 'capcutpro') {
    if (await rate.limited('capcutpro', ip, 10, 600)) return fail(429, 'Terlalu sering. Tunggu beberapa menit sebelum membuat akun lagi.');
    // Koin (1, sama seperti AM Generator; lihat _credits.js). Dipotong dulu, dikembalikan bila gagal.
    let price = credits.cost(tid, null), reserved = 0, fromBonus = 0, cr = null;
    if (store.ready()) {
      try {
        const ov = await store.getTool(tid);
        const n = ov ? parseInt(ov.credit, 10) : NaN;
        if (Number.isFinite(n)) price = Math.max(0, Math.min(99, n));
      }
      catch (e) { /* Redis bermasalah: pakai harga bawaan */ }
    }
    if (price) {
      if (!me) return fail(401, 'Masuk dulu untuk memakai tool ini.');
      if (isOwner(me.email)) cr = credits.info(null, 'developer');
      else if (store.ready()) {
        try {
          const rec = await store.mutateUser(me.sub, (r0) => {
            r0 = r0 || { firstSeen: Date.now(), logins: 0, email: me.email, name: me.name };
            const ci = credits.info(r0, roleOf(me.email, r0));
            if (!ci.unlimited) {
              if (ci.left < price) {
                const err = new Error('NOCREDIT');
                err.ci = ci;
                throw err;
              }
              fromBonus = credits.charge(r0, price, Date.now(), tid);
            }
            return r0;
          });
          reserved = price;
          cr = credits.info(rec, roleOf(me.email, rec));
        } catch (e) {
          if (e && e.message === 'NOCREDIT')
            return res.status(429).json({ ok: false, error: 'Koin tidak cukup. Tool ini butuh ' + price + ' koin, saldomu ' + (e.ci && e.ci.left != null ? e.ci.left : 0) + '. Beli koin di menu Beli Koin.', need: price, credits: e.ci });
          return fail(503, 'Data koin belum bisa dibaca. Coba lagi sebentar lagi.');
        }
      }
    }
    let r;
    try {
      r = await capcutPro();
    } catch (e) {
      r = { ok: false, code: 504, error: 'Gagal menghubungi provider.' };
    }
    if (!r.ok) {
      if (reserved) {
        try {
          await store.mutateUser(me.sub, (r0) => {
            if (!r0) return null;
            credits.refund(r0, reserved, Date.now(), fromBonus, tid);
            return r0;
          });
        }
        catch (e) {
          console.error('[refund]', e && e.message);
        }
      }
      return fail(r.code || 400, r.error);
    }
    return res.status(200).json({ ok: true, link: null, data: r.data, credits: cr });
  }
  const altCfg = Object.prototype.hasOwnProperty.call(cfg.alts || {}, tid) ? cfg.alts[tid] : null; // jalur cadangan dua arah (AM Premium)
  const xChain = Object.prototype.hasOwnProperty.call(cfg.chains || {}, tid) ? cfg.chains[tid] : null; // rantai jalur api-cloud (AM Prem V2)
  if (tool.ac && tool.keyRequired && !acKey()) return fail(500, 'CLOUDAPI_API_KEY belum diatur di Environment Variables Vercel.');
  if (tool.ac) { /* api-cloud memakai kunci server melalui header X-API-Key */ }
  else if (tool.noKey) { /* provider tanpa kunci (mis. NexaDev SnapTik) */ }
  else if (!cfg.gcKey && !(altCfg && nxKey()) && !xChain) return fail(500, 'GENCIPTA_API_KEY belum diatur di Environment Variables Vercel.');

  let input = String(body.input !== undefined ? body.input : body.email || '').trim();
  let link2 = '', multi = null;
  if (tool.type === 'email' || tool.type === 'email-link') {
    input = input.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input)) return fail(400, 'Format email tidak valid.');
    if (tool.type === 'email-link') {
      link2 = String(body.link || '').trim();
      if (!link2 || link2.length > 2000) return fail(400, 'Isi link atau kode verifikasi dari email (maksimal 2000 karakter).');
    }
  } else if (tool.type === 'text') {
    if (!input || input.length > 500) return fail(400, 'Isi teks (maksimal 500 karakter).');
    if (tool.stripAt) input = input.replace(/^@+/, '');
    if (tool.atUser) input = '@' + input.replace(/^@+/, '');
    if (tool.phone) { // nomor telepon: buang spasi/tanda, 08xx -> +628xx, 628xx -> +628xx
      let d = input.replace(/[\s().-]/g, '');
      if (/^00\d/.test(d)) d = '+' + d.slice(2); else if (/^0\d/.test(d)) d = '+62' + d.slice(1); else if (/^8\d{8,12}$/.test(d)) d = '+62' + d; else if (/^\d/.test(d)) d = '+' + d;
      input = d;
    }
    if (tool.upper) input = input.toUpperCase();
    if (tool.pattern && !tool.pattern.test(input)) return fail(400, tool.patternMsg || 'Format isian tidak valid.');
  } else if (tool.type === 'multi') {
    const fl = body.fields && typeof body.fields === 'object' ? body.fields : {};
    multi = {};
    for (const f of tool.fields) {
      const v = String(fl[f.key] === undefined || fl[f.key] === null ? '' : fl[f.key]).trim();
      if (!v) {
        if (f.req) return fail(400, f.label + ' wajib diisi.');
        continue;
      }
      if (v.length > (f.max || 2000)) return fail(400, f.label + ' terlalu panjang (maksimal ' + (f.max || 2000) + ' karakter).');
      if (f.kind === 'color' && !/^#[0-9a-fA-F]{6}$/.test(v)) return fail(400, f.label + ' harus kode hex 6 digit, contoh #ffffff.');
      if (f.kind === 'digits' && !/^\d{1,12}$/.test(v)) return fail(400, f.label + ' harus berupa angka.');
      if (f.kind === 'enum' && !(f.opts || []).includes(v)) return fail(400, f.label + ' tidak valid.');
      if (f.kind === 'url') {
        try {
          const u = new URL(v);
          if (!/^https?:$/.test(u.protocol)) throw 0;
        } catch {
          return fail(400, f.label + ' harus berupa link yang diawali https://');
        }
      }
      multi[f.key] = v;
    }
    if (!Object.keys(multi).length && !tool.allowEmpty) return fail(400, 'Isi minimal satu isian.');
    if (typeof tool.check === 'function') {
      const cm = tool.check(multi);
      if (cm) return fail(400, cm);
    }
    input = Object.values(multi)[0] || (tool.allowEmpty ? tid : '');
  } else if (tool.type === 'number') {
    if (!/^\d{1,9}$/.test(input)) return fail(400, 'Jumlah point harus berupa angka.');
  } else {
    try {
      const u = new URL(input);
      if (!/^https?:$/.test(u.protocol)) throw 0;
      if (tool.host && !tool.host.test(u.hostname)) return fail(400, tool.hostMsg || 'Link harus dari TikTok (tiktok.com, vt.tiktok.com, atau tt.site).');
    } catch {
      return fail(400, 'Link tidak valid. Gunakan link yang diawali https://');
    }
    if (tool.extra) { // parameter kedua (mis. emoji reaction)
      link2 = String(body.link || '').trim();
      if (!link2 || link2.length > 20) return fail(400, 'Isi emoji reaction (maksimal 20 karakter).');
    }
  }

  // Harga: pengaturan developer (panel Tools) lebih dulu, bila tidak ada pakai harga bawaan
  let price = credits.cost(tid, custom);
  if (store.ready()) {
    try {
      const ov = await store.getTool(tid);
      const n = ov ? parseInt(ov.credit, 10) : NaN;
      if (Number.isFinite(n)) price = Math.max(0, Math.min(99, n));
    }
    catch (e) { /* Redis bermasalah: pakai harga bawaan */ }
  }
  // Cache hasil tool baca-saja (hanya yang tidak berbayar): permintaan sama dalam beberapa menit tidak memanggil provider lagi
  const ckey = tool.cache && !price ? tcache.keyOf(tid, input) : '';
  if (ckey) {
    const hit = await tcache.get(ckey);
    if (hit && hit.ok) {
      if (!(me && isOwner(me.email))) await stats.record(tid, 'o', me && me.sub);
      return res.status(200).json({ ok: true, link: hit.link, data: hit.data, tracks: hit.tracks, credits: null, cached: true });
    }
  }
  let reserved = 0, fromBonus = 0, done = false, cr = null, sKind = 'e', sMsg = '';
  if (price) { // tool yang memakai koin: wajib login. Koin dipotong atomik dulu; bila provider gagal, dikembalikan di blok finally
    if (!me) return fail(401, 'Masuk dulu untuk memakai tool ini.');
    if (isOwner(me.email)) cr = credits.info(null, 'developer');
    else if (store.ready()) {
      try {
        const rec = await store.mutateUser(me.sub, (r) => {
          r = r || { firstSeen: Date.now(), logins: 0, email: me.email, name: me.name };
          const ci = credits.info(r, roleOf(me.email, r));
          if (!ci.unlimited) {
            if (ci.left < price) {
              const err = new Error('NOCREDIT');
              err.ci = ci;
              throw err;
            }
            fromBonus = credits.charge(r, price, Date.now(), tid);
          }
          return r;
        });
        reserved = price;
        cr = credits.info(rec, roleOf(me.email, rec));
      } catch (e) {
        if (e && e.message === 'NOCREDIT')
          return res.status(429).json({ ok: false, error: 'Koin tidak cukup. Tool ini butuh ' + price + ' koin, saldomu ' + (e.ci && e.ci.left != null ? e.ci.left : 0) + '. Beli koin di menu Beli Koin.', need: price, credits: e.ci });
        return fail(503, 'Data koin belum bisa dibaca. Coba lagi sebentar lagi.');
      }
    }
  }

  // Whitelist domain api-cloud: backend mengirim Origin/Referer situs sendiri (ubah lewat CLOUDAPI_ORIGIN, kosongkan "-" untuk mematikan)
  const acOriginHeaders = () => {
    const o = (process.env.CLOUDAPI_ORIGIN || 'https://maliktools.biz.id').trim().replace(/\/$/, '');
    return !o || o === '-' ? {} : { Origin: o, Referer: o + '/' };
  };
  const mkHeaders = (t) => ({ ...(t.ac ? (acKey() ? { 'x-api-key': acKey() } : {}) : t.gc ? { Authorization: 'Bearer ' + cfg.gcKey } : t.base ? {} : { Authorization: 'Bearer ' + cfg.key, 'x-api-key': cfg.key }), 'User-Agent': t.ac ? (process.env.CLOUDAPI_UA || 'MalikTools/1.0 (API client)') : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', Accept: 'application/json, text/plain, */*', ...(t.ac ? acOriginHeaders() : {}) });

  // Satu percobaan ke satu provider. Hasil: { ok:true, link, data } atau { ok:false, code, error, retry }.
  // retry:true = kegagalan di sisi provider (boleh dicoba lewat jalur cadangan).
  async function attempt(t, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    const headers = mkHeaders(t);
    try {
      let r;
      if (t.method === 'GET') {
        const u = new URL((t.base || cfg.base) + t.path);
        if (t.keyParam && !t.gc && !(t.ac && !acKey())) u.searchParams.set(t.keyParam, t.ac ? acKey() : t.nx ? nxKey() : cfg.key);
        if (multi) {
          for (const k of Object.keys(multi)) {
            const fd = (tool.fields || []).find(x => x.key === k);
            const names = fd && Array.isArray(fd.as) ? fd.as : [k];
            for (const n of names) u.searchParams.set(n, multi[k]);
          }
        }
        else {
          u.searchParams.set(t.param, input);
          if (t.paramAlt && t.paramAlt !== t.param) u.searchParams.set(t.paramAlt, input);
          if (t.linkParam) u.searchParams.set(t.linkParam, link2);
        }
        if (t.qs) for (const k of Object.keys(t.qs)) u.searchParams.set(k, t.qs[k]);
        r = await fetch(u, { headers, signal: ctrl.signal });
      } else {
        const bodyObj = {};
        if (multi) Object.assign(bodyObj, multi); // tool 'multi' dengan POST: kirim semua isian sebagai JSON
        else for (const [k, v] of Object.entries(t.body || { email: 'email' })) bodyObj[v] = k === 'link' ? link2 : input;
        r = await fetch((t.base || cfg.gcBase) + t.path, {
          method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyObj), signal: ctrl.signal
        });
      }
      const ct = r.headers.get('content-type') || '';
      let text;
      if (r.ok && (ct.startsWith('image/') || ct.startsWith('video/') || ct.startsWith('audio/') || /octet-stream|binary/i.test(ct) || !ct)) { // gambar atau video langsung (biner)
        const buf = Buffer.from(await r.arrayBuffer());
        const mime = (ct.startsWith('image/') || ct.startsWith('video/') || ct.startsWith('audio/')) ? ct.split(';')[0] : (sniffImage(buf) || sniffVideo(buf) || sniffAudio(buf));
        if (mime) {
          if (buf.length > MAX_IMG_RAW) {
            // Hasil besar (mis. upscale): simpan sementara di Blob uploads/ (dibersihkan cron) dan kirim linknya
            if (t.bigToBlob && blob && process.env.BLOB_READ_WRITE_TOKEN && /^(image|video)\//.test(mime) && buf.length <= 40 * 1024 * 1024) {
              try {
                const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' }[mime] || (mime.startsWith('video/') ? 'mp4' : 'png');
                const put = await blob.put('uploads/hasil.' + ext, buf, { access: 'public', addRandomSuffix: true, contentType: mime });
                return { ok: true, link: put.url, data: {} };
              } catch (e) {
                return { ok: false, code: 502, error: 'Hasil terlalu besar dan gagal disimpan sementara. Coba gambar yang lebih kecil.' };
              }
            }
            return { ok: false, code: 502, error: 'Hasil terlalu besar untuk ditampilkan (maksimal sekitar 3,2 MB).' };
          }
          return { ok: true, link: 'data:' + mime + ';base64,' + buf.toString('base64'), data: {} };
        }
        text = buf.toString('utf8'); // bukan gambar: lanjut sebagai teks/JSON
      } else text = await r.text();
      const hp = htmlProblem(r.status, text);
      if (hp) {
        const ray = r.headers.get('cf-ray');
        return { ok: false, code: 502, error: hp.msg + (ray && /Cloudflare/.test(hp.msg) ? ' (Ray ID: ' + ray + ')' : ''), retry: true, transient: !!hp.transient, cf: !!hp.cf };
      }
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text.slice(0, 500) };
      }
      if (data && (data.status === false || data.success === false)) // provider membalas HTTP 200 tetapi status:false
        return { ok: false, code: 502, error: errText(data, 'Provider menolak permintaan.'), retry: true };
      if (!r.ok) return { ok: false, code: 502, error: errText(data, 'Provider menolak permintaan (' + r.status + ').'), retry: true, transient: r.status >= 500 };
      if (t.shape === 'cloudimg') { // api-cloud: { status, mime, base64 } atau { status, result:'data:image/...;base64,...' } -> data URI. Field lain (mis. quota) tidak diteruskan ke browser.
        const rr = data && data.result && typeof data.result === 'object' ? data.result : null; // imglarger (HD Gambar): { result:{ output, outputs[] } } dan Remini: { result:{ enhanced_image } } -> link gambar hasil
        const ro = rr ? (typeof rr.url === 'string' && rr.url.trim() ? rr.url.trim() : (typeof rr.output === 'string' && rr.output.trim() ? rr.output.trim() : (Array.isArray(rr.outputs) && typeof rr.outputs[0] === 'string' ? rr.outputs[0].trim() : (typeof rr.enhanced_image === 'string' ? rr.enhanced_image.trim() : '')))) : '';
        const ru = ro ? ro : (data && typeof data.result === 'string' && /^https?:\/\//i.test(data.result.trim()) ? data.result.trim() : (data && typeof data.url === 'string' && /^https?:\/\//i.test(data.url.trim()) ? data.url.trim() : '')); // balasan { result:{ url } } (mis. Auralys V2): kirim link gambarnya
        if (ru) {
          try {
            const uu = new URL(ru);
            if (uu.protocol === 'https:' || uu.protocol === 'http:') return { ok: true, link: uu.href, data: {} };
          } catch { }
          return { ok: false, code: 502, error: 'Provider tidak mengembalikan gambar. Coba lagi.', retry: true };
        }
        const raw = data && typeof data.base64 === 'string' ? data.base64 : (data && typeof data.result === 'string' ? data.result : '');
        const b64 = raw.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
        const dm = /^data:(image\/(?:png|jpe?g|webp|gif));base64,/i.exec(raw.trim());
        const mm = data && /^image\/(png|jpe?g|webp|gif)$/i.test(String(data.mime || '')) ? String(data.mime).toLowerCase() : (dm ? dm[1].toLowerCase() : 'image/png');
        if (!b64 || !/^[A-Za-z0-9+/=]+$/.test(b64)) return { ok: false, code: 502, error: 'Provider tidak mengembalikan gambar. Coba lagi.', retry: true };
        if (b64.length > MAX_IMG_RAW * 1.34) return { ok: false, code: 502, error: 'Hasil gambar terlalu besar untuk ditampilkan (maksimal sekitar 3,2 MB).' };
        return { ok: true, link: 'data:' + mm + ';base64,' + b64, data: {} };
      }
      const dimg = findDataImage(data);
      if (dimg) {
        if (dimg.length > MAX_IMG_RAW * 1.34) return { ok: false, code: 502, error: 'Hasil gambar terlalu besar untuk ditampilkan (maksimal sekitar 3,2 MB).' };
        return { ok: true, link: dimg, data: stripDataImage(data, dimg) };
      }
      if (t.shape === 'tiktok') {
        const x = tiktok(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan video atau foto. Pastikan link TikTok publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcspotify') {
        const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
        const x = gcSpotify(data, /^[A-Za-z0-9.-]+(:\d+)?$/.test(host) ? 'https://' + host : '');
        if (!x) return { ok: false, code: 404, error: 'Lagu tidak ditemukan. Coba judul atau nama artis lain.' };
        return { ok: true, link: x.link, data: x.data, tracks: x.tracks };
      }
      if (t.shape === 'gcamsend' || t.shape === 'gcamverif') {
        const x = t.shape === 'gcamsend' ? gcAmSend(data) : gcAmVerif(data);
        if (!x) return { ok: false, code: 502, error: 'Balasan provider tidak dikenali. Coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'acam') {
        const x = acAm(data, input, t.type === 'email-link');
        if (!x) return { ok: false, code: 502, error: 'Balasan provider tidak dikenali. Coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'nxamsend' || t.shape === 'nxamverif') {
        const x = t.shape === 'nxamsend' ? nxAmSend(data, input) : nxAmVerif(data, input);
        if (!x) return { ok: false, code: 502, error: 'Balasan provider tidak dikenali. Coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'gcyoutube') {
        const x = gcYoutube(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan link unduhan. Pastikan video YouTube publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcamdata') {
        const x = gcAmData(data, input);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan data proyek. Pastikan link share Alight Motion benar dan publik, lalu coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'amfind') {
        const x = amFind(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan data video. Pastikan link TikTok publik, lalu coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'templateviral') {
        const x = templateViral(data);
        if (!x) return { ok: false, code: 502, error: 'Balasan provider tidak dikenali. Coba lagi sebentar lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'presetxml') {
        const x = presetXml(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan file XML. Pastikan link share preset Alight Motion benar dan masih aktif, lalu coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'acmlstalk') {
        const x = acMlStalk(data);
        if (!x) return { ok: false, code: 404, error: 'Akun Mobile Legends tidak ditemukan. Periksa User ID dan Zone ID lalu coba lagi.' };
        return { ok: true, link: null, data: x };
      }
      if (t.shape === 'acigstalk') {
        const x = acIgStalk(data);
        if (!x) return { ok: false, code: 404, error: 'Akun Instagram tidak ditemukan. Periksa username-nya lalu coba lagi.' };
        return { ok: true, link: null, data: x };
      }
      if (t.shape === 'acffstalk') {
        const x = acFfStalk(data);
        if (!x) return { ok: false, code: 404, error: 'Akun Free Fire tidak ditemukan. Periksa UID-nya lalu coba lagi.' };
        return { ok: true, link: null, data: x };
      }
      if (t.shape === 'actiktokstalk') {
        const x = acTiktokStalk(data);
        if (!x) return { ok: false, code: 404, error: 'Akun TikTok tidak ditemukan. Periksa username-nya lalu coba lagi.' };
        return { ok: true, link: null, data: x };
      }
      if (t.shape === 'acpinterest') {
        const x = acPinterest(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan foto atau video. Pastikan link pin Pinterest publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'amcari') {
        const x = amCari(data);
        if (!x) return { ok: false, code: 502, error: 'Balasan provider tidak dikenali. Coba lagi sebentar lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'reminivideo') {
        const x = reminiVideo(data);
        if (!x) return { ok: false, code: 502, error: 'Balasan provider tidak dikenali. Coba lagi sebentar lagi.', retry: true };
        if (x.failed) return { ok: false, code: 502, error: (x.data.info || 'Video gagal diproses oleh provider.') + ' Coba video lain atau lebih pendek (maks 120 detik, 100 MB).' };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'gcopengraph') {
        const x = gcOpenGraph(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan metadata Open Graph. Pastikan link situs benar dan bisa dibuka publik, lalu coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'gcprompt') {
        const x = gcPrompt(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan prompt. Pastikan link gambar publik dan langsung menuju file gambar, lalu coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'gcbypass') {
        const x = gcBypass(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan token. Cek link situs (dan site key bila diisi), lalu coba lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'gctiktok') {
        const x = gcTiktok(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan video. Pastikan link TikTok publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'nxkomik') {
        const x = nxKomik(data, input);
        if (!x) return { ok: false, code: 404, error: 'Komik tidak ditemukan. Coba judul lain atau ejaan yang berbeda.' };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcanime') {
        const x = gcAnime(data, input);
        if (!x) return { ok: false, code: 404, error: 'Anime tidak ditemukan. Coba judul lain atau ejaan yang berbeda.' };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcanimeongoing') {
        const x = gcAnimeOngoing(data, input);
        if (!x) return { ok: false, code: 404, error: 'Tidak ada anime tayang di halaman ini. Coba muat ulang atau kembali ke halaman pertama.' };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcanimecompleted') {
        const x = gcAnimeOngoing(data, input, true);
        if (!x) return { ok: false, code: 404, error: 'Tidak ada anime tamat di halaman ini. Coba muat ulang atau kembali ke halaman pertama.' };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcanimeepisode') {
        const x = gcAnimeEpisode(data, input);
        if (!x) {
          // Tampilkan alasan asli dari provider bila ada (mis. data.success:false + error), bukan hanya "data kosong".
          const dd = data && data.data && typeof data.data === 'object' && !Array.isArray(data.data) ? data.data : {};
          const pm = [dd.error, dd.message, dd.msg].find((v) => typeof v === 'string' && v.trim());
          const why = pm ? 'provider membalas \u201c' + pm.replace(/\s+/g, ' ').trim().slice(0, 160) + '\u201d.' : 'provider mengembalikan data kosong (tanpa judul, server, atau unduhan).';
          return { ok: false, code: 404, error: 'Episode belum bisa diambil: ' + why + ' Coba lagi sebentar, atau buka episodenya langsung di Otakudesu.' };
        }
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcanimebatch') {
        const x = gcAnimeBatch(data, input);
        if (!x) return { ok: false, code: 404, error: 'Batch belum bisa diambil: provider mengembalikan data kosong (tanpa judul atau link unduhan). Pastikan slug sama persis dengan bagian akhir link batch di Otakudesu, lalu coba lagi.' };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'acwavotech') {
        const rr = data && data.result && typeof data.result === 'object' && !Array.isArray(data.result) ? data.result : null;
        const target = rr && typeof rr.target === 'string' ? rr.target.trim() : '';
        let targetOk = false;
        try {
          const tu = new URL(target);
          targetOk = tu.protocol === 'https:' && /(^|\.)whatsapp\.com$/i.test(tu.hostname) && /^\/channel\/[A-Za-z0-9]{10,40}\/\d{1,12}\/?$/.test(tu.pathname);
        } catch { }
        if (data && data.status !== true) return { ok: false, code: 502, error: errText(data, 'Votech menolak permintaan.'), retry: true };
        if (!rr || !targetOk) return { ok: false, code: 502, error: 'Votech tidak mengembalikan tautan postingan yang valid. Periksa link dan nomor opsi, lalu coba lagi.' };
        // Hanya teruskan field yang diperlukan. Field quota/apikey provider tidak pernah dikirim ke browser.
        return {
          ok: true, link: null, data: {
            creator: String(data.creator || '').slice(0, 80),
            status: true,
            time: String(data.time || '').slice(0, 30),
            result: {
              target,
              option: String(rr.option === undefined ? (multi && multi.option || '') : rr.option).slice(0, 8),
              responseTime: String(rr.responseTime || '').slice(0, 30)
            }
          }
        };
      }
      if (t.shape === 'acambulk') {
        const rr = data && data.result && typeof data.result === 'object' && !Array.isArray(data.result) ? data.result : null;
        if (data && data.status !== true) return { ok: false, code: 502, error: errText(data, 'AmBulk menolak permintaan.'), retry: true };
        if (!rr || !Array.isArray(rr.accounts)) return { ok: false, code: 502, error: 'AmBulk mengembalikan format data yang tidak sesuai. Coba lagi atau hubungi developer.', retry: true };
        const safeText = (v, max = 240) => (typeof v === 'string' || typeof v === 'number') ? String(v).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '';
        const accounts = rr.accounts.slice(0, 50).map((a) => {
          if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
          let login_url = safeText(a.login_url, 1000);
          try {
            const u = new URL(login_url);
            if (u.protocol !== 'https:') login_url = '';
          } catch {
            login_url = '';
          }
          return {
            email: safeText(a.email, 254),
            account: safeText(a.account, 1000),
            type: safeText(a.type, 60),
            tier: safeText(a.tier, 80),
            planName: safeText(a.planName, 120),
            orderId: safeText(a.orderId, 120),
            validUntil: safeText(a.validUntil, 60),
            login_url
          };
        }).filter(Boolean);
        const count = (v) => Number.isFinite(Number(v)) ? Math.max(0, Math.min(10000, Math.floor(Number(v)))) : 0;
        // Whitelist field akun saja; quota, apikey, dan metadata sensitif provider tidak diteruskan.
        return {
          ok: true, link: null, data: {
            creator: safeText(data.creator, 80),
            status: true,
            time: safeText(data.time, 30),
            result: { requested: count(rr.requested), success: count(rr.success), accounts }
          }
        };
      }
      if (t.shape === 'acviuv2') {
        const rr = data && data.result && typeof data.result === 'object' && !Array.isArray(data.result) ? data.result : null;
        if (!data || data.status !== true || !rr) return { ok: false, code: 502, error: errText(data, 'Viu Premium menolak permintaan.'), retry: true };
        const safeText = (v, max = 240) => (typeof v === 'string' || typeof v === 'number') ? String(v).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max) : '';
        const number = (v) => Number.isFinite(Number(v)) ? Math.max(0, Math.min(1000000, Math.floor(Number(v)))) : 0;
        // Whitelist kredensial akun yang diminta. usage/quota/apikey tidak pernah diteruskan.
        return {
          ok: true, link: null, data: {
            status: true, result: {
              accountNumber: number(rr.accountNumber), planDuration: safeText(rr.planDuration, 80), password: safeText(rr.password, 500),
              packageStatus: safeText(rr.packageStatus, 180), phoneNumber: safeText(rr.phoneNumber, 40)
            }
          }
        };
      }
      if (t.shape === 'acmangaplus') {
        if (data && data.status === false) return { ok: false, code: 502, error: errText(data, 'Provider menolak permintaan.'), retry: true };
        const x = acMangaPlus(data, multi && multi.lang);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan daftar MangaPlus. Coba lagi sebentar lagi.', retry: true };
        return { ok: true, link: null, data: x.data };
      }
      if (t.shape === 'nxautotrace') {
        const x = nxAutotrace(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan hasil trace. Coba foto lain atau ulangi sebentar lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'nxampreset') {
        if (data && data.ok === false) return { ok: false, code: 502, error: errText(data, 'Provider menolak permintaan.'), retry: true };
        const x = nxAmPreset(data);
        if (!x) return { ok: false, code: 404, error: 'Tidak ada link preset di komentar atau bio video ini. Pastikan link TikTok publik dan ada komentar yang memuat link preset.' };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'nxtiktok') {
        const x = nxTiktok(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan link unduhan. Pastikan video TikTok publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcdailymotion') {
        const x = gcDailymotion(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan link unduhan. Pastikan video Dailymotion publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcsoundcloud') {
        const x = gcSoundcloud(data, input);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan data lagu. Pastikan link SoundCloud publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data, sc: x.sc };
      }
      if (t.shape === 'file') {
        const x = fileInfo(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan info file. Pastikan link Mediafire publik, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcgcstart') {
        const x = gcGcStart(data);
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan link verifikasi. Cek nomor (format +62...), lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'gcinstagram') {
        const x = gcInstagram(data) || aio(data); // bentuk lain (mis. carousel dengan kunci berbeda): pembaca umum
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan media. Pastikan link Instagram publik dan didukung, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      if (t.shape === 'aio') {
        const x = aio(data);
        if (x && t.noAuthor) delete x.data.penulis; // field author dari provider = nama API, bukan pembuat video
        if (!x) return { ok: false, code: 502, error: 'Provider tidak mengembalikan media. Pastikan link publik dan didukung, lalu coba lagi.', retry: true };
        return { ok: true, link: x.link, data: x.data };
      }
      // Tool pembuat gambar/video wajib menghasilkan link; tanpa itu dianggap gagal supaya koin dikembalikan
      if ((t.shape === 'image' || t.shape === 'video') && !findLink(data, null)) return { ok: false, code: 502, error: errText(data, 'Provider tidak mengembalikan hasil. Coba lagi.'), retry: true };
      return { ok: true, link: (t.type === 'email-link' || t.type === 'number') ? null : findLink(data, t.type === 'url' ? input : null), data };
    } catch (e) {
      const to = e && e.name === 'AbortError';
      return { ok: false, code: 504, error: to ? 'Provider terlalu lama merespons.' : 'Gagal menghubungi provider.', retry: true, transient: !to };
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    // Jalur utama, lalu jalur cadangan (tool.fallback, mis. AIO Nexa) bila provider utama gagal/diblokir.
    // Total waktu dijaga di bawah batas fungsi Vercel (45 detik).
    const T0 = Date.now(), BUDGET = 57000;
    let chain = [tool];
    // Jalur cadangan hanya dipakai bila kunci providernya ada (cfg.key tidak pernah ada, jadi dulu jalur ini tidak pernah aktif).
    const fb0 = tool.fallback && Object.prototype.hasOwnProperty.call(cfg.tools, tool.fallback) ? cfg.tools[tool.fallback] : null;
    const fb = fb0 && (fb0.nx ? (fb0.noKey || !!nxKey()) : fb0.gc ? !!cfg.gcKey : true) ? fb0 : null;
    if (fb) chain.push(fb);
    if (altCfg) { // GenCipta <-> NexaDev: hanya jalur yang kuncinya ada; yang terakhir berhasil dipakai lebih dulu
      chain = [tool, altCfg].filter((t) => (t.nx ? !!nxKey() : !!cfg.gcKey));
      if (chain.length > 1 && (await amPref()) === 'nx') chain.reverse();
    }
    let amvKey = '';
    const pid = (c) => c.v || (c.nx ? 'nx' : 'gc');
    if (xChain) { // jalur cadangan api-cloud (V1 -> V5 -> V3) setelah GenCipta/NexaDev; jalur yang mengirim email di langkah 1 dipakai lebih dulu di langkah 2
      chain = [...chain, ...xChain];
      try {
        amvKey = 'mt:amv2:' + require('crypto').createHash('sha256').update(String(input).toLowerCase()).digest('hex').slice(0, 24);
      } catch (e) {
        amvKey = '';
      }
      if (tid === 'am-verif' && amvKey && store.ready()) {
        try {
          const [pv] = await R.run([['GET', amvKey]]);
          const ix = chain.findIndex((c) => pid(c) === pv);
          if (ix > 0) chain = [chain[ix], ...chain.filter((_, n) => n !== ix)];
        } catch (e) { /* Redis bermasalah: pakai urutan bawaan */ }
      }
    }
    // Kegagalan sementara (HTTP 5xx / koneksi putus) diulang otomatis, tetapi hanya untuk tool yang aman diulang (t.retries).
    const run = async (t, minLeft, cap) => {
      let o = null;
      for (let n = 0; n <= Math.max(t.retries || 0, 3); n++) {
        const left = BUDGET - (Date.now() - T0);
        if (left < (n === 0 ? minLeft : 6000)) break;
        o = await attempt(t, Math.max(3000, Math.min(t.timeout || 25000, left, cap || 1e9)));
        // Blokir Cloudflare bersifat acak per permintaan dan permintaannya belum diproses provider, jadi aman diulang otomatis (maks. 3x) untuk semua tool
        if (o.ok || !((o.transient && n < (t.retries || 0)) || (o.cf && n < 3))) break;
        await new Promise((r) => setTimeout(r, o.cf ? 600 : 1200));
      }
      return o;
    };
    let out = null, first = null, wi = 0;
    for (let i = 0; i < chain.length; i++) {
      const o = await run(chain[i], i === 0 ? 0 : 8000, xChain ? (i < chain.length - 1 ? 16000 : 0) : (i === 0 && altCfg && chain.length > 1 ? 32000 : 0)); // jalur pertama dibatasi 32 dtk supaya jalur cadangan masih kebagian waktu
      if (!o) break;
      out = o;
      wi = i;
      if (out.ok || !out.retry) break;
      if (i === 0) first = out;
    }
    if (!out) {
      sMsg = 'Provider terlalu lama merespons';
      return fail(504, 'Provider terlalu lama merespons.');
    }
    if (!out.ok) {
      let msg = out.error;
      if (first && first !== out) msg = (first.error + ' Jalur cadangan juga gagal: ' + out.error).slice(0, 400);
      const raw = String(msg || '');
      { // pesan mentah dari provider (JSON, kode galat) diganti kalimat yang bisa dipahami pengguna; versi mentahnya tetap tercatat di statistik
        if (/QUOTA_EXCEEDED|Exceeded daily quota/i.test(raw)) msg = 'Kuota harian pengiriman email dari Alight Motion sedang habis. Ini batas dari pihak Alight Motion, bukan dari akunmu, dan berlaku untuk semua email. Coba lagi nanti atau besok. Koinmu tidak terpotong.';
        else if (/^\s*\{[\s\S]*\}\s*/.test(raw) && /"(error|message|code)"/.test(raw)) msg = 'Provider mengirim balasan galat. Coba lagi sebentar lagi. Koinmu tidak terpotong.';
      }
      if (out.retry) {
        sKind = 'e';
        sMsg = raw.slice(0, 160);
      } else sKind = 'r'; // retry = gangguan di sisi provider; selain itu hanya ditolak (input salah, hasil kosong)
      return fail(out.code, msg);
    }
    done = true;
    if (xChain && tid === 'am-send' && amvKey && store.ready()) {
      try {
        await R.run([['SET', amvKey, pid(chain[wi]), 'EX', '1800']]);
      } catch (e) { /* abaikan */ }
    }
    if (altCfg && chain.length > 1 && !chain[wi].ac) await amSetPref(chain[wi].nx ? 'nx' : 'gc');
    if (ckey) await tcache.set(ckey, { ok: true, link: out.link, data: out.data, tracks: out.tracks }, tool.cache);
    return res.status(200).json({ ok: true, link: out.link, data: out.data, tracks: out.tracks, credits: cr });
  } catch (e) {
    sMsg = 'Gagal menghubungi provider';
    report('tool.' + tid, e);
    return fail(504, 'Gagal menghubungi provider.');
  } finally {
    if (!done && sKind === 'e' && !(me && isOwner(me.email))) report('tool.' + tid, sMsg || 'provider error'); // kegagalan provider langsung terpantau
    if (!(me && isOwner(me.email))) await stats.record(tid, done ? 'o' : sKind, me && me.sub, sMsg); // statistik global; tes developer tidak dihitung
    if (reserved && !done) { // provider gagal / timeout / hasil ditolak: koin yang sudah dipotong dikembalikan
      try {
        await store.mutateUser(me.sub, (r) => {
          if (!r) return null;
          credits.refund(r, reserved, Date.now(), fromBonus, tid);
          return r;
        });
      }
      catch (e) {
        console.error('[refund]', e && e.message);
      }
    }
    // foto yang diunggah dari perangkat dihapus lagi setelah diproses
    // Hanya file di folder uploads/ pada host Blob yang boleh dihapus (bukan avatar/chat/data milik orang lain)
    const cands = multi ? Object.values(multi) : (tool.type === 'url' ? [input] : []);
    for (const c of cands) {
      let up = null;
      try {
        up = new URL(c);
      } catch (e) { /* bukan URL */ }
      if (blob && up && up.protocol === 'https:' && /\.public\.blob\.vercel-storage\.com$/.test(up.hostname) && /^\/uploads\/[^/]+$/.test(up.pathname)) {
        try {
          await blob.del(c);
        } catch (e) { /* abaikan */ }
      }
    }
  }
};

// Dipakai pengujian
module.exports._amPreset = nxAmPreset;
module.exports._amFind = amFind;
module.exports._presetXml = presetXml;
module.exports._templateViral = templateViral;
module.exports._amCari = amCari;
module.exports._parseAnimePage = parseAnimePage;
