/* Quiet Room — Syukur hari ini: 1–3 hal kecil yang disyukuri. Tanpa skor. Data hanya di HP (quietroom.syukur.v1). */
(function () {
  var Q = window.QR, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var KEY = 'quietroom.syukur.v1', S = Q.readJSON(KEY, null) || {items: []};
  var TEMA = [['keluarga', 'Keluarga'], ['kesehatan', 'Kesehatan'], ['rezeki', 'Rezeki'], ['ibadah', 'Ibadah'], ['pekerjaan', 'Pekerjaan'], ['kecil', 'Hal kecil']];
  function save() { Q.writeJSON(KEY, S); }
  function today() { return Q.todayKey(); }
  function of(k) { return S.items.filter(function (x) { return x.d === k; }); }
  function temaName(t) { var x = TEMA.filter(function (y) { return y[0] === t; })[0]; return x ? x[1] : ''; }
  function daysFilled() { var o = {}; S.items.forEach(function (x) { o[x.d] = 1; }); return Object.keys(o).length; }
  Q.syukurDays = daysFilled;
  Q.syukurToday = function () { return of(today()); };
  Q.syukurRandom = function (notToday) { var L = S.items.filter(function (x) { return !notToday || x.d !== today(); }); return L.length ? L[Math.floor(Math.random() * L.length)] : null; };
  Q.syukurWeek = function (s, e) { var a = Q.todayKey(new Date(s)), b = Q.todayKey(new Date(e)), L = S.items.filter(function (x) { return x.d >= a && x.d <= b; }), o = {}; L.forEach(function (x) { o[x.d] = 1; }); return {days: Object.keys(o).length, n: L.length, pick: L.length ? L[L.length - 1] : null}; };
  /* Baris kecil di halaman Hari ini */
  Q.syukurLineHTML = function () {
    if (Q.st.ui && Q.st.ui.hide && Q.st.ui.hide.syukur) return '';
    var n = of(today()).length;
    return '<button class="sgline" data-go="syukur"><span>' + (n ? '✓ ' + n + ' hal kusyukuri hari ini' : 'Apa yang kamu syukuri hari ini?') + '</span></button>';
  };
  /* Pengingat malam (setelah Isya) di pop-up shalat */
  Q.syukurPopupHTML = function () {
    if ((Q.st.ui && Q.st.ui.hide && Q.st.ui.hide.syukur) || of(today()).length) return '';
    var T = Q.prayerToday && Q.prayerToday(), t = T && T.times && T.times.isya; if (!t) return '';
    var p = t.split(':'), d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    if (m < (+p[0]) * 60 + (+p[1] || 0)) return '';
    if (S.dis === today()) return '';
    return '<div class="azun"><span class="hint" style="margin:0">Belum mengisi syukur hari ini.</span> <button class="chip" data-go="syukur" data-azsyk="1">Isi sekarang</button><button class="chip" data-sykdis="1">Nanti saja</button></div>';
  };
  var tema = '';
  function render() {
    var b = $('sykBody'); if (!b) return; var k = today(), L = of(k), h = '';
    h += '<div class="card"><label class="lbl" for="sykText" style="font-family:var(--title);font-size:24px;color:var(--ink);margin:0">Apa yang kamu syukuri hari ini?</label>';
    if (L.length < 3) h += '<textarea id="sykText" rows="2" maxlength="300" placeholder="Satu kalimat pendek saja, mis. teh hangat pagi ini"></textarea><div class="chips">' + TEMA.map(function (t) { return '<button class="chip' + (tema === t[0] ? ' on' : '') + '" data-sykt="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="acts"><button class="act pri" data-syksave="1">Simpan</button><span class="hint" style="margin:0">' + (L.length ? (3 - L.length) + ' lagi boleh, tidak wajib' : 'tanda tema boleh dikosongkan') + '</span></div>';
    else h += '<div class="hint" style="margin:0">Tiga hal sudah tercatat hari ini. Alhamdulillah.</div>';
    h += L.map(function (x) { return '<div class="sgrow" style="cursor:default">' + esc(x.t) + (x.tema ? ' <span class="hint" style="margin:0">· ' + esc(temaName(x.tema)) + '</span>' : '') + '<span class="acts" style="margin:4px 0 0"><button class="chip" data-syksug="' + x.id + '">Jadikan sugesti</button><button class="chip" data-sykdel="' + x.id + '">Hapus</button></span></div>'; }).join('');
    h += '</div>';
    var old = S.items.filter(function (x) { return x.d !== k; }).slice().sort(function (a, c) { return a.d < c.d ? 1 : a.d > c.d ? -1 : 0; });
    var jar = Q.syukurRandom(true);
    if (jar) h += '<div class="card" style="border-style:dashed"><div class="hint" style="margin:0">Dari toples syukur · ' + esc(Q.longDate ? Q.longDate(new Date(jar.d + 'T12:00')) : jar.d) + '</div><div class="sgbig" style="font-size:22px"><span class="hl">' + esc(jar.t) + '</span></div><button class="act" data-sykjar="1">Ambil lagi</button></div>';
    h += '<div class="section" style="padding:8px 4px 4px">Riwayat</div>';
    if (!old.length) h += '<div class="empty">Isianmu dari hari-hari sebelumnya akan tampil di sini.</div>';
    var lastD = '';
    old.slice(0, 200).forEach(function (x) { if (x.d !== lastD) { h += '<div class="hint" style="padding:8px 4px 0;margin:0">' + esc(Q.longDate ? Q.longDate(new Date(x.d + 'T12:00')) : x.d) + '</div>'; lastD = x.d; } h += '<div class="sgrow" style="cursor:default">' + esc(x.t) + (x.tema ? ' <span class="hint" style="margin:0">· ' + esc(temaName(x.tema)) + '</span>' : '') + '</div>'; });
    if (old.length > 200) h += '<div class="hint">Menampilkan 200 isian terbaru dari ' + old.length + '.</div>';
    h += '<div class="hint" style="padding:8px 4px">Tersimpan hanya di HP ini (ikut cadangan Google Drive jika kamu memakainya).</div>';
    b.innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    var b;
    if (e.target.closest('[data-sykdis]')) { S.dis = today(); save(); var az = $('azan'); if (az) { var r = e.target.closest('.azun'); if (r) r.remove(); if (!az.textContent.trim()) az.classList.remove('show'); } return; }
    if (e.target.closest('[data-azsyk]')) { var a2 = $('azan'); if (a2) a2.classList.remove('show'); return; }
    if (!e.target.closest('#sykBody')) return;
    if ((b = e.target.closest('[data-sykt]'))) { var v = $('sykText').value; tema = tema === b.dataset.sykt ? '' : b.dataset.sykt; render(); if ($('sykText')) $('sykText').value = v; return; }
    if (e.target.closest('[data-syksave]')) {
      var t = ($('sykText').value || '').trim(); if (!t) { Q.toast('Tulis satu hal dulu'); return; }
      if (of(today()).length >= 3) return;
      var before = daysFilled();
      S.items.push({id: 'sy' + Date.now().toString(36), d: today(), t: t.slice(0, 300), tema: tema, at: Date.now()}); tema = ''; save();
      if (daysFilled() > before && Q.kamarReward) Q.kamarReward('syukur', daysFilled());
      Q.toast('Tersimpan. Alhamdulillah'); render(); return;
    }
    if ((b = e.target.closest('[data-sykdel]'))) { if (!confirm('Hapus isian ini?')) return; S.items = S.items.filter(function (x) { return x.id !== b.dataset.sykdel; }); save(); render(); return; }
    if ((b = e.target.closest('[data-syksug]'))) { var x = S.items.filter(function (y) { return y.id === b.dataset.syksug; })[0]; if (x && Q.addSugesti) { Q.addSugesti('Alhamdulillah, ' + x.t.replace(/^alhamdulillah,?\s*/i, ''), 'diri'); Q.toast('Ditambahkan ke Sugesti diri'); } return; }
    if (e.target.closest('[data-sykjar]')) { render(); return; }
  });
  Q.onShow.syukur = function () { tema = ''; render(); };
})();
