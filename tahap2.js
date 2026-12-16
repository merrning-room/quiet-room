/* Quiet Room — Tahap 2: Tugas, Fokus, Kalender (Masehi + Hijriah, libur resmi, seragam), Ringkasan Jumat, ekspor .ics ke Google Calendar. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HBULAN = ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  function tgl(d) { return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
  var HF = null; try { HF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {day: 'numeric', month: 'numeric', year: 'numeric'}); } catch (e) {}
  function hj(d) { if (!HF) return null; var o = {}; HF.formatToParts(d).forEach(function (p) { o[p.type] = p.value; }); return {d: +o.day, m: +o.month, y: parseInt(o.year, 10)}; }

  /* Libur nasional (l) dan cuti bersama (c).
     2027: SKB Menag 1205/2026, Menaker 3/2026, MenPANRB 2/2026 (rincian dari kemenkopmk.go.id).
     Desember 2026: SKB Menag 1497/2025, Menaker 2/2025, MenPANRB 5/2025. */
  var LIBUR = {
    '2026-12-24': ['c', 'Kelahiran Yesus Kristus'], '2026-12-25': ['l', 'Kelahiran Yesus Kristus'],
    '2027-01-01': ['l', 'Tahun Baru 2027 Masehi'], '2027-01-05': ['l', 'Isra Mikraj Nabi Muhammad SAW 1448 H'],
    '2027-02-05': ['c', 'Tahun Baru Imlek 2578 Kongzili'], '2027-02-06': ['l', 'Tahun Baru Imlek 2578 Kongzili'],
    '2027-03-08': ['l', 'Hari Suci Nyepi Tahun Baru Saka 1949'], '2027-03-09': ['c', 'Idulfitri 1448 H'],
    '2027-03-10': ['l', 'Idulfitri 1448 H'], '2027-03-11': ['l', 'Idulfitri 1448 H'],
    '2027-03-12': ['c', 'Idulfitri 1448 H'], '2027-03-15': ['c', 'Idulfitri 1448 H'],
    '2027-03-25': ['c', 'Wafat Yesus Kristus'], '2027-03-26': ['l', 'Wafat Yesus Kristus'],
    '2027-03-28': ['l', 'Kebangkitan Yesus Kristus (Paskah)'], '2027-05-01': ['l', 'Hari Buruh Internasional'],
    '2027-05-06': ['l', 'Kenaikan Yesus Kristus'], '2027-05-17': ['l', 'Iduladha 1448 H'],
    '2027-05-18': ['c', 'Iduladha 1448 H'], '2027-05-19': ['c', 'Waisak 2571 BE'],
    '2027-05-20': ['l', 'Hari Raya Waisak 2571 BE'], '2027-06-01': ['l', 'Hari Lahir Pancasila'],
    '2027-06-06': ['l', 'Tahun Baru Islam 1449 H'], '2027-08-15': ['l', 'Maulid Nabi Muhammad SAW'],
    '2027-08-17': ['l', 'Hari Kemerdekaan Republik Indonesia'], '2027-12-24': ['c', 'Kelahiran Yesus Kristus'],
    '2027-12-25': ['l', 'Kelahiran Yesus Kristus'], '2027-12-26': ['l', 'Isra Mikraj Nabi Muhammad SAW 1449 H']
  };
  var LIBUR_DARI = '2026-12-01', LIBUR_SAMPAI = '2027-12-31';
  function isWeekend(d) { return d.getDay() === 0 || d.getDay() === 6; }
  function isWorkday(d) { return !isWeekend(d) && !LIBUR[ymd(d)]; }

  st.tg = st.tg || {filter: 'hari'};
  st.dress = st.dress || {};               // {1:'...',2:'...',...,5:'...'} diisi sendiri
  st.absen = st.absen || {masuk: '07:25', pulang: '16:05', pulangJumat: '16:35', ringkas: '16:45'};
  st.weekly = st.weekly || {};
  st.fk = st.fk || {dur: 15, napas: true, run: null};

  /* =================== TUGAS =================== */
  var TKEY = 'quietroom.tugas.v1', T = Q.readJSON(TKEY, {items: []});
  function tsave() { Q.writeJSON(TKEY, T); }
  function addTask(text, label, due) { var it = {id: 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text: text, label: label || 'pribadi', due: due || '', done: false, created: Date.now()}; T.items.unshift(it); tsave(); return it; }
  Q.addTask = addTask; Q.tasks = function () { return T.items; };
  var newLabel = 'kantor';
  function openToday(x) { var k = Q.todayKey(); return !x.done && (!x.due || x.due <= k); }
  function taskCard(x) {
    var k = Q.todayKey(), late = !x.done && x.due && x.due < k;
    return '<div class="card' + (x.done ? ' done' : '') + '" data-tid="' + x.id + '"><div class="row" style="align-items:flex-start">' +
      '<button class="tcheck" data-tdone="1" aria-label="' + (x.done ? 'Tandai belum selesai' : 'Tandai selesai') + '">' + (x.done ? '✓' : '') + '</button>' +
      '<div style="flex:1"><div class="body" style="' + (x.done ? 'text-decoration:line-through;color:var(--soft)' : '') + '">' + esc(x.text) + '</div>' +
      '<div class="meta"><button class="tag' + (x.label === 'kantor' ? '' : ' dash') + '" data-tlab="1" style="background:none;font-size:13px;min-height:28px" aria-label="Ganti label">' + (x.label === 'kantor' ? 'Kantor' : 'Pribadi') + ' ⇄</button>' +
      (x.due ? '<span' + (late ? ' style="color:var(--red);font-weight:bold"' : '') + '>' + (late ? 'Lewat · ' : '') + esc(shortDate(x.due)) + '</span>' : '<span>tanpa tenggat</span>') + '</div></div></div>' +
      (x.done ? '<div class="acts"><button class="act" data-tdel="1">Hapus</button></div>' : '<div class="acts"><button class="act" data-tfocus="1">Fokus untuk ini</button><button class="act" data-tdel="1">Hapus</button></div>') + '</div>';
  }
  function shortDate(k) { var d = parse(k), t = Q.todayKey(); if (k === t) return 'hari ini'; if (k === ymd(addDays(new Date(), 1))) return 'besok'; return HARI[d.getDay()].slice(0, 3) + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3); }
  function renderTugas() {
    var f = st.tg.filter, list = T.items.filter(function (x) {
      if (f === 'hari') return openToday(x); if (f === 'kantor' || f === 'pribadi') return !x.done && x.label === f; if (f === 'nanti') return !x.done && x.due && x.due > Q.todayKey(); return x.done; });
    if (f === 'selesai') list.sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); });
    else list.sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : b.created - a.created; });
    var n = function (ff) { return T.items.filter(function (x) { return ff === 'hari' ? openToday(x) : ff === 'nanti' ? !x.done && x.due && x.due > Q.todayKey() : ff === 'selesai' ? x.done : !x.done && x.label === ff; }).length; };
    var h = '<div class="card"><label class="lbl" for="tgText" style="font-family:var(--title);font-size:26px;color:var(--ink);margin:0">Mau mengerjakan apa?</label>' +
      '<textarea id="tgText" rows="2" placeholder="Contoh: kirim laporan bulanan"></textarea>' +
      '<div class="chips">' + [['kantor', 'Kantor'], ['pribadi', 'Pribadi']].map(function (l) { return '<button class="chip' + (newLabel === l[0] ? ' on' : '') + '" data-tlabel="' + l[0] + '">' + l[1] + '</button>'; }).join('') + '</div>' +
      '<div class="row" style="justify-content:flex-start;flex-wrap:wrap;gap:8px"><span class="hint" style="margin:0">Tenggat (boleh kosong)</span><input type="date" id="tgDue" style="min-height:42px;font-size:16px;border:1.5px solid var(--line);border-radius:var(--sk);background:transparent;padding:0 8px"></div>' +
      '<div class="acts"><button class="act pri" id="tgSave">Tambah tugas</button></div></div>';
    h += '<div class="hscroll" style="padding-left:0;padding-right:0">' + [['hari', 'Hari ini'], ['kantor', 'Kantor'], ['pribadi', 'Pribadi'], ['nanti', 'Nanti'], ['selesai', 'Selesai']].map(function (t) { return '<button class="chip' + (f === t[0] ? ' on' : '') + '" data-tf="' + t[0] + '">' + t[1] + ' (' + n(t[0]) + ')</button>'; }).join('') + '</div>';
    h += list.length ? list.map(taskCard).join('') : '<div class="empty">' + ({hari: 'Tidak ada tugas untuk hari ini. Tugas tanpa tenggat juga muncul di sini.', kantor: 'Belum ada tugas kantor yang terbuka.', pribadi: 'Belum ada tugas pribadi yang terbuka.', nanti: 'Belum ada tugas dengan tenggat di hari-hari mendatang.', selesai: 'Belum ada tugas yang selesai.'}[f]) + '</div>';
    $('tgBody').innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#tgBody')) return; var b;
    if ((b = e.target.closest('[data-tlabel]'))) { newLabel = b.dataset.tlabel; var v = $('tgText').value, dv = $('tgDue').value; renderTugas(); $('tgText').value = v; $('tgDue').value = dv; return; }
    if ((b = e.target.closest('[data-tf]'))) { st.tg.filter = b.dataset.tf; Q.saveState(); renderTugas(); return; }
    if (e.target.id === 'tgSave') { var t = $('tgText').value.trim(); if (!t) { Q.toast('Tulis tugasnya dulu'); return; } addTask(t, newLabel, $('tgDue').value); Q.toast('Tugas ditambahkan'); renderTugas(); return; }
    var c = e.target.closest('[data-tid]'); if (!c) return; var x = T.items.filter(function (y) { return y.id === c.dataset.tid; })[0]; if (!x) return;
    if (e.target.closest('[data-tdone]')) { x.done = !x.done; x.doneAt = x.done ? Date.now() : null; if (x.done) { var d = Q.day(); d.tugas = (d.tugas || 0) + 1; Q.saveState(); Q.toast('Selesai. Satu beban berkurang.'); } tsave(); renderTugas(); return; }
    if (e.target.closest('[data-tlab]')) { x.label = x.label === 'kantor' ? 'pribadi' : 'kantor'; tsave(); renderTugas(); return; }
    if (e.target.closest('[data-tdel]')) { if (!confirm('Hapus tugas ini?')) return; T.items = T.items.filter(function (y) { return y.id !== x.id; }); tsave(); renderTugas(); return; }
    if (e.target.closest('[data-tfocus]')) { st.fk.task = x.id; Q.saveState(); Q.show('fokus'); return; }
  });

  /* =================== FOKUS =================== */
  var fkTimer = null, wake = null, phase = 'pilih', breath = null;
  function fmt(s) { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  function taskById(id) { return T.items.filter(function (y) { return y.id === id; })[0]; }
  function leftSec() { var r = st.fk.run; if (!r) return 0; return r.paused ? r.left : (r.end - Date.now()) / 1000; }
  function renderFokus() {
    var r = st.fk.run, h = '';
    if (r) phase = leftSec() <= 0 && !r.paused ? 'selesai' : 'jalan'; else if (phase !== 'napas' && phase !== 'selesai') phase = 'pilih';
    if (phase === 'pilih') {
      var open = T.items.filter(function (x) { return !x.done; }).slice(0, 12), opts = [15, 25, 45];
      var custom = opts.indexOf(st.fk.dur) < 0;
      h = '<div class="card"><div class="hint" style="margin:0">Berapa lama?</div><div class="chips">' + opts.map(function (m) { return '<button class="chip' + (st.fk.dur === m ? ' on' : '') + '" data-fdur="' + m + '">' + m + ' menit</button>'; }).join('') +
        '<button class="chip' + (custom ? ' on' : '') + '" data-fdur="lain">' + (custom ? st.fk.dur + ' menit' : 'Lainnya') + '</button></div>' +
        '<div class="hint" style="margin:0">Untuk tugas apa? (boleh kosong)</div><select id="fkTask" style="min-height:44px;font-size:16px;border:1.5px solid var(--line);border-radius:var(--sk);background:transparent;padding:0 8px"><option value="">Tanpa tugas tertentu</option>' +
        open.map(function (x) { return '<option value="' + x.id + '"' + (st.fk.task === x.id ? ' selected' : '') + '>' + esc(x.text.slice(0, 60)) + '</option>'; }).join('') + '</select>' +
        '<label class="row" style="justify-content:flex-start;gap:10px;font-size:16px"><input type="checkbox" id="fkNapas"' + (st.fk.napas ? ' checked' : '') + ' style="width:22px;height:22px"> Mulai dengan tiga napas pelan</label>' +
        '<div class="acts"><button class="act pri" id="fkStart" style="font-size:18px">Mulai fokus</button></div>' +
        '<div class="hint">Selama sesi: layar dibuat tetap menyala, dan pikiran yang tiba-tiba muncul bisa dititipkan tanpa keluar dari sesi.</div></div>';
      var d = Q.day(); h += '<div class="card" style="border-style:dashed"><div class="row"><span>Hari ini</span><b>' + (d.fokus || 0) + ' menit · ' + (d.fokusN || 0) + ' sesi</b></div></div>';
    } else if (phase === 'napas') {
      h = '<div class="card" style="align-items:center;text-align:center"><div class="breath" id="fkBreath"></div><div style="font-family:var(--title);font-size:30px" id="fkBreathTxt">Tarik napas…</div><div class="hint" id="fkBreathN"></div>' +
        '<div class="acts"><button class="act" id="fkSkip">Lewati, langsung mulai</button></div></div>';
    } else if (phase === 'jalan') {
      var t = r.task ? taskById(r.task) : null, frac = Math.max(0, Math.min(1, leftSec() / (r.dur * 60)));
      h = '<div class="card" style="align-items:center;text-align:center">' + (t ? '<div class="hint" style="margin:0">Fokus untuk</div><div><b>' + esc(t.text) + '</b></div>' : '<div class="hint" style="margin:0">Sesi fokus ' + r.dur + ' menit</div>') +
        '<svg viewBox="0 0 120 120" width="230" height="230" aria-hidden="true"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="3 4"/><circle id="fkRing" cx="60" cy="60" r="52" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linecap="round" transform="rotate(-90 60 60)" stroke-dasharray="326.7" stroke-dashoffset="' + (326.7 * (1 - frac)).toFixed(1) + '"/></svg>' +
        '<div id="fkLeft" style="font-family:var(--title);font-size:64px;line-height:1;margin-top:-150px;margin-bottom:96px">' + fmt(leftSec()) + '</div>' +
        (r.paused ? '<div class="hint">Dijeda</div>' : '') +
        '<div class="acts" style="justify-content:center"><button class="act pri" id="fkTitip">Titip pikiran</button><button class="act" id="fkPause">' + (r.paused ? 'Lanjutkan' : 'Jeda') + '</button><button class="act" id="fkStop">Selesai lebih awal</button></div>' +
        '<div id="fkTitipBox" hidden style="width:100%"><textarea id="fkTitipText" rows="2" placeholder="Tulis singkat, lalu kembali fokus."></textarea><div class="acts"><button class="act pri" id="fkTitipSave">Titipkan</button><button class="act" id="fkTitipCancel">Batal</button></div></div></div>';
    } else {
      var last = st.fk.last || {}, lt = last.task ? taskById(last.task) : null;
      h = '<div class="card" style="align-items:center;text-align:center"><div style="font-family:var(--title);font-size:34px">Sesi selesai</div><div>' + (last.min || 0) + ' menit fokus tercatat.' + (last.titip ? ' ' + last.titip + ' pikiran dititipkan di Pikiran.' : '') + '</div>' +
        (lt && !lt.done ? '<div class="acts" style="justify-content:center"><button class="act pri" id="fkTaskDone">Tandai "' + esc(lt.text.slice(0, 40)) + '" selesai</button></div>' : '') +
        '<div class="acts" style="justify-content:center"><button class="act" id="fkAgain">Sesi lagi</button><button class="act" data-go="home">Ke beranda</button></div>' +
        '<div class="hint">Istirahat sebentar sebelum sesi berikutnya: berdiri, minum, lihat yang jauh.</div></div>';
    }
    $('fkBody').innerHTML = h;
    if (phase === 'jalan' && !r.paused) tick(); else stopTick();
  }
  function tick() { stopTick(); fkTimer = setInterval(function () { if (!st.fk.run) return stopTick(); var s = leftSec(); if (s <= 0) { finish(true); return; } var el = $('fkLeft'); if (el) el.textContent = fmt(s); var rg = $('fkRing'); if (rg) rg.setAttribute('stroke-dashoffset', (326.7 * (1 - s / (st.fk.run.dur * 60))).toFixed(1)); }, 1000); }
  function stopTick() { if (fkTimer) clearInterval(fkTimer); fkTimer = null; }
  function lockScreen(on) { try { if (on && navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }).catch(function () {}); if (!on && wake) { wake.release(); wake = null; } } catch (e) {} }
  var bgTimer = null;
  function start() {
    var m = st.fk.dur; st.fk.run = {start: Date.now(), end: Date.now() + m * 60000, dur: m, task: st.fk.task || '', paused: false, titip: 0}; Q.saveState();
    phase = 'jalan'; lockScreen(true); schedule(); renderFokus();
    try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
  }
  function schedule() { if (bgTimer) clearTimeout(bgTimer); var r = st.fk.run; if (!r || r.paused) return; bgTimer = setTimeout(function () { if (st.fk.run && leftSec() <= 0) finish(true); }, Math.max(0, r.end - Date.now()) + 300); }
  function finish(full) {
    var r = st.fk.run; if (!r) return; stopTick(); if (bgTimer) clearTimeout(bgTimer);
    var used = full ? r.dur : Math.max(0, Math.round((r.dur * 60 - leftSec()) / 60));
    var d = Q.day(); d.fokus = (d.fokus || 0) + used; if (used > 0) d.fokusN = (d.fokusN || 0) + 1;
    st.fk.last = {min: used, task: r.task, titip: r.titip, at: Date.now()}; st.fk.run = null; Q.saveState(); lockScreen(false); phase = 'selesai';
    if (full) alertDone(used);
    if (Q.state().view === 'fokus') renderFokus(); else Q.toast('Sesi fokus ' + used + ' menit selesai');
  }
  function alertDone(m) {
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 500]); } catch (e) {}
    try { var A = window.AudioContext || window.webkitAudioContext; if (A) { var c = new A(); [0, .45, .9].forEach(function (t, i) { var o = c.createOscillator(), g = c.createGain(); o.frequency.value = i === 2 ? 660 : 523; g.gain.setValueAtTime(.0001, c.currentTime + t); g.gain.exponentialRampToValueAtTime(.25, c.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + t + .4); o.connect(g); g.connect(c.destination); o.start(c.currentTime + t); o.stop(c.currentTime + t + .42); }); } } catch (e) {}
    try { if (document.hidden && window.Notification && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(function (reg) { reg.showNotification('Sesi fokus selesai', {body: m + ' menit fokus tercatat. Saatnya istirahat sebentar.', icon: 'icon-192.png', tag: 'qr-fokus'}); }); } catch (e) {}
  }
  function runBreath() {
    phase = 'napas'; renderFokus(); var n = 0, steps = [['Tarik napas…', 4000, 'in'], ['Hembuskan pelan…', 6000, 'out']], i = 0;
    function step() {
      if (phase !== 'napas') return; if (n >= 3) { start(); return; }
      var s = steps[i], el = $('fkBreath'); if (!el) return; $('fkBreathTxt').textContent = s[0]; $('fkBreathN').textContent = 'Napas ' + (n + 1) + ' dari 3';
      el.className = 'breath ' + s[2]; breath = setTimeout(function () { i = (i + 1) % 2; if (i === 0) n++; step(); }, s[1]);
    }
    setTimeout(step, 50);
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#fkBody')) return; var b;
    if ((b = e.target.closest('[data-fdur]'))) { if (b.dataset.fdur === 'lain') { var m = parseInt(prompt('Berapa menit? (5–120)', String(st.fk.dur)), 10); if (!m || m < 5 || m > 120) { Q.toast('Pilih antara 5 dan 120 menit'); return; } st.fk.dur = m; } else st.fk.dur = +b.dataset.fdur; st.fk.task = $('fkTask').value; Q.saveState(); renderFokus(); return; }
    if (e.target.id === 'fkStart') { st.fk.task = $('fkTask').value; st.fk.napas = $('fkNapas').checked; Q.saveState(); if (st.fk.napas) runBreath(); else start(); return; }
    if (e.target.id === 'fkSkip') { clearTimeout(breath); start(); return; }
    if (e.target.id === 'fkPause') { var r = st.fk.run; if (r.paused) { r.end = Date.now() + r.left * 1000; r.paused = false; schedule(); } else { r.left = leftSec(); r.paused = true; if (bgTimer) clearTimeout(bgTimer); } Q.saveState(); renderFokus(); return; }
    if (e.target.id === 'fkStop') { if (!confirm('Akhiri sesi sekarang? Menit yang sudah berjalan tetap dicatat.')) return; finish(false); return; }
    if (e.target.id === 'fkTitip') { $('fkTitipBox').hidden = false; $('fkTitipText').focus(); return; }
    if (e.target.id === 'fkTitipCancel') { $('fkTitipBox').hidden = true; return; }
    if (e.target.id === 'fkTitipSave') { var t = $('fkTitipText').value.trim(); if (!t) return; Q.addThought(t, ''); st.fk.run.titip = (st.fk.run.titip || 0) + 1; Q.saveState(); $('fkTitipText').value = ''; $('fkTitipBox').hidden = true; Q.toast('Dititipkan di Pikiran. Kembali fokus.'); return; }
    if (e.target.id === 'fkTaskDone') { var x = taskById((st.fk.last || {}).task); if (x) { x.done = true; x.doneAt = Date.now(); tsave(); var d = Q.day(); d.tugas = (d.tugas || 0) + 1; Q.saveState(); Q.toast('Tugas ditandai selesai'); } renderFokus(); return; }
    if (e.target.id === 'fkAgain') { phase = 'pilih'; renderFokus(); return; }
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden && st.fk.run && !st.fk.run.paused) { if (leftSec() <= 0) finish(true); else if (Q.state().view === 'fokus') { lockScreen(true); renderFokus(); } } });

  /* =================== KALENDER =================== */
  var calM = null, calSel = null;
  function dressFor(d) {
    if (!isWorkday(d)) return '';
    if (d.getDate() === 17) return 'Korpri (tanggal 17)';
    return (st.dress[d.getDay()] || '').trim();
  }
  function hijriHeader(y, m) {
    var a = hj(new Date(y, m, 1)), b = hj(new Date(y, m + 1, 0)); if (!a || !b) return '';
    if (a.m === b.m) return HBULAN[a.m - 1] + ' ' + a.y + ' H';
    return HBULAN[a.m - 1] + (a.y !== b.y ? ' ' + a.y : '') + ' – ' + HBULAN[b.m - 1] + ' ' + b.y + ' H';
  }
  function renderKal() {
    var now = new Date(); if (!calM) calM = {y: now.getFullYear(), m: now.getMonth()}; if (!calSel) calSel = Q.todayKey();
    var y = calM.y, m = calM.m, first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), today = Q.todayKey();
    var h = '<div class="card" style="padding:12px 10px"><div class="row"><button class="act" data-cm="-1" aria-label="Bulan sebelumnya">‹</button><div style="text-align:center"><div style="font-family:var(--title);font-size:28px;line-height:1">' + BULAN[m] + ' ' + y + '</div><div class="hint" style="margin:2px 0 0">' + esc(hijriHeader(y, m)) + '</div></div><button class="act" data-cm="1" aria-label="Bulan berikutnya">›</button></div>' +
      '<div class="calgrid">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x, i) { return '<div class="cdh' + (i > 4 ? ' we' : '') + '">' + x + '</div>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<div></div>';
    for (var dd = 1; dd <= days; dd++) {
      var d = new Date(y, m, dd), k = ymd(d), L = LIBUR[k], H = hj(d), cls = 'cd' + (isWeekend(d) ? ' we' : '') + (L ? (L[0] === 'l' ? ' ln' : ' cb') : '') + (k === today ? ' td' : '') + (k === calSel ? ' sel' : '');
      var dueN = T.items.filter(function (x) { return !x.done && x.due === k; }).length;
      h += '<button class="' + cls + '" data-cd="' + k + '"><b>' + dd + '</b><small>' + (H ? H.d : '') + '</small>' + (dd === 17 && isWorkday(d) ? '<i class="kp">K</i>' : '') + (dueN ? '<i class="dot"></i>' : '') + '</button>';
    }
    h += '</div><div class="legend"><span><i class="lg ln"></i>Libur nasional</span><span><i class="lg cb"></i>Cuti bersama</span><span><i class="lg we"></i>Sabtu–Minggu</span><span><i class="kp">K</i> Korpri</span><span><i class="dot"></i> Ada tugas</span></div>' +
      '<div class="acts" style="justify-content:center"><button class="act" data-cm="0">Hari ini</button></div></div>';
    var sd = parse(calSel), SL = LIBUR[calSel], SH = hj(sd), tasks = T.items.filter(function (x) { return x.due === calSel; }), dr = dressFor(sd);
    h += '<div class="card"><div style="font-family:var(--title);font-size:24px">' + tgl(sd) + '</div>' + (SH ? '<div class="hint" style="margin:0">' + SH.d + ' ' + HBULAN[SH.m - 1] + ' ' + SH.y + ' H</div>' : '') +
      (SL ? '<div><span class="tag' + (SL[0] === 'c' ? ' dash' : '') + '">' + (SL[0] === 'l' ? 'Libur nasional' : 'Cuti bersama') + '</span> ' + esc(SL[1]) + '</div>' : isWeekend(sd) ? '<div>Libur akhir pekan</div>' : '<div>Hari kerja</div>') +
      (isWorkday(sd) ? '<div><b>Seragam:</b> ' + (dr ? esc(dr) : '<span class="hint">belum diisi untuk hari ' + HARI[sd.getDay()] + '</span>') + '</div>' : '') +
      (tasks.length ? '<div><b>Tugas:</b><br>' + tasks.map(function (x) { return (x.done ? '✓ ' : '• ') + esc(x.text); }).join('<br>') + '</div>' : '') +
      '<div class="acts"><button class="act" data-kaltask="1">+ Tugas di tanggal ini</button></div></div>';
    h += '<div class="card"><details><summary style="font-size:17px"><b>Seragam per hari</b> (isi sendiri)</summary><div class="hint">Tanggal 17 otomatis Korpri bila jatuh di hari kerja.</div>' +
      [1, 2, 3, 4, 5].map(function (i) { return '<label class="row" style="gap:8px;margin-top:8px"><span style="width:64px">' + HARI[i] + '</span><input data-dress="' + i + '" value="' + esc(st.dress[i] || '') + '" placeholder="mis. Khaki" style="flex:1;min-height:42px;font-size:16px;border:1.5px solid var(--line);border-radius:var(--sk);background:transparent;padding:0 10px"></label>'; }).join('') +
      '<div class="acts"><button class="act pri" id="dressSave">Simpan seragam</button></div></details></div>';
    h += '<div class="card"><details><summary style="font-size:17px"><b>Pengingat di Google Calendar</b> (.ics)</summary>' +
      '<div class="hint">QR membuat file kalender. Impor file ini sekali di Google Calendar; tidak ada biaya dan tidak ada data yang dikirim ke mana pun.</div>' +
      '<div class="section" style="padding:12px 0 4px">Absen kantor</div>' +
      timeRow('masuk', 'Masuk (Sen–Jum)') + timeRow('pulang', 'Pulang (Sen–Kam)') + timeRow('pulangJumat', 'Pulang (Jumat)') +
      '<div class="hint">Libur nasional dan cuti bersama sampai akhir 2027 otomatis dilewati.</div>' +
      '<div class="acts"><button class="act pri" data-ics="absen">Unduh absen.ics</button></div>' +
      '<div class="section" style="padding:12px 0 4px">Waktu shalat</div><div class="hint" style="margin:0">Bulan ini dan bulan depan, untuk lokasi jadwal shalatmu. Unduh lagi tiap awal bulan.</div>' +
      '<div class="acts"><button class="act pri" data-ics="shalat">Unduh shalat.ics</button></div>' +
      '<div class="section" style="padding:12px 0 4px">Ringkasan Jumat</div>' + timeRow('ringkas', 'Setiap Jumat') +
      '<div class="acts"><button class="act pri" data-ics="ringkas">Unduh ringkasan-jumat.ics</button></div>' +
      '<div class="hint"><b>Cara impor:</b> buka calendar.google.com di laptop → Setelan → <i>Tambahkan kalender → Buat kalender baru</i> (mis. "QR Absen", "QR Shalat") → <i>Impor &amp; ekspor</i> → pilih file dan kalender tujuannya. Lalu di setelan kalender itu, atur <i>Notifikasi acara</i> menjadi 0 menit, karena Google Calendar biasanya tidak membawa pengingat dari file yang diimpor.</div></details></div>';
    h += '<div class="hint" style="padding:0 4px">Data libur: SKB 3 Menteri 2026 (Desember 2026) dan SKB 3 Menteri Nomor 1205, 3, 2 Tahun 2026 (tahun 2027). Tanggal Ramadan, Idulfitri, dan Iduladha tetap mengikuti Keputusan Menteri Agama. Tanggal hijriah memakai kalender Umm al-Qura di HP, bisa berbeda satu hari dengan penetapan Kemenag.' + (ymd(first) < LIBUR_DARI || ymd(first) > LIBUR_SAMPAI ? ' <b>Bulan ini di luar rentang data libur.</b>' : '') + '</div>';
    h += '<div class="acts" style="padding:0 4px"><button class="act" data-go="ringkas">Ringkasan minggu ini</button></div>';
    $('kalBody').innerHTML = h;
  }
  function timeRow(k, label) { return '<label class="row" style="gap:8px;margin-top:6px"><span>' + label + '</span><input type="time" data-abs="' + k + '" value="' + esc(st.absen[k]) + '" style="min-height:42px;font-size:16px;border:1.5px solid var(--line);border-radius:var(--sk);background:transparent;padding:0 8px"></label>'; }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#kalBody')) return; var b;
    if ((b = e.target.closest('[data-cm]'))) { var v = +b.dataset.cm; if (!v) { var n = new Date(); calM = {y: n.getFullYear(), m: n.getMonth()}; calSel = Q.todayKey(); } else { var d = new Date(calM.y, calM.m + v, 1); calM = {y: d.getFullYear(), m: d.getMonth()}; } renderKal(); return; }
    if ((b = e.target.closest('[data-cd]'))) { calSel = b.dataset.cd; renderKal(); return; }
    if (e.target.id === 'dressSave') { document.querySelectorAll('[data-dress]').forEach(function (i) { st.dress[i.dataset.dress] = i.value.trim(); }); Q.saveState(); Q.toast('Seragam disimpan'); renderKal(); return; }
    if (e.target.closest('[data-kaltask]')) { var t = prompt('Tugas untuk ' + tgl(parse(calSel)) + ':'); if (t && t.trim()) { addTask(t.trim(), isWorkday(parse(calSel)) ? 'kantor' : 'pribadi', calSel); Q.toast('Tugas ditambahkan'); renderKal(); } return; }
    if ((b = e.target.closest('[data-ics]'))) { document.querySelectorAll('[data-abs]').forEach(function (i) { if (/^\d\d:\d\d$/.test(i.value)) st.absen[i.dataset.abs] = i.value; }); Q.saveState(); makeIcs(b.dataset.ics, b); return; }
  });

  /* =================== .ics =================== */
  var VTZ = ['BEGIN:VTIMEZONE', 'TZID:Asia/Jakarta', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:WIB', 'END:STANDARD', 'END:VTIMEZONE'];
  function icsEsc(s) { return String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
  function fold(line) { var out = [], s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); } out.push(s); return out.join('\r\n'); }
  function dt(d, hm) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + hm.replace(':', '') + '00'; }
  function stamp() { var d = new Date(); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z'; }
  function cal(name, events) {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Quiet Room//QR//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEsc(name), 'X-WR-TIMEZONE:Asia/Jakarta'].concat(VTZ);
    events.forEach(function (ev) {
      L.push('BEGIN:VEVENT', 'UID:' + ev.uid, 'DTSTAMP:' + stamp(), 'DTSTART;TZID=Asia/Jakarta:' + ev.start, 'DURATION:' + (ev.dur || 'PT5M'), 'SUMMARY:' + icsEsc(ev.title));
      if (ev.rrule) L.push('RRULE:' + ev.rrule);
      (ev.exdate || []).forEach(function (x) { L.push('EXDATE;TZID=Asia/Jakarta:' + x); });
      if (ev.desc) L.push('DESCRIPTION:' + icsEsc(ev.desc));
      L.push('TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(ev.title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
    });
    L.push('END:VCALENDAR'); return L.map(fold).join('\r\n') + '\r\n';
  }
  function firstOn(days) { var d = new Date(); d.setHours(0, 0, 0, 0); for (var i = 0; i < 8; i++) { var x = addDays(d, i); if (days.indexOf(x.getDay()) >= 0) return x; } return d; }
  function exFor(days, hm) { return Object.keys(LIBUR).filter(function (k) { var d = parse(k); return k >= Q.todayKey() && days.indexOf(d.getDay()) >= 0; }).map(function (k) { return dt(parse(k), hm); }); }
  var UNTIL = '20271231T165959Z';
  function absenIcs() {
    var a = st.absen, wk = [1, 2, 3, 4, 5], mt = [1, 2, 3, 4], fr = [5];
    return cal('QR Absen', [
      {uid: 'absen-masuk@quietroom', title: 'Absen masuk', start: dt(firstOn(wk), a.masuk), rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=' + UNTIL, exdate: exFor(wk, a.masuk), desc: 'Pengingat absen masuk dari Quiet Room.'},
      {uid: 'absen-pulang@quietroom', title: 'Absen pulang', start: dt(firstOn(mt), a.pulang), rrule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH;UNTIL=' + UNTIL, exdate: exFor(mt, a.pulang), desc: 'Pengingat absen pulang (Senin–Kamis) dari Quiet Room.'},
      {uid: 'absen-pulang-jumat@quietroom', title: 'Absen pulang', start: dt(firstOn(fr), a.pulangJumat), rrule: 'FREQ=WEEKLY;BYDAY=FR;UNTIL=' + UNTIL, exdate: exFor(fr, a.pulangJumat), desc: 'Pengingat absen pulang (Jumat) dari Quiet Room.'}]);
  }
  function ringkasIcs() { return cal('QR Ringkasan Jumat', [{uid: 'ringkasan-jumat@quietroom', title: 'Ringkasan minggu di Quiet Room', start: dt(firstOn([5]), st.absen.ringkas), dur: 'PT15M', rrule: 'FREQ=WEEKLY;BYDAY=FR;UNTIL=' + UNTIL, desc: 'Buka Quiet Room → Kalender → Ringkasan minggu ini.'}]); }
  var PN = [['subuh', 'Subuh'], ['dzuhur', 'Zuhur'], ['ashar', 'Asar'], ['maghrib', 'Magrib'], ['isya', 'Isya']];
  function shalatIcs() {
    if (!Q.monthPrayers) return Promise.reject(new Error('jadwal belum siap'));
    var n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), 1), b = new Date(n.getFullYear(), n.getMonth() + 1, 1);
    return Promise.all([Q.monthPrayers(a.getFullYear(), a.getMonth() + 1), Q.monthPrayers(b.getFullYear(), b.getMonth() + 1)]).then(function (ms) {
      var ev = [], today = Q.todayKey(), srcs = {};
      ms.forEach(function (M) { srcs[M.src] = 1; M.days.forEach(function (r) { if (r.date < today) return; var d = parse(r.date);
        PN.forEach(function (p) { if (r.times[p[0]]) ev.push({uid: 'shalat-' + r.date + '-' + p[0] + '@quietroom', title: (p[0] === 'dzuhur' && d.getDay() === 5 ? 'Zuhur / Jumat' : p[1]) + ' ' + r.times[p[0]], start: dt(d, r.times[p[0]]), dur: 'PT10M', desc: M.src + ' · ' + M.place}); }); }); });
      return {text: cal('QR Shalat', ev), n: ev.length, src: Object.keys(srcs).join(' / ')};
    });
  }
  function deliver(name, text) {
    var blob = new Blob([text], {type: 'text/calendar'}), file = null;
    try { file = new File([blob], name, {type: 'text/calendar'}); } catch (e) {}
    var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
    Q.lastIcs = {name: name, text: text};
    if (file && navigator.canShare && navigator.canShare({files: [file]})) {
      setTimeout(function () { if (confirm(name + ' sudah diunduh. Bagikan juga (misalnya kirim ke email sendiri supaya mudah dibuka di laptop)?')) navigator.share({files: [file], title: name}).catch(function () {}); }, 400);
    }
  }
  function makeIcs(kind, btn) {
    if (kind === 'absen') { deliver('qr-absen.ics', absenIcs()); Q.toast('absen.ics diunduh'); return; }
    if (kind === 'ringkas') { deliver('qr-ringkasan-jumat.ics', ringkasIcs()); Q.toast('ringkasan-jumat.ics diunduh'); return; }
    var old = btn.textContent; btn.textContent = 'Menyiapkan jadwal…';
    shalatIcs().then(function (r) { btn.textContent = old; deliver('qr-shalat.ics', r.text); Q.toast(r.n + ' waktu shalat · ' + r.src); }).catch(function (e) { btn.textContent = old; Q.toast('Gagal: ' + e.message); });
  }
  Q.ics = {absen: absenIcs, ringkas: ringkasIcs, shalat: shalatIcs};

  /* =================== RINGKASAN MINGGUAN =================== */
  function weekStart(d) { var x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
  function weekKey(d) { return ymd(weekStart(d || new Date())); }
  function summaryReady(d) { d = d || new Date(); var g = d.getDay(); return g === 6 || g === 0 || (g === 5 && d.getHours() * 60 + d.getMinutes() >= 990); }
  function weekData() {
    var s = weekStart(new Date()), e = addDays(s, 7), ks = [], o = {fokus: 0, fokusN: 0, qOk: 0, dzP: 0, dzS: 0, en: 0, tahajud: 0};
    for (var i = 0; i < 7; i++) { var dd = addDays(s, i); if (dd > new Date()) break; ks.push(ymd(dd)); }
    ks.forEach(function (k) { var d = st.days[k] || {}; o.fokus += d.fokus || 0; o.fokusN += d.fokusN || 0; var t = Q.targets(k); if (t[0][1]) o.qOk++; if ((d.dz || {}).pagi) o.dzP++; if ((d.dz || {}).petang) o.dzS++; if ((d.dz || {}).tahajud) o.tahajud++;
      o.en += ['structure', 'written', 'reading', 'vocab'].reduce(function (a, t2) { return a + (((d.ans || {})[t2] || [0, 0])[1]); }, 0); });
    var P = Q.pikiranItems ? Q.pikiranItems() : [], inW = function (t) { return t >= s.getTime() && t < e.getTime(); };
    var pw = P.filter(function (x) { return inW(x.created); }), bins = {}; pw.forEach(function (x) { bins[x.bin] = (bins[x.bin] || 0) + 1; });
    var moods = {}; pw.forEach(function (x) { if (x.mood) moods[x.mood] = (moods[x.mood] || 0) + 1; });
    var cb = P.filter(function (x) { return x.cbt && inW(x.cbt.at || x.sortedAt || x.created); }), drop = cb.filter(function (x) { return x.cbt.i1 != null && x.cbt.i2 != null; });
    var avgDrop = drop.length ? Math.round(drop.reduce(function (a, x) { return a + (x.cbt.i1 - x.cbt.i2); }, 0) / drop.length) : null;
    var done = T.items.filter(function (x) { return x.done && inW(x.doneAt || 0); }), open = T.items.filter(function (x) { return !x.done; });
    return {s: s, days: ks.length, o: o, pikir: pw.length, bins: bins, moods: moods, cbt: cb.length, avgDrop: avgDrop,
      doneK: done.filter(function (x) { return x.label === 'kantor'; }).length, doneP: done.filter(function (x) { return x.label !== 'kantor'; }).length,
      openN: open.length, late: open.filter(function (x) { return x.due && x.due < Q.todayKey(); }).length, nextWeek: open.filter(function (x) { return x.due && x.due >= ymd(e) && x.due < ymd(addDays(e, 7)); })};
  }
  function summaryText(w, r) {
    var s = w.s, e = addDays(s, 6);
    return 'Ringkasan mingguku (' + s.getDate() + ' ' + BULAN[s.getMonth()] + ' – ' + e.getDate() + ' ' + BULAN[e.getMonth()] + ' ' + e.getFullYear() + '), dari aplikasi Quiet Room:\n' +
      '- Pikiran ditulis: ' + w.pikir + ' (kerjakan ' + (w.bins.kerjakan || 0) + ', pelajari ' + (w.bins.pelajari || 0) + ', simpan ' + (w.bins.simpan || 0) + ', lepaskan ' + (w.bins.lepaskan || 0) + ', belum dipilah ' + (w.bins.baru || 0) + ')\n' +
      '- Penanda rasa: ringan ' + (w.moods.ringan || 0) + ', biasa ' + (w.moods.biasa || 0) + ', berat ' + (w.moods.berat || 0) + '\n' +
      '- Timbang ulang: ' + w.cbt + (w.avgDrop != null ? ' (rata-rata intensitas turun ' + w.avgDrop + ' poin)' : '') + '\n' +
      '- Tugas selesai: kantor ' + w.doneK + ', pribadi ' + w.doneP + '; masih terbuka ' + w.openN + ' (lewat tenggat ' + w.late + ')\n' +
      '- Fokus: ' + w.o.fokus + ' menit dalam ' + w.o.fokusN + ' sesi\n' +
      '- Target Qur\'an tercapai ' + w.o.qOk + ' dari ' + w.days + ' hari; dzikir pagi ' + w.o.dzP + ', petang ' + w.o.dzS + ', shalat malam ' + w.o.tahajud + '; latihan English ' + w.o.en + ' soal\n' +
      (r.baik ? '- Yang berjalan baik: ' + r.baik + '\n' : '') + (r.depan ? '- Fokus minggu depan: ' + r.depan + '\n' : '') +
      '\nTolong bantu aku melihat pola dari ringkasan ini dan beri 2–3 saran kecil yang realistis untuk minggu depan. Jangan menghakimi.';
  }
  function renderRingkas() {
    var w = weekData(), k = weekKey(), r = st.weekly[k] = st.weekly[k] || {}, ready = summaryReady();
    if (ready && !r.seen) { r.seen = Date.now(); Q.saveState(); }
    var s = w.s, e = addDays(s, 6), stat = function (n, t) { return '<div class="stat"><div class="n">' + n + '</div><div class="t">' + t + '</div></div>'; };
    var h = '<div class="hint" style="padding:0 4px;margin:0">' + s.getDate() + ' ' + BULAN[s.getMonth()] + ' – ' + e.getDate() + ' ' + BULAN[e.getMonth()] + ' ' + e.getFullYear() + (ready ? '' : ' · minggu masih berjalan, ringkasan lengkap tersedia Jumat sore pukul 16.30') + '</div>' +
      '<div class="stats">' + stat(w.pikir, 'pikiran ditulis') + stat(w.cbt, 'timbang ulang') + stat(w.doneK + w.doneP, 'tugas selesai') + stat(w.o.fokus, 'menit fokus') + '</div>' +
      '<div class="card"><div><b>Pikiran</b>: kerjakan ' + (w.bins.kerjakan || 0) + ' · pelajari ' + (w.bins.pelajari || 0) + ' · simpan ' + (w.bins.simpan || 0) + ' · lepaskan ' + (w.bins.lepaskan || 0) + ' · belum dipilah ' + (w.bins.baru || 0) + '</div>' +
      '<div><b>Rasa</b>: ringan ' + (w.moods.ringan || 0) + ' · biasa ' + (w.moods.biasa || 0) + ' · berat ' + (w.moods.berat || 0) + (w.avgDrop != null ? '<br>Setelah ditimbang ulang, intensitas perasaan turun rata-rata <b>' + w.avgDrop + '</b> poin.' : '') + '</div>' +
      '<div><b>Tugas</b>: selesai kantor ' + w.doneK + ', pribadi ' + w.doneP + '. Masih terbuka ' + w.openN + (w.late ? ', <b>' + w.late + ' lewat tenggat</b>' : '') + '.</div>' +
      (w.nextWeek.length ? '<div><b>Tenggat minggu depan</b>:<br>' + w.nextWeek.map(function (x) { return '• ' + esc(x.text) + ' (' + esc(shortDate(x.due)) + ')'; }).join('<br>') + '</div>' : '') +
      '<div><b>Ibadah &amp; belajar</b>: target Qur\'an ' + w.o.qOk + '/' + w.days + ' hari · dzikir pagi ' + w.o.dzP + ' · petang ' + w.o.dzS + ' · shalat malam ' + w.o.tahajud + ' · English ' + w.o.en + ' soal</div></div>' +
      '<div class="card"><label class="lbl" for="rkBaik">Satu hal yang berjalan baik minggu ini</label><textarea id="rkBaik" rows="2">' + esc(r.baik || '') + '</textarea>' +
      '<label class="lbl" for="rkDepan">Satu hal yang ingin kujaga atau perbaiki minggu depan</label><textarea id="rkDepan" rows="2">' + esc(r.depan || '') + '</textarea>' +
      '<div class="acts"><button class="act pri" id="rkSave">Simpan catatan</button><button class="act" data-rkai="gemini">Bahas di Gemini</button><button class="act" data-rkai="claude">Bahas di Claude</button></div>' +
      '<div class="hint">Tombol "Bahas" menyalin ringkasan berupa angka dan catatanmu di atas (bukan isi pikiran) lalu membuka Gemini atau Claude. Tempel sendiri di sana.</div></div>';
    $('rkBody').innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#rkBody')) return; var b, k = weekKey(), r = st.weekly[k] = st.weekly[k] || {};
    if (e.target.id === 'rkSave' || (b = e.target.closest('[data-rkai]'))) {
      r.baik = $('rkBaik').value.trim(); r.depan = $('rkDepan').value.trim(); Q.saveState();
      if (!b) { Q.toast('Catatan minggu ini disimpan'); return; }
      var txt = summaryText(weekData(), r), url = b.dataset.rkai === 'claude' ? 'https://claude.ai/new' : 'https://gemini.google.com/app';
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { Q.toast('Ringkasan disalin. Tempel di ' + (b.dataset.rkai === 'claude' ? 'Claude' : 'Gemini') + '.'); }, function () { prompt('Salin teks ini:', txt); }).then(function () { window.open(url, '_blank', 'noopener'); });
    }
  });
  Q.weekData = weekData; Q.summaryReady = summaryReady;
  Q.calDay = function (d) { var k = ymd(d), L = LIBUR[k], H = hj(d); return {key: k, libur: L ? {jenis: L[0], nama: L[1]} : null, weekend: isWeekend(d), workday: isWorkday(d), dress: dressFor(d), hijri: H, hijriText: H ? H.d + ' ' + HBULAN[H.m - 1] + ' ' + H.y + ' H' : '', due: T.items.filter(function (x) { return !x.done && x.due === k; }).length}; };
  Q.taskDone = function (id) { var x = taskById(id); if (!x) return; x.done = !x.done; x.doneAt = x.done ? Date.now() : null; if (x.done) { var d = Q.day(); d.tugas = (d.tugas || 0) + 1; Q.saveState(); } tsave(); };

  /* =================== beranda & jalur =================== */
  function banner() {
    var hb = $('homeBody'); if (!hb) return; var old = hb.querySelector('.wkbanner'); if (old) old.remove();
    var r = st.weekly[weekKey()] || {}, html = '';
    if (summaryReady() && !r.seen) html = '<button class="card wkbanner" data-go="ringkas" style="border-style:dashed;margin:0 16px 10px;width:auto"><b>Ringkasan minggu ini sudah siap</b><span class="hint" style="margin:0">Lihat sebentar apa yang sudah kamu jalani minggu ini.</span></button>';
    else if (st.fk.run) html = '<button class="card wkbanner" data-go="fokus" style="margin:0 16px 10px;width:auto"><b>Sesi fokus sedang berjalan</b><span class="hint" style="margin:0">Ketuk untuk kembali.</span></button>';
    if (!html) return; var bar = hb.querySelector('.homebar'); var div = document.createElement('div'); div.innerHTML = html;
    if (bar && bar.nextSibling) hb.insertBefore(div.firstChild, bar.nextSibling); else hb.insertBefore(div.firstChild, hb.firstChild);
  }
  var origHome = Q.onShow.home; Q.onShow.home = function () { if (origHome) origHome(); banner(); };
  Q.onShow.tugas = renderTugas; Q.onShow.fokus = function () { renderFokus(); if (st.fk.run && !st.fk.run.paused) lockScreen(true); };
  Q.onShow.kalender = renderKal; Q.onShow.ringkas = renderRingkas;
  if (st.fk.run && !st.fk.run.paused) schedule();
})();
