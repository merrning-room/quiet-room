/* Quiet Room — Tahap 1: beranda bertema (Kamar / Jurnal), jadwal shalat gabungan, pengaturan, cadangan Google Drive. */
(function () {
  'use strict';
  var Q = window.QR, $ = function (id) { return document.getElementById(id); }, esc = Q.esc;
  var st = Q.st;
  st.ui = st.ui || {}; if (!st.ui.theme) st.ui.theme = 'kamar';
  st.loc = st.loc || null;           // {lat,lng,t,prov,kab,src}
  st.locSet = st.locSet || {mode: 'gps', prov: 'Jawa Barat', kab: ''};
  st.backup = st.backup || {};       // {token,last,lastOk,msg}
  var DEFAULT = {lat: -6.8579, lng: 107.9203, prov: 'Jawa Barat', kab: 'Sumedang'}; // sekitar pusat kota Sumedang

  /* =================== waktu shalat: hitung di HP =================== */
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  function sin(d) { return Math.sin(d * D2R); } function cos(d) { return Math.cos(d * D2R); } function tan(d) { return Math.tan(d * D2R); }
  function asin(x) { return Math.asin(x) * R2D; } function acos(x) { return Math.acos(x) * R2D; } function atan2(y, x) { return Math.atan2(y, x) * R2D; } function acot(x) { return Math.atan(1 / x) * R2D; }
  function fix(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }
  function julian(y, m, d) { if (m <= 2) { y -= 1; m += 12; } var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
  function sunPos(jd) {
    var D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    var L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360), e = 23.439 - 0.00000036 * D;
    var RA = fix(atan2(cos(e) * sin(L), cos(L)) / 15, 24);
    return {decl: asin(sin(e) * sin(L)), eqt: q / 15 - RA};
  }
  /* Kriteria Kemenag: Subuh 20°, Isya 18°, Ashar bayangan 1×, ihtiyat 2 menit, Imsak = Subuh − 10 menit. */
  function calcTimes(date, lat, lng) {
    var tz = 7, jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
    function mid(t) { return fix(12 - sunPos(jd + t).eqt, 24); }
    function ang(a, t, ccw) { var s = sunPos(jd + t), T = acos((-sin(a) - sin(s.decl) * sin(lat)) / (cos(s.decl) * cos(lat))) / 15; return mid(t) + (ccw ? -T : T); }
    function asr(t) { var s = sunPos(jd + t); return ang(-acot(1 + tan(Math.abs(lat - s.decl))), t); }
    var adj = tz - lng / 15, ih = 2 / 60;
    var r = {subuh: ang(20, 5 / 24, true) + adj + ih, terbit: ang(0.833, 6 / 24, true) + adj - ih, dzuhur: mid(12 / 24) + adj + ih,
      ashar: asr(13 / 24) + adj + ih, maghrib: ang(0.833, 18 / 24) + adj + ih, isya: ang(18, 18 / 24) + adj + ih};
    r.imsak = r.subuh - 10 / 60; r.dhuha = r.terbit + 15 / 60;
    var out = {}; Object.keys(r).forEach(function (k) { var m = Math.round(fix(r[k], 24) * 60); out[k] = pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); });
    return out;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  Q.calcTimes = calcTimes;

  /* =================== lokasi + jadwal resmi Kemenag =================== */
  var KEYS = ['imsak', 'subuh', 'terbit', 'dhuha', 'dzuhur', 'ashar', 'maghrib', 'isya'];
  var NAMES = {imsak: 'Imsak', subuh: 'Subuh', terbit: 'Terbit', dhuha: 'Dhuha', dzuhur: 'Zuhur', ashar: 'Asar', maghrib: 'Magrib', isya: 'Isya'};
  var WAJIB = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];
  function km(a, b) { var dLat = (b.lat - a.lat) * D2R, dLng = (b.lng - a.lng) * D2R, x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * D2R) * Math.cos(b.lat * D2R) * Math.sin(dLng / 2) * Math.sin(dLng / 2); return 12742 * Math.asin(Math.sqrt(x)); }
  function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/^(kabupaten|kab\.?|kota)\s+/, '').replace(/[^a-z]/g, ''); }

  function locate(force) {
    if (st.locSet.mode === 'manual') { st.loc = st.loc || {}; st.loc.prov = st.locSet.prov; st.loc.kab = st.locSet.kab || DEFAULT.kab; st.loc.lat = st.loc.lat || DEFAULT.lat; st.loc.lng = st.loc.lng || DEFAULT.lng; st.loc.src = 'manual'; return Promise.resolve(st.loc); }
    if (!force && st.loc && st.loc.t && Date.now() - st.loc.t < 30 * 60e3) return Promise.resolve(st.loc);
    return new Promise(function (res) {
      if (!navigator.geolocation) return res(st.loc || def());
      navigator.geolocation.getCurrentPosition(function (p) {
        var nl = {lat: p.coords.latitude, lng: p.coords.longitude, t: Date.now(), src: 'gps'};
        var moved = !st.loc || !st.loc.kab || !st.loc.lat || km(st.loc, nl) > 8;
        if (!moved) { st.loc.t = nl.t; st.loc.lat = nl.lat; st.loc.lng = nl.lng; st.loc.src = 'gps'; Q.saveState(); return res(st.loc); }
        reverse(nl).then(function (g) { nl.prov = g.prov; nl.kab = g.kab; st.loc = nl; Q.saveState(); res(st.loc); })
          .catch(function () { nl.prov = (st.loc && st.loc.prov) || ''; nl.kab = (st.loc && st.loc.kab) || ''; st.loc = nl; Q.saveState(); res(st.loc); });
      }, function () { res(st.loc || def()); }, {enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60e3});
    });
  }
  function def() { return {lat: DEFAULT.lat, lng: DEFAULT.lng, prov: DEFAULT.prov, kab: DEFAULT.kab, src: 'default'}; }
  function reverse(p) {
    return getJSON('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&accept-language=id&lat=' + p.lat + '&lon=' + p.lng).then(function (j) {
      var a = j.address || {};
      return {prov: a.state || a.region || '', kab: a.county || a.city || a.regency || a.municipality || a.town || ''};
    });
  }
  // cocokkan nama ke daftar kab/kota Kemenag
  function matchKab(prov, kab) {
    var ck = 'quietroom.kabkota.' + prov;
    var c = Q.readJSON(ck, null);
    var p = c ? Promise.resolve(c) : getJSON('https://equran.id/api/v2/shalat/kabkota?provinsi=' + encodeURIComponent(prov)).then(function (j) { var arr = j.data || []; Q.writeJSON(ck, arr); return arr; });
    return p.then(function (arr) {
      var n = norm(kab), isKota = /^kota\b/i.test(kab), best = null;
      arr.forEach(function (name) { if (norm(name) === n && (!best || (/^kota/i.test(name) === isKota))) best = name; });
      if (!best) arr.forEach(function (name) { if (!best && n && norm(name).indexOf(n) >= 0) best = name; });
      return best;
    });
  }
  function official(loc, date) {
    if (!loc || !loc.prov || !loc.kab) return Promise.resolve(null);
    var y = date.getFullYear(), m = date.getMonth() + 1;
    return matchKab(loc.prov, loc.kab).then(function (kab) {
      if (!kab) return null;
      var ck = 'quietroom.jadwal.' + loc.prov + '.' + kab + '.' + y + '-' + m, c = Q.readJSON(ck, null);
      var p = c ? Promise.resolve(c) : getJSON('https://equran.id/api/v2/shalat?provinsi=' + encodeURIComponent(loc.prov) + '&kabkota=' + encodeURIComponent(kab) + '&bulan=' + m + '&tahun=' + y)
        .then(function (j) { var d = j.data || {}; var out = {kab: d.kabkota || kab, prov: d.provinsi || loc.prov, jadwal: d.jadwal || []}; if (out.jadwal.length) Q.writeJSON(ck, out); return out; });
      return p.then(function (o) {
        var row = (o.jadwal || []).filter(function (r) { return +r.tanggal === date.getDate() || String(r.tanggal_lengkap || '').slice(-2) === pad(date.getDate()); })[0];
        if (!row) return null; var t = {}; KEYS.forEach(function (k) { if (row[k]) t[k] = String(row[k]).slice(0, 5); });
        return {kab: o.kab, times: t};
      });
    }).catch(function () { return null; });
  }

  /* Jadwal sebulan (untuk file kalender): resmi Kemenag bila bisa diambil, kalau tidak dihitung di HP. */
  function monthTable(loc, y, m) {
    if (!loc || !loc.prov || !loc.kab) return Promise.resolve(null);
    return matchKab(loc.prov, loc.kab).then(function (kab) {
      if (!kab) return null;
      var ck = 'quietroom.jadwal.' + loc.prov + '.' + kab + '.' + y + '-' + m, c = Q.readJSON(ck, null);
      if (c) return c;
      return getJSON('https://equran.id/api/v2/shalat?provinsi=' + encodeURIComponent(loc.prov) + '&kabkota=' + encodeURIComponent(kab) + '&bulan=' + m + '&tahun=' + y)
        .then(function (j) { var d = j.data || {}; var out = {kab: d.kabkota || kab, prov: d.provinsi || loc.prov, jadwal: d.jadwal || []}; if (out.jadwal.length) Q.writeJSON(ck, out); return out; });
    }).catch(function () { return null; });
  }
  Q.monthPrayers = function (y, m) {
    return locate(false).then(function (loc) {
      loc = loc || def();
      return monthTable(loc, y, m).then(function (o) {
        var n = new Date(y, m, 0).getDate(), days = [], ok = o && o.jadwal && o.jadwal.length;
        for (var d = 1; d <= n; d++) {
          var date = new Date(y, m - 1, d), t = calcTimes(date, loc.lat, loc.lng), row = ok ? o.jadwal.filter(function (r) { return +r.tanggal === d || String(r.tanggal_lengkap || '').slice(-2) === pad(d); })[0] : null;
          if (row) KEYS.forEach(function (k) { if (row[k]) t[k] = String(row[k]).slice(0, 5); });
          days.push({date: y + '-' + pad(m) + '-' + pad(d), times: t});
        }
        return {src: ok ? 'Jadwal resmi Kemenag' : 'Dihitung di HP (kriteria Kemenag)', place: ok ? o.kab : (loc.kab || 'lokasimu'), days: days};
      });
    });
  };
  var today = {times: null, src: '', place: ''};
  function refreshTimes(force) {
    var now = new Date();
    return locate(force).then(function (loc) {
      loc = loc || def();
      today = {times: calcTimes(now, loc.lat, loc.lng), src: 'Dihitung di HP (kriteria Kemenag)', place: loc.kab ? loc.kab : 'lokasimu', loc: loc};
      paintPrayer();
      return official(loc, now).then(function (o) {
        if (o && o.times && o.times.subuh) { today.times = Object.assign({}, today.times, o.times); today.src = 'Jadwal resmi Kemenag · ' + o.kab; today.place = o.kab; }
        else if (navigator.onLine === false) today.src += ' · offline';
        paintPrayer(); return today;
      });
    });
  }
  function toMin(hm) { var p = String(hm).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function nextPrayer() {
    if (!today.times) return null;
    var n = new Date(), m = n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60;
    for (var i = 0; i < WAJIB.length; i++) { var k = WAJIB[i], t = toMin(today.times[k]); if (t > m) return {k: k, t: today.times[k], left: t - m}; }
    return {k: 'subuh', t: today.times.subuh, left: 24 * 60 - m + toMin(today.times.subuh), besok: true};
  }
  function period() {
    if (!today.times) return 'siang';
    var n = new Date(), m = n.getHours() * 60 + n.getMinutes(), t = today.times;
    if (m < toMin(t.subuh) || m >= toMin(t.isya)) return 'malam';
    if (m < toMin(t.terbit)) return 'fajar';
    if (m < toMin(t.ashar)) return 'siang';
    if (m < toMin(t.maghrib)) return 'sore';
    return 'senja';
  }
  function leftText(min) { min = Math.max(0, Math.round(min)); var h = Math.floor(min / 60), mm = min % 60; return (h ? h + ' jam ' : '') + mm + ' menit lagi'; }
  var SKY = {fajar: '#F6D8C4', siang: '#D7E8F2', sore: '#F3D9A8', senja: '#E9B8A4', malam: '#3E4A6B'};
  function paintPrayer() {
    var np = nextPrayer(), pd = period();
    document.querySelectorAll('[data-sky]').forEach(function (el) { el.setAttribute('fill', SKY[pd]); });
    document.querySelectorAll('[data-moon]').forEach(function (el) { el.style.display = pd === 'malam' || pd === 'senja' ? '' : 'none'; });
    document.querySelectorAll('[data-sun]').forEach(function (el) { el.style.display = pd === 'malam' || pd === 'senja' ? 'none' : ''; });
    var txt = np ? NAMES[np.k] + ' ' + np.t + (np.besok ? ' (besok)' : '') : 'Memuat jadwal…', sub = np ? leftText(np.left) : '';
    document.querySelectorAll('[data-next]').forEach(function (el) { el.textContent = txt; });
    document.querySelectorAll('[data-left]').forEach(function (el) { el.textContent = sub; });
    if (Q.state && Q.state().view === 'shalat') renderShalat();
  }
  setInterval(paintPrayer, 30000);

  function renderShalat() {
    var t = today.times, np = nextPrayer(), b = $('shBody');
    if (!t) { b.innerHTML = '<div class="empty">Memuat jadwal…</div>'; return; }
    var h = '<div class="card">' + Q.head('Hari ini', 0, '<span>' + esc(today.place) + '</span>') +
      (np ? '<div style="font-family:var(--title);font-size:34px;line-height:1.05">' + NAMES[np.k] + ' ' + np.t + '</div><div class="hint">' + leftText(np.left) + (np.besok ? ' (besok)' : '') + '</div>' : '') +
      '<div class="list" style="padding:0;gap:6px;margin-top:8px">' + KEYS.map(function (k) {
        var on = np && np.k === k, w = WAJIB.indexOf(k) >= 0;
        return '<div class="row" style="min-height:40px;border-bottom:1.5px dashed var(--soft);' + (on ? 'background:var(--hl);' : '') + (w ? '' : 'color:var(--soft);') + 'padding:0 6px"><span>' + NAMES[k] + '</span><b style="font-size:18px">' + esc(t[k] || '–') + '</b></div>';
      }).join('') + '</div><div class="hint">' + esc(today.src) + '</div></div>';
    h += '<div class="card">' + Q.head('Lokasi', 1, '') + '<div class="body">' + (today.loc && today.loc.src === 'gps' ? 'Dari GPS HP: ' : today.loc && today.loc.src === 'manual' ? 'Diatur manual: ' : 'Bawaan (izin lokasi belum diberikan): ') + esc((today.loc && today.loc.kab) || '-') + (today.loc && today.loc.prov ? ', ' + esc(today.loc.prov) : '') + '</div>' +
      '<div class="acts"><button class="act pri" data-relocate="1">Perbarui lokasi</button><button class="act" data-go="set">Atur lokasi</button><button class="act" data-go="dzikir">Dzikir setelah shalat</button></div>' +
      '<div class="hint">Jadwal resmi Kemenag diambil dari equran.id. Nama daerah dari koordinat dicari lewat OpenStreetMap (koordinat terkirim ke layanan itu). Tanpa internet, waktu dihitung di HP dan bisa selisih 1–2 menit.</div></div>';
    b.innerHTML = h;
  }

  /* =================== beranda: tema Kamar =================== */
  function obj(go, x, y, w, label, svg, extra) {
    return '<button class="obj" data-go="' + go + '" style="left:' + x + '%;top:' + y + '%;width:' + w + '%" aria-label="' + esc(label) + '">' + svg + '<span class="lbl">' + esc(label) + '</span>' + (extra || '') + '</button>';
  }
  var S = 'fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
  var ART = {
    jendela: '<svg viewBox="0 0 120 96" aria-hidden="true"><rect x="3" y="3" width="114" height="90" rx="3" data-sky="1" fill="#D7E8F2" stroke="currentColor" stroke-width="2.5"/><line x1="60" y1="3" x2="60" y2="93" ' + S + '/><line x1="3" y1="48" x2="117" y2="48" ' + S + '/><g data-sun="1"><circle cx="92" cy="24" r="9" ' + S + '/></g><g data-moon="1" style="display:none"><circle cx="92" cy="24" r="10" fill="#F5EBC8" stroke="currentColor" stroke-width="2"/><circle cx="97" cy="20" r="9" fill="#3E4A6B"/></g><path d="M10 88 Q30 70 50 88" ' + S + ' opacity=".5"/></svg>',
    tasbih: '<svg viewBox="0 0 60 80" aria-hidden="true"><g ' + S + '>' + [[30, 8], [20, 12], [13, 21], [11, 32], [14, 43], [22, 50], [30, 52], [38, 50], [46, 43], [49, 32], [47, 21], [40, 12]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5"/>'; }).join('') + '<line x1="30" y1="56" x2="30" y2="72"/><path d="M25 72 L30 78 L35 72"/></g></svg>',
    rak: '<svg viewBox="0 0 110 96" aria-hidden="true"><g ' + S + '><rect x="3" y="3" width="104" height="90"/><line x1="3" y1="48" x2="107" y2="48"/><rect x="10" y="12" width="10" height="36"/><rect x="22" y="8" width="10" height="40"/><rect x="34" y="16" width="10" height="32"/><path d="M48 48 L58 14 L66 16 L56 48"/><rect x="10" y="56" width="10" height="37"/><rect x="22" y="60" width="12" height="33"/><rect x="36" y="56" width="10" height="37"/><rect x="74" y="60" width="26" height="33"/></g></svg>',
    mushaf: '<svg viewBox="0 0 90 70" aria-hidden="true"><g ' + S + '><path d="M10 66 L45 30 L80 66 M25 30 L60 66 M65 30 L30 66"/><path d="M14 30 Q30 20 45 28 Q60 20 76 30 L76 34 Q60 26 45 32 Q30 26 14 34 Z"/></g></svg>',
    headphone: '<svg viewBox="0 0 80 70" aria-hidden="true"><g ' + S + '><path d="M14 46 Q14 10 40 10 Q66 10 66 46"/><rect x="8" y="42" width="14" height="22" rx="5"/><rect x="58" y="42" width="14" height="22" rx="5"/></g></svg>',
    koran: '<svg viewBox="0 0 90 70" aria-hidden="true"><g ' + S + '><path d="M8 62 L14 12 L82 12 L76 62 Z"/><line x1="22" y1="22" x2="72" y2="22"/><line x1="21" y1="32" x2="45" y2="32"/><line x1="20" y1="40" x2="45" y2="40"/><line x1="19" y1="48" x2="45" y2="48"/><rect x="52" y="30" width="18" height="20"/></g></svg>',
    gabus: '<svg viewBox="0 0 120 90" aria-hidden="true"><rect x="3" y="3" width="114" height="84" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/><g fill="#F3DFA0" stroke="currentColor" stroke-width="1.8"><rect x="12" y="12" width="28" height="26" transform="rotate(-4 26 25)"/><rect x="48" y="14" width="28" height="26" transform="rotate(3 62 27)"/><rect x="84" y="12" width="26" height="26"/><rect x="28" y="50" width="28" height="26" transform="rotate(5 42 63)"/></g></svg>',
    kalender: '<svg viewBox="0 0 80 84" aria-hidden="true"><g ' + S + '><rect x="5" y="12" width="70" height="68" rx="3"/><line x1="5" y1="28" x2="75" y2="28"/><line x1="22" y1="5" x2="22" y2="18"/><line x1="58" y1="5" x2="58" y2="18"/></g><text x="40" y="66" text-anchor="middle" font-size="30" fill="currentColor" font-family="Caveat,cursive" data-daynum="1"></text></svg>',
    jurnal: '<svg viewBox="0 0 100 70" aria-hidden="true"><g ' + S + '><path d="M6 60 L50 52 L94 60 L94 16 L50 8 L6 16 Z"/><line x1="50" y1="8" x2="50" y2="52"/><line x1="14" y1="24" x2="42" y2="20"/><line x1="14" y1="32" x2="42" y2="28"/><line x1="14" y1="40" x2="36" y2="37"/><line x1="78" y1="22" x2="64" y2="44"/></g></svg>',
    jampasir: '<svg viewBox="0 0 50 80" aria-hidden="true"><g ' + S + '><line x1="8" y1="5" x2="42" y2="5"/><line x1="8" y1="75" x2="42" y2="75"/><path d="M12 5 Q12 30 25 40 Q38 30 38 5"/><path d="M12 75 Q12 50 25 40 Q38 50 38 75"/><path d="M17 70 Q25 60 33 70"/></g></svg>',
    sudoku: '<svg viewBox="0 0 100 70" aria-hidden="true"><g ' + S + '><rect x="6" y="10" width="54" height="54"/><line x1="24" y1="10" x2="24" y2="64"/><line x1="42" y1="10" x2="42" y2="64"/><line x1="6" y1="28" x2="60" y2="28"/><line x1="6" y1="46" x2="60" y2="46"/><path d="M70 30 L92 30 L89 62 L73 62 Z"/><path d="M92 36 Q99 38 91 48"/><path d="M78 24 Q80 18 78 12 M84 24 Q86 18 84 12"/></g></svg>',
    tanaman: '<svg viewBox="0 0 80 100" aria-hidden="true"><g ' + S + '><path d="M18 62 L62 62 L56 96 L24 96 Z"/><line x1="40" y1="62" x2="40" y2="30"/></g><g fill="#B9D7A0" stroke="currentColor" stroke-width="2" data-leaves="1"></g></svg>'
  };
  function leaves() {
    var t = Q.targets ? Q.targets() : [], done = t.filter(function (x) { return x[1]; }).length, n = 2 + done;
    var L = [[40, 26, 0], [28, 42, -40], [52, 40, 40], [24, 54, -60], [56, 54, 60], [36, 14, -15], [46, 16, 20], [18, 34, -30]];
    return L.slice(0, Math.min(n, L.length)).map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="7" ry="14" transform="rotate(' + p[2] + ' ' + p[0] + ' ' + p[1] + ')"/>'; }).join('');
  }
  function kamar() {
    var w1 = '<section class="wall" aria-label="Dinding ibadah dan belajar"><div class="wallhead">Ibadah & belajar <span>geser →</span></div><div class="room">' +
      obj('shalat', 6, 3, 50, 'Jadwal shalat', ART.jendela, '<span class="tag nextp"><span data-next="1">…</span><br><small data-left="1"></small></span>') +
      obj('dzikir', 68, 3, 20, 'Dzikir', ART.tasbih) +
      obj('kajian', 64, 35, 30, 'Kajian', ART.rak) +
      '<div class="desk"></div>' +
      obj('quran', 4, 66, 30, 'Al-Qur\'an', ART.mushaf) +
      obj('english', 37, 66, 24, 'English', ART.headphone) +
      obj('info', 64, 65, 30, 'Teknologi & info', ART.koran) + '</div></section>';
    var w2 = '<section class="wall" aria-label="Dinding kerja dan pikiran"><div class="wallhead"><span>← geser</span> Kerja & pikiran</div><div class="room">' +
      obj('tugas', 5, 5, 50, 'Tugas', ART.gabus) +
      obj('kalender', 64, 6, 28, 'Kalender', ART.kalender) +
      '<div class="desk"></div>' +
      obj('pikiran', 3, 66, 31, 'Lagi mikir apa?', ART.jurnal, '<span class="badge" data-pcount="1"></span>') +
      obj('fokus', 35, 62, 12, 'Fokus', ART.jampasir) +
      obj('sudoku', 48, 67, 27, 'Sudoku', ART.sudoku) +
      obj('prog', 77, 57, 20, 'Saya & progres', ART.tanaman) + '</div></section>';
    return '<div class="walls" id="walls">' + w1 + w2 + '</div><div class="dots"><i class="on"></i><i></i></div>';
  }

  /* =================== beranda: buku (halaman "Hari ini") =================== */
  var TABS = [['qaraa', 'Qara\'a'], ['belajar', 'Belajar'], ['urusan', 'Urusan'], ['pikiran', 'Pikiran'], ['rehat', 'Rehat']];
  var IC = {
    kal: '<svg class="i" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    saya: '<svg class="i" viewBox="0 0 24 24"><path d="M12 21c-4-3-7-6-7-10a7 7 0 0 1 14 0c0 4-3 7-7 10z"/><path d="M12 14V8M9.5 10.5 12 8l2.5 2.5"/></svg>',
    set: '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>'
  };
  var tgOpen = false;
  function ring(done, total) { var f = total ? done / total : 0, c = 2 * Math.PI * 15; return '<svg viewBox="0 0 36 36" width="34" height="34" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="1.5" stroke-dasharray="2 3"/><circle cx="18" cy="18" r="15" fill="none" stroke="var(--line)" stroke-width="4" stroke-linecap="round" transform="rotate(-90 18 18)" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(1) + '"/></svg>'; }
  function weekStrip() {
    if (!Q.calDay) return '';
    var n = new Date(), s = new Date(n); s.setHours(0, 0, 0, 0); s.setDate(s.getDate() - (s.getDay() + 6) % 7);
    var H = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'], cells = '', today = Q.calDay(n);
    for (var i = 0; i < 7; i++) { var d = new Date(s); d.setDate(s.getDate() + i); var c = Q.calDay(d);
      cells += '<span class="wd' + (c.weekend ? ' we' : '') + (c.libur ? (c.libur.jenis === 'l' ? ' ln' : ' cb') : '') + (c.key === today.key ? ' td' : '') + '"><small>' + H[i] + '</small><b>' + d.getDate() + '</b><small>' + (c.hijri ? c.hijri.d : '') + '</small>' + (c.due ? '<i class="dot"></i>' : '') + '</span>'; }
    var info = today.libur ? (today.libur.jenis === 'l' ? 'Libur nasional: ' : 'Cuti bersama: ') + today.libur.nama : today.weekend ? 'Libur akhir pekan' : 'Seragam hari ini: ' + (today.dress || 'belum diisi');
    return '<button class="card weekstrip" data-go="kalender" aria-label="Buka kalender"><span class="wrow">' + cells + '</span><span class="hint" style="margin:0">' + esc(info) + ' · <u>kalender</u></span></button>';
  }
  function jurnal() {
    var d = new Date(), hj = Q.hijriText ? Q.hijriText(d) : '', sg = Q.sugestiToday ? Q.sugestiToday() : null;
    return '<div class="journal"><div class="page">' +
      '<div class="pagehead"><div class="brand">QUIET ROOM</div><div class="pgicons"><button class="iconbtn" data-go="prog" aria-label="Saya dan progres">' + IC.saya + '</button><button class="iconbtn" data-go="set" aria-label="Pengaturan">' + IC.set + '</button></div></div>' +
      '<h1 style="font-size:36px;margin-top:0">Hari ini</h1><div class="sub">' + esc(Q.longDate(d)) + (hj ? ' · ' + esc(hj) : '') + '</div>' +
      '<button class="card" data-go="sec:qaraa" style="margin-top:12px;border-style:dashed"><span class="hint" style="margin:0">Shalat berikutnya</span><span style="font-family:var(--title);font-size:30px;line-height:1.05"><span class="hl" data-next="1">…</span></span><span class="hint" style="margin:0" data-left="1"></span></button>' +
      (sg ? '<button class="sgline" data-go="sugesti"><span>“' + esc(sg.text) + '”</span></button>' : '') + (Q.syukurLineHTML ? Q.syukurLineHTML() : '') +
      '<div class="section" style="padding:14px 0 6px">Lagi mikir apa sih?</div>' +
      '<textarea id="jDump" rows="3" placeholder="Tulis saja, nanti dipilah."></textarea><div class="chips" style="margin-top:8px" id="jMood"></div>' +
      '<div class="acts" style="margin-top:8px"><button class="act pri" id="jSave">Simpan</button></div>' +
      '<div id="jTargets"></div>' +
      '<div class="plantrow"><div id="jPlant"></div><div><button class="act" data-go="jeda">Jeda sejenak</button><div class="hint" style="margin:4px 0 0">Saat ingin scroll, ambil jeda 5 menit yang bermanfaat.</div></div></div>' +
      '</div><nav class="jtabs" aria-label="Pembatas buku">' + TABS.filter(function (t) { return !Q.babVisible || Q.babVisible(t[0]); }).map(function (t) { return '<button data-go="sec:' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</nav></div>';
  }
  var jMood = '';
  function renderJurnalBits() {
    if (!$('jTargets')) return;
    var t = Q.targets ? Q.targets() : [], done = t.filter(function (x) { return x[1]; }).length;
    var tk = Q.tasks ? Q.tasks().filter(function (x) { return !x.done && (!x.due || x.due <= Q.todayKey()); }).length : 0;
    $('jTargets').innerHTML = '<button class="tgline" id="jTgToggle" aria-expanded="' + tgOpen + '">' + ring(done, t.length) + '<span><b>Target ' + done + '/' + t.length + '</b> · ' + tk + ' tugas hari ini</span><span class="hint" style="margin:0">' + (tgOpen ? '▾' : '▸') + '</span></button>' +
      (tgOpen ? t.map(function (x) { return '<button class="row" data-go="' + (x[2] === 'feed' ? 'item:english' : x[2] === 'dzikir' ? 'doa' : x[2]) + '" style="width:100%;min-height:38px;border:0;border-bottom:1.5px dashed var(--line);background:none;font-size:16px;text-align:left"><span>' + (x[1] ? '☑ ' : '☐ ') + esc(x[0]) + '</span><span class="hint">›</span></button>'; }).join('') + '<button class="row" data-go="tugas" style="width:100%;min-height:38px;border:0;background:none;font-size:16px;text-align:left"><span>' + tk + ' tugas hari ini</span><span class="hint">›</span></button>' : '');
    if ($('jPlant') && Q.plantSVG) $('jPlant').innerHTML = Q.plantSVG(done, t.length);
    $('jMood').innerHTML = [['ringan', 'Ringan'], ['biasa', 'Biasa'], ['berat', 'Berat']].map(function (m) { return '<button class="chip' + (jMood === m[0] ? ' on' : '') + '" data-jmood="' + m[0] + '">' + m[1] + '</button>'; }).join('');
  }

  Q.paintPrayer = function () { paintPrayer(); }; Q.weekStripHTML = function () { return weekStrip(); };
  function renderHome() {
    var b = $('homeBody');
    b.innerHTML = jurnal();
    renderJurnalBits();
    paintPrayer(); if (Q.paintPikiranCount) Q.paintPikiranCount();
  }

  /* =================== pengaturan + cadangan =================== */
  function renderSet() {
    var bk = st.backup, h = '';
    h += Q.bookSettingsHTML ? Q.bookSettingsHTML() : '';
    h += Q.hideSettingsHTML ? Q.hideSettingsHTML() : '';
    h += '<div class="card">' + Q.head('Lokasi jadwal shalat', 0, '') + '<div class="chips"><button class="chip' + (st.locSet.mode === 'gps' ? ' on' : '') + '" data-locmode="gps">Otomatis (GPS)</button><button class="chip' + (st.locSet.mode === 'manual' ? ' on' : '') + '" data-locmode="manual">Atur manual</button></div>' +
      (st.locSet.mode === 'manual' ? '<label class="lbl" for="sProv" style="margin-top:8px">Provinsi</label><input type="text" id="sProv" value="' + esc(st.locSet.prov) + '"><label class="lbl" for="sKab" style="margin-top:8px">Kabupaten/kota</label><input type="text" id="sKab" value="' + esc(st.locSet.kab || 'Sumedang') + '"><div class="acts" style="margin-top:8px"><button class="act pri" id="sLocSave">Simpan lokasi</button></div>' : '<div class="hint">Lokasi diambil saat QR dibuka. Kalau izin ditolak, dipakai Sumedang.</div>') + '</div>';
    h += '<div class="card">' + Q.head('Cadangan Google Drive', 0, '') +
      '<label class="lbl" for="sUrl">Alamat Apps Script (berakhiran /exec)</label><input type="url" id="sUrl" value="' + esc(st.script || '') + '" placeholder="https://script.google.com/macros/s/…/exec">' +
      '<label class="lbl" for="sTok" style="margin-top:8px">Kata sandi cadangan (sama dengan di Apps Script)</label><div class="acts" style="margin-top:0;align-items:center"><input type="password" id="sTok" value="' + esc(bk.token || '') + '" autocomplete="new-password" autocapitalize="off" spellcheck="false" style="flex:1"><button class="act" type="button" data-showtok="1" aria-label="Lihat atau sembunyikan kata sandi">Lihat</button></div>' +
      '<div class="acts" style="margin-top:8px"><button class="act pri" id="sBackup">Simpan & cadangkan sekarang</button><button class="act" id="sRestore">Pulihkan dari Drive</button></div>' +
      '<div class="hint">' + (bk.lastOk ? 'Cadangan terakhir berhasil: ' + esc(Q.when(bk.lastOk)) + '. ' : 'Belum pernah dicadangkan. ') + (bk.msg ? esc(bk.msg) : '') + ' Cadangan otomatis berjalan sekali sehari saat QR dibuka; Drive menyimpan 7 cadangan terakhir.</div></div>';
    $('setBody').innerHTML = h;
  }
  function collect() {
    var data = {};
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k.indexOf('quietroom.') !== 0) continue;
      if (/^quietroom\.(surat|nawawi|doa|remote|kabkota|jadwal)/.test(k)) continue; // data publik, bisa diunduh ulang
      data[k] = localStorage.getItem(k);
    }
    return data;
  }
  function post(body) {
    if (!st.script) return Promise.reject(new Error('alamat Apps Script belum diisi'));
    return fetch(st.script, {method: 'POST', body: JSON.stringify(body)}).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'gagal'); return j; });
  }
  function backup(manual) {
    if (!st.script || !st.backup.token) { if (manual) Q.toast('Isi alamat Apps Script dan kata sandi dulu'); return Promise.resolve(); }
    Q.saveState();
    return post({action: 'backup', token: st.backup.token, app: 'quiet-room', at: new Date().toISOString(), data: collect()}).then(function (j) {
      st.backup.last = Date.now(); st.backup.lastOk = Date.now(); st.backup.msg = 'File: ' + (j.file || '') + '.'; Q.saveState();
      if (manual) Q.toast('Cadangan tersimpan di Google Drive');
    }).catch(function (e) { st.backup.last = Date.now(); st.backup.msg = 'Gagal: ' + e.message + '.'; Q.saveState(); if (manual) Q.toast('Cadangan gagal: ' + e.message); })
      .then(function () { if (Q.state().view === 'set') renderSet(); });
  }
  function restore() {
    if (!confirm('Pulihkan data dari cadangan Drive terbaru? Data di HP ini akan diganti.')) return;
    post({action: 'restore', token: st.backup.token}).then(function (j) {
      var d = j.data && j.data.data ? j.data.data : j.data;
      if (!d || typeof d !== 'object') throw new Error('isi cadangan kosong');
      var keep = {script: st.script, token: st.backup.token};
      Object.keys(d).forEach(function (k) { if (k.indexOf('quietroom.') === 0) localStorage.setItem(k, d[k]); });
      try { var s = JSON.parse(localStorage.getItem('quietroom.state.v1') || '{}'); s.script = s.script || keep.script; s.backup = s.backup || {}; s.backup.token = s.backup.token || keep.token; localStorage.setItem('quietroom.state.v1', JSON.stringify(s)); } catch (e) {}
      Q.toast('Dipulihkan dari ' + (j.file || 'Drive') + '. Memuat ulang…'); setTimeout(function () { location.reload(); }, 1200);
    }).catch(function (e) { Q.toast('Gagal memulihkan: ' + e.message); });
  }

  /* =================== kejadian =================== */
  
  function go(where) {
    if (where.indexOf('sec:') === 0) { if (Q.openSection) Q.openSection(where.slice(4)); return; }
    if (where === 'english') { Q.setFeedFilter('english'); Q.show('feed'); return; }
    if (where === 'info') { Q.setFeedFilter('tekno'); Q.show('feed'); return; }
    Q.show(where);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'); if (b && !e.target.closest('#feed')) { e.preventDefault(); go(b.dataset.go); return; }
    if ((b = e.target.closest('[data-relocate]'))) { b.textContent = 'Mencari lokasi…'; refreshTimes(true).then(function () { renderShalat(); }); return; }
    if ((b = e.target.closest('[data-theme]'))) { st.ui.theme = b.dataset.theme; Q.saveState(); renderSet(); Q.toast('Tema beranda: ' + b.textContent); return; }
    if ((b = e.target.closest('[data-locmode]'))) { st.locSet.mode = b.dataset.locmode; Q.saveState(); renderSet(); if (st.locSet.mode === 'gps') refreshTimes(true); return; }
    if ((b = e.target.closest('[data-showtok]'))) { var tk = $('sTok'); if (tk) { var show = tk.type === 'password'; tk.type = show ? 'text' : 'password'; b.textContent = show ? 'Sembunyikan' : 'Lihat'; } return; }
    if (e.target.id === 'sLocSave') { st.locSet.prov = $('sProv').value.trim() || 'Jawa Barat'; st.locSet.kab = $('sKab').value.trim() || 'Sumedang'; st.loc = null; Q.saveState(); refreshTimes(true); Q.toast('Lokasi disimpan'); return; }
    if (e.target.id === 'sBackup') { st.script = $('sUrl').value.trim(); st.backup.token = $('sTok').value.trim(); Q.saveState(); backup(true); return; }
    if (e.target.id === 'sRestore') { st.script = $('sUrl').value.trim(); st.backup.token = $('sTok').value.trim(); Q.saveState(); restore(); return; }
    if (e.target.closest('#jTgToggle')) { tgOpen = !tgOpen; renderJurnalBits(); return; }
    if ((b = e.target.closest('[data-jtask]'))) { if (Q.taskDone) Q.taskDone(b.dataset.jtask); b.textContent = '✓'; setTimeout(renderJurnalBits, 350); Q.toast('Selesai. Satu beban berkurang.'); return; }
    if ((b = e.target.closest('[data-jmood]'))) { jMood = jMood === b.dataset.jmood ? '' : b.dataset.jmood; renderJurnalBits(); return; }
    if (e.target.id === 'jSave') { var t = $('jDump').value.trim(); if (!t) { Q.toast('Tulis dulu, sependek apa pun'); return; } Q.addThought(t, jMood); $('jDump').value = ''; jMood = ''; renderJurnalBits(); if (Q.paintPikiranCount) Q.paintPikiranCount(); Q.toast('Tersimpan. Pilah nanti di Pikiran.'); return; }
  });

  Q.onShow.home = function () { renderHome(); };
  Q.onShow.shalat = function () { renderShalat(); refreshTimes(false); };
  Q.onShow.set = renderSet;
  Q.refreshPrayer = refreshTimes;
  Q.autoBackup = function () { var l = st.backup.last || 0; if (Date.now() - l > 20 * 3600e3) backup(false); };
  Q.prayerToday = function () { return today; };
})();
