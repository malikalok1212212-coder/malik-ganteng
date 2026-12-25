/* Modul Daily Streak, Private Chat (#dm) dan Status (#status). Dimuat lazy oleh core.js (PAGE_MOD). Backend: /api/social (api/_social.js).
   Realtime memakai polling ringan (versi percakapan, ~2,5 dtk saat layar terbuka) karena Vercel serverless tidak mendukung WebSocket. */
(function () {
'use strict';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const qs = (o) => Object.entries(o || {}).filter((x) => x[1] !== undefined && x[1] !== null && x[1] !== '').map((x) => encodeURIComponent(x[0]) + '=' + encodeURIComponent(x[1])).join('&');
async function api(a, o) {
  o = o || {};
  try {
    const r = await fetch('/api/social?a=' + a + (o.q ? '&' + qs(o.q) : ''), { method: o.b ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: o.b ? JSON.stringify(o.b) : undefined });
    return await r.json();
  } catch (e) { return { ok: false, error: 'Tidak bisa terhubung ke server.' }; }
}
let initP = null;
const ready = () => initP || (initP = api('init').then((j) => { if (!j.ok) initP = null; return j; }));

/* ---------- util tampilan ---------- */
const ICO = {
  back: '<path d="M15 6l-6 6 6 6"/>', send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', more: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', reply: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 016 6v3"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 012-2h9"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/>', chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>', home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>', adduser: '<circle cx="10" cy="8" r="4"/><path d="M3 20c.8-4 3.5-6 7-6M18 14v6M15 17h6"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', ring: '<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="3.5"/>', block: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>'
};
const RX = ['👍', '❤️', '😂', '😮', '😢', '🙏'], SRX = ['❤️', '😂', '😮', '😢', '🙏', '🔥', '👍']; // sama dengan REACTS di api/_dm.js dan api/_story.js
const ic = (k) => svg(ICO[k]);
/* Hub Chat: tab bawah Chat / Status / Profil dan baris Global Chat yang selalu di paling atas daftar. */
const hubTabs = (on) => `<nav class="sx-tabs hub" aria-label="Chat, Status, Profil">${[['dm', 'Chat', 'chat', '/dm'], ['status', 'Status', 'ring', '/status'], ['profil', 'Profil', 'user', '/profil']].map((x) => `<a href="${x[3]}" data-hub="${x[0]}"${x[0] === on ? ' aria-current="page"' : ''}>${ic(x[2])}<span>${x[1]}</span></a>`).join('')}</nav>`;
const globRow = () => `<button type="button" class="sx-row sx-glob" data-g="1"><span class="sx-av sx-gav" style="--c:#fbbf24">${ic('globe')}</span><span class="sx-rm"><span class="sx-rt"><b>Global Chat</b></span><span class="sx-rs"><span>Semua pengguna ada di sini</span></span></span></button>`;
const COL = ['#fbbf24', '#8f9aff', '#4fd69a', '#ffc83d', '#5cd0d8', '#ff8fb8', '#ff9a4d'];
const hue = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return COL[h % COL.length]; };
const av = (p, cls) => `<span class="sx-av ${cls || ''}" style="--c:${hue(p.h)}"><b>${esc(String(p.name || p.h || '?').charAt(0).toUpperCase())}</b>${p.pic && /^https:\/\//.test(p.pic) ? `<img src="${esc(p.pic)}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">` : ''}${p.online ? '<i class="on" title="online"></i>' : ''}</span>`;
const hm = (ts) => new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace('.', ':');
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const dayLbl = (ts) => { const n = Date.now(); return sameDay(ts, n) ? 'Hari ini' : sameDay(ts, n - 864e5) ? 'Kemarin' : new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
const stamp = (ts) => (sameDay(ts, Date.now()) ? hm(ts) : sameDay(ts, Date.now() - 864e5) ? 'Kemarin' : new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
const ago = (ts) => { const s = Math.max(0, (Date.now() - ts) / 1000); return s < 60 ? 'baru saja' : s < 3600 ? Math.floor(s / 60) + ' mnt lalu' : s < 86400 ? Math.floor(s / 3600) + ' jam lalu' : Math.floor(s / 86400) + ' hari lalu'; };
const seenLbl = (p) => (p && p.online ? 'online' : p && p.seen ? 'terakhir dilihat ' + ago(p.seen) : 'offline');
const fmtMsg = (t) => esc(t).replace(/(https?:\/\/[^\s<]+)/g, (u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u.length > 38 ? u.slice(0, 36) + '…' : u}</a>`).replace(/\n/g, '<br>');
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const dateLbl = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? +m[3] + ' ' + MONTHS[+m[2] - 1].slice(0, 3) + ' ' + m[1] : ''; };

function toast(msg, kind) {
  const old = document.querySelector('.sx-toast'); if (old) old.remove();
  const t = document.createElement('div'); t.className = 'sx-toast ' + (kind || ''); t.setAttribute('role', 'status'); t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 2800); setTimeout(() => t.remove(), 3200);
}
const gate = (t) => `<section class="sx"><div class="sx-empty"><div class="sx-eic">🔒</div><h3>${esc(t)}</h3><p>Masuk dulu lewat Profil untuk memakai fitur ini.</p><a class="sx-btn" href="/profil">Buka Profil</a></div></section>`;
const errBox = (m, retry) => `<div class="sx-empty"><div class="sx-eic">⚠️</div><h3>Gagal memuat</h3><p>${esc(m || 'Coba lagi.')}</p><button type="button" class="sx-btn" data-retry="${retry || 1}">Coba lagi</button></div>`;
const loadBox = (t) => skelHtml('rows');

// Lembar bawah generik. items = [{k, label, danger, icon}] -> memanggil on(k)
function sheet(title, items, on, top) {
  const d = document.createElement('div'); d.className = 'sx-sheet'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', title || 'Menu');
  d.innerHTML = `<div class="sx-sb"></div><div class="sx-sp"><i class="grab" aria-hidden="true"></i>${title ? `<h3>${esc(title)}</h3>` : ''}${top ? `<div class="sx-rxrow">${top}</div>` : ''}${items.map((x) => `<button type="button" data-k="${x.k}" class="${x.danger ? 'dg' : ''}">${x.icon ? ic(x.icon) : ''}<span>${esc(x.label)}</span></button>`).join('')}<button type="button" data-k="" class="cn">Batal</button></div>`;
  const kd = (e) => { if (e.key === 'Escape') close(); }, close = () => { d.classList.add('out'); document.removeEventListener('keydown', kd); setTimeout(() => d.remove(), 180); };
  d.onclick = (e) => { if (e.target.classList.contains('sx-sb')) return close(); const re = e.target.closest('button[data-e]'); if (re) { close(); on('e:' + re.dataset.e); return; } const b = e.target.closest('button[data-k]'); if (!b) return; close(); if (b.dataset.k) on(b.dataset.k); };
  document.addEventListener('keydown', kd); document.body.appendChild(d); const f = d.querySelector('button'); if (f) f.focus();
  return { close };
}

/* ============================ STREAK ============================ */
const TIERS = [['1-6', 1], ['7-13', 2], ['14-29', 3], ['30-59', 4], ['60+', 5]];
function calHtml(cal, today) {
  const [y, m] = cal.month.split('-').map(Number), tY = +today.slice(0, 4), tM = +today.slice(5, 7), tD = +today.slice(8, 10);
  let cells = ''; for (let i = 0; i < cal.first; i++) cells += '<i class="e"></i>';
  for (let d = 1; d <= cal.length; d++) {
    const c = cal.claimed.includes(d), t = y === tY && m === tM && d === tD, f = y > tY || (y === tY && (m > tM || (m === tM && d > tD)));
    cells += `<i class="${c ? 'c' : ''}${t ? ' t' : ''}${f ? ' f' : ''}" title="${d} ${MONTHS[m - 1]} ${y}${c ? ' · streak diklaim' : ''}">${c ? '🔥' : d}</i>`;
  }
  const atNow = y > tY || (y === tY && m >= tM), atMin = y <= 2024 && m <= 1;
  return `<div class="sx-calh"><button type="button" class="sx-ic" data-m="-1" aria-label="Bulan sebelumnya"${atMin ? ' disabled' : ''}>${ic('left')}</button><b>${MONTHS[m - 1]} ${y}</b><button type="button" class="sx-ic" data-m="1" aria-label="Bulan berikutnya"${atNow ? ' disabled' : ''}>${ic('right')}</button></div><div class="sx-cal"><span>Min</span><span>Sen</span><span>Sel</span><span>Rab</span><span>Kam</span><span>Jum</span><span>Sab</span>${cells}</div>`;
}
function confetti(host) {
  const cols = ['#ffc83d', '#fbbf24', '#4fd69a', '#5cd0d8', '#ff8fb8', '#8f9aff']; let h = '';
  for (let i = 0; i < 42; i++) h += `<i style="left:${Math.round(Math.random() * 100)}%;--d:${(Math.random() * .7).toFixed(2)}s;--x:${Math.round(Math.random() * 160 - 80)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;background:${cols[i % 6]}"></i>`;
  host.insertAdjacentHTML('beforeend', '<div class="sx-cf" aria-hidden="true">' + h + '</div>');
}
function rewardPopup(j) {
  const s = j.status, r = j.reward, d = document.createElement('div'); d.className = 'sx-pop'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Streak bertambah');
  d.innerHTML = `<div class="sx-card ${r.milestone ? 'ms' : ''}"><div class="sx-flame big">🔥</div><h2>Streak ${s.streak} hari!</h2>${r.milestone ? `<p class="sx-msn">🎉 Milestone hari ke-${r.day}! Bonus +${r.bonus} koin</p>` : '<p class="sx-sub">Kamu menjaga streak hari ini. Terus lanjutkan!</p>'}<div class="sx-gain"><span>🪙</span><b id="sxg">+0</b><small>koin</small></div><p class="sx-sub">Saldo koin: <b>${Number(j.coins) || 0}</b></p><button type="button" class="sx-btn">Mantap</button></div>`;
  document.body.appendChild(d); if (r.milestone && !reduce) confetti(d);
  const g = d.querySelector('#sxg'); if (reduce) g.textContent = '+' + r.coins; else { const t0 = performance.now(); const step = (t) => { const k = Math.min(1, (t - t0) / 700); g.textContent = '+' + Math.round(r.coins * k); if (k < 1 && d.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  const close = () => { d.classList.add('out'); setTimeout(() => d.remove(), 200); document.removeEventListener('keydown', kd); }, kd = (e) => { if (e.key === 'Escape') close(); };
  d.onclick = (e) => { if (e.target === d || e.target.closest('.sx-btn')) close(); }; document.addEventListener('keydown', kd); d.querySelector('.sx-btn').focus();
}
function streakInit(r) {
  const root = $(r, '#sxsk'); let S = null, H = [], busy = false;
  const alive = () => root.isConnected && RH() === 'streak';
  function draw() {
    const s = S, nm = s.nextMilestone, pct = Math.max(4, Math.min(100, Math.round((s.streak / nm.day) * 100)));
    $(root, '#skb').innerHTML = `<div class="sx-hero"><div class="sx-flame ${s.streak ? 'on' : ''}" aria-hidden="true">🔥</div><div class="sx-bignum"><b>${s.streak}</b><span>hari berturut-turut</span></div>
      <div class="sx-stats"><div><b>${s.best}</b><span>Terbaik</span></div><div><b>${s.total}</b><span>Total klaim</span></div><div><b>${s.coinsEarned}</b><span>Koin didapat</span></div></div>
      ${s.canClaim ? `<button type="button" class="sx-btn big" id="skc">🔥 Klaim hari ini · +${s.next.coins} koin</button>` : `<div class="sx-done">✓ Sudah diklaim hari ini<small>Besok: +${s.next.coins} koin${s.next.milestone ? ' (milestone!)' : ''}</small></div>`}
      ${s.canClaim && s.streak === 0 && s.last ? '<p class="sx-warn">Streakmu sempat putus. Klaim hari ini untuk mulai lagi dari hari ke-1.</p>' : ''}</div>
      <div class="sx-sec" id="sksh0"><div class="sx-sech"><b>🛡️ Pelindung streak</b><span>${s.shields}/${s.shieldMax}</span></div><p class="sx-note">Bolos sehari? Satu pelindung menutup satu hari yang terlewat, jadi streakmu tidak putus. Dibeli dengan koin saldo (bukan jatah gratis).${s.shieldWillSave ? ' <b>Streakmu sedang diselamatkan pelindung. Klaim hari ini untuk melanjutkan.</b>' : ''}</p>${s.canBuyShield ? `<button type="button" class="sx-btn" id="sksh">Beli pelindung · ${s.shieldCost} koin</button>` : '<p class="sx-note">Pelindung sudah penuh.</p>'}</div>
      <div class="sx-sec"><div class="sx-sech"><b>Milestone berikutnya</b><span>Hari ke-${nm.day}${nm.bonus ? ' · +' + nm.bonus + ' koin bonus' : ''}</span></div><div class="sx-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${nm.day}" aria-valuenow="${s.streak}"><i style="width:${pct}%"></i></div><small>${nm.left} hari lagi</small></div>
      <div class="sx-sec" id="skcal">${calHtml(s.calendar, s.today)}</div>
      <div class="sx-sec"><div class="sx-sech"><b>Hadiah bertingkat</b><span>per hari</span></div><div class="sx-tiers">${TIERS.map((t) => `<span><b>${t[1]}</b> koin<small>hari ${t[0]}</small></span>`).join('')}</div><div class="sx-lad">${s.ladder.map((l) => `<span class="${l.reached ? 'r' : ''}">${l.reached ? '✓' : '🔒'} Hari ${l.day}<b>+${l.bonus}</b></span>`).join('')}</div><small class="sx-note">Lewatkan satu hari penuh (zona WIB) dan streak kembali ke 0.</small></div>
      <div class="sx-sec"><div class="sx-sech"><b>Riwayat reward</b></div>${H.length ? `<ul class="sx-hist">${H.map((h) => `<li><span class="d">${dateLbl(h.d)}</span><span class="n">🔥 ${h.n}</span>${h.bonus ? `<em>+${h.bonus} bonus</em>` : ''}<b>+${h.coins} 🪙</b></li>`).join('')}</ul>` : '<p class="sx-sub">Belum ada reward. Klaim streak pertamamu hari ini!</p>'}</div>`;
  }
  async function load() {
    $(root, '#skb').innerHTML = loadBox('Memuat streak...');
    await ready(); const j = await api('streak'); if (!alive()) return;
    if (!j.ok) { $(root, '#skb').innerHTML = errBox(j.error, 'sk'); return; }
    S = j; H = j.history || []; draw();
  }
  root.onclick = async (e) => {
    if (e.target.closest('[data-retry]')) { load(); return; }
    const mb = e.target.closest('[data-m]');
    if (mb && S && !mb.disabled) {
      const [y, m] = S.calendar.month.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + Number(mb.dataset.m), 1)), mo = d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
      mb.disabled = true; const j = await api('streak', { q: { month: mo } }); if (!alive()) return;
      if (j.ok) { S.calendar = j.calendar; const el = $(root, '#skcal'); if (el) el.innerHTML = calHtml(S.calendar, S.today); } else { toast(j.error || 'Gagal memuat kalender.', 'bad'); mb.disabled = false; }
      return;
    }
    if (e.target.closest('#sksh') && !busy) {
      busy = true; const b = $(root, '#sksh'); b.disabled = true; b.textContent = 'Membeli...';
      const j = await api('skshield', { b: {} }); busy = false; if (!alive()) return;
      if (j.status) S = Object.assign({}, S, j.status);
      draw();
      if (j.ok) { toast('🛡️ Pelindung ditambah (' + S.shields + '/' + S.shieldMax + ')', 'good'); if (window.SOCB) SOCB.refresh(); } else toast(j.error || 'Gagal membeli pelindung.', 'bad');
      return;
    }
    if (e.target.closest('#skc') && !busy) {
      busy = true; const b = $(root, '#skc'); b.disabled = true; b.textContent = 'Mengklaim...';
      const j = await api('claim', { b: {} }); busy = false; if (!alive()) return;
      if (!j.ok) { toast(j.error || 'Gagal klaim, coba lagi.', 'bad'); draw(); return; }
      S = Object.assign({}, S, j.status); H = j.history || H; draw();
      if (j.claimed) { toast('🔥 Streak ' + S.streak + ' hari! +' + j.reward.coins + ' koin diterima', 'good'); if (j.status && j.status.shieldUsed) toast('🛡️ ' + j.status.shieldUsed + ' pelindung terpakai, streakmu selamat', 'good'); rewardPopup(j); } else toast('Streak hari ini sudah diklaim.');
      if (window.SOCB) SOCB.refresh();
    }
  };
  load();
}
PAGES.streak = { title: 'Streak', html: () => (AUTH.user ? `<section class="sx sx-sk" id="sxsk"><div class="sx-top"><a class="sx-ic" href="/" aria-label="Kembali">${ic('back')}</a><h2>Daily Streak 🔥</h2><span class="sp"></span></div><div class="sx-body" id="skb"></div></section>` : gate('Daily Streak')), init: (r) => { if (AUTH.user) streakInit(r); } };

/* ============================ PESAN (Private Chat) ============================ */
const EMO = ['😀', '😁', '😂', '🤣', '😊', '😍', '🥰', '😘', '😎', '🤔', '😅', '😭', '😢', '😡', '🥳', '😴', '🙏', '👍', '👎', '👏', '🙌', '🤝', '💪', '🔥', '❤️', '💔', '💯', '🎉', '✨', '✅', '❌', '👀', '😉', '😏', '🙄', '🤯', '😱', '🥺', '😇', '🤗', '😋', '🤩', '😜', '🤭', '🫶', '👋', '☕', '🍜'];
const tickHtml = (m) => (m.pending ? `<span class="sx-tk wait" title="Mengirim">${svg('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>')}</span>` : m.failed ? '<span class="sx-tk bad" title="Gagal">!</span>' : m.st === 3 ? `<span class="sx-tk read" title="Dibaca">${svg('<path d="M2 13l4 4L14 8M10 15l2 2 8-9"/>')}</span>` : m.st === 2 ? `<span class="sx-tk" title="Sampai">${svg('<path d="M2 13l4 4L14 8M10 15l2 2 8-9"/>')}</span>` : `<span class="sx-tk" title="Terkirim">${svg('<path d="M5 13l4 4L19 7"/>')}</span>`);

function dmInit(r) {
  const root = $(r, '#sxdm'); let cur = '', stopList = null, stopThread = null;
  const alive = () => root.isConnected && RH() === 'dm';
  const urlH = () => (new URLSearchParams(location.search).get('u') || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
  const fit = () => { const vh = window.visualViewport ? visualViewport.height : innerHeight, top = root.getBoundingClientRect().top + scrollY; root.style.height = Math.max(380, Math.round(vh - top - 6)) + 'px'; };
  fit(); addEventListener('resize', fit); if (window.visualViewport) visualViewport.addEventListener('resize', fit);
  const stopAll = () => { if (stopList) stopList(); if (stopThread) stopThread(); stopList = stopThread = null; };
  const show = () => { stopAll(); if (cur) stopThread = thread(cur); else stopList = list(); };
  function open(h, replace) { h = String(h || '').toLowerCase(); history[replace ? 'replaceState' : 'pushState'](null, '', '/dm' + (h ? '?u=' + encodeURIComponent(h) : '')); cur = h; show(); }
  const onpop = () => { if (!alive()) { removeEventListener('popstate', onpop); removeEventListener('sx-open', onopen); removeEventListener('resize', fit); if (window.visualViewport) visualViewport.removeEventListener('resize', fit); stopAll(); return; } const h = urlH(); if (h !== cur) { cur = h; show(); } };
  const onopen = (e) => { if (alive() && e.detail) open(e.detail); };
  addEventListener('popstate', onpop); addEventListener('sx-open', onopen);

  /* ---- daftar percakapan + pencarian ---- */
  function list() {
    root.innerHTML = `<div class="sx-top"><a class="sx-ic hub-home" href="/" aria-label="Beranda">${ic('home')}</a><h2>Chat</h2><span class="sp"></span></div><div class="sx-sbar"><span>${ic('search')}</span><input id="sq" type="search" placeholder="Cari atau mulai chat baru" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="20" aria-label="Cari username"></div><div class="sx-body" id="lb" aria-live="polite">${globRow()}${loadBox()}</div><button type="button" class="sx-fab hub-fab" data-a="newchat" aria-label="Mulai chat baru">${ic('adduser')}</button>${hubTabs('dm')}`;
    const lb = $(root, '#lb'), sq = $(root, '#sq');
    $(root, '.hub-fab').onclick = () => { sq.focus(); }; let key = '', timer = 0, term = '', dead = false, convs = null, ver = 0;
    const row = (c) => `<button type="button" class="sx-row" data-h="${esc(c.h)}">${av(c)}<span class="sx-rm"><span class="sx-rt"><b>${esc(c.name)}</b><time>${c.pin ? '<span class="sx-pn" title="Disematkan">📌</span>' : ''}${c.last ? stamp(c.last.ts) : ''}</time></span><span class="sx-rs">${c.last ? (c.last.mine ? '<em class="you">Kamu:</em> ' : '') + `<span class="${c.unread ? 'u' : ''}${c.last.del ? ' dl' : ''}">${esc(String(c.last.t).slice(0, 80))}</span>` : `<span>@${esc(c.h)}</span>`}${c.unread ? `<em class="sx-bd">${c.unread > 99 ? '99+' : c.unread}</em>` : ''}</span></span></button>`;
    function draw() {
      if (term.length >= 2) return;
      if (!convs) return;
      const k = JSON.stringify(convs.map((c) => [c.h, c.unread, c.last && c.last.ts, c.last && c.last.t, c.online, c.name, c.pic, c.pin]));
      if (k === key) return; key = k;
      lb.innerHTML = globRow() + (convs.length ? convs.map(row).join('') : `<div class="sx-empty"><div class="sx-eic">💬</div><h3>Belum ada chat pribadi</h3><p>Cari username temanmu di atas untuk mulai chat.</p></div>`);
    }
    async function pull() {
      const v = ++ver; const j = await api('convs'); if (v !== ver || dead || !alive()) return;
      if (!j.ok) { if (!convs) lb.innerHTML = errBox(j.error, 'l'); return; }
      convs = j.convs; draw(); if (window.SOCB) SOCB.refresh();
    }
    async function search() {
      const t = term, j = await api('search', { q: { q: t } }); if (dead || t !== term || !alive()) return;
      if (!j.ok) { lb.innerHTML = errBox(j.error, 's'); return; }
      key = ''; lb.innerHTML = j.users.length ? `<div class="sx-lbl">Hasil pencarian</div>` + j.users.map((u) => `<button type="button" class="sx-row" data-h="${esc(u.h)}">${av(u)}<span class="sx-rm"><span class="sx-rt"><b>${esc(u.name)}</b></span><span class="sx-rs"><span>@${esc(u.h)} · ${esc(seenLbl(u))}</span></span></span></button>`).join('') : `<div class="sx-empty"><div class="sx-eic">🔎</div><h3>Tidak ditemukan</h3><p>Tidak ada pengguna dengan username “${esc(t)}”. Pengguna baru muncul setelah membuka Malik Tools.</p></div>`;
    }
    sq.oninput = () => { term = sq.value.trim().toLowerCase().replace(/^@/, '').replace(/[^a-z0-9_]/g, ''); clearTimeout(timer); if (term.length < 2) { key = ''; draw(); if (!term && convs) lb.innerHTML = globRow() + (convs.length ? convs.map(row).join('') : ''); return; } lb.innerHTML = loadBox('Mencari...'); timer = setTimeout(search, 300); };
    let pt = 0, lp = null;
    lb.onclick = (e) => { if (e.target.closest('[data-retry]')) { convs = null; lb.innerHTML = loadBox(); pull(); return; } const g = e.target.closest('[data-g]'); if (g) { RGO('chat'); return; } const b = e.target.closest('.sx-row'); if (b && !lp) open(b.dataset.h); lp = null; };
    lb.addEventListener('pointerdown', (e) => { const b = e.target.closest('.sx-row'); if (!b || b.dataset.g || term.length >= 2) return; clearTimeout(pt); pt = setTimeout(() => { lp = b; chatMenu(convs && convs.find((x) => x.h === b.dataset.h), b.dataset.h, () => pull()); }, 600); });
    ['pointerup', 'pointerleave', 'pointercancel', 'scroll'].forEach((ev) => lb.addEventListener(ev, () => clearTimeout(pt), { passive: true }));
    lb.addEventListener('contextmenu', (e) => { const b = e.target.closest('.sx-row'); if (b && !b.dataset.g && term.length < 2) { e.preventDefault(); lp = b; chatMenu(convs && convs.find((x) => x.h === b.dataset.h), b.dataset.h, () => pull()); } });
    let n = 0; const t = setInterval(() => { if (!alive()) { dead = true; clearInterval(t); return; } if (document.hidden || term.length >= 2) return; if (++n % 3 === 0) pull(); }, 2000);
    ready().then(pull);
    return () => { dead = true; clearInterval(t); clearTimeout(timer); clearTimeout(pt); };
  }
  function chatMenu(c, h, done) {
    const pinned = !!(c && c.pin);
    sheet('@' + h, [{ k: 'pin', label: pinned ? 'Lepas sematan' : 'Sematkan ke atas', icon: 'pin' }, { k: 'clear', label: 'Hapus percakapan', icon: 'trash', danger: true }], async (k) => {
      if (k === 'pin') { const j = await api('pin', { b: { h, on: !pinned } }); if (j.ok) { toast(pinned ? 'Sematan dilepas.' : 'Percakapan disematkan.'); done && done(); } else toast(j.error || 'Gagal menyematkan.', 'bad'); }
      else if (k === 'clear') delChat(h, done);
    });
  }
  function delChat(h, done) {
    mconfirm('Hapus percakapan?', 'Percakapan dengan @' + h + ' hilang dari daftarmu. Lawan bicara tetap menyimpannya.', 'Hapus').then(async (y) => {
      if (!y) return; const j = await api('clear', { b: { h } }); if (j.ok) { toast('Percakapan dihapus.'); done && done(); } else toast(j.error || 'Gagal menghapus.', 'bad');
    });
  }

  /* ---- satu percakapan ---- */
  function thread(h) {
    root.innerHTML = `<div class="sx-top sx-th"><button type="button" class="sx-ic" id="tbk" aria-label="Kembali ke daftar pesan">${ic('back')}</button><div class="sx-pi"><span id="tav">${av({ h, name: h })}</span><div><b id="tnm">@${esc(h)}</b><small id="tst">memuat...</small></div></div><button type="button" class="sx-ic" id="tmn" aria-label="Menu percakapan">${ic('more')}</button></div>
      <div class="sx-msgs" id="tb" aria-live="polite">${loadBox()}</div><div class="sx-typ" id="ty" aria-live="polite"></div><div class="sx-bn" id="bn" hidden></div><div class="sx-rp" id="rp" hidden></div><div class="sx-emo" id="em" hidden>${EMO.map((e) => `<button type="button" data-e="${e}" aria-label="Emoji ${e}">${e}</button>`).join('')}</div>
      <div class="sx-in"><button type="button" class="sx-ic" id="eb" aria-label="Emoji" aria-pressed="false">😊</button><button type="button" class="sx-ic" id="pb" aria-label="Kirim foto">${ic('cam')}</button><input type="file" id="pf" accept="image/jpeg,image/png,image/webp" hidden><textarea id="ti" rows="1" maxlength="1000" placeholder="Tulis pesan..." aria-label="Tulis pesan" enterkeyhint="send"></textarea><button type="button" class="sx-send" id="tsd" aria-label="Kirim">${ic('send')}</button></div>`;
    const tb = $(root, '#tb'), ti = $(root, '#ti'), rp = $(root, '#rp'), em = $(root, '#em');
    let msgs = [], old = [], pend = [], ver = '', peer = null, more = false, rep = null, editing = null, blocked = false, pinned = false, key = '', stick = true, dead = false, loading = false, idle = 0, lastTy = 0, lastSend = 0, chain = Promise.resolve();
    const header = (j) => { if (j.peer) { peer = Object.assign({}, peer || {}, j.peer); $(root, '#tav').innerHTML = av(peer); $(root, '#tnm').textContent = peer.name; } const p = Object.assign({}, peer || {}, { online: j.online, seen: j.seen }); $(root, '#tst').textContent = j.typing ? 'sedang mengetik...' : seenLbl(p); $(root, '#tst').classList.toggle('on', !!j.online || !!j.typing); $(root, '#ty').textContent = ''; pinned = !!j.pin; if (blocked !== !!j.blocked) { blocked = !!j.blocked; syncBlock(); } };
    function syncBlock() { const bn = $(root, '#bn'); bn.hidden = !blocked; bn.innerHTML = blocked ? `<span>Kamu memblokir @${esc(h)}. Kalian tidak bisa saling mengirim pesan.</span><button type="button" data-a="unblock">Buka blokir</button>` : ''; $(root, '.sx-in').hidden = blocked; if (blocked) { em.hidden = true; rp.hidden = true; editing = null; } }
    const all = () => { const ids = new Set(msgs.map((m) => m.id)); return old.filter((o) => !ids.has(o.id) && (!msgs.length || o.ts < msgs[0].ts)).concat(msgs).concat(pend); };
    const picOk = (m) => m.k === 'i' && m.u && (m.local || okU(m.u));
    const rxChips = (m) => { if (!m.rx) return ''; const c = {}; for (const e of [m.rx.mine, m.rx.his]) if (e) c[e] = (c[e] || 0) + 1; const ks = Object.keys(c); return ks.length ? `<div class="sx-rxs">${ks.map((e) => `<button type="button" class="sx-rx${m.rx.mine === e ? ' me' : ''}" data-a="rx" data-e="${e}" aria-label="Reaksi ${e}${c[e] > 1 ? ', ' + c[e] + ' orang' : ''}">${e}${c[e] > 1 ? '<b>' + c[e] + '</b>' : ''}</button>`).join('')}</div>` : ''; };
    const srQ = (m) => { if (!m.sr) return ''; const x = m.sr, tx = x.k === 'v' ? '🎬 ' + (x.t || 'Video') : x.k === 'i' ? '📷 ' + (x.t || 'Foto') : x.t; return `<div class="sx-sq">${x.u && okU(x.u) ? `<img src="${esc(x.u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span><b>${m.mine ? 'Status ' + esc((peer && peer.name) || h) : 'Statusmu'}</b>${esc(tx)}</span></div>`; };
    function draw(force) {
      const l = all(), k = l.map((m) => m.id + (m.st || '') + (m.del ? 'd' : '') + (m.pending ? 'p' : '') + (m.failed ? 'f' : '') + (m.ed || '') + (m.rx ? (m.rx.mine || '') + '|' + (m.rx.his || '') : '')).join() + (more ? 'm' : '');
      if (k === key && !force) return; key = k;
      const near = tb.scrollHeight - tb.scrollTop - tb.clientHeight < 90; let prev = null, html = more ? '<button type="button" class="sx-old" data-a="old">Muat pesan lama</button>' : '';
      if (!l.length) html += `<div class="sx-empty"><div class="sx-eic">👋</div><h3>Mulai percakapan</h3><p>Kirim pesan pertamamu ke @${esc(h)}.</p></div>`;
      for (const m of l) {
        if (!prev || !sameDay(prev.ts, m.ts)) html += `<div class="sx-day">${esc(dayLbl(m.ts))}</div>`;
        const cont = prev && sameDay(prev.ts, m.ts) && prev.mine === m.mine && m.ts - prev.ts < 180000 && !m.reply && !m.sr; prev = m;
        const q = m.reply ? `<div class="sx-q"><b>${m.reply.mine ? 'Kamu' : esc((peer && peer.name) || h)}</b>${esc(m.reply.t)}</div>` : '';
        const pic = !m.del && picOk(m), body = m.del ? '<i>🚫 Pesan ini dihapus</i>' : m.em ? srQ(m) + `<div class="sx-big">${esc(m.t)}</div>` : pic ? srQ(m) + q + `<img class="sx-pic" data-a="zoom" src="${esc(m.u)}" alt="Foto${m.t ? ': ' + esc(m.t.slice(0, 60)) : ''}" loading="lazy" decoding="async">` + (m.t ? `<div class="cap">${fmtMsg(m.t)}</div>` : '') : srQ(m) + q + fmtMsg(m.t);
        html += `<div class="sx-m ${m.mine ? 'me' : 'him'}${cont ? ' cont' : ''}${m.del ? ' del' : ''}${m.rx ? ' has-rx' : ''}" data-id="${esc(m.id)}"><div class="sx-bb${pic ? ' pic' : ''}${m.em ? ' em' : ''}">${body}<span class="sx-mt">${m.ed && !m.del ? '<i class="sx-ed">diedit</i>' : ''}${hm(m.ts)}${m.mine ? tickHtml(m) : ''}</span></div>${m.del ? '' : rxChips(m)}${m.failed ? `<div class="sx-fail">${esc(m.err || 'Gagal terkirim')} · <button type="button" data-a="retry">Kirim ulang</button> · <button type="button" data-a="drop">Batal</button></div>` : ''}</div>`;
      }
      tb.innerHTML = html; if (near || stick) { const dn = () => { tb.scrollTop = tb.scrollHeight; }; dn(); requestAnimationFrame(dn); stick = false; }
    }
    async function pull(force) {
      if (dead || !alive()) return;
      const j = await api('thread', { q: { h, v: force ? '' : ver, read: document.hidden ? '' : '1' } }); if (dead || !alive()) return;
      if (!j.ok) { if (!msgs.length && !old.length) tb.innerHTML = errBox(j.error, 't') + `<div class="sx-center"><button type="button" class="sx-btn ghost" id="tbk2">Kembali ke daftar</button></div>`; $(root, '#tst').textContent = ''; return; }
      header(j);
      if (j.same) return;
      idle = 0; ver = j.v; msgs = j.messages || []; more = !!j.more && !old.length; pend = pend.filter((p) => !msgs.some((m) => m.mine && m.t === p.t && m.ts >= p.ts - 5000 && !!p.blob === (m.k === 'i'))); draw(); if (window.SOCB) SOCB.refresh();
    }
    async function loadOld() {
      if (loading) return; loading = true; const first = all().find((m) => !m.pending && !m.failed); const j = await api('thread', { q: { h, before: first && first.ts } }); loading = false; if (dead) return;
      if (j.ok) { old = (j.messages || []).concat(old); more = !!j.more; key = ''; draw(true); } else toast(j.error || 'Gagal memuat.', 'bad');
    }
    function setRep(m) { rep = m ? { id: m.id, t: m.t || (m.k === 'i' ? '📷 Foto' : ''), mine: m.mine } : null; rp.hidden = !rep; rp.innerHTML = rep ? `<span>Membalas <b>${rep.mine ? 'diri sendiri' : esc((peer && peer.name) || h)}</b>: ${esc(String(rep.t).slice(0, 60))}</span><button type="button" aria-label="Batal balas">${ic('x')}</button>` : ''; if (rep) ti.focus(); }
    function setEdit(m) { editing = { id: m.id }; setRep(null); rp.hidden = false; rp.innerHTML = `<span>Mengedit pesan: <b>${esc(String(m.t).slice(0, 50))}</b></span><button type="button" aria-label="Batal edit">${ic('x')}</button>`; ti.value = m.t; grow(); ti.focus(); }
    rp.onclick = (e) => { if (!e.target.closest('button')) return; if (editing) { editing = null; ti.value = ''; grow(); rp.hidden = true; rp.innerHTML = ''; } else setRep(null); };
    const grow = () => { ti.style.height = 'auto'; ti.style.height = Math.min(120, ti.scrollHeight) + 'px'; };
    function enqueue(p) {
      chain = chain.then(async () => {
        if (dead) return; const wait = (p.blob ? 3100 : 700) - (Date.now() - lastSend); if (wait > 0) await sleep(wait); lastSend = Date.now();
        p.pending = true; p.failed = false; const j = p.blob ? await uploadDm(p.blob, h, p.t) : await api('send', { b: { h, t: p.t, reply: p.reply && p.reply.id } }); lastSend = Date.now();
        if (dead) return;
        if (j.ok) { p.pending = false; p.done = true; await pull(true); pend = pend.filter((x) => x !== p); if (p.local) URL.revokeObjectURL(p.u); draw(true); } else { p.pending = false; p.failed = true; p.err = j.error || 'Gagal terkirim'; draw(true); }
      });
    }
    function send() {
      const t = ti.value.trim(); if (!t) return;
      if (editing) { const id = editing.id; editing = null; rp.hidden = true; rp.innerHTML = ''; ti.value = ''; grow(); api('edit', { b: { h, id, t } }).then((j) => { if (j.ok) pull(true); else toast(j.error || 'Gagal mengedit.', 'bad'); }); return; } const p = { id: 'p' + Date.now() + Math.random().toString(36).slice(2, 5), ts: Date.now(), mine: true, t, reply: rep ? { id: rep.id, t: rep.t, mine: rep.mine } : null, pending: true };
      pend.push(p); ti.value = ''; grow(); setRep(null); em.hidden = true; $(root, '#eb').setAttribute('aria-pressed', 'false'); stick = true; draw(true); enqueue(p);
    }
    async function sendPhoto(file) {
      if (!file) return; if (editing) { toast('Selesaikan atau batalkan edit dulu.', 'bad'); return; } if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('Pilih foto JPG, PNG, atau WebP.', 'bad'); return; }
      let b; try { b = await shrink(file, 1280, 0.82); } catch (x) { toast('Foto tidak bisa dibaca.', 'bad'); return; }
      const p = { id: 'p' + Date.now() + Math.random().toString(36).slice(2, 5), ts: Date.now(), mine: true, t: ti.value.trim().slice(0, 300), k: 'i', u: URL.createObjectURL(b), local: true, blob: b, pending: true };
      pend.push(p); ti.value = ''; grow(); setRep(null); stick = true; draw(true); enqueue(p);
    }
    $(root, '#pb').onclick = () => $(root, '#pf').click();
    $(root, '#pf').onchange = (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; sendPhoto(f); };
    $(root, '#bn').onclick = async (e) => { if (!e.target.closest('[data-a="unblock"]')) return; const j = await api('block', { b: { h, on: false } }); if (j.ok) { blocked = false; syncBlock(); toast('Blokir dibuka.'); pull(true); } else toast(j.error || 'Gagal membuka blokir.', 'bad'); };
    $(root, '#tsd').onclick = send;
    ti.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } };
    ti.oninput = () => { grow(); idle = 0; const n = Date.now(); if (ti.value && n - lastTy > 3000) { lastTy = n; api('typing', { b: { h } }); } };
    $(root, '#eb').onclick = () => { em.hidden = !em.hidden; $(root, '#eb').setAttribute('aria-pressed', String(!em.hidden)); };
    em.onclick = (e) => { const b = e.target.closest('button[data-e]'); if (!b) return; const s = ti.selectionStart == null ? ti.value.length : ti.selectionStart; ti.value = ti.value.slice(0, s) + b.dataset.e + ti.value.slice(ti.selectionEnd == null ? s : ti.selectionEnd); const p = s + b.dataset.e.length; ti.focus(); try { ti.setSelectionRange(p, p); } catch (x) { /* abaikan */ } grow(); };
    $(root, '#tbk').onclick = () => { if (history.length > 1 && /[?&]u=/.test(location.search)) history.back(); else open(''); };
    $(root, '#tmn').onclick = () => sheet('@' + h, [{ k: 'pin', label: pinned ? 'Lepas sematan' : 'Sematkan percakapan', icon: 'pin' }, { k: 'blk', label: blocked ? 'Buka blokir' : 'Blokir pengguna', icon: 'block', danger: !blocked }, { k: 'clear', label: 'Hapus percakapan', icon: 'trash', danger: true }], async (k) => {
      if (k === 'clear') delChat(h, () => open('', true));
      else if (k === 'pin') { const j = await api('pin', { b: { h, on: !pinned } }); if (j.ok) { pinned = !pinned; toast(pinned ? 'Percakapan disematkan.' : 'Sematan dilepas.'); } else toast(j.error || 'Gagal menyematkan.', 'bad'); }
      else if (k === 'blk') {
        if (!blocked && !(await mconfirm('Blokir @' + h + '?', 'Kalian tidak bisa saling mengirim pesan dan tidak saling melihat status. Kamu bisa membuka blokir kapan saja.', 'Blokir'))) return;
        const j = await api('block', { b: { h, on: !blocked } }); if (j.ok) { blocked = !!j.blocked; syncBlock(); toast(blocked ? 'Pengguna diblokir.' : 'Blokir dibuka.'); pull(true); } else toast(j.error || 'Gagal.', 'bad');
      }
    });
    tb.onclick = (e) => {
      if (e.target.closest('#tbk2')) { open(''); return; }
      if (e.target.closest('[data-retry]')) { tb.innerHTML = loadBox(); pull(true); return; }
      const a = e.target.closest('[data-a]'), mEl = e.target.closest('.sx-m'); if (a && a.dataset.a === 'old') { loadOld(); return; }
      if (e.target.closest('a')) return;
      if (!mEl) return; const m = all().find((x) => x.id === mEl.dataset.id); if (!m) return;
      if (a && a.dataset.a === 'retry') { m.failed = false; m.pending = true; draw(true); enqueue(m); return; }
      if (a && a.dataset.a === 'drop') { pend = pend.filter((x) => x !== m); if (m.local) URL.revokeObjectURL(m.u); draw(true); return; }
      if (a && a.dataset.a === 'zoom') { if (!m.failed) zoomImg(m.u); return; }
      if (a && a.dataset.a === 'rx') { if (!m.pending && !m.failed) doReact(m, a.dataset.e); return; }
      if (m.pending || m.failed || m.del) return;
      const items = [{ k: 'rep', label: 'Balas', icon: 'reply' }]; if (m.t) items.push({ k: 'cp', label: 'Salin teks', icon: 'copy' });
      if (m.mine && !m.k && !m.em && Date.now() - m.ts < 15 * 60e3) items.push({ k: 'edit', label: 'Edit pesan', icon: 'pen' });
      if (m.mine && Date.now() - m.ts < 48 * 3600e3) items.push({ k: 'del', label: 'Hapus untuk semua orang', icon: 'trash', danger: true });
      sheet('Pesan', items, async (k) => {
        if (k === 'rep') setRep(m);
        else if (k === 'edit') setEdit(m);
        else if (k.startsWith('e:')) doReact(m, k.slice(2));
        else if (k === 'cp') { try { await navigator.clipboard.writeText(m.t); toast('Teks disalin.'); } catch (x) { toast('Tidak bisa menyalin.', 'bad'); } }
        else if (k === 'del' && await mconfirm('Hapus pesan ini?', 'Pesan diganti tanda "Pesan ini dihapus" untuk kamu dan @' + h + '.', 'Hapus')) { const j = await api('del', { b: { h, id: m.id } }); if (j.ok) { toast('Pesan dihapus.'); pull(true); } else toast(j.error || 'Gagal menghapus.', 'bad'); }
      }, RX.map((e) => `<button type="button" data-e="${e}" class="${m.rx && m.rx.mine === e ? 'on' : ''}" aria-label="Reaksi ${e}">${e}</button>`).join(''));
    };
    async function doReact(m, e) { const j = await api('react', { b: { h, id: m.id, e: m.rx && m.rx.mine === e ? '' : e } }); if (j.ok) pull(true); else toast(j.error || 'Gagal bereaksi.', 'bad'); }
    const wake = () => { idle = 0; }; ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => root.addEventListener(ev, wake, { passive: true }));
    const onvis = () => { if (!document.hidden) { idle = 0; pull(true); } }; document.addEventListener('visibilitychange', onvis);
    const t = setInterval(() => { if (!alive()) { stop(); return; } if (document.hidden) return; idle = Math.min(idle + 1, 40); if (idle > 20 && idle % 3) return; pull(); }, 2500);
    function stop() { dead = true; clearInterval(t); document.removeEventListener('visibilitychange', onvis); }
    ready().then((j) => { if (!j.ok) { tb.innerHTML = errBox(j.error, 't'); return; } pull(true); });
    return stop;
  }

  ready().then((j) => { if (!alive()) return; if (!j.ok) { root.innerHTML = `<div class="sx-top"><a class="sx-ic" href="/" aria-label="Kembali">${ic('back')}</a><h2>Pesan</h2></div>${errBox(j.error, 'i')}`; root.onclick = (e) => { if (e.target.closest('[data-retry]')) location.reload(); }; return; } const next = window.SX_NEXT; window.SX_NEXT = ''; if (next) { cur = String(next).toLowerCase(); history.replaceState(null, '', '/dm?u=' + encodeURIComponent(cur)); } else cur = urlH(); show(); });
  root.innerHTML = loadBox();
}
PAGES.dm = { title: 'Pesan', html: () => (AUTH.user ? '<section class="sx sx-dm" id="sxdm"></section>' : gate('Pesan pribadi')), init: (r) => { if (AUTH.user) dmInit(r); } };

function zoomImg(u) {
  if (!okU(u) && !/^blob:/.test(u)) return;
  const ov = document.createElement('div'); ov.className = 'sx-lb'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Foto');
  ov.innerHTML = `<img src="${esc(u)}" alt="Foto chat"><button type="button" class="sx-ic" aria-label="Tutup">${ic('x')}</button>`;
  const kd = (e) => { if (e.key === 'Escape') shut(); }, shut = () => { document.removeEventListener('keydown', kd); ov.remove(); };
  ov.onclick = shut; document.addEventListener('keydown', kd); document.body.appendChild(ov); ov.querySelector('button').focus();
}
function uploadDm(blob, h, caption) {
  return new Promise((ok) => {
    const x = new XMLHttpRequest(); x.open('POST', '/api/social?a=dmedia'); x.withCredentials = true; x.setRequestHeader('Content-Type', 'application/octet-stream'); x.setRequestHeader('x-h', encodeURIComponent(h)); x.setRequestHeader('x-caption', encodeURIComponent(caption || ''));
    x.onload = () => { let j; try { j = JSON.parse(x.responseText); } catch (e) { j = { ok: false, error: 'Respons server tidak valid.' }; } ok(j); };
    x.onerror = () => ok({ ok: false, error: 'Tidak bisa terhubung ke server.' }); x.ontimeout = x.onerror; x.timeout = 60000; x.send(blob);
  });
}

/* ============================ STATUS ============================ */
const BGS = ['linear-gradient(135deg,#fbbf24,#8f1d4a)', 'linear-gradient(135deg,#8f9aff,#3b2a8c)', 'linear-gradient(135deg,#4fd69a,#0e6b6f)', 'linear-gradient(135deg,#ffc83d,#e0561d)', 'linear-gradient(135deg,#5cd0d8,#2a5bd7)', 'linear-gradient(135deg,#ff8fb8,#a62b8c)', 'linear-gradient(135deg,#ff9a4d,#c1272d)', 'linear-gradient(135deg,#2b2b33,#0b0b0d)'];
const okU = (u) => typeof u === 'string' && /^https:\/\//.test(u);
const shrink = (file, max, q) => new Promise((ok, no) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { let w = im.naturalWidth, h = im.naturalHeight; const k = Math.min(1, max / Math.max(w, h)); w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k)); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h); URL.revokeObjectURL(u); c.toBlob((b) => (b ? ok(b) : no(new Error('fmt'))), 'image/jpeg', q); }; im.onerror = () => { URL.revokeObjectURL(u); no(new Error('fmt')); }; im.src = u; });
function upload(blob, caption, onp) {
  return new Promise((ok) => {
    const x = new XMLHttpRequest(); x.open('POST', '/api/social?a=smedia'); x.withCredentials = true; x.setRequestHeader('Content-Type', 'application/octet-stream'); x.setRequestHeader('x-caption', encodeURIComponent(caption || ''));
    x.upload.onprogress = (e) => { if (e.lengthComputable && onp) onp(Math.round((e.loaded / e.total) * 100)); };
    x.onload = () => { let j; try { j = JSON.parse(x.responseText); } catch (e) { j = { ok: false, error: 'Respons server tidak valid.' }; } ok(j); };
    x.onerror = () => ok({ ok: false, error: 'Tidak bisa terhubung ke server.' }); x.ontimeout = x.onerror; x.timeout = 60000; x.send(blob);
  });
}
// Unggahan besar (> 4 MB): token dari server, PUT langsung ke Vercel Blob (tanpa lewat fungsi), lalu server memeriksa isi file dan membuat status.
async function uploadBig(blob, caption, onp) {
  const t = await api('smtoken', { b: { type: blob.type, size: blob.size } });
  if (!t.ok) return t;
  // Utama: SDK resmi @vercel/blob (protokol selalu terbaru). Cadangan: PUT manual bila SDK gagal dimuat.
  let r = null, sdkErr = '';
  try {
    const sdk = await (window.__mtBlob || (window.__mtBlob = import('https://cdn.jsdelivr.net/npm/@vercel/blob@1/+esm')));
    const up = await sdk.put(t.pathname, blob, { access: 'public', token: t.clientToken, contentType: blob.type, addRandomSuffix: false, multipart: false, onUploadProgress: (e) => { if (onp && e && typeof e.percentage === 'number') onp(Math.min(98, Math.round(e.percentage))); } });
    if (up && up.url) r = { ok: true, status: 200, j: { url: up.url } };
  } catch (e) { sdkErr = String((e && e.message) || e || ''); window.__mtBlob = null; }
  if (!r) r = await new Promise((ok) => {
    const x = new XMLHttpRequest(); x.open('PUT', 'https://vercel.com/api/blob/?pathname=' + encodeURIComponent(t.pathname));
    x.setRequestHeader('authorization', 'Bearer ' + t.clientToken); x.setRequestHeader('x-api-version', '7'); x.setRequestHeader('x-content-type', blob.type);
    x.upload.onprogress = (e) => { if (e.lengthComputable && onp) onp(Math.min(98, Math.round((e.loaded / e.total) * 100))); };
    x.onload = () => { let j = null; try { j = JSON.parse(x.responseText); } catch (e) { /* abaikan */ } ok({ ok: x.status >= 200 && x.status < 300 && !!(j && j.url), status: x.status, j }); };
    x.onerror = () => ok({ ok: false, status: 0 }); x.ontimeout = x.onerror; x.timeout = 20 * 60e3; x.send(blob);
  });
  if (!r.ok) return { ok: false, error: 'Unggahan ke penyimpanan gagal (' + (r.status || 'jaringan') + (r.j && r.j.error && r.j.error.message ? ': ' + r.j.error.message : '') + ')' + (sdkErr ? ' [' + sdkErr.slice(0, 80) + ']' : '') + '.' };
  if (onp) onp(100);
  return api('sfinish', { b: { url: r.j.url, cap: caption } });
}
function composer(done) {
  let mode = 't', bg = 0, blob = null, kind = '', url = '', busy = false;
  const d = document.createElement('div'); d.className = 'sx-sheet full'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Buat status');
  d.innerHTML = `<div class="sx-sb"></div><div class="sx-sp comp"><i class="grab" aria-hidden="true"></i><div class="sx-tabs" role="tablist"><button type="button" role="tab" data-t="t" aria-selected="true">${ic('pen')} Teks</button><button type="button" role="tab" data-t="m" aria-selected="false">${ic('cam')} Foto / Video</button></div>
    <div id="cp1"><div class="sx-pv" id="cpv" style="background:${BGS[0]}"><textarea id="ctx" maxlength="280" placeholder="Tulis status..." aria-label="Teks status"></textarea></div><div class="sx-bgs" id="cbg">${BGS.map((g, i) => `<button type="button" data-i="${i}" style="background:${g}" aria-label="Warna ${i + 1}" aria-pressed="${i === 0}"></button>`).join('')}</div><div class="sx-cnt"><span id="ccn">0/280</span></div></div>
    <div id="cp2" hidden><label class="sx-pick" id="cpk"><input type="file" id="cfl" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" hidden><span>${ic('plus')}</span><b>Pilih foto atau video</b><small>Foto otomatis dikecilkan. Video bebas ukuran, maksimal 30 detik.</small></label><div class="sx-mv" id="cmv" hidden></div><input id="ccap" maxlength="150" placeholder="Tambahkan keterangan (opsional)" aria-label="Keterangan" hidden></div>
    <div class="sx-prg" id="cpg" hidden><i></i></div><p class="sx-err" id="cer" role="alert"></p><div class="sx-acts"><button type="button" class="sx-btn ghost" id="ccl">Batal</button><button type="button" class="sx-btn" id="cpost">Kirim status</button></div></div>`;
  const kd = (e) => { if (e.key === 'Escape' && !busy) close(); }, close = () => { if (url) URL.revokeObjectURL(url); d.classList.add('out'); document.removeEventListener('keydown', kd); setTimeout(() => d.remove(), 180); };
  const er = (t) => { $(d, '#cer').textContent = t || ''; };
  d.querySelector('.sx-tabs').onclick = (e) => { const b = e.target.closest('button[data-t]'); if (!b || busy) return; mode = b.dataset.t; d.querySelectorAll('.sx-tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); $(d, '#cp1').hidden = mode !== 't'; $(d, '#cp2').hidden = mode !== 'm'; er(''); };
  const ctx = $(d, '#ctx'); ctx.oninput = () => { $(d, '#ccn').textContent = ctx.value.length + '/280'; };
  $(d, '#cbg').onclick = (e) => { const b = e.target.closest('button[data-i]'); if (!b) return; bg = +b.dataset.i; $(d, '#cpv').style.background = BGS[bg]; d.querySelectorAll('#cbg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); };
  $(d, '#cfl').onchange = async (ev) => {
    const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if (!f) return; er(''); blob = null; if (url) { URL.revokeObjectURL(url); url = ''; }
    const mv = $(d, '#cmv'); mv.hidden = true; mv.innerHTML = '';
    try {
      if (/^image\//.test(f.type)) { if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { er('Format foto harus JPG, PNG, atau WebP.'); return; } let b = await shrink(f, 1080, .82); if (b.size > 2.4 * 1048576) b = await shrink(f, 800, .6); if (b.size > 2.4 * 1048576) { er('Foto terlalu besar.'); return; } blob = b; kind = 'i'; url = URL.createObjectURL(b); mv.innerHTML = `<img src="${url}" alt="Pratinjau foto">`; }
      else if (/^video\/(mp4|quicktime|webm)$/.test(f.type)) {
        if (f.size > 200 * 1048576) { er('Video terlalu besar (maksimal 200 MB).'); return; }
        const u = URL.createObjectURL(f), dur = await new Promise((ok) => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => ok(v.duration); v.onerror = () => ok(-1); v.src = u; });
        if (!(dur > 0)) { URL.revokeObjectURL(u); er('Video tidak bisa dibaca di browser ini.'); return; } if (dur > 31) { URL.revokeObjectURL(u); er('Video maksimal 30 detik.'); return; }
        blob = f; kind = 'v'; url = u; mv.innerHTML = `<video src="${u}" controls muted playsinline></video>`;
      } else { er('Format tidak didukung. Gunakan JPG, PNG, WebP, MP4, MOV, atau WebM.'); return; }
      mv.hidden = false; $(d, '#cpk').hidden = true; $(d, '#ccap').hidden = false;
    } catch (e) { er('File tidak bisa diproses.'); }
  };
  $(d, '#ccl').onclick = () => { if (!busy) close(); }; d.querySelector('.sx-sb').onclick = () => { if (!busy) close(); };
  $(d, '#cpost').onclick = async () => {
    if (busy) return; er(''); let j;
    if (mode === 't') { const t = ctx.value.trim(); if (!t) { er('Tulis sesuatu dulu.'); return; } busy = true; $(d, '#cpost').disabled = true; j = await api('spost', { b: { t, bg } }); }
    else { if (!blob) { er('Pilih foto atau video dulu.'); return; } busy = true; $(d, '#cpost').disabled = true; const pg = $(d, '#cpg'); pg.hidden = false; const bar = pg.firstElementChild; const cap = $(d, '#ccap').value.trim(), onp = (p) => { bar.style.width = p + '%'; }; j = blob.size <= 4.2 * 1048576 ? await upload(blob, cap, onp) : await uploadBig(blob, cap, onp); }
    busy = false; $(d, '#cpost').disabled = false;
    if (j.ok) { close(); toast('Status terkirim.', 'good'); done && done(); } else { er(j.error || 'Gagal mengirim status.'); $(d, '#cpg').hidden = true; }
  };
  document.addEventListener('keydown', kd); document.body.appendChild(d); ctx.focus();
}

// Penampil status layar penuh. groups = [{h,name,pic,items,mine}], mulai dari grup gi0.
function viewer(groups, gi0, onClose) {
  let gi = gi0, ii = 0, el = 0, last = 0, paused = false, dur = 6000, raf = 0, closed = false, vid = null, held = false, downT = 0, down = null;
  const ov = document.createElement('div'); ov.className = 'sx-sv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Status');
  ov.innerHTML = '<div class="sx-svb"><div class="sx-bars" id="vb"></div><div class="sx-svh" id="vh"></div><div class="sx-svc" id="vc"></div><div class="sx-svf" id="vf"></div></div>';
  document.body.appendChild(ov); document.body.classList.add('sx-lock');
  const g = () => groups[gi], it = () => groups[gi].items[ii], vc = $(ov, '#vc');
  const kd = (e) => { if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { if (e.key === 'Escape') e.target.blur(); return; } if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev(); else if (e.key === ' ') { e.preventDefault(); if (paused) resume(); else pause(); } };
  function close() { if (closed) return; closed = true; cancelAnimationFrame(raf); if (vid) vid.pause(); document.removeEventListener('keydown', kd); document.body.classList.remove('sx-lock'); ov.classList.add('out'); setTimeout(() => ov.remove(), 180); if (onClose) onClose(); }
  function startAt() { const first = g().items.findIndex((x) => !x.seen); ii = g().mine || first < 0 ? 0 : first; }
  function next() { if (ii < g().items.length - 1) { ii++; show(); } else if (gi < groups.length - 1) { gi++; startAt(); show(); } else close(); }
  function prev() { if (ii > 0) { ii--; show(); } else if (gi > 0) { gi--; ii = groups[gi].items.length - 1; show(); } else show(); }
  function pause() { if (paused) return; paused = true; if (vid) vid.pause(); }
  function resume() { if (!paused) return; paused = false; last = performance.now(); if (vid) vid.play().catch(() => {}); }
  function tick(now) {
    if (closed) return; now = now || performance.now();
    if (!paused) el += now - last; last = now;
    const k = vid && vid.duration > 0 ? vid.currentTime / vid.duration : el / dur;
    const bar = ov.querySelectorAll('#vb i')[ii], u = bar && bar.firstElementChild; if (u) u.style.width = Math.min(100, Math.round(k * 1000) / 10) + '%';
    if (k >= 1 || (vid && vid.ended)) { next(); return; }
    raf = requestAnimationFrame(tick);
  }
  function show() {
    cancelAnimationFrame(raf); vid = null; paused = false; held = false; el = 0;
    const G = g(), s = it();
    $(ov, '#vb').innerHTML = G.items.map((x, i) => `<i><u style="width:${i < ii ? 100 : 0}%"></u></i>`).join('');
    $(ov, '#vh').innerHTML = `${av(G)}<span class="sx-vn"><b>${esc(G.mine ? 'Status saya' : G.name)}</b><small>${esc(ago(s.ts))}</small></span><span class="sp"></span>${G.mine ? `<button type="button" class="sx-ic" data-a="del" aria-label="Hapus status">${ic('trash')}</button>` : ''}<button type="button" class="sx-ic" data-a="close" aria-label="Tutup">${ic('x')}</button>`;
    dur = s.k === 't' ? 7000 : 6000;
    if (s.k === 't') vc.innerHTML = `<div class="sx-vt" style="background:${BGS[s.bg] || BGS[0]}"><p>${fmtMsg(s.t)}</p></div>`;
    else if (s.k === 'i' && okU(s.u)) vc.innerHTML = `<div class="sx-vm" style="--bgimg:url('${esc(s.u)}')"><img src="${esc(s.u)}" alt="Status foto" decoding="async"></div>`;
    else if (s.k === 'v' && okU(s.u)) {
      vc.innerHTML = `<div class="sx-vm"><video src="${esc(s.u)}" playsinline autoplay preload="auto"></video></div>`; vid = vc.querySelector('video');
      const pl = vid.play(); if (pl && pl.catch) pl.catch(() => { vid.muted = true; vid.play().catch(() => {}); });
      vid.onloadedmetadata = () => { if (vid && vid.duration > 0) dur = Math.min(vid.duration * 1000, 31000); };
    } else vc.innerHTML = '<div class="sx-vt"><p>Status tidak bisa ditampilkan.</p></div>';
    $(ov, '#vf').innerHTML = (s.cap ? `<p class="sx-cap">${fmtMsg(s.cap)}</p>` : '') + (G.mine ? `<button type="button" class="sx-vw" data-a="vw">${ic('eye')}<b>${Number(s.views) || 0}</b> dilihat${s.rxn ? ' · ' + s.rxn + ' reaksi' : ''}</button>` : `<div class="sx-qrx" role="group" aria-label="Reaksi cepat">${SRX.map((e) => `<button type="button" data-a="rx" data-e="${e}" class="${s.myrx === e ? 'on' : ''}" aria-label="Reaksi ${e}">${e}</button>`).join('')}</div><div class="sx-rpl"><input id="ri" type="text" maxlength="500" placeholder="Balas @${esc(G.h)}..." aria-label="Balas status" enterkeyhint="send" autocomplete="off"><button type="button" class="sx-send" data-a="rsend" aria-label="Kirim balasan">${ic('send')}</button><button type="button" class="sx-ic" data-a="dm" aria-label="Buka chat dengan @${esc(G.h)}">${ic('chat')}</button></div>`);
    const ri = $(ov, '#ri'); if (ri) { const sb0 = $(ov, '.sx-send'); ri.oninput = () => { if (sb0) sb0.classList.toggle('rdy', !!ri.value.trim()); }; ri.onfocus = () => pause(); ri.onblur = () => { if (!ri.value.trim()) resume(); }; ri.onkeydown = (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); const sb = $(ov, '[data-a="rsend"]'); if (sb) sb.click(); } }; }
    if (!G.mine && !s.seen) { s.seen = true; api('sview', { b: { id: s.id } }); }
    last = performance.now(); tick(last);
  }
  vc.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; held = false; clearTimeout(downT); downT = setTimeout(() => { held = true; pause(); }, 220); });
  vc.addEventListener('pointerup', (e) => {
    clearTimeout(downT); if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null;
    if (held) { resume(); held = false; if (dy > 110) close(); return; }
    if (dy > 110 && Math.abs(dy) > Math.abs(dx)) { close(); return; }
    const r = vc.getBoundingClientRect(); if (e.clientX - r.left < r.width * 0.33) prev(); else next();
  });
  vc.addEventListener('pointercancel', () => { clearTimeout(downT); if (held) resume(); held = false; down = null; });
  ov.addEventListener('click', async (e) => {
    if (e.target === ov) { close(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, s = it();
    if (a === 'close') close();
    else if (a === 'dm') { const h = g().h; close(); if (window.sxOpenDm) window.sxOpenDm(h); }
    else if (a === 'rx') {
      const e = b.dataset.e, j = await api('sreact', { b: { id: s.id, e } });
      if (!j.ok) { toast(j.error || 'Gagal bereaksi.', 'bad'); return; }
      s.myrx = e; ov.querySelectorAll('.sx-qrx button').forEach((x) => x.classList.toggle('on', x.dataset.e === e));
      const f = document.createElement('span'); f.className = 'sx-fl'; f.textContent = e; f.setAttribute('aria-hidden', 'true'); ov.appendChild(f); setTimeout(() => f.remove(), 1200);
    } else if (a === 'rsend') {
      const ri = $(ov, '#ri'), t = ri ? ri.value.trim() : ''; if (!t) { if (ri) ri.focus(); return; }
      ri.disabled = true; const j = await api('send', { b: { h: g().h, t, status: s.id } }); ri.disabled = false;
      if (!j.ok) { toast(j.error || 'Gagal mengirim balasan.', 'bad'); ri.focus(); return; }
      ri.value = ''; ri.oninput(); ri.blur(); resume(); toast('Balasan terkirim ke @' + g().h + '.', 'good');
    }
    else if (a === 'vw') {
      pause(); const j = await api('sviewers', { q: { id: s.id } });
      if (!j.ok) { toast(j.error || 'Gagal memuat viewers.', 'bad'); resume(); return; }
      s.views = j.total; const vb = ov.querySelector('.sx-vw b'); if (vb) vb.textContent = j.total;
      const sh = document.createElement('div'); sh.className = 'sx-sheet vwr'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', 'Dilihat oleh');
      sh.innerHTML = `<div class="sx-sb"></div><div class="sx-sp"><i class="grab" aria-hidden="true"></i><h3>Dilihat oleh ${j.total}</h3>${j.viewers.length ? j.viewers.map((v) => `<div class="sx-row static">${av(v)}<span class="sx-rm"><span class="sx-rt"><b>${esc(v.name)}</b><time>${esc(ago(v.ts))}</time></span><span class="sx-rs"><span>@${esc(v.h)}</span></span></span>${v.rx ? `<span class="sx-vrx" aria-label="Bereaksi ${v.rx}">${v.rx}</span>` : ''}</div>`).join('') : '<p class="sx-sub c">Belum ada yang melihat.</p>'}<button type="button" class="cn" data-k="">Tutup</button></div>`;
      const shut = () => { sh.classList.add('out'); setTimeout(() => { sh.remove(); resume(); }, 180); };
      sh.onclick = (ev) => { if (ev.target.classList.contains('sx-sb') || ev.target.closest('.cn')) shut(); }; document.body.appendChild(sh);
    } else if (a === 'del') {
      pause(); if (!(await mconfirm('Hapus status ini?', 'Status dihapus untuk semua orang dan tidak bisa dikembalikan.', 'Hapus'))) { resume(); return; }
      const j = await api('sdel', { b: { id: s.id } }); if (!j.ok) { toast(j.error || 'Gagal menghapus.', 'bad'); resume(); return; }
      toast('Status dihapus.'); g().items.splice(ii, 1);
      if (!g().items.length) { groups.splice(gi, 1); if (!groups.length) { close(); return; } if (gi >= groups.length) gi = groups.length - 1; startAt(); }
      else if (ii >= g().items.length) ii = g().items.length - 1;
      show();
    }
  });
  document.addEventListener('keydown', kd); startAt(); show();
}

function statusInit(r) {
  const root = $(r, '#sxst'); let F = null, dead = false, key = '';
  const alive = () => root.isConnected && RH() === 'status';
  const ring = (u) => `<span class="sx-ring ${u.unseen ? 'new' : ''}">${av(u)}</span>`;
  function draw() {
    const k = JSON.stringify(F); if (k === key) return; key = k;
    const me = F.me || { h: '', name: 'Saya' }, mine = F.mine || [], last = mine[mine.length - 1];
    $(root, '#sb').innerHTML = `<div class="sx-sec"><button type="button" class="sx-row mine" data-a="${mine.length ? 'vmine' : 'add'}"><span class="sx-ring ${mine.length ? 'own' : ''}">${av(me)}${mine.length ? '' : `<i class="plus">${ic('plus')}</i>`}</span><span class="sx-rm"><span class="sx-rt"><b>Status saya</b></span><span class="sx-rs"><span>${mine.length ? mine.length + ' status · ' + esc(ago(last.ts)) + ' · ' + mine.reduce((s, x) => s + (x.views || 0), 0) + ' dilihat' + (mine.reduce((s, x) => s + (x.rxn || 0), 0) ? ' · ' + mine.reduce((s, x) => s + (x.rxn || 0), 0) + ' reaksi' : '') : 'Ketuk untuk menambah status 24 jam'}</span></span></span></button></div>
      <div class="sx-lbl">Pembaruan terbaru</div>${F.users.length ? F.users.map((u, i) => `<button type="button" class="sx-row" data-a="v" data-i="${i}">${ring(u)}<span class="sx-rm"><span class="sx-rt"><b>${esc(u.name)}</b><time>${esc(ago(u.latest))}</time></span><span class="sx-rs"><span class="${u.unseen ? 'u' : ''}">@${esc(u.h)} · ${u.items.length} status${u.unseen ? ' · ' + u.unseen + ' baru' : ''}</span></span></span></button>`).join('') : '<div class="sx-empty sm"><div class="sx-eic">🖼️</div><h3>Belum ada status</h3><p>Status dari pengguna lain akan tampil di sini selama 24 jam.</p></div>'}`;
  }
  async function pull(first) {
    if (dead || !alive()) return; await ready(); const j = await api('sfeed'); if (dead || !alive()) return;
    if (!j.ok) { if (first || !F) $(root, '#sb').innerHTML = errBox(j.error, 'f'); return; }
    F = { mine: j.mine, users: j.users, me: j.me }; draw();
  }
  const seenNow = () => { ls.set('mt_stseen', Date.now()); if (window.SOCB) SOCB.refresh(); };
  const open = (groups, i) => viewer(groups, i, () => { seenNow(); key = ''; pull(); });
  root.onclick = (e) => {
    if (e.target.closest('[data-retry]')) { $(root, '#sb').innerHTML = loadBox(); pull(true); return; }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'add' || a === 'fab') composer(() => { key = ''; pull(); });
    else if (!F) return;
    else if (a === 'vmine') open([{ h: (F.me || {}).h, name: 'Saya', pic: (F.me || {}).pic, mine: true, items: F.mine.map((x) => ({ ...x })) }], 0);
    else if (a === 'v') { const gs = F.users.map((u) => ({ h: u.h, name: u.name, pic: u.pic, online: u.online, items: u.items.map((x) => ({ ...x })) })); open(gs, +b.dataset.i); }
  };
  seenNow(); pull(true);
  const t = setInterval(() => { if (!alive()) { dead = true; clearInterval(t); return; } if (!document.hidden && !document.querySelector('.sx-sv,.sx-sheet')) pull(); }, 20000);
}
PAGES.status = { title: 'Status', html: () => (AUTH.user ? `<section class="sx sx-st" id="sxst"><div class="sx-top"><a class="sx-ic hub-home" href="/" aria-label="Beranda">${ic('home')}</a><h2>Status</h2><span class="sp"></span><button type="button" class="sx-ic" data-a="fab" aria-label="Buat status baru">${ic('plus')}</button></div><div class="sx-body" id="sb">${loadBox()}</div><button type="button" class="sx-fab hub-fab" data-a="fab" aria-label="Buat status baru">${ic('cam')}</button>${hubTabs('status')}</section>` : gate('Status')), init: (r) => { if (AUTH.user) statusInit(r); } };
})();
