/* Quiet Room — Mood. Tiga cara mencatat (Wajah, Peta rasa, Cuaca hati), boleh berkali-kali sehari, tanpa pengingat. Data hanya di HP. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var KEY = 'quietroom.mood.v1', M = Q.readJSON(KEY, {items: [], words: [], mode: 'wajah', dis: ''});
  function save() { Q.writeJSON(KEY, M); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var L = 'var(--line)';
  var COL = ['', '#C9B3C4', '#E4D5DF', '#EFE6D2', '#D5E2CC', '#B5CBA6'];
  var FACE = [null, ['Berat sekali', 'M15 34c4-5 14-5 18 0', '<path d="M15 18l4 2M33 18l-4 2" stroke="' + L + '" stroke-width="2.2" stroke-linecap="round"/><path d="M16.5 22v2M31.5 22v2" stroke="' + L + '" stroke-width="2.6" stroke-linecap="round"/>'],
    ['Kurang baik', 'M16 33c4-3 12-3 16 0'], ['Biasa', 'M16 31h16'], ['Baik', 'M16 29c4 4 12 4 16 0'],
    ['Senang sekali', 'M14 27c4 8 16 8 20 0z', '<path d="M14 21c1.5-3 4.5-3 6 0M28 21c1.5-3 4.5-3 6 0" stroke="' + L + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>']];
  function face(v, s) { var f = FACE[v]; s = s || 46; return '<svg viewBox="0 0 48 48" width="' + s + '" height="' + s + '" aria-hidden="true"><path d="M24 4.5c10.5-.4 19.6 8.6 19.3 19.6-.3 10.8-9 19.2-19.6 19-10.7-.2-19.2-8.9-19-19.6C4.9 13 13.4 4.8 24 4.5z" fill="' + COL[v] + '" stroke="' + L + '" stroke-width="2"/>' + (f[2] || '<path d="M16.5 19.5v2.5M31.5 19.5v2.5" stroke="' + L + '" stroke-width="2.6" stroke-linecap="round"/>') + '<path d="' + f[1] + '" fill="none" stroke="' + L + '" stroke-width="2.2" stroke-linecap="round"/></svg>'; }
  var WX = [['badai', 'badai', 1], ['hujan', 'hujan', 1.5], ['gerimis', 'gerimis', 2], ['berawan', 'berawan', 3], ['cerahberawan', 'cerah berawan', 4], ['pelangi', 'pelangi', 4], ['cerah', 'cerah', 5], ['merpati', 'merpati', 5]];
  function wxVal(k) { var w = WX.filter(function (x) { return x[0] === k; })[0]; return w ? w[2] : 3; }
  function wxName(k) { var w = WX.filter(function (x) { return x[0] === k; })[0]; return w ? w[1] : k; }
  function wx(k, s) {
    s = s || 44; var sun = function (x, y) { var r = '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#F5E3B3" stroke="' + L + '" stroke-width="2"/>'; [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]].forEach(function (c) { r += '<path d="M' + (x + 12.5 * c[0]).toFixed(1) + ' ' + (y + 12.5 * c[1]).toFixed(1) + 'l' + (3 * c[0]).toFixed(1) + ' ' + (3 * c[1]).toFixed(1) + '" stroke="' + L + '" stroke-width="2" stroke-linecap="round"/>'; }); return r; };
    var cloud = function (x, y, f) { return '<path d="M' + (x - 12) + ' ' + (y + 8) + 'h24a7 7 0 0 0 0-14 9 9 0 0 0-17-2 6 6 0 0 0-7 16z" fill="' + f + '" stroke="' + L + '" stroke-width="2" stroke-linejoin="round"/>'; };
    var drops = function (n) { var r = ''; for (var i = 0; i < n; i++) r += '<path d="M' + (14 + i * 7) + ' 36l-2 6" stroke="#7E9AA6" stroke-width="2.2" stroke-linecap="round"/>'; return r; };
    var g = {cerah: sun(24, 24), cerahberawan: sun(18, 17) + cloud(28, 28, '#fff'), berawan: cloud(24, 24, '#E8E6EE'), gerimis: cloud(24, 22, '#E1E4EC') + drops(2), hujan: cloud(24, 22, '#D3D9E8') + drops(4),
      badai: cloud(24, 20, '#C9C6D6') + '<path d="M25 30l-5 8h5l-3 7" fill="none" stroke="' + L + '" stroke-width="2.2" stroke-linejoin="round"/>',
      pelangi: ['#F0CFCF', '#F5E3B3', '#D3E3CC', '#CFE3EA'].map(function (c, i) { return '<path d="M' + (8 + i * 3) + ' 36a' + (16 - i * 3) + ' ' + (16 - i * 3) + ' 0 0 1 ' + (32 - i * 6) + ' 0" fill="none" stroke="' + c + '" stroke-width="3.2" stroke-linecap="round"/>'; }).join('') + '<path d="M6 37h36" stroke="' + L + '" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="2 3"/>',
      merpati: '<circle cx="24" cy="24" r="17" fill="#EDE6F3"/><path d="M7 27c6-.5 10 1.5 13 4 2.5-6.5 9-11.5 17-12.5-3 3-4.6 6-5.4 9.8 3.8.2 6.6 1.8 8.4 4-5 1-8.6.2-11.6-1.6-3 5-9 8-15.6 7 2-2 2.8-4 2.6-6.2-3.8-.3-6.6-2-8.4-4.5z" fill="#fff" stroke="' + L + '" stroke-width="2" stroke-linejoin="round"/><path d="M20 31c3-1 6-3 8-6" fill="none" stroke="' + L + '" stroke-width="1.5" stroke-linecap="round"/><circle cx="35.6" cy="26.6" r="1.1" fill="' + L + '"/>'};
    return '<svg viewBox="0 0 48 48" width="' + s + '" height="' + s + '" aria-hidden="true">' + (g[k] || '') + '</svg>';
  }
  var BASE = ['tenang', 'senang', 'syukur', 'lega', 'lelah', 'cemas', 'sedih', 'kesal', 'bingung', 'rindu'], SEBAB = ['kerja', 'keluarga', 'kesehatan', 'ibadah', 'tidur', 'uang', 'teman', 'lainnya'];
  var QUAD = {tl: ['tegang', 'gelisah', 'kesal', 'cemas'], tr: ['semangat', 'senang', 'syukur', 'antusias'], bl: ['sedih', 'lelah', 'kecewa', 'kesepian'], br: ['tenang', 'lega', 'santai', 'damai']};
  function quad(x, y) { return (y < .5 ? 't' : 'b') + (x < .5 ? 'l' : 'r'); }
  function valLabel(v) { return v <= 1.5 ? 'berat sekali' : v <= 2.4 ? 'kurang baik' : v < 3.5 ? 'biasa' : v < 4.5 ? 'baik' : 'senang sekali'; }
  function icon(x, s) { if (x.mode === 'cuaca') return wx(x.wx, s); if (x.mode === 'peta') return '<svg viewBox="0 0 48 48" width="' + (s || 44) + '" height="' + (s || 44) + '"><rect x="5" y="5" width="38" height="38" rx="6" fill="#FFFDF8" stroke="' + L + '" stroke-width="1.6"/><path d="M24 5v38M5 24h38" stroke="' + L + '" stroke-width="1" stroke-dasharray="2 3"/><circle cx="' + (5 + 38 * x.x).toFixed(1) + '" cy="' + (5 + 38 * x.y).toFixed(1) + '" r="4.5" fill="' + COL[Math.round(x.val)] + '" stroke="' + L + '" stroke-width="1.8"/></svg>'; return face(Math.round(x.val), s); }
  function dayAvg(k) { var it = M.items.filter(function (x) { return ymd(new Date(x.t)) === k; }); if (!it.length) return null; return it.reduce(function (a, x) { return a + x.val; }, 0) / it.length; }
  function colFor(v) { return v == null ? '' : COL[Math.max(1, Math.min(5, Math.round(v)))]; }
  /* hari rendah berturut-turut: hari tanpa catatan dilewati */
  function lowStreak() {
    var days = {}; M.items.forEach(function (x) { var k = ymd(new Date(x.t)); (days[k] = days[k] || []).push(x.val); });
    var ks = Object.keys(days).sort().reverse(), n = 0, last = '';
    for (var i = 0; i < ks.length; i++) { var a = days[ks[i]].reduce(function (p, c) { return p + c; }, 0) / days[ks[i]].length; if (a <= 2) { if (!n) last = ks[i]; n++; } else break; }
    return {n: n, last: last, startKey: n ? ks[n - 1] : ''};
  }
  var cur = null, calM = null, calSel = null;
  function addEntry(o) { o.id = 'm' + Date.now().toString(36); o.t = Date.now(); o.words = []; o.note = ''; M.items.unshift(o); M.mode = o.mode; save(); cur = o.id; var d = Q.day(); d.mood = (d.mood || 0) + 1; Q.saveState(); Q.toast('Tersimpan. Mau cerita sedikit? Boleh juga dilewati.'); render(); }
  function entry(id) { return M.items.filter(function (x) { return x.id === id; })[0]; }
  function hm(t) { var d = new Date(t); return pad(d.getHours()) + '.' + pad(d.getMinutes()); }
  function detail(x) {
    var sug = x.mode === 'peta' ? QUAD[quad(x.x, x.y)].concat(BASE.filter(function (w) { return QUAD[quad(x.x, x.y)].indexOf(w) < 0; }).slice(0, 4)) : BASE;
    var all = sug.concat(SEBAB, M.words).filter(function (w, i, a) { return a.indexOf(w) === i; });
    x.words.forEach(function (w) { if (all.indexOf(w) < 0) all.push(w); });
    return '<div class="card mdet"><div class="row"><span>' + icon(x, 34) + '</span><span style="flex:1"><b>' + hm(x.t) + '</b> · ' + (x.mode === 'cuaca' ? wxName(x.wx) : valLabel(x.val)) + (x.en != null ? ' · energi ' + (x.en > .66 ? 'tinggi' : x.en < .34 ? 'rendah' : 'sedang') : '') + '</span></div>' +
      '<textarea id="mNote" rows="3" placeholder="Mau cerita sedikit? (boleh kosong)">' + esc(x.note || '') + '</textarea>' +
      '<div class="sg chips">' + all.map(function (w) { return '<button class="chip' + (x.words.indexOf(w) >= 0 ? ' on' : '') + '" data-mw="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') + '<button class="chip" data-mwadd="1">+ kata sendiri</button></div>' +
      '<div class="acts"><button class="act pri" data-mdone="1">Selesai</button><button class="act" data-mdel="1">Hapus catatan ini</button></div></div>';
  }
  function render() {
    var b = $('mdBody'); if (!b) return; var mode = M.mode || 'wajah', h = '';
    var ls = lowStreak();
    if (ls.n >= 3 && M.dis !== ls.startKey) h += '<div class="card" style="border-style:dashed"><b>Beberapa hari ini terasa berat</b><div>Mau coba timbang ulang satu pikiran, atau bicara dengan orang yang kamu percaya? Kalau terus berlanjut, psikolog bisa membantu.</div>' + (function () { var j = Q.syukurRandom ? Q.syukurRandom(false) : null; return j ? '<div class="hint" style="margin:6px 0 0">Dari toples syukurmu: <span class="hl">' + esc(j.t) + '</span></div>' : ''; })() + '<div class="acts"><button class="act pri" data-go="pikiran">Timbang ulang pikiran</button><button class="act" data-mdis="' + ls.startKey + '">Tutup</button></div></div>';
    var x = cur ? entry(cur) : null;
    if (x) h += detail(x);
    else {
      h += '<div class="card"><div class="chips">' + [['wajah', 'Wajah'], ['peta', 'Peta rasa'], ['cuaca', 'Cuaca hati']].map(function (m) { return '<button class="chip' + (mode === m[0] ? ' on' : '') + '" data-mmode="' + m[0] + '">' + m[1] + '</button>'; }).join('') + '</div>';
      if (mode === 'wajah') h += '<div style="font-family:var(--title);font-size:24px">Lagi terasa gimana?</div><div class="faces">' + [1, 2, 3, 4, 5].map(function (v) { return '<button class="fc" data-mface="' + v + '" aria-label="' + FACE[v][0] + '">' + face(v) + '<span>' + FACE[v][0] + '</span></button>'; }).join('') + '</div>';
      else if (mode === 'peta') h += '<div style="font-family:var(--title);font-size:24px">Ketuk di mana rasamu sekarang</div><div class="mpeta" id="mPeta" role="button" aria-label="Peta rasa: kiri tidak nyaman, kanan nyaman, atas bertenaga, bawah lemas">' +
        '<i class="ax v"></i><i class="ax h"></i><span class="q tl">tegang · gelisah</span><span class="q tr">semangat · senang</span><span class="q bl">sedih · lelah</span><span class="q br">tenang · lega</span><span class="e t">↑ bertenaga</span><span class="e b">↓ lemas</span><span class="e l">← tidak nyaman</span><span class="e r">nyaman →</span></div>';
      else h += '<div style="font-family:var(--title);font-size:24px">Cuaca hatimu?</div><div class="wxg">' + WX.map(function (w) { return '<button class="fc" data-mwx="' + w[0] + '">' + wx(w[0]) + '<span>' + w[1] + '</span></button>'; }).join('') + '</div>';
      h += '<div class="hint" style="margin:0">Satu ketukan langsung tersimpan. Boleh dicatat kapan saja, berkali-kali.</div></div>';
    }
    var tk = Q.todayKey(), today = M.items.filter(function (y) { return ymd(new Date(y.t)) === tk; });
    if (today.length) h += '<div class="section" style="padding:6px 4px 0">Hari ini</div><div class="card">' + today.map(function (y) { return '<button class="mentry" data-medit="' + y.id + '">' + icon(y, 40) + '<span><b>' + hm(y.t) + '</b> · ' + (y.mode === 'cuaca' ? wxName(y.wx) : valLabel(y.val)) + (y.words.length ? '<br><span class="hint" style="margin:0">' + esc(y.words.join(', ')) + '</span>' : '') + (y.note ? '<br><span class="hint" style="margin:0">' + esc(y.note.slice(0, 90)) + '</span>' : '') + '</span></button>'; }).join('') + '<div class="hint" style="margin:0">Rata-rata hari ini: ' + (Math.round(dayAvg(tk) * 10) / 10).toString().replace('.', ',') + ' dari 5</div></div>';
    h += calendar();
    b.innerHTML = h;
  }
  function calendar() {
    var n = new Date(); if (!calM) calM = {y: n.getFullYear(), m: n.getMonth()};
    var y = calM.y, m = calM.m, first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), tk = Q.todayKey();
    var BUL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var h = '<div class="card"><div class="row"><button class="act" data-mcm="-1" aria-label="Bulan sebelumnya">‹</button><span style="font-family:var(--title);font-size:24px">' + BUL[m] + ' ' + y + '</span><button class="act" data-mcm="1" aria-label="Bulan berikutnya">›</button></div><div class="mgrid">' + ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(function (x) { return '<div class="mh">' + x + '</div>'; }).join('');
    for (var i = 0; i < lead; i++) h += '<div></div>';
    var words = {}, cnt = 0;
    for (var d = 1; d <= days; d++) { var k = y + '-' + pad(m + 1) + '-' + pad(d), a = dayAvg(k); h += '<button class="md' + (k === tk ? ' today' : '') + (k === calSel ? ' sel' : '') + '" data-mday="' + k + '" style="' + (a != null ? 'background:' + colFor(a) : '') + '">' + d + '</button>'; }
    M.items.forEach(function (x) { var dd = new Date(x.t); if (dd.getFullYear() === y && dd.getMonth() === m) { cnt++; x.words.forEach(function (w) { words[w] = (words[w] || 0) + 1; }); } });
    var top = Object.keys(words).sort(function (a, b) { return words[b] - words[a]; }).slice(0, 3);
    h += '</div><div class="legend" style="margin-top:8px">' + [1, 2, 3, 4, 5].map(function (v) { return '<span><i class="lg" style="background:' + COL[v] + ';border-color:' + COL[v] + '"></i>' + ['', 'berat sekali', 'kurang', 'biasa', 'baik', 'senang'][v] + '</span>'; }).join('') + '<span>polos = tidak dicatat</span></div>' +
      '<div class="hint">' + (cnt ? cnt + ' catatan bulan ini' + (top.length ? '; paling sering: <b>' + top.map(esc).join('</b>, <b>') + '</b>' : '') + '.' : 'Belum ada catatan bulan ini.') + '</div>';
    if (calSel) { var its = M.items.filter(function (x) { return ymd(new Date(x.t)) === calSel; }); h += '<div class="section" style="padding:8px 0 0">' + calSel.split('-').reverse().join('/') + '</div>' + (its.length ? its.map(function (yv) { return '<button class="mentry" data-medit="' + yv.id + '">' + icon(yv, 34) + '<span><b>' + hm(yv.t) + '</b> · ' + (yv.mode === 'cuaca' ? wxName(yv.wx) : valLabel(yv.val)) + (yv.words.length ? ' · ' + esc(yv.words.join(', ')) : '') + (yv.note ? '<br><span class="hint" style="margin:0">' + esc(yv.note) + '</span>' : '') + '</span></button>'; }).join('') : '<div class="hint" style="margin:0">Tidak ada catatan.</div>'); }
    return h + '</div>';
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#mdBody')) return; var b, x = cur ? entry(cur) : null;
    if ((b = e.target.closest('[data-mmode]'))) { M.mode = b.dataset.mmode; save(); render(); return; }
    if ((b = e.target.closest('[data-mface]'))) { addEntry({mode: 'wajah', val: +b.dataset.mface, en: null}); return; }
    if ((b = e.target.closest('[data-mwx]'))) { addEntry({mode: 'cuaca', wx: b.dataset.mwx, val: wxVal(b.dataset.mwx), en: null}); return; }
    if ((b = e.target.closest('#mPeta'))) { var r = b.getBoundingClientRect(), px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); addEntry({mode: 'peta', x: px, y: py, val: Math.round((1 + 4 * px) * 10) / 10, en: Math.round((1 - py) * 100) / 100}); return; }
    if ((b = e.target.closest('[data-mw]')) && x) { var w = b.dataset.mw, i = x.words.indexOf(w); if (i >= 0) x.words.splice(i, 1); else x.words.push(w); x.note = $('mNote').value; save(); render(); return; }
    if (e.target.closest('[data-mwadd]') && x) { var nw = (prompt('Kata perasaan atau penyebab:') || '').trim().toLowerCase().slice(0, 24); if (!nw) return; if (M.words.indexOf(nw) < 0 && BASE.indexOf(nw) < 0 && SEBAB.indexOf(nw) < 0) M.words.push(nw); if (x.words.indexOf(nw) < 0) x.words.push(nw); x.note = $('mNote').value; save(); render(); return; }
    if (e.target.closest('[data-mdone]') && x) { x.note = $('mNote').value.trim(); save(); cur = null; render(); return; }
    if (e.target.closest('[data-mdel]') && x) { if (!confirm('Hapus catatan mood ini?')) return; M.items = M.items.filter(function (y) { return y.id !== x.id; }); save(); cur = null; render(); return; }
    if ((b = e.target.closest('[data-medit]'))) { cur = b.dataset.medit; render(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-mcm]'))) { var dd = new Date(calM.y, calM.m + +b.dataset.mcm, 1); calM = {y: dd.getFullYear(), m: dd.getMonth()}; calSel = null; render(); return; }
    if ((b = e.target.closest('[data-mday]'))) { calSel = calSel === b.dataset.mday ? null : b.dataset.mday; render(); return; }
    if ((b = e.target.closest('[data-mdis]'))) { M.dis = b.dataset.mdis; save(); render(); return; }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'mNote' && cur) { var x = entry(cur); if (x) { x.note = e.target.value; clearTimeout(window.__mnt); window.__mnt = setTimeout(save, 500); } } });
  Q.moodWeek = function (s, e) {
    var it = M.items.filter(function (x) { return x.t >= s && x.t < e; }), w = {};
    it.forEach(function (x) { x.words.forEach(function (y) { w[y] = (w[y] || 0) + 1; }); });
    return {n: it.length, avg: it.length ? Math.round(it.reduce(function (a, x) { return a + x.val; }, 0) / it.length * 10) / 10 : null, top: Object.keys(w).sort(function (a, b) { return w[b] - w[a]; }).slice(0, 3)};
  };
  Q.moodToday = function () { var tk = Q.todayKey(), it = M.items.filter(function (x) { return ymd(new Date(x.t)) === tk; }); return {n: it.length, avg: it.length ? Math.round(it.reduce(function (a, x) { return a + x.val; }, 0) / it.length * 10) / 10 : null}; };
  Q.onShow.mood = function () { cur = null; calSel = null; render(); };
})();
