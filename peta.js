/* Quiet Room — Peta pikiran. Tanpa AI. Dua tampilan (Peta & Daftar) untuk data yang sama, terhubung dua arah dengan "Lagi mikir apa?", plus peta otomatis "Isi kepalaku". */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var KEY = 'quietroom.peta.v1', P = Q.readJSON(KEY, {maps: [], cur: 'auto', view: 'peta'});
  function save() { Q.writeJSON(KEY, P); }
  function uid() { return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  var BINS = [['kerjakan', 'Kerjakan'], ['pelajari', 'Pelajari'], ['simpan', 'Simpan'], ['baru', 'Belum dipilah'], ['lepaskan', 'Lepaskan']];
  function thoughts() { return Q.pikiranItems ? Q.pikiranItems() : []; }
  function thought(id) { return thoughts().filter(function (x) { return x.id === id; })[0]; }

  /* ---------- model ---------- */
  function newMap(title) { var r = uid(), m = {id: 'm' + Date.now().toString(36), title: title, root: r, nodes: {}, created: Date.now()}; m.nodes[r] = {t: title, p: null, ord: 0}; P.maps.push(m); P.cur = m.id; save(); return m; }
  function autoMap() {
    var m = {id: 'auto', title: 'Isi kepalaku', root: 'r', nodes: {r: {t: 'Isi kepalaku', p: null, ord: 0}}, auto: true}, it = thoughts();
    BINS.forEach(function (b, i) { var list = it.filter(function (x) { return (x.bin || 'baru') === b[0]; }); if (!list.length) return; var bid = 'b-' + b[0]; m.nodes[bid] = {t: b[1] + ' (' + list.length + ')', p: 'r', ord: i, bin: b[0]};
      list.slice(0, 14).forEach(function (x, j) { m.nodes['t-' + x.id] = {pid: x.id, p: bid, ord: j}; });
      if (list.length > 14) m.nodes['more-' + b[0]] = {t: '+' + (list.length - 14) + ' lagi', p: bid, ord: 99, more: true}; });
    return m;
  }
  function curMap() { if (P.cur === 'auto') return autoMap(); return P.maps.filter(function (m) { return m.id === P.cur; })[0] || autoMap(); }
  function text(m, id) { var n = m.nodes[id]; if (!n) return ''; if (n.pid) { var t = thought(n.pid); return t ? t.text : '(pikiran sudah dihapus)'; } return n.t || ''; }
  function setText(m, id, v) { var n = m.nodes[id]; if (!n) return; if (n.pid) { if (Q.updateThought) Q.updateThought(n.pid, v); } else n.t = v; if (id === m.root && !m.auto) m.title = v; save(); }
  function kids(m, id) { return Object.keys(m.nodes).filter(function (k) { return m.nodes[k].p === id; }).sort(function (a, b) { return (m.nodes[a].ord || 0) - (m.nodes[b].ord || 0); }); }
  function addChild(m, pid, txt, link) { var id = uid(), ks = kids(m, pid); m.nodes[id] = {t: link ? '' : txt, pid: link || undefined, p: pid, ord: ks.length ? (m.nodes[ks[ks.length - 1]].ord || 0) + 1 : 0}; save(); return id; }
  function removeNode(m, id) { kids(m, id).forEach(function (k) { removeNode(m, k); }); delete m.nodes[id]; }
  function depthOf(m, id) { var d = 0; while (m.nodes[id] && m.nodes[id].p) { id = m.nodes[id].p; d++; } return d; }

  /* hubungan dua arah */
  Q.mapsForThought = function (tid) { return P.maps.filter(function (m) { return Object.keys(m.nodes).some(function (k) { return m.nodes[k].pid === tid; }); }).map(function (m) { return m.title; }); };
  Q.removeThoughtNodes = function (tid) { P.maps.forEach(function (m) { Object.keys(m.nodes).forEach(function (k) { if (m.nodes[k] && m.nodes[k].pid === tid) removeNode(m, k); }); }); save(); };

  /* ---------- tata letak melingkar ---------- */
  function leafCount(m, id) { var k = kids(m, id); return k.length ? k.reduce(function (a, c) { return a + leafCount(m, c); }, 0) : 1; }
  function layout(m) {
    var pos = {}, R1 = 100, R2 = 88, maxD = 0;
    function place(id, a0, a1, d) {
      maxD = Math.max(maxD, d); var a = (a0 + a1) / 2, r = d === 0 ? 0 : R1 + (d - 1) * R2, n = m.nodes[id];
      pos[id] = {x: r * Math.cos(a) * 1.05 + (n.dx || 0), y: r * Math.sin(a) * 1.25 + (n.dy || 0), a: a, d: d};
      var ks = kids(m, id), tot = ks.reduce(function (s, k) { return s + leafCount(m, k); }, 0), cur = a0;
      ks.forEach(function (k) { var w = (a1 - a0) * leafCount(m, k) / tot; place(k, cur, cur + w, d + 1); cur += w; });
    }
    place(m.root, -Math.PI / 2 - Math.PI, Math.PI / 2, 0);
    return pos;
  }
  function wrap(t, n) { var w = String(t).split(/\s+/), lines = [], l = ''; w.forEach(function (x) { if ((l + ' ' + x).trim().length > n && l) { lines.push(l); l = x; } else l = (l + ' ' + x).trim(); }); if (l) lines.push(l); if (lines.length > 3) { lines = lines.slice(0, 3); lines[2] = lines[2].slice(0, n - 1) + '…'; } return lines.length ? lines : ['']; }
  function bubble(x, y, lines, size, o) {
    var w = Math.max.apply(null, lines.map(function (l) { return l.length; })) * size * .56 + 18, h = lines.length * size * 1.2 + 10, fill = o.root ? 'var(--acc)' : o.branch ? '#FFFDF8' : '#fff', sw = o.sel ? 3 : o.root || o.branch ? 2 : 1.4;
    var s = '<g class="mn" data-nid="' + o.id + '"><path d="M' + (x - w / 2 + 6) + ' ' + (y - h / 2) + 'C' + x + ' ' + (y - h / 2 - 2) + ' ' + (x + w / 2 - 6) + ' ' + (y - h / 2 + 1) + ' ' + (x + w / 2 - 2) + ' ' + (y - h / 2 + 4) + 'C' + (x + w / 2 + 2) + ' ' + y + ' ' + (x + w / 2) + ' ' + (y + h / 2 - 4) + ' ' + (x + w / 2 - 6) + ' ' + (y + h / 2) + 'C' + x + ' ' + (y + h / 2 + 2) + ' ' + (x - w / 2 + 6) + ' ' + (y + h / 2 - 1) + ' ' + (x - w / 2 + 2) + ' ' + (y + h / 2 - 4) + 'C' + (x - w / 2 - 2) + ' ' + y + ' ' + (x - w / 2) + ' ' + (y - h / 2 + 4) + ' ' + (x - w / 2 + 6) + ' ' + (y - h / 2) + 'z" fill="' + fill + '" stroke="' + (o.sel ? 'var(--edge)' : 'var(--line)') + '" stroke-width="' + sw + '"' + (o.link ? ' stroke-dasharray="5 3"' : '') + '/>';
    var y0 = y - (lines.length - 1) * size * 1.2 / 2;
    lines.forEach(function (l, i) { var yy = y0 + i * size * 1.2; if (o.hl) s += '<rect x="' + (x - l.length * size * .28 - 3) + '" y="' + (yy - 1) + '" width="' + (l.length * size * .56 + 6) + '" height="' + (size * .55) + '" fill="var(--acc)" rx="3"/>'; s += '<text x="' + x + '" y="' + (yy + size * .36) + '" text-anchor="middle" font-size="' + size + '" fill="var(--ink)"' + (o.root || o.branch ? ' font-weight="bold"' : '') + '>' + esc(l) + '</text>'; });
    if (o.task) s += '<g transform="translate(' + (x + w / 2 - 3) + ',' + (y - h / 2 - 3) + ')"><rect x="-7" y="-7" width="14" height="14" rx="3" fill="#F6EBC3" stroke="var(--line)" stroke-width="1.2"/><path d="M-3.5 0l2.5 2.5 4-5" fill="none" stroke="var(--line)" stroke-width="1.5"/></g>';
    return s + '</g>';
  }
  var vb = null, sel = null, editing = false, lastPos = null;
  function drawMap(m) {
    var pos = layout(m); lastPos = pos; var xs = [], ys = [];
    Object.keys(pos).forEach(function (k) { xs.push(pos[k].x); ys.push(pos[k].y); });
    var minX = Math.min.apply(null, xs) - 75, maxX = Math.max.apply(null, xs) + 75, minY = Math.min.apply(null, ys) - 36, maxY = Math.max.apply(null, ys) + 36;
    var nn = Object.keys(m.nodes).length;
    if (!vb || vb.map !== m.id || (!vb.user && vb.n !== nn)) { var w = Math.max(280, maxX - minX), h = Math.max(360, maxY - minY); vb = {map: m.id, n: nn, x: (minX + maxX) / 2 - w / 2, y: (minY + maxY) / 2 - h / 2, w: w, h: h}; }
    var lines = '', nodes = '';
    Object.keys(m.nodes).forEach(function (id) {
      var n = m.nodes[id], p = pos[id]; if (!p) return;
      if (n.p && pos[n.p]) { var q = pos[n.p], mx = (p.x + q.x) / 2 + 10 * Math.sin(p.a), my = (p.y + q.y) / 2 - 10 * Math.cos(p.a); lines += '<path d="M' + q.x + ' ' + q.y + 'Q' + mx + ' ' + my + ' ' + p.x + ' ' + p.y + '" fill="none" stroke="' + (p.d > 1 ? 'var(--edge)' : 'var(--line)') + '" stroke-width="' + (p.d > 1 ? 1.5 : 2.2) + '" stroke-linecap="round"/>'; }
      var d = p.d, size = d === 0 ? 17 : d === 1 ? 15 : 13;
      nodes += bubble(p.x, p.y, wrap(text(m, id), d === 0 ? 14 : d === 1 ? 16 : 18), size, {id: id, root: d === 0, branch: d === 1, sel: sel === id, hl: n.hl, task: !!n.task, link: !!n.pid && !m.auto});
    });
    return '<div class="mmwrap"><svg id="mmSvg" viewBox="' + vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h + '" preserveAspectRatio="xMidYMid meet">' + lines + nodes + '</svg>' +
      '<div class="mmzoom"><button data-mz="-1" aria-label="Perkecil">−</button><button data-mz="0" aria-label="Pusatkan">◎</button><button data-mz="1" aria-label="Perbesar">+</button></div></div>';
  }
  function actions(m) {
    if (!sel || !m.nodes[sel]) return '<div class="hint" style="padding:0 4px">' + (m.auto ? 'Peta ini disusun otomatis dari pilahanmu di "Lagi mikir apa?". Ketuk satu pikiran untuk menambahkannya ke peta lain.' : 'Geser satu jari untuk menjelajah, dua jari untuk memperbesar. Ketuk simpul untuk memilih; setelah dipilih, simpul bisa digeser.') + '</div>';
    var n = m.nodes[sel], isRoot = sel === m.root, t = text(m, sel), h = '<div class="card mact"><div class="row"><b style="flex:1">' + esc(t.slice(0, 80)) + '</b>' + (n.pid && !m.auto ? '<span class="tag dash" style="font-size:12px">dari Pikiran</span>' : '') + '</div>';
    if (m.auto) {
      if (n.pid) { var others = P.maps; h += '<div class="hint" style="margin:0">Tambahkan ke peta:</div><div class="chips">' + (others.length ? others.map(function (o) { return '<button class="chip" data-mto="' + o.id + '">' + esc(o.title) + '</button>'; }).join('') : '') + '<button class="chip new" data-mtonew="1">+ Peta baru</button></div><div class="acts"><button class="act" data-go="pikiran">Buka di Pikiran</button></div>'; }
      else h += '<div class="hint" style="margin:0">Kelompok ini mengikuti pilahanmu. Pilah ulang di "Lagi mikir apa?".</div>';
      return h + '</div>';
    }
    if (editing) return h + '<input type="text" id="mmEdit" value="' + esc(t) + '"><div class="acts"><button class="act pri" data-mact="saveedit">Simpan</button><button class="act" data-mact="canceledit">Batal</button></div>' + (n.pid ? '<div class="hint" style="margin:0">Mengubah tulisan ini juga mengubah pikiran aslinya.</div>' : '') + '</div>';
    h += '<div class="acts"><button class="act pri" data-mact="add">+ Cabang</button><button class="act" data-mact="edit">Ubah</button><button class="act" data-mact="hl">' + (n.hl ? 'Hapus stabilo' : 'Stabilo') + '</button>' + (n.task ? '<button class="act" data-go="tugas">Lihat tugas</button>' : '<button class="act" data-mact="task">Jadikan tugas</button>') +
      ((n.dx || n.dy) ? '<button class="act" data-mact="reset">Rapikan posisi</button>' : '') + (isRoot ? '<button class="act" data-mact="delmap">Hapus peta</button>' : '<button class="act" data-mact="del">Hapus</button>') + '</div></div>';
    return h;
  }
  function outline(m) {
    var rows = '';
    (function walk(id, d) { var n = m.nodes[id]; rows += '<div class="olr" style="padding-left:' + (d * 22) + 'px"><span class="olb">' + (d === 0 ? '◉' : d === 1 ? '●' : '·') + '</span><input data-olid="' + id + '" value="' + esc(text(m, id)) + '"' + (m.auto ? ' readonly' : '') + ' class="' + (d < 2 ? 'b' : '') + (n.hl ? ' hlin' : '') + '">' + (n.pid && !m.auto ? '<span class="olk" title="Terhubung dengan Pikiran">↔</span>' : '') + (n.task ? '<span class="olk">☑</span>' : '') + '</div>'; kids(m, id).forEach(function (k) { walk(k, d + 1); }); })(m.root, 0);
    var h = '<div class="card ol">' + rows + (m.auto ? '' : '<div class="acts"><button class="act" data-olact="in">⇥ Masuk</button><button class="act" data-olact="out">⇤ Keluar</button><button class="act" data-olact="up">↑</button><button class="act" data-olact="down">↓</button><button class="act" data-olact="del">Hapus baris</button></div><div class="hint" style="margin:0">Enter untuk baris baru. ⇥ menjadikannya anak cabang dari baris di atasnya. Perubahan langsung terlihat di Peta.</div>') + '</div>';
    return h;
  }
  function pickThoughts(m) {
    if (m.auto) return '';
    var used = {}; Object.keys(m.nodes).forEach(function (k) { if (m.nodes[k].pid) used[m.nodes[k].pid] = 1; });
    var list = thoughts().filter(function (x) { return !used[x.id] && x.bin !== 'lepaskan'; }).slice(0, 8);
    if (!list.length) return '';
    return '<div class="card" style="border-style:dashed"><b>Ambil dari "Lagi mikir apa?"</b><div class="hint" style="margin:0">Jadikan cabang dari ' + (sel && m.nodes[sel] ? '"' + esc(text(m, sel).slice(0, 30)) + '"' : 'topik utama') + ':</div><div class="chips">' + list.map(function (x) { return '<button class="chip" data-mpick="' + x.id + '">' + esc(x.text.slice(0, 50)) + '</button>'; }).join('') + '</div></div>';
  }
  function render() {
    var b = $('ppBody'); if (!b) return; var m = curMap();
    if (sel && !m.nodes[sel]) sel = null;
    var h = '<div class="hscroll" style="padding:0"><button class="chip' + (P.cur === 'auto' ? ' on' : '') + '" data-mmap="auto">Isi kepalaku</button>' + P.maps.map(function (x) { return '<button class="chip' + (P.cur === x.id ? ' on' : '') + '" data-mmap="' + x.id + '">' + esc(x.title) + '</button>'; }).join('') + '<button class="chip new" data-mnew="1">+ Peta baru</button></div>' +
      '<div class="chips"><button class="chip' + (P.view === 'peta' ? ' on' : '') + '" data-mview="peta">Peta</button><button class="chip' + (P.view === 'daftar' ? ' on' : '') + '" data-mview="daftar">Daftar</button></div>';
    if (m.auto && !thoughts().length) h += '<div class="empty">Belum ada pikiran. Tulis dulu di "Lagi mikir apa?", nanti muncul di sini sesuai pilahanmu.</div>';
    else if (P.view === 'peta') h += drawMap(m) + actions(m);
    else h += outline(m);
    h += pickThoughts(m);
    b.innerHTML = h; bindSvg();
  }

  /* ---------- geser, perbesar, pilih ---------- */
  function bindSvg() {
    var svg = $('mmSvg'); if (!svg) return; var pts = {}, start = null, moved = false, dragNode = null, pinch0 = null;
    function toSvg(cx, cy) { var r = svg.getBoundingClientRect(), s = Math.max(vb.w / r.width, vb.h / r.height), ox = (r.width * s - vb.w) / 2, oy = (r.height * s - vb.h) / 2; return {x: vb.x - ox + (cx - r.left) * s, y: vb.y - oy + (cy - r.top) * s, s: s}; }
    function apply() { svg.setAttribute('viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h); }
    svg.addEventListener('pointerdown', function (e) {
      svg.setPointerCapture(e.pointerId); pts[e.pointerId] = {x: e.clientX, y: e.clientY}; var ids = Object.keys(pts);
      if (ids.length === 1) { var g = e.target.closest('[data-nid]'); start = {x: e.clientX, y: e.clientY, vx: vb.x, vy: vb.y, nid: g ? g.dataset.nid : null}; moved = false; var m = curMap(); dragNode = (g && sel === g.dataset.nid && !m.auto && g.dataset.nid !== m.root) ? g.dataset.nid : null; if (dragNode) { var n = m.nodes[dragNode]; start.dx = n.dx || 0; start.dy = n.dy || 0; } }
      else if (ids.length === 2) { var a = pts[ids[0]], b2 = pts[ids[1]]; pinch0 = {d: Math.hypot(a.x - b2.x, a.y - b2.y), w: vb.w, h: vb.h, c: toSvg((a.x + b2.x) / 2, (a.y + b2.y) / 2)}; start = null; }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return; pts[e.pointerId] = {x: e.clientX, y: e.clientY}; var ids = Object.keys(pts);
      if (ids.length === 2 && pinch0) { var a = pts[ids[0]], b2 = pts[ids[1]], k = pinch0.d / Math.max(20, Math.hypot(a.x - b2.x, a.y - b2.y)); zoomTo(pinch0.w * k, pinch0.h * k, pinch0.c); apply(); return; }
      if (!start) return; var dx = e.clientX - start.x, dy = e.clientY - start.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (!moved) return;
      var s = toSvg(0, 0).s;
      if (dragNode) { var m = curMap(), n = m.nodes[dragNode]; n.dx = start.dx + dx * s; n.dy = start.dy + dy * s; var g = svg.querySelector('[data-nid="' + dragNode + '"]'); if (g) g.setAttribute('transform', 'translate(' + ((n.dx - start.dx)) + ',' + ((n.dy - start.dy)) + ')'); }
      else { vb.x = start.vx - dx * s; vb.y = start.vy - dy * s; vb.user = true; apply(); }
    });
    function end(e) {
      delete pts[e.pointerId]; if (Object.keys(pts).length) return; pinch0 = null;
      if (start && !moved) { sel = start.nid && sel !== start.nid ? start.nid : (start.nid ? sel : null); editing = false; render(); }
      else if (dragNode && moved) { save(); render(); }
      start = null; dragNode = null;
    }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('wheel', function (e) { e.preventDefault(); var k = e.deltaY > 0 ? 1.12 : 1 / 1.12; zoomTo(vb.w * k, vb.h * k, toSvg(e.clientX, e.clientY)); apply(); }, {passive: false});
  }
  function zoomTo(w, h, c) { vb.user = true; var minW = 160, maxW = 3000; if (w < minW) { h *= minW / w; w = minW; } if (w > maxW) { h *= maxW / w; w = maxW; } var fx = (c.x - vb.x) / vb.w, fy = (c.y - vb.y) / vb.h; vb.x = c.x - fx * w; vb.y = c.y - fy * h; vb.w = w; vb.h = h; }

  /* ---------- aksi ---------- */
  function focusOl(id) { var f = function () { var i = document.querySelector('[data-olid="' + id + '"]'); if (i && document.activeElement !== i) { i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }; f(); setTimeout(f, 30); }
  var olSel = null;
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#ppBody')) return; var b, m = curMap();
    if ((b = e.target.closest('[data-mmap]'))) { P.cur = b.dataset.mmap; sel = null; editing = false; vb = null; save(); render(); return; }
    if (e.target.closest('[data-mnew]') || e.target.closest('[data-mtonew]')) { var t = (prompt('Judul peta baru:') || '').trim(); if (!t) return; var src = e.target.closest('[data-mtonew]') && sel ? m.nodes[sel] : null; var nm = newMap(t.slice(0, 60)); if (src && src.pid) addChild(nm, nm.root, '', src.pid); sel = null; vb = null; render(); Q.toast('Peta "' + nm.title + '" dibuat'); return; }
    if ((b = e.target.closest('[data-mview]'))) { P.view = b.dataset.mview; save(); render(); return; }
    if ((b = e.target.closest('[data-mz]'))) { var z = +b.dataset.mz; if (!z) vb = null; else zoomTo(vb.w * (z > 0 ? 1 / 1.25 : 1.25), vb.h * (z > 0 ? 1 / 1.25 : 1.25), {x: vb.x + vb.w / 2, y: vb.y + vb.h / 2}); render(); return; }
    if ((b = e.target.closest('[data-mto]'))) { var tm = P.maps.filter(function (x) { return x.id === b.dataset.mto; })[0], n0 = m.nodes[sel]; if (tm && n0 && n0.pid) { var exists = Object.keys(tm.nodes).some(function (k) { return tm.nodes[k].pid === n0.pid; }); if (exists) Q.toast('Pikiran ini sudah ada di peta itu'); else { addChild(tm, tm.root, '', n0.pid); Q.toast('Ditambahkan ke "' + tm.title + '"'); } } return; }
    if ((b = e.target.closest('[data-mpick]'))) { var parent = (P.view === 'peta' ? sel : olSel) || m.root; if (!m.nodes[parent]) parent = m.root; addChild(m, parent, '', b.dataset.mpick); render(); Q.toast('Pikiran dijadikan cabang. Keduanya kini terhubung.'); return; }
    if ((b = e.target.closest('[data-mact]'))) {
      var a = b.dataset.mact, n = m.nodes[sel]; if (!n) return;
      if (a === 'add') { var nid = addChild(m, sel, 'Cabang baru'); sel = nid; editing = true; render(); setTimeout(function () { var i = $('mmEdit'); if (i) { i.focus(); i.select(); } }, 30); return; }
      if (a === 'edit') { editing = true; render(); setTimeout(function () { var i = $('mmEdit'); if (i) i.focus(); }, 30); return; }
      if (a === 'saveedit') { var v = $('mmEdit').value.trim(); if (v) setText(m, sel, v); editing = false; render(); return; }
      if (a === 'canceledit') { editing = false; render(); return; }
      if (a === 'hl') { n.hl = !n.hl; save(); render(); return; }
      if (a === 'task') { if (!Q.addTask) return; var tk = Q.addTask(text(m, sel).slice(0, 200), 'pribadi', ''); n.task = tk.id; save(); render(); Q.toast('Ditambahkan ke Tugas'); return; }
      if (a === 'reset') { delete n.dx; delete n.dy; save(); render(); return; }
      if (a === 'del') { var kc = kids(m, sel).length; if (!confirm(kc ? 'Hapus simpul ini beserta ' + kc + ' cabangnya?' + (n.pid ? ' Pikiran aslinya tetap ada.' : '') : 'Hapus simpul ini?' + (n.pid ? ' Pikiran aslinya tetap ada.' : ''))) return; var pp = n.p; removeNode(m, sel); sel = pp; save(); render(); return; }
      if (a === 'delmap') { if (!confirm('Hapus seluruh peta "' + m.title + '"? Pikiran yang terhubung tetap ada di "Lagi mikir apa?".')) return; P.maps = P.maps.filter(function (x) { return x.id !== m.id; }); P.cur = 'auto'; sel = null; vb = null; save(); render(); return; }
    }
    if ((b = e.target.closest('[data-olact]'))) {
      var id = olSel; if (!id || !m.nodes[id] || id === m.root) { Q.toast('Ketuk dulu satu baris'); return; } var nd = m.nodes[id], sib = kids(m, nd.p), i2 = sib.indexOf(id), act = b.dataset.olact;
      if (act === 'in') { if (i2 <= 0) return; var np = sib[i2 - 1], nk = kids(m, np); nd.p = np; nd.ord = nk.length ? (m.nodes[nk[nk.length - 1]].ord || 0) + 1 : 0; }
      else if (act === 'out') { var par = m.nodes[nd.p]; if (!par || !par.p) return; var gs = kids(m, par.p), pi = gs.indexOf(nd.p); nd.p = par.p; nd.ord = (par.ord || 0) + .5; gs.forEach(function (k, j) { m.nodes[k].ord = j; }); }
      else if (act === 'up' || act === 'down') { var j2 = act === 'up' ? i2 - 1 : i2 + 1; if (j2 < 0 || j2 >= sib.length) return; var o = m.nodes[sib[j2]], t0 = o.ord; o.ord = nd.ord; nd.ord = t0; if (o.ord === nd.ord) nd.ord += act === 'up' ? -.5 : .5; }
      else if (act === 'del') { if (kids(m, id).length && !confirm('Hapus baris ini beserta anak cabangnya?')) return; var prev = sib[i2 - 1] || nd.p; removeNode(m, id); olSel = prev; }
      normalize(m); save(); render(); focusOl(olSel); return;
    }
  });
  function normalize(m) { Object.keys(m.nodes).forEach(function (k) { kids(m, k).forEach(function (c, j) { m.nodes[c].ord = j; }); }); }
  document.addEventListener('focusin', function (e) { var i = e.target.closest && e.target.closest('[data-olid]'); if (i) olSel = i.dataset.olid; });
  document.addEventListener('input', function (e) { var i = e.target.closest && e.target.closest('[data-olid]'); if (!i) return; var m = curMap(); if (m.auto) return; clearTimeout(window.__olt); var id = i.dataset.olid, v = i.value; window.__olt = setTimeout(function () { setText(m, id, v); }, 300); });
  document.addEventListener('keydown', function (e) {
    var i = e.target.closest && e.target.closest('[data-olid]'); var m = curMap();
    if (i && !m.auto) {
      var id = i.dataset.olid, nd = m.nodes[id];
      if (e.key === 'Enter') { e.preventDefault(); setText(m, id, i.value); var nid; if (id === m.root) nid = addChild(m, id, ''); else { nid = uid(); m.nodes[nid] = {t: '', p: nd.p, ord: (nd.ord || 0) + .5}; normalize(m); save(); } olSel = nid; render(); focusOl(nid); return; }
      if (e.key === 'Backspace' && !i.value && id !== m.root && !kids(m, id).length) { e.preventDefault(); var sib = kids(m, nd.p), k = sib.indexOf(id), prev = sib[k - 1] || nd.p; removeNode(m, id); normalize(m); save(); olSel = prev; render(); focusOl(prev); return; }
      if (e.key === 'Tab') { e.preventDefault(); olSel = id; var btn = document.querySelector('[data-olact="' + (e.shiftKey ? 'out' : 'in') + '"]'); if (btn) btn.click(); return; }
    }
    if (e.target.id === 'mmEdit' && e.key === 'Enter') { e.preventDefault(); var x = document.querySelector('[data-mact="saveedit"]'); if (x) x.click(); }
  });
  Q.onShow.peta = function () { sel = null; editing = false; render(); };
  Q.petaData = function () { return P; };
})();
