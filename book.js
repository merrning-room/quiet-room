/* Quiet Room — Tahap 3: rasa buku. Sampul, balik halaman + suara kertas, daftar isi per pembatas, palet warna garis & arsiran. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  st.ui = st.ui || {};
  if (!st.ui.pal) st.ui.pal = 'grafit';
  if (st.ui.sound == null) st.ui.sound = true;
  st.ui.lastSub = st.ui.lastSub || {};

  /* ---------- palet: hanya garis dan arsiran, warna lembut ---------- */
  var PAL = [
    ['grafit', 'Grafit', '#2F2F2D', 'rgba(47,47,45,.18)'],
    ['kabut', 'Biru kabut', '#5E7288', 'rgba(94,114,136,.24)'],
    ['sage', 'Sage', '#6F8269', 'rgba(111,130,105,.26)'],
    ['terakota', 'Terakota pudar', '#9B7264', 'rgba(155,114,100,.24)'],
    ['lavender', 'Lavender abu', '#7E7793', 'rgba(126,119,147,.24)'],
    ['sepia', 'Sepia', '#7C6852', 'rgba(124,104,82,.24)']
  ];
  function applyPal() { var p = PAL.filter(function (x) { return x[0] === st.ui.pal; })[0] || PAL[0], r = document.documentElement.style; r.setProperty('--line', p[2]); r.setProperty('--hc', p[3]); }
  applyPal();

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
  Q.paperSound = rustle;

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

  /* ---------- sampul ---------- */
  function cover() {
    if (/[?&](title|text|url)=/.test(location.search)) return;
    var d = new Date(), hj = Q.hijriText ? Q.hijriText(d) : '';
    var c = document.createElement('div'); c.id = 'cover'; c.setAttribute('role', 'button'); c.setAttribute('aria-label', 'Buka buku');
    c.innerHTML = '<div class="cv"><div class="cvframe"><div class="cvsmall">buku catatan</div><div class="cvtitle">Quiet Room</div><div class="cvline"></div><div class="cvsub">ruang tenang untuk belajar, ibadah, dan berpikir</div>' +
      '<div class="cvdate">' + esc(Q.longDate(d)) + (hj ? '<br>' + esc(hj) : '') + '</div><div class="cvtap">ketuk untuk membuka</div></div></div><div class="cvpages"></div>';
    document.body.appendChild(c); document.body.classList.add('covered');
    var opened = false;
    function open() { if (opened) return; opened = true; rustle(true); c.classList.add('opening'); document.body.classList.remove('covered'); setTimeout(function () { c.remove(); }, reduce ? 10 : 950); }
    c.addEventListener('click', open);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') open(); });
    var sx = null; c.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, {passive: true});
    c.addEventListener('touchend', function (e) { if (sx != null && sx - e.changedTouches[0].clientX > 40) open(); sx = null; }, {passive: true});
  }
  cover();

  /* ---------- pembatas & daftar isi ---------- */
  var SECT = {
    qaraa: {name: 'Qara\'a', items: [['shalat', 'Shalat'], ['quran', 'Qur\'an'], ['kajian', 'Kajian'], ['dzikir', 'Dzikir & doa']]},
    belajar: {name: 'Belajar', items: [['english', 'English'], ['info', 'Info'], ['notes', 'Catatan']]},
    kerja: {name: 'Kerja', items: [['tugas', 'Tugas'], ['fokus', 'Fokus']]},
    pikiran: {name: 'Pikiran', items: [['pikiran', 'Lagi mikir apa?'], ['ringkas', 'Ringkasan minggu']]},
    rehat: {name: 'Rehat', items: [['sudoku', 'Sudoku']]}
  };
  function itemFor(v) {
    if (v === 'feed') { var f = Q.feedFilter ? Q.feedFilter() : 'semua'; return f === 'english' ? 'english' : f === 'tekno' || f === 'info' ? 'info' : 'english'; }
    return v;
  }
  function sectionOf(v) { var it = itemFor(v); for (var k in SECT) { if (SECT[k].items.some(function (x) { return x[0] === it; })) return k; } return null; }
  Q.paintToc = function (v) {
    var t = $('toc'); if (!t) return; var sec = sectionOf(v);
    if (!sec) { t.hidden = true; t.innerHTML = ''; return; }
    var it = itemFor(v); st.ui.lastSub[sec] = it; Q.saveState();
    t.hidden = false;
    t.innerHTML = '<span class="tocname">' + esc(SECT[sec].name) + '</span>' + (SECT[sec].items.length > 1 ? SECT[sec].items.map(function (x) { return '<button class="chip' + (x[0] === it ? ' on' : '') + '" data-go="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') : '');
  };
  Q.openSection = function (sec) { var S = SECT[sec]; if (!S) return; var it = st.ui.lastSub[sec] || S.items[0][0]; if (!S.items.some(function (x) { return x[0] === it; })) it = S.items[0][0]; goItem(it); };
  function goItem(it) { if (it === 'english') { Q.setFeedFilter('english'); Q.show('feed'); } else if (it === 'info') { Q.setFeedFilter('tekno'); Q.show('feed'); } else Q.show(it); }

  /* ---------- pengaturan tampilan ---------- */
  Q.bookSettingsHTML = function () {
    return '<div class="card">' + Q.head('Tampilan buku', 0, '') +
      '<div class="hint" style="margin:0">Warna garis dan arsiran</div><div class="chips">' + PAL.map(function (p) { return '<button class="chip pal' + (st.ui.pal === p[0] ? ' on' : '') + '" data-pal="' + p[0] + '" style="border-color:' + p[2] + ';background:' + (st.ui.pal === p[0] ? 'repeating-linear-gradient(-45deg,' + p[3] + ' 0 1.5px,transparent 1.5px 7px)' : 'transparent') + '"><i style="background:' + p[2] + '"></i>' + p[1] + '</button>'; }).join('') + '</div>' +
      '<div class="hint" style="margin:8px 0 0">Suara kertas saat membalik halaman</div><div class="chips"><button class="chip' + (st.ui.sound ? ' on' : '') + '" data-sound="1">Nyala</button><button class="chip' + (!st.ui.sound ? ' on' : '') + '" data-sound="0">Mati</button><button class="chip" data-soundtest="1">Coba suara</button></div></div>';
  };
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-pal]'))) { st.ui.pal = b.dataset.pal; Q.saveState(); applyPal(); if (Q.onShow.set) Q.onShow.set(); return; }
    if ((b = e.target.closest('[data-sound]'))) { st.ui.sound = b.dataset.sound === '1'; Q.saveState(); if (Q.onShow.set) Q.onShow.set(); if (st.ui.sound) rustle(false); return; }
    if (e.target.closest('[data-soundtest]')) { var was = st.ui.sound; st.ui.sound = true; rustle(false); st.ui.sound = was; return; }
  });

  /* ---------- geser untuk membalik halaman di dalam satu pembatas ---------- */
  var tx = null, ty = null;
  document.addEventListener('touchstart', function (e) { if (e.touches.length !== 1 || e.target.closest('input,textarea,select,.hscroll,.sdk,.calgrid,.wrow,#toc')) { tx = null; return; } tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, {passive: true});
  document.addEventListener('touchend', function (e) {
    if (tx == null) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .6) return;
    var v = Q.state().view, sec = sectionOf(v); if (!sec) return; var items = SECT[sec].items, i = items.map(function (x) { return x[0]; }).indexOf(itemFor(v));
    var j = dx < 0 ? i + 1 : i - 1; if (j < 0 || j >= items.length) return; goItem(items[j][0]);
  }, {passive: true});
})();
