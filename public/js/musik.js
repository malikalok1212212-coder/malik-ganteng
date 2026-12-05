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
  css.textContent = '.mu{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 16px);z-index:60;width:46px;height:46px;padding:0;border-radius:50%;display:grid;place-items:center;border:1px solid var(--line,rgba(128,128,128,.28));background:var(--s1,var(--panel,#1b1b1e));color:var(--ink,#f5f5f6);box-shadow:0 8px 22px -8px rgba(0,0,0,.55);cursor:pointer;-webkit-tap-highlight-color:transparent;transition:transform .18s ease,background-color .18s ease}'
    + 'body:has(.bnav) .mu{bottom:calc(env(safe-area-inset-bottom,0px) + 92px)}'
    + '.mu:active{transform:scale(.94)}.mu:focus-visible{outline:2px solid var(--acc,#fbbf24);outline-offset:2px}'
    + '.mu svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}'
    + '.mu .off{display:none}.mu[aria-pressed=false] .off{display:block}.mu[aria-pressed=false] .on{opacity:.55}'
    + '.mu[aria-pressed=true]{background:var(--acc,#fbbf24);color:#16130d;border-color:transparent}'
    + '@media (prefers-reduced-motion:reduce){.mu{transition:none}}';
  document.head.appendChild(css);
  var b = document.createElement('button');
  b.type = 'button'; b.className = 'mu';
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
    document.body.appendChild(b);
    if (want) play();
  });
})();
