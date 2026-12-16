/* Quiet Room — Sudoku harian. Satu teka-teki per hari untuk tiap tingkat; tingkat dipilih sendiri. Dibuat di HP dari tanggal, jadi tanpa internet. */
(function () {
  var Q = window.QR, st = Q.st, $ = function (id) { return document.getElementById(id); };
  var KEY = 'quietroom.sudoku.v1', S = Q.readJSON(KEY, {diff: 'mudah', boards: {}, done: {}});
  function save() { Q.writeJSON(KEY, S); }
  var LV = [['mudah', 'Mudah', 40], ['sedang', 'Sedang', 32], ['sulit', 'Sulit', 26]];

  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function ok(g, i, v) { var r = Math.floor(i / 9), c = i % 9, br = r - r % 3, bc = c - c % 3; for (var k = 0; k < 9; k++) { if (g[r * 9 + k] === v || g[k * 9 + c] === v || g[(br + Math.floor(k / 3)) * 9 + bc + k % 3] === v) return false; } return true; }
  function fill(g, r) { var i = g.indexOf(0); if (i < 0) return true; var ns = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], r); for (var k = 0; k < 9; k++) { if (ok(g, i, ns[k])) { g[i] = ns[k]; if (fill(g, r)) return true; g[i] = 0; } } return false; }
  function count(g, lim) {
    var best = -1, bc = 10;
    for (var i = 0; i < 81; i++) if (!g[i]) { var n = 0; for (var v = 1; v <= 9; v++) if (ok(g, i, v)) n++; if (n < bc) { bc = n; best = i; if (!n) return 0; } }
    if (best < 0) return 1; var tot = 0;
    for (var v2 = 1; v2 <= 9 && tot < lim; v2++) if (ok(g, best, v2)) { g[best] = v2; tot += count(g, lim - tot); g[best] = 0; }
    return tot;
  }
  var memo = {};
  function puzzle(date, diff) {
    var k = date + ':' + diff; if (memo[k]) return memo[k];
    var r = rng(hash('quietroom-sudoku-' + k)), sol = new Array(81).fill(0); fill(sol, r);
    var p = sol.slice(), target = (LV.filter(function (x) { return x[0] === diff; })[0] || LV[0])[2], order = shuffle(Array.from({length: 81}, function (_, i) { return i; }), r), clues = 81;
    for (var n = 0; n < order.length && clues > target; n++) { var i = order[n], keep = p[i]; p[i] = 0; if (count(p.slice(), 2) !== 1) p[i] = keep; else clues--; }
    return (memo[k] = {sol: sol, giv: p, clues: clues});
  }
  Q.sudokuPuzzle = puzzle;

  var sel = -1;
  function board() { var k = Q.todayKey() + ':' + S.diff, P = puzzle(Q.todayKey(), S.diff); if (!S.boards[k]) S.boards[k] = P.giv.slice(); return {k: k, P: P, cur: S.boards[k]}; }
  function conflicts(g) { var bad = {}; for (var i = 0; i < 81; i++) { var v = g[i]; if (!v) continue; g[i] = 0; if (!ok(g, i, v)) bad[i] = 1; g[i] = v; } return bad; }
  function render() {
    var B = board(), cur = B.cur, giv = B.P.giv, bad = conflicts(cur.slice()), sv = sel >= 0 ? cur[sel] : 0, done = !!S.done[B.k];
    var left = cur.filter(function (x) { return !x; }).length;
    var h = '<div class="card" style="padding:12px 10px"><div class="chips" style="justify-content:center">' + LV.map(function (l) { var dk = Q.todayKey() + ':' + l[0]; return '<button class="chip' + (S.diff === l[0] ? ' on' : '') + '" data-sdiff="' + l[0] + '">' + (S.done[dk] ? '✓ ' : '') + l[1] + '</button>'; }).join('') + '</div>' +
      '<div class="sdk" role="grid" aria-label="Papan sudoku">';
    for (var i = 0; i < 81; i++) {
      var r = Math.floor(i / 9), c = i % 9, g = giv[i] > 0, v = cur[i];
      var rel = sel >= 0 && (Math.floor(sel / 9) === r || sel % 9 === c || (Math.floor(sel / 27) === Math.floor(i / 27) && Math.floor((sel % 9) / 3) === Math.floor(c / 3)));
      var cls = 'sc' + (g ? ' g' : '') + (i === sel ? ' s' : rel ? ' r' : '') + (v && v === sv && i !== sel ? ' m' : '') + (bad[i] && !g ? ' x' : '') + (c % 3 === 2 && c < 8 ? ' br' : '') + (r % 3 === 2 && r < 8 ? ' bb' : '');
      h += '<button class="' + cls + '" data-sc="' + i + '" aria-label="Baris ' + (r + 1) + ' kolom ' + (c + 1) + (v ? ', ' + v : ', kosong') + '">' + (v || '') + '</button>';
    }
    h += '</div>';
    if (done) h += '<div style="text-align:center;font-family:var(--title);font-size:28px">Selesai. Bagus sekali.</div><div class="hint" style="text-align:center;margin:0">Teka-teki baru tersedia besok. Masih bisa mencoba tingkat lain hari ini.</div>';
    else {
      var cnt = {}; cur.forEach(function (x) { if (x) cnt[x] = (cnt[x] || 0) + 1; });
      h += '<div class="pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (n) { return '<button data-sn="' + n + '"' + (cnt[n] >= 9 ? ' class="full"' : '') + '>' + n + '</button>'; }).join('') + '<button data-sn="0" aria-label="Hapus angka">⌫</button></div>' +
        '<div class="row"><span class="hint" style="margin:0">' + left + ' kotak lagi' + (Object.keys(bad).length ? ' · ada angka yang bentrok' : '') + '</span><button class="act" data-sreset="1">Ulang dari awal</button></div>';
    }
    h += '</div><div class="hint" style="padding:0 4px">Isi setiap baris, kolom, dan kotak 3×3 dengan angka 1–9 tanpa ada yang sama. Angka yang bentrok ditandai.</div>';
    $('sdBody').innerHTML = h;
  }
  function put(n) {
    var B = board(); if (sel < 0 || B.P.giv[sel] || S.done[B.k]) return; B.cur[sel] = n; save();
    if (B.cur.every(function (x, i) { return x === B.P.sol[i]; })) { S.done[B.k] = Date.now(); save(); var d = Q.day(); d.sudoku = (d.sudoku || 0) + 1; Q.saveState(); sel = -1; Q.toast('Sudoku ' + S.diff + ' hari ini selesai'); }
    render();
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#sdBody')) return; var b;
    if ((b = e.target.closest('[data-sdiff]'))) { S.diff = b.dataset.sdiff; sel = -1; save(); render(); return; }
    if ((b = e.target.closest('[data-sc]'))) { sel = +b.dataset.sc; render(); return; }
    if ((b = e.target.closest('[data-sn]'))) { put(+b.dataset.sn); return; }
    if (e.target.closest('[data-sreset]')) { if (!confirm('Kosongkan semua isianmu di teka-teki ini?')) return; var B = board(); S.boards[B.k] = B.P.giv.slice(); save(); sel = -1; render(); return; }
  });
  document.addEventListener('keydown', function (e) { if (Q.state().view !== 'sudoku' || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (/^[1-9]$/.test(e.key)) put(+e.key); else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') put(0); });
  // bersihkan papan lama (lebih dari 7 hari)
  (function () { var lim = Q.todayKey(new Date(Date.now() - 7 * 864e5)); Object.keys(S.boards).forEach(function (k) { if (k.slice(0, 10) < lim) delete S.boards[k]; }); save(); })();
  Q.onShow.sudoku = function () { sel = -1; render(); };
})();
