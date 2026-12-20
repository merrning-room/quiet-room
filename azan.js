/* Quiet Room — pengingat waktu shalat. Muncul saat QR dibuka (setelah sampul) atau saat QR sedang terbuka ketika masuk waktu. Tanpa server. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var FARDHU = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya'];
  var NAMA = {imsak: 'Imsak', subuh: 'Subuh', dhuha: 'Dhuha', dzuhur: 'Zuhur', ashar: 'Asar', maghrib: 'Magrib', isya: 'Isya'};
  st.shDis = st.shDis || [];
  function pad(n) { return String(n).padStart(2, '0'); }
  function toMin(hm) { var p = String(hm || '').split(':'); return p.length < 2 ? null : (+p[0]) * 60 + (+p[1]); }
  function times() { var t = Q.prayerToday && Q.prayerToday(); return t && t.times && t.times.subuh ? t : null; }
  function dayKey(off) { var d = new Date(); d.setDate(d.getDate() + (off || 0)); return Q.todayKey(d); }
  function marks(k) { var d = st.days[k] = st.days[k] || {sec: 0, ans: {}, spk: [0, 0]}; d.sh = d.sh || {}; return d.sh; }
  Q.shalatMarks = function (k) { return (st.days[k || Q.todayKey()] || {}).sh || {}; };
  Q.shalatCount = function (k) { var m = Q.shalatMarks(k); return FARDHU.filter(function (x) { return m[x]; }).length; };

  /* waktu yang sedang berjalan: {k, day, start, info} */
  function current() {
    var T = times(); if (!T) return null; var t = T.times, d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    var W = [['imsak', 'imsak', 'subuh'], ['subuh', 'subuh', 'terbit'], ['dhuha', 'dhuha', 'dzuhur'], ['dzuhur', 'dzuhur', 'ashar'], ['ashar', 'ashar', 'maghrib'], ['maghrib', 'maghrib', 'isya']];
    for (var i = 0; i < W.length; i++) { var a = toMin(t[W[i][1]]), b = toMin(t[W[i][2]]); if (a != null && b != null && m >= a && m < b) return {k: W[i][0], day: dayKey(0), start: t[W[i][1]]}; }
    if (m >= toMin(t.isya)) return {k: 'isya', day: dayKey(0), start: t.isya};
    if (m < toMin(t.imsak || t.subuh)) return {k: 'isya', day: dayKey(-1), start: t.isya, kemarin: true};
    return null;
  }
  function unmarked(cur) {
    var T = times(); if (!T) return []; var t = T.times, d = new Date(), m = d.getHours() * 60 + d.getMinutes(), k = dayKey(0), mk = marks(k), out = [];
    var ends = {subuh: 'terbit', dzuhur: 'ashar', ashar: 'maghrib', maghrib: 'isya'};
    Object.keys(ends).forEach(function (p) { var e = toMin(t[ends[p]]); if (e != null && m >= e && !mk[p] && !(cur && cur.k === p) && st.shDis.indexOf(k + ':' + p) < 0) out.push(p); });
    return out;
  }
  function ago(hm) { var a = toMin(hm), d = new Date(), m = d.getHours() * 60 + d.getMinutes(); if (a == null) return ''; var x = m - a; if (x < 0) x += 1440; if (x < 1) return 'baru saja'; var h = Math.floor(x / 60), mm = x % 60; return (h ? h + ' jam ' : '') + (mm ? mm + ' menit ' : '') + 'yang lalu'; }

  var later = false, lastKey = '';
  function el() { var e = $('azan'); if (!e) { e = document.createElement('div'); e.id = 'azan'; e.className = 'azan'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-live', 'polite'); document.body.appendChild(e); } return e; }
  function hide() { var e = $('azan'); if (e) e.classList.remove('show'); }
  function render(live) {
    if (Q.coverIsOpen && Q.coverIsOpen()) return;
    var cur = current(), T = times(); if (!T) return;
    var ck = cur ? cur.day + ':' + cur.k : '', mk = cur ? marks(cur.day) : {};
    var showCur = cur && !mk[cur.k] && st.shDis.indexOf(ck) < 0;
    var un = unmarked(cur);
    if (later && !live) { hide(); return; }
    var syk = Q.syukurPopupHTML ? Q.syukurPopupHTML() : '';
    if (!showCur && !un.length && !syk) { hide(); return; }
    var h = '';
    if (showCur) {
      var fard = FARDHU.indexOf(cur.k) >= 0, info = cur.k === 'imsak';
      h += '<div class="azt">' + (info ? 'Waktu Imsak' : cur.k === 'dhuha' ? 'Waktu Dhuha' : 'Sudah masuk waktu ' + NAMA[cur.k]) + '</div>' +
        '<div class="hint" style="margin:0"><span class="hl">' + esc(cur.start) + '</span> · ' + ago(cur.start) + (cur.kemarin ? ' (Isya semalam)' : '') + (info ? ' · Subuh ' + esc(T.times.subuh) : '') + ' · ' + esc(T.place || '') + '</div>' +
        '<div class="acts">' + (info ? '' : '<button class="act pri" data-shmark="' + cur.day + ':' + cur.k + '">' + (fard ? 'Sudah shalat' : 'Sudah dhuha') + '</button>') +
        (fard ? '<button class="act" data-shlater="1">Nanti</button>' : '') + '<button class="act" data-shdis="' + ck + '">Tutup</button></div>';
    }
    if (un.length) h += '<div class="azun"><span class="hint" style="margin:0">Belum ditandai hari ini:</span> ' + un.map(function (p) { return '<button class="chip" data-shmark="' + dayKey(0) + ':' + p + '">✓ ' + NAMA[p] + '</button>'; }).join('') + (showCur ? '' : '<button class="chip" data-shdisall="1">Tutup</button>') + '</div>';
    h += syk;
    var e = el(); e.innerHTML = h; e.classList.add('show');
    if (live && Q.chime) Q.chime();
  }
  Q.afterCover = function () { later = false; var c = current(); lastKey = c ? c.day + ':' + c.k : ''; render(false); };
  setInterval(function () {
    if (document.hidden) return; var c = current(), k = c ? c.day + ':' + c.k : '';
    if (k && k !== lastKey) { var first = !lastKey; lastKey = k; if (!first && c.k !== 'dhuha') { later = false; render(true); } }
  }, 30000);
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-shmark]'))) { var p = b.dataset.shmark.split(':'); marks(p[0])[p[1]] = Date.now(); Q.saveState(); Q.toast(NAMA[p[1]] + ' ditandai. Semoga diterima.'); render(false); if (Q.state().view === 'shalat') checklist(); return; }
    if (e.target.closest('[data-shlater]')) { later = true; hide(); return; }
    if ((b = e.target.closest('[data-shdis]'))) { st.shDis.push(b.dataset.shdis); trim(); Q.saveState(); render(false); return; }
    if (e.target.closest('[data-shdisall]')) { unmarked(current()).forEach(function (p) { st.shDis.push(dayKey(0) + ':' + p); }); trim(); Q.saveState(); hide(); return; }
    if ((b = e.target.closest('[data-shtog]'))) { var q = b.dataset.shtog.split(':'), m = marks(q[0]); if (m[q[1]]) delete m[q[1]]; else m[q[1]] = Date.now(); Q.saveState(); checklist(); var az = $('azan'); if (az && az.classList.contains('show')) render(false); return; }
  });
  function trim() { var lim = dayKey(-2); st.shDis = st.shDis.filter(function (x) { return x.slice(0, 10) >= lim; }); }

  /* checklist di halaman Shalat */
  function checklist() {
    var b = $('shBody'); if (!b) return; var old = $('shCheck'); if (old) old.remove(); var k = dayKey(0), m = marks(k);
    var c = document.createElement('div'); c.className = 'card'; c.id = 'shCheck';
    c.innerHTML = Q.head('Shalat hari ini', 0, '<span>' + Q.shalatCount(k) + '/5</span>') + '<div class="chips">' + FARDHU.concat(['dhuha']).map(function (p) { return '<button class="chip' + (m[p] ? ' on' : '') + '" data-shtog="' + k + ':' + p + '">' + (m[p] ? '✓ ' : '') + NAMA[p] + '</button>'; }).join('') + '</div><div class="hint" style="margin:0">Ketuk untuk menandai atau membatalkan. Dhuha dicatat sebagai tambahan, tidak masuk hitungan 5 waktu.</div>';
    var first = b.querySelector('.card'); if (first && first.nextSibling) b.insertBefore(c, first.nextSibling); else b.appendChild(c);
  }
  var origSh = Q.onShow.shalat; Q.onShow.shalat = function () { if (origSh) origSh(); checklist(); setTimeout(checklist, 900); };
  Q.shalatChecklist = checklist;
  var shb = $('shBody'); if (shb && window.MutationObserver) new MutationObserver(function () { if (!$('shCheck') && shb.querySelector('.card')) checklist(); }).observe(shb, {childList: true});
  setTimeout(function () { if (!(Q.coverIsOpen && Q.coverIsOpen())) Q.afterCover(); }, 2500);
})();
