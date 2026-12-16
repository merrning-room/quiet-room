/* Quiet Room — rasa buku: sampul ayat, balik halaman + suara kertas, daftar isi per pembatas, tema pastel yang ikut waktu shalat. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  st.ui = st.ui || {};
  if (!st.ui.tema) st.ui.tema = 'auto';
  if (st.ui.sound == null) st.ui.sound = true;
  st.ui.lastSub = st.ui.lastSub || {};
  st.ui.coverMine = st.ui.coverMine || [];
  delete st.ui.pal;

  /* ---------- tema pastel: kertas + satu warna utama ---------- */
  var TEMA = {
    pagi: {nama: 'Pagi', paper: '#FBF6EF', acc: '#F3D6C6', edge: '#B98F7C'},
    siang: {nama: 'Siang', paper: '#F5F9F8', acc: '#CFE3EA', edge: '#7E9AA6'},
    sore: {nama: 'Sore', paper: '#FBF7EC', acc: '#F1E0B6', edge: '#AD9665'},
    malam: {nama: 'Malam', paper: '#F3F1F7', acc: '#DAD3EA', edge: '#8F86A8'}
  };
  function toMin(hm) { var p = String(hm || '').split(':'); return p.length < 2 ? null : (+p[0]) * 60 + (+p[1]); }
  function periodNow() {
    var t = Q.prayerToday && Q.prayerToday() && Q.prayerToday().times, d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    var s = toMin(t && t.subuh) || 270, dh = toMin(t && t.dhuha) || 360, as = toMin(t && t.ashar) || 915, mg = toMin(t && t.maghrib) || 1080;
    if (m >= s && m < dh) return 'pagi'; if (m >= dh && m < as) return 'siang'; if (m >= as && m < mg) return 'sore'; return 'malam';
  }
  var curTema = '';
  function applyTema() {
    var k = st.ui.tema === 'auto' ? periodNow() : st.ui.tema; if (!TEMA[k]) k = 'siang';
    if (k === curTema) return; curTema = k; var T = TEMA[k], r = document.documentElement.style;
    r.setProperty('--paper', T.paper); r.setProperty('--acc', T.acc); r.setProperty('--edge', T.edge); r.setProperty('--hl', T.acc);
    document.documentElement.dataset.tema = k;
    var mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.setAttribute('content', T.paper);
  }
  Q.applyTema = applyTema; Q.temaNow = function () { return curTema; };
  applyTema(); setInterval(applyTema, 60000);

  /* ---------- suara kertas (dibuat langsung di HP, tanpa file) ---------- */
  var AC = null;
  function ctx() { if (!AC) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; AC = new A(); } if (AC.state === 'suspended') AC.resume(); return AC; }
  function rustle(big) {
    if (!st.ui.sound) return; var c = ctx(); if (!c) return;
    try {
      var dur = big ? .75 : .42, n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) { var t = i / n, env = Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.15)), 1.6) * (1 - t * .5); d[i] = (Math.random() * 2 - 1) * env * (0.55 + 0.45 * Math.random()); }
      var src = c.createBufferSource(); src.buffer = buf;
      var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .7; bp.frequency.setValueAtTime(big ? 1300 : 1800, c.currentTime); bp.frequency.linearRampToValueAtTime(big ? 3200 : 4200, c.currentTime + dur);
      var hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
      var g = c.createGain(); g.gain.value = big ? .32 : .22;
      src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(c.destination); src.start();
    } catch (e) {}
  }
  function chime() {
    if (!st.ui.sound) return; var c = ctx(); if (!c) return;
    try { [[659, 0], [880, .35]].forEach(function (p) { var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = p[0]; g.gain.setValueAtTime(.0001, c.currentTime + p[1]); g.gain.exponentialRampToValueAtTime(.16, c.currentTime + p[1] + .03); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + p[1] + 1.6); o.connect(g); g.connect(c.destination); o.start(c.currentTime + p[1]); o.stop(c.currentTime + p[1] + 1.7); }); } catch (e) {}
  }
  Q.paperSound = rustle; Q.chime = chime;

  /* ---------- balik halaman ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Q.turnPage = function (fromView, back) {
    var el = $('v-' + fromView); if (!el || reduce) { rustle(false); return; }
    var y = window.scrollY, box = document.createElement('div'), leaf = el.cloneNode(true);
    leaf.removeAttribute('id'); leaf.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
    leaf.classList.add('on'); leaf.style.marginTop = (-y) + 'px';
    box.className = 'turnbox'; var page = document.createElement('div'); page.className = 'leaf ' + (back ? 'back' : 'fwd');
    var top = $('topbar'); if (top && !top.hidden) { var tb = top.cloneNode(true); tb.removeAttribute('id'); tb.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); }); page.appendChild(tb); }
    page.appendChild(leaf); var shade = document.createElement('i'); shade.className = 'shade'; page.appendChild(shade); box.appendChild(page);
    document.body.appendChild(box); rustle(false);
    setTimeout(function () { box.remove(); }, 720);
  };

  /* ---------- ayat sampul ---------- */
  // Rujukan saja; teks Arab & terjemahan Indonesia (Kemenag) diambil dari equran.id, terjemahan English (Saheeh International) dari quran-api di jsDelivr.
  var AYAT = ['94:5-6', '93:3-5', '39:53', '12:87', '3:139', '65:3', '2:286', '2:216', '13:28', '2:152', '40:60', '50:16', '33:41-42',
    '2:153', '2:45', '14:7', '29:69', '13:11', '53:39', '94:7-8', '25:63', '96:1-5', '20:114', '58:11', '39:9', '103:1-3', '59:18'];
  var HB = null; try { HB = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {day: 'numeric', month: 'numeric'}); } catch (e) {}
  function hijri() { if (!HB) return null; var o = {}; HB.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; }); return {d: +o.day, m: +o.month}; }
  function specialPool() {
    var d = new Date(), h = hijri(), p = [];
    if (h) {
      if (h.m === 9) p = h.d >= 20 ? ['97:1-5', '2:186'] : ['2:183', '2:185', '2:186'];
      else if (h.m === 12 && h.d <= 13) p = h.d >= 9 ? ['22:37'] : ['89:1-2'];
      else if (h.m === 1 && h.d <= 3) p = ['59:18'];
      else if (h.m === 3 && h.d === 12) p = ['33:21'];
      else if (h.m === 7 && d.getDay() !== 5 && Math.random() < .3) p = ['9:36'];
    }
    if (!p.length && d.getDay() === 5) p = ['62:9-10'];
    return p;
  }
  var CKEY = 'quietroom.ayatcover.v1', CC = Q.readJSON(CKEY, {});
  function parseRef(r) { var m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(r); return m ? {s: +m[1], a: +m[2], b: +(m[3] || m[2])} : null; }
  function fetchRef(r) {
    if (CC[r]) return Promise.resolve(CC[r]); var p = parseRef(r); if (!p || !Q.quranSurah) return Promise.reject(new Error('rujukan'));
    return Q.quranSurah(p.s).then(function (d) {
      var ay = (d.ayat || []).filter(function (x) { return x.nomorAyat >= p.a && x.nomorAyat <= p.b; }); if (!ay.length) throw new Error('ayat tidak ditemukan');
      var rec = {name: d.namaLatin || ('QS ' + p.s), ar: ay.map(function (x) { return x.teksArab; }).join(' '), id: ay.map(function (x) { return x.teksIndonesia; }).join(' '), en: ''};
      var ens = []; for (var i = p.a; i <= p.b; i++) ens.push(fetch('https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/eng-ummmuhammad/' + p.s + '/' + i + '.min.json').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { return j.text || ''; }).catch(function () { return ''; }));
      return Promise.all(ens).then(function (t) { rec.en = t.join(' ').trim(); CC[r] = rec; Q.writeJSON(CKEY, CC); return rec; });
    });
  }
  Q.coverAyat = fetchRef;
  function prefetch() {
    if (navigator.onLine === false) return; var all = AYAT.concat(st.ui.coverMine, ['62:9-10', '2:183', '2:185', '2:186', '97:1-5', '89:1-2', '22:37', '33:21', '9:36']), todo = all.filter(function (r) { return !CC[r]; }), i = 0;
    (function next() { if (i >= todo.length) return; fetchRef(todo[i++]).catch(function () {}).then(function () { setTimeout(next, 400); }); })();
  }
  setTimeout(prefetch, 6000);
  var lastRef = '';
  function pickRef() {
    var pool = specialPool(); if (!pool.length) pool = AYAT.concat(st.ui.coverMine);
    var have = pool.filter(function (r) { return CC[r] && r !== lastRef; }); if (!have.length) have = Object.keys(CC).filter(function (r) { return r !== lastRef; });
    if (!have.length) return null; var r = have[Math.floor(Math.random() * have.length)]; lastRef = r; return r;
  }

  /* ---------- sampul ---------- */
  var coverOpen = false, hiddenAt = 0;
  function cover() {
    if (coverOpen) return; var d = new Date(), hj = Q.hijriText ? Q.hijriText(d) : '', r = pickRef(), v = r ? CC[r] : null, p = r ? parseRef(r) : null;
    var len = v ? v.ar.length : 0, fs = len > 420 ? 17 : len > 260 ? 20 : len > 140 ? 23 : 27;
    var c = document.createElement('div'); c.id = 'cover'; c.setAttribute('role', 'button'); c.setAttribute('aria-label', 'Buka buku');
    c.innerHTML = '<div class="cv"><img class="cvimg" src="cover.jpg" alt="Sampul Quiet Room: catatan harian, kursi dan meja di dekat jendela">' +
      (v ? '<div class="cvay"><div class="cvar" lang="ar" style="font-size:' + fs + 'px">' + esc(v.ar) + '</div><div class="cvid">' + esc(v.id) + '</div>' + (v.en ? '<div class="cven" lang="en">' + esc(v.en) + '</div>' : '') +
        '<button class="cvref" data-cvref="' + r + '">QS. ' + esc(v.name) + ': ' + (p.a === p.b ? p.a : p.a + '–' + p.b) + ' · baca tafsirnya ›</button></div>' : '') +
      '<div class="cvorn">❦</div><div class="cvdate2">' + esc(Q.longDate(d)) + (hj ? ' <span>•</span> ' + esc(hj) : '') + '</div><div class="cvtap">ketuk untuk membuka</div></div><div class="cvpages"></div>';
    document.body.appendChild(c); document.body.classList.add('covered'); coverOpen = true;
    var opened = false;
    function open(then) { if (opened) return; opened = true; rustle(true); c.classList.add('opening'); document.body.classList.remove('covered'); setTimeout(function () { c.remove(); coverOpen = false; if (then) then(); else if (Q.afterCover) Q.afterCover(); }, reduce ? 10 : 950); }
    c.addEventListener('click', function (e) { var b = e.target.closest('[data-cvref]'); if (b) { e.stopPropagation(); var pp = parseRef(b.dataset.cvref); open(function () { if (Q.openSurah) Q.openSurah(pp.s, pp.a); }); return; } open(); });
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') open(); });
    var sx = null; c.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, {passive: true});
    c.addEventListener('touchend', function (e) { if (sx != null && sx - e.changedTouches[0].clientX > 40) open(); sx = null; }, {passive: true});
  }
  Q.showCover = cover; Q.coverIsOpen = function () { return coverOpen; };
  if (!/[?&](title|text|url)=/.test(location.search)) cover();
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    applyTema();
    if (hiddenAt && Date.now() - hiddenAt > 5 * 60000 && !coverOpen) cover();
    else if (Q.afterCover && !coverOpen) Q.afterCover();
    hiddenAt = 0;
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-qcover]'); if (!b) return; var r = b.dataset.qcover, i = st.ui.coverMine.indexOf(r);
    if (i >= 0) { st.ui.coverMine.splice(i, 1); b.textContent = 'Jadikan ayat sampul'; Q.toast('Dihapus dari ayat sampul'); }
    else { st.ui.coverMine.push(r); b.textContent = '✓ Ayat sampul'; fetchRef(r).catch(function () {}); Q.toast('Ditambahkan ke ayat sampul'); }
    Q.saveState();
  });

  /* ---------- pembatas & daftar isi ---------- */
  var SECT = {
    qaraa: {name: 'Qara\'a', items: [['shalat', 'Shalat'], ['quran', 'Qur\'an'], ['kajian', 'Kajian'], ['dzikir', 'Dzikir & doa']]},
    belajar: {name: 'Belajar', items: [['english', 'English'], ['info', 'Info'], ['notes', 'Catatan']]},
    urusan: {name: 'Urusan', items: [['tugas', 'Tugas'], ['fokus', 'Fokus'], ['belanja', 'Belanja']]},
    pikiran: {name: 'Pikiran', items: [['pikiran', 'Lagi mikir apa?'], ['mood', 'Mood'], ['peta', 'Peta pikiran'], ['ringkas', 'Ringkasan']]},
    rehat: {name: 'Rehat', items: [['sudoku', 'Sudoku']]}
  };
  if (st.ui.lastSub.kerja && !st.ui.lastSub.urusan) st.ui.lastSub.urusan = st.ui.lastSub.kerja;
  function itemFor(v) {
    if (v === 'feed') { var f = Q.feedFilter ? Q.feedFilter() : 'semua'; return f === 'tekno' || f === 'info' ? 'info' : 'english'; }
    return v;
  }
  function sectionOf(v) { var it = itemFor(v); for (var k in SECT) { if (SECT[k].items.some(function (x) { return x[0] === it; })) return k; } return null; }
  Q.sectionOf = sectionOf;
  Q.paintToc = function (v) {
    var t = $('toc'); if (!t) return; var sec = sectionOf(v);
    document.body.dataset.sec = sec || '';
    if (!sec) { t.hidden = true; t.innerHTML = ''; return; }
    var it = itemFor(v); st.ui.lastSub[sec] = it; Q.saveState();
    t.hidden = false;
    t.innerHTML = '<span class="tocname">' + esc(SECT[sec].name) + '</span>' + (SECT[sec].items.length > 1 ? SECT[sec].items.map(function (x) { return '<button class="chip' + (x[0] === it ? ' on' : '') + '" data-go="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') : '');
    var on = t.querySelector('.chip.on'); if (on && on.scrollIntoView) try { on.scrollIntoView({block: 'nearest', inline: 'center'}); } catch (e) {}
  };
  Q.openSection = function (sec) { if (sec === 'kerja') sec = 'urusan'; var S = SECT[sec]; if (!S) return; var it = st.ui.lastSub[sec] || S.items[0][0]; if (!S.items.some(function (x) { return x[0] === it; })) it = S.items[0][0]; goItem(it); };
  function goItem(it) { if (it === 'english') { Q.setFeedFilter('english'); Q.show('feed'); } else if (it === 'info') { Q.setFeedFilter('tekno'); Q.show('feed'); } else Q.show(it); }

  /* ---------- pengaturan ---------- */
  Q.bookSettingsHTML = function () {
    var mine = st.ui.coverMine;
    return '<div class="card">' + Q.head('Tampilan buku', 0, '') +
      '<div class="hint" style="margin:0">Warna tema</div><div class="chips">' + [['auto', 'Ikut waktu shalat']].concat(Object.keys(TEMA).map(function (k) { return [k, TEMA[k].nama]; })).map(function (p) {
        var T = TEMA[p[0]]; return '<button class="chip' + (st.ui.tema === p[0] ? ' on' : '') + '" data-tema="' + p[0] + '">' + (T ? '<i class="sw" style="background:' + T.acc + ';border-color:' + T.edge + '"></i>' : '') + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="hint" style="margin:4px 0 0">Ikut waktu: pagi (Subuh–Dhuha) peach, siang (Dhuha–Asar) biru, sore (Asar–Magrib) kuning, malam (Magrib–Subuh) lavender.</div>' +
      '<div class="hint" style="margin:10px 0 0">Suara kertas dan denting waktu shalat</div><div class="chips"><button class="chip' + (st.ui.sound ? ' on' : '') + '" data-sound="1">Nyala</button><button class="chip' + (!st.ui.sound ? ' on' : '') + '" data-sound="0">Mati</button><button class="chip" data-soundtest="1">Coba suara</button></div>' +
      '<div class="hint" style="margin:10px 0 0">Ayat sampul pilihanmu (' + mine.length + ')</div>' + (mine.length ? '<div class="chips">' + mine.map(function (r) { return '<button class="chip" data-unmine="' + r + '">QS ' + r + ' ✕</button>'; }).join('') + '</div>' : '<div class="hint" style="margin:0">Tambahkan dari menu Qur\'an: tombol "Jadikan ayat sampul" di setiap ayat.</div>') + '</div>';
  };
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-tema]'))) { st.ui.tema = b.dataset.tema; Q.saveState(); curTema = ''; applyTema(); if (Q.onShow.set) Q.onShow.set(); return; }
    if ((b = e.target.closest('[data-sound]'))) { st.ui.sound = b.dataset.sound === '1'; Q.saveState(); if (Q.onShow.set) Q.onShow.set(); if (st.ui.sound) rustle(false); return; }
    if (e.target.closest('[data-soundtest]')) { var was = st.ui.sound; st.ui.sound = true; rustle(false); setTimeout(chime, 600); st.ui.sound = was; return; }
    if ((b = e.target.closest('[data-unmine]'))) { st.ui.coverMine = st.ui.coverMine.filter(function (r) { return r !== b.dataset.unmine; }); Q.saveState(); if (Q.onShow.set) Q.onShow.set(); return; }
  });

  /* ---------- geser untuk membalik halaman di dalam satu pembatas ---------- */
  var tx = null, ty = null;
  document.addEventListener('touchstart', function (e) { if (e.touches.length !== 1 || e.target.closest('input,textarea,select,.hscroll,.sdk,.calgrid,.wrow,#toc,.mmwrap,.mpeta,.bar')) { tx = null; return; } tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, {passive: true});
  document.addEventListener('touchend', function (e) {
    if (tx == null) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6) return;
    var v = Q.state().view, sec = sectionOf(v); if (!sec) return; var items = SECT[sec].items, i = items.map(function (x) { return x[0]; }).indexOf(itemFor(v));
    var j = dx < 0 ? i + 1 : i - 1; if (j < 0 || j >= items.length) return; goItem(items[j][0]);
  }, {passive: true});
})();
