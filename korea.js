/* Quiet Room — Belajar bahasa Korea (TOPIK). Tiga mode: Harian (10 menit), Mini-simulasi (20 soal, 20 menit), Simulasi penuh (70 soal, 100 menit).
   Suara memakai text-to-speech bawaan HP (bahasa Korea). Data hanya di HP: quietroom.korea.v1. Soal = latihan buatan QR, bukan soal resmi. */
(function () {
  var Q = window.QR, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var K = window.QR_KO || {vocab: {}, grammar: [], daily: []}, SIM = window.QR_KO_SIM || [], PTS = window.QR_KO_PTS || {};
  var KEY = 'quietroom.korea.v1', S = Q.readJSON(KEY, null) || {srs: {}, newDay: {}, gram: {}, flag: {}, hist: [], exam: '', run: null};
  function save() { Q.writeJSON(KEY, S); }
  function L() { return Q.explainLang ? Q.explainLang() : 'en'; }
  function T(en, id) { return L() === 'id' ? id : en; }
  var WORDS = []; Object.keys(K.vocab).forEach(function (t) { K.vocab[t].forEach(function (w) { WORDS.push({ko: w[0], en: w[1], id: w[2], t: t}); }); });
  var IV = [0, 1, 2, 4, 7, 14, 30];
  function dayN() { return Math.floor((Date.now() - new Date(2026, 0, 1).getTime()) / 864e5); }
  function due() { var n = dayN(); return WORDS.filter(function (w) { var s = S.srs[w.ko]; return s && s.due <= n; }); }
  function fresh() { var used = S.newDay[Q.todayKey()] || 0; return WORDS.filter(function (w) { return !S.srs[w.ko]; }).slice(0, Math.max(0, 5 - used)); }
  function grade(ko, ok) { var s = S.srs[ko] || {b: 0, due: 0}; s.b = ok ? Math.min(6, s.b + 1) : Math.max(0, s.b - 2); s.due = dayN() + IV[s.b]; S.srs[ko] = s; }
  function shuffle(a, seed) { a = a.slice(); var r = seed == null ? Math.random : (function (x) { return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; })(seed * 7919 + 13); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* petunjuk soal (bahasa Korea seperti ujian) + terjemahan */
  var INS = [[1, 4, '다음을 듣고 물음에 맞는 대답을 고르십시오.', 'Listen and choose the right answer to the question.', 'Dengarkan, lalu pilih jawaban yang tepat.'],
    [5, 6, '다음을 듣고 이어지는 말을 고르십시오.', 'Listen and choose what comes next.', 'Dengarkan, lalu pilih kalimat lanjutannya.'],
    [7, 10, '여기는 어디입니까? 알맞은 것을 고르십시오.', 'Where is this? Choose the right place.', 'Di mana ini? Pilih tempat yang tepat.'],
    [11, 14, '무엇에 대해 말하고 있습니까? 알맞은 것을 고르십시오.', 'What are they talking about?', 'Mereka membicarakan apa?'],
    [15, 16, '다음 대화를 듣고 알맞은 그림을 고르십시오.', 'Listen and choose the matching picture (described in words here).', 'Dengarkan, lalu pilih gambar yang cocok (di sini gambar diganti uraian).'],
    [17, 21, '들은 내용과 같은 것을 고르십시오.', 'Choose the statement that matches what you heard.', 'Pilih pernyataan yang sesuai dengan yang didengar.'],
    [22, 24, '여자의 중심 생각을 고르십시오.', "Choose the woman's main idea.", 'Pilih gagasan utama si perempuan.'],
    [25, 30, '다음을 듣고 물음에 답하십시오.', 'Listen and answer the questions.', 'Dengarkan, lalu jawab pertanyaannya.'],
    [31, 33, '무엇에 대한 이야기입니까? 알맞은 것을 고르십시오.', 'What is it about?', 'Tentang apa ini?'],
    [34, 39, '(    )에 들어갈 가장 알맞은 것을 고르십시오.', 'Choose the best word for the blank.', 'Pilih kata yang paling tepat untuk bagian kosong.'],
    [40, 42, '다음을 읽고 맞지 않는 것을 고르십시오.', 'Read and choose the one that is NOT correct.', 'Baca, lalu pilih yang TIDAK sesuai.'],
    [43, 45, '다음의 내용과 같은 것을 고르십시오.', 'Choose the statement that matches the text.', 'Pilih pernyataan yang sesuai dengan bacaan.'],
    [46, 48, '다음을 읽고 중심 생각을 고르십시오.', 'Choose the main idea.', 'Pilih gagasan utamanya.'],
    [49, 70, '다음을 읽고 물음에 답하십시오.', 'Read and answer the questions.', 'Baca, lalu jawab pertanyaannya.']];
  var TYPE = [[1, 6, 'Short answers & responses', 'Jawaban & tanggapan singkat'], [7, 14, 'Place & topic', 'Tempat & topik'], [15, 16, 'Picture', 'Gambar'], [17, 24, 'Details & main idea (listening)', 'Isi & gagasan utama (dengar)'], [25, 30, 'Longer listening', 'Dengar panjang'],
    [31, 39, 'Topic & blanks', 'Topik & isian'], [40, 45, 'Notices & details', 'Pengumuman & isi'], [46, 48, 'Main idea (reading)', 'Gagasan utama (baca)'], [49, 56, 'Short passages', 'Bacaan pendek'], [57, 60, 'Order & insertion', 'Urutan & sisipan'], [61, 70, 'Longer passages', 'Bacaan panjang']];
  function ins(n) { for (var i = 0; i < INS.length; i++) if (n >= INS[i][0] && n <= INS[i][1]) return INS[i]; return INS[0]; }
  function typeOf(n) { for (var i = 0; i < TYPE.length; i++) if (n >= TYPE[i][0] && n <= TYPE[i][1]) return T(TYPE[i][2], TYPE[i][3]); return ''; }
  function isL(q) { return q.n <= 30; }
  function optText(o) { return Array.isArray(o) ? (L() === 'id' ? o[1] : o[0]) : o; }
  /* ---------- suara ---------- */
  var koVoice = null;
  function voices() { if (!('speechSynthesis' in window)) return []; return speechSynthesis.getVoices().filter(function (v) { return /^ko(-|_|$)/i.test(v.lang); }); }
  function hasKo() { var v = voices(); koVoice = v[0] || null; return !!koVoice; }
  if ('speechSynthesis' in window) try { speechSynthesis.onvoiceschanged = function () { hasKo(); }; } catch (x) {}
  function speak(lines, rate, done) {
    if (!('speechSynthesis' in window)) { Q.toast('Suara tidak didukung di HP ini'); return; }
    speechSynthesis.cancel(); hasKo(); var i = 0;
    (function next() { if (i >= lines.length) { if (done) done(); return; } var ln = lines[i++], u = new SpeechSynthesisUtterance(ln[1]); u.lang = 'ko-KR'; if (koVoice) u.voice = koVoice; u.rate = rate || 0.85; u.pitch = ln[0] === 'M' ? 0.75 : ln[0] === 'F' ? 1.2 : 1; u.onend = function () { setTimeout(next, 450); }; u.onerror = function () { setTimeout(next, 100); }; speechSynthesis.speak(u); })();
  }
  function noVoiceHint() { return hasKo() ? '' : '<div class="hint" style="margin:4px 0 0">' + T('No Korean voice found on this phone. In Android settings → Text-to-speech (Google), download Korean voice data. Until then, read the script.', 'Suara Korea belum ada di HP ini. Di pengaturan Android → Text-to-speech (Google), unduh data suara bahasa Korea. Sementara itu, baca naskahnya.') + '</div>'; }
  /* ---------- kartu soal ---------- */
  function groupLead(q, list) { if (!q.g) return q; for (var i = 0; i < list.length; i++) if (list[i].g === q.g && (list[i].s || list[i].p)) return list[i]; return q; }
  function qHTML(q, idx, list, opt) {
    var lead = groupLead(q, list), I = ins(q.n), h = '<div class="card koq" data-kq="' + idx + '"><div class="hint" style="margin:0">No. ' + q.n + ' · ' + (isL(q) ? T('Listening', 'Dengar') : T('Reading', 'Baca')) + (PTS[q.n] ? ' · ' + PTS[q.n] + ' ' + T('pts', 'poin') : '') + ' · ' + esc(typeOf(q.n)) + '</div>';
    h += '<div class="koins" lang="ko">' + esc(q.q || I[2]).replace(/\n/g, '<br>') + '</div>' + (q.q ? '' : '<div class="hint" style="margin:0">' + esc(T(I[3], I[4])) + '</div>');
    if (isL(q)) {
      var used = opt.plays ? (opt.plays[idx] || 0) : 0, max = opt.maxPlay || 0;
      h += '<div class="acts"><button class="act pri" data-kplay="' + idx + '"' + (max && used >= max ? ' disabled' : '') + '>▶ ' + T('Play', 'Putar') + (max ? ' (' + (max - used) + ')' : '') + '</button>' + (opt.showScript ? '' : '') + '</div>';
      if (opt.showScript) h += '<div class="koscript" lang="ko">' + (lead.s || []).map(function (l) { return '<div><b>' + (l[0] === 'M' ? '남자' : l[0] === 'F' ? '여자' : '') + ':</b> ' + esc(l[1]) + '</div>'; }).join('') + '</div>';
    } else if (lead.p) h += '<div class="kopass" lang="ko">' + esc(lead.p) + '</div>';
    var order = opt.order ? opt.order(q, idx) : q.o.map(function (_, i) { return i; }), pick = opt.ans ? opt.ans[idx] : undefined;
    h += '<div class="opts">' + order.map(function (oi, k) { var cls = ''; if (opt.reveal) { if (oi === q.a) cls = ' ok'; else if (oi === pick) cls = ' no'; } else if (oi === pick) cls = ' on'; return '<button class="opt' + cls + '" data-kans="' + idx + ':' + oi + '"' + (opt.reveal ? ' disabled' : '') + '><span class="l">' + (k + 1) + '</span><span' + (Array.isArray(q.o[oi]) ? '' : ' lang="ko"') + '>' + esc(optText(q.o[oi])) + '</span></button>'; }).join('') + '</div>';
    if (opt.reveal && q.e) h += '<div class="hint" style="margin:4px 0 0">' + esc(T(q.e.en, q.e.id)) + '</div>';
    h += '<div class="acts" style="margin-top:4px"><button class="chip' + (S.flag[qid(q)] ? ' on' : '') + '" data-kflag="' + esc(qid(q)) + '">' + (S.flag[qid(q)] ? '✓ ' : '') + T('Mark as doubtful', 'Tandai ragu') + '</button></div>';
    return h + '</div>';
  }
  function qid(q) { return (q.sim ? 'sim1-' : 'd-') + q.n + '-' + String((q.s ? q.s[0][1] : q.p || q.q || '')).slice(0, 12); }
  function simOrder(q) { if (q.n === 59) return [0, 1, 2, 3]; return shuffle([0, 1, 2, 3].slice(0, q.o.length), q.n); }
  /* ---------- simulasi ---------- */
  function startRun(kind) {
    var qs, mins;
    if (kind === 'full') { qs = SIM.map(function (q) { var c = {}; for (var k in q) c[k] = q[k]; c.sim = 1; return c; }); mins = [40, 60]; }
    else { var Ls = shuffle(K.daily.filter(isL)).slice(0, 10).sort(function (a, b) { return a.n - b.n; }), Rs = shuffle(K.daily.filter(function (q) { return !isL(q); })).slice(0, 10).sort(function (a, b) { return a.n - b.n; }); qs = Ls.concat(Rs); mins = [10, 10]; }
    S.run = {kind: kind, qs: qs.map(function (q) { return kind === 'full' ? {sim: 1, i: SIM.indexOf(SIM.filter(function (x) { return x.n === q.n; })[0])} : {i: K.daily.indexOf(q)}; }), ans: {}, plays: {}, i: 0, sec: 0, t0: Date.now(), mins: mins, secStart: Date.now()};
    save();
  }
  function runQs() { var r = S.run; return r.qs.map(function (x) { var src = x.sim ? SIM[x.i] : K.daily[x.i], c = {}; for (var k in src) c[k] = src[k]; if (x.sim) c.sim = 1; return c; }); }
  function secBounds(qs) { var b = 0; while (b < qs.length && isL(qs[b])) b++; return b; }
  function left() { var r = S.run; return Math.max(0, r.mins[r.sec] * 60000 - (Date.now() - r.secStart)); }
  var tick = null;
  function timer() { clearInterval(tick); tick = setInterval(function () { var el = $('koTime'); if (!el || !S.run) { clearInterval(tick); return; } var ms = left(); el.textContent = Math.floor(ms / 60000) + ':' + ('0' + Math.floor(ms / 1000) % 60).slice(-2); if (ms <= 0) { clearInterval(tick); if (S.run.sec === 0) { S.run.sec = 1; S.run.secStart = Date.now(); var qs = runQs(); S.run.i = secBounds(qs); save(); Q.toast(T('Listening time is over. Reading starts now.', 'Waktu dengar habis. Bagian baca dimulai.')); render(); } else finish(); } }, 1000); }
  function finish() {
    var r = S.run, qs = runQs(), tot = 0, Lp = 0, Rp = 0, wrong = {}, max = 0;
    qs.forEach(function (q, i) { var p = PTS[q.n] || 2; max += p; if (r.ans[i] === q.a) { tot += p; if (isL(q)) Lp += p; else Rp += p; } else { var t = typeOf(q.n); wrong[t] = (wrong[t] || 0) + 1; } });
    var res = {kind: r.kind, d: Q.todayKey(), at: Date.now(), tot: tot, L: Lp, R: Rp, max: max, ok: qs.filter(function (q, i) { return r.ans[i] === q.a; }).length, n: qs.length, wrong: wrong, ans: r.ans, qs: r.qs};
    S.hist.unshift(res); S.hist = S.hist.slice(0, 24); S.run = null; S.view = {mode: 'result', h: 0}; save(); clearInterval(tick); render(); window.scrollTo(0, 0);
  }
  /* ---------- tampilan ---------- */
  var V = {mode: 'home'};
  function render() {
    var b = $('koBody'); if (!b) return; var h = '';
    if (S.view && S.view.mode === 'result') { V = S.view; S.view = null; save(); }
    if (S.run && V.mode !== 'review') V.mode = 'run';
    if (V.mode === 'run') {
      var r = S.run, qs = runQs(), q = qs[r.i], bnd = secBounds(qs), inSec = r.sec === 0 ? r.i < bnd : r.i >= bnd;
      if (!inSec) r.i = r.sec === 0 ? 0 : bnd;
      q = qs[r.i];
      var answered = Object.keys(r.ans).length;
      h += '<div class="card kohead"><div><b>' + (r.kind === 'full' ? T('Full simulation · TOPIK I', 'Simulasi penuh · TOPIK I') : T('Mini simulation', 'Mini-simulasi')) + '</b><div class="hint" style="margin:0">' + (r.sec === 0 ? T('Listening', 'Dengar') : T('Reading', 'Baca')) + ' · ' + answered + '/' + qs.length + ' ' + T('answered', 'dijawab') + '</div></div><div class="kotime" id="koTime">…</div></div>';
      h += qHTML(q, r.i, qs, {ans: r.ans, plays: r.plays, maxPlay: r.kind === 'full' ? 2 : 0, order: r.kind === 'full' ? simOrder : null, showScript: !hasKo()});
      if (isL(q)) h += noVoiceHint();
      var lo = r.sec === 0 ? 0 : bnd, hi = r.sec === 0 ? bnd : qs.length;
      h += '<div class="pgn"><button class="act" data-kgo="' + (r.i - 1) + '"' + (r.i <= lo ? ' disabled' : '') + '>‹</button><button class="act" data-kgrid="1">' + T('Numbers', 'Nomor') + '</button><button class="act' + (r.i >= hi - 1 ? ' pri' : '') + '" data-kgo="' + (r.i + 1) + '"' + (r.i >= hi - 1 ? ' data-knextsec="1"' : '') + '>' + (r.i >= hi - 1 ? (r.sec === 0 ? T('To reading', 'Ke bagian baca') : T('Finish', 'Selesai')) : '›') + '</button></div>';
      if (V.grid) { h += '<div class="kogrid">'; for (var i = lo; i < hi; i++) h += '<button class="' + (r.ans[i] != null ? 'on' : '') + (i === r.i ? ' cur' : '') + '" data-kgo="' + i + '">' + qs[i].n + '</button>'; h += '</div>'; }
      h += '<div class="acts"><button class="chip" data-kquit="1">' + T('Stop & discard', 'Hentikan & buang') + '</button></div>';
      b.innerHTML = h; var ms0 = left(), te = $('koTime'); if (te) te.textContent = Math.floor(ms0 / 60000) + ':' + ('0' + Math.floor(ms0 / 1000) % 60).slice(-2); timer(); return;
    }
    if (V.mode === 'result' || V.mode === 'review') {
      var x = S.hist[V.h || 0]; if (!x) { V.mode = 'home'; return render(); }
      var qs2 = x.qs.map(function (y) { var src = y.sim ? SIM[y.i] : K.daily[y.i], c = {}; for (var k in src) c[k] = src[k]; if (y.sim) c.sim = 1; return c; });
      if (V.mode === 'result') {
        var full = x.kind === 'full', lvl = full ? (x.tot >= 140 ? 'Level 2' : x.tot >= 80 ? 'Level 1' : T('below Level 1', 'belum Level 1')) : '';
        h += '<div class="card"><div class="hint" style="margin:0">' + (full ? T('Full simulation result', 'Hasil simulasi penuh') : T('Mini simulation result', 'Hasil mini-simulasi')) + ' · ' + esc(x.d) + '</div><div style="font-family:var(--title);font-size:34px">' + x.tot + ' / ' + x.max + '</div>' +
          '<div>' + T('Listening', 'Dengar') + ' ' + x.L + ' · ' + T('Reading', 'Baca') + ' ' + x.R + ' · ' + x.ok + '/' + x.n + ' ' + T('correct', 'benar') + '</div>' + (full ? '<div>' + T('Estimated level', 'Perkiraan level') + ': <b>' + lvl + '</b></div>' : '') +
          '<div class="hint" style="margin:0">' + T('Estimate from QR-made practice questions, not an official TOPIK prediction. Official pass marks: Level 1 ≥ 80, Level 2 ≥ 140 (of 200).', 'Perkiraan dari soal latihan buatan QR, bukan prediksi resmi TOPIK. Batas resmi: Level 1 ≥ 80, Level 2 ≥ 140 (dari 200).') + '</div>';
        var wk = Object.keys(x.wrong).sort(function (a, c) { return x.wrong[c] - x.wrong[a]; }).slice(0, 3);
        if (wk.length) h += '<div style="margin-top:6px"><b>' + T('Most missed', 'Paling sering salah') + ':</b> ' + wk.map(function (k) { return esc(k) + ' (' + x.wrong[k] + ')'; }).join(' · ') + '</div>';
        h += '<div class="acts"><button class="act pri" data-kmode="review">' + T('Review answers', 'Lihat pembahasan') + '</button><button class="act" data-kmode="home">' + T('Back', 'Kembali') + '</button></div></div>';
        b.innerHTML = h; return;
      }
      h += '<div class="acts"><button class="act" data-kmode="home">‹ ' + T('Back', 'Kembali') + '</button></div>';
      h += qs2.map(function (q, i) { return qHTML(q, i, qs2, {ans: x.ans, reveal: true, showScript: true, order: q.sim ? simOrder : null}); }).join('');
      b.innerHTML = h; return;
    }
    if (V.mode === 'vocab') {
      var w = V.list[V.i];
      if (!w) { b.innerHTML = '<div class="card"><b>' + T('Words done', 'Kosakata selesai') + '</b><div class="acts"><button class="act pri" data-kmode="home">' + T('Back', 'Kembali') + '</button></div></div>'; return; }
      h += '<div class="hint" style="padding:0 4px">' + (V.i + 1) + ' / ' + V.list.length + ' · ' + esc(w.t) + (V.isNew[w.ko] ? ' · ' + T('new', 'baru') : '') + ' · <button class="chip" data-kmode="home">' + T('Back', 'Kembali') + '</button></div><div class="card" style="text-align:center"><div lang="ko" style="font-size:42px;margin:8px 0">' + esc(w.ko) + '</div><div class="acts" style="justify-content:center"><button class="act" data-ksay="' + esc(w.ko) + '">▶ ' + T('Listen', 'Dengar') + '</button><button class="act" data-ksay="' + esc(w.ko) + '" data-slow="1">' + T('Slow', 'Pelan') + '</button></div>' +
        (V.show ? '<div style="font-size:22px;margin:6px 0">' + esc(T(w.en, w.id)) + '</div><div class="acts" style="justify-content:center"><button class="act" data-kok="0">' + T('Not yet', 'Belum hafal') + '</button><button class="act pri" data-kok="1">' + T('I know it', 'Sudah tahu') + '</button></div>' : '<div class="acts" style="justify-content:center"><button class="act pri" data-kshow="1">' + T('Show meaning', 'Lihat arti') + '</button></div>') + noVoiceHint() + '</div>';
      b.innerHTML = h; return;
    }
    if (V.mode === 'gram') {
      var g = K.grammar[V.gi];
      h += '<div class="card"><div class="hint" style="margin:0">' + T('Pattern', 'Pola') + ' ' + (V.gi + 1) + '/' + K.grammar.length + '</div><div lang="ko" style="font-size:28px">' + esc(g.p) + '</div><div>' + esc(T(g.en, g.id)) + '</div>' + g.x.map(function (x) { return '<div style="margin-top:8px"><span lang="ko" style="font-size:19px">' + esc(x[0]) + '</span> <button class="chip" data-ksay="' + esc(x[0]) + '">▶</button><div class="hint" style="margin:0">' + esc(T(x[1], x[2])) + '</div></div>'; }).join('') + '</div>';
      h += '<div class="acts"><button class="act pri" data-kgdone="' + V.gi + '">' + T('Done', 'Selesai') + '</button><button class="act" data-kmode="home">' + T('Back', 'Kembali') + '</button></div>';
      b.innerHTML = h; return;
    }
    if (V.mode === 'mini3') {
      h += V.qs.map(function (q, i) { return qHTML(q, i, V.qs, {ans: V.ans, reveal: V.ans[i] != null ? true : false, showScript: V.ans[i] != null || !hasKo()}); }).join('');
      h += '<div class="acts"><button class="act pri" data-kmode="home">' + T('Back', 'Kembali') + '</button></div>';
      b.innerHTML = h; return;
    }
    if (V.mode === 'flags') {
      var F = Object.keys(S.flag);
      h += '<div class="card"><b>' + T('Questions marked as doubtful', 'Soal yang ditandai ragu') + '</b><div class="hint" style="margin:0">' + T('Copy them and check with a teacher, Gemini, or Claude.', 'Salin lalu cek ke guru, Gemini, atau Claude.') + '</div>' + (F.length ? '<pre class="kopre">' + esc(flagText()) + '</pre><div class="acts"><button class="act pri" data-kcopy="1">' + T('Copy', 'Salin') + '</button><button class="act" data-kclear="1">' + T('Clear all', 'Hapus semua tanda') + '</button></div>' : '<div class="empty">—</div>') + '</div><div class="acts"><button class="act" data-kmode="home">‹ ' + T('Back', 'Kembali') + '</button></div>';
      b.innerHTML = h; return;
    }
    /* halaman "sekarang" */
    var d = due(), f = fresh(), gi = nextGram(), last = S.hist.filter(function (x) { return x.kind === 'full'; })[0];
    h += '<div class="card"><div class="hint" style="margin:0">' + T('Path', 'Jalur') + '</div><div style="font-family:var(--title);font-size:24px">' + T('Basics → TOPIK I checkpoint → Intermediate → TOPIK II Level 3', 'Dasar → checkpoint TOPIK I → Menengah → TOPIK II Level 3') + '</div><div class="hint" style="margin:0">' + T('Now: Basics (TOPIK I). Intermediate material for TOPIK II will be added step by step.', 'Sekarang: Dasar (TOPIK I). Bahan Menengah untuk TOPIK II akan ditambah bertahap.') + ' · ' + Object.keys(S.srs).length + '/' + WORDS.length + ' ' + T('words', 'kata') + '</div>' + examLine() + '</div>';
    h += '<div class="sk"><div class="k">' + T('Daily · 10 minutes', 'Harian · 10 menit') + '</div><div class="t">1 · ' + T('Words', 'Kosakata') + ': ' + (d.length + f.length ? d.length + ' ' + T('reviews', 'ulangan') + ' + ' + f.length + ' ' + T('new', 'baru') : T('done for today', 'selesai hari ini')) + '</div><div class="r"><span class="hint" style="margin:0">' + T('with phone voice', 'dengan suara HP') + '</span>' + (d.length + f.length ? '<button class="go" data-kmode="vocab">' + T('Start', 'Mulai') + ' ›</button>' : '') + '</div></div>';
    h += '<div class="sk"><div class="t">2 · ' + T('Pattern', 'Pola') + ': <span lang="ko">' + esc(K.grammar[gi].p) + '</span></div><div class="r"><span class="hint" style="margin:0">' + T('2 examples', '2 contoh') + '</span><button class="go" data-kgram="' + gi + '">' + T('Open', 'Buka') + ' ›</button></div></div>';
    h += '<div class="sk"><div class="t">3 · ' + T('3 TOPIK-style questions', '3 soal gaya TOPIK I') + '</div><div class="r"><span class="hint" style="margin:0">' + T('same numbers & types as the real test', 'nomor & tipe seperti ujian asli') + '</span><button class="go" data-kmode="mini3">' + T('Do', 'Kerjakan') + ' ›</button></div></div>';
    h += '<div class="sk"><div class="k">' + T('Weekend', 'Akhir pekan') + '</div><div class="t">' + T('Mini simulation · 10 listening + 10 reading', 'Mini-simulasi · 10 dengar + 10 baca') + '</div><div class="r"><span class="hint" style="margin:0">' + T('about 20 minutes, timed', 'sekitar 20 menit, pakai timer') + '</span><button class="go" data-krun="mini">' + T('Start', 'Mulai') + ' ›</button></div></div>';
    h += '<div class="sk"><div class="k">' + T('Once a month', 'Sebulan sekali') + '</div><div class="t">' + T('Full simulation · 70 questions · 100 minutes', 'Simulasi penuh · 70 soal · 100 menit') + '</div><div class="r"><span class="hint" style="margin:0">' + (last ? T('last', 'terakhir') + ' ' + esc(last.d) + ': ' + last.tot + '/200' : T('listening 40 min, reading 60 min', 'dengar 40 menit, baca 60 menit')) + '</span><button class="go" data-krun="full">' + T('Start', 'Mulai') + ' ›</button></div></div>';
    if (S.hist.length) h += '<div class="card"><b>' + T('History', 'Riwayat') + '</b>' + S.hist.slice(0, 6).map(function (x, i) { return '<button class="sgrow" data-khist="' + i + '">' + esc(x.d) + ' · ' + (x.kind === 'full' ? T('full', 'penuh') : 'mini') + ' · ' + x.tot + '/' + x.max + '</button>'; }).join('') + '</div>';
    h += '<div class="card"><b>' + T('Official past papers', 'Soal resmi tahun lalu') + '</b><div class="hint" style="margin:0">' + T('Real TOPIK papers and audio are on the official site. Practice them on paper as a check.', 'Soal dan audio TOPIK asli ada di situs resmi. Kerjakan di kertas sebagai uji coba.') + '</div><div class="acts"><a class="act" href="https://www.topik.go.kr" target="_blank" rel="noopener">topik.go.kr ›</a>' + (Object.keys(S.flag).length ? '<button class="act" data-kmode="flags">' + T('Doubtful', 'Ditandai ragu') + ' (' + Object.keys(S.flag).length + ')</button>' : '') + '</div></div>';
    h += '<div class="hint" style="padding:0 4px 10px">' + T('All questions here are QR-made practice, written by a non-native speaker. Use "Mark as doubtful" if something looks wrong.', 'Semua soal di sini latihan buatan QR, ditulis bukan oleh penutur asli. Pakai "Tandai ragu" bila ada yang janggal.') + '</div>';
    b.innerHTML = h;
  }
  function examLine() {
    var x = S.exam, days = x ? Math.ceil((new Date(x + 'T08:00') - Date.now()) / 864e5) : null;
    return '<div style="margin-top:6px">' + (x && days >= 0 ? '<b>D-' + days + '</b> · ' + T('exam', 'ujian') + ' ' + esc(x) + ' ' : '') + '<label class="hint" style="margin:0">' + T('Exam date (optional)', 'Tanggal ujian (boleh kosong)') + ' <input type="date" id="koExam" value="' + esc(x || '') + '" style="max-width:170px"></label></div>';
  }
  function nextGram() { for (var i = 0; i < K.grammar.length; i++) if (!S.gram[K.grammar[i].p]) return i; return dayN() % K.grammar.length; }
  function flagText() { var all = K.daily.map(function (q) { return q; }).concat(SIM.map(function (q) { var c = {}; for (var k in q) c[k] = q[k]; c.sim = 1; return c; })); return all.filter(function (q) { return S.flag[qid(q)]; }).map(function (q) { var lead = q.sim ? groupLead(q, SIM) : q; return 'No. ' + q.n + (q.sim ? ' (simulasi 1)' : ' (harian)') + '\n' + (lead.s ? lead.s.map(function (l) { return l[0] + ': ' + l[1]; }).join('\n') + '\n' : '') + (lead.p ? lead.p + '\n' : '') + (q.q ? q.q + '\n' : '') + q.o.map(function (o, i) { return '①②③④'[i] + ' ' + optText(o); }).join('\n') + '\nJawaban QR: ' + '①②③④'[q.a]; }).join('\n\n') + '\n\nTolong cek apakah soal bahasa Korea di atas benar dan wajar.'; }
  function mini3() { var a = shuffle(K.daily.filter(isL)).slice(0, 1).concat(shuffle(K.daily.filter(function (q) { return !isL(q); })).slice(0, 2)); return a.sort(function (x, y) { return x.n - y.n; }); }
  document.addEventListener('change', function (e) { if (e.target && e.target.id === 'koExam') { S.exam = e.target.value || ''; save(); render(); } });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#koBody')) return; var b;
    if ((b = e.target.closest('[data-ksay]'))) { speak([['', b.dataset.ksay]], b.dataset.slow ? 0.55 : 0.85); return; }
    if ((b = e.target.closest('[data-kplay]'))) {
      var idx = +b.dataset.kplay, list = V.mode === 'run' ? runQs() : V.mode === 'mini3' ? V.qs : [], q = list[idx]; if (!q) return; var lead = groupLead(q, list);
      if (V.mode === 'run') { var r = S.run; if (r.kind === 'full' && (r.plays[idx] || 0) >= 2) return; r.plays[idx] = (r.plays[idx] || 0) + 1; if (lead !== q) { var li = list.indexOf(lead); } save(); }
      speak(lead.s || []); if (V.mode === 'run') render(); return;
    }
    if ((b = e.target.closest('[data-kans]'))) {
      var p = b.dataset.kans.split(':'), i = +p[0], o = +p[1];
      if (V.mode === 'run') { S.run.ans[i] = o; save(); render(); return; }
      if (V.mode === 'mini3') { if (V.ans[i] != null) return; V.ans[i] = o; var d0 = Q.day(); d0.ko = (d0.ko || 0) + 1; Q.saveState(); render(); return; }
      return;
    }
    if ((b = e.target.closest('[data-kflag]'))) { var id = b.dataset.kflag; if (S.flag[id]) delete S.flag[id]; else S.flag[id] = Date.now(); save(); render(); return; }
    if ((b = e.target.closest('[data-kgo]'))) {
      var r2 = S.run, qs = runQs(), bnd = secBounds(qs);
      if (b.dataset.knextsec) { if (r2.sec === 0 && bnd < qs.length) { if (!confirm(T('Move to the reading section? You cannot return to listening.', 'Pindah ke bagian baca? Bagian dengar tidak bisa dibuka lagi.'))) return; r2.sec = 1; r2.secStart = Date.now(); r2.i = bnd; save(); render(); window.scrollTo(0, 0); return; } var un = qs.length - Object.keys(r2.ans).length; if (!confirm(un ? T(un + ' questions are unanswered. Finish now?', un + ' soal belum dijawab. Selesai sekarang?') : T('Finish and see the score?', 'Selesai dan lihat skor?'))) return; finish(); return; }
      var to = +b.dataset.kgo, lo = r2.sec === 0 ? 0 : bnd, hi = r2.sec === 0 ? bnd : qs.length; if (to < lo || to >= hi) return; r2.i = to; V.grid = false; save(); if ('speechSynthesis' in window) speechSynthesis.cancel(); render(); window.scrollTo(0, 0); return;
    }
    if (e.target.closest('[data-kgrid]')) { V.grid = !V.grid; render(); return; }
    if (e.target.closest('[data-kquit]')) { if (!confirm(T('Stop this simulation? Answers will be discarded.', 'Hentikan simulasi ini? Jawaban akan dibuang.'))) return; S.run = null; save(); clearInterval(tick); V = {mode: 'home'}; render(); return; }
    if ((b = e.target.closest('[data-krun]'))) { if (b.dataset.krun === 'full' && !confirm(T('Full simulation: 70 questions, 100 minutes (listening 40, reading 60). Each audio can be played twice. Start now?', 'Simulasi penuh: 70 soal, 100 menit (dengar 40, baca 60). Setiap audio bisa diputar dua kali. Mulai sekarang?'))) return; startRun(b.dataset.krun); V = {mode: 'run'}; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-khist]'))) { V = {mode: 'result', h: +b.dataset.khist}; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-kmode]'))) { var m = b.dataset.kmode; if (m === 'vocab') { var d = due(), f = fresh(); V = {mode: 'vocab', list: d.slice(0, 15).concat(f), i: 0, show: false, isNew: {}}; f.forEach(function (w) { V.isNew[w.ko] = 1; }); } else if (m === 'mini3') V = {mode: 'mini3', qs: mini3(), ans: {}}; else if (m === 'review') V = {mode: 'review', h: V.h || 0}; else V = {mode: m}; render(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-kshow]')) { V.show = true; render(); return; }
    if ((b = e.target.closest('[data-kok]'))) { var w = V.list[V.i]; grade(w.ko, b.dataset.kok === '1'); if (V.isNew[w.ko]) { var t = Q.todayKey(); S.newDay[t] = (S.newDay[t] || 0) + 1; } save(); var d1 = Q.day(); d1.ko = (d1.ko || 0) + 1; Q.saveState(); V.i++; V.show = false; render(); return; }
    if ((b = e.target.closest('[data-kgram]'))) { V = {mode: 'gram', gi: +b.dataset.kgram}; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-kgdone]'))) { S.gram[K.grammar[+b.dataset.kgdone].p] = Date.now(); save(); V = {mode: 'home'}; render(); return; }
    if (e.target.closest('[data-kcopy]')) { var tx = flagText(); if (navigator.clipboard) navigator.clipboard.writeText(tx).then(function () { Q.toast('Tersalin'); }, function () { Q.toast('Gagal menyalin'); }); return; }
    if (e.target.closest('[data-kclear]')) { if (!confirm('Hapus semua tanda ragu?')) return; S.flag = {}; save(); render(); return; }
  });
  Q.koSummary = function () { var d = due().length, f = fresh().length; return d + f ? d + ' ulangan + ' + f + ' kata baru' : 'kosakata hari ini selesai'; };
  Q.onShow.korea = function () { if (!S.run) V = {mode: 'home'}; render(); };
})();
