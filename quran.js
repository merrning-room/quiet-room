/* Quiet Room — modul Al-Qur'an.
   Teks Arab, latin, terjemahan dan tafsir Kemenag RI tersimpan di aplikasi (data-quran.bin, data-tafsir.bin). */
(function () {
  'use strict';
  var Q = window.QR, $ = function (id) { return document.getElementById(id); };
  var TOTAL_AYAT = 6236;
  var BASMALAH = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
  var st = Q.st;
  st.quran = st.quran || {};
  var S = st.quran;
  S.max = S.max || {};          // ayat terjauh yang sudah dibaca per surah
  S.hafal = S.hafal || {};      // 's:a' -> 1 bila sudah hafal
  S.target = S.target || 20;    // target ayat per hari
  if (S.latin === undefined) S.latin = true;
  if (S.tr === undefined) S.tr = true;

  var view = {mode: 'list', surah: null, filter: 'semua', q: ''};
  var cache = {};               // surah detail di memori

  function brief(s, i) { return {nomor: i + 1, nama: s.n, namaLatin: s.l, jumlahAyat: s.ar.length, tempatTurun: s.t, arti: s.a}; }
  function surahList() { return window.QR_ISI.load('data-quran.bin').then(function (d) { return d.map(brief); }); }
  function surahDetail(n) {
    if (cache[n]) return Promise.resolve(cache[n]);
    return window.QR_ISI.load('data-quran.bin').then(function (all) {
      var s = all[n - 1]; if (!s) throw new Error('surah ' + n + ' tidak ada');
      var d = brief(s, n - 1);
      d.ayat = s.ar.map(function (t, i) { return {nomorAyat: i + 1, teksArab: t, teksLatin: s.la[i], teksIndonesia: s.id[i], teksInggris: s.en[i]}; });
      d.suratSelanjutnya = all[n] ? brief(all[n], n) : null; d.suratSebelumnya = n > 1 ? brief(all[n - 2], n - 2) : null;
      cache[n] = d; return d;
    });
  }
  Q.quranSurah = surahDetail;

  function readCount() { var n = 0; Object.keys(S.max).forEach(function (k) { n += S.max[k]; }); return n; }
  function markRead(s, a) {
    if ((S.max[s] || 0) < a) {
      var diff = a - (S.max[s] || 0); S.max[s] = a;
      var d = Q.day(); d.qAyat = (d.qAyat || 0) + diff;
    }
    S.last = {s: s, a: a, t: Date.now()}; Q.saveState();
  }

  /* ---------- daftar surah ---------- */
  function renderList() {
    var body = $('qBody'), khatam = Math.min(100, Math.round(1000 * readCount() / TOTAL_AYAT) / 10), today = Q.day().qAyat || 0;
    var h = '';
    if (S.last) h += '<div class="card" style="border-style:dashed">' + Q.head('Lanjutkan membaca', 1, '<span>' + Q.when(S.last.t) + '</span>') +
      '<div class="q">QS ' + S.last.s + ' · ayat ' + S.last.a + ' <span id="qLastName"></span></div><div class="acts"><button class="act pri" data-open="' + S.last.s + '" data-ayat="' + S.last.a + '">Lanjutkan</button></div></div>';
    h += '<div class="stats" style="padding:0"><div class="stat"><div class="n">' + today + '/' + S.target + '</div><div class="t">ayat hari ini</div><div class="meter"><i style="width:' + Math.min(100, Math.round(100 * today / S.target)) + '%"></i></div></div>' +
      '<div class="stat"><div class="n">' + khatam + '%</div><div class="t">menuju khatam · ' + readCount() + ' dari ' + TOTAL_AYAT + ' ayat</div><div class="meter"><i style="width:' + khatam + '%"></i></div></div></div>';
    h += '<div class="chips">' + [['semua', 'Semua surah'], ['juz30', 'Juz 30'], ['hafalan', 'Hafalanku']].map(function (f) {
      return '<button class="chip' + (view.filter === f[0] ? ' on' : '') + '" data-qf="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>';
    h += '<input type="text" id="qSearch" placeholder="Cari surah, mis. kahfi atau 18" value="' + Q.esc(view.q) + '">';
    h += '<div id="qRows" class="list" style="padding:0"><div class="empty">Memuat daftar surah…</div></div>';
    body.innerHTML = h;
    surahList().then(function (arr) {
      if (!$('qRows')) return;
      if (S.last) { var s = arr.filter(function (x) { return x.nomor === S.last.s; })[0]; if (s && $('qLastName')) $('qLastName').textContent = '(' + s.namaLatin + ')'; }
      var q = view.q.toLowerCase().replace(/[^a-z0-9]/g, '');
      var rows = arr.filter(function (s) {
        if (view.filter === 'juz30' && s.nomor < 78) return false;
        if (view.filter === 'hafalan' && !hafalCount(s.nomor)) return false;
        if (!q) return true;
        return String(s.nomor) === q || String(s.namaLatin || '').toLowerCase().replace(/[^a-z0-9]/g, '').indexOf(q) >= 0 || String(s.arti || '').toLowerCase().indexOf(view.q.toLowerCase()) >= 0;
      });
      if (!rows.length) { $('qRows').innerHTML = '<div class="empty">' + (view.filter === 'hafalan' ? 'Belum ada hafalan. Buka sebuah surah lalu pilih <b>Mode hafalan</b>.' : 'Surah tidak ditemukan.') + '</div>'; return; }
      $('qRows').innerHTML = rows.map(function (s) {
        var m = S.max[s.nomor] || 0, hf = hafalCount(s.nomor);
        return '<button class="card" style="flex-direction:row;align-items:center;gap:12px;padding:10px 14px" data-open="' + s.nomor + '">' +
          '<span class="hash" style="width:44px;height:44px;border:1.5px solid var(--line);border-radius:var(--sk);display:flex;align-items:center;justify-content:center;font-family:var(--title);font-size:22px;flex-shrink:0">' + s.nomor + '</span>' +
          '<span style="flex:1;min-width:0"><b>' + Q.esc(s.namaLatin) + '</b> <span class="hint">' + Q.esc(s.arti || '') + '</span><br><span class="hint">' + s.jumlahAyat + ' ayat · ' + Q.esc(s.tempatTurun || '') +
          (m ? ' · dibaca ' + m + '/' + s.jumlahAyat : '') + (hf ? ' · hafal ' + hf + '/' + s.jumlahAyat : '') + '</span></span>' +
          '<span class="ar" style="font-size:24px;line-height:1.2" lang="ar">' + Q.esc(s.nama || '') + '</span></button>';
      }).join('');
    }).catch(function (e) {
      if ($('qRows')) $('qRows').innerHTML = '<div class="empty">Daftar surah gagal dimuat (' + Q.esc(e.message) + ').</div>';
    });
  }
  function hafalCount(s) { var n = 0, p = s + ':'; Object.keys(S.hafal).forEach(function (k) { if (k.indexOf(p) === 0) n++; }); return n; }

  /* ---------- membaca surah ---------- */
  var io = null;
  function renderRead(n, gotoAyat) {
    view.mode = 'read'; view.surah = n;
    var body = $('qBody');
    body.innerHTML = '<div class="empty">Memuat surah…</div>';
    surahDetail(n).then(function (d) {
      var ayat = d.ayat || [];
      var h = '<div class="row" style="align-items:flex-start"><button class="act" data-back="1">← Daftar</button><div style="text-align:right"><div class="ar" style="font-size:30px;line-height:1.3" lang="ar">' + Q.esc(d.nama || '') + '</div><div class="hint">' + Q.esc(d.namaLatin || '') + ' · ' + Q.esc(d.arti || '') + ' · ' + (d.jumlahAyat || ayat.length) + ' ayat</div></div></div>';
      h += '<div class="acts">' +
        '<button class="act' + (S.latin ? ' pri' : '') + '" data-tog="latin">Latin</button>' +
        '<button class="act' + (S.tr ? ' pri' : '') + '" data-tog="tr">Terjemahan</button>' +
        '<button class="act" data-hafal="' + n + '">Mode hafalan</button></div>';
      if (n !== 1 && n !== 9) h += '<div class="ar" style="text-align:center" lang="ar">' + BASMALAH + '</div>';
      h += ayat.map(function (a) {
        var k = n + ':' + a.nomorAyat;
        return '<div class="card" data-ayat="' + a.nomorAyat + '" id="ay-' + a.nomorAyat + '">' + Q.head(n + ':' + a.nomorAyat, 0, (S.hafal[k] ? '<span class="mark">hafal</span>' : '')) +
          '<div class="ar" lang="ar">' + Q.esc(a.teksArab) + '</div>' +
          (S.latin ? '<div class="lat">' + Q.esc(a.teksLatin || '') + '</div>' : '') +
          (S.tr ? '<div class="body">' + Q.esc(a.teksIndonesia || '') + '</div>' : '') +
          '<div class="acts"><button class="act" data-tafsir="' + a.nomorAyat + '">Tafsir</button><button class="act" data-qcatat="' + a.nomorAyat + '">Catat</button><button class="act" data-qcover="' + n + ':' + a.nomorAyat + '">' + ((Q.st.ui && Q.st.ui.coverMine || []).indexOf(n + ':' + a.nomorAyat) >= 0 ? '✓ Ayat sampul' : 'Jadikan ayat sampul') + '</button></div><div class="tfs"></div></div>';
      }).join('');
      var nx = d.suratSelanjutnya, pv = d.suratSebelumnya;
      h += '<div class="acts" style="justify-content:space-between">' + (pv && pv.nomor ? '<button class="act" data-open="' + pv.nomor + '">← ' + Q.esc(pv.namaLatin || ('QS ' + pv.nomor)) + '</button>' : '<span></span>') +
        (nx && nx.nomor ? '<button class="act pri" data-open="' + nx.nomor + '">' + Q.esc(nx.namaLatin || ('QS ' + nx.nomor)) + ' →</button>' : '') + '</div>';
      h += '<div class="hint">Teks Arab, latin dan terjemahan: Kementerian Agama RI (lewat paket quran-pack), tersimpan di aplikasi.</div>';
      body.innerHTML = h;
      // tandai dibaca saat ayat terlihat
      if (io) io.disconnect();
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { var a = +e.target.dataset.ayat; markRead(n, a); } });
      }, {threshold: 0.6});
      body.querySelectorAll('[data-ayat]').forEach(function (el) { if (el.classList.contains('card')) io.observe(el); });
      if (gotoAyat && $('ay-' + gotoAyat)) setTimeout(function () { $('ay-' + gotoAyat).scrollIntoView({block: 'start'}); }, 50); else window.scrollTo(0, 0);
    }).catch(function (e) {
      body.innerHTML = '<button class="act" data-back="1">← Daftar</button><div class="empty">Surah gagal dimuat (' + Q.esc(e.message) + ').</div>';
    });
  }
  function showTafsir(n, a, box) {
    if (box.innerHTML) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="hint">Memuat tafsir…</div>';
    window.QR_ISI.load('data-tafsir.bin').then(function (all) {
      var txt = (all[n - 1] || [])[a - 1] || '';
      box.innerHTML = txt ? '<div class="expl" style="white-space:pre-wrap">' + Q.esc(txt) + '</div><div class="hint">Tafsir Kementerian Agama RI (lewat quran-json, Rio Astamal), tersimpan di aplikasi.</div>' : '<div class="hint">Tafsir untuk ayat ini tidak ditemukan.</div>';
    }).catch(function (e) { box.innerHTML = '<div class="hint">Tafsir gagal dimuat (' + Q.esc(e.message) + ').</div>'; });
  }

  /* ---------- hafalan ---------- */
  var hz = {n: null, step: 0};
  function renderHafal(n) {
    view.mode = 'hafal'; view.surah = n;
    var body = $('qBody'); body.innerHTML = '<div class="empty">Memuat…</div>';
    surahDetail(n).then(function (d) {
      var ayat = d.ayat || [], done = hafalCount(n);
      var h = '<div class="row"><button class="act" data-open="' + n + '">← Baca</button><div style="text-align:right"><b>Hafalan ' + Q.esc(d.namaLatin || '') + '</b><div class="hint">hafal ' + done + ' dari ' + ayat.length + ' ayat</div></div></div>';
      h += '<div class="meter"><i style="width:' + Math.round(100 * done / Math.max(1, ayat.length)) + '%"></i></div>';
      h += '<div class="hint">Ayat ditutup. Coba ucapkan dulu, lalu ketuk untuk membuka dan nilai dirimu sendiri.</div>';
      if (ayat.length >= 3) h += '<div class="acts"><button class="act pri" data-quiz="' + n + '">Kuis sambung ayat</button></div><div id="qQuiz"></div>';
      h += ayat.map(function (a) {
        var k = n + ':' + a.nomorAyat, ok = S.hafal[k];
        return '<div class="card' + (ok ? ' done' : '') + '" id="hf-' + a.nomorAyat + '">' + Q.head('Ayat ' + a.nomorAyat, 0, ok ? '<span class="mark">hafal</span>' : '') +
          (a.nomorAyat > 1 ? '<div class="hint">Sebelumnya: <span lang="ar" style="font-family:Amiri,serif;font-size:18px">' + Q.esc(String(ayat[a.nomorAyat - 2].teksArab).split(' ').slice(-4).join(' ')) + '</span></div>' : '') +
          '<button class="ar" lang="ar" data-reveal-ayat="1" style="filter:blur(9px);border:0;background:none;width:100%;cursor:pointer" aria-label="Buka ayat ' + a.nomorAyat + '">' + Q.esc(a.teksArab) + '</button>' +
          '<div class="acts"><button class="act" data-hf="0" data-a="' + a.nomorAyat + '">Belum hafal</button><button class="act pri" data-hf="1" data-a="' + a.nomorAyat + '">Sudah hafal</button></div></div>';
      }).join('');
      body.innerHTML = h; window.scrollTo(0, 0);
    }).catch(function (e) { body.innerHTML = '<div class="empty">Gagal memuat (' + Q.esc(e.message) + ').</div>'; });
  }
  function quiz(n) {
    var d = cache[n], ay = d.ayat || [], i = Math.floor(Math.random() * (ay.length - 1));
    var correct = ay[i + 1], pool = ay.filter(function (x, j) { return j !== i + 1 && j !== i; });
    pool.sort(function () { return Math.random() - .5; });
    var opts = [correct].concat(pool.slice(0, 2)).sort(function () { return Math.random() - .5; });
    $('qQuiz').innerHTML = '<div class="card">' + Q.head('Kuis', 0, '<span>Lanjutan ayat ' + (i + 1) + ' adalah…</span>') +
      '<div class="ar" lang="ar">' + Q.esc(ay[i].teksArab) + '</div><div class="opts">' +
      opts.map(function (o) { return '<button class="opt ar" style="font-size:22px;text-align:right" data-qans="' + (o.nomorAyat === correct.nomorAyat ? 1 : 0) + '">' + Q.esc(o.teksArab) + '</button>'; }).join('') +
      '</div><div class="acts"><button class="act" data-quiz="' + n + '">Soal lain</button></div></div>';
  }

  /* ---------- kejadian ---------- */
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#v-quran')) return;
    var b;
    if ((b = e.target.closest('[data-open]'))) { renderRead(+b.dataset.open, b.dataset.ayat ? +b.dataset.ayat : 0); return; }
    if ((b = e.target.closest('[data-back]'))) { view.mode = 'list'; renderList(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-qf]'))) { view.filter = b.dataset.qf; renderList(); return; }
    if ((b = e.target.closest('[data-tog]'))) { S[b.dataset.tog] = !S[b.dataset.tog]; Q.saveState(); var y = window.scrollY; renderRead(view.surah); setTimeout(function () { window.scrollTo(0, y); }, 300); return; }
    if ((b = e.target.closest('[data-tafsir]'))) { showTafsir(view.surah, +b.dataset.tafsir, b.closest('.card').querySelector('.tfs')); return; }
    if ((b = e.target.closest('[data-qcatat]'))) {
      var d = cache[view.surah], x = d && d.ayat[+b.dataset.qcatat - 1];
      Q.openEditor('pikiran', null, null); var ta = $('inText'); ta.value = 'QS ' + (d.namaLatin || view.surah) + ' ' + view.surah + ':' + x.nomorAyat + ' — ' + (x.teksIndonesia || '') + '\n\nRenunganku: ';
      return;
    }
    if ((b = e.target.closest('[data-hafal]'))) { renderHafal(+b.dataset.hafal); return; }
    if ((b = e.target.closest('[data-reveal-ayat]'))) { b.style.filter = 'none'; return; }
    if ((b = e.target.closest('[data-hf]'))) {
      var k = view.surah + ':' + b.dataset.a;
      if (b.dataset.hf === '1') { S.hafal[k] = 1; var dd = Q.day(); dd.hafal = (dd.hafal || 0) + 1; } else delete S.hafal[k];
      Q.saveState(); var card = b.closest('.card'); card.classList.toggle('done', b.dataset.hf === '1');
      var next = $('hf-' + (+b.dataset.a + 1)); if (next && b.dataset.hf === '1') next.scrollIntoView({behavior: 'smooth', block: 'center'});
      return;
    }
    if ((b = e.target.closest('[data-quiz]'))) { quiz(+b.dataset.quiz); return; }
    if ((b = e.target.closest('[data-qans]'))) {
      var box = b.closest('.opts'); if (box.dataset.done) return; box.dataset.done = 1;
      var ok = b.dataset.qans === '1';
      box.querySelectorAll('[data-qans]').forEach(function (o) { o.disabled = true; if (o.dataset.qans === '1') o.classList.add('ok'); else if (o === b) o.classList.add('no'); });
      box.insertAdjacentHTML('afterend', '<div class="expl"><span class="verdict">' + (ok ? 'Benar!' : 'Belum tepat.') + '</span></div>');
      Q.record('hafalan', ok); return;
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'qSearch') { view.q = e.target.value; clearTimeout(view.t); view.t = setTimeout(function () { var p = e.target.selectionStart; renderList(); var s = $('qSearch'); s.focus(); try { s.setSelectionRange(p, p); } catch (x) {} }, 250); }
  });

  Q.onShow.quran = function () { if (view.mode === 'read' && view.surah) return; if (view.mode === 'hafal' && view.surah) return; renderList(); };
  Q.openQuranFilter = function (f) { view.filter = f; view.mode = 'list'; Q.show('quran'); };
  Q.openSurah = function (n, a) { Q.show('quran'); renderRead(n, a); };
  Q.quranStats = function () { return {read: readCount(), total: TOTAL_AYAT, today: Q.day().qAyat || 0, target: S.target, hafal: Object.keys(S.hafal).length}; };
})();
