/* Musik latar (v572). Berdiri sendiri: dimuat di beranda, halaman info, dan halaman tool.
   Tidak pernah jalan sendiri di kunjungan pertama (browser memblokir suara otomatis); tombol mengambang menyalakan dan mematikan.
   Pilihan tersimpan di localStorage `mt_music`; posisi putar di sessionStorage `mt_music_t` supaya lanjut saat pindah halaman. */
(function () {
  if (window.__mtMusic) return; window.__mtMusic = 1;
  var KEY = 'mt_music', TK = 'mt_music_t', VOL = 0.6;
  function get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function set(s, k, v) { try { s.setItem(k, v); } catch (e) {} }
  var a = new Audio(), ogg = a.canPlayType('audio/ogg; codecs=opus');
  a.src = ogg ? '/musik.ogg' : '/musik.m4a'; a.loop = true; a.preload = 'none'; a.volume = 0;
  var want = get(localStorage, KEY) === '1', fade = 0;
  var css = document.createElement('style');
  css.textContent = '.mu svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'
    + '.mu .off{display:none}.mu[aria-pressed=false] .off{display:block}.mu[aria-pressed=false] .on{opacity:.6}'
    + 'html:root:root:root .mu[aria-pressed=true]{background:var(--ink,#f5f5f6)!important;color:var(--bg,#0b0b0d)!important;border-color:transparent!important}'
    + '.mu.mu-fl{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 92px);z-index:60;width:46px;height:46px;padding:0;border-radius:50%;display:grid;place-items:center;border:1px solid rgba(128,128,128,.3);background:var(--s1,var(--panel,#1b1b1e));color:var(--ink,#f5f5f6);cursor:pointer}'
    + '.mu:focus-visible{outline:2px solid var(--acc,#fbbf24);outline-offset:2px}';
  document.head.appendChild(css);
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'ib mu';
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="on" d="M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm11-2a3 3 0 11-6 0 3 3 0 016 0z"/><path class="off" d="M3 3l18 18"/></svg>';
  function label() { b.setAttribute('aria-pressed', want ? 'true' : 'false'); b.setAttribute('aria-label', want ? 'Matikan musik' : 'Putar musik'); b.title = want ? 'Matikan musik' : 'Putar musik'; }
  function ramp(to, done) {
    clearInterval(fade);
    fade = setInterval(function () {
      var d = to - a.volume;
      if (Math.abs(d) < 0.06) { a.volume = to; clearInterval(fade); if (done) done(); } else a.volume = Math.max(0, Math.min(1, a.volume + (d > 0 ? 0.06 : -0.06)));
    }, 40);
  }
  function play() {
    var t = parseFloat(get(sessionStorage, TK));
    if (t > 0 && a.currentTime < 0.5) { try { a.currentTime = t; } catch (e) {} }
    var p = a.play();
    if (p && p.then) p.then(function () { ramp(VOL); }, function () { armed = false; arm(); });
    else ramp(VOL);
  }
  function stop() { ramp(0, function () { a.pause(); }); }
  var armed = false;
  function arm() { // belum boleh bunyi: tunggu sentuhan pertama
    if (armed) return; armed = true;
    var go = function () { ['pointerdown', 'keydown', 'touchstart'].forEach(function (e) { document.removeEventListener(e, go, true); }); armed = false; if (want && a.paused) play(); };
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (e) { document.addEventListener(e, go, true); });
  }
  b.addEventListener('click', function () { want = !want; set(localStorage, KEY, want ? '1' : '0'); label(); if (want) play(); else stop(); });
  function save() { if (!a.paused) set(sessionStorage, TK, String(a.currentTime)); }
  setInterval(save, 2000); window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { save(); if (!a.paused) a.pause(); } else if (want) play(); });
  label();
  (document.body ? Promise.resolve() : new Promise(function (r) { document.addEventListener('DOMContentLoaded', r); })).then(function () {
    var th = document.getElementById('th');
    if (th && th.parentNode) th.parentNode.insertBefore(b, th); else { b.className = 'mu mu-fl'; document.body.appendChild(b); }
    if (want) play();
  });
})();
