/* Modul komunitas Malik Tools: Streak, Private Chat, Status. Semua data berasal dari API server. */
(function () {
  const api = async (action, query = {}, body = null) => {
    const qs = new URLSearchParams({ action, ...query }).toString();
    const res = await fetch('/api/social?' + qs, {
      method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'Tidak dapat terhubung ke server.');
    return data;
  };
  const escLine = (v) => esc(String(v == null ? '' : v)).replace(/\n/g, '<br>');
  const initials = (n) => esc((String(n || '?').trim()[0] || '?').toUpperCase());
  const avatar = (u, cls = '') => `<span class="sc-avatar ${cls}">${u && u.picture ? `<img src="${esc(u.picture)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : initials(u && (u.name || u.username))}</span>`;
  const stamp = (ts) => {
    const d = new Date(Number(ts) || Date.now());
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };
  const ago = (ts) => {
    const m = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 60000));
    if (m < 1) return 'Baru saja'; if (m < 60) return m + ' menit lalu';
    if (m < 1440) return Math.floor(m / 60) + ' jam lalu';
    return Math.floor(m / 1440) + ' hari lalu';
  };
  const toast = (root, text, tone = 'good') => {
    const el = root.querySelector('[data-sc-toast]'); if (!el) return;
    el.textContent = text; el.className = 'sc-toast ' + tone; el.hidden = false;
    clearTimeout(el._hide); el._hide = setTimeout(() => { el.hidden = true; }, 3800);
  };
  const errorBox = (root, text) => {
    const el = root.querySelector('[data-sc-error]'); if (el) { el.textContent = text; el.hidden = !text; }
  };
  const needsLogin = () => !AUTH.user;
  const loginPanel = () => `<div class="sc-login"><b>Masuk untuk menggunakan fitur komunitas</b><p>Streak, Private Chat, dan Status terhubung ke akun Malik Tools kamu.</p><a class="btn primary" href="/profil">Masuk / Daftar</a></div>`;
  const wrapper = (ic, title, desc, body) => shell(title, hero(ic, title, desc) + body + `<p class="sc-toast" data-sc-toast hidden role="status"></p><p class="msg bad" data-sc-error hidden role="alert"></p>`);

  PAGES.streak = {
    title: 'Daily Streak',
    html: () => wrapper('streak', 'Daily Streak & Coin Rewards', 'Jaga aktivitas harianmu dan kumpulkan koin dari milestone streak.', needsLogin() ? loginPanel() : `
      <section class="sc-streak-head"><div class="sc-fire">🔥</div><div><small>STREAK SAAT INI</small><div class="sc-streak-num" id="sc-streak-num">— <span>hari</span></div><p id="sc-streak-caption">Memuat aktivitas...</p></div><div class="sc-best"><small>TERBAIK</small><b id="sc-best">—</b></div></section>
      <div class="sc-stats"><div><small>Saldo koin</small><b id="sc-coin">—</b></div><div><small>Check-in hari ini</small><b id="sc-done">—</b></div></div>
      <button class="primary sc-checkin" id="sc-checkin" type="button">🔥 Klaim streak hari ini</button>
      <section class="sc-card"><div class="sc-card-title"><b>Kalender aktivitas</b><small>35 hari terakhir · WIB</small></div><div class="sc-cal-legend"><span><i class="on"></i>Aktif</span><span><i></i>Belum aktif</span></div><div class="sc-calendar" id="sc-calendar" aria-label="Kalender aktivitas harian"></div></section>
      <section class="sc-card"><div class="sc-card-title"><b>Hadiah milestone</b><small>Koin bonus</small></div><div class="sc-milestones" id="sc-milestones"></div></section>
      <section class="sc-card"><div class="sc-card-title"><b>Riwayat reward</b><small>30 terakhir</small></div><div id="sc-rewards" class="sc-rewards"><p class="sub">Memuat riwayat...</p></div></section>`),
    init: (r) => {
      if (needsLogin()) return;
      let busy = false;
      const load = async () => {
        try {
          const j = await api('streak');
          const $s = (id) => r.querySelector('#' + id);
          $s('sc-streak-num').innerHTML = `${nf(j.streak)} <span>hari</span>`;
          $s('sc-best').textContent = nf(j.best);
          $s('sc-coin').textContent = (j.credit && j.credit.unlimited ? '∞' : nf(j.credit && j.credit.coins != null ? j.credit.coins : 0)) + ' 🪙';
          $s('sc-done').textContent = j.todayDone ? 'Sudah' : 'Belum';
          $s('sc-streak-caption').textContent = j.todayDone ? 'Mantap! Aktivitas hari ini sudah tercatat.' : 'Check-in hari ini agar streak tetap berlanjut.';
          const active = new Set(j.activity || []), dates = [];
          const now = new Date(), parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
          const pp = Object.fromEntries(parts.map(x => [x.type, x.value]));
          const today = `${pp.year}-${pp.month}-${pp.day}`;
          const base = new Date(today + 'T12:00:00Z');
          for (let i = 34; i >= 0; i--) { const d = new Date(base); d.setUTCDate(d.getUTCDate() - i); dates.push(d.toISOString().slice(0, 10)); }
          $s('sc-calendar').innerHTML = dates.map(d => `<span class="sc-day${active.has(d) ? ' active' : ''}${d === today ? ' today' : ''}" title="${d}${active.has(d) ? ' · Aktif' : ''}"><small>${d.slice(8)}</small><i>${active.has(d) ? '✓' : ''}</i></span>`).join('');
          const ms = j.milestones || {};
          $s('sc-milestones').innerHTML = Object.entries(ms).map(([days, coins]) => `<div class="sc-ms${j.streak >= Number(days) ? ' reached' : ''}"><b>${days} hari</b><span>+${nf(coins)} koin</span><small>${j.streak >= Number(days) ? 'Tercapai' : 'Target streak'}</small></div>`).join('');
          const rows = j.rewards || [];
          $s('sc-rewards').innerHTML = rows.length ? rows.map(x => `<div class="sc-reward-row"><span class="sc-reward-icon">🪙</span><div><b>Streak ${nf(x.streak)} hari</b><small>${esc(x.date)} · ${x.bonus ? 'Bonus milestone +' + nf(x.bonus) : 'Reward harian'}</small></div><strong>+${nf(x.total)}</strong></div>`).join('') : '<p class="sc-empty">Belum ada reward. Klaim streak pertamamu hari ini!</p>';
          $s('sc-checkin').disabled = !!j.todayDone;
          $s('sc-checkin').textContent = j.todayDone ? '✓ Streak hari ini sudah diklaim' : '🔥 Klaim streak hari ini';
        } catch (e) { errorBox(r, e.message); }
      };
      r.querySelector('#sc-checkin').onclick = async () => {
        if (busy) return; busy = true; const b = r.querySelector('#sc-checkin'); b.disabled = true;
        try {
          const j = await api('', {}, { op: 'checkin' });
          if (j.duplicate) toast(r, 'Streak hari ini sudah pernah diklaim.', '');
          else {
            toast(r, j.reward && j.reward.total ? `🔥 Streak ${j.streak} hari! +${nf(j.reward.total)} koin berhasil ditambahkan.` : 'Streak hari ini berhasil dicatat!');
            const panel = r.querySelector('.sc-streak-head'); if (panel && !matchMedia('(prefers-reduced-motion: reduce)').matches) { panel.classList.remove('pop'); void panel.offsetWidth; panel.classList.add('pop'); }
          }
          await load();
        } catch (e) { errorBox(r, e.message); b.disabled = false; }
        finally { busy = false; }
      };
      load();
    }
  };

  PAGES.dm = {
    title: 'Private Chat',
    html: () => wrapper('dm', 'Private Chat', 'Percakapan pribadi antar pengguna Malik Tools.', needsLogin() ? loginPanel() : `
      <div class="sc-dm"><aside class="sc-dm-side" id="sc-dm-side"><form class="sc-search" id="sc-search"><input id="sc-search-q" type="search" minlength="2" maxlength="20" placeholder="Cari username..." autocomplete="off"><button type="submit" aria-label="Cari">⌕</button></form><div id="sc-search-results" class="sc-search-results"></div><div class="sc-list-title">Percakapan</div><div id="sc-threads" class="sc-threads"><p class="sc-empty">Memuat percakapan...</p></div></aside>
      <section class="sc-dm-chat" id="sc-dm-chat"><div class="sc-chat-placeholder"><span>💬</span><b>Pilih percakapan</b><p>Cari username untuk memulai chat pribadi.</p></div></section></div>
      <div class="sc-privacy-note">🔒 Pesan hanya dapat dibaca oleh dua akun yang terlibat. Pesan teks dan emoji didukung. <button type="button" class="sc-enable-notif" data-enable-notifications>Aktifkan notifikasi</button></div>`),
    init: (r) => {
      if (needsLogin()) return;
      let selected = '', peer = null, timer = null, firstLoad = true, seenIds = new Set(), lastUnread = 0, firstThreads = true;
      const side = r.querySelector('#sc-dm-side'), chat = r.querySelector('#sc-dm-chat');
      const threadLoad = async () => {
        const j = await api('threads');
        const threads = j.threads || [];
        const unreadNow = threads.reduce((sum, t) => sum + (Number(t.unread) || 0), 0);
        if (!firstThreads && unreadNow > lastUnread) toast(r, 'Ada pesan pribadi baru.');
        firstThreads = false; lastUnread = unreadNow;
        r.querySelector('#sc-threads').innerHTML = threads.length ? threads.map(t => `<button type="button" class="sc-thread${selected === t.user.username ? ' selected' : ''}" data-open-chat="${esc(t.user.username)}">${avatar(t.user)}<span class="sc-thread-info"><b>${esc(t.user.name)} <small>@${esc(t.user.username)}</small></b><small>${esc(t.lastText || 'Mulai percakapan')}</small></span>${t.unread ? `<i class="sc-unread">${Math.min(99, t.unread)}</i>` : ''}<em class="sc-online${t.user.online ? ' yes' : ''}"></em></button>`).join('') : '<p class="sc-empty">Belum ada percakapan. Cari username untuk memulai.</p>';
      };
      const showChat = (p) => {
        peer = p; selected = p.username; side.classList.add('mobile-hide');
        chat.innerHTML = `<header class="sc-chat-head"><button type="button" class="sc-back" data-chat-back aria-label="Kembali">‹</button>${avatar(p)}<span><b>${esc(p.name)}</b><small>@${esc(p.username)} · <i class="sc-online${p.online ? ' yes' : ''}"></i> ${p.online ? 'Online' : 'Offline'}</small></span><button type="button" class="sc-delete-thread" data-delete-thread="${esc(p.username)}" title="Hapus percakapan">⋯</button></header><div class="sc-messages" id="sc-messages" aria-live="polite"><p class="sc-empty">Memuat pesan...</p></div><form class="sc-compose" id="sc-compose"><div class="sc-emoji-row"><button type="button" data-emoji="😀">😀</button><button type="button" data-emoji="❤️">❤️</button><button type="button" data-emoji="😂">😂</button><button type="button" data-emoji="🔥">🔥</button><button type="button" data-emoji="👍">👍</button></div><div class="sc-compose-row"><textarea id="sc-message" rows="1" maxlength="1500" placeholder="Tulis pesan..." aria-label="Tulis pesan"></textarea><button class="primary" type="submit" aria-label="Kirim pesan">➤</button></div></form>`;
        loadMessages(true).catch(e => errorBox(r, e.message)); threadLoad().catch(() => {});
      };
      const renderMessages = (msgs, forceBottom) => {
        const box = chat.querySelector('#sc-messages'); if (!box) return;
        const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 90;
        const html = msgs.length ? msgs.map(m => `<div class="sc-message ${m.mine ? 'mine' : 'theirs'}" data-message-id="${esc(m.id)}"><div class="sc-bubble">${escLine(m.text)}${m.mine ? `<button type="button" class="sc-msg-del" data-delete-message="${esc(m.id)}" data-peer="${esc(peer.username)}" aria-label="Hapus pesan">×</button>` : ''}</div><small>${stamp(m.ts)}${m.mine ? `<span class="sc-ticks ${m.delivery === 'read' ? 'read' : ''}" title="${m.delivery === 'read' ? 'Dibaca' : m.delivery === 'delivered' ? 'Terkirim' : 'Terkirim ke server'}">${m.delivery === 'read' ? '✓✓' : m.delivery === 'delivered' ? '✓✓' : '✓'}</span>` : ''}</small></div>`).join('') : '<p class="sc-empty">Belum ada pesan. Sapa dulu 👋</p>';
        if (box.innerHTML !== html) box.innerHTML = html;
        if (forceBottom || nearBottom) box.scrollTop = box.scrollHeight;
      };
      const loadMessages = async (force = false) => {
        if (!peer || RH() !== 'dm') return;
        const j = await api('messages', { with: peer.username });
        const msgs = j.messages || [];
        if (!firstLoad) {
          const incoming = msgs.filter(m => !m.mine && !seenIds.has(m.id));
          if (incoming.length && document.hidden && 'Notification' in window && Notification.permission === 'granted') new Notification('Pesan baru dari @' + peer.username, { body: incoming[incoming.length - 1].text.slice(0, 100), icon: peer.picture || '/icon-192.png' });
        }
        seenIds = new Set(msgs.map(m => m.id)); firstLoad = false;
        renderMessages(msgs, force); peer = j.peer || peer;
      };
      const openByName = async (username) => {
        try {
          const found = await api('search', { q: username });
          const p = (found.users || []).find(x => x.username === username);
          if (!p) throw new Error('Pengguna tidak ditemukan.');
          firstLoad = true; seenIds.clear(); showChat(p);
        } catch (e) { toast(r, e.message, 'bad'); }
      };
      const search = async (q) => {
        const box = r.querySelector('#sc-search-results'); if (q.length < 2) { box.innerHTML = ''; return; }
        try {
          const j = await api('search', { q });
          box.innerHTML = (j.users || []).length ? j.users.map(u => `<button type="button" class="sc-search-user" data-open-chat="${esc(u.username)}">${avatar(u)}<span><b>${esc(u.name)}</b><small>@${esc(u.username)}</small></span><i class="sc-online${u.online ? ' yes' : ''}"></i></button>`).join('') : '<p class="sc-empty">Username tidak ditemukan.</p>';
        } catch (e) { box.innerHTML = `<p class="sc-empty">${esc(e.message)}</p>`; }
      };
      r.querySelector('#sc-search').onsubmit = (e) => { e.preventDefault(); search(r.querySelector('#sc-search-q').value.trim().replace(/^@/, '').toLowerCase()); };
      r.querySelector('#sc-search-q').oninput = (e) => { clearTimeout(r._searchTimer); r._searchTimer = setTimeout(() => search(e.target.value.trim().replace(/^@/, '').toLowerCase()), 300); };
      r.addEventListener('click', async (e) => {
        const open = e.target.closest('[data-open-chat]'), back = e.target.closest('[data-chat-back]'), delMsg = e.target.closest('[data-delete-message]'), delThread = e.target.closest('[data-delete-thread]'), emoji = e.target.closest('[data-emoji]'), enableNotif = e.target.closest('[data-enable-notifications]');
        if (enableNotif) { if (!('Notification' in window)) toast(r, 'Browser ini tidak mendukung notifikasi.', 'bad'); else { const permission = await Notification.requestPermission(); toast(r, permission === 'granted' ? 'Notifikasi pesan berhasil diaktifkan.' : 'Izin notifikasi belum diberikan.', permission === 'granted' ? 'good' : 'bad'); } }
        if (open) { openByName(open.dataset.openChat); }
        if (back) { side.classList.remove('mobile-hide'); chat.innerHTML = '<div class="sc-chat-placeholder"><span>💬</span><b>Pilih percakapan</b><p>Cari username untuk memulai chat pribadi.</p></div>'; selected = ''; peer = null; threadLoad().catch(() => {}); }
        if (emoji) { const t = chat.querySelector('#sc-message'); if (t) { t.value += emoji.dataset.emoji; t.focus(); } }
        if (delMsg && confirm('Hapus pesan ini?')) { try { await api('', {}, { op: 'delete-message', with: delMsg.dataset.peer, id: delMsg.dataset.deleteMessage }); await loadMessages(true); } catch (x) { toast(r, x.message, 'bad'); } }
        if (delThread && confirm('Hapus percakapan dari daftar kamu? Pesan lawan bicara tidak ikut dihapus.')) { try { await api('', {}, { op: 'delete-thread', with: delThread.dataset.deleteThread }); peer = null; selected = ''; side.classList.remove('mobile-hide'); chat.innerHTML = '<div class="sc-chat-placeholder"><span>💬</span><b>Percakapan dihapus</b><p>Pilih pengguna untuk memulai lagi.</p></div>'; await threadLoad(); } catch (x) { toast(r, x.message, 'bad'); } }
      });
      r.addEventListener('submit', async (e) => {
        if (e.target.id !== 'sc-compose') return; e.preventDefault();
        const input = e.target.querySelector('#sc-message'), text = input.value.trim(); if (!text || !peer) return;
        const b = e.target.querySelector('button[type="submit"]'); b.disabled = true;
        try { await api('', {}, { op: 'send', to: peer.username, text }); input.value = ''; await loadMessages(true); await threadLoad(); }
        catch (x) { toast(r, x.message, 'bad'); }
        finally { b.disabled = false; input.focus(); }
      });
      const init = async () => {
        try { await threadLoad(); } catch (e) { errorBox(r, e.message); }
        timer = setInterval(async () => {
          if (RH() !== 'dm' || !r.isConnected) { clearInterval(timer); return; }
          try { await threadLoad(); if (peer) await loadMessages(false); } catch (e) { /* polling berikutnya mencoba lagi */ }
        }, 2800);
      };
      init();
    }
  };

  PAGES.status = {
    title: 'Status',
    html: () => wrapper('status', 'Status Pengguna', 'Bagikan kabar melalui teks, foto, atau video. Status hilang otomatis setelah 24 jam.', needsLogin() ? loginPanel() : `
      <section class="sc-card sc-status-compose"><div class="sc-card-title"><b>Buat status</b><small>Terlihat oleh pengguna login</small></div><textarea id="sc-status-text" maxlength="500" rows="3" placeholder="Apa yang sedang kamu pikirkan? (maks. 500 karakter)"></textarea><div class="sc-status-actions"><label class="btn" for="sc-status-file">＋ Foto / Video</label><input id="sc-status-file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" hidden><span id="sc-status-file-name">Tidak ada media dipilih</span><button class="primary" id="sc-status-post" type="button">Bagikan status</button></div><p class="hint">Maksimal 4,4 MB per file. Foto JPG, PNG, WebP; video MP4, MOV, WebM.</p><div id="sc-status-preview"></div></section>
      <section class="sc-card"><div class="sc-card-title"><b>Status terbaru</b><button type="button" class="sc-refresh" id="sc-status-refresh">↻ Muat ulang</button></div><div id="sc-status-feed" class="sc-status-feed"><p class="sc-empty">Memuat status...</p></div></section>
      <div id="sc-story-view" class="sc-story-view" hidden role="dialog" aria-modal="true" aria-label="Lihat status"></div>`),
    init: (r) => {
      if (needsLogin()) return;
      let statuses = [], chosenFile = null, activeStatus = null, feedTimer = null, previewUrl = '';
      const fmtLeft = (ts) => { const h = Math.max(0, Math.ceil((Number(ts) - Date.now()) / 3600000)); return h + ' jam lagi'; };
      const load = async () => {
        try {
          const j = await api('statuses'); statuses = j.statuses || [];
          const feed = r.querySelector('#sc-status-feed');
          feed.innerHTML = statuses.length ? statuses.map(s => `<article class="sc-story-card"><div class="sc-story-author">${avatar(s.author)}<div><b>${esc(s.author.name)} <small>@${esc(s.author.username)}</small></b><small>${ago(s.createdAt)} · ${fmtLeft(s.expiresAt)}</small></div><span class="sc-seen ${s.viewed ? 'seen' : 'new'}">${s.author.username === AUTH.user.username ? 'Status saya' : s.viewed ? 'Dilihat' : 'Baru'}</span></div><button type="button" class="sc-story-open" data-view-status="${esc(s.id)}">${s.media ? (s.kind === 'video' ? '<span class="sc-media-thumb">▶ VIDEO</span>' : `<img src="${esc(s.media)}" loading="lazy" alt="Foto status">`) : `<span class="sc-text-thumb">${esc(s.text || 'Status')}</span>`}${s.text && s.media ? `<span class="sc-story-caption">${esc(s.text)}</span>` : ''}</button><div class="sc-story-foot"><span>◉ ${nf(s.viewerCount)} dilihat</span>${s.author.username === AUTH.user.username ? `<button type="button" data-delete-status="${esc(s.id)}">Hapus status</button>` : ''}</div></article>`).join('') : '<p class="sc-empty">Belum ada status. Jadilah yang pertama berbagi!</p>';
        } catch (e) { errorBox(r, e.message); }
      };
      const closeViewer = () => { const box = r.querySelector('#sc-story-view'); box.hidden = true; box.innerHTML = ''; activeStatus = null; };
      const openViewer = async (s) => {
        activeStatus = s;
        try { await api('', {}, { op: 'status-view', id: s.id }); } catch (e) { toast(r, e.message, 'bad'); return; }
        const own = s.author.username === AUTH.user.username;
        if (own) { try { const fresh = await api('statuses'); const latest = (fresh.statuses || []).find(x => x.id === s.id); if (latest) { s.viewers = latest.viewers; s.viewerCount = latest.viewerCount; } } catch (e) {} }
        const media = s.media ? (s.kind === 'video' ? `<video src="${esc(s.media)}" controls autoplay playsinline></video>` : `<img src="${esc(s.media)}" alt="Foto status">`) : '';
        const viewers = own ? `<section class="sc-viewers"><b>◉ ${nf(s.viewerCount)} dilihat</b>${(s.viewers || []).map(v => `<span>${avatar(v)} ${esc(v.name)} <small>@${esc(v.username)}</small></span>`).join('') || '<small>Belum ada yang melihat.</small>'}</section>` : '';
        const box = r.querySelector('#sc-story-view');
        box.innerHTML = `<div class="sc-story-modal"><header>${avatar(s.author)}<span><b>${esc(s.author.name)}</b><small>@${esc(s.author.username)} · ${ago(s.createdAt)}</small></span><button type="button" data-close-story aria-label="Tutup">×</button></header><div class="sc-story-content">${media}${s.text ? `<p>${escLine(s.text)}</p>` : ''}</div>${viewers}<footer><span>${fmtLeft(s.expiresAt)}</span>${own ? `<button type="button" data-delete-status="${esc(s.id)}">Hapus status</button>` : ''}</footer></div>`;
        box.hidden = false;
      };
      const postStatus = async () => {
        const text = r.querySelector('#sc-status-text').value.trim(), b = r.querySelector('#sc-status-post');
        if (!text && !chosenFile) { toast(r, 'Tulis teks atau pilih foto/video.', 'bad'); return; }
        b.disabled = true; b.textContent = 'Mengunggah...';
        try {
          let media = '', kind = '';
          if (chosenFile) {
            if (chosenFile.size > 4.4 * 1024 * 1024) throw new Error('Ukuran file melebihi batas 4,4 MB.');
            const isImage = /^image\/(jpeg|png|webp)$/.test(chosenFile.type), isVideo = /^video\/(mp4|quicktime|webm)$/.test(chosenFile.type);
            if (!isImage && !isVideo) throw new Error('Format file tidak didukung.');
            const up = await fetch('/api/upload', { method: 'POST', credentials: 'same-origin', headers: { 'x-upload-purpose': 'status', 'Content-Type': 'application/octet-stream' }, body: chosenFile });
            const uj = await up.json().catch(() => ({})); if (!up.ok || !uj.ok) throw new Error(uj.error || 'Gagal mengunggah media.');
            media = uj.url; kind = isVideo ? 'video' : 'image';
          }
          await api('', {}, { op: 'status-create', text, media, kind });
          r.querySelector('#sc-status-text').value = ''; r.querySelector('#sc-status-file').value = ''; r.querySelector('#sc-status-file-name').textContent = 'Tidak ada media dipilih'; r.querySelector('#sc-status-preview').innerHTML = ''; if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = ''; chosenFile = null;
          toast(r, 'Status berhasil dibagikan. Status akan hilang dalam 24 jam.'); await load();
        } catch (e) { toast(r, e.message, 'bad'); }
        finally { b.disabled = false; b.textContent = 'Bagikan status'; }
      };
      r.querySelector('#sc-status-file').onchange = (e) => {
        chosenFile = e.target.files && e.target.files[0] || null;
        const label = r.querySelector('#sc-status-file-name'), preview = r.querySelector('#sc-status-preview');
        if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = '';
        if (!chosenFile) { label.textContent = 'Tidak ada media dipilih'; preview.innerHTML = ''; return; }
        label.textContent = chosenFile.name;
        if (chosenFile.size > 4.4 * 1024 * 1024) { toast(r, 'Ukuran file melebihi batas 4,4 MB.', 'bad'); e.target.value = ''; chosenFile = null; label.textContent = 'Tidak ada media dipilih'; return; }
        previewUrl = URL.createObjectURL(chosenFile); const url = previewUrl; preview.innerHTML = chosenFile.type.startsWith('video/') ? `<video src="${url}" controls muted playsinline></video>` : `<img src="${url}" alt="Pratinjau status">`;
      };
      r.querySelector('#sc-status-post').onclick = postStatus;
      r.querySelector('#sc-status-refresh').onclick = load;
      r.addEventListener('click', async (e) => {
        const view = e.target.closest('[data-view-status]'), close = e.target.closest('[data-close-story]'), del = e.target.closest('[data-delete-status]');
        if (view) { const s = statuses.find(x => x.id === view.dataset.viewStatus); if (s) openViewer(s); }
        if (close) closeViewer();
        if (del && confirm('Hapus status ini?')) {
          try { await api('', {}, { op: 'status-delete', id: del.dataset.deleteStatus }); closeViewer(); toast(r, 'Status berhasil dihapus.'); await load(); }
          catch (x) { toast(r, x.message, 'bad'); }
        }
      });
      r.querySelector('#sc-story-view').addEventListener('click', e => { if (e.target.id === 'sc-story-view') closeViewer(); });
      r.addEventListener('keydown', e => { if (e.key === 'Escape') closeViewer(); });
      load();
      feedTimer = setInterval(() => { if (RH() !== 'status' || !r.isConnected) { clearInterval(feedTimer); if (previewUrl) URL.revokeObjectURL(previewUrl); previewUrl = ''; return; } if (!document.hidden) load(); }, 12000);
    }
  };
})();
