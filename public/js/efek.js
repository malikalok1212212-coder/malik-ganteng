/* Efek interaksi: tombol magnet, muncul saat scroll, header mengecil, hover, dropdown, kursor.
   Smooth scroll (fx.js) dan tombol ke atas (ui.js) sudah ada, tidak diduplikasi.
   Untuk mematikan semuanya: hapus <script src="/js/efek.js"> di index.html. */
(function () {
  'use strict';
  var d = document, mm = function (q) { return window.matchMedia && matchMedia(q).matches; };
  var diam = mm('(prefers-reduced-motion: reduce)'), mouse = mm('(hover:hover) and (pointer:fine)');
  var top = d.querySelector('header.top'), main = d.getElementById('main');

  /* Geser elemen ke bawah (y) atau kanan (x); lewat 70px berarti tutup */
  function geser(el, arah, tutupEl) {
    var x0, y0, jauh = 0, aktif = false;
    el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; jauh = 0; aktif = e.touches.length === 1; }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!aktif) return;
      var dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      var maju = arah === 'x' ? dx : dy, lain = arah === 'x' ? dy : dx;
      if (!jauh && Math.abs(lain) > Math.abs(maju)) { if (Math.abs(lain) > 8) aktif = false; return; }
      jauh = Math.max(0, maju);
      el.style.translate = arah === 'x' ? jauh + 'px 0' : '0 ' + jauh + 'px';
    }, { passive: true });
    var selesai = function () { if (!aktif) return; aktif = false; el.style.translate = ''; if (jauh > 70) tutupEl(); };
    el.addEventListener('touchend', selesai);
    el.addEventListener('touchcancel', function () { jauh = 0; selesai(); });
  }

  var css = d.createElement('style');
  css.textContent =
    '.top{transition:height .25s,min-height .25s,box-shadow .25s}.top.ef-kecil{box-shadow:0 6px 18px rgba(0,0,0,.28)}'
    + '@media(hover:hover){#main :is(.lhc,.nxg,.card,#hot .hc){transition:translate .2s,filter .2s}#main :is(.lhc,.nxg,.card,#hot .hc):hover{translate:0 -3px;filter:brightness(1.08)}}'
    + '#main :is(.lhc,.nxg,.card,#hot .hc):active{scale:.98}'
    + '.ef-menu{position:fixed;z-index:10020;min-width:180px;padding:6px;border-radius:14px;background:var(--bg,#111);border:1px solid var(--bd,#444);box-shadow:0 12px 30px rgba(0,0,0,.35)}'
    + '.ef-menu[hidden]{display:none}.ef-menu a{display:block;padding:11px 12px;border-radius:9px;color:var(--ink,var(--tx,#eee));text-decoration:none;font-weight:600;font-size:14px}'
    + '.ef-menu a:hover,.ef-menu a:focus-visible{background:rgba(127,127,127,.18)}'
    + '.ef-menu.ef-sheet{left:0;right:0;bottom:0;top:auto;border-radius:20px 20px 0 0;padding:6px 10px calc(14px + env(safe-area-inset-bottom,0px));touch-action:none;box-shadow:0 0 0 100vmax rgba(0,0,0,.5)}'
    + '.ef-menu.ef-sheet::before{content:"";display:block;width:40px;height:4px;margin:4px auto 10px;border-radius:9px;background:#888}'
    + '#hot .hr,main .hr{scroll-snap-type:x mandatory}.hr>*{scroll-snap-align:start}'
    + 'body .fabs .ef-fab{pointer-events:auto;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#e5232e!important;color:#fff!important;box-shadow:0 6px 18px rgba(0,0,0,.4)}'
    + '.ef-kur{position:fixed;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;border:2px solid var(--acc,#e5232e);border-radius:50%;pointer-events:none;z-index:2147483647;opacity:0;transition:scale .15s,opacity .2s}';
  d.head.appendChild(css);

  /* Sticky header: mengecil saat scroll. margin-bottom mengganti selisih tinggi supaya halaman tidak loncat. */
  if (top) {
    var kecil = false;
    var atur = function () {
      var mau = kecil ? scrollY > 8 : scrollY > 60;
      if (mau === kecil) return;
      var h = top.offsetHeight;
      kecil = mau; top.classList.toggle('ef-kecil', mau);
      if (mau) {
        var baru = Math.max(56, h - 20);
        top.style.setProperty('height', baru + 'px', 'important');
        top.style.setProperty('min-height', baru + 'px', 'important');
        top.style.setProperty('margin-bottom', (h - baru) + 'px', 'important');
      } else ['height', 'min-height', 'margin-bottom'].forEach(function (p) { top.style.removeProperty(p); });
    };
    addEventListener('scroll', atur, { passive: true }); atur();
  }

  /* Dropdown menu di header */
  if (top) {
    var btn = d.createElement('button');
    btn.type = 'button'; btn.className = 'ib'; btn.id = 'efdd';
    btn.setAttribute('aria-label', 'Menu info'); btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>';
    var menu = d.createElement('div');
    menu.className = 'ef-menu'; menu.hidden = true;
    menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Menu info');
    var hp = function () { return mm('(max-width:600px)'); };
    [['Beranda', '/'], ['Bantuan', '/bantuan.html'], ['Tentang', '/tentang.html'], ['Privasi', '/privasi.html'], ['Syarat', '/syarat.html']].forEach(function (x) {
      var a = d.createElement('a'); a.textContent = x[0]; a.href = x[1]; menu.appendChild(a);
    });
    [['display','inline-grid'],['place-items','center'],['flex','0 0 42px'],['width','42px'],['height','42px'],['border-radius','50%'],['order','2']].forEach(function (s) { btn.style.setProperty(s[0], s[1], 'important'); });
    top.insertBefore(btn, d.getElementById('th'));
    d.body.appendChild(menu);
    var tutup = function () { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', function () {
      if (!menu.hidden) return tutup();
      var r = btn.getBoundingClientRect(), W = d.documentElement.clientWidth;
      menu.classList.toggle('ef-sheet', hp()); // HP: bottom sheet, layar lebar: dropdown
      menu.style.top = hp() ? '' : (r.bottom + 8) + 'px';
      menu.style.right = hp() ? '' : Math.min(W - 200, Math.max(8, W - r.right)) + 'px';
      menu.hidden = false; btn.setAttribute('aria-expanded', 'true');
    });
    d.addEventListener('click', function (e) { if (!btn.contains(e.target)) tutup(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutup(); });
    addEventListener('scroll', tutup, { passive: true });
    geser(menu, 'y', tutup);
  }

  /* Swipe to dismiss: menu samping digeser ke kanan untuk menutup */
  var drw = d.getElementById('drw'), mn = d.getElementById('mn');
  if (drw && mn) geser(drw, 'x', function () { if (drw.classList.contains('on')) mn.click(); });

  /* Floating action button: cari tool */
  var fabs = d.getElementById('fabs');
  if (fabs) {
    var cari = d.createElement('a');
    cari.className = 'ef-fab'; cari.href = '/semua-tool'; cari.setAttribute('aria-label', 'Cari tool');
    cari.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg>';
    fabs.appendChild(cari);
  }

  if (diam) return;

  /* Scroll reveal: sekali per elemen, hanya yang awalnya di bawah layar. Elemen tidak pernah disimpan
     dalam keadaan tersembunyi, jadi kalau gagal konten tetap tampil. */
  if (main && window.IntersectionObserver && Element.prototype.animate) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var el = e.target;
        if (!el.efSiap) { el.efSiap = true; if (e.isIntersecting) io.unobserve(el); return; }
        if (!e.isIntersecting) return;
        io.unobserve(el);
        el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' });
      });
    });
    var pindai = function () {
      main.querySelectorAll('.lhc,.nxg,.tr,.card,#hot .hc').forEach(function (el) {
        if (!el.efAda) { el.efAda = true; io.observe(el); }
      });
    };
    pindai();
    new MutationObserver(pindai).observe(main, { childList: true, subtree: true });
  }

  if (!mouse) return; // magnet dan kursor hanya untuk mouse

  var kur = d.createElement('div'); kur.className = 'ef-kur'; kur.setAttribute('aria-hidden', 'true'); d.body.appendChild(kur);
  var mag = null;
  var lepas = function () { if (mag) { mag.style.translate = ''; mag = null; } };
  d.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    kur.style.opacity = '1';
    kur.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px)';
    var t = e.target.closest && e.target.closest('button,a,[role="button"]');
    kur.style.scale = t ? '1.5' : '1';
    if (t && t.offsetWidth > 240) t = null; // tombol lebar tidak ditarik
    if (t !== mag) { lepas(); mag = t; }
    if (mag) {
      var r = mag.getBoundingClientRect();
      mag.style.translate = ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1) + 'px';
    }
  }, { passive: true });
  d.documentElement.addEventListener('mouseleave', function () { kur.style.opacity = '0'; lepas(); });
})();

/* Bottom bar berisi 4 menu: bagi lebarnya rata */
(function () {
  var b = document.getElementById('bnav');
  if (b) [['grid-template-columns', 'repeat(4,minmax(0,1fr))']].forEach(function (s) { b.style.setProperty(s[0], s[1], 'important'); });
})();
