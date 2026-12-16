/* Quiet Room — Tahap 1: brain dump "Lagi mikir apa sih?" + timbang ulang pikiran (latihan mandiri ala CBT, bukan terapi). */
(function () {
  'use strict';
  var Q = window.QR, $ = function (id) { return document.getElementById(id); }, esc = Q.esc;
  var KEY = 'quietroom.pikiran.v1';
  var P = Q.readJSON(KEY, {items: []}); if (!Array.isArray(P.items)) P.items = [];
  function save() { return Q.writeJSON(KEY, P); }
  var BINS = [['baru', 'Belum dipilah'], ['kerjakan', 'Kerjakan'], ['pelajari', 'Pelajari'], ['simpan', 'Simpan'], ['lepaskan', 'Lepaskan'], ['timbang', 'Timbang ulang']];
  var MOODS = [['ringan', 'Ringan'], ['biasa', 'Biasa'], ['berat', 'Berat']];
  var bin = 'baru', mood = '', editing = null;

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function add(text, m) { var it = {id: uid(), text: text, mood: m || '', bin: 'baru', created: Date.now()}; P.items.push(it); save(); var d = Q.day(); d.pikiran = (d.pikiran || 0) + 1; Q.saveState(); return it; }
  Q.addThought = add;
  function count(b) { return P.items.filter(function (x) { return b === 'timbang' ? !!x.cbt : x.bin === b; }).length; }
  Q.paintPikiranCount = function () { var n = count('baru'); document.querySelectorAll('[data-pcount]').forEach(function (el) { el.textContent = n ? n + ' belum dipilah' : ''; el.style.display = n ? '' : 'none'; }); };
  Q.pikiranItems = function () { return P.items; };
  Q.updateThought = function (id, t) { var x = P.items.filter(function (y) { return y.id === id; })[0]; if (x && t) { x.text = t; save(); } };
  var openCard = {};

  function moodTag(m) { return m ? '<span class="tag' + (m === 'berat' ? '' : ' dash') + '">' + (MOODS.filter(function (x) { return x[0] === m; })[0] || ['', ''])[1] + '</span>' : ''; }
  function render() {
    var h = '<div class="card"><label class="lbl" for="pText" style="font-family:var(--title);font-size:30px;color:var(--ink);margin:0">Lagi mikir apa sih?</label>' +
      '<textarea id="pText" rows="4" placeholder="Tulis saja apa adanya."></textarea>' +
      '<div class="row" style="align-items:flex-start"><div><div class="hint" style="margin:0 0 6px">Rasanya (boleh dilewati)</div><div class="chips">' + MOODS.map(function (m) { return '<button class="chip' + (mood === m[0] ? ' on' : '') + '" data-pmood="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div></div></div>' +
      '<div class="acts"><button class="act pri" id="pSave">Simpan</button></div></div>';
    h += '<div class="chips">' + BINS.map(function (b) { var n = count(b[0]); return '<button class="chip' + (bin === b[0] ? ' on' : '') + '" data-bin="' + b[0] + '">' + b[1] + (n ? ' (' + n + ')' : '') + '</button>'; }).join('') + '</div>';
    var list = P.items.filter(function (x) { return bin === 'timbang' ? !!x.cbt : x.bin === bin; }).sort(function (a, b) { return b.created - a.created; });
    if (!list.length) h += '<div class="empty">' + ({baru: 'Belum ada yang perlu dipilah. Kepala lagi lega?', kerjakan: 'Pikiran yang perlu dikerjakan akan muncul di sini, dan bisa langsung dijadikan tugas.', pelajari: 'Hal yang ingin kamu pelajari lebih lanjut.', simpan: 'Pikiran yang ingin disimpan untuk nanti.', lepaskan: 'Pikiran yang sudah kamu lepaskan. Tetap tercatat, tapi tidak perlu dipikirkan lagi.', timbang: 'Belum ada catatan timbang ulang.'}[bin]) + '</div>';
    h += list.map(card).join('');
    if (bin === 'baru' && list.length) h += '<div class="hint">Pilah tiap pikiran: <b>Kerjakan</b> kalau perlu tindakan, <b>Pelajari</b> kalau ingin tahu lebih, <b>Simpan</b> untuk nanti, <b>Lepaskan</b> kalau tidak perlu dipikirkan lagi.</div>';
    $('pikBody').innerHTML = h;
    Q.paintPikiranCount();
  }
  function card(x) {
    var c = '<div class="card' + (x.bin === 'lepaskan' ? ' done' : '') + '" data-pid="' + x.id + '">' + Q.head(x.bin === 'baru' ? 'Pikiran' : (BINS.filter(function (b) { return b[0] === x.bin; })[0] || ['', ''])[1], x.bin !== 'baru', '<span>' + Q.when(x.created) + '</span>' + moodTag(x.mood)) +
      '<div class="body">' + esc(x.text) + '</div>';
    if (x.cbt) c += '<details class="arti"><summary>Catatan timbang ulang' + (x.cbt.i1 != null && x.cbt.i2 != null ? ' · intensitas ' + x.cbt.i1 + ' → ' + x.cbt.i2 : '') + '</summary>' + cbtSummary(x.cbt) + (x.cbt.seimbang && Q.addSugesti ? '<div class="acts"><button class="act" data-tosug="1">' + (x.sugId ? '✓ Sudah jadi sugesti diri' : 'Simpan sebagai sugesti diri') + '</button></div>' : '') + '</details>';
    c += '<div class="acts">' + (x.bin === 'baru' ?
      '<button class="act pri" data-mv="kerjakan">Kerjakan</button><button class="act" data-mv="pelajari">Pelajari</button><button class="act" data-mv="simpan">Simpan</button><button class="act" data-mv="lepaskan">Lepaskan</button>' :
      '<button class="act" data-mv="baru">Pilah ulang</button>' + (x.bin === 'kerjakan' ? (x.taskId ? '<span class="hint" style="margin:0">✓ sudah jadi tugas</span>' : '<button class="act pri" data-totask="1">Jadikan tugas</button>') : '')) + '</div>';
    var mp = Q.mapsForThought ? Q.mapsForThought(x.id) : [];
    if (mp.length) c += '<div class="meta"><span>ada di peta:</span> ' + mp.map(function (n) { return '<button class="tag dash" data-go="peta" style="background:none;font-size:13px">' + esc(n) + '</button>'; }).join(' ') + '</div>';
    c += '<button class="more" data-pmore="1">' + (openCard[x.id] ? 'Tutup pilihan ▴' : 'Pilihan lain ▾') + '</button>';
    if (openCard[x.id]) c += '<div class="acts"><button class="act' + (x.mood === 'berat' && !x.cbt ? ' pri' : '') + '" data-cbt="1">' + (x.cbt ? 'Ubah timbang ulang' : 'Timbang ulang pikiran ini') + '</button><button class="act" data-ai="gemini">Bahas di Gemini</button><button class="act" data-ai="claude">Bahas di Claude</button><button class="act" data-pdel="1">Hapus</button></div>';
    return c + '</div>';
  }
  var F = [['situasi', 'Situasinya', 'Apa yang terjadi? Di mana, kapan, dengan siapa?'], ['otomatis', 'Pikiran yang langsung muncul', 'Apa yang terlintas di kepala saat itu?'], ['perasaan', 'Perasaanku', 'Misalnya cemas, kesal, sedih, malu.'],
    ['dukung', 'Bukti yang mendukung pikiran itu', 'Fakta apa yang membuat pikiran itu terasa benar?'], ['tolak', 'Bukti yang tidak mendukung', 'Fakta apa yang tidak cocok dengan pikiran itu? Apa kata orang yang menyayangimu?'],
    ['seimbang', 'Pikiran yang lebih seimbang', 'Kalau semua bukti ditimbang, cara pandang apa yang lebih adil?']];
  function cbtSummary(c) {
    return F.map(function (f) { return c[f[0]] ? '<p><b>' + f[1] + ':</b> ' + esc(c[f[0]]) + '</p>' : ''; }).join('') + (c.i1 != null ? '<p><b>Intensitas perasaan:</b> ' + c.i1 + ' → ' + (c.i2 != null ? c.i2 : '?') + ' (0–100)</p>' : '');
  }
  function openCbt(x) {
    editing = x; var c = x.cbt || {otomatis: x.text, i1: 60, i2: null};
    var h = '<div class="note">Latihan mandiri yang meminjam teknik catatan pikiran dari CBT; ini bukan terapi. Kalau pikiran berat terus berulang atau mengganggu tidur dan pekerjaan, bicarakan dengan psikolog.</div>';
    h += F.map(function (f, i) {
      var extra = f[0] === 'perasaan' ? '<label class="lbl" for="cbtI1" style="margin-top:8px">Seberapa kuat? <b id="cbtI1v">' + (c.i1 != null ? c.i1 : 60) + '</b>/100</label><input type="range" id="cbtI1" min="0" max="100" step="5" value="' + (c.i1 != null ? c.i1 : 60) + '">' : '';
      return '<div><label class="lbl" for="cbt_' + f[0] + '"><b>' + (i + 1) + '. ' + f[1] + '</b><br>' + f[2] + '</label><textarea id="cbt_' + f[0] + '" rows="' + (f[0] === 'perasaan' ? 1 : 3) + '">' + esc(c[f[0]] || '') + '</textarea>' + extra + '</div>';
    }).join('');
    h += '<div><label class="lbl" for="cbtI2"><b>7. Setelah ditimbang ulang, seberapa kuat perasaan itu sekarang?</b> <b id="cbtI2v">' + (c.i2 != null ? c.i2 : '–') + '</b>/100</label><input type="range" id="cbtI2" min="0" max="100" step="5" value="' + (c.i2 != null ? c.i2 : (c.i1 != null ? c.i1 : 60)) + '"></div>';
    $('cbtBody').innerHTML = h; $('cbtSheet').classList.add('open'); document.body.style.overflow = 'hidden';
  }
  function closeCbt() { $('cbtSheet').classList.remove('open'); document.body.style.overflow = ''; editing = null; }
  function saveCbt() {
    if (!editing) return; var c = {};
    F.forEach(function (f) { c[f[0]] = $('cbt_' + f[0]).value.trim(); });
    c.i1 = +$('cbtI1').value; c.i2 = $('cbtI2v').textContent === '–' ? null : +$('cbtI2').value; c.t = Date.now();
    var first = !editing.cbt; editing.cbt = c; save();
    if (first) { var d = Q.day(); d.cbt = (d.cbt || 0) + 1; Q.saveState(); }
    closeCbt(); render(); Q.toast('Catatan timbang ulang tersimpan');
  }
  function aiPrompt(x) {
    var s = 'Saya sedang berlatih menata pikiran (latihan mandiri ala catatan pikiran CBT, bukan terapi). Tolong bantu saya dengan pertanyaan-pertanyaan lembut untuk melihat pikiran ini dari sudut lain. Jangan mendiagnosis dan jangan menghakimi; kalau ada tanda saya butuh bantuan profesional, sarankan dengan baik.\n\nPikiran saya:\n' + x.text;
    if (x.mood) s += '\n\nRasanya: ' + x.mood;
    if (x.cbt) s += '\n\nCatatan saya:\n' + F.map(function (f) { return x.cbt[f[0]] ? '- ' + f[1] + ': ' + x.cbt[f[0]] : ''; }).filter(Boolean).join('\n');
    return s;
  }
  function copyOpen(text, url) {
    var go = function () { window.open(url, '_blank', 'noopener'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { Q.toast('Disalin. Tempel di kolom chat.'); setTimeout(go, 600); }, function () { Q.toast('Gagal menyalin'); go(); });
    else go();
  }

  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-pmood]'))) { mood = mood === b.dataset.pmood ? '' : b.dataset.pmood; var v = $('pText').value; render(); $('pText').value = v; return; }
    if (e.target.id === 'pSave') {
      var t = $('pText').value.trim(); if (!t) { Q.toast('Tulis dulu, sependek apa pun'); return; }
      var it = add(t, mood); mood = ''; bin = 'baru'; render();
      if (it.mood === 'berat') Q.toast('Tersimpan. Kalau terasa berat, coba "Timbang ulang pikiran ini".'); else Q.toast('Tersimpan');
      return;
    }
    if ((b = e.target.closest('[data-bin]'))) { bin = b.dataset.bin; var v2 = $('pText').value; render(); $('pText').value = v2; return; }
    var c = e.target.closest('[data-pid]'); if (!c) { if (e.target.id === 'cbtClose') closeCbt(); if (e.target.id === 'cbtSave') saveCbt(); return; }
    var x = P.items.filter(function (y) { return y.id === c.dataset.pid; })[0]; if (!x) return;
    if ((b = e.target.closest('[data-mv]'))) { x.bin = b.dataset.mv; x.sortedAt = Date.now(); save(); render(); Q.toast(b.dataset.mv === 'baru' ? 'Dikembalikan ke Belum dipilah' : 'Dipindah ke ' + b.textContent); return; }
    if (e.target.closest('[data-totask]')) { if (!Q.addTask) return; var tk = Q.addTask(x.text.slice(0, 200), 'pribadi', ''); x.taskId = tk.id; save(); render(); Q.toast('Ditambahkan ke Tugas (label Pribadi, bisa diubah di sana)'); return; }
    if (e.target.closest('[data-cbt]')) { openCbt(x); return; }
    if ((b = e.target.closest('[data-ai]'))) { copyOpen(aiPrompt(x), b.dataset.ai === 'claude' ? 'https://claude.ai/new' : 'https://gemini.google.com/app'); return; }
    if (e.target.closest('[data-tosug]')) { if (x.sugId) { Q.toast('Sudah tersimpan di Sugesti diri'); return; } var sg = Q.addSugesti(x.cbt.seimbang, 'diri'); x.sugId = sg.id; save(); render(); Q.toast('Disimpan di Sugesti diri'); return; }
    if (e.target.closest('[data-pmore]')) { openCard[x.id] = !openCard[x.id]; render(); return; }
    if (e.target.closest('[data-pdel]')) { var inMaps = Q.mapsForThought ? Q.mapsForThought(x.id) : []; if (!confirm('Hapus pikiran ini? Tidak bisa dibatalkan.' + (inMaps.length ? '\n\nPikiran ini juga ada di peta: ' + inMaps.join(', ') + '. Simpulnya di peta ikut terhapus.' : ''))) return; P.items = P.items.filter(function (y) { return y.id !== x.id; }); if (Q.removeThoughtNodes) Q.removeThoughtNodes(x.id); save(); render(); return; }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'cbtI1') $('cbtI1v').textContent = e.target.value;
    if (e.target.id === 'cbtI2') $('cbtI2v').textContent = e.target.value;
  });

  Q.onShow.pikiran = render;
})();
