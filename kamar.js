/* Quiet Room — Rehat: Rapikan kamar. Seret barang ke mana saja (tampak depan). Tanpa skor, tanpa timer.
   Gambar: dibuat pengguna dengan Gemini, disimpan di folder kamar/ (tidak diambil dari internet). */
(function () {
  var Q = window.QR, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var KEY = 'quietroom.kamar.v1';
  /* w = lebar barang dalam % lebar kamar; wall = menempel di dinding (tidak jatuh) */
  var ITEMS = {
    buku: {n: 'Tumpukan buku', w: 13}, bantal: {n: 'Bantal', w: 11}, gelas: {n: 'Segelas air', w: 4.6}, baju: {n: 'Kemeja terlipat', w: 9},
    sajadah: {n: 'Sajadah', w: 15}, jam: {n: 'Jam dinding', w: 8, wall: true}, tanaman: {n: 'Tanaman pot', w: 9.5}, mukena: {n: 'Mukena terlipat', w: 10.5}
  };
  var START = ['buku', 'bantal', 'gelas', 'baju', 'sajadah'];
  /* hadiah koleksi: tidak ada hukuman, barang yang didapat tidak hilang */
  var REWARD = [{id: 'jam', why: 'syukur', n: 7, txt: '7 hari mengisi syukur'}, {id: 'tanaman', why: 'syukur', n: 14, txt: '14 hari mengisi syukur'}, {id: 'mukena', why: 'rapi', n: 1, txt: 'menyelesaikan kamar pertama kali'}];
  /* permukaan (y = garis atas permukaan, x0..x1) dalam pecahan gambar kamar1 */
  var SURF = [[0.338, 0.07, 0.30], [0.438, 0.07, 0.30], [0.667, 0.05, 0.19], [0.655, 0.33, 0.67], [0.645, 0.23, 0.33], [0.303, 0.715, 0.94], [0.578, 0.43, 0.60]];
  var FLOOR = [0.80, 0.97];
  var S = Q.readJSON(KEY, null);
  if (!S) S = {owned: START.slice(), pos: {}, z: 1, snap: true, done: 0, newIds: []};
  function save() { Q.writeJSON(KEY, S); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function mess(id) { return {x: rnd(8, 92), y: rnd(FLOOR[0] + 0.03, FLOOR[1]) * 100, r: Math.round(rnd(-18, 18)), z: S.z++}; }
  function messAll() { S.pos = {}; S.owned.forEach(function (id) { S.pos[id] = mess(id); }); save(); }
  if (!Object.keys(S.pos).length) messAll();
  Q.kamarReward = function (why, n) {
    REWARD.forEach(function (r) {
      if (r.why === why && n >= r.n && S.owned.indexOf(r.id) < 0) { S.owned.push(r.id); S.newIds.push(r.id); save(); Q.toast('Barang baru di laci kamar: ' + ITEMS[r.id].n); }
    });
  };
  function snapY(x, y) { /* jatuh ke permukaan pertama di bawah titik lepas; lantai: tetap */
    var fx = x / 100, fy = y / 100; if (fy >= FLOOR[0]) return Math.min(y, FLOOR[1] * 100);
    var best = null; SURF.forEach(function (s) { if (fx >= s[1] && fx <= s[2] && s[0] >= fy - 0.02 && (best === null || s[0] < best)) best = s[0]; });
    return (best === null ? FLOOR[0] + 0.02 : best) * 100;
  }
  var sel = null, drag = null;
  function itemHTML(id) {
    var p = S.pos[id], it = ITEMS[id];
    return '<img class="kmi' + (sel === id ? ' sel' : '') + '" data-km="' + id + '" src="kamar/' + id + '.webp" alt="' + esc(it.n) + '" draggable="false" style="left:' + p.x + '%;top:' + p.y + '%;width:' + it.w + '%;z-index:' + (p.z || 1) + ';transform:translate(-50%,-100%) rotate(' + (p.r || 0) + 'deg)">';
  }
  function render() {
    var b = $('kmBody'); if (!b) return;
    var on = S.owned.filter(function (id) { return S.pos[id]; }), laci = S.owned.filter(function (id) { return !S.pos[id]; });
    var h = '<div class="kmstage" id="kmStage"><img class="kmbg" src="kamar/kamar1.webp" alt="Kamar tidur, tampak depan" draggable="false">' + on.map(itemHTML).join('') + '</div>';
    h += '<div class="kmbar">' + (sel ? '<span class="hint" style="margin:0">' + esc(ITEMS[sel].n) + '</span><button class="chip" data-kmrot="-12">↺</button><button class="chip" data-kmrot="12">↻</button><button class="chip" data-kmlaci="1">Ke laci</button><button class="chip" data-kmsel="">Selesai</button>' : '<span class="hint" style="margin:0">Seret barang ke mana saja. Ketuk barang untuk memutar atau menyimpannya.</span>') + '</div>';
    h += '<div class="card"><b>Laci koleksi</b>' + (laci.length ? '<div class="kmlaci">' + laci.map(function (id) { return '<button class="kmslot" data-kmput="' + id + '" aria-label="Taruh ' + esc(ITEMS[id].n) + '"><img src="kamar/' + id + '.webp" alt="">' + (S.newIds.indexOf(id) >= 0 ? '<i>baru</i>' : '') + '</button>'; }).join('') + '</div>' : '<div class="hint" style="margin:0">Semua barangmu sudah di kamar.</div>') +
      '<div class="hint" style="margin:6px 0 0">Barang berikutnya: ' + (REWARD.filter(function (r) { return S.owned.indexOf(r.id) < 0; }).map(function (r) { return esc(ITEMS[r.id].n) + ' (' + r.txt + ')'; }).join(' · ') || 'semua sudah kamu dapat') + '</div></div>';
    h += '<div class="acts"><button class="act pri" data-kmdone="1">Sudah rapi</button><button class="act" data-kmmess="1">Berantakkan lagi</button><button class="chip' + (S.snap ? ' on' : '') + '" data-kmsnap="1">' + (S.snap ? '✓ ' : '') + 'Menempel ke permukaan</button></div><div id="kmMsg"></div>';
    b.innerHTML = h;
  }
  function stagePt(e) { var r = $('kmStage').getBoundingClientRect(); return {x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100}; }
  document.addEventListener('pointerdown', function (e) {
    var im = e.target.closest && e.target.closest('#kmStage [data-km]'); if (!im) return;
    e.preventDefault(); var id = im.dataset.km, p = S.pos[id], pt = stagePt(e);
    drag = {id: id, el: im, dx: pt.x - p.x, dy: pt.y - p.y, moved: false, sx: e.clientX, sy: e.clientY};
    p.z = S.z++; im.style.zIndex = p.z; im.classList.add('drag');
    try { im.setPointerCapture(e.pointerId); } catch (x) {}
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag) return; var pt = stagePt(e), p = S.pos[drag.id];
    if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 6) drag.moved = true;
    p.x = Math.max(3, Math.min(97, pt.x - drag.dx)); p.y = Math.max(8, Math.min(99, pt.y - drag.dy));
    drag.el.style.left = p.x + '%'; drag.el.style.top = p.y + '%';
  });
  function end() {
    if (!drag) return; var d = drag, p = S.pos[d.id]; drag = null; d.el.classList.remove('drag');
    if (!d.moved) { sel = sel === d.id ? null : d.id; render(); return; }
    if (S.snap && !ITEMS[d.id].wall) { p.y = snapY(p.x, p.y); d.el.style.transition = 'top .25s ease-in'; d.el.style.top = p.y + '%'; setTimeout(function () { d.el.style.transition = ''; }, 300); }
    if (Q.paperSound) try { Q.paperSound(false); } catch (x) {}
    save();
  }
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#kmBody')) return; var b;
    if ((b = e.target.closest('[data-kmput]'))) { var id = b.dataset.kmput; S.pos[id] = {x: 50, y: ITEMS[id].wall ? 30 : 88, r: 0, z: S.z++}; S.newIds = S.newIds.filter(function (x) { return x !== id; }); sel = id; save(); render(); return; }
    if ((b = e.target.closest('[data-kmrot]')) && sel) { S.pos[sel].r = ((S.pos[sel].r || 0) + (+b.dataset.kmrot)); save(); render(); return; }
    if (e.target.closest('[data-kmlaci]') && sel) { delete S.pos[sel]; sel = null; save(); render(); return; }
    if ((b = e.target.closest('[data-kmsel]'))) { sel = null; render(); return; }
    if (e.target.closest('[data-kmsnap]')) { S.snap = !S.snap; save(); render(); return; }
    if (e.target.closest('[data-kmmess]')) { if (!confirm('Berantakkan lagi semua barang di kamar?')) return; sel = null; S.pos = {}; S.owned.forEach(function (id) { S.pos[id] = mess(id); }); save(); render(); return; }
    if (e.target.closest('[data-kmdone]')) { S.done = (S.done || 0) + 1; save(); Q.kamarReward('rapi', S.done); sel = null; render(); var m = $('kmMsg'); if (m) m.innerHTML = '<div class="card" style="text-align:center"><div style="font-family:var(--title);font-size:26px">Kamar yang rapi, hati yang lapang.</div><div class="hint" style="margin:0">Tatanannya tersimpan. Kembali kapan saja.</div></div>'; if (Q.chime) try { Q.chime(); } catch (x) {} return; }
  });
  Q.onShow.kamar = function () { sel = null; if (Q.syukurDays) Q.kamarReward('syukur', Q.syukurDays()); render(); };
})();
