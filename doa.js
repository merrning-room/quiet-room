/* Quiet Room — Doa & dzikir disusun menurut waktu, "Doaku" (bisa ditambah sendiri), dan mode baca satu bacaan per halaman. */
(function () {
  var Q = window.QR, st = Q.st, esc = Q.esc, $ = function (id) { return document.getElementById(id); }, DZ = window.QR_DZIKIR || {};
  var KEY = 'quietroom.doaku.v1', K = Q.readJSON(KEY, null);
  /* Isi awal Doaku dari yang ditulis pengguna. Sumber dicek (Des 2026): sunnah.com, islamqa.info, hadeethenc.com. */
  if (!K) K = {items: [
    {id: 'dk-asma', kind: 'hadis', t: 'Seruan dengan Asmaul Husna', ar: 'يَا حَيُّ، يَا قَيُّومُ، يَا مُجِيبُ، يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', la: 'Yā Ḥayyu, yā Qayyūm, yā Mujīb, yā Żal-Jalāli wal-Ikrām.', tr: 'Wahai Yang Maha Hidup, wahai Yang Mengurus makhluk-Nya, wahai Yang Mengabulkan doa, wahai Pemilik Keagungan dan Kemuliaan.', src: 'Nama-nama Allah. Al-Mujīb disebut dalam QS. Hud: 61. Anjuran memperbanyak "Yā Żal-Jalāli wal-Ikrām": HR. Tirmidzi no. 3525 (sahih menurut al-Albani).', note: 'Keempat seruan ini tidak berasal dari satu hadis yang sama.'},
    {id: 'dk-astaghits', kind: 'hadis', t: 'Memohon pertolongan atas segala urusan', ar: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ', la: 'Yā Ḥayyu yā Qayyūm, biraḥmatika astagīṡ, aṣliḥ lī sya\'nī kullah, wa lā takilnī ilā nafsī ṭarfata \'ain.', tr: 'Wahai Rabb Yang Maha Hidup, wahai Rabb Yang Berdiri Sendiri, dengan rahmat-Mu aku minta pertolongan. Perbaikilah segala urusanku dan jangan serahkan aku kepada diriku sendiri walau sekejap mata.', src: 'HR. an-Nasa\'i (as-Sunan al-Kubra; \'Amal al-Yaum wal-Lailah), al-Hakim, al-Bazzar. Sanadnya sahih menurut al-Mundziri, hasan menurut al-Albani (as-Silsilah ash-Shahihah 227).', note: 'Dalam hadis ini dianjurkan dibaca pagi dan petang. Tulisanmu menambahkan "abadan" di akhir; lafaz pada riwayat yang dicek tidak memuat kata itu.', when: ['sulit', 'pagi', 'petang']},
    {id: 'dk-anas1', kind: 'hadis', t: 'Doa Nabi ﷺ untuk Anas: harta, anak, dan berkah', ar: 'اللَّهُمَّ أَكْثِرْ مَالَهُ وَوَلَدَهُ، وَبَارِكْ لَهُ فِيمَا أَعْطَيْتَهُ', la: 'Allāhumma akṡir mālahū wa waladahū, wa bārik lahū fīmā a\'ṭaitahū.', tr: 'Ya Allah, perbanyaklah hartanya dan anaknya, dan berkahilah apa yang Engkau berikan kepadanya.', src: 'HR. Bukhari no. 6334 dan Muslim no. 2480.'},
    {id: 'dk-anas2', kind: 'hadis', t: 'Doa Nabi ﷺ untuk Anas: panjang umur dan ampunan', ar: 'اللَّهُمَّ، أَكْثِرْ مَالَهُ وَوَلَدَهُ، وَأَطِلْ حَيَاتَهُ، وَاغْفِرْ لَهُ', la: 'Allāhumma akṡir mālahū wa waladahū, wa aṭil ḥayātahū, wagfir lahū.', tr: 'Ya Allah, perbanyaklah hartanya dan anaknya, panjangkanlah umurnya, dan ampunilah dia.', src: 'Al-Adab al-Mufrad no. 653 (sahih menurut al-Albani).'},
    {id: 'dk-suami', kind: 'adaptasi', t: 'Doa untuk suami (versiku)', la: 'Allāhumma akṡir māla zaujī wa bārik lahū fīmā a\'ṭaitahū, wa aṭil ḥayātahū \'alā ṭā\'atika, wa aḥsin \'amalahū wagfir lahū.', tr: 'Ya Allah, perbanyaklah harta suamiku serta berkahilah karunia yang Engkau berikan padanya, panjangkanlah umurnya dalam ketaatan pada-Mu, baguskanlah amalnya, serta ampunilah dosa-dosanya.', src: 'Diadaptasi dari doa Nabi ﷺ untuk Anas (HR. Bukhari 6334; Al-Adab al-Mufrad 653).', note: '"Māla zaujī" menggantikan "mālahū". Tambahan "\'alā ṭā\'atika" dan "wa aḥsin \'amalahū" tidak ada dalam riwayat; isinya tetap doa yang baik.'},
    {id: 'dk-malik', kind: 'pribadi', t: 'Yā Ḥayyu Yā Qayyūm, yā Malikul-Ḥaqqul-Mubīn', la: 'Yā Ḥayyu yā Qayyūm, yā Malikul-Ḥaqqul-Mubīn.', tr: 'Wahai Yang Maha Hidup lagi Maha Berdiri Sendiri, wahai Raja Yang Maha Benar dan Maha Nyata.', note: 'Susunan bebas. Rujukan hadis untuk susunan kalimat ini belum ditemukan.'},
    {id: 'dk-lisan', kind: 'pribadi', t: 'Menjaga lisan, hati, dan pikiran', tr: 'Ya Rabb, jagalah lisanku agar tidak mudah melukai hati orang lain. Bersihkan hatiku dari rasa iri, dengki, dan benci yang diam-diam tumbuh. Jaga pikiranku dari prasangka buruk, kecemasan yang berlebihan, dan segala hal yang menjauhkan aku dari ketenangan.\n\nBimbing aku menjadi pribadi yang lembut dalam berbicara, lapang dalam memaafkan, dan bijak dalam bersikap. Jangan biarkan aku menjadi alasan seseorang menangis karena ucapan, perilaku, atau sikapku.'},
    {id: 'dk-untuksuami', kind: 'pribadi', t: 'Untuk suamiku', tr: 'Ya Allah, Engkau yang paling tahu tentang suamiku. Tahu lelahnya, perjuangannya, kekurangannya, bahkan hal-hal yang tak pernah ia ceritakan kepadaku.\n\nMaka jagalah dia di setiap langkahnya. Lembutkan hatinya, kuatkan imannya, lapangkan rezekinya, dan mudahkan urusannya.\n\nJadikan dia suami yang semakin dekat kepada-Mu, ayah yang penuh kasih sayang untuk anak-anaknya, dan lelaki yang membawa keluarganya semakin dekat dengan surga-Mu.\n\nAku tidak meminta dia menjadi sempurna, aku hanya ingin dia selalu berada dalam penjagaan dan bimbingan-Mu.\n\nAamiin Allahumma Aamiin.'},
    {id: 'dk-lelah', kind: 'pribadi', t: 'Saat hati lelah', tr: 'Ya Rabb, ada hal-hal di luar kendaliku, tetapi tak ada yang luput dari kuasa-Mu. Bahkan di tengah keadaan yang terasa mustahil, aku masih percaya pada pertolongan-Mu. Engkau tahu betapa lelahnya hati ini, meski tak semua mampu kuungkapkan lewat kata. Kuatkan aku untuk melewati apa pun yang sedang kuhadapi.', when: ['sulit']}
  ]};
  function save() { Q.writeJSON(KEY, K); }
  save();
  var KIND = {hadis: 'Dari Al-Qur\'an & hadis', adaptasi: 'Diadaptasi dari hadis', pribadi: 'Doa pribadiku'};
  function doaku(id) { return K.items.filter(function (x) { return x.id === id; })[0]; }
  function dzDoa(id) { return (DZ.doa || []).filter(function (x) { return x.id === id; })[0]; }
  function inRajab() { try { var o = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {month: 'numeric'}).formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; }); return +o.month === 7; } catch (e) { return false; } }

  /* ---------- koleksi (dengan hitungan, memakai hitungan dzikir yang sudah ada) ---------- */
  var COL = {
    pagi: {name: 'Dzikir pagi', tab: 'pagi', items: function () { return (DZ.pagiPetang || []).filter(function (x) { return x.w !== 'petang'; }); }},
    petang: {name: 'Dzikir petang', tab: 'petang', items: function () { return (DZ.pagiPetang || []).filter(function (x) { return x.w !== 'pagi'; }); }},
    shalat: {name: 'Dzikir setelah shalat', tab: 'shalat', items: function () { return DZ.setelahShalat || []; }},
    tahajud: {name: 'Shalat malam', tab: 'tahajud', items: function () { return DZ.tahajud || []; }},
    rajab: {name: 'Amalan Rajab', tab: 'rajab', items: function () { return DZ.rajab || []; }}
  };
  /* ---------- susunan menurut waktu ---------- */
  function groups() {
    var g = [];
    var mine = ['hadis', 'adaptasi', 'pribadi'].map(function (k) { return {sub: KIND[k], list: K.items.filter(function (x) { return x.kind === k; }).map(function (x) { return 'k:' + x.id; })}; }).filter(function (s) { return s.list.length; });
    g.push({name: 'Doaku', mine: true, subs: mine});
    g.push({name: 'Pagi', list: ['col:pagi', 'd:bangun']});
    g.push({name: 'Sepanjang hari', list: ['d:keluar', 'd:kendaraan', 'd:makan', 'd:selesaimakan', 'd:masjidmasuk', 'd:masjidkeluar', 'd:wcmasuk', 'd:wckeluar', 'col:shalat']});
    g.push({name: 'Saat sulit', list: ['d:yunus', 'k:dk-astaghits', 'd:lisan', 'k:dk-lelah']});
    g.push({name: 'Petang & malam', list: ['col:petang', 'd:tidur', 'col:tahajud']});
    g.push({name: 'Doa lainnya', list: ['d:ilmu', 'd:sapujagat']});
    if (inRajab()) g.push({name: 'Bulan Rajab', list: ['col:rajab']});
    return g;
  }
  function info(ref) {
    var p = ref.split(':'), t = p[0], id = p.slice(1).join(':');
    if (t === 'col') { var c = COL[id], its = c.items(), s = Q.dzState ? (Q.dzState()[c.tab] || {}) : {}, done = its.filter(function (x) { return (s[x.id] || 0) >= (x.n || 1); }).length, dd = (Q.day().dz || {})[c.tab]; return {title: c.name, sub: its.length + ' bacaan' + (dd ? ' · selesai hari ini' : done ? ' · ' + done + '/' + its.length : ''), done: !!dd}; }
    if (t === 'd') { var x = dzDoa(id); return x ? {title: x.t, sub: x.src || ''} : null; }
    var k = doaku(id); return k ? {title: k.t, sub: k.src ? k.src.split('.')[0].slice(0, 40) : ''} : null;
  }
  function rowHTML(ref) { var i = info(ref); if (!i) return ''; return '<button class="tr" data-baca="' + ref + '"><b>' + (i.done ? '✓ ' : '') + esc(i.title) + '</b><span>' + esc(i.sub) + '</span></button>'; }
  function renderDoa() {
    var h = groups().map(function (g) {
      if (g.mine) return '<div class="toc"><div class="sec">Doaku</div>' + g.subs.map(function (s) { return '<div class="sub2">' + esc(s.sub) + '</div>' + s.list.map(rowHTML).join(''); }).join('') + '<div class="acts"><button class="act" data-dkadd="1">+ Tambah doaku</button></div></div>';
      return '<div class="toc"><div class="sec">' + esc(g.name) + '</div>' + g.list.map(rowHTML).join('') + '</div>';
    }).join('');
    h += '<div class="toc"><div class="sec">Kumpulan lengkap</div><button class="tr" data-dzold="doa"><b>Cari di kumpulan doa equran.id</b><span>ratusan doa, bisa dicari</span></button></div>';
    $('doaBody').innerHTML = h;
  }
  /* ---------- mode baca ---------- */
  var R = null; // {list:[{x, tab}], i, title, sec}
  function buildRead(ref) {
    var p = ref.split(':'), t = p[0], id = p.slice(1).join(':');
    if (t === 'col') { var c = COL[id]; return {title: c.name, tab: c.tab, list: c.items()}; }
    var g = groups(), siblings = [], gname = 'Doa';
    g.forEach(function (gr) { var lists = gr.mine ? gr.subs.reduce(function (a, s) { return a.concat(s.list); }, []) : gr.list; if (lists.indexOf(ref) >= 0) { siblings = lists.filter(function (r) { return r.indexOf('col:') !== 0; }); gname = gr.name; } });
    var items = siblings.map(function (r) { var q = r.split(':'), x = q[0] === 'd' ? dzDoa(q.slice(1).join(':')) : doaku(q.slice(1).join(':')); return x ? Object.assign({ref: r}, x) : null; }).filter(Boolean);
    return {title: gname, tab: null, list: items, start: Math.max(0, items.map(function (x) { return x.ref; }).indexOf(ref))};
  }
  Q.openBaca = function (ref) { R = buildRead(ref); R.i = R.start || 0; if (R.tab) { var s = Q.dzState()[R.tab] || {}, k = R.list.findIndex(function (x) { return (s[x.id] || 0) < (x.n || 1); }); R.i = k < 0 ? R.list.length : k; } Q.show('baca'); };
  Q.bacaSection = function () { return 'qaraa'; };
  function renderBaca() {
    var b = $('bcBody'); if (!b || !R) return; var n = R.list.length;
    if (R.i >= n) { b.innerHTML = '<div class="read"><div class="jt" style="margin-top:30px">' + esc(R.title) + ' selesai</div><div class="jm">Alhamdulillah. Semoga menjadi penenang hati.</div><div class="acts" style="justify-content:center"><button class="act" data-bcto="0">Baca lagi dari awal</button><button class="act pri" data-go="doa">Kembali ke daftar</button></div></div>'; $('bcHead').textContent = R.title; return; }
    var x = R.list[R.i], s = R.tab ? (Q.dzState()[R.tab] || {}) : {}, c = s[x.id] || 0, need = R.tab ? (x.n || 1) : 0, ok = R.tab && c >= need;
    $('bcHead').textContent = R.title + ' · ' + (R.i + 1) + ' dari ' + n;
    var kind = x.kind ? '<span class="tag' + (x.kind === 'hadis' ? '' : ' dash') + '" style="font-size:12px">' + esc(KIND[x.kind]) + '</span>' : '';
    b.innerHTML = '<div class="read">' + kind + '<div class="rt">' + esc(x.t || '') + '</div>' + (x.ar ? '<div class="ar" lang="ar">' + esc(x.ar) + '</div>' : '') + (x.la ? '<div class="la">' + esc(x.la) + '</div>' : '') +
      '<div class="trn">' + esc(x.tr || '').replace(/\n/g, '<br>') + '</div>' + (x.src ? '<div class="src">' + esc(x.src) + '</div>' : '') + (x.note ? '<div class="src" style="font-style:italic">' + esc(x.note) + '</div>' : '') +
      (R.tab ? '<button class="cnt' + (ok ? ' ok' : '') + '" data-bctap="1" aria-label="Hitung bacaan">' + (ok ? '✓' : c + '/' + need) + '</button><div class="hint">' + (ok ? 'selesai · geser ke bacaan berikutnya' : 'ketuk lingkaran setiap selesai membaca') + '</div>' : '') +
      (x.kind && x.id && doaku(x.id) ? '<div class="acts" style="justify-content:center"><button class="act" data-dkedit="' + x.id + '">Ubah</button></div>' : '') +
      '</div><div class="pgn"><button class="act" data-bcprev="1"' + (R.i ? '' : ' disabled') + '>‹ Sebelumnya</button><button class="act" data-bcnext="1">' + (R.i === n - 1 ? 'Selesai' : 'Berikutnya ›') + '</button></div>';
  }
  function tap() {
    var x = R.list[R.i], ds = Q.dzState(), s = ds[R.tab] = ds[R.tab] || {}; if ((s[x.id] || 0) >= (x.n || 1)) return; s[x.id] = (s[x.id] || 0) + 1;
    if (navigator.vibrate) navigator.vibrate(s[x.id] >= (x.n || 1) ? [30, 60, 30] : 12);
    var all = R.list.every(function (y) { return (s[y.id] || 0) >= (y.n || 1); }), d = Q.day(); d.dz = d.dz || {};
    if (all) { if (R.tab === 'shalat') { d.dz.shalat = (d.dz.shalat || 0) + 1; ds.shalat = {}; Q.toast('Dzikir setelah shalat selesai.'); } else { d.dz[R.tab] = true; Q.toast(R.title + ' hari ini lengkap. Alhamdulillah.'); } }
    Q.saveState(); renderBaca();
    if (s[x.id] >= (x.n || 1) || all) setTimeout(function () { if (Q.state().view === 'baca') { R.i++; if (Q.paperSound) Q.paperSound(false); renderBaca(); } }, 650);
  }
  document.addEventListener('click', function (e) {
    var b;
    if ((b = e.target.closest('[data-baca]'))) { Q.openBaca(b.dataset.baca); return; }
    if ((b = e.target.closest('[data-dzold]'))) { if (Q.openDzikirTab) Q.openDzikirTab(b.dataset.dzold); return; }
    if (!R) { } else {
      if (e.target.closest('[data-bctap]')) { tap(); return; }
      if (e.target.closest('[data-bcnext]')) { R.i++; if (Q.paperSound) Q.paperSound(false); renderBaca(); window.scrollTo(0, 0); return; }
      if (e.target.closest('[data-bcprev]')) { R.i = Math.max(0, R.i - 1); if (Q.paperSound) Q.paperSound(false); renderBaca(); window.scrollTo(0, 0); return; }
      if ((b = e.target.closest('[data-bcto]'))) { R.i = +b.dataset.bcto; if (R.tab && R.tab !== 'shalat') { Q.dzState()[R.tab] = {}; Q.saveState(); } renderBaca(); return; }
    }
    if (e.target.closest('[data-dkadd]')) { editor(null); return; }
    if ((b = e.target.closest('[data-dkedit]'))) { editor(b.dataset.dkedit); return; }
    if (e.target.closest('[data-dksave]')) { saveEditor(); return; }
    if (e.target.closest('[data-dkdel]')) { var id = $('dkId').value; if (!confirm('Hapus doa ini dari Doaku?')) return; K.items = K.items.filter(function (x) { return x.id !== id; }); save(); Q.show('doa'); return; }
    if (e.target.closest('[data-dkcancel]')) { history.back(); return; }
  });
  var bx = null; document.addEventListener('touchstart', function (e) { bx = e.target.closest('#bcBody') && !e.target.closest('[data-bctap]') ? e.touches[0].clientX : null; }, {passive: true});
  document.addEventListener('touchend', function (e) { if (bx == null || !R) return; var dx = e.changedTouches[0].clientX - bx; bx = null; if (Math.abs(dx) < 70) return; if (dx < 0 && R.i < R.list.length) { R.i++; } else if (dx > 0 && R.i > 0) { R.i--; } else return; if (Q.paperSound) Q.paperSound(false); renderBaca(); }, {passive: true});
  /* ---------- tambah / ubah doaku ---------- */
  function editor(id) {
    var x = id ? doaku(id) : {id: '', kind: 'pribadi', t: '', ar: '', la: '', tr: '', src: '', note: ''};
    R = null; Q.show('baca'); $('bcHead').textContent = id ? 'Ubah doa' : 'Tambah doaku';
    $('bcBody').innerHTML = '<div class="card"><input type="hidden" id="dkId" value="' + esc(x.id) + '"><label class="lbl">Judul</label><input type="text" id="dkT" value="' + esc(x.t) + '" placeholder="mis. Doa sebelum ujian">' +
      '<label class="lbl">Jenis</label><div class="chips">' + Object.keys(KIND).map(function (k) { return '<button class="chip' + (x.kind === k ? ' on' : '') + '" data-dkkind="' + k + '">' + KIND[k] + '</button>'; }).join('') + '</div>' +
      '<label class="lbl">Teks Arab (boleh kosong)</label><textarea id="dkAr" rows="2" dir="rtl" lang="ar">' + esc(x.ar || '') + '</textarea>' +
      '<label class="lbl">Latin (boleh kosong)</label><textarea id="dkLa" rows="2">' + esc(x.la || '') + '</textarea>' +
      '<label class="lbl">Arti / isi doa</label><textarea id="dkTr" rows="5">' + esc(x.tr || '') + '</textarea>' +
      '<label class="lbl">Sumber (boleh kosong)</label><input type="text" id="dkSrc" value="' + esc(x.src || '') + '" placeholder="mis. HR. Bukhari no. ...">' +
      '<div class="hint">Tulis sumber hanya jika kamu yakin. Doa tanpa sumber tetap doa yang baik; pilih jenis "Doa pribadiku".</div>' +
      '<div class="acts"><button class="act pri" data-dksave="1">Simpan</button><button class="act" data-dkcancel="1">Batal</button>' + (id ? '<button class="act" data-dkdel="1">Hapus</button>' : '') + '</div></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-dkkind]'); if (!b) return; document.querySelectorAll('[data-dkkind]').forEach(function (c) { c.classList.toggle('on', c === b); }); });
  function saveEditor() {
    var id = $('dkId').value, t = $('dkT').value.trim(), tr = $('dkTr').value.trim(); if (!t || !tr) { Q.toast('Isi judul dan arti doanya dulu'); return; }
    var kb = document.querySelector('[data-dkkind].on'), o = {kind: kb ? kb.dataset.dkkind : 'pribadi', t: t, ar: $('dkAr').value.trim(), la: $('dkLa').value.trim(), tr: tr, src: $('dkSrc').value.trim()};
    if (id) Object.assign(doaku(id), o); else { o.id = 'dk' + Date.now().toString(36); K.items.push(o); }
    save(); Q.toast('Doa tersimpan di Doaku'); Q.show('doa');
  }
  Q.onShow.doa = renderDoa; Q.onShow.baca = function () { if (R) renderBaca(); };
})();
