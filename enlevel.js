/* Quiet Room — Level bahasa Inggris: Fondasi, Menengah, TOEFL. Tes penempatan, pelajaran 10 menit, kuis mingguan, kamus ketuk.
   Level TOEFL memakai latihan yang sudah ada (feed English). Data hanya di HP: quietroom.enlevel.v1 */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var D = window.QR_EN || {}, BANK = window.QR_BANK || {};
  var KEY = 'quietroom.enlevel.v1', E = Q.readJSON(KEY, null);
  var LV = {fondasi: 'Fondasi', menengah: 'Menengah', toefl: 'TOEFL'};
  if (!E) {
    var past = Object.keys(st.days || {}).filter(function (k) { return k !== Q.todayKey(); }).length;
    /* Pengguna lama (sudah ada riwayat) langsung TOEFL seperti sebelumnya, tapi ditawari tes sekali. Pengguna baru: tes saat pertama buka. */
    E = {level: past ? 'toefl' : '', offer: past ? 1 : 0, srs: {}, gram: {}, read: {}, quiz: {}, newDay: {}, log: {}};
  }
  function save() { Q.writeJSON(KEY, E); }
  save();
  Q.enLevel = function () { return E.level || 'toefl'; };
  /* Bahasa penjelasan fitur lain (mis. Korea): Indonesia untuk Fondasi, Inggris untuk lainnya */
  Q.explainLang = function () { return E.level === 'fondasi' ? 'id' : 'en'; };
  function words() {
    if (E.level === 'menengah') return (BANK.vocab || []).map(function (v) { return [v.k, v.j, v.i, v.c]; });
    return D.vocab || [];
  }
  function grams() { var l = E.level === 'menengah' ? 'm' : 'f'; return (D.grammar || []).filter(function (g) { return g.lvl === l; }); }
  function reads() { var l = E.level === 'menengah' ? 'm' : 'f'; return (D.reading || []).filter(function (r) { return r.lvl === l; }); }
  function quizBank() { var a = (D.easy || []).slice(); if (E.level === 'menengah') a = a.concat((BANK.structure || []).slice(0, 12)); return a; }
  var IV = [0, 1, 2, 4, 7, 14, 30];
  function dayN() { return Math.floor((Date.now() - new Date(2026, 0, 1).getTime()) / 864e5); }
  function due() { var n = dayN(); return words().filter(function (w) { var s = E.srs[w[0]]; return s && s.due <= n; }); }
  function fresh(max) { var t = Q.todayKey(), used = E.newDay[t] || 0; return words().filter(function (w) { return !E.srs[w[0]]; }).slice(0, Math.max(0, max - used)); }
  function known() { return words().filter(function (w) { var s = E.srs[w[0]]; return s && s.b >= 2; }).length; }
  function learned() { return words().filter(function (w) { return E.srs[w[0]]; }).length; }
  function grade(w, ok) { var s = E.srs[w] || {b: 0, due: 0}; s.b = ok ? Math.min(6, s.b + 1) : Math.max(0, s.b - 2); s.due = dayN() + IV[s.b]; E.srs[w] = s; }
  function sayEn(t, slow) { if (!('speechSynthesis' in window)) { Q.toast('Suara tidak didukung di HP ini'); return; } speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = slow ? 0.6 : 0.9; var v = speechSynthesis.getVoices().filter(function (x) { return /^en(-|_)US/i.test(x.lang); })[0]; if (v) u.voice = v; speechSynthesis.speak(u); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function nextGram() { var G = grams(); for (var i = 0; i < G.length; i++) if (!E.gram[G[i].t]) return i; return -1; }
  function nextRead() { var R = reads(); for (var i = 0; i < R.length; i++) if (!E.read[R[i].t]) return i; return R.length ? dayN() % R.length : -1; }
  function weekKey() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return Q.todayKey(d); }
  function tap(text) { return '<span lang="en" data-tap="1">' + esc(text) + '</span>'; }

  var M = {mode: 'home'};
  function mcq(q, i, lang) { return '<div class="card enq" data-qi="' + i + '"><div class="q"' + (lang ? ' lang="' + lang + '" data-tap="1"' : '') + '>' + esc(q.q) + '</div><div class="opts">' + q.o.map(function (o, j) { return '<button class="opt" data-eno="' + i + ':' + j + '"' + (lang ? ' lang="' + lang + '"' : '') + '>' + esc(o) + '</button>'; }).join('') + '</div><div class="enfb"></div></div>'; }
  function render() {
    var b = $('enBody'); if (!b) return; var h = '';
    if (M.mode === 'place') {
      h += '<div class="card"><b>Tes penempatan</b><div class="hint" style="margin:0">15 soal, sekitar 10 menit. Jawab tanpa melihat kamus. Kalau tidak tahu, pilih saja yang paling mungkin, hasilnya untuk menentukan level awal, bukan nilai.</div></div>';
      h += (D.place || []).map(function (q, i) { return mcq(q, i, /^Arti/.test(q.q) ? '' : 'en'); }).join('');
      h += '<div class="acts"><button class="act pri" data-enplacedone="1">Lihat hasil</button>' + (E.level ? '' : '<button class="act" data-enskip="1">Lewati, pilih sendiri</button>') + '</div><div id="enPlaceRes"></div>';
      b.innerHTML = h; return;
    }
    if (M.mode === 'pick') {
      h += '<div class="card"><b>Pilih level</b><div class="hint" style="margin:0">Bisa diganti kapan saja. Kemajuan tiap level tersimpan.</div><div class="opts">' +
        '<button class="opt" data-enset="fondasi"><b>Fondasi</b> — penjelasan bahasa Indonesia, kata sehari-hari, grammar dasar</button>' +
        '<button class="opt" data-enset="menengah"><b>Menengah</b> — kosakata akademik, grammar TOEFL, bacaan pendek</button>' +
        '<button class="opt" data-enset="toefl"><b>TOEFL</b> — latihan gaya TOEFL ITP penuh, BBC 6 Minute</button></div>' +
        '<div class="acts"><button class="act" data-enmode="place">Ikut tes penempatan</button></div></div>';
      b.innerHTML = h; return;
    }
    if (M.mode === 'vocab') {
      var w = M.list[M.i];
      if (!w) { h += '<div class="card"><b>Kosakata selesai</b><div class="hint" style="margin:0">' + M.list.length + ' kata hari ini. Kata yang sulit akan muncul lagi lebih cepat.</div><div class="acts"><button class="act pri" data-enmode="home">Kembali</button></div></div>'; b.innerHTML = h; return; }
      h += '<div class="hint" style="padding:0 4px">' + (M.i + 1) + ' dari ' + M.list.length + (M.isNew[w[0]] ? ' · kata baru' : ' · ulangan') + ' · <button class="chip" data-enmode="home">Kembali</button></div><div class="card" style="text-align:center"><div style="font-family:var(--title);font-size:40px" lang="en">' + esc(w[0]) + '</div><div class="hint" style="margin:0">' + esc(w[1] || '') + '</div>' +
        '<div class="acts" style="justify-content:center"><button class="act" data-ensay="' + esc(w[0]) + '">Dengar</button><button class="act" data-ensay="' + esc(w[0]) + '" data-slow="1">Pelan</button></div>' +
        (M.show ? '<div style="font-size:22px;margin:6px 0">' + esc(w[2]) + '</div>' + (w[3] ? '<div class="hint" style="margin:0">' + tap(w[3]) + ' <button class="chip" data-ensay="' + esc(w[3]) + '">▶</button></div>' : '') + '<div class="acts" style="justify-content:center"><button class="act" data-envok="0">Belum hafal</button><button class="act pri" data-envok="1">Sudah tahu</button></div>' : '<div class="acts" style="justify-content:center"><button class="act pri" data-envshow="1">Lihat arti</button></div>') + '</div>';
      b.innerHTML = h; return;
    }
    if (M.mode === 'gram') {
      var g = grams()[M.gi]; if (!g) { M.mode = 'home'; return render(); }
      h += '<div class="card"><div class="k hint" style="margin:0">Grammar · bab ' + (M.gi + 1) + ' dari ' + grams().length + '</div><div style="font-family:var(--title);font-size:26px">' + esc(g.t) + '</div><div>' + esc(g.e) + '</div>' + g.x.map(function (x) { return '<div class="hint" style="margin:4px 0 0">• ' + tap(x) + ' <button class="chip" data-ensay="' + esc(x) + '">▶</button></div>'; }).join('') + '</div>';
      h += g.k.map(function (q, i) { return mcq(q, i, 'en'); }).join('');
      h += '<div class="acts"><button class="act pri" data-engdone="' + M.gi + '">Selesai bab ini</button><button class="act" data-enmode="home">Kembali</button></div>';
      b.innerHTML = h; return;
    }
    if (M.mode === 'read') {
      var r = reads()[M.ri]; if (!r) { M.mode = 'home'; return render(); }
      h += '<div class="card"><div class="hint" style="margin:0">Bacaan pendek · ketuk kata untuk melihat artinya</div><div style="font-family:var(--title);font-size:24px" lang="en">' + esc(r.t) + '</div><div class="body" style="font-size:18px;line-height:1.7">' + tap(r.p) + '</div><div class="acts"><button class="act" data-ensay="' + esc(r.p) + '">Dengar</button><button class="act" data-ensay="' + esc(r.p) + '" data-slow="1">Pelan</button></div></div>';
      h += r.s.map(function (q, i) { return mcq(q, i, 'en'); }).join('');
      h += '<div class="acts"><button class="act pri" data-enrdone="' + M.ri + '">Selesai membaca</button><button class="act" data-enmode="home">Kembali</button></div>';
      b.innerHTML = h; return;
    }
    if (M.mode === 'quiz' || M.mode === 'week') {
      h += '<div class="card"><b>' + (M.mode === 'week' ? 'Kuis mingguan' : 'Soal gaya TOEFL versi mudah') + '</b><div class="hint" style="margin:0">' + (M.mode === 'week' ? '10 soal dari yang sudah kamu pelajari. Lulus 80% → QR menawarkan naik level.' : 'Bentuk soalnya sama dengan bagian Structure TOEFL, kalimatnya lebih pendek. Latihan buatan QR.') + '</div></div>';
      h += M.qs.map(function (q, i) { return mcq(q, i, q.id ? '' : 'en'); }).join('');
      h += '<div class="acts"><button class="act pri" data-enqdone="1">Periksa</button><button class="act" data-enmode="home">Kembali</button></div><div id="enQRes"></div>';
      b.innerHTML = h; return;
    }
    /* halaman "sekarang" */
    if (!E.level) { M.mode = 'place'; return render(); }
    var d = due(), f = fresh(5), gi = nextGram(), ri = nextRead(), wk = E.quiz[weekKey()];
    h += '<div class="card"><div class="hint" style="margin:0">Level</div><div style="font-family:var(--title);font-size:28px">' + LV[E.level] + '</div><div class="hint" style="margin:0">' + learned() + '/' + words().length + ' kata · grammar ' + Object.keys(E.gram).filter(function (t) { return grams().some(function (g) { return g.t === t; }); }).length + '/' + grams().length + ' bab</div><div class="acts"><button class="chip" data-enmode="pick">Ganti level</button></div></div>';
    if (E.offer && E.level === 'toefl') h += '<div class="card" style="border-style:dashed"><b>Ada pilihan level baru</b><div class="hint" style="margin:0">Fondasi dan Menengah untuk yang ingin mulai dari dasar. Mau ikut tes penempatan?</div><div class="acts"><button class="act pri" data-enmode="place">Ikut tes</button><button class="act" data-enoffer="0">Tetap TOEFL</button></div></div>';
    h += '<div class="sk"><div class="k">1 · Kosakata</div><div class="t">' + (d.length + f.length ? d.length + ' ulangan + ' + f.length + ' kata baru' : 'Selesai untuk hari ini') + '</div><div class="r"><span class="hint" style="margin:0">dengar suaranya, bisa diperlambat</span>' + (d.length + f.length ? '<button class="go" data-enmode="vocab">Mulai ›</button>' : '') + '</div></div>';
    if (gi >= 0) h += '<div class="sk"><div class="k">2 · Grammar</div><div class="t">' + esc(grams()[gi].t) + '</div><div class="r"><span class="hint" style="margin:0">penjelasan bahasa Indonesia + 3 soal</span><button class="go" data-engram="' + gi + '">Buka ›</button></div></div>';
    else h += '<div class="sk"><div class="k">2 · Grammar</div><div class="t">Semua bab sudah dibaca</div><div class="r"><span class="hint" style="margin:0">ulang kapan saja</span><button class="go" data-engram="0">Ulang ›</button></div></div>';
    if (ri >= 0) h += '<div class="sk"><div class="k">3 · Bacaan pendek</div><div class="t" lang="en">' + esc(reads()[ri].t) + '</div><div class="r"><span class="hint" style="margin:0">ketuk kata untuk artinya</span><button class="go" data-enread="' + ri + '">Baca ›</button></div></div>';
    h += '<div class="sk"><div class="k">4 · Soal versi mudah</div><div class="t">3 soal gaya Structure TOEFL</div><div class="r"><span class="hint" style="margin:0">latihan buatan QR</span><button class="go" data-enmode="quiz">Kerjakan ›</button></div></div>';
    h += '<div class="sk"><div class="k">Kuis mingguan</div><div class="t">' + (wk ? 'Minggu ini: ' + wk + '%' : 'Belum dikerjakan minggu ini') + '</div><div class="r"><span class="hint" style="margin:0">10 soal · lulus 80%</span><button class="go" data-enmode="week">' + (wk ? 'Ulang' : 'Mulai') + ' ›</button></div></div>';
    b.innerHTML = h;
  }
  function startVocab() { var d = due(), f = fresh(5); M.isNew = {}; f.forEach(function (w) { M.isNew[w[0]] = 1; }); M.list = d.slice(0, 15).concat(f); M.i = 0; M.show = false; M.mode = 'vocab'; }
  function weekQs() {
    var L = words().filter(function (w) { return E.srs[w[0]]; }), qs = [];
    shuffle(L).slice(0, 6).forEach(function (w) { var wrong = shuffle(words().filter(function (x) { return x[0] !== w[0]; })).slice(0, 2).map(function (x) { return x[2]; }), o = shuffle([w[2]].concat(wrong)); qs.push({q: 'Arti "' + w[0] + '" adalah…', o: o, a: o.indexOf(w[2]), id: 1}); });
    var G = grams().filter(function (g) { return E.gram[g.t]; }), K = []; G.forEach(function (g) { K = K.concat(g.k); });
    qs = qs.concat(shuffle(K.length ? K : quizBank()).slice(0, 10 - qs.length));
    return shuffle(qs).slice(0, 10);
  }
  function mark(card, j, q) { if (card.dataset.done) return; card.dataset.done = 1; var bs = card.querySelectorAll('[data-eno]'); bs.forEach(function (x, k) { if (k === q.a) x.classList.add('ok'); else if (k === j) x.classList.add('no'); x.disabled = true; }); var fb = card.querySelector('.enfb'); if (fb) fb.innerHTML = '<div class="hint" style="margin:4px 0 0">' + (j === q.a ? '✓ Benar.' : 'Jawaban: ' + esc(q.o[q.a]) + '.') + (q.e ? ' ' + esc(q.e) : '') + '</div>'; card.dataset.ok = j === q.a ? 1 : 0; }
  function curQs() { if (M.mode === 'place') return D.place || []; if (M.mode === 'gram') return grams()[M.gi].k; if (M.mode === 'read') return reads()[M.ri].s; return M.qs || []; }
  function score() { var c = document.querySelectorAll('#enBody .enq'), n = 0, ok = 0; c.forEach(function (x) { if (x.dataset.done) n++; if (x.dataset.ok === '1') ok++; }); return {n: n, ok: ok, all: c.length}; }
  function logDay(n) { var d = Q.day(); d.enl = (d.enl || 0) + n; Q.saveState(); }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#enBody')) return; var b;
    if ((b = e.target.closest('[data-eno]'))) { var p = b.dataset.eno.split(':'), card = b.closest('.enq'), q = curQs()[+p[0]]; if (q) { mark(card, +p[1], q); if (M.mode !== 'place') logDay(1); } return; }
    if ((b = e.target.closest('[data-ensay]'))) { sayEn(b.dataset.ensay, !!b.dataset.slow); return; }
    if ((b = e.target.closest('[data-enmode]'))) { var m = b.dataset.enmode; if (m === 'vocab') startVocab(); else if (m === 'quiz') { M.qs = shuffle(quizBank()).slice(0, 3); M.mode = 'quiz'; } else if (m === 'week') { M.qs = weekQs(); M.mode = 'week'; } else M.mode = m; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-enset]'))) { E.level = b.dataset.enset; E.offer = 0; save(); Q.toast('Level: ' + LV[E.level]); if (E.level === 'toefl') { Q.setFeedFilter('english'); Q.show('feed'); return; } M.mode = 'home'; render(); return; }
    if ((b = e.target.closest('[data-enoffer]'))) { E.offer = 0; save(); render(); return; }
    if (e.target.closest('[data-enskip]')) { M.mode = 'pick'; render(); return; }
    if (e.target.closest('[data-enplacedone]')) {
      var s = score(); if (s.n < s.all) { if (!confirm('Masih ada ' + (s.all - s.n) + ' soal belum dijawab. Lihat hasil sekarang?')) return; }
      var lv = s.ok <= 6 ? 'fondasi' : s.ok <= 11 ? 'menengah' : 'toefl';
      $('enPlaceRes').innerHTML = '<div class="card"><b>Benar ' + s.ok + ' dari ' + s.all + '</b><div>Level yang disarankan: <b>' + LV[lv] + '</b></div><div class="hint" style="margin:0">Ini perkiraan kasar dari 15 soal latihan buatan QR, bukan skor TOEFL.</div><div class="acts"><button class="act pri" data-enset="' + lv + '">Pakai ' + LV[lv] + '</button><button class="act" data-enmode="pick">Pilih sendiri</button></div></div>';
      $('enPlaceRes').scrollIntoView({block: 'center'}); return;
    }
    if (e.target.closest('[data-envshow]')) { M.show = true; render(); return; }
    if ((b = e.target.closest('[data-envok]'))) { var w = M.list[M.i]; grade(w[0], b.dataset.envok === '1'); if (M.isNew[w[0]]) { var t = Q.todayKey(); E.newDay[t] = (E.newDay[t] || 0) + 1; } save(); logDay(1); M.i++; M.show = false; if (Q.paperSound) try { Q.paperSound(false); } catch (x) {} render(); return; }
    if ((b = e.target.closest('[data-engram]'))) { M.gi = +b.dataset.engram; M.mode = 'gram'; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-engdone]'))) { E.gram[grams()[+b.dataset.engdone].t] = Date.now(); save(); M.mode = 'home'; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-enread]'))) { M.ri = +b.dataset.enread; M.mode = 'read'; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-enrdone]'))) { E.read[reads()[+b.dataset.enrdone].t] = Date.now(); save(); M.mode = 'home'; render(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-enqdone]')) {
      var r = score(), pct = r.all ? Math.round(r.ok / r.all * 100) : 0, h = '<div class="card"><b>Benar ' + r.ok + ' dari ' + r.all + ' (' + pct + '%)</b>';
      if (M.mode === 'week') { E.quiz[weekKey()] = pct; save(); var nx = E.level === 'fondasi' ? 'menengah' : E.level === 'menengah' ? 'toefl' : ''; if (pct >= 80 && nx) h += '<div>Bagus! Mau naik ke level <b>' + LV[nx] + '</b>? Kamu tetap bisa kembali.</div><div class="acts"><button class="act pri" data-enset="' + nx + '">Naik ke ' + LV[nx] + '</button></div>'; else if (pct < 80) h += '<div class="hint" style="margin:0">Belum 80%. Tidak apa-apa, ulangi kosakata dan bab yang terasa sulit.</div>'; }
      $('enQRes').innerHTML = h + '</div>'; return;
    }
  });
  /* ---------- kamus ketuk: berlaku di teks berbahasa Inggris pada pelajaran ini dan di feed ---------- */
  var DICT = null;
  function dict() { if (DICT) return DICT; DICT = {}; Object.keys(D.gloss || {}).forEach(function (k) { DICT[k] = D.gloss[k]; }); (BANK.vocab || []).forEach(function (v) { DICT[String(v.k).toLowerCase()] = v.i; }); (D.vocab || []).forEach(function (v) { DICT[v[0].toLowerCase()] = v[2]; }); return DICT; }
  function look(w) { var d = dict(), x = w.toLowerCase().replace(/[’']s$/, ''); if (d[x]) return [x, d[x]]; var tries = [x.replace(/ies$/, 'y'), x.replace(/es$/, ''), x.replace(/s$/, ''), x.replace(/ed$/, ''), x.replace(/d$/, ''), x.replace(/ing$/, ''), x.replace(/ing$/, 'e'), x.replace(/ied$/, 'y'), x.replace(/(.)\1ed$/, '$1'), x.replace(/(.)\1ing$/, '$1'), x.replace(/er$/, ''), x.replace(/est$/, ''), x.replace(/ly$/, '')]; for (var i = 0; i < tries.length; i++) if (tries[i] !== x && d[tries[i]]) return [tries[i], d[tries[i]]]; return [x, '']; }
  function wordAt(e) {
    var r = null, node, off;
    if (document.caretRangeFromPoint) { r = document.caretRangeFromPoint(e.clientX, e.clientY); if (!r) return ''; node = r.startContainer; off = r.startOffset; }
    else if (document.caretPositionFromPoint) { var p = document.caretPositionFromPoint(e.clientX, e.clientY); if (!p) return ''; node = p.offsetNode; off = p.offset; }
    if (!node || node.nodeType !== 3) return ''; var t = node.textContent, a = off, z = off;
    while (a > 0 && /[A-Za-z'’-]/.test(t[a - 1])) a--; while (z < t.length && /[A-Za-z'’-]/.test(t[z])) z++;
    return t.slice(a, z).replace(/^[-'’]+|[-'’]+$/g, '');
  }
  function bubble(e, w, m) {
    var x = $('enTip'); if (!x) { x = document.createElement('div'); x.id = 'enTip'; x.className = 'entip'; x.setAttribute('role', 'status'); document.body.appendChild(x); }
    x.innerHTML = '<b lang="en">' + esc(w) + '</b> · ' + (m ? esc(m) : '<span class="hint" style="margin:0">belum ada di kamus QR</span>') + ' <button class="chip" data-tipsay="' + esc(w) + '">▶</button>';
    x.style.left = Math.max(8, Math.min(window.innerWidth - 268, e.clientX - 120)) + 'px'; x.style.top = Math.max(8, e.clientY - 64) + 'px'; x.classList.add('show');
    clearTimeout(bubble.t); bubble.t = setTimeout(function () { x.classList.remove('show'); }, 4000);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tipsay]'); if (b) { sayEn(b.dataset.tipsay, true); return; }
    var tp = $('enTip'); if (tp) tp.classList.remove('show');
    if (e.target.closest('button,a,input,textarea,select,label')) return;
    var host = e.target.closest('[data-tap], #v-feed [lang="en"]'); if (!host) return;
    var w = wordAt(e); if (!w || w.length < 1 || !/[A-Za-z]/.test(w)) return;
    var r = look(w); bubble(e, r[1] ? r[0] : w, r[1]);
  });
  /* ---------- pintu masuk ---------- */
  Q.openEnglish = function () { if (!E.level) { M.mode = 'place'; Q.show('enl'); return; } if (E.level === 'toefl' && !E.offer) { Q.setFeedFilter('english'); Q.show('feed'); return; } M.mode = 'home'; Q.show('enl'); };
  Q.enSummary = function () { if (!E.level) return ['Latihan English', 'tes penempatan dulu, 10 menit']; if (E.level === 'toefl') return null; var d = due().length, f = fresh(5).length; return ['English ' + LV[E.level], d + f ? d + ' ulangan + ' + f + ' kata baru' : 'kosakata hari ini selesai']; };
  Q.jedaVocab = function () { return E.level === 'fondasi' ? (D.vocab || []).map(function (v) { return {k: v[0], j: v[1], i: v[2], c: v[3]}; }) : null; };
  Q.onShow.enl = function () { render(); };
  var prevAfter = Q.afterCover;
  Q.afterCover = function () { if (prevAfter) try { prevAfter(); } catch (x) {} if (!E.level && !E.firstShown) { E.firstShown = 1; save(); M.mode = 'place'; Q.show('enl'); } };
})();
