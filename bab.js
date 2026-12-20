/* Quiet Room — Bab: setiap pembatas membuka halaman "sekarang" + daftar isi. Tanpa deretan tab. Juga: pembatas tipis, Jeda sejenak, tanaman, sembunyikan bagian. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  st.ui = st.ui || {}; st.ui.hide = st.ui.hide || {};
  var cur = 'qaraa';
  /* ---------- isi bab ---------- */
  var BAB = {
    qaraa: {name: 'Qara\'a', items: [['shalat', 'Jadwal shalat', '8 waktu, lokasi, checklist'], ['quran', 'Al-Qur\'an', '114 surah, tafsir, audio'], ['hafalan', 'Hafalan', 'surah pilihanmu + kuis'], ['doa', 'Doa & dzikir', 'menurut waktu, Doaku'], ['k-shalat', 'Bacaan shalat', 'langkah demi langkah'], ['k-arbain', 'Hadis Arbain', '42 hadis'], ['k-kitab', 'Kitab hadis', '7 kitab'], ['k-sirah', 'Sirah Nabawiyah', 'kisah Nabi ﷺ']]},
    belajar: {name: 'Belajar', items: [['english', 'Latihan English', 'level, kosakata, TOEFL, BBC'], ['korea', 'Bahasa Korea', 'TOPIK: harian, mini & simulasi'], ['info', 'Teknologi', 'berita teknologi terbaru'], ['berita', 'Berita', 'ANTARA terkini']]},
    urusan: {name: 'Urusan', items: [['tugas', 'Tugas', 'kantor & pribadi, fokus'], ['belanja', 'Belanja', 'daftar, kalkulator, riwayat'], ['kalender', 'Kalender', 'libur, seragam, Hijriah']]},
    pikiran: {name: 'Pikiran', items: [['pikiran', 'Lagi mikir apa?', 'tuang, pilah, timbang ulang'], ['mood', 'Mood', 'wajah, peta rasa, cuaca hati'], ['peta', 'Peta pikiran', 'peta & daftar'], ['sugesti', 'Sugesti diri', 'kalimat penguat untukmu'], ['syukur', 'Syukur hari ini', '1–3 hal kecil, riwayat'], ['notes', 'Catatan & tautan', 'yang kamu simpan'], ['ringkas', 'Ringkasan minggu', 'melihat ke belakang']]},
    rehat: {name: 'Rehat', items: [['sudoku', 'Sudoku harian', 'mudah, sedang, sulit'], ['kamar', 'Rapikan kamar', 'tata barang sesukamu, koleksi']]}
  };
  Q.BAB = BAB;
  function visible(sec) { return BAB[sec].items.filter(function (x) { return !st.ui.hide[x[0]]; }); }
  Q.babVisible = function (sec) { return visible(sec).length > 0; };
  function goItem(it) {
    if (it === 'english') { if (Q.openEnglish) Q.openEnglish(); else { Q.setFeedFilter('english'); Q.show('feed'); } return; }
    if (it === 'info') { Q.setFeedFilter('tekno'); Q.show('feed'); return; }
    if (it === 'berita') { Q.setFeedFilter('info'); Q.show('feed'); return; }
    if (it === 'hafalan') { if (Q.openQuranFilter) Q.openQuranFilter('hafalan'); else Q.show('quran'); return; }
    if (it.indexOf('k-') === 0) { Q.openKajian(it.slice(2), null); return; }
    Q.show(it);
  }
  Q.goItem = goItem;
  Q.paintToc = function (v) { var t = $('toc'); if (t) { t.hidden = true; t.innerHTML = ''; } document.body.dataset.sec = Q.sectionOf(v) || ''; if (Q.paintSlim) Q.paintSlim(v); };
  Q.openSection = function (sec) { if (sec === 'kerja') sec = 'urusan'; if (!BAB[sec]) return; if (sec === 'rehat' && visible('rehat').length === 1) { goItem(visible('rehat')[0][0]); return; } cur = sec; Q.show('bab'); };
  var OF = {feed: 'belajar', shalat: 'qaraa', quran: 'qaraa', kajian: 'qaraa', dzikir: 'qaraa', doa: 'qaraa', baca: 'qaraa', pustaka: 'qaraa', tugas: 'urusan', fokus: 'urusan', belanja: 'urusan', kalender: 'urusan', pikiran: 'pikiran', mood: 'pikiran', peta: 'pikiran', sugesti: 'pikiran', syukur: 'pikiran', notes: 'pikiran', ringkas: 'pikiran', sudoku: 'rehat', kamar: 'rehat', korea: 'belajar', enl: 'belajar'};
  Q.sectionOf = function (v) { if (v === 'bab') return cur; if (v === 'baca' && Q.bacaSection) return Q.bacaSection(); return OF[v] || null; };

  /* ---------- kartu bantu ---------- */
  function card(k, t, sub, btn, go, extra) { return '<div class="sk"><div class="k">' + k + '</div><div class="t">' + t + '</div>' + (extra || '') + '<div class="r"><span class="hint" style="margin:0">' + (sub || '') + '</span>' + (btn ? '<button class="go" data-go="' + go + '">' + btn + ' ›</button>' : '') + '</div></div>'; }
  function toc(sec, skipFirst) { var it = visible(sec); return '<div class="toc"><div class="sec">Daftar isi</div>' + it.map(function (x) { return '<button class="tr" data-go="' + (x[0].indexOf('k-') === 0 || ['english', 'info', 'berita', 'hafalan'].indexOf(x[0]) >= 0 ? 'item:' + x[0] : x[0]) + '"><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></button>'; }).join('') + '</div>'; }
  function hm(s) { return String(s || '').replace(':', '.'); }
  var NAMA = {subuh: 'Subuh', dzuhur: 'Zuhur', ashar: 'Asar', maghrib: 'Magrib', isya: 'Isya'};
  function shalatCard() {
    var T = Q.prayerToday && Q.prayerToday(), nx = Q.nextPrayer ? Q.nextPrayer() : null, k = Q.todayKey(), m = Q.shalatMarks ? Q.shalatMarks(k) : {};
    var dots = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'].map(function (p) { return '<button class="dot5' + (m[p] ? ' on' : '') + '" data-shtog="' + k + ':' + p + '" aria-label="' + NAMA[p] + (m[p] ? ' sudah' : ' belum') + ' ditandai">' + (m[p] ? '✓' : '') + '<small>' + NAMA[p].slice(0, 3) + '</small></button>'; }).join('');
    return '<div class="sk"><div class="k">Shalat</div><button class="t linkt" data-go="shalat"><span data-next="1">…</span> <span class="hint" data-left="1" style="margin:0"></span></button><div class="dots5">' + dots + '</div><div class="hint" style="margin:0">' + (Q.shalatCount ? Q.shalatCount(k) : 0) + '/5 ditandai · ketuk lingkaran untuk menandai</div></div>';
  }
  function dzNow() {
    var h = new Date().getHours(), t = Q.prayerToday && Q.prayerToday() && Q.prayerToday().times, mm = h * 60 + new Date().getMinutes(), toMin = function (x) { var p = String(x || '').split(':'); return (+p[0]) * 60 + (+p[1] || 0); };
    var dd = (Q.day().dz || {});
    if (t && mm >= toMin(t.isya)) return ['tahajud', 'Shalat malam', 'tahajud & witir, atau dzikir sebelum tidur'];
    if (t && mm < toMin(t.subuh)) return ['tahajud', 'Shalat malam', 'sepertiga malam terakhir'];
    if (t && mm >= toMin(t.ashar)) return dd.petang ? ['tidur-set', 'Dzikir petang sudah', 'lanjutkan dengan doa sebelum tidur nanti'] : ['petang', 'Dzikir petang', 'Asar sampai Magrib'];
    return dd.pagi ? ['harian', 'Dzikir pagi sudah', 'doa-doa sepanjang hari'] : ['pagi', 'Dzikir pagi', 'Subuh sampai siang'];
  }
  function renungan() {
    var A = window.QR_ARBAIN || [], S = window.QR_SIRAH || [], d = Math.floor((Date.now() - new Date(2026, 0, 1).getTime()) / 864e5);
    if (d % 2 === 0 && A.length) { var i = (d / 2) % A.length; return card('Renungan hari ini', 'Hadis Arbain ke-' + (i + 1) + ': ' + esc(A[i]), '', 'Buka', 'arb:' + (i + 1)); }
    if (S.length) { var j = Math.floor(d / 2) % S.length; return card('Renungan hari ini', 'Sirah: ' + esc(S[j].t), esc(S[j].w || ''), 'Buka', 'sir:' + j); }
    return '';
  }
  function sName(n) { var c = Q.readJSON('quietroom.surat.v1', null), l = c && (c.list || c.data || c); if (Array.isArray(l)) { var s = l.filter(function (x) { return +x.nomor === +n; })[0]; if (s) return s.namaLatin; } return 'Surah ' + n; }
  function qaraa() {
    var qs = Q.quranStats ? Q.quranStats() : null, last = (st.quran || {}).last, dz = dzNow(), h = '';
    if (!st.ui.hide.shalat) h += shalatCard();
    if (!st.ui.hide.doa) h += card('Dzikir sekarang', dz[1], dz[2], dz[0] === 'harian' || dz[0] === 'tidur-set' ? 'Buka' : 'Mulai', 'dz:' + dz[0]);
    if (!st.ui.hide.quran) h += card('Lanjutkan Qur\'an', last ? sName(last.s) + ' · ayat ' + last.a : 'Mulai dari Al-Fatihah', qs ? 'target hari ini ' + qs.today + '/' + qs.target + ' ayat' : '', 'Baca', last ? 'qs:' + last.s + ':' + last.a : 'qs:1:1');
    if (!st.ui.hide['k-arbain'] || !st.ui.hide['k-sirah']) h += renungan().replace('class="sk"', 'class="sk dash"');
    return h + '<div style="text-align:center"><button class="go plain" data-go="pustaka">Buka pustaka Qara\'a ›</button></div>';
  }
  function belajar() {
    var t = Q.targets ? Q.targets() : [], en = t.filter(function (x) { return x[2] === 'feed'; })[0], items = Q.remoteItems ? Q.remoteItems() : [], h = '';
    var es = Q.enSummary ? Q.enSummary() : null;
    if (!st.ui.hide.english) h += es ? card('Latihan hari ini', esc(es[0]), esc(es[1]), 'Mulai', 'item:english') : card('Latihan hari ini', en ? esc(en[0]) : 'Latihan TOEFL', en && en[1] ? 'selesai, alhamdulillah' : 'satu sesi singkat', 'Mulai', 'item:english');
    if (!st.ui.hide.korea && Q.koSummary) h += card('Bahasa Korea · 10 menit', 'Harian TOPIK I', esc(Q.koSummary()), 'Mulai', 'korea');
    var bbc = items.filter(function (x) { return x.cat === 'english'; })[0];
    if (bbc && !st.ui.hide.english) h += card('Dengarkan', esc(bbc.title), 'BBC 6 Minute English', 'Buka', 'item:english');
    var news = items.filter(function (x) { return x.cat === 'info' || x.cat === 'tekno'; }).slice(0, 3);
    if (news.length && !(st.ui.hide.info && st.ui.hide.berita)) h += '<div class="sk"><div class="k">3 berita terbaru</div>' + news.map(function (x) { return '<a class="nrow" href="' + esc(x.link) + '" target="_blank" rel="noopener">' + esc(x.title) + '<span class="hint" style="margin:0">' + esc(x.source || '') + '</span></a>'; }).join('') + '</div>';
    if (!news.length) h += '<div class="hint">Berita akan muncul setelah alamat Apps Script diisi dan feed berhasil dimuat.</div>';
    return h + toc('belajar');
  }
  function urusan() {
    var h = '', tk = Q.tasks ? Q.tasks().filter(function (x) { return !x.done && (!x.due || x.due <= Q.todayKey()); }) : [], up = Q.tasks ? Q.tasks().filter(function (x) { return !x.done && x.due && x.due > Q.todayKey(); }).sort(function (a, b) { return a.due < b.due ? -1 : 1; })[0] : null;
    if (!st.ui.hide.tugas) h += '<div class="sk"><div class="k">Tugas hari ini</div>' + (tk.length ? tk.slice(0, 3).map(function (x) { return '<div class="trow"><button class="tcheck" data-jtask="' + x.id + '" aria-label="Tandai selesai"></button><span>' + esc(x.text) + '</span></div>'; }).join('') + (tk.length > 3 ? '<div class="hint" style="margin:0">+' + (tk.length - 3) + ' lainnya</div>' : '') : '<div class="hint" style="margin:0">Tidak ada tugas untuk hari ini.</div>') + (up ? '<div class="hint" style="margin:4px 0 0">Tenggat terdekat: <b>' + esc(up.text) + '</b> · ' + esc(up.due.split('-').reverse().join('/')) + '</div>' : '') + '<div class="r"><span></span><button class="go" data-go="tugas">Buka tugas ›</button></div></div>';
    var bl = Q.belanjaActive ? Q.belanjaActive() : null;
    if (bl && !st.ui.hide.belanja) h += card('Belanja', esc(bl.name), bl.n + ' barang' + (bl.mode === 'belanja' ? ' · sedang belanja' : ''), 'Buka', 'belanja');
    if (!st.ui.hide.kalender && Q.weekStripHTML) h += Q.weekStripHTML();
    return h + toc('urusan');
  }
  function pikiran() {
    var P = Q.pikiranItems ? Q.pikiranItems() : [], baru = P.filter(function (x) { return (x.bin || 'baru') === 'baru'; }).length, h = '';
    if (!st.ui.hide.pikiran) h += '<div class="sk"><div class="k">Lagi mikir apa sih?</div><textarea id="bbDump" rows="3" placeholder="Tulis saja, nanti dipilah."></textarea><div class="r"><span class="hint" style="margin:0">' + (baru ? baru + ' pikiran belum dipilah' : 'semua sudah dipilah') + '</span><button class="go" data-bbsave="1">Simpan</button></div></div>';
    if (!st.ui.hide.mood && Q.moodToday) { var md = Q.moodToday(); h += card('Mood hari ini', md.n ? 'Rata-rata ' + String(md.avg).replace('.', ',') + ' dari 5' : 'Belum dicatat', md.n ? md.n + ' catatan' : 'kapan saja, berkali-kali', 'Catat', 'mood'); }
    if (!st.ui.hide.syukur && Q.syukurToday) { var sy = Q.syukurToday(); h += card('Syukur hari ini', sy.length ? esc(sy[0].t) : 'Apa yang kamu syukuri hari ini?', sy.length ? sy.length + ' hal tercatat' : '1–3 hal kecil, tidak wajib', sy.length ? 'Buka' : 'Isi', 'syukur'); }
    if (!st.ui.hide.sugesti && Q.sugestiToday) { var sg = Q.sugestiToday(); if (sg) h += card('Sugesti hari ini', '<span class="hl">' + esc(sg.text) + '</span>', '', 'Semua', 'sugesti'); }
    return h + toc('pikiran');
  }
  function render() {
    var b = $('babBody'); if (!b) return; var B = BAB[cur];
    $('babTitle').textContent = B.name;
    $('babSub').textContent = cur === 'qaraa' ? (Q.longDate(new Date()) + (Q.hijriText ? ' · ' + Q.hijriText(new Date()) : '')) : '';
    b.innerHTML = cur === 'qaraa' ? qaraa() : cur === 'belajar' ? belajar() : cur === 'urusan' ? urusan() : cur === 'pikiran' ? pikiran() : toc(cur);
    if (Q.paintPrayer) Q.paintPrayer();
  }
  function renderPustaka() { $('pkBody').innerHTML = toc('qaraa'); }
  Q.onShow.bab = render; Q.onShow.pustaka = renderPustaka;
  Q.babRender = function () { if (Q.state().view === 'bab') render(); };
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'); if (!b) return; var g = b.dataset.go;
    if (g.indexOf('item:') === 0) { e.stopImmediatePropagation(); goItem(g.slice(5)); return; }
    if (g.indexOf('dz:') === 0) { e.stopImmediatePropagation(); var k = g.slice(3); if (Q.openBaca && ['pagi', 'petang', 'tahajud'].indexOf(k) >= 0) Q.openBaca('col:' + k); else Q.show('doa'); return; }
    if (g.indexOf('qs:') === 0) { e.stopImmediatePropagation(); var p = g.split(':'); Q.openSurah(+p[1], +p[2]); return; }
    if (g.indexOf('arb:') === 0) { e.stopImmediatePropagation(); Q.openKajian('arbain', +g.slice(4)); return; }
    if (g.indexOf('sir:') === 0) { e.stopImmediatePropagation(); Q.openKajian('sirah', +g.slice(4)); return; }
  }, true);
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-bbsave]')) { var t = $('bbDump').value.trim(); if (!t) { Q.toast('Tulis dulu, satu kalimat pun cukup'); return; } Q.addThought(t, ''); Q.toast('Tersimpan di Pikiran'); render(); return; }
    if (e.target.closest('#babBody [data-jtask]')) { setTimeout(render, 400); return; }
    if (e.target.closest('#babBody [data-shtog]')) setTimeout(render, 50);
  });

  /* ---------- pembatas tipis di tepi kanan (halaman selain beranda) ---------- */
  var slim = document.createElement('nav'); slim.id = 'slim'; slim.setAttribute('aria-label', 'Pembatas buku'); document.body.appendChild(slim);
  Q.paintSlim = function (v) {
    var sec = Q.sectionOf(v), show = v !== 'home' && v !== 'jeda';
    document.body.classList.toggle('hasSlim', show); slim.hidden = !show; if (!show) return;
    slim.innerHTML = Object.keys(BAB).filter(function (k) { return Q.babVisible(k); }).map(function (k) { return '<button class="' + (k === sec ? 'on' : '') + '" data-go="sec:' + k + '">' + esc(BAB[k].name) + '</button>'; }).join('');
  };

  /* ---------- tanaman ---------- */
  Q.plantSVG = function (done, total) {
    var leaves = '', n = Math.min(done, 7), full = total && done >= total;
    var pos = [[0, 74, -1], [0, 64, 1], [0, 54, -1], [0, 45, 1], [0, 36, -1], [0, 28, 1], [0, 21, -1]];
    var stemTop = n ? pos[n - 1][1] - 6 : 76;
    if (!n) leaves = '<path d="M40 80c-3-4-8-5-11-3 3 3 7 4 11 3zM40 78c3-5 8-6 11-4-3 3-7 5-11 4z" fill="#CFE0C3" stroke="var(--line)" stroke-width="1.3"/>';
    for (var i = 0; i < n; i++) { if (!i) leaves = ''; var y = pos[i][1], s = pos[i][2]; leaves += '<path d="M40 ' + y + 'c' + (s * 6) + ' -6 ' + (s * 15) + ' -6 ' + (s * 19) + ' -1c' + (-s * 5) + ' 7 ' + (-s * 14) + ' 7 ' + (-s * 19) + ' 1z" fill="#CFE0C3" stroke="var(--line)" stroke-width="1.4" stroke-linejoin="round"/>'; }
    var flower = full ? '<g transform="translate(40 ' + (stemTop - 4) + ')">' + [0, 72, 144, 216, 288].map(function (a) { return '<ellipse rx="4.2" ry="7" transform="rotate(' + a + ') translate(0 -6)" fill="#F3D6C6" stroke="var(--line)" stroke-width="1.2"/>'; }).join('') + '<circle r="3.4" fill="#F1E0B6" stroke="var(--line)" stroke-width="1.2"/></g>' : '';
    return '<svg viewBox="0 0 80 112" width="64" height="90" aria-hidden="true"><path d="M40 92V' + stemTop + '" stroke="var(--line)" stroke-width="2" stroke-linecap="round"/>' + leaves + flower + '<path d="M22 90h36l-4 18H26z" fill="#F1E0B6" stroke="var(--line)" stroke-width="1.8" stroke-linejoin="round"/><path d="M20 88h40" stroke="var(--line)" stroke-width="2.2" stroke-linecap="round"/></svg>';
  };

  /* ---------- Jeda sejenak ---------- */
  var J = null;
  function jedaSteps() {
    var C = window.QR_BANK || {}, voc = (Q.jedaVocab && Q.jedaVocab()) || (C.vocab || []), v = voc.length ? voc[Math.floor(Math.random() * voc.length)] : null;
    var ay = Q.coverAyatRandom ? Q.coverAyatRandom() : null, news = (Q.remoteItems ? Q.remoteItems() : []).filter(function (x) { return x.cat === 'info' || x.cat === 'tekno'; });
    var s = [{k: 'napas'}];
    if (v) s.push({k: 'kata', v: v});
    if (ay) s.push({k: 'ayat', v: ay});
    var sj = Q.syukurRandom ? Q.syukurRandom(false) : null; if (sj) s.push({k: 'syukur', v: sj});
    if (news.length) s.push({k: 'berita', v: news[Math.floor(Math.random() * Math.min(10, news.length))]});
    s.push({k: 'selesai'}); return s;
  }
  function vocabHTML(v) {
    var w = v.k || v.w || '', m = (v.j ? '(' + v.j + ') ' : '') + (v.i || v.m || ''), ex = v.c || v.ex || '';
    if (!w && v.o) { w = v.q; m = v.o[v.a]; ex = v.e || ''; }
    return '<div class="jt">Satu kata</div><div class="jw" lang="en">' + esc(w) + '</div><div class="jm">' + esc(m) + '</div>' + (ex ? '<div class="hint" lang="en">' + esc(ex) + '</div>' : '');
  }
  function renderJeda() {
    var b = $('jdBody'); if (!b) return; if (!J) { J = {i: 0, s: jedaSteps(), t0: Date.now()}; }
    var s = J.s[J.i], dots = J.s.map(function (_, i) { return '<i class="' + (i <= J.i ? 'on' : '') + '"></i>'; }).join(''), h = '<div class="jdots">' + dots + '</div><div class="jcard">';
    if (s.k === 'napas') h += '<div class="jt">Tarik napas pelan…</div><div class="breath in" id="jBreath"></div><div class="hint" id="jBtxt">tiga kali, tanpa terburu-buru</div>';
    else if (s.k === 'kata') h += vocabHTML(s.v);
    else if (s.k === 'ayat') h += '<div class="jt">Satu ayat</div><div class="cvar" lang="ar" style="font-size:24px">' + esc(s.v.ar) + '</div><div class="jm">' + esc(s.v.id) + '</div><div class="hint">QS. ' + esc(s.v.name) + ': ' + esc(s.v.ref.split(':')[1]) + '</div>';
    else if (s.k === 'syukur') h += '<div class="jt">Dari toples syukur</div><div class="jm"><span class="hl">' + esc(s.v.t) + '</span></div><div class="hint">' + esc(s.v.d) + '</div>';
    else if (s.k === 'berita') h += '<div class="jt">Satu berita</div><div class="jm"><b>' + esc(s.v.title) + '</b></div>' + (s.v.summary ? '<div class="hint">' + esc(String(s.v.summary).slice(0, 220)) + '</div>' : '') + '<a class="go plain" href="' + esc(s.v.link) + '" target="_blank" rel="noopener">Baca di sumbernya ›</a>';
    else { var d = Q.day(); h += '<div class="jt">Jeda selesai</div><div class="jm">Kamu memilih jeda yang bermanfaat' + (d.jeda > 1 ? ' — ' + d.jeda + ' kali hari ini' : '') + '. Kembali ke harimu dengan tenang.</div>'; }
    h += '</div><div class="acts" style="justify-content:center">' + (s.k === 'selesai' ? '<button class="act pri" data-jdone="1">Selesai</button>' : '<button class="act pri" data-jnext="1">' + (J.i === J.s.length - 2 ? 'Selesai' : 'Lanjut') + '</button>') + '</div>';
    b.innerHTML = h;
    if (s.k === 'napas') { var n = 0; (function cyc() { var el = $('jBreath'); if (!el || !J || J.s[J.i].k !== 'napas') return; el.className = 'breath ' + (n % 2 ? 'out' : 'in'); $('jBtxt').textContent = n % 2 ? 'hembuskan…' : 'tarik…'; n++; if (n < 6) setTimeout(cyc, n % 2 ? 4000 : 6000); })(); }
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-jnext]')) { J.i = Math.min(J.s.length - 1, J.i + 1); if (J.s[J.i].k === 'selesai') { var d = Q.day(); d.jeda = (d.jeda || 0) + 1; Q.saveState(); } renderJeda(); return; }
    if (e.target.closest('[data-jdone]')) { J = null; Q.show('home'); return; }
  });
  Q.onShow.jeda = function () { J = null; renderJeda(); };

  /* ---------- sembunyikan bagian (Pengaturan) ---------- */
  Q.hideSettingsHTML = function () {
    return '<div class="card">' + Q.head('Bagian yang tampil', 0, '') + '<div class="hint" style="margin:0">Matikan bagian yang jarang kamu pakai. Datanya tidak terhapus; nyalakan lagi kapan saja.</div>' +
      Object.keys(BAB).map(function (k) { return '<div class="section" style="padding:10px 0 2px">' + esc(BAB[k].name) + '</div><div class="chips">' + BAB[k].items.map(function (x) { var on = !st.ui.hide[x[0]]; return '<button class="chip' + (on ? ' on' : '') + '" data-hidetog="' + x[0] + '">' + (on ? '✓ ' : '') + esc(x[1]) + '</button>'; }).join('') + '</div>'; }).join('') + '</div>';
  };
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-hidetog]'); if (!b) return; var k = b.dataset.hidetog; if (st.ui.hide[k]) delete st.ui.hide[k]; else st.ui.hide[k] = true; Q.saveState(); if (Q.onShow.set) Q.onShow.set(); });
})();
