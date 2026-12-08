/* Waktu sholat + jam real-time WIB di beranda (di bawah "Apa itu Malik Tools?").
   Jadwal dihitung langsung di browser (tanpa API/internet): Subuh 20°, Isya 18°, Ashar mazhab Syafi'i,
   ihtiyath +2 menit (acuan Kemenag RI). Selisih dengan jadwal resmi bisa 1 sampai 2 menit.
   Semua waktu memakai WIB (UTC+7) apa pun zona waktu HP. Tanpa animasi/efek berat.
   Tidak ada const/let tingkat atas (lingkup global dipakai bersama), semua di dalam IIFE. */
(function () {
  'use strict';
  var CITIES = [['Jakarta', -6.2088, 106.8456], ['Bogor', -6.5971, 106.806], ['Bandung', -6.9175, 107.6191], ['Semarang', -6.9667, 110.4167], ['Yogyakarta', -7.7956, 110.3695], ['Surabaya', -7.2575, 112.7521], ['Malang', -7.9666, 112.6326], ['Medan', 3.5952, 98.6722], ['Palembang', -2.9761, 104.7754], ['Padang', -0.9471, 100.4172], ['Pekanbaru', 0.5071, 101.4478], ['Pontianak', -0.0263, 109.3425], ['Bandar Lampung', -5.4292, 105.261], ['Banda Aceh', 5.5483, 95.3238]];
  var NAMES = ['Subuh', 'Terbit', 'Dzuhur', 'Ashar', 'Maghrib', 'Isya'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HMON = ['Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  var TZ = 7, KEY = 'mt_sholat_city';
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  function sin(d) { return Math.sin(d * D2R); }
  function cos(d) { return Math.cos(d * D2R); }
  function tan(d) { return Math.tan(d * D2R); }
  function asin(x) { return Math.asin(x) * R2D; }
  function acos(x) { return Math.acos(x) * R2D; }
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function jd(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPos(j) {
    var D = j - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360),
      L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D,
      RA = fix(Math.atan2(cos(e) * sin(L), cos(L)) * R2D / 15, 24);
    return { d: asin(sin(e) * sin(L)), eq: q / 15 - RA };
  }
  /* Menit sejak 00:00 WIB untuk [Subuh, Terbit, Dzuhur, Ashar, Maghrib, Isya] */
  function calc(y, m, d, lat, lng) {
    var J = jd(y, m, d) - lng / (15 * 24);
    function mid(t) { return fix(12 - sunPos(J + t).eq, 24); }
    function ang(a, t, ccw) {
      var dec = sunPos(J + t).d, v = (-sin(a) - sin(dec) * sin(lat)) / (cos(dec) * cos(lat));
      if (v > 1) v = 1; if (v < -1) v = -1;
      var h = acos(v) / 15;
      return mid(t) + (ccw ? -h : h);
    }
    function asr(t) {
      var dec = sunPos(J + t).d, a = -Math.atan(1 / (1 + tan(Math.abs(lat - dec)))) * R2D;
      return ang(a, t, false);
    }
    var t = { f: 5, r: 6, z: 12, a: 13, m: 18, i: 18 }, k;
    for (k = 0; k < 2; k++) {
      t = { f: ang(20, t.f / 24, true), r: ang(0.833, t.r / 24, true), z: mid(t.z / 24), a: asr(t.a / 24), m: ang(0.833, t.m / 24, false), i: ang(18, t.i / 24, false) };
    }
    var off = TZ - lng / 15, ih = 2;
    return [t.f + off, t.r + off, t.z + off, t.a + off, t.m + off, t.i + off].map(function (h, i) {
      return Math.round(h * 60 + (i === 1 ? -ih : ih));
    });
  }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function hm(min) { min = ((min % 1440) + 1440) % 1440; return p2(Math.floor(min / 60)) + ':' + p2(min % 60); }
  function wib(offDays) {
    var n = new Date(Date.now() + TZ * 3600000 + (offDays || 0) * 864e5);
    return { y: n.getUTCFullYear(), m: n.getUTCMonth() + 1, d: n.getUTCDate(), h: n.getUTCHours(), i: n.getUTCMinutes(), s: n.getUTCSeconds() };
  }
  function hijri() {
    try {
      var f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Jakarta' }), o = {};
      f.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      var y = parseInt(o.relatedYear || o.year, 10), mo = parseInt(o.month, 10), d = parseInt(o.day, 10);
      if (!y || !mo || !d || mo > 12) return '';
      return d + ' ' + HMON[mo - 1] + ' ' + y + ' H';
    } catch (e) { return ''; }
  }
  function cityIdx() {
    var v = ''; try { v = localStorage.getItem(KEY) || ''; } catch (e) { }
    for (var i = 0; i < CITIES.length; i++) if (CITIES[i][0] === v) return i;
    return 0;
  }
  function minaret(cx, top) {
    var b = 152, x = cx, t = top, s = '';
    s += '<path class="mfs" d="M' + x + ' ' + t + 'V' + (t - 6) + '" stroke-width="1.3" fill="none"/><circle cx="' + x + '" cy="' + (t - 7) + '" r="1.7" fill="#f6d58a"/>';
    s += '<path class="zmd" d="M' + (x - 5.6) + ' ' + (t + 17) + 'C' + (x - 5.6) + ' ' + (t + 9) + ' ' + (x - 2.2) + ' ' + (t + 5) + ' ' + x + ' ' + t + 'C' + (x + 2.2) + ' ' + (t + 5) + ' ' + (x + 5.6) + ' ' + (t + 9) + ' ' + (x + 5.6) + ' ' + (t + 17) + 'Z"/>';
    s += '<path class="zrm" d="M' + (x + 5.6) + ' ' + (t + 17) + 'C' + (x + 5.6) + ' ' + (t + 9) + ' ' + (x + 2.2) + ' ' + (t + 5) + ' ' + x + ' ' + (t + 1.5) + 'C' + (x + 3.4) + ' ' + (t + 7) + ' ' + (x + 4.4) + ' ' + (t + 11) + ' ' + (x + 4.3) + ' ' + (t + 17) + 'Z"/>';
    s += '<rect class="mf" x="' + (x - 9) + '" y="' + (t + 17) + '" width="18" height="3" rx="1"/>';
    s += '<path class="mfs" d="M' + (x - 9) + ' ' + (t + 17) + 'v-2.6M' + (x - 4.5) + ' ' + (t + 17) + 'v-2M' + x + ' ' + (t + 17) + 'v-2M' + (x + 4.5) + ' ' + (t + 17) + 'v-2M' + (x + 9) + ' ' + (t + 17) + 'v-2.6" stroke-width=".9" fill="none"/>';
    s += '<path class="zmd" d="M' + (x - 4) + ' ' + (t + 20) + 'H' + (x + 4) + 'L' + (x + 4.6) + ' ' + (t + 44) + 'H' + (x - 4.6) + 'Z"/>';
    s += '<rect class="zrm" x="' + (x + 2.2) + '" y="' + (t + 20) + '" width="1.3" height="24"/>';
    s += '<rect class="mf" x="' + (x - 11) + '" y="' + (t + 44) + '" width="22" height="3.4" rx="1.2"/>';
    s += '<path class="mfs" d="M' + (x - 11) + ' ' + (t + 44) + 'v-3M' + (x - 5.5) + ' ' + (t + 44) + 'v-2.2M' + x + ' ' + (t + 44) + 'v-2.2M' + (x + 5.5) + ' ' + (t + 44) + 'v-2.2M' + (x + 11) + ' ' + (t + 44) + 'v-3" stroke-width=".9" fill="none"/>';
    s += '<path class="zmd" d="M' + (x - 5.2) + ' ' + (t + 47.4) + 'H' + (x + 5.2) + 'L' + (x + 7.2) + ' ' + b + 'H' + (x - 7.2) + 'Z"/>';
    s += '<rect class="zrm" x="' + (x + 3.4) + '" y="' + (t + 48) + '" width="1.6" height="' + (b - t - 48) + '"/>';
    s += '<rect class="mf" x="' + (x - 8.6) + '" y="' + (t + 70) + '" width="17.2" height="2.6" rx="1"/>';
    s += '<rect x="' + (x - 8.6) + '" y="' + (t + 70) + '" width="17.2" height=".8" fill="#f6d58a" opacity=".35"/>';
    return s;
  }
  function wing(x0) {
    var s = '<rect class="zmd" x="' + x0 + '" y="130" width="26" height="22"/><rect class="mf" x="' + (x0 - 2) + '" y="127.5" width="30" height="3.4" rx="1.2"/><rect x="' + (x0 - 2) + '" y="127.5" width="30" height=".9" fill="#f6d58a" opacity=".35"/>', i;
    s += '<g style="opacity:var(--wo)">';
    for (i = 0; i < 3; i++) s += arch(x0 + 5 + i * 8, 136, 152, 5.4);
    return s + '</g>';
  }
  function sdome(cx) {
    var l = cx - 14, r = cx + 14;
    return '<rect class="mf" x="' + (l - 1) + '" y="104" width="30" height="3" rx="1"/>'
      + '<path class="zmd" d="M' + l + ' 104C' + l + ' 96 ' + (cx - 7) + ' 92 ' + (cx - 2) + ' 88.5C' + (cx - 1) + ' 87.6 ' + cx + ' 86.6 ' + cx + ' 85C' + cx + ' 86.6 ' + (cx + 1) + ' 87.6 ' + (cx + 2) + ' 88.5C' + (cx + 7) + ' 92 ' + r + ' 96 ' + r + ' 104Z"/>'
      + '<path class="zrm" d="M' + r + ' 104C' + r + ' 96 ' + (cx + 7) + ' 92 ' + (cx + 2) + ' 88.5C' + (cx + 1) + ' 87.6 ' + cx + ' 86.6 ' + cx + ' 85.4C' + (cx + 4) + ' 90 ' + (r - 3) + ' 95 ' + (r - 3.4) + ' 104Z"/>'
      + '<path class="mfs" d="M' + cx + ' 85V80" stroke-width="1.3" fill="none"/><circle cx="' + cx + '" cy="79" r="1.7" fill="#f6d58a"/>';
  }
  function slits(cx, top) {
    var s = '', i, o = [[22, 10], [54, 14], [76, 10]];
    for (i = 0; i < 3; i++) s += '<rect class="wn" x="' + (cx - 1.2) + '" y="' + (top + o[i][0]) + '" width="2.4" height="' + o[i][1] + '" rx="1.2" fill="#f6d58a" style="animation-delay:-' + (i * 1.3) + 's"/>';
    return s;
  }
  function arch(cx, y0, y1, w) {
    var r = w / 2; return '<path d="M' + (cx - r) + ' ' + y1 + 'V' + y0 + 'a' + r + ' ' + r + ' 0 0 1 ' + w + ' 0V' + y1 + 'Z" class="wn" style="animation-delay:-' + ((cx * 7) % 5) + 's" fill="url(#sltwin)"/>';
  }
  function palm(x, h, f, dl) {
    var tx = x + f * 5, ty = 152 - h;
    return '<g class="pm" style="animation-delay:-' + dl + 's"><path class="mfs" d="M' + x + ' 152Q' + (x + f * 8) + ' ' + (152 - h / 2) + ' ' + tx + ' ' + ty + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
      + '<path class="mfs" d="M' + tx + ' ' + ty + 'q-16 -2 -23 13M' + tx + ' ' + ty + 'q16 -2 23 13M' + tx + ' ' + ty + 'q-12 -11 -21 -5M' + tx + ' ' + ty + 'q12 -11 21 -5M' + tx + ' ' + ty + 'q-2 -9 3 -13" stroke-width="2" fill="none" stroke-linecap="round"/></g>';
  }
  function lantern(x, y, len, dl) {
    return '<g class="zlt" style="animation-delay:-' + dl + 's"><path d="M' + x + ' ' + y + 'v' + len + '" stroke="#f6d58a" stroke-width=".6" fill="none"/>'
      + '<circle class="zfg" cx="' + x + '" cy="' + (y + len + 4) + '" r="7" fill="#ffd27a"/>'
      + '<rect x="' + (x - 2) + '" y="' + (y + len) + '" width="4" height="8" rx="1.6" fill="url(#sltwin)"/>'
      + '<path d="M' + (x - 2.4) + ' ' + (y + len) + 'h4.8" stroke="#f6d58a" stroke-width="1" fill="none"/></g>';
  }
  function lights() {
    var o = '', i, x;
    for (i = 0; i <= 12; i++) {
      x = 112 + i * 9.67;
      o += '<circle class="tw" style="animation-delay:-' + (i * .37).toFixed(2) + 's;animation-duration:' + (1.8 + (i % 3) * .6) + 's" cx="' + x.toFixed(1) + '" cy="115.6" r="1" fill="#ffe7a8"/>';
    }
    return o;
  }
  var SPARK = [[48, 30], [212, 14], [306, 66], [132, 46], [18, 84]];
  var STARS = [[24, 22, 1.2], [60, 44, 1], [100, 18, 1.4], [136, 36, 1], [196, 24, 1.2], [226, 48, 1], [270, 16, 1.3], [320, 52, 1], [44, 74, 1], [14, 56, 1.1], [300, 86, 1], [170, 20, 1.1], [88, 66, .9], [240, 30, .9], [124, 10, .9], [292, 34, 1]];
  var FF = [[56, 146, 7, 5.2], [88, 142, -6, 6.4], [124, 150, 8, 4.8], [216, 148, -7, 5.8], [252, 144, 6, 6.8], [290, 148, -8, 5], [178, 154, 5, 7]];
  var ART = '<svg viewBox="0 0 340 176" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">'
    + '<defs><linearGradient id="sltsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--k1)"/><stop offset=".62" style="stop-color:var(--k2)"/><stop offset="1" style="stop-color:var(--k3)"/></linearGradient>'
    + '<radialGradient id="sltglow" cx=".5" cy="1" r=".62"><stop offset="0" style="stop-color:var(--acc,#e5232e)" stop-opacity=".5"/><stop offset="1" style="stop-color:var(--acc,#e5232e)" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="sltwin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeab0"/><stop offset="1" stop-color="#e0a94a"/></linearGradient>'
    + '<linearGradient id="sltdome" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16233d" style="stop-color:color-mix(in srgb,var(--mf) 68%,var(--k3))"/><stop offset=".7" stop-color="#0b1020" style="stop-color:var(--mf)"/></linearGradient>'
    + '<radialGradient id="sltaura" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#f6d58a" stop-opacity=".26"/><stop offset=".6" stop-color="#f6d58a" stop-opacity=".07"/><stop offset="1" stop-color="#f6d58a" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="sltpool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2640" style="stop-color:color-mix(in srgb,var(--k3) 58%,var(--mf))"/><stop offset="1" stop-color="#0b1020" style="stop-color:var(--mf)"/></linearGradient>'
    + '<linearGradient id="sltbeam" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="-170" y2="140"><stop offset="0" style="stop-color:var(--bc)" stop-opacity=".5"/><stop offset="1" style="stop-color:var(--bc)" stop-opacity="0"/></linearGradient>'
    + '<clipPath id="sltcp"><rect x="0" y="158" width="340" height="18"/></clipPath>'
    + '<mask id="sltmoon" maskUnits="userSpaceOnUse" x="-30" y="-30" width="60" height="60"><rect x="-30" y="-30" width="60" height="60" fill="#fff"/><circle cx="6" cy="-4" r="11.5" fill="#000"/></mask>'
    + '<mask id="sltfin" maskUnits="userSpaceOnUse" x="-8" y="-8" width="16" height="16"><rect x="-8" y="-8" width="16" height="16" fill="#fff"/><circle cx="0" cy="-2.2" r="3.7" fill="#000"/></mask></defs>'
    + '<rect width="340" height="176" fill="url(#sltsky)"/><rect class="gl" width="340" height="176" fill="url(#sltglow)"/>'
    + '<g class="strs">' + STARS.map(function (s) { return '<circle class="tw" style="animation-delay:-' + ((s[0] * 3) % 7 / 2) + 's;animation-duration:' + (2.4 + (s[1] % 4) * .8) + 's" cx="' + s[0] + '" cy="' + s[1] + '" r="' + s[2] + '" fill="#fff" opacity=".8"/>'; }).join('')
    + SPARK.map(function (k, i) { return '<g transform="translate(' + k[0] + ',' + k[1] + ')"><path class="zsp" style="animation-delay:-' + (i * 1.1) + 's" d="M0 -3.4L.8 -.8L3.4 0L.8 .8L0 3.4L-.8 .8L-3.4 0L-.8 -.8Z" fill="#fff"/></g>'; }).join('')
    + '<path class="ss" d="M214 30L240 18" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity="0"/></g>'
    + '<g class="bdy"><g class="moon"><circle r="34" fill="#f6d58a" opacity=".035"/><circle class="mh" r="22" fill="#f6d58a" opacity=".07"/><circle r="14" fill="#f6d58a" mask="url(#sltmoon)"/><circle cx="-3" cy="5" r="1.1" fill="#d9b86a" opacity=".5"/><circle cx="-6.5" cy="-1" r=".8" fill="#d9b86a" opacity=".4"/></g>'
    + '<g class="sun"><g class="zbm"><path d="M0 0L-170 140L-130 164Z" fill="url(#sltbeam)"/><path d="M0 0L-112 164L-58 172Z" fill="url(#sltbeam)"/><path d="M0 0L-236 98L-208 132Z" fill="url(#sltbeam)"/></g><circle r="30" style="fill:var(--bc)" opacity=".07"/><circle r="24" style="fill:var(--bc)" opacity=".13"/><g class="ry"><path d="M0 -18V-24M0 18V24M-18 0H-24M18 0H24M12.7 12.7L17 17M-12.7 -12.7L-17 -17M12.7 -12.7L17 -17M-12.7 12.7L-17 17" stroke-width="1.6" stroke-linecap="round" fill="none" style="stroke:var(--bc)" opacity=".6"/></g><circle r="13" style="fill:var(--bc)"/></g></g>'
    + '<g class="cl1" fill="#fff"><ellipse cx="70" cy="88" rx="32" ry="4.5"/><ellipse cx="96" cy="83" rx="20" ry="3.5"/></g>'
    + '<g class="cl2" fill="#fff"><ellipse cx="270" cy="100" rx="36" ry="4.5"/><ellipse cx="244" cy="95" rx="22" ry="3.5"/></g>'
    + '<g class="cl1" style="animation-duration:70s;animation-delay:-30s" fill="#fff"><ellipse cx="170" cy="70" rx="24" ry="3.2"/><ellipse cx="190" cy="66" rx="14" ry="2.6"/></g>'
    + '<g class="brd" style="opacity:var(--su)"><path class="mfs" d="M0 40q3 -3.5 6 0q3 -3.5 6 0" fill="none" stroke-width="1.3" stroke-linecap="round"/><path class="mfs" style="animation-delay:-.3s" d="M-10 48q2.5 -3 5 0q2.5 -3 5 0" fill="none" stroke-width="1.1" stroke-linecap="round"/><path class="mfs" style="animation-delay:-9s" d="M0 56q2.5 -3 5 0q2.5 -3 5 0" fill="none" stroke-width="1.2" stroke-linecap="round"/></g>'
    + '<path class="mf" opacity=".32" d="M0 150V141H14V135Q20 125 26 135V141H44V133H46.5V141H68V139Q78 129 88 139V150Z"/>'
    + '<path class="mf" opacity=".32" d="M252 150V138Q262 128 272 138V141H296V131H298.5V141H316V135Q322 125 328 135V141H340V150Z"/>'
    + '<path class="mf" opacity=".4" d="M0 140Q40 126 96 137T200 132T340 136V160H0Z"/>'
    + palm(26, 62, 1, 0) + palm(316, 50, -1, 2.5)
    + '<rect class="mf" y="150" width="340" height="8"/>'
    + '<g class="zms" style="opacity:calc(.1 + var(--so)*.12 + var(--co)*.12)"><ellipse cx="86" cy="152" rx="64" ry="6" fill="#fff" opacity=".5"/><ellipse class="zms2" cx="256" cy="153" rx="58" ry="5" fill="#fff" opacity=".5"/></g>'
    + '<ellipse cx="170" cy="112" rx="118" ry="62" fill="url(#sltaura)" style="opacity:calc(var(--wo)*.9 + var(--su)*.15)"/>'
    + '<g id="sltmsj">' + minaret(66, 56) + minaret(274, 56) + wing(82) + wing(232)
    + '<rect class="zmd" x="108" y="112" width="124" height="40"/>'
    + '<rect class="mf" x="104" y="109.5" width="132" height="4" rx="1.4"/><rect x="104" y="109.5" width="132" height="1" fill="#f6d58a" opacity=".4"/>'
    + sdome(126) + sdome(214)
    + '<rect class="zmd" x="140" y="90" width="60" height="22"/><rect class="mf" x="136" y="87" width="68" height="4" rx="1.5"/><rect x="136" y="87" width="68" height="1" fill="#f6d58a" opacity=".4"/>'
    + '<path class="zmd" d="M136 88C136 73 146 64 157 58C163 54.5 167.5 51 170 46C172.5 51 177 54.5 183 58C194 64 204 73 204 88Z"/>'
    + '<path class="zrm" d="M170 46C172.5 51 177 54.5 183 58C194 64 204 73 204 88L199.4 88C198.8 76 191 67 181.5 61.5C176.5 58.5 172.5 53 170 47.6Z"/>'
    + '<path class="zrb" d="M170 48C166 62 160.5 76 157.5 88M170 48V88M170 48C174 62 179.5 76 182.5 88" fill="none"/>'
    + '<path class="zrb" d="M136 88C136 73 146 64 157 58C163 54.5 167.5 51 170 46" fill="none" stroke-width="1" style="opacity:calc(var(--mo)*.3 + var(--su)*.15)"/>'
    + '<path class="mfs" d="M170 46V41" stroke-width="1.6" fill="none"/><circle cx="170" cy="39.8" r="2.1" fill="#f6d58a"/><g transform="translate(170,31)"><circle class="zfg" r="11" fill="#f6d58a"/><circle r="4.6" fill="#f6d58a" mask="url(#sltfin)"/></g>'
    + '<path class="zmd" d="M150 152V128C150 119 160 113 170 107C180 113 190 119 190 128V152Z"/>'
    + '<path d="M150 152V128C150 119 160 113 170 107C180 113 190 119 190 128V152" fill="none" stroke="#f6d58a" stroke-width=".8" opacity=".55"/>'
    + '<g style="opacity:var(--wo)">'
    + '<path class="wn" d="M158 152V133C158 127 164 122.5 170 118.5C176 122.5 182 127 182 133V152Z" fill="url(#sltwin)"/>'
    + '<path d="M170 122V152M158 140H182" stroke="#6b4a18" stroke-width=".9" opacity=".45"/>'
    + arch(170, 94, 112, 8) + arch(159, 96, 112, 6) + arch(181, 96, 112, 6) + arch(148, 98, 112, 5) + arch(192, 98, 112, 5)
    + arch(126, 128, 152, 8) + arch(214, 128, 152, 8) + arch(143, 132, 152, 6) + arch(197, 132, 152, 6)
    + arch(116, 133, 152, 5) + arch(224, 133, 152, 5)
    + slits(66, 56) + slits(274, 56) + lights() + lantern(147, 113, 5, 0) + lantern(193, 113, 7, 1.7) + '</g></g>'
    + '<rect x="0" y="158" width="340" height="18" fill="url(#sltpool)"/>'
    + '<g clip-path="url(#sltcp)"><g class="zrw"><use href="#sltmsj" transform="translate(0,310) scale(1,-1)" opacity=".24"/></g></g>'
    + '<path d="M0 158.4H340" stroke="#fff" stroke-width=".6" opacity=".18"/>'
    + '<g style="opacity:calc(var(--wo)*.5 + var(--su)*.5)"><rect class="zpl" x="130" y="162" width="26" height="1.2" rx=".6" fill="#f6d58a"/><rect class="zpl" style="animation-delay:-1.4s" x="176" y="165.5" width="34" height="1.2" rx=".6" fill="#f6d58a"/><rect class="zpl" style="animation-delay:-2.6s" x="104" y="169" width="22" height="1" rx=".5" fill="#f6d58a"/><rect class="zpl" style="animation-delay:-.8s" x="214" y="171.5" width="28" height="1" rx=".5" fill="#f6d58a"/></g>'
    + '<g style="opacity:var(--wo)"><rect class="rf" x="162" y="160" width="16" height="2" rx="1" fill="#f6d58a"/><rect class="rf" style="animation-delay:-1.2s" x="165" y="164" width="10" height="2" rx="1" fill="#f6d58a"/><rect class="rf" style="animation-delay:-2.4s" x="167" y="168" width="6" height="1.6" rx=".8" fill="#f6d58a"/></g>'
    + '<g style="opacity:var(--so)">' + FF.map(function (f) { return '<circle class="ff" style="--dx:' + f[2] + 'px;animation-delay:-' + (f[3] / 2) + 's;animation-duration:' + f[3] + 's" cx="' + f[0] + '" cy="' + f[1] + '" r="1.3" fill="#ffe7a8"/>'; }).join('') + '</g>'
    + '</svg>';
  var PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  var CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ICONS = [
    '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 6v3M5.6 10.6l1.8 1.8M18.4 10.6l-1.8 1.8"/>',
    '<path d="M4 18h16M8 18a4 4 0 0 1 8 0M12 5v6M9.5 7.5L12 5l2.5 2.5"/>',
    '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    '<circle cx="12" cy="10" r="3.5"/><path d="M12 3v1.5M4.5 10H6M18 10h1.5M6.7 4.7l1 1M17.3 4.7l-1 1M5 19h14"/>',
    '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v4M9.5 6.5L12 9l2.5-2.5"/>',
    '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'];
  function modeOf(sec, t) {
    var m = sec / 60;
    return m < t[0] ? 'night' : m < t[1] ? 'dawn' : m < (t[1] + t[2]) / 2 ? 'morn' : m < t[3] ? 'day' : m < t[4] ? 'aft' : m < t[5] ? 'dusk' : 'night';
  }
  function css() {
    if (document.getElementById('sltcss')) return;
    var s = document.createElement('style'); s.id = 'sltcss';
    s.textContent = '.slt{margin:14px 0}'
      + '.sltc{position:relative;background:var(--s2,var(--panel));border:1px solid var(--line,var(--bd));border-radius:22px;padding:18px 16px 16px;color:var(--ink)}'
      + '.sltc::before{content:\"\";position:absolute;left:16px;top:0;width:34px;height:4px;border-radius:0 0 6px 6px;background:var(--acc);z-index:3}'
      + '.sltb{--k1:#090f1f;--k2:#16233d;--k3:#2b3452;--mf:#070b14;--co:.07;--so:1;--wo:1;--mo:1;--su:0;--bx:254px;--by:52px;--bc:#f6d58a;--go:.5;position:relative;height:196px;margin:-18px -16px 0;overflow:hidden;border-radius:21px 21px 0 0;background:var(--k1)}'
      + '.sltb[data-m=dawn]{--k1:#1a2547;--k2:#5d5388;--k3:#f0a27e;--mf:#0b1020;--co:.14;--so:.35;--wo:.8;--mo:0;--su:.95;--bx:296px;--by:112px;--bc:#ffd9a0;--go:.6}'
      + '.sltb[data-m=morn]{--k1:#3a86d6;--k2:#86c3ee;--k3:#fbe6b8;--mf:#10213d;--co:.5;--so:0;--wo:0;--mo:0;--su:1;--bx:262px;--by:76px;--bc:#fff3c4;--go:.15}'
      + '.sltb[data-m=day]{--k1:#1c68c9;--k2:#4fa0e6;--k3:#b4def6;--mf:#0e2140;--co:.6;--so:0;--wo:0;--mo:0;--su:1;--bx:214px;--by:36px;--bc:#fff6c8;--go:.1}'
      + '.sltb[data-m=aft]{--k1:#2f63ad;--k2:#e8a766;--k3:#f8d79a;--mf:#1a1f38;--co:.38;--so:0;--wo:.15;--mo:0;--su:1;--bx:262px;--by:84px;--bc:#ffe2a3;--go:.35}'
      + '.sltb[data-m=dusk]{--k1:#171a4a;--k2:#7b3f7e;--k3:#f0805c;--mf:#090b18;--co:.1;--so:.55;--wo:1;--mo:.85;--su:0;--bx:254px;--by:66px;--bc:#f6d58a;--go:.5}'
      + '.sltb>svg{display:block;position:absolute;left:0;right:0;bottom:0;width:100%;height:auto}'
      + '.sltb .mf{fill:var(--mf)}.sltb .mfs{stroke:var(--mf)}'
      + '.sltb .gl{opacity:var(--go)}.sltb .strs{opacity:var(--so)}.sltb .cl1,.sltb .cl2{opacity:var(--co)}'
      + '.sltb .bdy{transform:translate(var(--bx),var(--by))}.sltb .moon{opacity:var(--mo)}.sltb .sun{opacity:var(--su)}'
      + '.sltb::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:14px;background:linear-gradient(to bottom,transparent,var(--s2,var(--panel)))}'
      + '.slth{position:absolute;z-index:2;top:14px;left:16px;right:16px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.6)}'
      + '.sltk{font-size:12px;font-weight:700;font-variant-numeric:tabular-nums;color:#fff;background:rgba(8,12,22,.55);border:1px solid rgba(255,255,255,.22);border-radius:99px;padding:3px 10px;white-space:nowrap;text-shadow:none;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}'
      + '.sltn{position:relative;z-index:1;display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:14px 0 14px}'
      + '.sltn b{font-size:34px;line-height:1.05;font-weight:800;letter-spacing:-.02em;font-family:var(--f-ui,inherit)}'
      + '.sltp{font-size:14px;font-weight:700;font-variant-numeric:tabular-nums;padding:4px 11px;border-radius:99px;border:1px solid var(--line2,var(--bd));background:var(--s2,var(--panel))}'
      + '.sltr{border-radius:18px;padding:12px 12px 14px;color:#fff;background:linear-gradient(135deg,var(--acc),color-mix(in srgb,var(--acc) 62%,#000))}'
      + '.sltrl{display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;opacity:.9;margin:0 2px 8px}'
      + '.sltdg{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;gap:4px}'
      + '.sltdg>div{background:rgba(255,255,255,.16);border-radius:13px;padding:8px 4px 6px;text-align:center}'
      + '.sltdg b{display:block;font-size:30px;line-height:1;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:.01em}'
      + '.sltdg small{display:block;margin-top:4px;font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;opacity:.8}'
      + '.sltdg em{font-style:normal;font-size:22px;font-weight:800;opacity:.7;margin-top:-10px}'
      + '.sltpb{display:block;height:5px;border-radius:99px;background:rgba(255,255,255,.28);margin-top:12px;overflow:hidden}'
      + '.sltpb s{display:block;height:100%;width:0;border-radius:99px;background:#fff;text-decoration:none;transition:width .9s linear}'
      + '.sltm{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:14px 0 12px}'
      + '.sltm>span,.sltq{font-size:12px;line-height:1.2;border:1px solid var(--line2,var(--bd));border-radius:99px;padding:6px 10px;color:var(--muted);background:transparent;white-space:nowrap}'
      + '.sltd{position:relative}'
      + '.sltq{display:inline-flex;align-items:center;gap:6px;color:var(--ink);font-weight:600;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;transition:border-color .15s,background .15s}'
      + '.sltq:focus-visible{outline:2px solid var(--acc);outline-offset:2px}'
      + '.sltd.open .sltq{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,transparent)}'
      + '.sltq svg{width:13px;height:13px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}'
      + '.sltq .chev{width:12px;height:12px;transition:transform .15s}'
      + '.sltd.open .chev{transform:rotate(180deg)}'
      + '.sltl{display:none;position:absolute;z-index:30;top:calc(100% + 8px);left:0;min-width:210px;max-height:252px;overflow-y:auto;overscroll-behavior:contain;padding:6px;background:var(--s2,var(--panel));border:1px solid var(--line2,var(--bd));border-radius:16px;box-shadow:0 18px 40px -10px rgba(0,0,0,.55);scrollbar-width:thin}'
      + '.sltd.up .sltl{top:auto;bottom:calc(100% + 8px)}'
      + '.sltd.open .sltl{display:block;animation:sltin .14s ease-out}'
      + '@keyframes sltin{from{opacity:0;transform:translateY(-4px)}}'
      + '.slto{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:11px;font-size:14px;font-weight:600;color:var(--ink);cursor:pointer;-webkit-tap-highlight-color:transparent}'
      + '.slto svg{width:15px;height:15px;flex:none;fill:none;stroke:var(--acc);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:0}'
      + '.slto.on{background:color-mix(in srgb,var(--acc) 14%,transparent)}'
      + '.slto.on svg{opacity:1}'
      + '.slto.act{background:color-mix(in srgb,var(--ink) 9%,transparent)}'
      + '.slto.on.act{background:color-mix(in srgb,var(--acc) 22%,transparent)}'
      + '.sltb svg *{transform-box:fill-box}'
      + '.sltb .tw{animation:sltw 3s ease-in-out infinite}'
      + '.sltb .wn{animation:sltwn 4s ease-in-out infinite}'
      + '.sltb .mh{transform-origin:center;animation:sltmh 5s ease-in-out infinite}'
      + '.sltb .cl1{animation:sltdr 46s linear infinite alternate}'
      + '.sltb .cl2{animation:sltdr 58s linear -20s infinite alternate-reverse}'
      + '.sltb .ss{animation:sltss 9s ease-in 2s infinite}'
      + '@keyframes sltw{0%,100%{opacity:.85}50%{opacity:.15}}'
      + '@keyframes sltwn{0%,100%{opacity:.95}50%{opacity:.62}}'
      + '@keyframes sltmh{0%,100%{transform:scale(1);opacity:.06}50%{transform:scale(1.2);opacity:.13}}'
      + '@keyframes sltdr{from{transform:translateX(-50px)}to{transform:translateX(90px)}}'
      + '@keyframes sltss{0%,86%{opacity:0;transform:translate(0,0)}88%{opacity:.95}100%{opacity:0;transform:translate(-70px,32px)}}'
      + '.sltb .pm{transform-origin:50% 100%;animation:sltpm 5s ease-in-out infinite}'
      + '.sltb .ff{opacity:0;animation:sltff 6s ease-out infinite}'
      + '.sltb .rf{animation:sltrf 3.6s ease-in-out infinite}'
      + '.sltb .brd{animation:sltbd 32s linear infinite}'
      + '.sltb .ry{transform-origin:center;animation:sltry 40s linear infinite}'
      + '.sltb .moon{animation:sltfl 7s ease-in-out infinite}'
      + '@keyframes sltpm{0%,100%{transform:rotate(-1.8deg)}50%{transform:rotate(1.8deg)}}'
      + '@keyframes sltff{0%{opacity:0;transform:translate(0,0)}25%{opacity:.95}100%{opacity:0;transform:translate(var(--dx,6px),-38px)}}'
      + '@keyframes sltrf{0%,100%{opacity:.55}50%{opacity:.15}}'
      + '@keyframes sltbd{from{transform:translateX(-40px)}to{transform:translateX(390px)}}'
      + '@keyframes sltry{to{transform:rotate(360deg)}}'
      + '@keyframes sltfl{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}'
      + '.slt.sltz .sltb svg *{animation-play-state:paused!important}'
      + '@media (prefers-reduced-motion:reduce){.sltb .pm,.sltb .ff,.sltb .rf,.sltb .brd,.sltb .ry,.sltb .moon{animation:none!important}.sltb .cl1,.sltb .cl2,.sltb .ss{animation:none!important}.sltb .tw{animation-duration:5s}.sltb .wn{animation-duration:7s}.sltb .mh{animation-duration:8s}.sltpb s{transition:none}}'
      + '.sltg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}'
      + '.slti{border:1px solid var(--line,var(--bd));border-radius:14px;padding:9px 10px 10px;background:var(--s1,var(--field));min-width:0}'
      + '.sltit{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:3px}'
      + '.slti small{font-size:12px;color:var(--muted)}'
      + '.slti svg{width:17px;height:17px;flex:none;fill:none;stroke:var(--muted);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
      + '.slti b{display:block;font-size:19px;line-height:1.2;font-weight:800;font-variant-numeric:tabular-nums}'
      + '.slti.on{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 14%,var(--s1,var(--field)));box-shadow:0 0 0 1px color-mix(in srgb,var(--acc) 40%,transparent)}'
      + '.slti.on svg{stroke:var(--acc)}.slti.on small{color:var(--ink)}'
      + '.slti.past{opacity:.5}'
      + '.sltf{margin:10px 0 0;font-size:11.5px;line-height:1.4;color:var(--muted)}'
      /* v537: tampilan baru (modern + hidup) */
      + '.sltb .zmd{fill:url(#sltdome)}.sltb .zrm{fill:var(--bc);opacity:calc(var(--su)*.5 + var(--mo)*.3)}'
      + '.sltb .zrb{stroke:var(--bc);stroke-width:.7;opacity:calc(var(--su)*.14 + var(--mo)*.12)}'
      + '.sltb .zbm{opacity:calc(var(--su)*.55);animation:sltbm 7s ease-in-out infinite;transform-origin:100% 0}'
      + '.sltb .zfg{opacity:.08;animation:sltfg 3.4s ease-in-out infinite}'
      + '.sltb .zsp{transform-origin:center;animation:sltsp 3.4s ease-in-out infinite}'
      + '.sltb .zlt{transform-origin:50% 0;animation:sltlt 4.2s ease-in-out infinite}'
      + '.sltb .zlt .zfg{opacity:.22;animation:none}'
      + '.sltb .zms{animation:sltms 22s ease-in-out infinite alternate}.sltb .zms2{animation:sltms 28s ease-in-out -9s infinite alternate-reverse}'
      + '.sltb .zrw{animation:sltrw 4.6s ease-in-out infinite}'
      + '.sltb .zpl{animation:sltpl 5s ease-in-out infinite}'
      + '.sltb .brd path{transform-origin:50% 100%;animation:sltfp .8s ease-in-out infinite}'
      + '@keyframes sltbm{0%,100%{opacity:calc(var(--su)*.4);transform:rotate(-1.5deg)}50%{opacity:calc(var(--su)*.7);transform:rotate(1.5deg)}}'
      + '@keyframes sltfg{0%,100%{opacity:.05;transform:scale(.9)}50%{opacity:.26;transform:scale(1.18)}}'
      + '@keyframes sltsp{0%,100%{opacity:.15;transform:scale(.4) rotate(0)}50%{opacity:1;transform:scale(1.1) rotate(45deg)}}'
      + '@keyframes sltlt{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(4deg)}}'
      + '@keyframes sltms{from{transform:translateX(-22px)}to{transform:translateX(26px)}}'
      + '@keyframes sltrw{0%,100%{transform:translateX(-.8px) scaleY(1)}50%{transform:translateX(.8px) scaleY(.98)}}'
      + '@keyframes sltpl{0%,100%{opacity:.1;transform:translateX(-7px)}50%{opacity:.5;transform:translateX(7px)}}'
      + '@keyframes sltfp{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}'
      + '.sltc{border-radius:26px;border-color:color-mix(in srgb,var(--acc) 28%,var(--line,var(--bd)));box-shadow:0 22px 44px -26px color-mix(in srgb,var(--acc) 55%,#000),0 1px 0 rgba(255,255,255,.05) inset}'
      + '.sltb{border-radius:25px 25px 0 0}'
      + '.sltk{display:inline-flex;align-items:center;gap:7px}'
      + '.sltk::before{content:"";width:6px;height:6px;border-radius:50%;background:#4fd69a;box-shadow:0 0 0 0 rgba(79,214,154,.7);animation:sltdot 2s ease-out infinite}'
      + '@keyframes sltdot{70%,100%{box-shadow:0 0 0 7px rgba(79,214,154,0)}}'
      + '.sltn b{background:linear-gradient(95deg,var(--ink) 30%,color-mix(in srgb,var(--acc) 75%,var(--ink)));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent}'
      + '.sltn b.pop{animation:sltpop .6s cubic-bezier(.2,.9,.3,1.35)}'
      + '@keyframes sltpop{0%{opacity:0;transform:translateY(10px) scale(.92)}100%{opacity:1;transform:none}}'
      + '.sltp{background:color-mix(in srgb,var(--acc) 14%,transparent);border-color:color-mix(in srgb,var(--acc) 45%,var(--line2,var(--bd)))}'
      + '.sltr{position:relative;overflow:hidden;box-shadow:0 14px 28px -16px var(--acc)}'
      + '.sltr::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.2) 50%,transparent 65%);transform:translateX(-120%);animation:sltsh 6s ease-in-out 1s infinite}'
      + '@keyframes sltsh{0%,55%{transform:translateX(-120%)}100%{transform:translateX(120%)}}'
      + '.sltdg>div{border:1px solid rgba(255,255,255,.2);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);background:rgba(255,255,255,.15)}'
      + '.sltdg b.tk{animation:sltth .45s ease-out}'
      + '@keyframes sltth{0%{transform:translateY(-35%);opacity:.2}100%{transform:none;opacity:1}}'
      + '.sltpb{height:6px}.sltpb s{position:relative;box-shadow:0 0 12px rgba(255,255,255,.85)}'
      + '.sltpb s::after{content:"";position:absolute;right:-1px;top:50%;width:10px;height:10px;margin-top:-5px;border-radius:50%;background:#fff;box-shadow:0 0 10px 2px rgba(255,255,255,.9)}'
      + '.slti{border-radius:16px;transition:transform .18s,box-shadow .25s,border-color .25s;animation:sltup .55s cubic-bezier(.2,.9,.3,1.2) both}'
      + '.slti:nth-child(2){animation-delay:.05s}.slti:nth-child(3){animation-delay:.1s}.slti:nth-child(4){animation-delay:.15s}.slti:nth-child(5){animation-delay:.2s}.slti:nth-child(6){animation-delay:.25s}'
      + '@keyframes sltup{from{opacity:0;transform:translateY(12px) scale(.96)}}'
      + '.slti:active{transform:scale(.96)}'
      + '.slti svg{width:26px;height:26px;padding:5px;border-radius:50%;background:color-mix(in srgb,var(--muted) 14%,transparent)}'
      + '.slti.on svg{background:color-mix(in srgb,var(--acc) 22%,transparent)}'
      + '.slti.on{animation:sltup .55s cubic-bezier(.2,.9,.3,1.2) both,sltring 2.6s ease-in-out .6s infinite}'
      + '@keyframes sltring{0%,100%{box-shadow:0 0 0 1px color-mix(in srgb,var(--acc) 40%,transparent),0 0 0 0 color-mix(in srgb,var(--acc) 35%,transparent)}50%{box-shadow:0 0 0 1px color-mix(in srgb,var(--acc) 55%,transparent),0 0 18px 2px color-mix(in srgb,var(--acc) 38%,transparent)}}'
      + '.slti.past{opacity:.55}.slti.past b{text-decoration:line-through;text-decoration-thickness:1px;text-decoration-color:color-mix(in srgb,var(--muted) 60%,transparent)}'
      + '.slt.sltz .sltc *,.slt.sltz .sltc *::before,.slt.sltz .sltc *::after{animation-play-state:paused!important}'
      + '@media (prefers-reduced-motion:reduce){.sltb .zbm,.sltb .zlt,.sltb .zms,.sltb .zms2,.sltb .zrw,.sltb .zpl,.sltb .brd path,.sltb .zsp,.sltb .zfg,.sltr::after,.sltk::before,.slti,.slti.on,.sltn b.pop,.sltdg b.tk{animation:none!important}.sltb .zfg{opacity:.12}}'
      + '/* v544: ringan, tanpa glow */'
      + '.sltc,.sltr,.slti.on,.sltpb s,.sltpb s::after,.sltk::before{box-shadow:none!important}'
      + '.sltr::after{display:none!important}'
      + '.sltk,.sltdg>div{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'
      + '.sltk{background:rgba(8,12,22,.8)!important}.sltdg>div{background:rgba(255,255,255,.14)!important}'
      + '.sltk::before{animation:none!important}.slti.on{animation:sltup .55s both!important}'
      + '.sltn b{background:none!important;-webkit-text-fill-color:currentColor!important;color:var(--ink)!important}'
      + '.sltb .zbm,.sltb .zfg,.sltb .mh,.sltb .zsp,.sltb .ff,.sltb .rf,.sltb .zpl{animation:none!important}.sltb .zfg,.sltb .mh{display:none}.sltb .zbm{opacity:.25}';
    document.head.appendChild(s);
  }
  function mount(host) {
    if (host.getAttribute('data-ok')) return;
    host.setAttribute('data-ok', '1'); css();
    var ci = cityIdx(), st = { key: '', target: 0, prev: 0 }, timer = 0, isOpen = false, act = 0, cur = [0, 0, 0, 0, 0, 0], curMode = '';
    host.innerHTML = '<div class=\"sltc\"><div class=\"sltb\" data-m=\"night\">' + ART + '<div class=\"slth\"><span>Waktu sholat berikutnya</span><span class=\"sltk\"><span data-k>--:--:--</span> WIB</span></div></div>'
      + '<div class=\"sltn\"><b data-n>-</b><span class=\"sltp\" data-p></span></div>'
      + '<div class=\"sltr\" role=\"timer\"><div class=\"sltrl\"><span>Tinggal</span></div><div class=\"sltdg\"><div><b data-rh>--</b><small>jam</small></div><em>:</em><div><b data-rm>--</b><small>menit</small></div><em>:</em><div><b data-rs>--</b><small>detik</small></div></div><i class=\"sltpb\"><s data-pb></s></i></div>'
      + '<div class=\"sltm\"><div class=\"sltd\" data-dd><div class=\"sltq\" data-t role=\"button\" tabindex=\"0\" aria-haspopup=\"listbox\" aria-expanded=\"false\" aria-label=\"Pilih kota\">' + PIN + '<span data-cn></span>' + CHEV + '</div><div class=\"sltl\" data-l role=\"listbox\" aria-label=\"Pilih kota\"></div></div><span data-d></span><span data-h></span></div>'
      + '<div class=\"sltg\" data-g></div>'
      + '<p class=\"sltf\">Dihitung otomatis untuk kota pilihanmu, acuan Kemenag RI (bisa selisih 1 sampai 2 menit).</p></div>';
    var q = function (a) { return host.querySelector('[data-' + a + ']'); },
      eK = q('k'), eN = q('n'), eP = q('p'), eRh = q('rh'), eRm = q('rm'), eRs = q('rs'), ePb = q('pb'), eD = q('d'), eH = q('h'), eG = q('g'), eT = q('t'), eL = q('l'), eDd = q('dd'), eCn = q('cn'), eB = host.querySelector('.sltb');
    function renderList() {
      eCn.textContent = CITIES[ci][0];
      eL.innerHTML = CITIES.map(function (c, i) {
        return '<div class=\"slto' + (i === ci ? ' on' : '') + '\" role=\"option\" data-i=\"' + i + '\" aria-selected=\"' + (i === ci) + '\"><span>' + c[0] + '</span>' + CHECK + '</div>';
      }).join('');
    }
    function mark() {
      var o = eL.children, i;
      for (i = 0; i < o.length; i++) o[i].classList.toggle('act', i === act);
      if (o[act]) { var t = o[act].offsetTop, h = o[act].offsetHeight; if (t < eL.scrollTop) eL.scrollTop = t - 6; else if (t + h > eL.scrollTop + eL.clientHeight) eL.scrollTop = t + h - eL.clientHeight + 6; }
    }
    function setOpen(v) {
      isOpen = v; eT.setAttribute('aria-expanded', v ? 'true' : 'false'); eDd.classList.toggle('open', v);
      if (!v) return;
      var r = eT.getBoundingClientRect(), room = window.innerHeight - r.bottom;
      eDd.classList.toggle('up', room < 270 && r.top > room);
      act = ci; var o = eL.children[ci]; if (o) eL.scrollTop = Math.max(0, o.offsetTop - eL.clientHeight / 2 + o.offsetHeight / 2); mark();
    }
    function pick(i) {
      ci = i; try { localStorage.setItem(KEY, CITIES[ci][0]); } catch (e) { }
      renderList(); setOpen(false); paint();
    }
    function paint() {
      var n = wib(0), c = CITIES[ci], today = calc(n.y, n.m, n.d, c[1], c[2]), sec = n.h * 3600 + n.i * 60 + n.s, idx = -1, k, tom = false, tmin, seq = [0, 2, 3, 4, 5];
      cur = today;
      for (k = 0; k < 6; k++) { if (k === 1) continue; if (today[k] * 60 > sec) { idx = k; break; } }
      if (idx < 0) { var t2 = wib(1); tmin = calc(t2.y, t2.m, t2.d, c[1], c[2])[0]; idx = 0; tom = true; st.target = 86400 + tmin * 60; st.prev = today[5] * 60; }
      else { tmin = today[idx]; st.target = tmin * 60; st.prev = idx === 0 ? (today[5] - 1440) * 60 : today[seq[seq.indexOf(idx) - 1]] * 60; }
      st.key = n.y + '-' + n.m + '-' + n.d + '-' + ci;
      if (eN.textContent !== NAMES[idx]) { eN.textContent = NAMES[idx]; eN.classList.remove('pop'); void eN.offsetWidth; eN.classList.add('pop'); } eP.textContent = (tom ? 'besok ' : '') + hm(tmin);
      eD.textContent = n.d + ' ' + MON[n.m - 1] + ' ' + n.y; var hj = hijri(); eH.textContent = hj; eH.hidden = !hj;
      eG.innerHTML = NAMES.map(function (nm, i) {
        return '<div class=\"slti' + (i === idx && !tom ? ' on' : (tom && i === 0 ? ' on' : (!tom && i < idx ? ' past' : ''))) + '\"><div class=\"sltit\"><small>' + nm + '</small><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">' + ICONS[i] + '</svg></div><b>' + hm(today[i]) + '</b></div>';
      }).join('');
      tick();
    }
    function tick() {
      if (!document.body.contains(host)) { clearInterval(timer); document.removeEventListener('click', away); return; }
      var n = wib(0), sec = n.h * 3600 + n.i * 60 + n.s, left = st.target - sec;
      if (st.key !== n.y + '-' + n.m + '-' + n.d + '-' + ci || left <= 0) { paint(); return; }
      var m = modeOf(sec, cur); if (m !== curMode) { curMode = m; eB.setAttribute('data-m', m); }
      var span = st.target - st.prev, pct = span > 0 ? Math.max(0, Math.min(1, 1 - left / span)) : 0;
      eK.textContent = p2(n.h) + ':' + p2(n.i) + ':' + p2(n.s);
      eRh.textContent = p2(Math.floor(left / 3600)); eRm.textContent = p2(Math.floor(left % 3600 / 60)); eRs.textContent = p2(left % 60);
      eRs.classList.remove('tk'); void eRs.offsetWidth; eRs.classList.add('tk');
      ePb.style.width = (pct * 100).toFixed(1) + '%';
    }
    function away(e) { if (isOpen && !eDd.contains(e.target)) setOpen(false); }
    eT.addEventListener('click', function () { setOpen(!isOpen); });
    eT.addEventListener('keydown', function (e) {
      var k = e.key, len = CITIES.length;
      if (k === 'Escape') { if (isOpen) { e.preventDefault(); setOpen(false); } return; }
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); if (!isOpen) { setOpen(true); return; } act = (act + (k === 'ArrowDown' ? 1 : len - 1)) % len; mark(); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); if (isOpen) pick(act); else setOpen(true); }
    });
    eL.addEventListener('click', function (e) {
      var o = e.target.closest ? e.target.closest('.slto') : null;
      if (o) { pick(+o.getAttribute('data-i') || 0); eT.focus(); }
    });
    document.addEventListener('click', away);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen) setOpen(false); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
    if (window.IntersectionObserver) new IntersectionObserver(function (en) { host.classList.toggle('sltz', !en[0].isIntersecting); }).observe(host);
    renderList(); paint(); timer = setInterval(tick, 1000);
  }
  function scan() { var l = document.querySelectorAll('[data-sholat]:not([data-ok])'); for (var i = 0; i < l.length; i++) mount(l[i]); }
  function boot() {
    var m = document.getElementById('main'); if (!m) return;
    scan(); new MutationObserver(scan).observe(m, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
