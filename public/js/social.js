/* Modul Daily Streak (#streak). Dimuat lazy oleh core.js. Backend: api/social.js. */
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
const ic = (k) => svg(ICO[k]);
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
})();
