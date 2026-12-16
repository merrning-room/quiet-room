/* Quiet Room — Sugesti diri: kalimat penguat yang kamu tulis sendiri, per tema. Latihan pribadi, terpisah dari doa. */
(function () {
  var Q = window.QR, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var KEY = 'quietroom.sugesti.v1', S = Q.readJSON(KEY, null);
  var TEMA = [['rezeki', 'Rezeki'], ['keluarga', 'Keluarga'], ['kesehatan', 'Kesehatan'], ['diri', 'Diri sendiri'], ['ibadah', 'Ibadah'], ['pekerjaan', 'Pekerjaan']];
  // Contoh kalimat umum (bukan dalil), boleh dipakai lalu diubah.
  var CONTOH = {
    rezeki: ['Alhamdulillah, rezekiku cukup, halal, dan berkah.', 'Aku bersyukur atas setiap pintu rezeki yang Allah bukakan hari ini.'],
    keluarga: ['Rumahku tempat yang tenang; kami saling menyayangi dan saling memaafkan.', 'Aku hadir sepenuhnya untuk keluargaku hari ini.'],
    kesehatan: ['Aku merawat tubuhku dengan baik dan bersyukur atas sehat yang kumiliki.', 'Aku istirahat cukup, makan dengan baik, dan bergerak setiap hari.'],
    diri: ['Aku boleh pelan, yang penting terus berjalan.', 'Aku tidak harus sempurna untuk menjadi berharga.', 'Aku belajar sedikit demi sedikit, dan itu cukup.'],
    ibadah: ['Shalatku menjadi tempat aku pulang dan menenangkan hati.', 'Aku menjaga dzikir pagi dan petang dengan ringan dan tulus.'],
    pekerjaan: ['Aku bekerja dengan jujur, tenang, dan teliti.', 'Satu tugas selesai dengan baik lebih berharga daripada banyak tugas setengah jalan.']
  };
  if (!S) S = {items: [{id: 'sg1', tema: 'rezeki', text: 'Alhamdulillah, saya sangat bersyukur Allah melipatgandakan rezeki suami saya dari arah yang tak terduga.', created: Date.now(), read: {}}], tema: 'semua'};
  function save() { Q.writeJSON(KEY, S); } save();
  function add(text, tema) { var x = {id: 'sg' + Date.now().toString(36), tema: tema || 'diri', text: text, created: Date.now(), read: {}}; S.items.push(x); save(); return x; }
  Q.addSugesti = add;
  Q.sugestiToday = function () { if (!S.items.length) return null; var d = Math.floor((Date.now() - new Date(2026, 0, 1).getTime()) / 864e5); return S.items[d % S.items.length]; };
  var mode = 'list', ri = 0, newTema = 'diri', editing = null;
  function list() { return S.items.filter(function (x) { return S.tema === 'semua' || x.tema === S.tema; }); }
  function render() {
    var b = $('sgBody'); if (!b) return; var k = Q.todayKey(), h = '';
    if (mode === 'baca') {
      var L = list(); if (!L.length) { mode = 'list'; return render(); } if (ri >= L.length) ri = 0; var x = L[ri], ok = x.read && x.read[k];
      h = '<div class="read"><div class="hint" style="margin:0">' + (ri + 1) + ' dari ' + L.length + ' · ' + esc((TEMA.filter(function (t) { return t[0] === x.tema; })[0] || ['', ''])[1]) + '</div><div class="sgbig"><span class="hl">' + esc(x.text) + '</span></div>' +
        '<button class="act' + (ok ? '' : ' pri') + '" data-sgread="' + x.id + '">' + (ok ? '✓ Sudah kubaca hari ini' : 'Sudah kubaca') + '</button></div>' +
        '<div class="pgn"><button class="act" data-sgprev="1"' + (ri ? '' : ' disabled') + '>‹</button><button class="act" data-sgmode="list">Daftar</button><button class="act" data-sgnext="1">' + (ri === L.length - 1 ? 'Ulang' : '›') + '</button></div>';
      b.innerHTML = h; return;
    }
    var n = S.items.filter(function (x) { return x.read && x.read[k]; }).length;
    h += '<div class="card"><label class="lbl" for="sgText" style="font-family:var(--title);font-size:24px;color:var(--ink);margin:0">' + (editing ? 'Ubah kalimat' : 'Tulis kalimat penguat') + '</label><textarea id="sgText" rows="3" placeholder="Tulis seolah sudah terjadi, mis. Alhamdulillah, aku…">' + (editing ? esc(editing.text) : '') + '</textarea>' +
      '<div class="chips">' + TEMA.map(function (t) { return '<button class="chip' + (newTema === t[0] ? ' on' : '') + '" data-sgtema="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<details><summary class="hint" style="margin:0">Lihat contoh kalimat</summary><div class="chips sg" style="margin-top:6px">' + (CONTOH[newTema] || []).map(function (c) { return '<button class="chip" data-sgex="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div></details>' +
      '<div class="acts"><button class="act pri" data-sgsave="1">' + (editing ? 'Simpan perubahan' : 'Simpan') + '</button>' + (editing ? '<button class="act" data-sgcancel="1">Batal</button><button class="act" data-sgdel="1">Hapus</button>' : '') + '</div>' +
      '<div class="hint" style="margin:0">Sugesti diri adalah latihan pribadi, bukan doa yang memiliki dalil.</div></div>';
    h += '<div class="chips"><button class="chip' + (S.tema === 'semua' ? ' on' : '') + '" data-sgf="semua">Semua (' + S.items.length + ')</button>' + TEMA.filter(function (t) { return S.items.some(function (x) { return x.tema === t[0]; }); }).map(function (t) { return '<button class="chip' + (S.tema === t[0] ? ' on' : '') + '" data-sgf="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
    var L = list();
    h += L.length ? '<div class="acts"><button class="act pri" data-sgmode="baca">Baca satu per satu</button><span class="hint" style="margin:0">' + n + ' dibaca hari ini</span></div>' + L.map(function (x) { return '<button class="sgrow" data-sgedit="' + x.id + '">' + (x.read && x.read[k] ? '✓ ' : '') + esc(x.text) + '</button>'; }).join('') : '<div class="empty">Belum ada kalimat untuk tema ini.</div>';
    b.innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#sgBody')) return; var b, k = Q.todayKey();
    if ((b = e.target.closest('[data-sgtema]'))) { newTema = b.dataset.sgtema; var v = $('sgText').value; render(); $('sgText').value = v; return; }
    if ((b = e.target.closest('[data-sgex]'))) { $('sgText').value = b.dataset.sgex; $('sgText').focus(); return; }
    if (e.target.closest('[data-sgsave]')) { var t = $('sgText').value.trim(); if (!t) { Q.toast('Tulis kalimatnya dulu'); return; } if (editing) { editing.text = t; editing.tema = newTema; editing = null; save(); } else add(t, newTema); Q.toast('Tersimpan'); render(); return; }
    if (e.target.closest('[data-sgcancel]')) { editing = null; render(); return; }
    if (e.target.closest('[data-sgdel]')) { if (!confirm('Hapus kalimat ini?')) return; var id = editing.id; S.items = S.items.filter(function (x) { return x.id !== id; }); editing = null; save(); render(); return; }
    if ((b = e.target.closest('[data-sgedit]'))) { editing = S.items.filter(function (x) { return x.id === b.dataset.sgedit; })[0]; newTema = editing.tema; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-sgf]'))) { S.tema = b.dataset.sgf; save(); render(); return; }
    if ((b = e.target.closest('[data-sgmode]'))) { mode = b.dataset.sgmode; ri = 0; render(); return; }
    if ((b = e.target.closest('[data-sgread]'))) { var x = S.items.filter(function (y) { return y.id === b.dataset.sgread; })[0]; x.read = x.read || {}; if (x.read[k]) delete x.read[k]; else x.read[k] = 1; Object.keys(x.read).forEach(function (d) { if (d < Q.todayKey(new Date(Date.now() - 30 * 864e5))) delete x.read[d]; }); save(); render(); return; }
    if (e.target.closest('[data-sgnext]')) { ri = ri + 1 >= list().length ? 0 : ri + 1; if (Q.paperSound) Q.paperSound(false); render(); return; }
    if (e.target.closest('[data-sgprev]')) { ri = Math.max(0, ri - 1); if (Q.paperSound) Q.paperSound(false); render(); return; }
  });
  Q.onShow.sugesti = function () { mode = 'list'; editing = null; render(); };
})();
