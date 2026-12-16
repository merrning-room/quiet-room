/* Quiet Room — Belanja: beberapa daftar, rencana → keranjang (kalkulator berjalan), diskon, riwayat, ringkasan per bulan & kategori. Data hanya di HP. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); };
  var KEY = 'quietroom.belanja.v1', B = Q.readJSON(KEY, null);
  if (!B) { B = {lists: [], cur: '', hist: [], mem: {}, view: 'daftar'}; addList('Belanja rumah'); }
  function save() { Q.writeJSON(KEY, B); }
  function uid(p) { return (p || 'b') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  var CATS = ['Sayur & buah', 'Lauk', 'Bumbu', 'Sembako', 'Minuman', 'Rumah tangga', 'Kebersihan diri', 'Kantor', 'Lainnya'];
  var UNITS = ['pcs', 'kg', 'gram', 'liter', 'ml', 'ikat', 'bungkus', 'botol', 'butir', 'pak', 'lusin'];
  function addList(n) { var l = {id: uid('l'), name: n, budget: 0, items: [], mode: 'rencana'}; B.lists.push(l); B.cur = l.id; return l; }
  function list() { return B.lists.filter(function (l) { return l.id === B.cur; })[0] || B.lists[0]; }
  function num(s) { if (typeof s === 'number') return s; s = String(s || '').trim().replace(/\s/g, ''); if (!s) return 0; if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); var v = parseFloat(s); return isFinite(v) ? v : 0; }
  function rp(v) { return 'Rp' + Math.round(v).toLocaleString('id-ID'); }
  function qtyTxt(v) { return String(Math.round(v * 1000) / 1000).replace('.', ','); }
  function key(n) { return String(n || '').trim().toLowerCase(); }
  /* hitungan satu baris */
  function gross(it) { if (!it.price) return 0; return it.pmode === 'total' ? it.price : it.price * (it.qty || 1); }
  function disc(it) {
    var g = gross(it), d = it.disc || {}; if (!g || !d.type || d.type === 'none') return 0;
    if (d.type === 'rp') return Math.min(g, d.v || 0);
    if (d.type === 'pct') return Math.min(g, g * (d.v || 0) / 100);
    if (d.type === 'bxgy' && d.x > 0 && d.y > 0 && it.pmode !== 'total') { var q = Math.floor(it.qty || 0), free = Math.floor(q / (d.x + d.y)) * d.y; return Math.min(g, free * it.price); }
    return 0;
  }
  function net(it) { return Math.max(0, gross(it) - disc(it)); }
  function estimate(it) { if (it.price) return net(it); var m = B.mem[key(it.name)]; if (m && m.price) return m.pmode === 'total' ? m.price : m.price * (it.qty || 1); return null; }
  Q.belanjaCalc = {gross: gross, disc: disc, net: net, num: num};

  var editId = null;
  function itemRow(it, l) {
    var g = gross(it), dc = disc(it), m = B.mem[key(it.name)], est = estimate(it), cart = l.mode === 'belanja';
    var how = it.price ? (it.pmode === 'total' ? qtyTxt(it.qty) + ' ' + it.unit + ' · total ' + rp(it.price) : qtyTxt(it.qty) + ' ' + it.unit + ' × ' + rp(it.price) + (it.unit !== 'pcs' ? '/' + it.unit : '')) : qtyTxt(it.qty) + ' ' + it.unit + (m && m.price ? ' · terakhir ' + rp(m.price) + (m.pmode === 'total' ? '' : '/' + (m.unit || it.unit)) + (m.store ? ' (' + esc(m.store) + ')' : '') : '');
    var dtxt = dc ? ({rp: 'potongan ' + rp(it.disc.v), pct: 'diskon ' + qtyTxt(it.disc.v) + '%', bxgy: 'beli ' + it.disc.x + ' gratis ' + it.disc.y}[it.disc.type] + ' → hemat ' + rp(dc)) : '';
    return '<div class="it' + (it.inCart ? ' ok' : '') + '" data-bid="' + it.id + '">' + (cart ? '<button class="tcheck" data-bcart="1" aria-label="' + (it.inCart ? 'Keluarkan dari keranjang' : 'Masukkan ke keranjang') + '">' + (it.inCart ? '✓' : '') + '</button>' : '<span class="bdot"></span>') +
      '<button class="bmain" data-bedit="1"><span class="nm">' + esc(it.name) + '</span><span class="sub">' + how + ' · ' + esc(it.cat) + '</span>' + (dtxt ? '<span class="disc">' + dtxt + '</span>' : '') + '</button>' +
      '<div class="pr">' + (it.price ? rp(net(it)) + (dc ? '<br><s class="hint" style="margin:0">' + rp(g) + '</s>' : '') : est != null ? '<span class="hint" style="margin:0">± ' + rp(est) + '</span>' : '<span class="hint" style="margin:0">belum diisi</span>') + '</div></div>' +
      (editId === it.id ? editor(it, l) : '');
  }
  function editor(it, l) {
    var d = it.disc || {type: 'none'};
    return '<div class="edit" data-bedbox="' + it.id + '"><input id="beName" value="' + esc(it.name) + '" aria-label="Nama barang">' +
      '<div class="f"><span>Jumlah</span><input id="beQty" inputmode="decimal" value="' + qtyTxt(it.qty) + '" style="max-width:90px"><select id="beUnit">' + UNITS.map(function (u) { return '<option' + (u === it.unit ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div>' +
      '<div class="f"><span>Harga</span><input id="bePrice" inputmode="numeric" value="' + (it.price ? Math.round(it.price).toLocaleString('id-ID') : '') + '" placeholder="mis. 38.000"><button class="chip' + (it.pmode !== 'total' ? ' on' : '') + '" data-bpm="unit">per ' + esc(it.unit) + '</button><button class="chip' + (it.pmode === 'total' ? ' on' : '') + '" data-bpm="total">total</button></div>' +
      '<div class="f"><span>Diskon</span>' + [['none', 'tidak ada'], ['rp', 'Rp'], ['pct', '%'], ['bxgy', 'beli x gratis y']].map(function (o) { return '<button class="chip' + ((d.type || 'none') === o[0] ? ' on' : '') + '" data-bdt="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      (d.type === 'rp' || d.type === 'pct' ? '<div class="f"><span></span><input id="beDv" inputmode="decimal" value="' + (d.v ? (d.type === 'rp' ? Math.round(d.v).toLocaleString('id-ID') : qtyTxt(d.v)) : '') + '" placeholder="' + (d.type === 'rp' ? 'mis. 5.000' : 'mis. 10') + '"></div>' : '') +
      (d.type === 'bxgy' ? '<div class="f"><span></span>beli <input id="beDx" inputmode="numeric" value="' + (d.x || '') + '" style="max-width:60px"> gratis <input id="beDy" inputmode="numeric" value="' + (d.y || '') + '" style="max-width:60px"></div>' : '') +
      '<div class="f"><span>Kategori</span><select id="beCat">' + CATS.map(function (c) { return '<option' + (c === it.cat ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
      '<div class="row"><span class="hint" style="margin:0" id="beCalc">' + calcTxt(it) + '</span><span class="acts" style="margin:0"><button class="act" data-bdel="1">Hapus</button><button class="act pri" data-bsave="1">' + (l.mode === 'belanja' && !it.inCart ? 'Masuk keranjang' : 'Simpan') + '</button></span></div></div>';
  }
  function calcTxt(it) { var g = gross(it), d = disc(it); return g ? '= <b>' + rp(g - d) + '</b>' + (d ? ' (hemat ' + rp(d) + ')' : '') : 'Isi harga untuk menghitung'; }
  function readEditor(it) {
    var n = $('beName'); if (!n) return; it.name = n.value.trim() || it.name; it.qty = num($('beQty').value) || 1; it.unit = $('beUnit').value; it.price = num($('bePrice').value); it.cat = $('beCat').value;
    var d = it.disc || {type: 'none'}; if (d.type === 'rp') d.v = num($('beDv') && $('beDv').value); if (d.type === 'pct') d.v = Math.min(100, num($('beDv') && $('beDv').value)); if (d.type === 'bxgy') { d.x = Math.round(num($('beDx').value)); d.y = Math.round(num($('beDy').value)); } it.disc = d;
  }
  function totals(l) {
    var inC = l.items.filter(function (x) { return x.inCart; }), cart = inC.reduce(function (a, x) { return a + net(x); }, 0), saved = inC.reduce(function (a, x) { return a + disc(x); }, 0);
    var rest = l.items.filter(function (x) { return !x.inCart; }), estRest = 0, unknown = 0; rest.forEach(function (x) { var e = estimate(x); if (e == null) unknown++; else estRest += e; });
    var plan = l.items.reduce(function (a, x) { var e = estimate(x); return a + (e || 0); }, 0);
    return {n: inC.length, cart: cart, saved: saved, final: cart + estRest, unknown: unknown, plan: plan};
  }
  function render() {
    var b = $('blBody'); if (!b) return; var l = list(), h = '';
    h += '<div class="chips"><button class="chip' + (B.view === 'daftar' ? ' on' : '') + '" data-bview="daftar">Daftar belanja</button><button class="chip' + (B.view === 'ringkas' ? ' on' : '') + '" data-bview="ringkas">Ringkasan & riwayat</button></div>';
    if (B.view === 'ringkas') { b.innerHTML = h + summary(); return; }
    h += '<div class="hscroll" style="padding:0">' + B.lists.map(function (x) { return '<button class="chip' + (x.id === l.id ? ' on' : '') + '" data-blist="' + x.id + '">' + esc(x.name) + (x.items.length ? ' (' + x.items.length + ')' : '') + '</button>'; }).join('') + '<button class="chip new" data-bnewlist="1">+ Daftar baru</button></div>';
    var T = totals(l);
    h += '<div class="card"><div class="row"><b>' + esc(l.name) + '</b><button class="hint" data-bbudget="1" style="margin:0;border:0;background:none;text-decoration:underline">' + (l.budget ? 'Anggaran ' + rp(l.budget) : '+ anggaran') + '</button></div>' +
      '<div class="chips"><button class="chip' + (l.mode !== 'belanja' ? ' on' : '') + '" data-bmode="rencana">Rencana</button><button class="chip' + (l.mode === 'belanja' ? ' on' : '') + '" data-bmode="belanja">Sedang belanja</button><button class="chip" data-blmenu="1">⋯</button></div>' +
      '<div class="addrow"><input id="bAdd" placeholder="Tambah barang, mis. telur 1 kg" list="bSug" autocomplete="off"><datalist id="bSug">' + Object.keys(B.mem).slice(0, 80).map(function (k) { return '<option value="' + esc(B.mem[k].name || k) + '">'; }).join('') + '</datalist><button class="act pri" data-badd="1">Tambah</button></div>';
    var items = l.items.slice().sort(function (a, b) { return (a.inCart ? 1 : 0) - (b.inCart ? 1 : 0); });
    h += items.length ? items.map(function (it) { return itemRow(it, l); }).join('') : '<div class="hint">Belum ada barang. Ketik nama barang di atas; boleh langsung dengan jumlah, misalnya "cabai 0,25 kg" atau "minyak 2 botol".</div>';
    if (l.mode === 'belanja') h += '<div class="acts"><button class="act" data-bfinish="1"' + (T.n ? '' : ' disabled') + '>Selesai belanja</button></div>';
    h += '<div class="bar"><div><div class="hint" style="margin:0">' + (l.mode === 'belanja' ? 'Di keranjang (' + T.n + ' barang)' : 'Perkiraan total') + '</div><div class="bigt"><span class="hl">' + rp(l.mode === 'belanja' ? T.cart : T.plan) + '</span></div>' + (T.saved ? '<div class="hint" style="margin:0">hemat ' + rp(T.saved) + '</div>' : '') + '</div>' +
      '<div style="text-align:right">' + (l.budget ? '<div class="hint" style="margin:0">Sisa anggaran</div><div style="font-size:20px"><b' + ((l.budget - (l.mode === 'belanja' ? T.cart : T.plan)) < 0 ? ' style="color:var(--red)"' : '') + '>' + rp(l.budget - (l.mode === 'belanja' ? T.cart : T.plan)) + '</b></div>' : '') + (l.mode === 'belanja' && T.n < l.items.length ? '<div class="hint" style="margin:0">perkiraan akhir ± ' + rp(T.final) + (T.unknown ? '<br>+ ' + T.unknown + ' barang belum diisi' : '') + '</div>' : '') + '</div></div></div>';
    b.innerHTML = h;
  }
  var sumM = null, histOpen = null;
  function summary() {
    var n = new Date(); if (!sumM) sumM = {y: n.getFullYear(), m: n.getMonth()};
    var BUL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var hs = B.hist.filter(function (x) { var d = new Date(x.t); return d.getFullYear() === sumM.y && d.getMonth() === sumM.m; }), tot = 0, sv = 0, cat = {};
    hs.forEach(function (x) { tot += x.total; sv += x.saved || 0; x.items.forEach(function (it) { cat[it.cat] = (cat[it.cat] || 0) + it.net; }); });
    var mx = Math.max.apply(null, [1].concat(Object.keys(cat).map(function (k) { return cat[k]; })));
    var h = '<div class="card"><div class="row"><button class="act" data-bsm="-1" aria-label="Bulan sebelumnya">‹</button><span style="font-family:var(--title);font-size:24px">' + BUL[sumM.m] + ' ' + sumM.y + '</span><button class="act" data-bsm="1" aria-label="Bulan berikutnya">›</button></div>' +
      '<div class="hint" style="margin:0">Total belanja</div><div style="font-family:var(--title);font-size:40px;line-height:1"><span class="hl">' + rp(tot) + '</span></div><div class="hint" style="margin:0">' + hs.length + ' kali belanja' + (sv ? ' · hemat dari diskon ' + rp(sv) : '') + '</div>' +
      (Object.keys(cat).length ? '<div class="cat" style="margin-top:10px">' + CATS.filter(function (c) { return cat[c]; }).map(function (c) { return '<span>' + esc(c) + '</span><b>' + rp(cat[c]) + '</b><div class="barc" style="width:' + Math.max(4, Math.round(100 * cat[c] / mx)) + '%"></div>'; }).join('') + '</div>' : '<div class="hint">Belum ada belanja yang diselesaikan bulan ini.</div>') + '</div>';
    if (hs.length) h += '<div class="card"><b>Riwayat</b>' + hs.map(function (x) { var d = new Date(x.t); return '<button class="row hrow" data-bhist="' + x.id + '"><span>' + ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][d.getDay()] + ', ' + d.getDate() + ' ' + BUL[d.getMonth()].slice(0, 3) + ' · ' + esc(x.store || x.list) + '<br><span class="hint" style="margin:0">' + x.items.length + ' barang</span></span><b>' + rp(x.total) + '</b></button>' + (histOpen === x.id ? '<div class="hdet">' + x.items.map(function (it) { return '<div class="row"><span>' + esc(it.name) + ' <span class="hint" style="margin:0">' + qtyTxt(it.qty) + ' ' + esc(it.unit) + '</span></span><span>' + rp(it.net) + '</span></div>'; }).join('') + '<div class="acts"><button class="act" data-bhdel="' + x.id + '">Hapus riwayat ini</button></div></div>' : ''); }).join('') + '</div>';
    return h;
  }
  function parseAdd(s) {
    var m = /^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(pcs|kg|gram|gr|g|liter|l|ml|ikat|bungkus|bks|botol|btl|butir|pak|lusin)?\s*$/i.exec(s.trim()), name = s.trim(), qty = 1, unit = '';
    if (m && m[1]) { name = m[1]; qty = num(m[2]); unit = (m[3] || '').toLowerCase(); unit = {gr: 'gram', g: 'gram', l: 'liter', bks: 'bungkus', btl: 'botol'}[unit] || unit; }
    return {name: name, qty: qty || 1, unit: unit};
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('#blBody')) return; var b, l = list();
    if ((b = e.target.closest('[data-bview]'))) { B.view = b.dataset.bview; save(); render(); return; }
    if ((b = e.target.closest('[data-blist]'))) { B.cur = b.dataset.blist; editId = null; save(); render(); return; }
    if (e.target.closest('[data-bnewlist]')) { var n = (prompt('Nama daftar, mis. Pasar Sabtu, Supermarket, Kantor:') || '').trim(); if (!n) return; addList(n.slice(0, 40)); save(); render(); return; }
    if (e.target.closest('[data-blmenu]')) { var c = prompt('Ketik nama baru untuk mengganti nama daftar ini, atau ketik HAPUS untuk menghapusnya:', l.name); if (c == null) return; c = c.trim(); if (c === 'HAPUS') { if (B.lists.length < 2) { Q.toast('Minimal ada satu daftar'); return; } if (!confirm('Hapus daftar "' + l.name + '"? Riwayat belanjanya tetap ada.')) return; B.lists = B.lists.filter(function (x) { return x.id !== l.id; }); B.cur = B.lists[0].id; } else if (c) l.name = c.slice(0, 40); save(); render(); return; }
    if (e.target.closest('[data-bbudget]')) { var v = prompt('Anggaran untuk "' + l.name + '" (kosongkan untuk tanpa anggaran):', l.budget ? Math.round(l.budget).toLocaleString('id-ID') : ''); if (v == null) return; l.budget = num(v); save(); render(); return; }
    if ((b = e.target.closest('[data-bmode]'))) { l.mode = b.dataset.bmode; editId = null; save(); render(); return; }
    if (e.target.closest('[data-badd]')) { addFromInput(); return; }
    if ((b = e.target.closest('[data-bsm]'))) { var d = new Date(sumM.y, sumM.m + +b.dataset.bsm, 1); sumM = {y: d.getFullYear(), m: d.getMonth()}; render(); return; }
    if ((b = e.target.closest('[data-bhist]'))) { histOpen = histOpen === b.dataset.bhist ? null : b.dataset.bhist; render(); return; }
    if ((b = e.target.closest('[data-bhdel]'))) { if (!confirm('Hapus riwayat belanja ini dari ringkasan?')) return; B.hist = B.hist.filter(function (x) { return x.id !== b.dataset.bhdel; }); save(); render(); return; }
    if (e.target.closest('[data-bfinish]')) { finish(l); return; }
    var row = e.target.closest('[data-bid]') || e.target.closest('[data-bedbox]'), id = row && (row.dataset.bid || row.dataset.bedbox), it = id && l.items.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    if (e.target.closest('[data-bcart]')) { if (!it.inCart && !it.price) { editId = it.id; render(); setTimeout(function () { var p = $('bePrice'); if (p) p.focus(); }, 30); return; } it.inCart = !it.inCart; save(); render(); return; }
    if (e.target.closest('[data-bedit]')) { editId = editId === it.id ? null : it.id; render(); return; }
    if ((b = e.target.closest('[data-bpm]'))) { readEditor(it); it.pmode = b.dataset.bpm; save(); render(); return; }
    if ((b = e.target.closest('[data-bdt]'))) { readEditor(it); it.disc = {type: b.dataset.bdt}; save(); render(); return; }
    if (e.target.closest('[data-bdel]')) { l.items = l.items.filter(function (x) { return x.id !== it.id; }); editId = null; save(); render(); return; }
    if (e.target.closest('[data-bsave]')) { readEditor(it); if (l.mode === 'belanja' && it.price) it.inCart = true; remember(it); editId = null; save(); render(); return; }
  });
  document.addEventListener('input', function (e) { if (!editId || !e.target.closest || !e.target.closest('[data-bedbox]')) return; var l = list(), it = l.items.filter(function (x) { return x.id === editId; })[0]; if (!it) return; var cp = JSON.parse(JSON.stringify(it)); readEditor(cp); var c = $('beCalc'); if (c) c.innerHTML = calcTxt(cp); });
  document.addEventListener('keydown', function (e) { if (e.target.id === 'bAdd' && e.key === 'Enter') { e.preventDefault(); addFromInput(); } });
  function addFromInput() {
    var i = $('bAdd'); if (!i || !i.value.trim()) return; var l = list(), p = parseAdd(i.value), m = B.mem[key(p.name)];
    var it = {id: uid('i'), name: m && m.name ? m.name : p.name, qty: p.qty, unit: p.unit || (m && m.unit) || 'pcs', price: 0, pmode: (m && m.pmode) || 'unit', disc: {type: 'none'}, cat: (m && m.cat) || guessCat(p.name), inCart: false};
    l.items.push(it); save(); render(); var j = $('bAdd'); if (j) j.focus();
  }
  function guessCat(n) { return 'Lainnya'; }
  function remember(it) { var k = key(it.name); if (!k) return; var m = B.mem[k] = B.mem[k] || {}; m.name = it.name; m.cat = it.cat; m.unit = it.unit; if (it.price) { m.price = it.price; m.pmode = it.pmode; m.when = Date.now(); } }
  function finish(l) {
    var inC = l.items.filter(function (x) { return x.inCart; }); if (!inC.length) return;
    var store = prompt('Belanja di mana? (boleh kosong)', l.name); if (store == null) return;
    var rec = {id: uid('h'), t: Date.now(), list: l.name, store: store.trim(), total: 0, saved: 0, items: inC.map(function (x) { return {name: x.name, qty: x.qty, unit: x.unit, cat: x.cat, price: x.price, pmode: x.pmode, net: net(x), disc: disc(x)}; })};
    rec.total = rec.items.reduce(function (a, x) { return a + x.net; }, 0); rec.saved = rec.items.reduce(function (a, x) { return a + x.disc; }, 0);
    inC.forEach(function (x) { remember(x); var m = B.mem[key(x.name)]; if (m) m.store = rec.store; });
    B.hist.unshift(rec); l.items = l.items.filter(function (x) { return !x.inCart; }); if (!l.items.length) l.mode = 'rencana'; save();
    Q.toast('Tersimpan: ' + rp(rec.total) + (l.items.length ? '. ' + l.items.length + ' barang belum dibeli tetap di daftar.' : '')); render();
  }
  Q.belanjaActive = function () { var l = B.lists.filter(function (x) { return x.items.length; }).sort(function (a, b) { return (b.mode === 'belanja') - (a.mode === 'belanja'); })[0]; return l ? {name: l.name, n: l.items.length, mode: l.mode} : null; };
  Q.onShow.belanja = function () { editId = null; render(); };
})();
